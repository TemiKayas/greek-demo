'use client';

import { useState } from 'react';
import { deleteClassFile, retryFileProcessing } from '@/app/actions/fileUpload';
import { useFilePolling, type ClassFile, type FileStatus } from '../hooks/useFilePolling';
import { FileText, Trash2, RefreshCw, CheckCircle, Clock, AlertCircle, Loader2, FileSearch, Puzzle, Cpu, XCircle } from 'lucide-react';

interface FileListProps {
  classId: string;
  refreshTrigger?: number;
  onProcessingComplete?: () => void;
}

export function FileList({ classId, refreshTrigger, onProcessingComplete }: FileListProps) {
  const [deleting, setDeleting] = useState<string | null>(null);

  const { files, loading, hasProcessingFiles, processingStages, refresh } = useFilePolling({
    classId,
    pollingInterval: 2500,
    onAllCompleted: onProcessingComplete,
  });

  async function handleDelete(fileId: string, fileName: string) {
    if (!confirm(`Delete "${fileName}"? This will remove all associated data and cannot be undone.`)) {
      return;
    }

    setDeleting(fileId);
    const result = await deleteClassFile(fileId);
    if (result.success) {
      refresh();
    } else {
      alert(`Error: ${result.error}`);
    }
    setDeleting(null);
  }

  async function handleRetry(fileId: string) {
    const result = await retryFileProcessing(fileId);
    if (result.success) {
      refresh();
    } else {
      alert(`Error: ${result.error}`);
    }
  }

  function getStatusIcon(status: FileStatus) {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'PROCESSING':
        return <Loader2 className="w-4 h-4 text-warning animate-spin" />;
      case 'PENDING':
        return <Clock className="w-4 h-4 text-info" />;
      case 'FAILED':
        return <AlertCircle className="w-4 h-4 text-error" />;
    }
  }

  function getStatusBadge(status: FileStatus) {
    const styles = {
      PENDING: 'bg-info/10 text-info border-info/20',
      PROCESSING: 'bg-warning/10 text-warning border-warning/20',
      COMPLETED: 'bg-success/10 text-success border-success/20',
      FAILED: 'bg-error/10 text-error border-error/20',
    };
    return `px-2 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`;
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function getFileTypeDisplay(mimeType: string): string {
    if (mimeType.includes('pdf')) return 'PDF';
    if (mimeType.includes('word') || mimeType.includes('docx')) return 'Word';
    if (mimeType.includes('text')) return 'Text';
    return 'File';
  }

  function getProcessingIcon(iconType: string) {
    switch (iconType) {
      case 'queued':
        return <Clock className="w-4 h-4 text-info" />;
      case 'extracting':
        return <FileSearch className="w-4 h-4 text-warning" />;
      case 'chunking':
        return <Puzzle className="w-4 h-4 text-warning" />;
      case 'embedding':
        return <Cpu className="w-4 h-4 text-warning" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-error" />;
      default:
        return <Loader2 className="w-4 h-4 text-neutral-400" />;
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-8">
        <div className="flex justify-center items-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
      <div className="p-5 border-b border-neutral-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-neutral-400" />
            <h3 className="font-semibold text-neutral-900">Uploaded Files</h3>
          </div>
          {hasProcessingFiles && (
            <div className="flex items-center gap-2 text-sm text-warning">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Processing...</span>
            </div>
          )}
        </div>
      </div>

      {files.length === 0 ? (
        <div className="text-center py-12 px-6">
          <FileText className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <p className="text-neutral-600 font-medium mb-1">No files uploaded yet</p>
          <p className="text-sm text-neutral-500">Upload files above to get started</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr className="border-neutral-100">
                  <th className="text-neutral-500 font-medium text-xs uppercase">File</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase">Type</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase">Size</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase">Status</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase">Progress</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase">Chunks</th>
                  <th className="text-neutral-500 font-medium text-xs uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => {
                  const stageInfo = processingStages.get(file.id);
                  return (
                    <tr key={file.id} className="border-neutral-100 hover:bg-neutral-50">
                      <td>
                        <div>
                          <div className="font-medium text-neutral-900">{file.fileName}</div>
                          <div className="text-xs text-neutral-500">
                            {new Date(file.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="text-neutral-600 text-sm">{getFileTypeDisplay(file.fileType)}</span>
                      </td>
                      <td>
                        <span className="text-neutral-600 text-sm">{formatFileSize(file.fileSize)}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(file.status)}
                          <span className={getStatusBadge(file.status)}>
                            {file.status}
                          </span>
                        </div>
                      </td>
                      <td>
                        {stageInfo && (
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              {getProcessingIcon(stageInfo.iconType)}
                              <span className="text-sm text-neutral-700">
                                {stageInfo.description}
                              </span>
                            </div>
                            {(file.status === 'PENDING' || file.status === 'PROCESSING') && (
                              <span className="text-xs text-neutral-500">
                                ~{stageInfo.estimatedTimeRemaining}s remaining
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {file.status === 'COMPLETED' ? (
                          <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                            {file._count.chunks} chunks
                          </span>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="flex gap-1 justify-end">
                          {file.status === 'FAILED' && (
                            <button
                              onClick={() => handleRetry(file.id)}
                              className="btn btn-xs btn-ghost text-warning gap-1"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Retry
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(file.id, file.fileName)}
                            className="btn btn-xs btn-ghost text-error"
                            disabled={deleting === file.id}
                          >
                            {deleting === file.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Footer */}
          <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
            <div className="flex items-center justify-center gap-8 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-neutral-900">{files.length}</span>
                <span className="text-neutral-500">Total</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success" />
                <span className="font-semibold text-success">{files.filter((f) => f.status === 'COMPLETED').length}</span>
                <span className="text-neutral-500">Ready</span>
              </div>
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-warning" />
                <span className="font-semibold text-warning">{files.filter((f) => f.status === 'PROCESSING' || f.status === 'PENDING').length}</span>
                <span className="text-neutral-500">Processing</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
