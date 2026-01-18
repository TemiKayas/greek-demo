'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';

// Animated Primary Button Component (Blue with arrow)
export function PrimaryButton({
  href,
  children,
  className = '',
  type = 'link',
  disabled = false,
  onClick,
  showArrow = true,
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
  type?: 'link' | 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
  showArrow?: boolean;
}) {
  const buttonRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null);
  const arrowRef = useRef<SVGSVGElement>(null);

  function handleMouseEnter() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1.02,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
    if (arrowRef.current && showArrow) {
      gsap.to(arrowRef.current, {
        x: 4,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseLeave() {
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
    if (arrowRef.current && showArrow) {
      gsap.to(arrowRef.current, {
        x: 0,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseDown() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 0.98,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseUp() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1.02,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  const baseClass = `bg-primary hover:bg-primary-600 text-white font-medium py-3 px-6 rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`;

  if (type === 'button' || type === 'submit' || !href) {
    return (
      <button
        ref={buttonRef as React.RefObject<HTMLButtonElement>}
        type={type === 'submit' ? 'submit' : 'button'}
        className={baseClass}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
        {showArrow && <ArrowRight ref={arrowRef} className="w-4 h-4" />}
      </button>
    );
  }

  return (
    <Link
      ref={buttonRef as React.RefObject<HTMLAnchorElement>}
      href={href}
      className={baseClass}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      {children}
      {showArrow && <ArrowRight ref={arrowRef} className="w-4 h-4" />}
    </Link>
  );
}

// Animated Secondary Button Component (White/Ghost style)
export function SecondaryButton({
  href,
  children,
  className = '',
  type = 'link',
  disabled = false,
  onClick,
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
  type?: 'link' | 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
}) {
  const buttonRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null);

  function handleMouseEnter() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1.02,
        backgroundColor: '#F5F5F4',
        borderColor: '#A8A8A3',
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseLeave() {
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1,
        backgroundColor: '#FFFFFF',
        borderColor: '#D4D4D0',
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseDown() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 0.98,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  function handleMouseUp() {
    if (disabled) return;
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 1.02,
        duration: 0.1,
        ease: 'power2.out',
      });
    }
  }

  const baseClass = `bg-white border border-neutral-300 text-neutral-700 font-medium py-3 px-6 rounded-xl inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`;

  if (type === 'button' || type === 'submit' || !href) {
    return (
      <button
        ref={buttonRef as React.RefObject<HTMLButtonElement>}
        type={type === 'submit' ? 'submit' : 'button'}
        className={baseClass}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      ref={buttonRef as React.RefObject<HTMLAnchorElement>}
      href={href}
      className={baseClass}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      {children}
    </Link>
  );
}
