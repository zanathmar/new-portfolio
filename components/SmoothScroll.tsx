'use client';

import Lenis from '@studio-freight/lenis';
import { useEffect } from 'react';

export default function SmoothScroll() {
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let lenis: Lenis | undefined;
    let frame: number;

    function tick(time: number) {
      lenis?.raf(time);
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenis = undefined;
    }

    function configure() {
      stop();
      if (!motion.matches) return;

      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.92 });
      frame = requestAnimationFrame(tick);
    }

    // Yield to native anchor, keyboard and scrollbar navigation during inertia.
    function interrupt() {
      if (!lenis?.isScrolling) return;
      lenis.stop();
      lenis.start();
    }

    configure();
    motion.addEventListener('change', configure);
    window.addEventListener('pointerdown', interrupt);
    window.addEventListener('keydown', interrupt);
    return () => {
      stop();
      motion.removeEventListener('change', configure);
      window.removeEventListener('pointerdown', interrupt);
      window.removeEventListener('keydown', interrupt);
    };
  }, []);

  return null;
}
