'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import TransitionLink from './transition/TransitionLink';
import { socialLinks } from './socialLinks';

const greetings = ['Hello', 'Hola', 'Bonjour', 'مرحبا', 'こんにちは'];

function ProfileImage() {
  return (
    <Image
      src="/assets/Profile.png"
      alt="Profile"
      width={400}
      height={480}
      sizes="(min-width: 768px) 208px, (min-width: 483px) 280px, 58vw"
      className="h-auto w-full aspect-[4/5] object-cover"
      preload
    />
  );
}

const Hero = () => {
  const [currentGreeting, setCurrentGreeting] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const imageRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentGreeting((prev) => (prev + 1) % greetings.length);
        setIsAnimating(false);
      }, 300);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;

    const tick = () => {
      frame = 0;
      const section = sectionRef.current;
      if (section) {
        const offset = -section.getBoundingClientRect().top;

        if (headingRef.current) {
          headingRef.current.style.transform = `translateY(${offset * 0.08}px)`;
        }
        if (imageRef.current) {
          imageRef.current.style.transform = `translateY(${offset * -0.22}px)`;
        }
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative bg-white px-4 pt-28 pb-8 tablet:px-6 tablet:pt-32 tablet:pb-16 desktop:px-20 desktop:pt-36 desktop:pb-24 overflow-hidden"
    >
      <div className="font-jakarta text-[11px] tablet:text-sm desktop:text-base flex items-center justify-center gap-2 mb-4 tablet:mb-6 text-black">
        <span
          className={`font-bold inline-block transition-all duration-300 ${
            isAnimating ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
          }`}
        >
          {greetings[currentGreeting]}
        </span>
        <span>, I&apos;m Izzan.</span>
      </div>

      {/* mobile layout: text above, image big in the middle, text below */}
      <div className="min-[768px]:hidden flex flex-col items-center">
        <h1 className="sr-only">Software Developer</h1>
        <p aria-hidden="true" className="font-serif text-[15vw] font-bold leading-[0.95] text-center text-black select-none">
          Software
        </p>

        <TransitionLink
          href="/about"
          aria-label="Click me to go to the About page"
          className="relative w-[58vw] max-w-[280px] shrink-0 mx-auto my-5 block transition-transform active:scale-95"
        >
          <div className="border-2 border-black rounded-2xl overflow-hidden shadow-[0px_6px_0px_0px_rgba(0,0,0,1)] bg-white">
            <ProfileImage />
          </div>
          <div className="absolute -top-2 -right-4 bg-white border-2 border-black rounded-full px-2.5 py-1 text-[11px] font-semibold text-black shadow-[0px_2px_0px_0px_rgba(0,0,0,1)]">
            Click me
          </div>
        </TransitionLink>

        <p aria-hidden="true" className="font-serif text-[15vw] font-bold leading-[0.95] text-center text-black select-none">
          Developer
        </p>
      </div>

      {/* tablet/desktop: original overlapping parallax layout */}
      <div className="hidden min-[768px]:block relative">
        <h1
          ref={headingRef}
          className="font-serif tablet:text-8xl desktop:text-[13rem] font-bold leading-none text-center text-black select-none will-change-transform"
        >
          <span className="block">Software</span>
          <span className="block mt-4 desktop:mt-6">Developer</span>
        </h1>

        <div className="absolute left-1/2 top-1/2 w-52 -translate-x-1/2 -translate-y-1/2">
          <TransitionLink
            href="/about"
            aria-label="Click me to go to the About page"
            ref={imageRef}
            className="block will-change-transform"
          >
            <div className="relative transition-transform duration-300 hover:scale-105">
              <div className="border-2 border-black rounded-2xl overflow-hidden shadow-[0px_7px_0px_0px_rgba(0,0,0,1)] bg-white">
                <ProfileImage />
              </div>
              <div className="absolute -top-4 -right-10 bg-white border-2 border-black rounded-full px-4 py-1.5 text-sm font-semibold text-black shadow-[0px_4px_0px_0px_rgba(0,0,0,1)]">
                Click me
              </div>
            </div>
          </TransitionLink>
        </div>
      </div>

      <div className="flex flex-col tablet:flex-row items-center justify-center gap-2.5 tablet:gap-6 mt-6 tablet:mt-10 font-jakarta text-[11px] tablet:text-sm text-black">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true">&#9670;</span> Based in Indonesia
        </span>

        <div className="flex gap-2 tablet:gap-3">
          {socialLinks.map((social) => (
            <a
              key={social.href}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.label}
              className="w-7 h-7 tablet:w-10 tablet:h-10 flex items-center justify-center rounded-full border-2 border-black bg-black text-white hover:bg-white hover:text-black transition-colors duration-200"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="tablet:w-4 tablet:h-4">
                <path d={social.path} />
              </svg>
            </a>
          ))}
        </div>

        <span className="flex items-center gap-1.5">
          Available for work
          <span className="w-2 h-2 rounded-full bg-black inline-block" />
        </span>
      </div>
    </section>
  );
};

export default Hero;
