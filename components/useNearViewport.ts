import { useEffect, useState, type RefObject } from 'react';

// Start work before a section appears, then keep it mounted when scrolling back.
export function useNearViewport(ref: RefObject<Element | null>, rootMargin = '100% 0px') {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setReady(true);
    }, { rootMargin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return ready;
}
