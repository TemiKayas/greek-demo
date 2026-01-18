'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, Shield, Users, BookCheck, Quote, Clock } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PrimaryButton, SecondaryButton } from './components/AnimatedButtons';
import { useSession } from 'next-auth/react';

// Register ScrollTrigger plugin
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function HomeClient() {
  const { data: session } = useSession();
  const [inviteCode, setInviteCode] = useState('');

  // Refs for animations
  const heroRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const joinSectionRef = useRef<HTMLDivElement>(null);
  const problemRef = useRef<HTMLDivElement>(null);
  const workflowRef = useRef<HTMLDivElement>(null);
  const studentRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero animation timeline
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Set initial states
      gsap.set(heroTextRef.current, { opacity: 0, y: 30 });
      gsap.set(joinSectionRef.current, { opacity: 0, y: 40 });

      // Animate hero text
      heroTl
        .to(heroTextRef.current, { opacity: 1, y: 0, duration: 0.8 })
        .to(joinSectionRef.current, { opacity: 1, y: 0, duration: 0.7 }, '-=0.4');

      // Scroll-triggered animations for sections below fold
      if (problemRef.current) {
        gsap.from(problemRef.current.querySelectorAll('.animate-item'), {
          scrollTrigger: {
            trigger: problemRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
          opacity: 0,
          y: 40,
          duration: 0.7,
          stagger: 0.15,
          ease: 'power2.out',
        });
      }

      if (workflowRef.current) {
        gsap.from(workflowRef.current.querySelectorAll('.workflow-step'), {
          scrollTrigger: {
            trigger: workflowRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
          opacity: 0,
          x: -30,
          duration: 0.6,
          stagger: 0.2,
          ease: 'power2.out',
        });
      }

      if (studentRef.current) {
        gsap.from(studentRef.current.querySelectorAll('.student-feature'), {
          scrollTrigger: {
            trigger: studentRef.current,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
          opacity: 0,
          y: 30,
          duration: 0.6,
          stagger: 0.15,
          ease: 'power2.out',
        });
      }

      if (ctaRef.current) {
        gsap.from(ctaRef.current, {
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
          opacity: 0,
          scale: 0.95,
          duration: 0.6,
          ease: 'power2.out',
        });
      }
    });

    return () => ctx.revert();
  }, []);

  function handleJoinClass(e: React.FormEvent) {
    e.preventDefault();
    if (inviteCode.trim()) {
      window.location.href = `/join/${inviteCode.trim().toUpperCase()}`;
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Hero Section - Text Left, Join Right */}
      <section ref={heroRef} className="relative overflow-hidden">
        {/* Subtle gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-white via-neutral-50 to-neutral-100" />

        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left - Text Content */}
            <div ref={heroTextRef}>
              <p className="text-primary font-medium text-sm tracking-wide uppercase mb-4">
                For Universities & Educators
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-bold text-neutral-900 leading-[1.1] mb-6">
                The Infinite Teaching Assistant
              </h1>
              <p className="text-lg text-neutral-600 leading-relaxed mb-8 max-w-lg">
                Deploy a private RAG-powered chatbot for your course in under sixty seconds.
                Pedagogically aligned with your materials. Powered by the world&apos;s most advanced LLMs.
              </p>
              <div className="flex flex-wrap gap-3">
                {session?.user ? (
                  // Logged in - show dashboard button based on role
                  <PrimaryButton href={session.user.role === 'TEACHER' ? '/classes' : '/dashboard'}>
                    Go to {session.user.role === 'TEACHER' ? 'Classes' : 'Dashboard'}
                  </PrimaryButton>
                ) : (
                  // Not logged in - show signup/signin
                  <>
                    <PrimaryButton href="/signup">
                      Get Started Free
                    </PrimaryButton>
                    <SecondaryButton href="/login">
                      Sign In
                    </SecondaryButton>
                  </>
                )}
              </div>
            </div>

            {/* Right - Join Class Card */}
            <div ref={joinSectionRef} className="lg:pl-8">
              <div className="bg-white rounded-2xl border border-neutral-200 shadow-lg p-8 max-w-md mx-auto lg:mx-0 lg:ml-auto">
                <div className="flex items-center gap-2 mb-5">
                  <Users className="w-6 h-6 text-primary" strokeWidth={2} />
                  <h3 className="text-xl font-semibold text-neutral-900">Join a Class</h3>
                </div>

                <p className="text-neutral-600 mb-6 text-sm">
                  Have an invite code from your instructor?
                </p>

                <form onSubmit={handleJoinClass} className="space-y-4">
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={6}
                    className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.4em] border border-neutral-300 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all bg-white text-neutral-900 placeholder:text-neutral-400"
                    required
                  />
                  <PrimaryButton type="button" className="w-full">
                    Join Class
                  </PrimaryButton>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem / Solution Section */}
      <section ref={problemRef} className="py-20 lg:py-28 bg-white border-t border-neutral-100">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 animate-item max-w-3xl mx-auto">
            <h2 className="text-3xl lg:text-4xl font-bold text-neutral-900 mb-4">
              University-Level Depth Meets AI Precision
            </h2>
            <p className="text-lg text-neutral-600 leading-relaxed">
              General-purpose AI often lacks the nuance of specialized university courses.
              ClassChat bridges that gap by grounding advanced LLMs directly in your specific
              lectures, slide decks, and research papers.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 animate-item max-w-5xl mx-auto">
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-100 text-center">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 mx-auto">
                <BookCheck className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Course-Specific</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                AI responses are grounded in your exact curriculum, not generic internet knowledge.
              </p>
            </div>
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-100 text-center">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 mx-auto">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Pedagogically Safe</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Guardrails ensure students stay aligned with your teaching methodology.
              </p>
            </div>
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-100 text-center">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 mx-auto">
                <Quote className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Fully Cited</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Every response points back to specific slides or pages in your materials.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Professor Workflow Section */}
      <section ref={workflowRef} className="py-20 lg:py-28 bg-neutral-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <p className="text-primary font-medium text-sm tracking-wide uppercase mb-3">
              For Instructors
            </p>
            <h2 className="text-3xl lg:text-4xl font-bold text-neutral-900 mb-4">
              Zero Prep. Total Coverage.
            </h2>
          </div>

          <div className="space-y-5 max-w-2xl mx-auto">
            <div className="workflow-step flex gap-5 items-start bg-white rounded-xl p-6 border border-neutral-200">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Upload className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 mb-1">Upload Your Archive</h3>
                <p className="text-neutral-600 text-sm leading-relaxed">
                  Drop in PDFs, PowerPoints, or syllabus notes. No special formatting required.
                </p>
              </div>
            </div>

            <div className="workflow-step flex gap-5 items-start bg-white rounded-xl p-6 border border-neutral-200">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 mb-1">Set the Guardrails</h3>
                <p className="text-neutral-600 text-sm leading-relaxed">
                  The AI is locked to your data, ensuring students stay on track with your specific methodology.
                </p>
              </div>
            </div>

            <div className="workflow-step flex gap-5 items-start bg-white rounded-xl p-6 border border-neutral-200">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 mb-1">Scale Your Support</h3>
                <p className="text-neutral-600 text-sm leading-relaxed">
                  Provide every student with a 1-on-1 tutor that knows your course as well as you do.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Student Experience Section */}
      <section ref={studentRef} className="py-20 lg:py-28 bg-white border-t border-neutral-100">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <p className="text-primary font-medium text-sm tracking-wide uppercase mb-3">
              For Students
            </p>
            <h2 className="text-3xl lg:text-4xl font-bold text-neutral-900 mb-4">
              Study Smarter, Not Wider
            </h2>
            <p className="text-lg text-neutral-600">
              No more guessing which online resources are accurate. Get instant answers that are:
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="student-feature text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <BookCheck className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Syllabus-Correct</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Aligned with your instructor&apos;s specific teaching and course objectives.
              </p>
            </div>

            <div className="student-feature text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Quote className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Fully Cited</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Every response points back to the specific slide or page in your materials.
              </p>
            </div>

            <div className="student-feature text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-semibold text-neutral-900 mb-2">Always Available</h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Office hours that never close. Get help whenever you need it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-24 bg-neutral-50">
        <div className="max-w-6xl mx-auto px-6">
          <div
            ref={ctaRef}
            className="bg-white rounded-2xl p-10 lg:p-14 text-center border border-neutral-200 shadow-sm max-w-3xl mx-auto"
          >
            <h3 className="text-2xl lg:text-3xl font-bold text-neutral-900 mb-4">
              {session?.user ? 'Continue where you left off' : 'Ready to transform your course?'}
            </h3>
            <p className="text-neutral-600 mb-8 max-w-xl mx-auto">
              {session?.user
                ? 'Access your classes, manage materials, and help your students succeed.'
                : 'Create classes, upload course materials, and empower your students with AI-assisted learning.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {session?.user ? (
                <PrimaryButton href={session.user.role === 'TEACHER' ? '/classes' : '/dashboard'} className="px-8">
                  Go to {session.user.role === 'TEACHER' ? 'Classes' : 'Dashboard'}
                </PrimaryButton>
              ) : (
                <>
                  <PrimaryButton href="/signup" className="px-8">
                    Get Started Free
                  </PrimaryButton>
                  <SecondaryButton href="/login" className="px-8">
                    Sign In
                  </SecondaryButton>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
