'use client';

import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export default function ScrollReveal({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const group = root.current!;
      // Split each heading and paragraph separately to preserve their accessible names.
      const text = SplitText.create(Array.from(group.children), { type: 'words', tag: 'span' });

      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: group, start: 'top 98%', end: 'top 65%', scrub: true },
      })
        .from(group, { rotation: 3, transformOrigin: 'left center', duration: 0.8 })
        .from(text.words, {
          opacity: 0.1,
          filter: 'blur(4px)',
          duration: 0.35,
          stagger: { amount: 0.65 },
        }, 0);

      return () => text.revert();
    });
    return () => media.revert();
  }, { scope: root });

  return <div ref={root} className={className}>{children}</div>;
}
