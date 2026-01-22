'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Navigation from './Navigation';
import Link from 'next/link';
import gsap from 'gsap';

export default function Header() {
  const { data: session } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const logoRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  function handleLogoHover() {
    if (logoRef.current) {
      const letters = logoRef.current.querySelectorAll('.logo-letter');
      // Kill any running animations to prevent conflicts
      gsap.killTweensOf(letters);
      // Animate letters up with a wave effect on hover
      gsap.to(letters, {
        y: -5,
        duration: 0.4,
        stagger: {
          each: 0.03,
          from: 'start',
        },
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }

  function handleLogoLeave() {
    if (logoRef.current) {
      const letters = logoRef.current.querySelectorAll('.logo-letter');
      // Kill any running animations to prevent glitches
      gsap.killTweensOf(letters);
      // Animate letters back down smoothly
      gsap.to(letters, {
        y: 0,
        duration: 0.3,
        stagger: {
          each: 0.02,
          from: 'start',
        },
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  }

  const logoText = 'ClassChat';

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${
      scrolled
        ? 'bg-white/95 backdrop-blur-md border-b border-neutral-200 shadow-sm'
        : 'bg-white border-b border-neutral-100'
    }`}>
      <div className="max-w-6xl mx-auto px-6">
        <div className={`flex items-center justify-between transition-all duration-300 ${
          scrolled ? 'h-14' : 'h-16'
        }`}>
          <Link
            href="/"
            className="group flex items-center"
            onMouseEnter={handleLogoHover}
            onMouseLeave={handleLogoLeave}
          >
            <span ref={logoRef} className="text-2xl font-bold tracking-tight">
              {logoText.split('').map((letter, idx) => (
                <span
                  key={idx}
                  className="logo-letter inline-block"
                  style={{
                    color: letter === 'C' ? '#0D7FEA' : '#1A1A19'
                  }}
                >
                  {letter}
                </span>
              ))}
            </span>
          </Link>
          <Navigation user={session?.user || null} />
        </div>
      </div>
    </header>
  );
}
