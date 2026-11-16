'use client';

import { useRef, type ReactNode } from 'react';

interface TiltProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation on each axis, in degrees. */
  max?: number;
  /** Scale applied while the pointer is inside the card. */
  scale?: number;
}

const PERSPECTIVE = 1000;

/**
 * A quiet CSS-only 3D tilt. The wrapper keeps a stable hit area while the
 * inner element rotates, so the pointer never fights the transformed card.
 * Mouse only — touch and reduced-motion users get the plain card.
 */
export default function Tilt({
  children,
  className = '',
  max = 6,
  scale = 1.012,
}: TiltProps) {
  const innerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const el = innerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    el.style.transitionDuration = '120ms';
    el.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${(-y * max).toFixed(
      2
    )}deg) rotateY(${(x * max).toFixed(2)}deg) scale(${scale})`;
  };

  const reset = () => {
    const el = innerRef.current;
    if (!el) return;

    el.style.transitionDuration = '450ms';
    el.style.transform = `perspective(${PERSPECTIVE}px) rotateX(0deg) rotateY(0deg) scale(1)`;
  };

  return (
    <div
      className={className}
      data-tilt
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <div
        ref={innerRef}
        style={{
          transform: `perspective(${PERSPECTIVE}px) rotateX(0deg) rotateY(0deg)`,
          transitionProperty: 'transform',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transitionDuration: '450ms',
        }}
      >
        {children}
      </div>
    </div>
  );
}
