'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useNearViewport } from '../../components/useNearViewport';
import styles from './travel.module.css';

const photos = [
  { src: '/assets/images/travel1.jpg', caption: 'Team 5 ' },
  { src: '/assets/images/travel2.jpg', caption: 'Cruising in Sunset' },
  { src: '/assets/images/travel3.jpg', caption: 'Pyramid of Giza' },
  { src: '/assets/images/travel4.jpg', caption: 'Budapest Parliament Building' },
  { src: '/assets/images/travel5.jpg', caption: 'Media Team' },
  { src: '/assets/images/travel6.jpg', caption: 'Volendam' },
];

function PhotoStack({ index, preload }: { index: number; preload: boolean }) {
  // Keep the cover in the initial HTML without fetching the other five photos.
  const stack = preload ? photos : photos.slice(0, 1);
  return stack.map(({ src }, i) => (
    <Image
      key={src}
      src={src}
      alt=""
      fill
      className="object-cover"
      sizes="(max-width: 700px) 70vw, 24vw"
      draggable={false}
      loading={preload ? 'eager' : 'lazy'}
      data-current={i === index}
    />
  ));
}

function TravelGallery() {
  const gallery = useRef<HTMLButtonElement>(null);
  const nearby = useNearViewport(gallery);
  const [index, setIndex] = useState(0);
  const next = () => setIndex(i => (i + 1) % photos.length);

  return (
    <button
      ref={gallery}
      type="button"
      className={`${styles.gallery} relative col-start-1 mt-[4.7vw] aspect-[5/6] w-[23.3vw] self-start
        max-[700px]:row-start-2 max-[700px]:mt-0 max-[700px]:w-[70vw]
        max-[700px]:justify-self-center`}
      onClick={next}
      aria-label={`0${index + 1} / 0${photos.length} → Next travel photo. Showing ${photos[index].caption}`}
    >
      <PhotoStack index={index} preload={nearby || index > 0} />
      <span
        className={`${styles.counter} absolute bottom-3 right-3 z-[2] bg-[#111112] px-2 py-1 font-teko
          text-[14px] font-semibold leading-[1.2]`}
        aria-hidden="true"
      >
        0{index + 1} / 0{photos.length} &nbsp; →
      </span>
    </button>
  );
}

function TravelPreview() {
  const section = useRef<HTMLElement>(null);
  const nearby = useNearViewport(section);
  const preview = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const heading = section.current.querySelector('svg');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    function align() {
      const { top, bottom, height } = heading.getBoundingClientRect();
      const vh = window.innerHeight;
      // Short headings need less travel so the label clears the stats on phones.
      const range = Math.min(vh * .88, height * 1.5);
      const digit = Math.min(1, Math.max(0, 1 - (vh - top) / range));
      const label = Math.min(1, Math.max(0, (bottom / vh - .78) / .65));
      heading.style.setProperty('--digit-shift', `${16 * digit * digit * (3 - 2 * digit)}%`);
      heading.style.setProperty('--label-shift', `${9 * label * label}%`);
    }

    function configure() {
      if (reduced.matches) {
        window.removeEventListener('scroll', align);
        window.removeEventListener('resize', align);
        heading.style.removeProperty('--digit-shift');
        heading.style.removeProperty('--label-shift');
        return;
      }
      align();
      window.addEventListener('scroll', align, { passive: true });
      window.addEventListener('resize', align);
    }

    configure();
    reduced.addEventListener('change', configure);
    return () => {
      reduced.removeEventListener('change', configure);
      window.removeEventListener('scroll', align);
      window.removeEventListener('resize', align);
    };
  }, []);

  useEffect(() => {
    const target = section.current;
    const layer = preview.current;
    const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let timer: number;
    let lastFrame = 0;
    let lastChange = 0;
    let distance = 0;
    let x = 0, y = 0, goalX = 0, goalY = 0;
    let vx = 0, vy = 0;
    let maxX = 0, maxY = 0;

    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
      target.removeAttribute('data-gallery-active');
    }

    function glide(now: number) {
      // A critically damped spring keeps its velocity when the pointer reverses.
      // At 900 ms less than 0.02% of a single step remains.
      const dt = Math.max(0, now - lastFrame);
      lastFrame = now;
      const rate = 1 / 80;
      const decay = Math.exp(-rate * dt);
      const dx = x - goalX, dy = y - goalY;
      const cx = (vx + rate * dx) * dt, cy = (vy + rate * dy) * dt;
      vx = (vx - rate * cx) * decay;
      vy = (vy - rate * cy) * decay;
      const oldX = x, oldY = y;
      x = goalX + (dx + cx) * decay;
      y = goalY + (dy + cy) * decay;

      const settled = Math.hypot(x - goalX, y - goalY) < .25 && Math.hypot(vx, vy) < .003;
      if (settled) {
        x = goalX;
        y = goalY;
        vx = vy = 0;
      }
      layer.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      // Count travel along the visible path, ignoring rapid pointer jitter.
      distance += Math.hypot(x - oldX, y - oldY);
      if (now - lastChange >= 460 && distance >= Math.max(120, innerWidth * .13)) {
        distance = 0;
        lastChange = now;
        setIndex(i => (i + 1) % photos.length);
      }
      frame = settled ? 0 : requestAnimationFrame(glide);
    }

    function move(event: PointerEvent) {
      if (!motion.matches || event.pointerType !== 'mouse') return;
      const entering = !target.hasAttribute('data-gallery-active');
      if (entering) {
        maxX = innerWidth - layer.offsetWidth - 8;
        maxY = innerHeight - layer.offsetHeight - 8;
        lastChange = performance.now();
        distance = vx = vy = 0;
        target.setAttribute('data-gallery-active', '');
      }
      goalX = Math.max(8, Math.min(maxX, event.clientX + innerWidth * .015));
      goalY = Math.max(8, Math.min(maxY, event.clientY - innerWidth * .0125));
      if (entering) {
        x = goalX;
        y = goalY;
      }
      if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(glide);
      }
      clearTimeout(timer);
      timer = window.setTimeout(stop, 1550);
    }

    target.addEventListener('pointermove', move);
    target.addEventListener('pointerleave', stop);
    target.addEventListener('pointercancel', stop);
    motion.addEventListener('change', stop);
    window.addEventListener('resize', stop);
    window.addEventListener('blur', stop);
    return () => {
      stop();
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerleave', stop);
      target.removeEventListener('pointercancel', stop);
      motion.removeEventListener('change', stop);
      window.removeEventListener('resize', stop);
      window.removeEventListener('blur', stop);
    };
  }, []);

  return (
    <section ref={section} className={`${styles.travel} pb-[4vw] pt-[5vw] uppercase text-white`} aria-labelledby="country-count">
      <h2 className={styles.total} id="country-count">
        <span className="sr-only">21 countries</span>
        <svg className="w-full overflow-visible" viewBox="0 0 1000 680" aria-hidden="true" fill="currentColor">
          <path d="M35 660V548C35 427 101 362 202 295C272 249 307 220 307 174C307 134 285 111 246 111C202 111 180 143 180 198V218H42V196C42 73 114 0 248 0C373 0 448 63 448 172C448 265 395 316 299 385C219 441 184 481 181 535H458V660Z"/>
          <path d="M489 127C596 127 624 78 631 0H765V521H620V245H489Z"/>
          <text x="497" y="658" textLength="493" lengthAdjust="spacingAndGlyphs">Countries</text>
        </svg>
      </h2>
      <div
        ref={preview}
        className={`${styles.preview} pointer-events-none fixed left-0 top-0 z-[12] aspect-[5/6]
          w-[min(19vw,38svh)] opacity-0`}
        aria-hidden="true"
      >
        {nearby && <PhotoStack index={index} preload />}
      </div>
    </section>
  );
}

export default function TravelHistory() {
  return (
    <>
      <TravelPreview />
      <section
        className="grid grid-cols-[49.5%_1fr] grid-rows-[auto_1fr] px-[1.2vw] pb-[9vw] pt-[4.5vw] uppercase
          text-white
          max-[700px]:grid-cols-[1fr] max-[700px]:gap-y-[9vw] max-[700px]:px-[5vw]
          max-[700px]:pb-[14vw] max-[700px]:pt-[8vw]"
        aria-labelledby="travel-history"
      >
        <h3
          id="travel-history"
          className="font-display text-[4.1vw] font-bold leading-[.92] tracking-[-.055em]
            max-[700px]:text-[9vw]"
        >
          Travel history <em className="travel-subtitle">Since 2025</em>
        </h3>
        <TravelGallery />
        <dl className={`${styles.stats} grid grid-cols-2 gap-y-[6vw] font-condensed font-semibold max-[700px]:gap-y-[8vw]`}>
          <div>
            <dt>Continents</dt>
            <dd>3</dd>
          </div>
          <div>
            <dt>Total kilometers <br />traveled</dt>
            <dd className={styles.distance}>33.876</dd>
          </div>
          <div>
            <dt>Flight <br />hours</dt>
            <dd>52</dd>
          </div>
          <div>
            <dt>Countries <br />in one day</dt>
            <dd>3</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
