import { useEffect } from 'react';
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react';
import Lenis from 'lenis';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function MotionProvider({ children }) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}

export function PageTransition({ routeKey, children }) {
  return (
    <m.div
      key={routeKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
    >
      {children}
    </m.div>
  );
}

export function ScrollReveal({ children, className = '', delay = 0, y = 16 }) {
  return (
    <m.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.38, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function HeroTextReveal({ children, className = '', delay = 0 }) {
  return (
    <span className="block overflow-hidden">
      <m.span
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay, ease: EDITORIAL_EASE }}
        className={`block ${className}`}
      >
        {children}
      </m.span>
    </span>
  );
}
