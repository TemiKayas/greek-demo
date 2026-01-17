'use server';

import { db } from '@/lib/db';
import { auth } from '@/lib/auth';

export type ChunkDebugInfo = {
  id: string;
  content: string;
  chunkIndex: number;
  chunkType: 'PARENT' | 'CHILD';
  parentId: string | null;
  pageNumber: number | null;
  section: string | null;
  topic: string | null;
  hasImages: boolean;
  imageDesc: string | null;
  metadata: unknown;
  createdAt: Date;
  hasEmbedding: boolean;
  contentLength: number;
  children?: ChunkDebugInfo[];
};

export type FileDebugInfo = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: string;
  errorMessage: string | null;
  createdAt: Date;
  parentChunks: ChunkDebugInfo[];
  orphanChildChunks: ChunkDebugInfo[]; // Children without parents (shouldn't exist, but good to check)
  stats: {
    totalChunks: number;
    parentChunks: number;
    childChunks: number;
    chunksWithEmbeddings: number;
    totalContentLength: number;
    avgChunkLength: number;
  };
};

export type ClassDebugInfo = {
  classId: string;
  className: string;
  files: FileDebugInfo[];
  totalStats: {
    totalFiles: number;
    totalChunks: number;
    totalParentChunks: number;
    totalChildChunks: number;
    totalWithEmbeddings: number;
    totalContentLength: number;
  };
};

export async function getClassChunksForDebug(
  classId: string
): Promise<{ success: true; data: ClassDebugInfo } | { success: false; error: string }> {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'TEACHER') {
      return { success: false, error: 'Unauthorized' };
    }

    // Verify the user has access to this class
    const classData = await db.class.findFirst({
      where: {
        id: classId,
        teacherId: session.user.id,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!classData) {
      return { success: false, error: 'Class not found or access denied' };
    }

    // Fetch all files for this class
    const files = await db.classFile.findMany({
      where: { classId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        status: true,
        errorMessage: true,
        createdAt: true,
      },
    });

    // Fetch all chunks for this class with embedding status
    // We use raw query to check if embedding exists (since it's Unsupported type)
    const allChunks = await db.$queryRaw<
      Array<{
        id: string;
        fileId: string;
        content: string;
        chunkIndex: number;
        chunkType: 'PARENT' | 'CHILD';
        parentId: string | null;
        pageNumber: number | null;
        section: string | null;
        topic: string | null;
        hasImages: boolean;
        imageDesc: string | null;
        metadata: unknown;
        createdAt: Date;
        hasEmbedding: boolean;
      }>
    >`
      SELECT
        id,
        "fileId",
        content,
        "chunkIndex",
        "chunkType"::"text" as "chunkType",
        "parentId",
        "pageNumber",
        section,
        topic,
        "hasImages",
        "imageDesc",
        metadata,
        "createdAt",
        (embedding IS NOT NULL) as "hasEmbedding"
      FROM "FileChunk"
      WHERE "classId" = ${classId}
      ORDER BY "fileId", "chunkIndex"
    `;

    // Organize chunks by file
    const chunksByFile = new Map<string, typeof allChunks>();
    for (const chunk of allChunks) {
      const existing = chunksByFile.get(chunk.fileId) || [];
      existing.push(chunk);
      chunksByFile.set(chunk.fileId, existing);
    }

    // Build the hierarchical structure for each file
    const fileDebugInfos: FileDebugInfo[] = files.map((file) => {
      const fileChunks = chunksByFile.get(file.id) || [];

      // Separate parents and children
      const parentChunks = fileChunks.filter((c) => c.chunkType === 'PARENT');
      const childChunks = fileChunks.filter((c) => c.chunkType === 'CHILD');

      // Create a map of parent chunks for quick lookup
      const parentMap = new Map<string, ChunkDebugInfo>();
      for (const parent of parentChunks) {
        parentMap.set(parent.id, {
          id: parent.id,
          content: parent.content,
          chunkIndex: parent.chunkIndex,
          chunkType: parent.chunkType,
          parentId: parent.parentId,
          pageNumber: parent.pageNumber,
          section: parent.section,
          topic: parent.topic,
          hasImages: parent.hasImages,
          imageDesc: parent.imageDesc,
          metadata: parent.metadata,
          createdAt: parent.createdAt,
          hasEmbedding: parent.hasEmbedding,
          contentLength: parent.content.length,
          children: [],
        });
      }

      // Assign children to their parents
      const orphanChildren: ChunkDebugInfo[] = [];
      for (const child of childChunks) {
        const childInfo: ChunkDebugInfo = {
          id: child.id,
          content: child.content,
          chunkIndex: child.chunkIndex,
          chunkType: child.chunkType,
          parentId: child.parentId,
          pageNumber: child.pageNumber,
          section: child.section,
          topic: child.topic,
          hasImages: child.hasImages,
          imageDesc: child.imageDesc,
          metadata: child.metadata,
          createdAt: child.createdAt,
          hasEmbedding: child.hasEmbedding,
          contentLength: child.content.length,
        };

        if (child.parentId && parentMap.has(child.parentId)) {
          parentMap.get(child.parentId)!.children!.push(childInfo);
        } else {
          orphanChildren.push(childInfo);
        }
      }

      // Sort children by chunkIndex within each parent
      for (const parent of parentMap.values()) {
        parent.children!.sort((a, b) => a.chunkIndex - b.chunkIndex);
      }

      // Calculate stats
      const chunksWithEmbeddings = fileChunks.filter((c) => c.hasEmbedding).length;
      const totalContentLength = fileChunks.reduce((sum, c) => sum + c.content.length, 0);

      return {
        id: file.id,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSize: file.fileSize,
        status: file.status,
        errorMessage: file.errorMessage,
        createdAt: file.createdAt,
        parentChunks: Array.from(parentMap.values()).sort((a, b) => a.chunkIndex - b.chunkIndex),
        orphanChildChunks: orphanChildren,
        stats: {
          totalChunks: fileChunks.length,
          parentChunks: parentChunks.length,
          childChunks: childChunks.length,
          chunksWithEmbeddings,
          totalContentLength,
          avgChunkLength: fileChunks.length > 0 ? Math.round(totalContentLength / fileChunks.length) : 0,
        },
      };
    });

    // Calculate total stats
    const totalStats = {
      totalFiles: files.length,
      totalChunks: allChunks.length,
      totalParentChunks: allChunks.filter((c) => c.chunkType === 'PARENT').length,
      totalChildChunks: allChunks.filter((c) => c.chunkType === 'CHILD').length,
      totalWithEmbeddings: allChunks.filter((c) => c.hasEmbedding).length,
      totalContentLength: allChunks.reduce((sum, c) => sum + c.content.length, 0),
    };

    return {
      success: true,
      data: {
        classId,
        className: classData.name,
        files: fileDebugInfos,
        totalStats,
      },
    };
  } catch (error) {
    console.error('Error fetching debug chunks:', error);
    return { success: false, error: 'Failed to fetch chunk data' };
  }
}
