'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { getClassFiles } from '@/app/actions/fileUpload';
import { FileText, File, Loader2, Eye, X, ExternalLink, CheckCircle } from 'lucide-react';
import gsap from 'gsap';

interface FileListSidebarProps {
  classId: string;
}

interface ClassFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  blobUrl: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: Date;
  _count: {
    chunks: number;
  };
}

export function FileListSidebar({ classId }: FileListSidebarProps) {
  const [files, setFiles] = useState<ClassFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState<ClassFile | null>(null);
  const filesRef = useRef<HTMLDivElement>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    const result = await getClassFiles(classId);
    if (result.success) {
      // Only show completed files to students
      setFiles(result.data.filter((f) => f.status === 'COMPLETED'));
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    loadFiles();
  }, [classId, loadFiles]);

  // Animate files on load
  useEffect(() => {
    if (!loading && filesRef.current) {
      const fileItems = filesRef.current.querySelectorAll('.file-item');
      gsap.fromTo(fileItems,
        { opacity: 0, x: 10 },
        { opacity: 1, x: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
      );
    }
  }, [loading, files]);

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function getFileIcon(mimeType: string) {
    if (mimeType.includes('pdf')) {
      return <FileText className="w-5 h-5 text-neutral-500" />;
    }
    if (mimeType.includes('word') || mimeType.includes('docx')) {
      return <FileText className="w-5 h-5 text-neutral-500" />;
    }
    return <File className="w-5 h-5 text-neutral-400" />;
  }

  function handleFileClick(file: ClassFile) {
    // Only preview PDFs
    if (file.fileType.includes('pdf')) {
      setPreviewFile(file);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-neutral-100 flex items-center justify-center">
          <FileText className="w-6 h-6 text-neutral-400" />
        </div>
        <p className="text-sm text-neutral-700 font-medium">
          No materials yet
        </p>
        <p className="text-xs text-neutral-500 mt-2">
          Your teacher will upload materials soon
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="font-semibold text-sm text-neutral-900 mb-4">Class Materials</h3>
      <div ref={filesRef} className="space-y-2">
        {files.map((file) => {
          const isPdf = file.fileType.includes('pdf');
          return (
            <div
              key={file.id}
              onClick={() => handleFileClick(file)}
              className={`file-item p-3 rounded-lg border transition-all duration-200 opacity-0 ${
                isPdf
                  ? 'bg-white border-neutral-200 hover:border-primary/50 hover:shadow-sm cursor-pointer'
                  : 'bg-neutral-50 border-neutral-100 cursor-default'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center">
                  {getFileIcon(file.fileType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate text-neutral-900" title={file.fileName}>
                      {file.fileName}
                    </p>
                    {isPdf && (
                      <Eye className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-neutral-500">
                      {formatFileSize(file.fileSize)}
                    </span>
                    <span className="text-xs text-neutral-300">•</span>
                    <span className="text-xs text-neutral-500">
                      {file._count.chunks} sections
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-4 border-t border-neutral-200">
        <div className="flex items-center justify-between text-xs">
          <span className="text-neutral-500">{files.length} file{files.length !== 1 ? 's' : ''} available</span>
          <span className="flex items-center gap-1.5 text-green-600">
            <CheckCircle className="w-3.5 h-3.5" />
            Ready
          </span>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-6xl h-[90vh] shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-neutral-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900">{previewFile.fileName}</h3>
                  <p className="text-xs text-neutral-500">
                    {formatFileSize(previewFile.fileSize)} • {previewFile._count.chunks} sections
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewFile(null)}
                className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden bg-neutral-100">
              <iframe
                src={previewFile.blobUrl}
                className="w-full h-full border-0"
                title={previewFile.fileName}
              />
            </div>
            <div className="p-4 border-t border-neutral-200 flex justify-between items-center bg-white">
              <a
                href={previewFile.blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Open in New Tab
              </a>
              <button
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
