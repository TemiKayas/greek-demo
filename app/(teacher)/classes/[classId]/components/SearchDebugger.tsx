'use client';

import { useState, useEffect } from 'react';
import {
  debugSearch,
  getClassFiles,
  SearchDebugResult,
  SearchDebugLog,
  VectorSearchResult,
  BM25SearchResult,
  CombinedSearchResult,
} from '@/app/actions/debug';

interface SearchDebuggerProps {
  classId: string;
}

function LogEntry({ log, startTime }: { log: SearchDebugLog; startTime: number }) {
  const [expanded, setExpanded] = useState(false);
  const hasData = log.data !== null && log.data !== undefined;

  return (
    <div className="border-l-2 border-gray-600 pl-3 py-1">
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 font-mono w-16">
          +{log.timestamp}ms
        </span>
        <span className="badge badge-xs badge-ghost">{log.step}</span>
        <span className="text-sm text-gray-300">{log.message}</span>
        {hasData && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="btn btn-xs btn-ghost"
          >
            {expanded ? '−' : '+'}
          </button>
        )}
      </div>
      {expanded && hasData && (
        <pre className="mt-1 ml-16 text-xs bg-base-300 p-2 rounded overflow-auto max-h-40">
          {JSON.stringify(log.data, null, 2)}
        </pre>
      )}
    </div>
  );
}

function ResultCard({
  result,
  type,
}: {
  result: VectorSearchResult | BM25SearchResult | CombinedSearchResult;
  type: 'vector' | 'bm25' | 'combined';
}) {
  const [showFullContent, setShowFullContent] = useState(false);
  const truncatedContent =
    result.content.length > 200 ? result.content.slice(0, 200) + '...' : result.content;

  const getScoreBadge = () => {
    if (type === 'vector') {
      const vr = result as VectorSearchResult;
      return (
        <span className="badge badge-primary badge-sm">
          Vector: {vr.vectorScore.toFixed(4)} (norm: {vr.normalizedVectorScore.toFixed(2)})
        </span>
      );
    } else if (type === 'bm25') {
      const br = result as BM25SearchResult;
      return (
        <span className="badge badge-secondary badge-sm">
          BM25: {br.bm25Score.toFixed(4)} (norm: {br.normalizedBm25Score.toFixed(2)})
        </span>
      );
    } else {
      const cr = result as CombinedSearchResult;
      return (
        <div className="flex flex-wrap gap-1">
          <span
            className={`badge badge-sm ${
              cr.foundIn === 'both'
                ? 'badge-success'
                : cr.foundIn === 'vector'
                ? 'badge-primary'
                : 'badge-secondary'
            }`}
          >
            {cr.foundIn === 'both' ? 'Both' : cr.foundIn === 'vector' ? 'Vector Only' : 'BM25 Only'}
          </span>
          <span className="badge badge-outline badge-sm">
            Combined: {cr.combinedScore.toFixed(3)}
          </span>
          {cr.vectorScore > 0 && (
            <span className="badge badge-primary badge-xs">V: {cr.normalizedVectorScore.toFixed(2)}</span>
          )}
          {cr.bm25Score > 0 && (
            <span className="badge badge-secondary badge-xs">B: {cr.normalizedBm25Score.toFixed(2)}</span>
          )}
        </div>
      );
    }
  };

  return (
    <div className="border border-gray-600 rounded p-3 bg-base-300">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {getScoreBadge()}
            <span className="text-xs text-gray-400">Index: {result.chunkIndex}</span>
            {result.pageNumber && (
              <span className="text-xs text-gray-400">Page: {result.pageNumber}</span>
            )}
          </div>
          <div className="text-xs text-gray-500 truncate">{result.fileName}</div>
        </div>
      </div>
      <div className="bg-base-100 rounded p-2 text-sm font-mono whitespace-pre-wrap break-words text-gray-300">
        {showFullContent ? result.content : truncatedContent}
        {result.content.length > 200 && (
          <button
            onClick={() => setShowFullContent(!showFullContent)}
            className="text-primary hover:underline ml-1"
          >
            {showFullContent ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
    </div>
  );
}

export function SearchDebugger({ classId }: SearchDebuggerProps) {
  const [query, setQuery] = useState('');
  const [fileId, setFileId] = useState<string | null>(null);
  const [vectorWeight, setVectorWeight] = useState(0.7);
  const [bm25Weight, setBm25Weight] = useState(0.3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchDebugResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<Array<{ id: string; fileName: string }>>([]);
  const [activeResultTab, setActiveResultTab] = useState<'logs' | 'vector' | 'bm25' | 'combined'>('logs');

  // Load files on mount
  useEffect(() => {
    async function loadFiles() {
      const res = await getClassFiles(classId);
      if (res.success) {
        setFiles(res.data);
      }
    }
    loadFiles();
  }, [classId]);

  const runSearch = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const res = await debugSearch(classId, query.trim(), fileId, vectorWeight, bm25Weight);

    if (res.success) {
      setResult(res.data);
      setActiveResultTab('logs');
    } else {
      setError(res.error);
    }

    setLoading(false);
  };

  return (
    <div className="card bg-base-200 shadow-xl mb-6">
      <div className="card-body">
        <h2 className="card-title text-white">Search Debugger</h2>
        <p className="text-sm text-gray-400 mb-4">
          Step through the hybrid search process to debug BM25 and vector search behavior.
        </p>

        {/* Search Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text text-gray-300">Search Query</span>
            </label>
            <input
              type="text"
              placeholder="Enter your search query..."
              className="input input-bordered bg-base-300 text-white"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text text-gray-300">Filter by File</span>
            </label>
            <select
              className="select select-bordered bg-base-300 text-white"
              value={fileId || ''}
              onChange={(e) => setFileId(e.target.value || null)}
            >
              <option value="">All Files</option>
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fileName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Weight Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text text-gray-300">Vector Weight: {vectorWeight.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={vectorWeight}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setVectorWeight(v);
                setBm25Weight(1 - v);
              }}
              className="range range-primary range-sm"
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text text-gray-300">BM25 Weight: {bm25Weight.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={bm25Weight}
              onChange={(e) => {
                const b = parseFloat(e.target.value);
                setBm25Weight(b);
                setVectorWeight(1 - b);
              }}
              className="range range-secondary range-sm"
            />
          </div>
        </div>

        {/* Run Button */}
        <button
          className={`btn btn-primary ${loading ? 'loading' : ''}`}
          onClick={runSearch}
          disabled={loading || !query.trim()}
        >
          {loading ? 'Searching...' : 'Run Debug Search'}
        </button>

        {/* Error Display */}
        {error && (
          <div className="alert alert-error mt-4">
            <span>{error}</span>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="mt-6">
            {/* Summary Stats */}
            <div className="stats stats-vertical md:stats-horizontal shadow w-full bg-base-100 mb-4">
              <div className="stat">
                <div className="stat-title text-gray-400">Total Time</div>
                <div className="stat-value text-white text-lg">{result.totalTimeMs}ms</div>
              </div>
              <div className="stat">
                <div className="stat-title text-gray-400">Vector Results</div>
                <div className="stat-value text-primary text-lg">{result.vectorResults.length}</div>
                <div className="stat-desc text-gray-500">{result.vectorSearchTimeMs}ms</div>
              </div>
              <div className="stat">
                <div className="stat-title text-gray-400">BM25 Results</div>
                <div className="stat-value text-secondary text-lg">{result.bm25Results.length}</div>
                <div className="stat-desc text-gray-500">{result.bm25SearchTimeMs}ms</div>
              </div>
              <div className="stat">
                <div className="stat-title text-gray-400">Combined</div>
                <div className="stat-value text-success text-lg">{result.combinedResults.length}</div>
              </div>
              <div className="stat">
                <div className="stat-title text-gray-400">Chunks w/ TSVector</div>
                <div className="stat-value text-lg text-white">
                  {result.chunksWithTsvector}/{result.chunksSearched}
                </div>
              </div>
            </div>

            {/* BM25 Query Info */}
            <div className="bg-base-300 p-3 rounded mb-4">
              <div className="text-sm text-gray-400">Parsed BM25 Query:</div>
              <code className="text-white font-mono">{result.bm25Query || '(empty)'}</code>
            </div>

            {/* Result Tabs */}
            <div className="tabs tabs-boxed mb-4 bg-base-300">
              <a
                className={`tab ${activeResultTab === 'logs' ? 'tab-active bg-primary text-white' : 'text-gray-300'}`}
                onClick={() => setActiveResultTab('logs')}
              >
                Logs ({result.logs.length})
              </a>
              <a
                className={`tab ${activeResultTab === 'vector' ? 'tab-active bg-primary text-white' : 'text-gray-300'}`}
                onClick={() => setActiveResultTab('vector')}
              >
                Vector ({result.vectorResults.length})
              </a>
              <a
                className={`tab ${activeResultTab === 'bm25' ? 'tab-active bg-secondary text-white' : 'text-gray-300'}`}
                onClick={() => setActiveResultTab('bm25')}
              >
                BM25 ({result.bm25Results.length})
              </a>
              <a
                className={`tab ${activeResultTab === 'combined' ? 'tab-active bg-success text-white' : 'text-gray-300'}`}
                onClick={() => setActiveResultTab('combined')}
              >
                Combined ({result.combinedResults.length})
              </a>
            </div>

            {/* Tab Content */}
            <div className="bg-base-300 rounded-lg p-4 max-h-96 overflow-auto">
              {activeResultTab === 'logs' && (
                <div className="space-y-1">
                  {result.logs.map((log, i) => (
                    <LogEntry key={i} log={log} startTime={0} />
                  ))}
                </div>
              )}

              {activeResultTab === 'vector' && (
                <div className="space-y-3">
                  {result.vectorResults.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">No vector search results</div>
                  ) : (
                    result.vectorResults.map((r, i) => (
                      <ResultCard key={r.chunkId} result={r} type="vector" />
                    ))
                  )}
                </div>
              )}

              {activeResultTab === 'bm25' && (
                <div className="space-y-3">
                  {result.bm25Results.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <p>No BM25 search results</p>
                      {result.chunksWithTsvector === 0 && (
                        <p className="text-warning mt-2">
                          Warning: No chunks have tsvector data. BM25 index may not be set up.
                        </p>
                      )}
                    </div>
                  ) : (
                    result.bm25Results.map((r, i) => (
                      <ResultCard key={r.chunkId} result={r} type="bm25" />
                    ))
                  )}
                </div>
              )}

              {activeResultTab === 'combined' && (
                <div className="space-y-3">
                  {result.combinedResults.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">No combined results</div>
                  ) : (
                    result.combinedResults.map((r, i) => (
                      <ResultCard key={r.chunkId} result={r} type="combined" />
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
