'use server';

import { db } from '@/lib/db';
import { auth } from '@/lib/auth';
import { embedText } from '@/lib/openai';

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

// ============================================================================
// SEARCH DEBUGGING
// ============================================================================

export type SearchDebugChunk = {
  chunkId: string;
  content: string;
  fileName: string;
  fileId: string;
  chunkIndex: number;
  pageNumber: number | null;
  parentId: string | null;
  section: string | null;
  topic: string | null;
};

export type VectorSearchResult = SearchDebugChunk & {
  vectorScore: number;
  normalizedVectorScore: number;
};

export type BM25SearchResult = SearchDebugChunk & {
  bm25Score: number;
  normalizedBm25Score: number;
};

export type CombinedSearchResult = SearchDebugChunk & {
  vectorScore: number;
  normalizedVectorScore: number;
  bm25Score: number;
  normalizedBm25Score: number;
  combinedScore: number;
  foundIn: 'vector' | 'bm25' | 'both';
};

export type SearchDebugLog = {
  timestamp: number;
  step: string;
  message: string;
  data?: unknown;
};

export type SearchDebugResult = {
  query: string;
  fileFilter: string | null;
  logs: SearchDebugLog[];

  // Step 1: Query embedding
  embeddingGenerated: boolean;
  embeddingDimensions: number;
  embeddingTimeMs: number;

  // Step 2: Vector search raw results
  vectorResults: VectorSearchResult[];
  vectorSearchTimeMs: number;
  vectorMaxScore: number;

  // Step 3: BM25 search raw results
  bm25Results: BM25SearchResult[];
  bm25SearchTimeMs: number;
  bm25MaxScore: number;
  bm25Query: string; // The processed tsquery

  // Step 4: Combined results
  combinedResults: CombinedSearchResult[];
  vectorWeight: number;
  bm25Weight: number;

  // Stats
  totalTimeMs: number;
  chunksSearched: number;
  chunksWithTsvector: number;
};

export async function debugSearch(
  classId: string,
  query: string,
  fileId: string | null = null,
  vectorWeight: number = 0.7,
  bm25Weight: number = 0.3,
  topK: number = 20
): Promise<{ success: true; data: SearchDebugResult } | { success: false; error: string }> {
  const startTime = Date.now();
  const logs: SearchDebugLog[] = [];

  const log = (step: string, message: string, data?: unknown) => {
    logs.push({ timestamp: Date.now() - startTime, step, message, data });
  };

  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'TEACHER') {
      return { success: false, error: 'Unauthorized' };
    }

    log('auth', 'Authentication verified');

    // Verify access to class
    const classData = await db.class.findFirst({
      where: { id: classId, teacherId: session.user.id },
      select: { id: true, name: true },
    });

    if (!classData) {
      return { success: false, error: 'Class not found or access denied' };
    }

    log('class', `Searching in class: ${classData.name}`);

    // Build file filter condition
    const fileCondition = fileId ? `AND fc."fileId" = '${fileId}'` : '';
    log('filter', fileId ? `Filtering to file: ${fileId}` : 'Searching all files');

    // Step 1: Generate query embedding
    log('embedding', 'Generating query embedding...');
    const embeddingStart = Date.now();

    let queryEmbedding: number[];
    try {
      queryEmbedding = await embedText(query);
      log('embedding', `Embedding generated: ${queryEmbedding.length} dimensions`, {
        sampleValues: queryEmbedding.slice(0, 5),
      });
    } catch (embError) {
      log('embedding', `Embedding failed: ${embError}`);
      return { success: false, error: `Failed to generate embedding: ${embError}` };
    }

    const embeddingTimeMs = Date.now() - embeddingStart;

    // Step 2: Vector search
    log('vector', 'Running vector similarity search...');
    const vectorStart = Date.now();

    type VectorResultRow = {
      chunkId: string;
      content: string;
      vectorScore: number;
      fileName: string;
      fileId: string;
      chunkIndex: number;
      pageNumber: number | null;
      parentId: string | null;
      section: string | null;
      topic: string | null;
    };

    const vectorResultsRaw: VectorResultRow[] = fileId
      ? await db.$queryRaw<VectorResultRow[]>`
          SELECT
            fc.id as "chunkId",
            fc.content,
            (1 - (fc.embedding <=> ${queryEmbedding}::vector)) as "vectorScore",
            cf."fileName" as "fileName",
            cf.id as "fileId",
            fc."chunkIndex" as "chunkIndex",
            fc."pageNumber" as "pageNumber",
            fc."parentId" as "parentId",
            fc.section,
            fc.topic
          FROM "FileChunk" fc
          JOIN "ClassFile" cf ON fc."fileId" = cf.id
          WHERE fc."classId" = ${classId}
            AND fc."chunkType" = 'CHILD'
            AND fc.embedding IS NOT NULL
            AND fc."fileId" = ${fileId}
          ORDER BY fc.embedding <=> ${queryEmbedding}::vector
          LIMIT ${topK * 3}
        `
      : await db.$queryRaw<VectorResultRow[]>`
          SELECT
            fc.id as "chunkId",
            fc.content,
            (1 - (fc.embedding <=> ${queryEmbedding}::vector)) as "vectorScore",
            cf."fileName" as "fileName",
            cf.id as "fileId",
            fc."chunkIndex" as "chunkIndex",
            fc."pageNumber" as "pageNumber",
            fc."parentId" as "parentId",
            fc.section,
            fc.topic
          FROM "FileChunk" fc
          JOIN "ClassFile" cf ON fc."fileId" = cf.id
          WHERE fc."classId" = ${classId}
            AND fc."chunkType" = 'CHILD'
            AND fc.embedding IS NOT NULL
          ORDER BY fc.embedding <=> ${queryEmbedding}::vector
          LIMIT ${topK * 3}
        `;

    const vectorSearchTimeMs = Date.now() - vectorStart;
    const vectorMaxScore = Math.max(...vectorResultsRaw.map(r => r.vectorScore), 0);

    log('vector', `Found ${vectorResultsRaw.length} results`, {
      maxScore: vectorMaxScore,
      topScores: vectorResultsRaw.slice(0, 5).map(r => r.vectorScore),
    });

    // Normalize vector scores
    const vectorResults: VectorSearchResult[] = vectorResultsRaw.map(r => ({
      ...r,
      normalizedVectorScore: vectorMaxScore > 0 ? r.vectorScore / vectorMaxScore : 0,
    }));

    // Step 3: BM25 search
    log('bm25', 'Running BM25 full-text search...');
    log('bm25', `Query text: "${query}"`);

    const bm25Start = Date.now();

    // First check if content_tsv column exists and has data
    const tsvectorCheck = fileId
      ? await db.$queryRaw<Array<{ count: bigint; withTsv: bigint }>>`
          SELECT
            COUNT(*) as count,
            COUNT(content_tsv) as "withTsv"
          FROM "FileChunk" fc
          WHERE fc."classId" = ${classId}
            AND fc."chunkType" = 'CHILD'
            AND fc."fileId" = ${fileId}
        `
      : await db.$queryRaw<Array<{ count: bigint; withTsv: bigint }>>`
          SELECT
            COUNT(*) as count,
            COUNT(content_tsv) as "withTsv"
          FROM "FileChunk" fc
          WHERE fc."classId" = ${classId}
            AND fc."chunkType" = 'CHILD'
        `;

    const chunksSearched = Number(tsvectorCheck[0]?.count || 0);
    const chunksWithTsvector = Number(tsvectorCheck[0]?.withTsv || 0);

    log('bm25', `Chunks to search: ${chunksSearched}, with tsvector: ${chunksWithTsvector}`);

    // Check what the query parses to
    const parsedQuery = await db.$queryRaw<Array<{ query: string }>>`
      SELECT plainto_tsquery('english', ${query})::text as query
    `;
    const bm25QueryParsed = parsedQuery[0]?.query || '';
    log('bm25', `Parsed tsquery: ${bm25QueryParsed}`);

    let bm25ResultsRaw: Array<{
      chunkId: string;
      content: string;
      bm25Score: number;
      fileName: string;
      fileId: string;
      chunkIndex: number;
      pageNumber: number | null;
      parentId: string | null;
      section: string | null;
      topic: string | null;
    }> = [];

    if (chunksWithTsvector > 0) {
      bm25ResultsRaw = fileId
        ? await db.$queryRaw`
            SELECT
              fc.id as "chunkId",
              fc.content,
              ts_rank_cd(fc.content_tsv, plainto_tsquery('english', ${query})) as "bm25Score",
              cf."fileName" as "fileName",
              cf.id as "fileId",
              fc."chunkIndex" as "chunkIndex",
              fc."pageNumber" as "pageNumber",
              fc."parentId" as "parentId",
              fc.section,
              fc.topic
            FROM "FileChunk" fc
            JOIN "ClassFile" cf ON fc."fileId" = cf.id
            WHERE fc."classId" = ${classId}
              AND fc."chunkType" = 'CHILD'
              AND fc.content_tsv @@ plainto_tsquery('english', ${query})
              AND fc."fileId" = ${fileId}
            ORDER BY ts_rank_cd(fc.content_tsv, plainto_tsquery('english', ${query})) DESC
            LIMIT ${topK * 3}
          `
        : await db.$queryRaw`
            SELECT
              fc.id as "chunkId",
              fc.content,
              ts_rank_cd(fc.content_tsv, plainto_tsquery('english', ${query})) as "bm25Score",
              cf."fileName" as "fileName",
              cf.id as "fileId",
              fc."chunkIndex" as "chunkIndex",
              fc."pageNumber" as "pageNumber",
              fc."parentId" as "parentId",
              fc.section,
              fc.topic
            FROM "FileChunk" fc
            JOIN "ClassFile" cf ON fc."fileId" = cf.id
            WHERE fc."classId" = ${classId}
              AND fc."chunkType" = 'CHILD'
              AND fc.content_tsv @@ plainto_tsquery('english', ${query})
            ORDER BY ts_rank_cd(fc.content_tsv, plainto_tsquery('english', ${query})) DESC
            LIMIT ${topK * 3}
          `;
    } else {
      log('bm25', 'WARNING: No chunks have tsvector data! BM25 search will return no results.');
    }

    const bm25SearchTimeMs = Date.now() - bm25Start;
    const bm25MaxScore = Math.max(...bm25ResultsRaw.map(r => r.bm25Score), 0);

    log('bm25', `Found ${bm25ResultsRaw.length} results`, {
      maxScore: bm25MaxScore,
      topScores: bm25ResultsRaw.slice(0, 5).map(r => r.bm25Score),
    });

    // Normalize BM25 scores
    const bm25Results: BM25SearchResult[] = bm25ResultsRaw.map(r => ({
      ...r,
      normalizedBm25Score: bm25MaxScore > 0 ? r.bm25Score / bm25MaxScore : 0,
    }));

    // Step 4: Combine results
    log('combine', 'Merging and ranking results...');

    const combinedMap = new Map<string, CombinedSearchResult>();

    // Add vector results
    for (const result of vectorResults) {
      combinedMap.set(result.chunkId, {
        chunkId: result.chunkId,
        content: result.content,
        fileName: result.fileName,
        fileId: result.fileId,
        chunkIndex: result.chunkIndex,
        pageNumber: result.pageNumber,
        parentId: result.parentId,
        section: result.section,
        topic: result.topic,
        vectorScore: result.vectorScore,
        normalizedVectorScore: result.normalizedVectorScore,
        bm25Score: 0,
        normalizedBm25Score: 0,
        combinedScore: result.normalizedVectorScore * vectorWeight,
        foundIn: 'vector',
      });
    }

    // Merge BM25 results
    for (const result of bm25Results) {
      const existing = combinedMap.get(result.chunkId);

      if (existing) {
        existing.bm25Score = result.bm25Score;
        existing.normalizedBm25Score = result.normalizedBm25Score;
        existing.combinedScore = (existing.normalizedVectorScore * vectorWeight) + (result.normalizedBm25Score * bm25Weight);
        existing.foundIn = 'both';
      } else {
        combinedMap.set(result.chunkId, {
          chunkId: result.chunkId,
          content: result.content,
          fileName: result.fileName,
          fileId: result.fileId,
          chunkIndex: result.chunkIndex,
          pageNumber: result.pageNumber,
          parentId: result.parentId,
          section: result.section,
          topic: result.topic,
          vectorScore: 0,
          normalizedVectorScore: 0,
          bm25Score: result.bm25Score,
          normalizedBm25Score: result.normalizedBm25Score,
          combinedScore: result.normalizedBm25Score * bm25Weight,
          foundIn: 'bm25',
        });
      }
    }

    // Sort by combined score
    const combinedResults = Array.from(combinedMap.values())
      .sort((a, b) => b.combinedScore - a.combinedScore)
      .slice(0, topK);

    log('combine', `Combined ${combinedMap.size} unique chunks, returning top ${combinedResults.length}`);

    // Count by source
    const fromVector = combinedResults.filter(r => r.foundIn === 'vector').length;
    const fromBm25 = combinedResults.filter(r => r.foundIn === 'bm25').length;
    const fromBoth = combinedResults.filter(r => r.foundIn === 'both').length;

    log('combine', `Result sources: vector-only=${fromVector}, bm25-only=${fromBm25}, both=${fromBoth}`);

    const totalTimeMs = Date.now() - startTime;
    log('done', `Search completed in ${totalTimeMs}ms`);

    return {
      success: true,
      data: {
        query,
        fileFilter: fileId,
        logs,
        embeddingGenerated: true,
        embeddingDimensions: queryEmbedding.length,
        embeddingTimeMs,
        vectorResults,
        vectorSearchTimeMs,
        vectorMaxScore,
        bm25Results,
        bm25SearchTimeMs,
        bm25MaxScore,
        bm25Query: bm25QueryParsed,
        combinedResults,
        vectorWeight,
        bm25Weight,
        totalTimeMs,
        chunksSearched,
        chunksWithTsvector,
      },
    };
  } catch (error) {
    log('error', `Search failed: ${error}`);
    console.error('Debug search error:', error);
    return { success: false, error: `Search failed: ${error}` };
  }
}

export async function getClassFiles(classId: string): Promise<
  { success: true; data: Array<{ id: string; fileName: string }> } |
  { success: false; error: string }
> {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'TEACHER') {
      return { success: false, error: 'Unauthorized' };
    }

    const files = await db.classFile.findMany({
      where: { classId },
      select: { id: true, fileName: true },
      orderBy: { fileName: 'asc' },
    });

    return { success: true, data: files };
  } catch (error) {
    console.error('Error fetching class files:', error);
    return { success: false, error: 'Failed to fetch files' };
  }
}
