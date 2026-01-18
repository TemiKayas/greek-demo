'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { logout } from '@/app/actions/auth';
import { useState, useRef } from 'react';
import gsap from 'gsap';

type User = {
  id: string;
  name: string | null;
  email: string;
  role: 'TEACHER' | 'STUDENT' | 'ADMIN';
} | null;

type Props = {
  user: User;
};

export default function Navigation({ user }: Props) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const signUpRef = useRef<HTMLAnchorElement>(null);
  const signOutRef = useRef<HTMLButtonElement>(null);

  async function handleSignOut() {
    setIsLoggingOut(true);
    await logout();
    router.push('/');
    router.refresh();
  }

  // GSAP animation handlers for Sign Up button
  function handleSignUpEnter() {
    if (signUpRef.current) {
      gsap.to(signUpRef.current, {
        scale: 1.03,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleSignUpLeave() {
    if (signUpRef.current) {
      gsap.to(signUpRef.current, {
        scale: 1,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleSignUpDown() {
    if (signUpRef.current) {
      gsap.to(signUpRef.current, {
        scale: 0.97,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  // GSAP animation handlers for Sign Out button
  function handleSignOutEnter() {
    if (signOutRef.current && !isLoggingOut) {
      gsap.to(signOutRef.current, {
        scale: 1.03,
        backgroundColor: '#F5F5F4',
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleSignOutLeave() {
    if (signOutRef.current) {
      gsap.to(signOutRef.current, {
        scale: 1,
        backgroundColor: '#FFFFFF',
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleSignOutDown() {
    if (signOutRef.current && !isLoggingOut) {
      gsap.to(signOutRef.current, {
        scale: 0.97,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  if (!user) {
    // Not logged in - show login/signup buttons
    return (
      <nav className="flex items-center gap-4">
        <Link
          href="/login"
          className="text-neutral-700 hover:text-primary font-medium transition-colors duration-200"
        >
          Log In
        </Link>
        <Link
          ref={signUpRef}
          href="/signup"
          className="bg-primary hover:bg-primary-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors duration-200 shadow-sm"
          onMouseEnter={handleSignUpEnter}
          onMouseLeave={handleSignUpLeave}
          onMouseDown={handleSignUpDown}
          onMouseUp={handleSignUpEnter}
        >
          Sign Up
        </Link>
      </nav>
    );
  }

  // Logged in - show navigation based on role
  return (
    <nav className="flex items-center gap-6">
      {user.role === 'TEACHER' && (
        <Link
          href="/classes"
          className="text-neutral-700 hover:text-primary font-medium transition-colors duration-200 text-sm"
        >
          Classes
        </Link>
      )}
      {user.role === 'STUDENT' && (
        <>
          <Link
            href="/dashboard"
            className="text-neutral-700 hover:text-primary font-medium transition-colors duration-200 text-sm"
          >
            Dashboard
          </Link>
          <Link
            href="/history"
            className="text-neutral-700 hover:text-primary font-medium transition-colors duration-200 text-sm"
          >
            History
          </Link>
        </>
      )}
      <div className="hidden md:flex items-center gap-3 text-xs text-neutral-600 border-l border-neutral-300 pl-6">
        <span className="font-semibold text-neutral-900">{user.name || user.email}</span>
      </div>
      <button
        ref={signOutRef}
        onClick={handleSignOut}
        className={`bg-white border border-neutral-300 text-neutral-700 font-medium px-4 py-1.5 rounded-md text-sm ${
          isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''
        }`}
        disabled={isLoggingOut}
        onMouseEnter={handleSignOutEnter}
        onMouseLeave={handleSignOutLeave}
        onMouseDown={handleSignOutDown}
        onMouseUp={handleSignOutEnter}
      >
        {isLoggingOut ? 'Signing out...' : 'Sign Out'}
      </button>
    </nav>
  );
}
