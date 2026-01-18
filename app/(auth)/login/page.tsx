'use client';

import { useState, useRef, useLayoutEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '@/app/actions/auth';
import gsap from 'gsap';
import { PrimaryButton, SecondaryButton } from '@/app/components/AnimatedButtons';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const backLinkRef = useRef<HTMLAnchorElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);
  const formElementsRef = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Set initial states
      gsap.set([backLinkRef.current, headerRef.current, formCardRef.current], {
        opacity: 0,
        y: 20,
      });

      // Animate in sequence
      tl.to(backLinkRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.4,
      })
        .to(
          headerRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
          },
          '-=0.2'
        )
        .to(
          formCardRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
          },
          '-=0.3'
        );

      // Stagger form field containers (not inputs directly to avoid style conflicts)
      if (formElementsRef.current) {
        const fieldContainers = formElementsRef.current.querySelectorAll('.form-field');
        gsap.fromTo(
          fieldContainers,
          { opacity: 0, x: -15 },
          { opacity: 1, x: 0, duration: 0.4, stagger: 0.1, delay: 0.3, ease: 'power2.out' }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);

    try {
      const result = await login(formData);

      if (result.success) {
        // Redirect based on user role
        const redirectPath = result.data.role === 'TEACHER' ? '/classes' : '/dashboard';
        router.push(redirectPath);
        router.refresh();
      } else {
        setError(result.error);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="min-h-screen flex items-center justify-center bg-neutral-50 px-4 py-6"
    >
      <div className="w-full max-w-sm">
        {/* Back to Home - Top Left */}
        <div className="mb-4">
          <Link
            ref={backLinkRef}
            href="/"
            className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to home
          </Link>
        </div>

        {/* Header */}
        <div ref={headerRef} className="mb-5">
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">
            Welcome back
          </h1>
          <p className="text-sm text-neutral-500">
            Sign in to continue to ClassChat
          </p>
        </div>

        {/* Form Card */}
        <div
          ref={formCardRef}
          className="bg-white rounded-xl shadow-lg border border-neutral-200 p-6"
        >
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-error/10 border border-error/20 flex items-start gap-2">
              <svg
                className="w-4 h-4 text-error flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm text-error">{error}</span>
            </div>
          )}

          <form ref={formElementsRef} onSubmit={handleSubmit} className="space-y-4">
            <div className="form-field space-y-1.5">
              <label className="text-sm font-medium text-neutral-700" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all text-sm"
                required
                autoComplete="email"
                disabled={isLoading}
              />
            </div>

            <div className="form-field space-y-1.5">
              <label className="text-sm font-medium text-neutral-700" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                name="password"
                placeholder="Enter your password"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all text-sm"
                required
                autoComplete="current-password"
                disabled={isLoading}
              />
            </div>

            <div className="form-field pt-2">
              <PrimaryButton
                type="submit"
                className="w-full py-2.5"
                disabled={isLoading}
                showArrow={!isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="loading loading-spinner loading-sm"></span>
                    Signing in...
                  </span>
                ) : (
                  'Sign in'
                )}
              </PrimaryButton>
            </div>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-neutral-500">OR</span>
            </div>
          </div>

          <div className="text-center">
            <p className="text-sm text-neutral-600">
              Don&apos;t have an account?{' '}
              <Link
                href="/signup"
                className="font-medium text-primary hover:text-primary-600 transition-colors"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
