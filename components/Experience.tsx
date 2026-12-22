'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import { ChevronDown, ChevronUp, Clock, GraduationCap, Users } from 'lucide-react';
import styles from './Experience.module.css';

interface Entry {
  title: string;
  org: string;
  type: string;
  start: string;
  end: string;
  period: string;
  duration: string;
  description: string;
  students?: string;
  classes?: number;
  image: string;
}

const teaching = {
  title: 'IT Trainer',
  type: 'Volunteer',
  duration: '1 week',
  description: 'Taught students how to build web pages with HTML, CSS, and JavaScript.',
};

const entries: Entry[] = [
  {
    title: 'Junior Consultant',
    org: 'Veda Praxis',
    type: 'Internship',
    start: '2026-11-01',
    end: '2027-02-28',
    period: 'Nov 2026 – Feb 2027',
    duration: '3 months',
    description: 'Project details will be added soon.',
    image: '/assets/images/veda.png',
  },
  {
    title: 'Information System Intern',
    org: 'Kementerian Komunikasi dan Digital (Komdigi)',
    type: 'Internship',
    start: '2026-08-01',
    end: '2026-10-31',
    period: 'Aug 2026 – Oct 2026',
    duration: '3 months',
    description: 'Worked on internal information systems in the Sistem Informasi division.',
    image: '/assets/images/komdigi.png',
  },
  {
    ...teaching,
    org: 'SMAN 17 Jakarta',
    start: '2026-05-01',
    end: '2026-05-31',
    period: 'May 2026',
    students: '150+',
    classes: 6,
    image: '/assets/images/sman17.png',
  },
  {
    ...teaching,
    org: 'SMAN 8 Jakarta',
    start: '2025-05-01',
    end: '2025-05-31',
    period: 'May 2025',
    students: '100+',
    classes: 7,
    image: '/assets/images/sman8.png',
  },
  {
    ...teaching,
    org: 'SMAN 78 Jakarta',
    start: '2025-02-01',
    end: '2025-02-28',
    period: 'February 2025',
    students: '110+',
    classes: 10,
    image: '/assets/images/sman78.png',
  },
  {
    ...teaching,
    org: 'SMP Islam El-Rasyad Jakarta',
    start: '2024-11-01',
    end: '2024-11-30',
    period: 'November 2024',
    students: '20+',
    classes: 1,
    image: '/assets/images/elrasyad.png',
  },
];

const formatIndex = (value: number) => String(value).padStart(2, '0');

export default function Experience() {
  const stack = useRef<HTMLOListElement>(null);
  const stride = useRef(0);
  const [active, setActive] = useState(0);
  const [today, setToday] = useState('');

  useEffect(() => {
    setToday(new Date().toISOString().slice(0, 10));

    const list = stack.current!;
    const count = list.childElementCount;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let pin = 0;
    let lastProgress = -1;

    function update() {
      if (!stride.current) return;

      const offset = pin - list.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(count - 1, offset / stride.current));
      if (progress === lastProgress) return;
      if (Math.round(progress) !== Math.round(lastProgress)) {
        setActive(Math.round(progress));
      }
      lastProgress = progress;
      list.style.setProperty('--progress', String(progress));
    }

    function measure() {
      const css = getComputedStyle(list);
      pin = parseFloat(css.getPropertyValue('--pin'));
      const strip = parseFloat(css.getPropertyValue('--strip-height'));
      const gap = parseFloat(css.rowGap);
      const row = (list.getBoundingClientRect().height + gap) / count;
      const room = window.innerHeight - pin - (row - gap) - 32;
      const step = Math.floor(room / (count - 1));
      const enabled = motion.matches && step >= 8;
      list.parentElement!.classList.toggle(styles.stacking, enabled);
      lastProgress = -1;

      if (!enabled) {
        stride.current = 0;
        return;
      }

      // Leave the entire date strip visible, or just a slim edge on short screens.
      const reveal = step < strip ? Math.min(step, 14) : strip;
      list.style.setProperty('--reveal', `${reveal}px`);
      stride.current = row - reveal;
      update();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(list);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    motion.addEventListener('change', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
      motion.removeEventListener('change', measure);
    };
  }, []);

  function goTo(index: number) {
    const list = stack.current!;
    const pin = parseFloat(getComputedStyle(list).getPropertyValue('--pin'));
    window.scrollTo({
      top: window.scrollY + list.getBoundingClientRect().top - pin + stride.current * index,
      behavior: 'smooth',
    });
  }

  return (
    <section id="experiences" aria-labelledby="experience-title" className={styles.section}>
      <div className={styles.layout}>
        <div className={styles.intro}>
          <h2 id="experience-title" className={styles.heading}>
            My <span className="font-extrabold lg:block">Experience</span>
          </h2>
          <p className="mt-5 text-base leading-relaxed text-neutral-300 sm:text-lg">
            Internships and volunteer teaching
          </p>
          <div className={styles.controls}>
            <button
              type="button"
              className="section-nav-button bg-black"
              onClick={() => goTo(active - 1)}
              disabled={active === 0}
              aria-label="Previous experience"
            >
              <ChevronUp size={18} aria-hidden="true" /> Prev
            </button>
            <div className="flex items-center gap-2 font-mono text-sm" aria-hidden="true">
              {formatIndex(active + 1)}
              <div className="h-0.5 w-10 bg-neutral-700 xl:w-20">
                <div
                  className="h-full origin-left bg-white transition-transform duration-300"
                  style={{ transform: `scaleX(${(active + 1) / entries.length})` }}
                />
              </div>
              <span className="text-neutral-400">{formatIndex(entries.length)}</span>
            </div>
            <button
              type="button"
              className="section-nav-button bg-black"
              onClick={() => goTo(active + 1)}
              disabled={active === entries.length - 1}
              aria-label="Next experience"
            >
              Next <ChevronDown size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <ol className={styles.stack} ref={stack}>
          {entries.map((entry, index) => (
            <li key={entry.org} className={styles.card} style={{ '--index': index } as CSSProperties}>
              <article className="flex h-full flex-col">
                <div className={styles.strip}>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-neutral-500" aria-hidden="true">{formatIndex(index + 1)}</span>
                    {entry.type}
                  </span>
                  <span>{entry.period}</span>
                </div>
                <div className={styles.details}>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <Image src={entry.image} width={64} height={64} alt="" className={styles.logo} />
                    <p className="font-bold leading-snug sm:text-lg">{entry.org}</p>
                    {today >= entry.start && today <= entry.end && (
                      <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-black px-3 py-1.5 text-xs font-semibold text-white">
                        <span className="h-2 w-2 rounded-full bg-white" />
                        Current
                      </span>
                    )}
                  </div>
                  <h3 className={styles.role}>{entry.title}</h3>
                  <p className="max-w-lg text-pretty text-sm leading-relaxed text-neutral-600 sm:text-base">{entry.description}</p>
                  <div className={styles.facts}>
                    <span><Clock />{entry.duration}</span>
                    {entry.students && <span><Users />{entry.students} students</span>}
                    {entry.classes && <span><GraduationCap />{entry.classes} {entry.classes === 1 ? 'class' : 'classes'}</span>}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
