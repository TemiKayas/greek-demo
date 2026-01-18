'use client';

import { useState, useEffect } from 'react';
import { uploadMultipleClassFiles } from '@/app/actions/fileUpload';
import { Upload, FileText, CheckCircle, AlertCircle, AlertTriangle, Loader2 } from 'lucide-react';

type UploadStage = 'idle' | 'validating' | 'uploading' | 'creating' | 'processing' | 'complete';

interface FileUploadSectionProps {
  classId: string;
  onUploadComplete?: () => void;
}

export function FileUploadSection({ classId, onUploadComplete }: FileUploadSectionProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<UploadStage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
      setError(null);
      setSuccess(null);
    }
  }

  // Block navigation during upload
  useEffect(() => {
    if (!uploading) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Upload in progress. Are you sure you want to leave?';
      return e.returnValue;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [uploading]);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setUploading(true);
    setUploadStage('validating');

    // Store form reference before async operation (React synthetic events are pooled)
    const form = e.currentTarget;

    try {
      const formData = new FormData(form);

      console.log('[UI] Starting file upload...');
      console.log('[UI] FormData files:', formData.getAll('files'));

      // Simulate stage progression for better UX
      // (In reality, server does all at once, but we show stages)
      setUploadStage('validating');
      await new Promise(resolve => setTimeout(resolve, 500));

      setUploadStage('uploading');
      const uploadStartTime = Date.now();

      const result = await uploadMultipleClassFiles(classId, formData);

      const uploadDuration = Date.now() - uploadStartTime;

      // Show creating/processing stages if upload was quick
      if (uploadDuration < 2000) {
        setUploadStage('creating');
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      console.log('[UI] Upload result:', result);

      if (result.success) {
        const { uploadedFiles } = result.data;

        setUploadStage('processing');
        await new Promise(resolve => setTimeout(resolve, 300));

        // Show success message (in atomic mode, all succeed or all fail)
        if (uploadedFiles.length > 0) {
          setSuccess(
            `Successfully uploaded ${uploadedFiles.length} file(s)! Processing in background...`
          );
          setUploadStage('complete');
          form.reset();
          setSelectedFiles([]);
        }

        onUploadComplete?.();
      } else {
        console.error('[UI] Upload failed:', result.error);
        setError(result.error);
        setUploadStage('idle');
      }
    } catch (err) {
      console.error('[UI] Upload exception:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to upload files: ${errorMessage}`);
      setUploadStage('idle');
    } finally {
      setUploading(false);
      // Reset to idle after showing complete
      setTimeout(() => setUploadStage('idle'), 2000);
    }
  }

  const stageInfo = {
    validating: { title: 'Validating files...', desc: 'Checking file types and sizes' },
    uploading: { title: 'Uploading to storage...', desc: 'Transferring files to cloud storage' },
    creating: { title: 'Creating records...', desc: 'Saving file information' },
    processing: { title: 'Starting processing...', desc: 'Files will be processed shortly' },
    complete: { title: 'Upload complete!', desc: 'All files uploaded successfully' },
  };

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
      <div className="p-5 border-b border-neutral-100">
        <div className="flex items-center gap-3">
          <Upload className="w-5 h-5 text-neutral-400" />
          <div>
            <h3 className="font-semibold text-neutral-900">Upload Class Materials</h3>
            <p className="text-sm text-neutral-500 mt-0.5">
              PDF, DOCX, or TXT files. All files must succeed or the upload will be cancelled.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleUpload} className="p-5">
        <div className="border-2 border-dashed border-neutral-200 rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
          <input
            type="file"
            name="files"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            className="hidden"
            id="file-upload"
            required
            disabled={uploading}
            multiple
            onChange={handleFileSelect}
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-700 font-medium mb-1">
              {selectedFiles.length > 0
                ? `${selectedFiles.length} file(s) selected`
                : 'Click to select files'}
            </p>
            <p className="text-sm text-neutral-500">
              or drag and drop (max 50MB each, 250MB total)
            </p>
          </label>
        </div>

        {selectedFiles.length > 0 && (
          <div className="mt-4 p-3 bg-neutral-50 rounded-lg">
            <p className="text-sm text-neutral-600 mb-2 font-medium">Selected files:</p>
            <div className="space-y-1">
              {selectedFiles.map((file, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-neutral-700">
                  <FileText className="w-4 h-4 text-neutral-400" />
                  <span>{file.name}</span>
                  <span className="text-neutral-400">({(file.size / 1024).toFixed(1)} KB)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 rounded-lg bg-success/10 border border-success/20 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
            <span className="text-sm text-success">{success}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-error/10 border border-error/20 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-error flex-shrink-0" />
            <span className="text-sm text-error">{error}</span>
          </div>
        )}

        {/* Upload Stage Progress */}
        {uploading && uploadStage !== 'idle' && (
          <div className="mt-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
            <div className="flex items-center gap-3 mb-3">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
              <div className="flex-1">
                <p className="font-medium text-neutral-900">
                  {stageInfo[uploadStage as keyof typeof stageInfo]?.title}
                </p>
                <p className="text-sm text-neutral-500">
                  {stageInfo[uploadStage as keyof typeof stageInfo]?.desc}
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-200 rounded-full h-1.5">
              <div
                className="bg-primary h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: uploadStage === 'validating' ? '25%' :
                         uploadStage === 'uploading' ? '50%' :
                         uploadStage === 'creating' ? '75%' :
                         uploadStage === 'processing' ? '90%' :
                         '100%'
                }}
              ></div>
            </div>

            <div className="flex items-center gap-2 mt-3 text-xs text-warning">
              <AlertTriangle className="w-4 h-4" />
              <span>Do not close this page or navigate away</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary w-full mt-4 gap-2"
          disabled={uploading || selectedFiles.length === 0}
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              Upload {selectedFiles.length > 0 ? `${selectedFiles.length} File(s)` : 'Files'}
            </>
          )}
        </button>
      </form>

      <div className="px-5 pb-5">
        <div className="border-t border-neutral-100 pt-4">
          <p className="text-xs text-neutral-500 font-medium mb-2">Supported formats:</p>
          <div className="flex gap-4 text-xs text-neutral-500">
            <span>PDF (.pdf)</span>
            <span>Word (.docx)</span>
            <span>Text (.txt)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
