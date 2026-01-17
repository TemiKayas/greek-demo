'use client';

import { useEffect, useState } from 'react';
import {
  getClassChunksForDebug,
  ClassDebugInfo,
  FileDebugInfo,
  ChunkDebugInfo,
} from '@/app/actions/debug';
import { SearchDebugger } from './SearchDebugger';

interface DebugChunkInspectorProps {
  classId: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatNumber(num: number): string {
  return num.toLocaleString();
}

function ChunkCard({ chunk, isChild = false }: { chunk: ChunkDebugInfo; isChild?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [showFullContent, setShowFullContent] = useState(false);

  const truncatedContent =
    chunk.content.length > 300 ? chunk.content.slice(0, 300) + '...' : chunk.content;

  return (
    <div
      className={`border rounded-lg p-3 ${
        isChild
          ? 'border-info/30 bg-info/5 ml-4'
          : 'border-primary/30 bg-primary/5'
      }`}
    >
      {/* Chunk Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`badge badge-sm ${
              chunk.chunkType === 'PARENT' ? 'badge-primary' : 'badge-info'
            }`}
          >
            {chunk.chunkType}
          </span>
          <span className="badge badge-sm badge-ghost">Index: {chunk.chunkIndex}</span>
          <span
            className={`badge badge-sm ${
              chunk.hasEmbedding ? 'badge-success' : 'badge-error'
            }`}
          >
            {chunk.hasEmbedding ? 'Has Embedding' : 'No Embedding'}
          </span>
          <span className="badge badge-sm badge-ghost">
            {formatNumber(chunk.contentLength)} chars
          </span>
          {chunk.pageNumber && (
            <span className="badge badge-sm badge-secondary">Page {chunk.pageNumber}</span>
          )}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="btn btn-xs btn-ghost"
        >
          {expanded ? '−' : '+'}
        </button>
      </div>

      {/* Content Preview */}
      <div className="bg-base-100 rounded p-2 text-sm font-mono whitespace-pre-wrap break-words">
        {showFullContent ? chunk.content : truncatedContent}
        {chunk.content.length > 300 && (
          <button
            onClick={() => setShowFullContent(!showFullContent)}
            className="text-primary hover:underline ml-1"
          >
            {showFullContent ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      {/* Expanded Metadata */}
      {expanded && (
        <div className="mt-3 space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-gray-400">ID:</span>
              <code className="ml-2 text-xs bg-base-200 px-1 rounded">{chunk.id}</code>
            </div>
            {chunk.parentId && (
              <div>
                <span className="text-gray-400">Parent ID:</span>
                <code className="ml-2 text-xs bg-base-200 px-1 rounded">{chunk.parentId}</code>
              </div>
            )}
            {chunk.section && (
              <div>
                <span className="text-gray-400">Section:</span>
                <span className="ml-2">{chunk.section}</span>
              </div>
            )}
            {chunk.topic && (
              <div>
                <span className="text-gray-400">Topic:</span>
                <span className="ml-2">{chunk.topic}</span>
              </div>
            )}
            <div>
              <span className="text-gray-400">Has Images:</span>
              <span className="ml-2">{chunk.hasImages ? 'Yes' : 'No'}</span>
            </div>
            <div>
              <span className="text-gray-400">Created:</span>
              <span className="ml-2">{new Date(chunk.createdAt).toLocaleString()}</span>
            </div>
          </div>

          {chunk.imageDesc && (
            <div className="mt-2">
              <span className="text-gray-400">Image Description:</span>
              <div className="mt-1 bg-base-200 rounded p-2 text-xs">{chunk.imageDesc}</div>
            </div>
          )}

          {chunk.metadata !== null && chunk.metadata !== undefined && Object.keys(chunk.metadata as object).length > 0 && (
            <div className="mt-2">
              <span className="text-gray-400">Metadata:</span>
              <pre className="mt-1 bg-base-200 rounded p-2 text-xs overflow-auto">
                {JSON.stringify(chunk.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Children */}
      {chunk.children && chunk.children.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-sm text-gray-400 font-semibold">
            Child Chunks ({chunk.children.length}):
          </div>
          {chunk.children.map((child) => (
            <ChunkCard key={child.id} chunk={child} isChild />
          ))}
        </div>
      )}
    </div>
  );
}

function FileSection({ file }: { file: FileDebugInfo }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-base-300 rounded-lg overflow-hidden">
      {/* File Header */}
      <div
        className="bg-base-200 p-4 cursor-pointer flex items-center justify-between"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl text-white">{expanded ? '▼' : '▶'}</span>
          <div>
            <h3 className="font-semibold text-lg text-white">{file.fileName}</h3>
            <div className="flex items-center gap-2 text-sm text-gray-300 mt-1 flex-wrap">
              <span>{file.fileType}</span>
              <span>•</span>
              <span>{formatBytes(file.fileSize)}</span>
              <span>•</span>
              <span
                className={`badge badge-sm ${
                  file.status === 'COMPLETED'
                    ? 'badge-success'
                    : file.status === 'FAILED'
                    ? 'badge-error'
                    : file.status === 'PROCESSING'
                    ? 'badge-warning'
                    : 'badge-ghost'
                }`}
              >
                {file.status}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="flex items-center gap-4 text-sm">
          <div className="text-center">
            <div className="font-bold text-white">{file.stats.parentChunks}</div>
            <div className="text-xs text-gray-300">Parents</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-white">{file.stats.childChunks}</div>
            <div className="text-xs text-gray-300">Children</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-success">{file.stats.chunksWithEmbeddings}</div>
            <div className="text-xs text-gray-300">Embedded</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-white">{formatNumber(file.stats.avgChunkLength)}</div>
            <div className="text-xs text-gray-300">Avg Chars</div>
          </div>
        </div>
      </div>

      {/* File Content (Expanded) */}
      {expanded && (
        <div className="p-4 space-y-4">
          {/* File Stats */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4 bg-base-100 p-3 rounded-lg">
            <div className="text-center">
              <div className="text-lg font-bold text-white">{file.stats.totalChunks}</div>
              <div className="text-xs text-gray-300">Total Chunks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-white">{file.stats.parentChunks}</div>
              <div className="text-xs text-gray-300">Parent Chunks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-white">{file.stats.childChunks}</div>
              <div className="text-xs text-gray-300">Child Chunks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-success">{file.stats.chunksWithEmbeddings}</div>
              <div className="text-xs text-gray-300">With Embeddings</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-white">{formatNumber(file.stats.totalContentLength)}</div>
              <div className="text-xs text-gray-300">Total Chars</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-white">{formatNumber(file.stats.avgChunkLength)}</div>
              <div className="text-xs text-gray-300">Avg Chunk Chars</div>
            </div>
          </div>

          {file.errorMessage && (
            <div className="alert alert-error">
              <span>Error: {file.errorMessage}</span>
            </div>
          )}

          {/* Orphan Children Warning */}
          {file.orphanChildChunks.length > 0 && (
            <div className="alert alert-warning">
              <span>
                Warning: {file.orphanChildChunks.length} child chunk(s) without parent references
              </span>
            </div>
          )}

          {/* Parent Chunks with nested Children */}
          {file.parentChunks.length > 0 ? (
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-200">
                Chunks (Parent → Children hierarchy):
              </h4>
              {file.parentChunks.map((parent) => (
                <ChunkCard key={parent.id} chunk={parent} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-300">
              No chunks found for this file
            </div>
          )}

          {/* Orphan Children */}
          {file.orphanChildChunks.length > 0 && (
            <div className="space-y-3 mt-4">
              <h4 className="font-semibold text-warning">Orphan Child Chunks:</h4>
              {file.orphanChildChunks.map((child) => (
                <ChunkCard key={child.id} chunk={child} isChild />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DebugChunkInspector({ classId }: DebugChunkInspectorProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ClassDebugInfo | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      const result = await getClassChunksForDebug(classId);
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error);
      }
      setLoading(false);
    }
    loadData();
  }, [classId]);

  if (loading) {
    return (
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <div className="flex justify-center items-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <span className="ml-3 text-gray-400">Loading chunk data...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Search Debugger */}
      <SearchDebugger classId={classId} />

      {/* Overall Stats Card */}
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <h2 className="card-title text-white">
            Debug: Chunk Inspector
          </h2>
          <p className="text-sm text-gray-300 mb-4">
            Viewing all chunks for class: <strong className="text-white">{data.className}</strong>
          </p>

          {/* Total Stats */}
          <div className="stats stats-vertical md:stats-horizontal shadow w-full bg-base-100">
            <div className="stat">
              <div className="stat-title text-gray-300">Total Files</div>
              <div className="stat-value text-white">{data.totalStats.totalFiles}</div>
            </div>
            <div className="stat">
              <div className="stat-title text-gray-300">Total Chunks</div>
              <div className="stat-value text-white">{formatNumber(data.totalStats.totalChunks)}</div>
            </div>
            <div className="stat">
              <div className="stat-title text-gray-300">Parent Chunks</div>
              <div className="stat-value text-white">
                {formatNumber(data.totalStats.totalParentChunks)}
              </div>
            </div>
            <div className="stat">
              <div className="stat-title text-gray-300">Child Chunks</div>
              <div className="stat-value text-white">
                {formatNumber(data.totalStats.totalChildChunks)}
              </div>
            </div>
            <div className="stat">
              <div className="stat-title text-gray-300">With Embeddings</div>
              <div className="stat-value text-success">
                {formatNumber(data.totalStats.totalWithEmbeddings)}
              </div>
            </div>
            <div className="stat">
              <div className="stat-title text-gray-300">Total Content</div>
              <div className="stat-value text-sm text-white">
                {formatNumber(data.totalStats.totalContentLength)} chars
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Files List */}
      <div className="card bg-base-200 shadow-xl">
        <div className="card-body">
          <h3 className="card-title text-white mb-4">
            Files ({data.files.length})
          </h3>

          {data.files.length === 0 ? (
            <div className="text-center py-12 text-gray-300">
              No files uploaded to this class yet
            </div>
          ) : (
            <div className="space-y-4">
              {data.files.map((file) => (
                <FileSection key={file.id} file={file} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
