'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import Signature from './Signature';
import styles from './closing.module.css';
import { animateClosing } from './animateClosing';

const punchline = 'Still trying.';

export default function AboutClosing() {
  const home = useRef<HTMLAnchorElement>(null);
  const section = useRef<HTMLElement>(null);
  const model = useRef<HTMLDivElement>(null);
  const ending = useRef<HTMLSpanElement>(null);

  useEffect(() => animateClosing(home.current, section.current, model.current, ending.current), []);

  return (
    <>
      <Link
        ref={home} href="/" aria-label="Back to portfolio"
        className={`${styles.home} fixed left-1/2 top-[max(28px,2.8vw)] z-10 grid size-[max(44px,3.5vw)]
          -translate-x-1/2 -translate-y-1/2 select-none place-items-center text-white
          mix-blend-difference
          motion-reduce:absolute`}
        draggable={false}
      >
        <svg aria-hidden="true" viewBox="0 0 200 250" fill="currentColor">
          <path d="M8 30H189V77L114 155V77H8ZM8 182L83 104V182H189V230H8Z" />
        </svg>
      </Link>

      <section ref={section} data-motion="" className={`${styles.closing} relative text-white`} aria-labelledby="about-signoff">
        <div className={`${styles.stage} grid min-h-svh place-items-center overflow-hidden py-[12svh]`}>
          <div className={`${styles.copy} text-center uppercase`}>
            <div className={`${styles.signature} mb-[5svh] text-[clamp(9px,.68vw,14px)] font-bold tracking-[.035em] text-[#bcbcb6]`}>
              <Signature className="mx-auto mb-2.5 w-[clamp(72px,8vw,132px)] -rotate-[7deg] text-accent" />
              Trying to do better
            </div>
            <h2 id="about-signoff" className="whitespace-nowrap font-display font-bold leading-[.91] tracking-[-.045em]">
              I can fit<br />
              <em className={styles.countries}>20 countries</em><br />
              into a book.<br />
              Two <em>outfits</em><br />
              in one bag?<br />
              <span className="sr-only">{punchline}</span>
              <span ref={ending} aria-hidden="true">
                {Array.from(punchline, (letter, i) => <span key={i}>{letter}</span>)}
              </span>
            </h2>
          </div>
        </div>
        <div
          ref={model}
          className={`${styles.model} pointer-events-none invisible fixed left-0 top-0 z-[11] aspect-square
            motion-reduce:hidden`}
          aria-hidden="true"
        >
          <canvas className="size-full" />
        </div>
      </section>
    </>
  );
}
