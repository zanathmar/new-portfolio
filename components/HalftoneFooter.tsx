'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useNearViewport } from './useNearViewport';

const IMAGE_WIDTH = 2494;
const IMAGE_HEIGHT = 908;

/**
 * The footer halftone, animated by an OGL displacement pass.
 * The static <picture> sits underneath as the no-JS / reduced-motion /
 * no-WebGL fallback and is faded out once the shader has its texture.
 */
export default function HalftoneFooter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const nearby = useNearViewport(containerRef, '1000px 0px');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const host = hostRef.current;
    if (!nearby || !container || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    setReady(false);

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    import('./halftoneEffect')
      .then(({ mountHalftone }) => {
        if (!cancelled) cleanup = mountHalftone(container, host, setReady);
      })
      .catch(() => {
        // The picture remains visible if the graphics module fails to load.
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [nearby]);

  return (
    <div
      ref={containerRef}
      className="relative z-0 block -mt-10 overflow-hidden mix-blend-multiply brightness-[1.041] sm:-mt-16 lg:-mt-24"
      style={{ aspectRatio: `${IMAGE_WIDTH} / ${IMAGE_HEIGHT}` }}
    >
      <picture
        className={`block h-full w-full transition-opacity duration-700 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <source media="(max-width: 767px)" srcSet="/assets/images/footer_mobile.webp" />
        <Image
          src="/assets/images/halftone_footer.png"
          alt=""
          width={IMAGE_WIDTH}
          height={IMAGE_HEIGHT}
          sizes="100vw"
          className="h-full w-full object-cover"
        />
      </picture>

      <div
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
