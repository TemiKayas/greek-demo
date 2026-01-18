'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { getWorksheetsForClass, deleteWorksheet } from '@/app/actions/worksheet';
import { WorksheetGenerator } from './WorksheetGenerator';
import { TeacherWorksheetView } from './TeacherWorksheetView';
import { WorksheetPreview } from './WorksheetPreview';
import { ClipboardList, Plus, Eye, Users, Trash2, X, FileQuestion, Loader2 } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from '@/app/components/AnimatedButtons';
import gsap from 'gsap';

type Worksheet = {
  id: string;
  title: string;
  createdAt: Date;
  filePath: string;
};

type WorksheetData = {
  title: string;
  questions: Array<{
    question_text: string;
    type: 'multiple_choice' | 'true_false' | 'short_answer' | 'paragraph';
    options?: string[];
    right_answer: string | null;
  }>;
};

export function WorksheetHome() {
  const params = useParams();
  const classId = params?.classId as string;

  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);
  const [viewingSubmissionsFor, setViewingSubmissionsFor] = useState<Worksheet | null>(null);
  const [previewData, setPreviewData] = useState<WorksheetData | null>(null);
  const [previewingWorksheet, setPreviewingWorksheet] = useState<Worksheet | null>(null);

  const loadWorksheets = useCallback(async () => {
    setLoading(true);
    const result = await getWorksheetsForClass(classId);
    if (result.success && result.data) {
      setWorksheets(result.data);
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    if (classId) {
      loadWorksheets();
    }
  }, [classId, loadWorksheets]);

  function handleWorksheetGenerated(data: WorksheetData) {
    setPreviewData(data);
    setShowGeneratorModal(false);
  }

  async function handleSaveNewWorksheet(data: WorksheetData) {
    try {
      // Send worksheet data to API (server will upload to blob and save to database)
      const response = await fetch('/api/worksheet/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId,
          title: data.title,
          worksheetData: data,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save worksheet');
      }

      // Clear preview and reload list
      setPreviewData(null);
      loadWorksheets();
    } catch (error) {
      console.error('Error saving worksheet:', error);
      throw error;
    }
  }

  async function handleSaveExistingWorksheet(data: WorksheetData) {
    if (!previewingWorksheet) return;

    try {
      // Send updated worksheet data to API (server will update blob and database)
      const updateResponse = await fetch('/api/worksheet/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheetId: previewingWorksheet.id,
          title: data.title,
          worksheetData: data,
        }),
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(errorData.error || 'Failed to update worksheet');
      }

      // Clear preview and reload
      setPreviewingWorksheet(null);
      loadWorksheets();
    } catch (error) {
      console.error('Error updating worksheet:', error);
      throw error;
    }
  }

  async function handlePreviewExistingWorksheet(worksheet: Worksheet) {
    try {
      const response = await fetch(worksheet.filePath);
      const data = await response.json();
      setPreviewingWorksheet(worksheet);
      setPreviewData(data);
    } catch (error) {
      console.error('Error loading worksheet for preview:', error);
      alert('Failed to load worksheet');
    }
  }

  function handleCancelPreview() {
    setPreviewData(null);
    setPreviewingWorksheet(null);
  }

  async function handleDeleteWorksheet(worksheet: Worksheet) {
    const confirmMessage = `Are you sure you want to delete "${worksheet.title}"?\n\nThis will also delete all student submissions for this worksheet.\n\nThis action cannot be undone.`;

    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      const result = await deleteWorksheet(worksheet.id);

      if (result.success) {
        alert('Worksheet deleted successfully');
        loadWorksheets();
      } else {
        alert(`Failed to delete worksheet: ${result.error}`);
      }
    } catch (error) {
      console.error('Error deleting worksheet:', error);
      alert('Failed to delete worksheet. Please try again.');
    }
  }

  const containerRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Animate cards on load
    if (!loading && cardsRef.current) {
      const cards = cardsRef.current.querySelectorAll('.worksheet-card');
      gsap.fromTo(cards,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out' }
      );
    }
  }, [loading, worksheets]);

  // Show preview if worksheet data exists
  if (previewData) {
    return (
      <div className="p-4">
        <WorksheetPreview
          initialData={previewData}
          classId={classId}
          onSave={previewingWorksheet ? handleSaveExistingWorksheet : handleSaveNewWorksheet}
          onCancel={handleCancelPreview}
          isNewWorksheet={!previewingWorksheet}
        />
      </div>
    );
  }

  if (viewingSubmissionsFor) {
    return <TeacherWorksheetView worksheet={viewingSubmissionsFor} onBack={() => setViewingSubmissionsFor(null)} />;
  }

  return (
    <div ref={containerRef}>
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
        {/* Header */}
        <div className="p-5 border-b border-neutral-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <ClipboardList className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-neutral-900">Worksheets</h2>
                <p className="text-sm text-neutral-500">Create and manage AI-generated worksheets</p>
              </div>
            </div>
            <PrimaryButton
              type="button"
              onClick={() => setShowGeneratorModal(true)}
              showArrow={false}
            >
              <Plus className="w-4 h-4" />
              Create Worksheet
            </PrimaryButton>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : worksheets.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <FileQuestion className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">No worksheets yet</h3>
            <p className="text-neutral-500 mb-6 max-w-sm mx-auto">
              Create AI-generated worksheets from your uploaded class materials to test student understanding.
            </p>
            <PrimaryButton
              type="button"
              onClick={() => setShowGeneratorModal(true)}
            >
              Create Your First Worksheet
            </PrimaryButton>
          </div>
        ) : (
          <div ref={cardsRef} className="p-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {worksheets.map((worksheet) => (
              <div
                key={worksheet.id}
                className="worksheet-card bg-neutral-50 rounded-xl border border-neutral-200 p-5 hover:border-primary/50 hover:shadow-md transition-all duration-200 opacity-0"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white border border-neutral-200 flex items-center justify-center flex-shrink-0">
                      <ClipboardList className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-neutral-900 line-clamp-2 leading-tight">{worksheet.title}</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {new Date(worksheet.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handlePreviewExistingWorksheet(worksheet)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 hover:border-neutral-400 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    Preview
                  </button>
                  <button
                    onClick={() => setViewingSubmissionsFor(worksheet)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-primary bg-primary/10 border border-primary/20 rounded-lg hover:bg-primary/20 transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    Submissions
                  </button>
                  <button
                    onClick={() => handleDeleteWorksheet(worksheet)}
                    className="p-2 text-neutral-400 hover:text-error hover:bg-error/10 rounded-lg transition-colors"
                    title="Delete worksheet"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generator Modal */}
      {showGeneratorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900">Generate New Worksheet</h3>
                  <p className="text-sm text-neutral-500">Create questions from your class materials</p>
                </div>
              </div>
              <button
                onClick={() => setShowGeneratorModal(false)}
                className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[calc(90vh-120px)]">
              <WorksheetGenerator onWorksheetGenerated={handleWorksheetGenerated} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
