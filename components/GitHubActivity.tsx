'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, Github } from 'lucide-react';
import { useNearViewport } from './useNearViewport';
import ContributionSnake from './ContributionSnake';
import styles from './GitHubActivity.module.css';

type Day = { date: string; count: number; level: number };

const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const dayLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const contributions = (count: number) => `${count} contribution${count === 1 ? '' : 's'}`;
const describe = (day: Day) => `${contributions(day.count)} on ${dayLabel.format(new Date(day.date))}`;

export default function GitHubActivity() {
  const section = useRef<HTMLElement>(null);
  const nearby = useNearViewport(section, '1600px 0px');
  const [days, setDays] = useState<Day[]>([]);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    if (!nearby) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch('/api/github-activity', { signal: controller.signal });
        if (!response.ok) throw new Error();
        setDays(await response.json());
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 300_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [nearby]);

  const last = days.length - 1;
  const weeks = Math.ceil(days.length / 7);
  const current = selected === null ? undefined : days[selected];
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const canAnimate = days.filter(day => day.count > 0).length > 1;
  const inspecting = Boolean(current);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const index = selected ?? last;
    const positions: Record<string, number> = {
      ArrowLeft: index - 7, ArrowRight: index + 7,
      ArrowUp: index - 1, ArrowDown: index + 1,
      Home: 0, End: last,
    };
    if (!(event.key in positions)) return;
    event.preventDefault();
    setSelected(Math.max(0, Math.min(last, positions[event.key])));
  }

  return (
    <section ref={section} className="col-span-2 w-full max-w-md md:col-span-1" aria-labelledby="github-activity">
      <h2 id="github-activity" className="text-sm font-bold">
        <a href="https://github.com/zanathmar" target="_blank" rel="noopener noreferrer"
          className="flex w-fit items-center gap-2 hover:underline">
          <Github size={16} aria-hidden="true" /> GitHub Activity
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </h2>
      {days.length ? (
        <>
          <div className="mb-1.5 mt-4 grid text-[.75rem] text-gray-600" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
            {days.map(({ date }, i) => {
              const start = new Date(date);
              if (i % 7 || start.getUTCDate() > 7 || i / 7 > weeks - 3) return null;
              return <span key={date} style={{ gridColumn: i / 7 + 1 }}>{month.format(start)}</span>;
            })}
          </div>
          <div
            className={`${styles.calendar} relative grid cursor-crosshair grid-flow-col auto-cols-[1fr] grid-rows-[repeat(7,1fr)]`}
            data-still={inspecting || undefined}
            role="slider"
            tabIndex={0}
            aria-label={`${contributions(total)} over the last ${weeks} weeks. Explore daily activity`}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={current ? selected : last}
            aria-valuetext={describe(current ?? days[last])}
            onKeyDown={navigate}
            onFocus={() => setSelected(last)}
            onBlur={() => setSelected(null)}
            onPointerLeave={event => { if (event.pointerType === 'mouse') setSelected(null); }}
          >
            {days.map((day, index) => (
              <span
                key={day.date}
                className="grid aspect-square place-items-center"
                data-level={day.level}
                data-selected={selected === index || undefined}
                onPointerEnter={() => setSelected(index)}
                onClick={() => setSelected(index)}
              />
            ))}
            {canAnimate && <ContributionSnake days={days} inspecting={inspecting} />}
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
            {current ? describe(current) : contributions(total)}
            {!current && (
              <span className={`${styles.legend} flex items-center gap-1`} aria-hidden="true">
                Less {[0, 1, 2, 3, 4].map(level => <span key={level} data-level={level} />)} More
              </span>
            )}
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm text-gray-600" role="status">
          {failed ? 'Activity unavailable right now.' : 'Loading contributions…'}
        </p>
      )}
    </section>
  );
}
