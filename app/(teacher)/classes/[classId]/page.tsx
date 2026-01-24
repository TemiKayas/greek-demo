'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  getClassDetails,
  generateNewInviteCode,
  revokeInviteCode,
  deleteClass,
} from '@/app/actions/class';
import { generateInviteQRCode } from '@/lib/utils/qr-code';
import dynamic from 'next/dynamic';

const FileUploadSection = dynamic(() => import('./components/FileUploadSection').then(m => m.FileUploadSection), { ssr: false });
const FileList = dynamic(() => import('./components/FileList').then(m => m.FileList), { ssr: false });
const ChatHistoryView = dynamic(() => import('./components/ChatHistoryView').then(m => m.ChatHistoryView), { ssr: false });
const WorksheetHome = dynamic(() => import('./components/WorksheetHome').then(m => m.WorksheetHome), { ssr: false });

import {
  ArrowLeft,
  Users,
  FileText,
  MessageSquare,
  ClipboardList,
  MoreHorizontal,
  Trash2,
  QrCode,
  Copy,
  X,
  Plus,
  CheckCircle,
  Share2,
} from 'lucide-react';
import { PrimaryButton, SecondaryButton } from '@/app/components/AnimatedButtons';
import gsap from 'gsap';

type ClassDetails = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  teacherId: string;
  teacher: {
    id: string;
    name: string;
    email: string;
  };
  memberships: Array<{
    id: string;
    role: string;
    classId: string;
    userId: string;
    joinedAt: Date;
    user: {
      id: string;
      name: string;
      email: string;
    };
  }>;
  inviteCodes: Array<{
    id: string;
    code: string;
    isActive: boolean;
    expiresAt: Date | null;
    createdAt: Date;
    usedCount: number;
    classId: string;
    createdBy: string | null;
  }>;
  files: Array<{
    id: string;
    classId: string;
    fileName: string;
    fileType: string;
    fileSize: number;
    blobUrl: string;
    uploadedBy: string;
    status: string;
    errorMessage: string | null;
    createdAt: Date;
  }>;
  _count: {
    memberships: number;
    files: number;
    chatConversations: number;
    worksheets: number;
  };
};

export default function ClassDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params?.classId as string;

  const [classData, setClassData] = useState<ClassDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'files' | 'students' | 'history' | 'worksheets'>('files');
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState<{ code: string; qr: string } | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const qrModalRef = useRef<HTMLDivElement>(null);
  const qrContentRef = useRef<HTMLDivElement>(null);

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

  function handleFileUploadComplete() {
    setRefreshTrigger((prev) => prev + 1);
  }

  function handleProcessingComplete() {
    setToastMessage('All files have finished processing!');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 5000);
  }

  async function handleGenerateCode() {
    setGeneratingCode(true);
    const result = await generateNewInviteCode(classId);
    if (result.success) {
      await loadClassDetails();
    }
    setGeneratingCode(false);
  }

  async function handleRevokeCode(codeId: string) {
    if (!confirm('Are you sure you want to deactivate this invite code?')) return;

    const result = await revokeInviteCode(codeId);
    if (result.success) {
      await loadClassDetails();
    }
  }

  async function handleDeleteClass() {
    if (
      !confirm(
        'Are you sure you want to delete this class? This action cannot be undone.'
      )
    )
      return;

    const result = await deleteClass(classId);
    if (result.success) {
      router.push('/classes');
    } else {
      alert(result.error);
    }
  }

  async function showInviteCode(code: string) {
    const qrDataUrl = await generateInviteQRCode(code);
    setSelectedCode({ code, qr: qrDataUrl });
    setShowCodeModal(true);
  }

  function copyInviteCode(code: string) {
    const baseUrl = window.location.origin;
    const inviteUrl = `${baseUrl}/join/${code}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Animate QR modal when it opens
  useEffect(() => {
    if (showCodeModal && qrContentRef.current) {
      gsap.fromTo(qrContentRef.current,
        { opacity: 0, scale: 0.95, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [showCodeModal]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="min-h-screen bg-neutral-50 p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="alert alert-error mb-4">
            <span>{error || 'Class not found'}</span>
          </div>
          <PrimaryButton href="/classes" showArrow={false}>
            <ArrowLeft className="w-4 h-4" />
            Back to Classes
          </PrimaryButton>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'files', label: 'Files', count: classData._count.files, icon: FileText },
    { id: 'students', label: 'Students', count: classData.memberships.length, icon: Users },
    { id: 'history', label: 'Chat History', count: classData._count.chatConversations, icon: MessageSquare },
    { id: 'worksheets', label: 'Worksheets', count: classData._count.worksheets, icon: ClipboardList },
  ] as const;

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-6 py-5">
          <div className="flex items-start justify-between">
            <div>
              <Link
                href="/classes"
                className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900 mb-3 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Classes
              </Link>
              <h1 className="text-2xl font-bold text-neutral-900">{classData.name}</h1>
              {classData.description && (
                <p className="text-neutral-500 mt-1 text-sm max-w-2xl">{classData.description}</p>
              )}
            </div>

            <div className="dropdown dropdown-end">
              <label tabIndex={0} className="btn btn-ghost btn-sm">
                <MoreHorizontal className="w-5 h-5 text-neutral-500" />
              </label>
              <ul tabIndex={0} className="dropdown-content menu p-2 shadow-lg bg-white rounded-lg w-48 border border-neutral-200">
                <li>
                  <button onClick={handleDeleteClass} className="text-error hover:bg-error/10">
                    <Trash2 className="w-4 h-4" />
                    Delete Class
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Stats Row */}
          <div className="mt-6 pt-6 border-t border-neutral-100">
            <div className="flex items-center justify-center gap-3">
              {[
                { label: 'Students', value: classData.memberships.length, icon: Users, color: 'bg-primary/10 text-primary' },
                { label: 'Files', value: classData._count.files, icon: FileText, color: 'bg-success/10 text-success' },
                { label: 'Conversations', value: classData._count.chatConversations, icon: MessageSquare, color: 'bg-info/10 text-info' },
                { label: 'Worksheets', value: classData._count.worksheets, icon: ClipboardList, color: 'bg-warning/10 text-warning' },
              ].map((stat, index) => (
                <div key={stat.label} className="flex items-center">
                  <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-neutral-300 transition-colors">
                    <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center`}>
                      <stat.icon className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <div className="text-lg font-bold text-neutral-900">{stat.value}</div>
                      <div className="text-xs text-neutral-500">{stat.label}</div>
                    </div>
                  </div>
                  {index < 3 && <div className="w-px h-8 bg-neutral-200 mx-3" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-neutral-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 hover:border-neutral-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                <span className={`px-1.5 py-0.5 rounded text-xs ${
                  activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-neutral-100 text-neutral-500'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Files Tab */}
        {activeTab === 'files' && (
          <div className="space-y-6">
            <FileUploadSection
              classId={classId}
              onUploadComplete={handleFileUploadComplete}
            />
            <FileList
              classId={classId}
              refreshTrigger={refreshTrigger}
              onProcessingComplete={handleProcessingComplete}
            />
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
            <div className="p-5 border-b border-neutral-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-neutral-900">Student Roster</h2>
                  <p className="text-sm text-neutral-500 mt-0.5">
                    {classData.memberships.length} student{classData.memberships.length !== 1 ? 's' : ''} enrolled
                  </p>
                </div>
                <PrimaryButton
                  type="button"
                  onClick={handleGenerateCode}
                  className="py-2 text-sm"
                  disabled={generatingCode}
                  showArrow={false}
                >
                  {generatingCode ? (
                    <span className="loading loading-spinner loading-xs"></span>
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Generate Invite Code
                </PrimaryButton>
              </div>
            </div>

            {classData.memberships.length === 0 ? (
              <div className="text-center py-12 px-6">
                <Users className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <p className="text-neutral-600 font-medium mb-1">No students yet</p>
                <p className="text-sm text-neutral-500">
                  Share an invite code with your students to get started
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr className="border-neutral-100">
                      <th className="text-neutral-500 font-medium text-xs uppercase">Name</th>
                      <th className="text-neutral-500 font-medium text-xs uppercase">Email</th>
                      <th className="text-neutral-500 font-medium text-xs uppercase">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classData.memberships.map((membership) => (
                      <tr key={membership.id} className="border-neutral-100 hover:bg-neutral-50">
                        <td className="text-neutral-900 font-medium">{membership.user.name}</td>
                        <td className="text-neutral-600">{membership.user.email}</td>
                        <td className="text-neutral-500 text-sm">
                          {new Date(membership.joinedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Active Invite Codes */}
            {classData.inviteCodes.filter(c => c.isActive).length > 0 && (
              <div className="p-5 border-t border-neutral-100">
                <h3 className="font-medium text-neutral-900 mb-3">Active Invite Codes</h3>
                <div className="space-y-2">
                  {classData.inviteCodes.filter(code => code.isActive).map((code) => (
                    <div
                      key={code.id}
                      className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg border border-neutral-200"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-lg font-bold text-neutral-900">{code.code}</span>
                        <span className="text-xs text-neutral-500 bg-neutral-200 px-2 py-0.5 rounded">
                          Used {code.usedCount}x
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => showInviteCode(code.code)}
                          className="btn btn-sm btn-ghost gap-1"
                        >
                          <QrCode className="w-4 h-4" />
                          QR
                        </button>
                        <button
                          onClick={() => copyInviteCode(code.code)}
                          className="btn btn-sm btn-ghost gap-1"
                        >
                          <Copy className="w-4 h-4" />
                          Copy
                        </button>
                        <button
                          onClick={() => handleRevokeCode(code.id)}
                          className="btn btn-sm btn-ghost text-error"
                        >
                          Deactivate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat History Tab */}
        {activeTab === 'history' && (
          <ChatHistoryView classId={classId} />
        )}

        {/* Worksheets Tab */}
        {activeTab === 'worksheets' && (
          <WorksheetHome />
        )}
      </div>

      {/* QR Code Modal */}
      {showCodeModal && selectedCode && (
        <div
          ref={qrModalRef}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => {
            setShowCodeModal(false);
            setSelectedCode(null);
            setCopied(false);
          }}
        >
          <div
            ref={qrContentRef}
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-primary-600 px-6 py-4 text-white text-center relative">
              <button
                onClick={() => {
                  setShowCodeModal(false);
                  setSelectedCode(null);
                  setCopied(false);
                }}
                className="absolute right-3 top-3 p-1.5 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-2">
                <Share2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg">Invite Students</h3>
              <p className="text-white/80 text-xs mt-0.5">Share this code with your class</p>
            </div>

            {/* Content */}
            <div className="p-5">
              {/* Invite Code Display */}
              <div className="bg-neutral-50 rounded-xl p-4 mb-4 border border-neutral-200">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1 text-center">Invite Code</p>
                <p className="text-3xl font-mono font-bold tracking-[0.3em] text-neutral-900 text-center">
                  {selectedCode.code}
                </p>
              </div>

              {/* QR Code */}
              <div className="flex justify-center mb-4">
                <div className="bg-white rounded-lg p-3 border-2 border-neutral-200 shadow-sm">
                  <Image
                    src={selectedCode.qr}
                    alt="QR Code"
                    width={140}
                    height={140}
                    className="w-36 h-36"
                  />
                </div>
              </div>

              {/* Copy Button */}
              <PrimaryButton
                type="button"
                onClick={() => copyInviteCode(selectedCode.code)}
                className="w-full"
                showArrow={false}
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Invite Link
                  </>
                )}
              </PrimaryButton>

              <p className="text-xs text-neutral-500 text-center mt-3">
                Scan the QR code or visit <span className="font-medium text-neutral-700">/join</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {showToast && (
        <div className="toast toast-top toast-end z-50">
          <div className="alert bg-white border border-neutral-200 shadow-lg">
            <CheckCircle className="w-5 h-5 text-success" />
            <span className="text-neutral-900">{toastMessage}</span>
            <button onClick={() => setShowToast(false)} className="btn btn-sm btn-ghost">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
