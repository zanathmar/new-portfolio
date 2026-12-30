'use client';

import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  variant?: 'words' | 'items';
}

export default function ScrollReveal({ children, className, variant = 'words' }: ScrollRevealProps) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const group = root.current!;
      const scrollTrigger = { trigger: group, start: 'top 98%', end: 'top 65%', scrub: true };
      if (variant === 'items') {
        gsap.from(group.children, {
          scrollTrigger,
          y: 36,
          opacity: 0,
          stagger: 0.12,
          duration: 0.65,
          ease: 'power2.out',
        });
        return;
      }

      // Word spans preserve the text and spaces. Paragraphs cannot use aria-label.
      const text = SplitText.create(group.querySelectorAll('h2, h3, p'), {
        type: 'words', tag: 'span', aria: 'none',
      });

      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger,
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
