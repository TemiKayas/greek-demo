'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { getWorksheetsForStudent } from '@/app/actions/worksheet';
import { StudentWorksheetView } from './StudentWorksheetView';
import { FileQuestion, Loader2 } from 'lucide-react';
import gsap from 'gsap';

type Worksheet = {
  id: string;
  title: string;
  createdAt: Date;
  filePath: string;
};

export function StudentWorksheetList() {
  const params = useParams();
  const classId = params?.classId as string;

  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorksheet, setSelectedWorksheet] = useState<Worksheet | null>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const loadWorksheets = useCallback(async () => {
    setLoading(true);
    const result = await getWorksheetsForStudent(classId);
    if (result.success && result.data) {
      setWorksheets(result.data as Worksheet[]);
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    if (classId) {
      loadWorksheets();
    }
  }, [classId, loadWorksheets]);

  // Animate cards on load
  useEffect(() => {
    if (!loading && cardsRef.current) {
      const cards = cardsRef.current.querySelectorAll('.worksheet-card');
      gsap.fromTo(cards,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out' }
      );
    }
  }, [loading, worksheets]);

  if (selectedWorksheet) {
    return <StudentWorksheetView worksheet={selectedWorksheet} onBack={() => setSelectedWorksheet(null)} />;
  }

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
        {/* Header */}
        <div className="p-5 border-b border-neutral-100">
          <h2 className="font-semibold text-neutral-900">Worksheets</h2>
          <p className="text-sm text-neutral-500">Complete worksheets assigned by your teacher</p>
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
            <p className="text-neutral-500 max-w-sm mx-auto">
              Your teacher hasn&apos;t assigned any worksheets yet. Check back later!
            </p>
          </div>
        ) : (
          <div ref={cardsRef} className="p-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {worksheets.map((worksheet) => (
              <div
                key={worksheet.id}
                className="worksheet-card bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 hover:shadow-sm transition-all duration-200 opacity-0"
              >
                <h3 className="text-sm font-semibold text-neutral-900 line-clamp-2 leading-tight mb-1">{worksheet.title}</h3>
                <p className="text-xs text-neutral-500 mb-4">
                  Assigned {new Date(worksheet.createdAt).toLocaleDateString()}
                </p>
                <button
                  onClick={() => setSelectedWorksheet(worksheet)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
