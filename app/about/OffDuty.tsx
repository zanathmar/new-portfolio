'use client';

import Image from 'next/image';
import { Clapperboard, Coffee, CookingPot, Volleyball } from 'lucide-react';
import { useEffect, useRef } from 'react';
import Signature from './Signature';
import styles from './offDuty.module.css';

const icons = [Volleyball, CookingPot, Clapperboard, Coffee];

function Photo({ file, alt, label, large = false }: {
  file: string;
  alt: string;
  label: string;
  large?: boolean;
}) {
  return (
    <figure className="mt-[1.5em]">
      <figcaption>{label}</figcaption>
      <div className={`${styles.photo} relative w-full`}>
        <Image
          src={`/assets/images/${file}`}
          alt={alt}
          className="object-cover"
          fill
          sizes={large ? '(max-aspect-ratio: 1/1) 100vw, 50vw' : '(max-aspect-ratio: 1/1) 80vw, 30vw'}
        />
      </div>
    </figure>
  );
}

export default function OffDuty() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = section.current;
    const viewport = stage.current;
    const gallery = strip.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let distance = 0;
    let lead = 0;
    let previous = -1;

    function scroll() {
      const top = root.getBoundingClientRect().top;
      const x = Math.max(0, Math.min(distance, lead - top));
      if (x === previous) return;
      previous = x;
      gallery.style.transform = `translate3d(${-x}px, 0, 0)`;
    }

    function measure() {
      distance = Math.max(0, gallery.scrollWidth - viewport.clientWidth);
      // Begin moving just before the panel pins to the top of the viewport.
      lead = Math.min(distance, viewport.clientWidth * .075);
      root.style.setProperty('--travel', `${distance - lead}px`);
      scroll();
    }

    const observer = new ResizeObserver(measure);
    // The sticky viewport clips later photos, so native lazy loading alone
    // waits until the strip has already started sliding them into view.
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      gallery.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
      preload.disconnect();
    }, { rootMargin: '100% 0px' });

    function configure() {
      root.toggleAttribute('data-motion', !reduced.matches);
      if (reduced.matches) {
        observer.disconnect();
        preload.disconnect();
        window.removeEventListener('scroll', scroll);
        gallery.style.removeProperty('transform');
        root.style.removeProperty('--travel');
        previous = -1;
        return;
      }
      measure();
      observer.observe(viewport);
      observer.observe(gallery);
      preload.observe(root);
      window.addEventListener('scroll', scroll, { passive: true });
    }

    configure();
    reduced.addEventListener('change', configure);
    return () => {
      observer.disconnect();
      preload.disconnect();
      window.removeEventListener('scroll', scroll);
      reduced.removeEventListener('change', configure);
    };
  }, []);

  return (
    <section ref={section} className={`${styles.section} bg-white text-[#22241c]`} aria-labelledby="off-duty">
      <div ref={stage} className={styles.stage}>
        <div ref={strip} className={`${styles.strip} grid bg-white`}>
          <div className={styles.intro}>
            <div className={`${styles.icons} relative mb-[.8em] aspect-square w-[2em]`} aria-hidden="true">
              {icons.map((Icon, i) => (
                <Icon className="absolute size-full opacity-0 first:opacity-100" key={i} strokeWidth={1} style={{ animationDelay: `${i * 1.2}s` }} />
              ))}
            </div>
            <h2 id="off-duty" className="font-display font-bold uppercase leading-[.92] tracking-[-.055em]">
              Off the <em
                className="block font-brier text-[1.05em] font-normal not-italic leading-[.94] tracking-[-.055em]"
              >
                clock
              </em>
            </h2>
            <Photo file="offday1.jpg" alt="Izzan chopping ingredients in the kitchen" label="Cooking" />
            <p>Proof that developers can survive on more than instant noodles.</p>
          </div>

          <div className={styles.sport}>
            <div className={styles.title}>
              <h3 className="font-brier font-normal uppercase leading-[.94] tracking-[-.055em]">Game day</h3>
              <p>Basketball, football &amp; UFC</p>
            </div>
            <Photo file="offday2.jpg" alt="Playing football in front of the goal" label="On the pitch" large />
            <p className={styles.note}>
              I’ll play basketball or football any day. UFC, I’ll watch from the couch.
              <Signature className="mt-[.55em] w-[2.6em] -rotate-[7deg]" />
            </p>
          </div>

          <div className={styles.friends}>
            <Photo file="offday3.jpg" alt="Izzan and friends beside a white car at night" label="Hangouts" />
            <p>Yes, I do touch grass. Sometimes the whole group chat comes along.</p>
          </div>

          <div className={styles.movies}>
            <div className={styles.title}>
              <h3 className="font-brier font-normal uppercase leading-[.94] tracking-[-.055em]">Movie<br /> nights</h3>
              <p>Marvel, Star Wars &amp; Disney</p>
            </div>
            <Photo file="offday4.png" alt="Izzan wearing a Spider-Man mask at the cinema" label="At the movies" large />
            <p className={styles.note}>
              Same lineup since I was a kid. Still here for the post-credits scene.
              <Signature className="mt-[.55em] w-[2.6em] -rotate-[7deg]" />
            </p>
          </div>

          <div className={styles.food}>
            <Photo file="offday5.jpg" alt="Japanese food served in a black bowl" label="Japanese food" />
            <p>My number one reason to go back to Japan.</p>
            <Photo file="offday6.jpg" alt="Takeaway coffee on a wooden table" label="Coffee" />
            <p>Kopi Susu Tetangga Tuku. No sugar. Non-negotiable.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
