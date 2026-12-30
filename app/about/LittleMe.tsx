'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { useNearViewport } from '../../components/useNearViewport';
import Signature from './Signature';
import styles from './littleMe.module.css';

const photos = [
  { file: 'minime2', label: 'Switzerland, 2013', alt: 'Baby Izzan with his family by a mountain lake' },
  { file: 'minime4', label: 'Osaka, 2012', alt: 'Izzan eating an ice cream cone on the sidewalk' },
  { file: 'minime1', label: 'The Louvre, Paris', alt: 'Izzan lining up his fingertips with the tip of the Louvre pyramid' },
  { file: 'minime3', label: 'Tokyo, Japan', alt: 'Izzan in a red shirt beneath Tokyo Skytree' },
  { file: 'minime5', label: 'Paris, 2013', alt: 'Izzan smiling in front of the Eiffel Tower' },
];

export default function LittleMe() {
  const track = useRef<HTMLDivElement>(null);
  const nearby = useNearViewport(track);
  const stage = useRef<HTMLDivElement>(null);
  const collage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const container = track.current;
    const panel = stage.current;
    const strip = collage.current;
    let lead = 0;
    let distance = 0;

    function pan() {
      // Start drifting on entry and finish just after the sticky panel releases.
      const progress = (lead - container.getBoundingClientRect().top) / distance;
      strip.style.setProperty('--progress', String(Math.min(1, Math.max(0, progress))));
    }

    function measure() {
      lead = strip.offsetWidth * .12;
      distance = container.offsetHeight - panel.offsetHeight + lead + strip.offsetWidth * .04;
      pan();
    }

    function configure() {
      container.toggleAttribute('data-motion', !reduced.matches);
      if (reduced.matches) {
        window.removeEventListener('scroll', pan);
        window.removeEventListener('resize', measure);
        return;
      }
      measure();
      window.addEventListener('scroll', pan, { passive: true });
      window.addEventListener('resize', measure);
    }

    configure();
    reduced.addEventListener('change', configure);
    return () => {
      reduced.removeEventListener('change', configure);
      window.removeEventListener('scroll', pan);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <section className="mb-40 text-white" aria-labelledby="little-me">
      <div ref={track} className={styles.track}>
        <div ref={stage} className={`${styles.stage} grid place-items-center overflow-clip`}>
          <div ref={collage} className={`${styles.collage} relative text-paper-muted`}>
            <p className={`${styles.note} absolute text-balance font-brier font-normal leading-[.94]`}>
              My first shot at pixel‑perfect positioning. Off by a few.
              <Signature className="-rotate-[7deg] text-accent" />
            </p>
            {photos.map(({ file, label, alt }) => (
              <figure key={file} className={`absolute ${styles[file]}`}>
                <figcaption className="absolute font-bold uppercase leading-[1.1] tracking-tight">{label}</figcaption>
                <Image
                  src={`/assets/images/${file}.jpg`}
                  alt={alt}
                  className="object-cover"
                  fill
                  sizes={file === 'minime1' ? '(max-aspect-ratio: 4/5) 94vw, 50vw' : '(max-aspect-ratio: 4/5) 38vw, 19vw'}
                  loading={nearby ? 'eager' : 'lazy'}
                  fetchPriority="low"
                />
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
