'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getClassDetails } from '@/app/actions/class';
import dynamic from 'next/dynamic';

const ChatInterface = dynamic(() => import('./components/ChatInterface').then(m => m.ChatInterface), { ssr: false });
const FileListSidebar = dynamic(() => import('./components/FileListSidebar').then(m => m.FileListSidebar), { ssr: false });
const StudentWorksheetList = dynamic(() => import('./components/StudentWorksheetList').then(m => m.StudentWorksheetList), { ssr: false });

import { ArrowLeft, MessageCircle, ClipboardList, PanelRightClose, PanelRightOpen, Loader2, AlertCircle } from 'lucide-react';
import gsap from 'gsap';

type ClassDetails = {
  id: string;
  name: string;
  description: string | null;
  teacher: {
    id: string;
    name: string;
  };
};

export default function StudentClassPage() {
  const params = useParams();
  const classId = params?.classId as string;

  const [classData, setClassData] = useState<ClassDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'worksheets'>('chat');
  const containerRef = useRef<HTMLDivElement>(null);

  const loadClassDetails = useCallback(async () => {
    setLoading(true);
    const result = await getClassDetails(classId);
    if (result.success) {
      setClassData(result.data);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    if (classId) {
      loadClassDetails();
    }
  }, [classId, loadClassDetails]);

  // Animate container on mount
  useEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(containerRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-neutral-500">Loading class...</p>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="min-h-screen bg-neutral-50 p-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-red-900">Unable to load class</h2>
              <p className="text-red-700 mt-1">{error || 'Class not found'}</p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 mt-6 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-screen flex flex-col bg-neutral-50">
      {/* Header */}
      <div className="bg-white border-b border-neutral-200 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900">{classData.name}</h1>
              <p className="text-xs text-neutral-500">
                Teacher: {classData.teacher.name}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            {sidebarOpen ? (
              <>
                <PanelRightClose className="w-4 h-4" />
                <span className="hidden sm:inline">Hide Files</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-4 h-4" />
                <span className="hidden sm:inline">Show Files</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Area */}
        <div className="flex-1 flex flex-col">
          {/* Tabs */}
          <div className="bg-white border-b border-neutral-200 px-6">
            <div className="flex gap-1">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'chat'
                    ? 'text-primary border-primary'
                    : 'text-neutral-500 border-transparent hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                Chat
              </button>
              <button
                onClick={() => setActiveTab('worksheets')}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'worksheets'
                    ? 'text-primary border-primary'
                    : 'text-neutral-500 border-transparent hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Worksheets
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'chat' && <ChatInterface classId={classId} />}
            {activeTab === 'worksheets' && <StudentWorksheetList />}
          </div>
        </div>

        {/* Sidebar */}
        {sidebarOpen && (
          <div className="w-80 border-l border-neutral-200 bg-white overflow-y-auto">
            <div className="p-4">
              <FileListSidebar classId={classId} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
