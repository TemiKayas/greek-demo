/**
 * GSAP Animation Utilities
 *
 * Subtle, professional animations for ClassChat platform.
 * Respects prefers-reduced-motion accessibility setting.
 *
 * Usage:
 * - Import animations in client components only ("use client")
 * - Use useEffect or event handlers to trigger animations
 * - All animations respect user motion preferences
 */

import { gsap } from 'gsap';

// ============================================================================
// MOTION PREFERENCES
// ============================================================================

/**
 * Check if user prefers reduced motion
 * Returns true if animations should be minimal/disabled
 */
export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Get animation duration based on motion preferences
 * Returns 0 if user prefers reduced motion, otherwise returns provided duration
 */
export const getAnimationDuration = (duration: number): number => {
  return prefersReducedMotion() ? 0 : duration;
};

// ============================================================================
// EASING PRESETS
// ============================================================================

export const ease = {
  // Smooth, natural easing
  smooth: 'power2.out',
  smoothIn: 'power2.in',
  smoothInOut: 'power2.inOut',

  // Snappy, responsive easing
  snappy: 'power3.out',
  snappyIn: 'power3.in',
  snappyInOut: 'power3.inOut',

  // Elastic, playful easing (use sparingly)
  elastic: 'elastic.out(1, 0.5)',
  bounce: 'bounce.out',

  // Linear (for continuous animations)
  linear: 'none',
} as const;

// ============================================================================
// FADE ANIMATIONS
// ============================================================================

/**
 * Fade in element
 */
export const fadeIn = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.5, delay = 0, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.fromTo(
    element,
    { opacity: 0 },
    {
      opacity: 1,
      duration: getAnimationDuration(duration),
      delay,
      ease: easingFn,
      onComplete,
    }
  );
};

/**
 * Fade out element
 */
export const fadeOut = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.3, delay = 0, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.to(element, {
    opacity: 0,
    duration: getAnimationDuration(duration),
    delay,
    ease: easingFn,
    onComplete,
  });
};

// ============================================================================
// SLIDE ANIMATIONS
// ============================================================================

/**
 * Slide in from bottom
 */
export const slideInUp = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    distance?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.6, delay = 0, distance = 30, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.fromTo(
    element,
    { opacity: 0, y: distance },
    {
      opacity: 1,
      y: 0,
      duration: getAnimationDuration(duration),
      delay,
      ease: easingFn,
      onComplete,
    }
  );
};

/**
 * Slide in from right
 */
export const slideInRight = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    distance?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.6, delay = 0, distance = 30, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.fromTo(
    element,
    { opacity: 0, x: distance },
    {
      opacity: 1,
      x: 0,
      duration: getAnimationDuration(duration),
      delay,
      ease: easingFn,
      onComplete,
    }
  );
};

/**
 * Slide in from left
 */
export const slideInLeft = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    distance?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.6, delay = 0, distance = 30, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.fromTo(
    element,
    { opacity: 0, x: -distance },
    {
      opacity: 1,
      x: 0,
      duration: getAnimationDuration(duration),
      delay,
      ease: easingFn,
      onComplete,
    }
  );
};

// ============================================================================
// SCALE ANIMATIONS
// ============================================================================

/**
 * Scale in (grow from center)
 */
export const scaleIn = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    from?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.4, delay = 0, from = 0.9, ease: easingFn = ease.smooth, onComplete } = options;

  return gsap.fromTo(
    element,
    { opacity: 0, scale: from },
    {
      opacity: 1,
      scale: 1,
      duration: getAnimationDuration(duration),
      delay,
      ease: easingFn,
      onComplete,
    }
  );
};

/**
 * Scale out (shrink to center)
 */
export const scaleOut = (
  element: gsap.TweenTarget,
  options: {
    duration?: number;
    delay?: number;
    to?: number;
    ease?: string;
    onComplete?: () => void;
  } = {}
) => {
  const { duration = 0.3, delay = 0, to = 0.9, ease: easingFn = ease.smoothIn, onComplete } = options;

  return gsap.to(element, {
    opacity: 0,
    scale: to,
    duration: getAnimationDuration(duration),
    delay,
    ease: easingFn,
    onComplete,
  });
};

// ============================================================================
// STAGGER ANIMATIONS
// ============================================================================

/**
 * Stagger animation for lists/grids
 */
export const staggerIn = (
  elements: gsap.TweenTarget,
  options: {
    duration?: number;
    stagger?: number;
    ease?: string;
    direction?: 'up' | 'down' | 'left' | 'right';
    distance?: number;
  } = {}
) => {
  const { duration = 0.5, stagger = 0.1, ease: easingFn = ease.smooth, direction = 'up', distance = 20 } = options;

  const from: gsap.TweenVars = { opacity: 0 };
  const to: gsap.TweenVars = { opacity: 1, duration: getAnimationDuration(duration), ease: easingFn, stagger };

  // Add direction-based movement
  switch (direction) {
    case 'up':
      from.y = distance;
      to.y = 0;
      break;
    case 'down':
      from.y = -distance;
      to.y = 0;
      break;
    case 'left':
      from.x = distance;
      to.x = 0;
      break;
    case 'right':
      from.x = -distance;
      to.x = 0;
      break;
  }

  return gsap.fromTo(elements, from, to);
};

// ============================================================================
// HOVER ANIMATIONS
// ============================================================================

/**
 * Subtle lift on hover (for cards, buttons)
 */
export const hoverLift = (element: HTMLElement) => {
  const onEnter = () => {
    if (prefersReducedMotion()) return;
    gsap.to(element, {
      y: -4,
      scale: 1.02,
      duration: 0.3,
      ease: ease.smooth,
    });
  };

  const onLeave = () => {
    if (prefersReducedMotion()) return;
    gsap.to(element, {
      y: 0,
      scale: 1,
      duration: 0.3,
      ease: ease.smooth,
    });
  };

  element.addEventListener('mouseenter', onEnter);
  element.addEventListener('mouseleave', onLeave);

  // Return cleanup function
  return () => {
    element.removeEventListener('mouseenter', onEnter);
    element.removeEventListener('mouseleave', onLeave);
  };
};

/**
 * Gentle scale on hover
 */
export const hoverScale = (element: HTMLElement, scale = 1.05) => {
  const onEnter = () => {
    if (prefersReducedMotion()) return;
    gsap.to(element, {
      scale,
      duration: 0.3,
      ease: ease.smooth,
    });
  };

  const onLeave = () => {
    if (prefersReducedMotion()) return;
    gsap.to(element, {
      scale: 1,
      duration: 0.3,
      ease: ease.smooth,
    });
  };

  element.addEventListener('mouseenter', onEnter);
  element.addEventListener('mouseleave', onLeave);

  return () => {
    element.removeEventListener('mouseenter', onEnter);
    element.removeEventListener('mouseleave', onLeave);
  };
};

// ============================================================================
// LOADING ANIMATIONS
// ============================================================================

/**
 * Infinite rotation (for loading spinners)
 */
export const spin = (element: gsap.TweenTarget, duration = 1) => {
  return gsap.to(element, {
    rotation: 360,
    duration: getAnimationDuration(duration),
    ease: ease.linear,
    repeat: -1,
  });
};

/**
 * Pulse animation (for loading states)
 */
export const pulse = (element: gsap.TweenTarget, scale = 1.1, duration = 1) => {
  if (prefersReducedMotion()) return;

  return gsap.to(element, {
    scale,
    duration: getAnimationDuration(duration / 2),
    ease: ease.smoothInOut,
    repeat: -1,
    yoyo: true,
  });
};

// ============================================================================
// PAGE TRANSITIONS
// ============================================================================

/**
 * Page enter animation
 */
export const pageEnter = (element: gsap.TweenTarget) => {
  return gsap.fromTo(
    element,
    { opacity: 0, y: 20 },
    {
      opacity: 1,
      y: 0,
      duration: getAnimationDuration(0.6),
      ease: ease.smooth,
    }
  );
};

/**
 * Page exit animation
 */
export const pageExit = (element: gsap.TweenTarget) => {
  return gsap.to(element, {
    opacity: 0,
    y: -20,
    duration: getAnimationDuration(0.4),
    ease: ease.smoothIn,
  });
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Kill all animations on element
 */
export const killAnimations = (element: gsap.TweenTarget) => {
  gsap.killTweensOf(element);
};

/**
 * Set element properties without animation
 */
export const set = (element: gsap.TweenTarget, props: gsap.TweenVars) => {
  gsap.set(element, props);
};

/**
 * Create timeline for complex animation sequences
 */
export const createTimeline = (options?: gsap.TimelineVars) => {
  return gsap.timeline(options);
};
