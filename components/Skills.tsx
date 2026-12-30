'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useNearViewport } from './useNearViewport';
import ScrollReveal from './ScrollReveal';

const CircularGallery = dynamic(() => import('./CircularGallery'), { ssr: false });

interface SkillItem {
  image: string;
  text: string;
  description: string;
}

const skills: SkillItem[] = [
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/nextjs/nextjs-original.svg',
    text: 'Next.js',
    description:
      'React framework for building fast, scalable, and production-ready full-stack web applications.'
  },
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/react/react-original.svg',
    text: 'React',
    description:
      'JavaScript library for building interactive, reusable, and component-based user interfaces.'
  },
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/tailwindcss/tailwindcss-original.svg',
    text: 'Tailwind CSS',
    description:
      'Utility-first CSS framework for creating responsive and modern interfaces with flexible styling.'
  },
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/laravel/laravel-original.svg',
    text: 'Laravel',
    description:
      'Modern PHP framework for developing clean, secure, maintainable, and scalable web applications.'
  },
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/flutter/flutter-original.svg',
    text: 'Flutter',
    description:
      'Cross-platform UI framework for creating beautiful and responsive mobile applications from one codebase.'
  },
  {
    image: 'https://cdn.jsdelivr.net/npm/devicon@2.17.0/icons/figma/figma-original.svg',
    text: 'Figma',
    description:
      'Collaborative design and prototyping tool for creating polished interfaces, wireframes, and user experiences.'
  }
];

type Breakpoint = 'sm' | 'md' | 'lg';

interface GalleryConfigItem {
  bend: number;
  scrollSpeed: number;
  scrollEase: number;
}

const GALLERY_CONFIG: Record<Breakpoint, GalleryConfigItem> = {
  sm: { bend: 1, scrollSpeed: 1.7, scrollEase: 0.08 },
  md: { bend: 1.5, scrollSpeed: 1.6, scrollEase: 0.06 },
  lg: { bend: 2, scrollSpeed: 1.8, scrollEase: 0.05 }
};

const getBreakpoint = (): Breakpoint => {
  const w = window.innerWidth;
  if (w < 640) return 'sm';
  if (w < 1024) return 'md';
  return 'lg';
};

const Skills = () => {
  const gallery = useRef<HTMLDivElement>(null);
  const nearby = useNearViewport(gallery, '150px 0px');
  const [breakpoint, setBreakpoint] = useState<Breakpoint | null>(null);

  useEffect(() => {
    const update = () => {
      const next = getBreakpoint();
      setBreakpoint(next);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const config = breakpoint ? GALLERY_CONFIG[breakpoint] : null;

  return (
    <section
      id="skills"
      aria-label="Skills"
      className="relative z-10 -mt-[50px] flex min-h-0 scroll-mt-10 flex-col items-center justify-center
        rounded-t-[50px] bg-black px-0 pb-10 pt-20 sm:-mt-[70px] sm:min-h-screen sm:scroll-mt-24
        sm:rounded-t-[70px] sm:px-6 sm:py-16 lg:px-8"
    >
      <ScrollReveal className="text-center mb-6 sm:mb-16 max-w-2xl">
        <h2 className="text-3xl sm:text-4xl lg:text-6xl font-bold text-white mb-3 tracking-tight">
          Skills
        </h2>

        <div className="w-12 h-[3px] bg-white mx-auto mb-4" />

        <p className="text-gray-400 text-sm sm:text-base lg:text-lg font-light px-4">
          Focused expertise in modern tools & frameworks
        </p>
      </ScrollReveal>

      <ul className="sr-only">
        {skills.map((skill) => <li key={skill.text}>{skill.text} — {skill.description}</li>)}
      </ul>
      <ScrollReveal
        variant="items"
        className="relative h-[340px] w-full max-w-[1200px] sm:h-[480px] lg:h-[600px]"
      >
        <div ref={gallery} className="h-full">
          {nearby && config && (
            <CircularGallery items={skills} {...config} />
          )}
        </div>
      </ScrollReveal>
    </section>
  );
};

export default Skills;
