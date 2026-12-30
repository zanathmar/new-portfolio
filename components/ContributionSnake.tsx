'use client';

import { useEffect, useRef } from 'react';
import styles from './GitHubActivity.module.css';

const step = 315;
const segments = 6;
const cell = 20;

// Cross each active week once. Turn at the outermost contribution in
// either week so the next column can be collected without doubling back.
function makeRoute(days: { count: number }[]) {
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, x) => {
    const rows = days.slice(x * 7, x * 7 + 7).flatMap((day, y) => day.count ? [y] : []);
    return { x, top: rows[0], bottom: rows.at(-1) };
  }).filter(week => week.top !== undefined);

  const route: number[] = [];
  // Always enter the final (possibly incomplete) week from the top.
  let row = weeks.length % 2 ? weeks[0]?.top : weeks[0]?.bottom;
  weeks.forEach((week, i) => {
    const next = weeks[i + 1] ?? week;
    const down = (weeks.length - i) % 2 === 1;
    const turn = down ? Math.max(week.bottom, next.bottom) : Math.min(week.top, next.top);
    route.push(week.x * 7 + row);
    while (row !== turn) {
      row += Math.sign(turn - row);
      route.push(week.x * 7 + row);
    }
    for (let x = week.x + 1; x < next.x; x++) route.push(x * 7 + row);
  });
  return route;
}

interface Props {
  days: { count: number }[];
  inspecting: boolean;
}

export default function ContributionSnake({ days, inspecting }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const animations = useRef<Animation[]>([]);
  const visible = useRef(false);

  useEffect(() => {
    const snake = svg.current!;
    const grid = snake.parentElement!;
    const route = makeRoute(days);
    if (route.length < 2) return;

    const dots = grid.querySelectorAll<HTMLElement>('[data-level]');
    const duration = (route.length + segments) * step + 3200;
    const timing = { duration, iterations: Infinity };
    const path = route.map(index => {
      const x = Math.floor(index / 7) * cell + cell / 2;
      const y = (index % 7) * cell + cell / 2;
      return { transform: `translate(${x}px, ${y}px)` };
    });

    // Each segment traces the same path slightly behind the one ahead of it.
    const tracks = Array.from(snake.children, (segment, i) => {
      const offset = (n: number) => ((n + 0.82 * i) * step) / duration;
      return segment.animate([
        { ...path[0], opacity: 0, offset: offset(0) },
        ...path.map((point, j) => ({ ...point, opacity: 1, offset: offset(j + 1) })),
        { ...path.at(-1), opacity: 0, offset: offset(path.length + 1) },
        { ...path.at(-1), opacity: 0, offset: 1 },
      ], timing);
    });

    route.forEach((index, i) => {
      if (!days[index].count) return;
      const arrival = (i + 1) * step;
      const restore = arrival + (segments - 1) * step;
      tracks.push(dots[index].animate([
        { opacity: 1, offset: (arrival - 100) / duration },
        { opacity: 0, offset: arrival / duration },
        { opacity: 0, offset: restore / duration },
        { opacity: 1, offset: (restore + 350) / duration },
      ], timing));
    });

    animations.current = tracks;
    tracks.forEach(track => track.pause());
    return () => {
      tracks.forEach(track => track.cancel());
      animations.current = [];
    };
  }, [days]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    function sync() {
      const play = visible.current && motion.matches && !inspecting && !document.hidden;
      animations.current.forEach(track => play ? track.play() : track.pause());
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      sync();
    });
    observer.observe(svg.current!);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [days, inspecting]);

  return (
    <svg ref={svg} className={`${styles.snake} pointer-events-none absolute inset-0 size-full motion-reduce:hidden`} aria-hidden="true"
      viewBox={`0 0 ${Math.ceil(days.length / 7) * cell} ${7 * cell}`}>
      <circle r="9" fill="black" stroke="var(--paper)" strokeWidth="1.2" />
      {['#161616', '#333', '#555', '#777', '#999'].map((color, index) => (
        <circle key={color} r={7.8 - index * 0.85} fill={color} />
      ))}
    </svg>
  );
}
