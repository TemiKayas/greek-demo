'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getTeacherClasses, createClass } from '@/app/actions/class';
import { generateInviteQRCode } from '@/lib/utils/qr-code';
import { Users, FileText, Plus, QrCode, ExternalLink, X } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from '@/app/components/AnimatedButtons';

type Class = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  teacherId: string;
  _count: {
    memberships: number;
    files: number;
  };
  inviteCodes: Array<{
    id: string;
    classId: string;
    code: string;
    isActive: boolean;
    expiresAt: Date | null;
    createdAt: Date;
    createdBy: string | null;
    usedCount: number;
  }>;
};

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState<{ code: string; qr: string } | null>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  async function loadClasses() {
    setLoading(true);
    const result = await getTeacherClasses();
    if (result.success) {
      setClasses(result.data);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }

  async function handleCreateClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreating(true);

    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;

    const result = await createClass(formData);

    if (result.success) {
      setShowCreateModal(false);
      form.reset();
      await loadClasses();
    } else {
      setCreateError(result.error);
    }

    setCreating(false);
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
      <div className="min-h-screen bg-neutral-50 p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">My Classes</h1>
            <p className="text-neutral-500 mt-1">
              Manage your classes and invite students
            </p>
          </div>
          <PrimaryButton
            type="button"
            onClick={() => setShowCreateModal(true)}
            showArrow={false}
          >
            <Plus className="w-5 h-5" />
            Create Class
          </PrimaryButton>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Classes Grid */}
        {classes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm">
            <div className="text-center py-16 px-6">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold text-neutral-900 mb-2">No classes yet</h2>
              <p className="text-neutral-500 mb-6 max-w-sm mx-auto">
                Create your first class to start uploading materials and inviting students.
              </p>
              <PrimaryButton
                type="button"
                onClick={() => setShowCreateModal(true)}
              >
                Create Your First Class
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="bg-white rounded-xl border border-neutral-200 shadow-sm hover:shadow-md hover:border-neutral-300 transition-all duration-200"
              >
                <div className="p-5">
                  <h2 className="text-lg font-semibold text-neutral-900 mb-1">{cls.name}</h2>
                  {cls.description && (
                    <p className="text-neutral-500 text-sm line-clamp-2 mb-4">
                      {cls.description}
                    </p>
                  )}

                  <div className="flex items-center gap-6 py-3 border-t border-neutral-100">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-neutral-400" />
                      <span className="text-sm font-medium text-neutral-700">{cls._count.memberships}</span>
                      <span className="text-xs text-neutral-400">students</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-neutral-400" />
                      <span className="text-sm font-medium text-neutral-700">{cls._count.files}</span>
                      <span className="text-xs text-neutral-400">files</span>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <SecondaryButton
                      type="button"
                      onClick={() =>
                        cls.inviteCodes[0] && showInviteCode(cls.inviteCodes[0].code)
                      }
                      className="py-2 px-3 text-sm"
                      disabled={!cls.inviteCodes[0]}
                    >
                      <QrCode className="w-4 h-4" />
                      Invite
                    </SecondaryButton>
                    <PrimaryButton
                      href={`/classes/${cls.id}`}
                      className="flex-1 py-2 text-sm"
                    >
                      Open Class
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Class Modal */}
        {showCreateModal && (
          <div className="modal modal-open">
            <div className="modal-box bg-white max-w-md">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setCreateError(null);
                }}
                className="btn btn-sm btn-circle btn-ghost absolute right-3 top-3"
                disabled={creating}
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-semibold text-xl text-neutral-900 mb-1">Create New Class</h3>
              <p className="text-neutral-500 text-sm mb-6">Set up a new class for your students.</p>

              {createError && (
                <div className="alert alert-error mb-4 text-sm">
                  <span>{createError}</span>
                </div>
              )}

              <form onSubmit={handleCreateClass}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                      Class Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      placeholder="e.g., Introduction to Philosophy"
                      className="input input-bordered w-full bg-white text-neutral-900 placeholder:text-neutral-400"
                      required
                      disabled={creating}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                      Description <span className="text-neutral-400 font-normal">(optional)</span>
                    </label>
                    <textarea
                      name="description"
                      placeholder="What will students learn in this class?"
                      className="textarea textarea-bordered w-full bg-white text-neutral-900 placeholder:text-neutral-400 h-24"
                      disabled={creating}
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <SecondaryButton
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setCreateError(null);
                    }}
                    className="flex-1 py-2.5"
                    disabled={creating}
                  >
                    Cancel
                  </SecondaryButton>
                  <PrimaryButton
                    type="submit"
                    className="flex-1 py-2.5"
                    disabled={creating}
                    showArrow={!creating}
                  >
                    {creating ? (
                      <>
                        <span className="loading loading-spinner loading-sm"></span>
                        Creating...
                      </>
                    ) : (
                      'Create Class'
                    )}
                  </PrimaryButton>
                </div>
              </form>
            </div>
            <div className="modal-backdrop bg-black/50" onClick={() => !creating && setShowCreateModal(false)}></div>
          </div>
        )}

        {/* Invite Code Modal */}
        {showCodeModal && selectedCode && (
          <div className="modal modal-open">
            <div className="modal-box bg-white max-w-sm text-center">
              <button
                onClick={() => {
                  setShowCodeModal(false);
                  setSelectedCode(null);
                }}
                className="btn btn-sm btn-circle btn-ghost absolute right-3 top-3"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-semibold text-xl text-neutral-900 mb-6">Invite Students</h3>

              <div className="bg-neutral-100 rounded-xl p-6 mb-4">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-2">Invite Code</p>
                <p className="text-4xl font-mono font-bold tracking-wider text-neutral-900">
                  {selectedCode.code}
                </p>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-4 inline-block mb-4">
                <Image
                  src={selectedCode.qr}
                  alt="QR Code"
                  width={160}
                  height={160}
                  className="w-40 h-40"
                />
              </div>

              <PrimaryButton
                type="button"
                onClick={() => copyInviteCode(selectedCode.code)}
                className="w-full mb-3"
                showArrow={false}
              >
                <ExternalLink className="w-4 h-4" />
                Copy Invite Link
              </PrimaryButton>

              <p className="text-xs text-neutral-500">
                Share this code or QR with students to join the class
              </p>
            </div>
            <div className="modal-backdrop bg-black/50" onClick={() => setShowCodeModal(false)}></div>
          </div>
        )}
      </div>
    </div>
  );
}
