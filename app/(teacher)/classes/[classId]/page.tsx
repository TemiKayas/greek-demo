'use client';

import { useEffect, useState, useCallback } from 'react';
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
import { FileUploadSection } from './components/FileUploadSection';
import { FileList } from './components/FileList';
import { ChatHistoryView } from './components/ChatHistoryView';
import { WorksheetHome } from './components/WorksheetHome';
import { DebugChunkInspector } from './components/DebugChunkInspector';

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
  const [activeTab, setActiveTab] = useState<'files' | 'students' | 'history' | 'worksheets' | 'debug'>('files');
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState<{ code: string; qr: string } | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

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
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-base-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="min-h-screen bg-base-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="alert alert-error">
            <span>{error || 'Class not found'}</span>
          </div>
          <Link href="/classes" className="btn btn-primary mt-4">
            ← Back to Classes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <div className="flex gap-2 mb-2">
              <Link href="/classes" className="btn btn-primary btn-sm">
                ← Back to Classes
              </Link>
              <Link href="/" className="btn btn-outline btn-sm border-base-content text-base-content hover:bg-base-200 hover:text-primary-content">
                Home
              </Link>
            </div>
            <h1 className="text-4xl font-bold text-base-content">{classData.name}</h1>
            {classData.description && (
              <p className="text-base-content/70 mt-2">{classData.description}</p>
            )}
          </div>
          <div className="dropdown dropdown-end">
            <label tabIndex={0} className="btn btn-outline border-base-content text-base-content hover:bg-base-200 hover:text-primary-content">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
              </svg>
            </label>
            <ul
              tabIndex={0}
              className="dropdown-content menu p-2 shadow bg-base-200 rounded-box w-52"
            >
              <li>
                <button onClick={handleDeleteClass} className="text-error-content hover:bg-error">
                  Delete Class
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Stats */}
        <div className="stats shadow mb-8 w-full bg-base-200">
          <div className="stat">
            <div className="stat-title text-primary-content/70">Students</div>
            <div className="stat-value text-primary-content">{classData.memberships.length}</div>
          </div>
          <div className="stat">
            <div className="stat-title text-primary-content/70">Files Uploaded</div>
            <div className="stat-value text-primary-content">{classData._count.files}</div>
          </div>
          <div className="stat">
            <div className="stat-title text-primary-content/70">Chat Conversations</div>
            <div className="stat-value text-primary-content">{classData._count.chatConversations}</div>
          </div>
          <div className="stat">
            <div className="stat-title text-primary-content/70">Worksheets</div>
            <div className="stat-value text-primary-content">{classData._count.worksheets}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs tabs-boxed mb-6 bg-base-200">
          <a
            className={`tab ${activeTab === 'files' ? 'tab-active bg-primary text-primary-content' : 'text-primary-content/80 hover:text-primary-content'}`}
            onClick={() => setActiveTab('files')}
          >
            Files ({classData._count.files})
          </a>
          <a
            className={`tab ${activeTab === 'students' ? 'tab-active bg-primary text-primary-content' : 'text-primary-content/80 hover:text-primary-content'}`}
            onClick={() => setActiveTab('students')}
          >
            Students ({classData.memberships.length})
          </a>
          <a
            className={`tab ${activeTab === 'history' ? 'tab-active bg-primary text-primary-content' : 'text-primary-content/80 hover:text-primary-content'}`}
            onClick={() => setActiveTab('history')}
          >
            Chat History ({classData._count.chatConversations})
          </a>
          <a
            className={`tab ${activeTab === 'worksheets' ? 'tab-active bg-primary text-primary-content' : 'text-primary-content/80 hover:text-primary-content'}`}
            onClick={() => setActiveTab('worksheets')}
          >
            Worksheets ({classData._count.worksheets})
          </a>
          <a
            className={`tab ${activeTab === 'debug' ? 'tab-active bg-warning text-warning-content' : 'text-primary-content/80 hover:text-primary-content'}`}
            onClick={() => setActiveTab('debug')}
          >
            Debug
          </a>
        </div>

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
          <div className="card bg-base-200 shadow-xl">
            <div className="card-body">
              <div className="flex justify-between items-center mb-4">
                <h2 className="card-title text-primary-content">Student Roster</h2>
                <button
                  onClick={handleGenerateCode}
                  className={`btn btn-primary btn-sm ${
                    generatingCode ? 'loading' : ''
                  }`}
                  disabled={generatingCode}
                >
                  {generatingCode ? 'Generating...' : 'Generate Invite Code'}
                </button>
              </div>

              {classData.memberships.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-primary-content/80 mb-4">
                    No students have joined yet
                  </p>
                  <p className="text-sm text-primary-content/70 mb-4">
                    Share an invite code with your students to get started
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr className="text-primary-content">
                        <th className="text-primary-content">Name</th>
                        <th className="text-primary-content">Email</th>
                        <th className="text-primary-content">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classData.memberships.map((membership) => (
                        <tr key={membership.id} className="text-primary-content/90 hover:bg-base-300">
                          <td className="text-primary-content">{membership.user.name}</td>
                          <td className="text-primary-content/80">{membership.user.email}</td>
                          <td className="text-primary-content/80">
                            {new Date(membership.joinedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {classData.inviteCodes.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold mb-3 text-primary-content">Active Invite Codes</h3>
                  <div className="space-y-3">
                    {classData.inviteCodes.filter(code => code.isActive).map((code) => (
                      <div
                        key={code.id}
                        className="flex items-center justify-between p-3 border border-primary-content/30 rounded-lg bg-base-300"
                      >
                        <div>
                          <p className="font-mono text-xl font-bold text-primary-content">{code.code}</p>
                          <p className="text-sm text-primary-content/70">
                            Used {code.usedCount} times
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => showInviteCode(code.code)}
                            className="btn btn-sm btn-outline border-primary-content text-primary-content hover:bg-primary hover:border-primary"
                          >
                            View QR
                          </button>
                          <button
                            onClick={() => copyInviteCode(code.code)}
                            className="btn btn-sm btn-primary"
                          >
                            Copy Link
                          </button>
                          <button
                            onClick={() => handleRevokeCode(code.id)}
                            className="btn btn-sm btn-error"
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

        {/* Debug Tab */}
        {activeTab === 'debug' && (
          <DebugChunkInspector classId={classId} />
        )}

        {/* QR Code Modal */}
        {showCodeModal && selectedCode && (
          <div className="modal modal-open">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Invite Students</h3>

              <div className="text-center space-y-4">
                <div className="bg-base-200 p-6 rounded-lg">
                  <p className="text-sm text-base-content/70 mb-2">
                    Invite Code
                  </p>
                  <p className="text-4xl font-mono font-bold tracking-wider">
                    {selectedCode.code}
                  </p>
                </div>

                <div className="bg-base-200 p-4 rounded-lg inline-block">
                  <Image
                    src={selectedCode.qr}
                    alt="QR Code"
                    width={192}
                    height={192}
                    className="w-48 h-48"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => copyInviteCode(selectedCode.code)}
                    className="btn btn-primary flex-1"
                  >
                    Copy Invite Link
                  </button>
                </div>

                <p className="text-sm text-base-content/60">
                  Students can scan this QR code or use the invite link
                </p>
              </div>

              <div className="modal-action">
                <button
                  onClick={() => {
                    setShowCodeModal(false);
                    setSelectedCode(null);
                  }}
                  className="btn"
                >
                  Close
                </button>
              </div>
            </div>
            <div
              className="modal-backdrop"
              onClick={() => setShowCodeModal(false)}
            ></div>
          </div>
        )}

        {/* Toast Notification */}
        {showToast && (
          <div className="toast toast-top toast-end z-50">
            <div className="alert alert-success shadow-lg">
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{toastMessage}</span>
              </div>
              <button onClick={() => setShowToast(false)} className="btn btn-sm btn-ghost">
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
