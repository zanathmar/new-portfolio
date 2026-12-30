'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import styles from './countryGallery.module.css';

// Newest covers first. Each pair keeps the original JPEG extensions.
const destinations = [
  ['Hong Kong', 2026, 'hongkong1.jpeg', 'hongkong2.jpg', 'The harbor skyline', 'Izzan on the waterfront'],
  ['Vietnam', 2026, 'vietnam1.jpg', 'vietnam2.jpeg', 'A train between cafés', 'Izzan on Train Street'],
  ['Thailand', 2026, 'thailand1.jpg', 'thailand2.jpg', 'A temple lit up at night', 'Izzan on a boat at sunset'],
  ['Nepal', 2026, 'nepal1.jpg', 'nepal2.jpg', 'Mountains above the clouds', 'Izzan overlooking the mountains'],
  ['Saudi Arabia', 2025, 'saudi1.jpeg', 'saudi2.jpg', 'The clock tower in Mecca', 'Izzan in the mosque courtyard'],
  ['Turkey', 2025, 'turkey1.jpg', 'turkey2.jpg', 'Domes and minarets in Istanbul', 'Izzan outside the mosque'],
  ['Hungary', 2025, 'hungary1.jpg', 'hungary2.jpg', 'Budapest Parliament under a blue sky', 'Izzan in front of Parliament'],
  ['Austria', 2025, 'austria1.jpg', 'austria2.jpg', 'A view down a street in Vienna', 'Izzan in the palace square'],
  ['Czechia', 2025, 'czech1.jpg', 'czech2.jpg', 'Prague’s Old Town Square', 'Izzan looking up at the astronomical clock'],
  ['Netherlands', 2025, 'netherland1.jpg', 'netherland2.jpg', 'Amsterdam Centraal', 'Izzan leaning against a street sign'],
  ['Germany', 2025, 'german1.jpg', 'german2.jpg', 'A stone gate with a pointed spire', 'Izzan on a shopping street'],
  ['Belgium', 2025, 'belgium1.jpg', 'belgium2.jpeg', 'The Atomium above the trees', 'Izzan beneath the Atomium'],
  ['Morocco', 2025, 'morocco1.jpg', 'morocco2.jpg', 'A minaret against a blue sky', 'Izzan in a sunlit square'],
  ['Egypt', 2025, 'egypt1.jpeg', 'egypt2.jpg', 'A pyramid at Giza', 'Izzan at the pyramids at sunset'],
  ['China', 2025, 'china1.jpeg', 'china2.jpeg', 'A giant panda climbing a building', 'Izzan on the plaza below the panda'],
  ['Malaysia', 2025, 'malay1.jpeg', 'malay2.jpeg', 'The Petronas Twin Towers', 'Izzan by a fountain in Kuala Lumpur'],
] as const;

// Keep spires and faces inside the square crop, including the caption cutout.
const position: Record<string, string> = {
  'saudi1.jpeg': 'center top',
  'turkey1.jpg': 'center 28%',
  'turkey2.jpg': 'center 46%',
  'hungary1.jpg': 'center 82%',
  'austria2.jpg': 'center 83%',
  'czech1.jpg': 'center 12%',
  'german1.jpg': 'center 24%',
  'german2.jpg': 'center 95%',
  'belgium2.jpeg': 'center 82%',
  'morocco1.jpg': 'center 75%',
  'china2.jpeg': 'center 49%',
  'malay1.jpeg': 'center top',
};

// Use the same silhouette to clip the photos and draw the fine outline.
const shape = 'M.02 .002 H.98 Q.998 .002 .998 .02 V.89 Q.998 .907 .98 .907 H.65 C.595 .907 .585 .998 .52 .998 H.02 Q.002 .998 .002 .98 V.02 Q.002 .002 .02 .002Z';
const compact = 'M.03 .003 H.97 Q.997 .003 .997 .03 V.81 Q.997 .838 .97 .838 H.48 C.4 .838 .38 .997 .3 .997 H.03 Q.003 .997 .003 .97 V.03 Q.003 .003 .03 .003Z';

function CountryCard({ destination }: { destination: typeof destinations[number] }) {
  const [name, year, cover, portrait, description, portraitDescription] = destination;
  const [revealed, setRevealed] = useState(false);
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [portraitLoaded, setPortraitLoaded] = useState(false);
  const sizes = '(max-width: 760px) 48vw, 24vw';

  return (
    <button
      type="button"
      className={`${styles.card} relative aspect-[300/303] cursor-pointer outline-offset-4`}
      aria-label={`${name}, ${year}. Show second photo`}
      aria-description={revealed ? portraitDescription : description}
      aria-pressed={revealed}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setRevealed(true); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setRevealed(false); }}
      onClick={() => setRevealed(value => !value)}
      onBlur={() => setRevealed(false)}
    >
      <span className={`${styles.photos} pointer-events-none absolute inset-0 size-full bg-[#1c1c1c]`}>
        <Image
          src={`/assets/images/${cover}`}
          alt={description}
          className="object-cover"
          fill
          sizes={sizes}
          style={{ objectPosition: position[cover] }}
          onLoad={() => setCoverLoaded(true)}
        />
        {/* A fully clipped image may never trigger native lazy loading. */}
        <Image
          src={`/assets/images/${portrait}`}
          alt={portraitDescription}
          fill
          sizes={sizes}
          className={`${styles.reveal} object-cover`}
          style={{ objectPosition: position[portrait] }}
          loading={coverLoaded ? 'eager' : 'lazy'}
          fetchPriority="low"
          data-ready={portraitLoaded}
          onLoad={() => setPortraitLoaded(true)}
        />
      </span>
      <svg className="pointer-events-none absolute inset-0 size-full fill-none" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <path d={shape} vectorEffect="non-scaling-stroke" />
        <path d={compact} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className={`${styles.caption} absolute bottom-0 right-0 flex items-center gap-[2.7cqw] font-semibold tracking-tight`}>{name} <time className="font-bold text-[#ff554a]">{year}</time></span>
    </button>
  );
}

export default function CountryGallery() {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gallery = grid.current;
    const motion = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');

    function positionColumns() {
      if (!motion.matches) return;
      const { top, height } = gallery.getBoundingClientRect();
      if (top > innerHeight || top + height < 0) return;
      gallery.style.setProperty('--drift', `${top * .115}px`);
    }

    positionColumns();
    window.addEventListener('scroll', positionColumns, { passive: true });
    window.addEventListener('resize', positionColumns);
    motion.addEventListener('change', positionColumns);
    return () => {
      window.removeEventListener('scroll', positionColumns);
      window.removeEventListener('resize', positionColumns);
      motion.removeEventListener('change', positionColumns);
    };
  }, []);

  return (
    <section className="px-[1.2vw] pb-[12vw] text-white max-[760px]:px-[4vw] max-[760px]:pb-[20vw]" aria-labelledby="country-gallery">
      <header className="mb-[10vw] grid grid-cols-[49.5%_1fr] max-[760px]:mb-[14vw] max-[760px]:block">
        <h2
          id="country-gallery"
          className="font-display text-[4.1vw] font-bold uppercase leading-[.94] tracking-[-.055em]
            max-[760px]:mb-6 max-[760px]:text-[9vw]"
        >
          Travel <em className="travel-subtitle">Hall of Fame</em>
        </h2>
        <div>
          <p className="max-w-[37ch] text-pretty text-[max(1rem,1.17vw)] leading-normal text-paper-body">
            Back in Volendam, years after my first visit. Same streets, different crew.
            This time I was on the IDN Backpacker media team, writing scripts and
            filming Reels. I even wrote a memoir, <em>Backpacker: 20 Countries Journey</em>.
          </p>
          <p className="mt-[1em] max-w-[37ch] text-pretty text-[max(1rem,1.17vw)] leading-normal">One photo for the view. One to prove I was there.</p>
        </div>
      </header>
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id="country-frame" clipPathUnits="objectBoundingBox"><path d={shape} /></clipPath>
          <clipPath id="country-compact" clipPathUnits="objectBoundingBox"><path d={compact} /></clipPath>
        </defs>
      </svg>
      <div
        ref={grid}
        className="grid grid-cols-4 gap-[1.2vw] pb-[5vw]
          max-[760px]:grid-cols-2 max-[760px]:gap-[3vw] max-[760px]:pb-[12vw]"
      >
        {destinations.map(destination => <CountryCard key={destination[0]} destination={destination} />)}
      </div>
    </section>
  );
}
