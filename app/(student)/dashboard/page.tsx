'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getStudentClasses } from '@/app/actions/class';
import { GraduationCap, Users, FileText, Plus, ArrowRight, X, Loader2 } from 'lucide-react';
import { fadeIn, staggerIn, scaleIn } from '@/lib/animations/gsap-utils';
import { PrimaryButton, SecondaryButton } from '@/app/components/AnimatedButtons';

type StudentClass = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  joinedAt: Date;
  teacher: {
    id: string;
    name: string;
    email: string;
  };
  _count: {
    files: number;
    memberships: number;
  };
};

export default function StudentDashboardPage() {
  const [classes, setClasses] = useState<StudentClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    // Animate on mount
    if (headerRef.current) {
      fadeIn(headerRef.current, { duration: 0.6 });
    }
    if (!loading) {
      if (classes.length > 0 && gridRef.current) {
        const cards = gridRef.current.querySelectorAll('.class-card');
        staggerIn(cards, { stagger: 0.1 });
      } else if (emptyRef.current) {
        scaleIn(emptyRef.current);
      }
    }
  }, [loading, classes.length]);

  async function loadClasses() {
    setLoading(true);
    const result = await getStudentClasses();
    if (result.success) {
      setClasses(result.data);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }

  function handleJoinClass(e: React.FormEvent) {
    e.preventDefault();
    if (inviteCode.trim()) {
      window.location.href = `/join/${inviteCode.trim().toUpperCase()}`;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        {/* Header */}
        <div ref={headerRef} className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 opacity-0">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-neutral-900">My Classes</h1>
            <p className="text-neutral-600 mt-2">
              Access learning materials and resources from your classes
            </p>
          </div>
          <div className="flex gap-3">
            <PrimaryButton
              type="button"
              onClick={() => setShowJoinModal(true)}
              showArrow={false}
            >
              <Plus className="w-5 h-5" />
              Join a Class
            </PrimaryButton>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-error-50 border-2 border-error text-error-900 px-6 py-4 rounded-lg mb-6">
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Classes Grid */}
        {classes.length === 0 ? (
          <div ref={emptyRef} className="bg-white rounded-2xl border-2 border-neutral-200 p-12 text-center opacity-0">
            <div className="max-w-md mx-auto">
              <div className="inline-flex p-4 bg-primary-100 rounded-full mb-6">
                <GraduationCap className="w-12 h-12 text-primary" strokeWidth={1.5} />
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-3">No classes yet</h2>
              <p className="text-neutral-600 mb-8">
                You haven&apos;t joined any classes. Ask your teacher for an invite code to get started.
              </p>
              <PrimaryButton
                type="button"
                onClick={() => setShowJoinModal(true)}
                showArrow={false}
              >
                <Plus className="w-5 h-5" />
                Join Your First Class
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((cls) => (
              <div key={cls.id} className="class-card group bg-white rounded-xl border-2 border-neutral-200 p-6 hover:border-primary hover:shadow-lg transition-all duration-300 opacity-0">
                <div className="mb-4">
                  <h2 className="text-xl font-bold text-neutral-900 mb-2 group-hover:text-primary transition-colors duration-300">
                    {cls.name}
                  </h2>
                  {cls.description && (
                    <p className="text-neutral-600 text-sm line-clamp-2">
                      {cls.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center text-sm text-neutral-600">
                    <GraduationCap className="w-4 h-4 mr-2 text-neutral-400" strokeWidth={2} />
                    <span>Teacher: {cls.teacher.name}</span>
                  </div>

                  <div className="flex items-center text-sm text-neutral-600">
                    <Users className="w-4 h-4 mr-2 text-neutral-400" strokeWidth={2} />
                    <span>{cls._count.memberships} students</span>
                  </div>

                  <div className="flex items-center text-sm text-neutral-600">
                    <FileText className="w-4 h-4 mr-2 text-neutral-400" strokeWidth={2} />
                    <span>{cls._count.files} files</span>
                  </div>

                  <div className="text-xs text-neutral-500 pt-2 border-t border-neutral-200">
                    Joined {new Date(cls.joinedAt).toLocaleDateString()}
                  </div>
                </div>

                <PrimaryButton
                  href={`/class/${cls.id}`}
                  className="w-full py-2.5"
                >
                  Open Class
                </PrimaryButton>
              </div>
            ))}
          </div>
        )}

        {/* Join Class Modal */}
        {showJoinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl animate-scale-in">
              <button
                onClick={() => {
                  setShowJoinModal(false);
                  setInviteCode('');
                }}
                className="absolute top-4 right-4 p-2 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-neutral-500" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <Plus className="w-8 h-8 text-primary" strokeWidth={2} />
                <h3 className="text-2xl font-bold text-neutral-900">Join a Class</h3>
              </div>

              <p className="text-neutral-600 mb-6">
                Have an invite code from your teacher? Enter it below to join your class.
              </p>

              <form onSubmit={handleJoinClass} className="space-y-4">
                <div>
                  <label htmlFor="modalInviteCode" className="block text-sm font-semibold text-neutral-700 mb-2">
                    Class Invite Code
                  </label>
                  <input
                    id="modalInviteCode"
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={6}
                    className="w-full px-6 py-4 text-center font-mono text-2xl tracking-[0.5em] border-2 border-neutral-300 rounded-lg focus:border-primary focus:shadow-[0_0_0_3px_rgba(13,127,234,0.1)] outline-none transition-all bg-white text-neutral-900 placeholder:text-neutral-400"
                    required
                    autoFocus
                  />
                  <p className="text-xs text-neutral-500 mt-2 text-center">
                    Enter the 6-character code from your teacher
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => {
                      setShowJoinModal(false);
                      setInviteCode('');
                    }}
                    className="flex-1 py-2.5"
                  >
                    Cancel
                  </SecondaryButton>
                  <PrimaryButton
                    type="submit"
                    className="flex-1 py-2.5"
                  >
                    Join Class
                  </PrimaryButton>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
