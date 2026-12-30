import type { createZ } from './zModel';

function smooth(from: number, to: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function animateClosing(
  home: HTMLAnchorElement,
  section: HTMLElement,
  model: HTMLDivElement,
  ending: HTMLSpanElement,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const canvas = model.querySelector('canvas');
  const stage = section.firstElementChild;
  const letters = Array.from(ending.children) as HTMLElement[];
  let scene: ReturnType<typeof createZ>;
  let loading = false;
  let disposed = false;
  let frame = 0;
  let lastStep = -1;
  let box = 0;
  let stageHeight = 0;
  let center = 0;
  let initial = 0;
  let lastPose = -1;
  let mouse: { x: number; y: number } | undefined;

  // Load WebGL as the section below the hero approaches.
  async function prepare() {
    if (loading) return;
    loading = true;
    try {
      const { createZ } = await import('./zModel');
      if (disposed) return;
      scene = createZ(canvas);
      schedule();
    } catch {
      // Keep the regular home link and readable copy without WebGL.
      model.style.visibility = 'hidden';
    }
  }

  function reset() {
    home.removeAttribute('data-in-flight');
    model.style.visibility = 'hidden';
    section.removeAttribute('data-cursor');
  }

  function render(now: number) {
    frame = 0;
    if (reduced.matches) {
      reset();
      return;
    }
    const rect = section.getBoundingClientRect();
    const vh = stageHeight;
    const p = (vh - rect.top) / rect.height;
    // Compile the shader on approach, before the logo lifts at .365.
    if (p > .26 || (p > -.4 && window.scrollY > 0)) void prepare();

    // p runs from the leading edge entering to the sticky panel releasing.
    const step = Math.floor(smooth(.4, .57, p) * letters.length);
    if (step !== lastStep) {
      letters.forEach((letter, i) => { letter.toggleAttribute('data-pending', i >= step); });
      lastStep = step;
    }
    const shift = 21 - 25 * smooth(.35, .79, p);
    section.style.setProperty('--ink', String(1 - smooth(.55, .66, p)));
    section.style.setProperty('--shift', shift + 'svh');

    // Release the cursor as soon as the sticky panel unpins, even at rest.
    if (Math.round(rect.bottom - vh) <= 0) {
      home.toggleAttribute('data-in-flight', true);
      model.style.visibility = 'hidden';
      section.removeAttribute('data-cursor');
      return;
    }

    if (!scene || p <= .365) {
      reset();
      return;
    }

    const seconds = now / 1000;
    const lift = smooth(.365, .51, p);
    const shrink = smooth(.68, .87, p);
    const follow = mouse && pointer.matches ? shrink : 0;
    const hover = Math.sin(seconds * 2.2) * vh * .013;
    const y = center + lift * (vh * (.55 + .34 * shrink) + hover - center);
    const x = window.innerWidth / 2 + (window.innerWidth / 2 - 38) * smooth(.88, 1.12, p);
    const tx = x + ((mouse?.x ?? x) - x) * follow;
    const ty = y + ((mouse?.y ?? y) - y) * follow;

    section.toggleAttribute('data-cursor', follow === 1);
    home.toggleAttribute('data-in-flight', true);

    const size = initial + (box - initial) * lift - (box - 48) * shrink;
    const scale = size / box;
    model.style.visibility = 'visible';
    model.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) scale(${scale})`;

    // Moving a cursor without scrolling only changes the canvas position.
    if (shrink === 1 && lastPose === p) return;
    lastPose = p;
    const tilt = lift * (1 - .78 * shrink);
    const turns = smooth(.365, .5, p) + smooth(.54, .84, p);
    const spin = Math.max(0, p - .87) * Math.PI * 2;
    scene.draw(
      tilt * (.28 + .13 * Math.sin(seconds * 1.4)),
      turns * 2 * Math.PI + tilt * (.5 + .17 * Math.sin(seconds)) + .66 * Math.sin(spin),
      tilt * (.13 + .09 * Math.cos(seconds * 1.3)) + .24 * Math.sin(spin),
      smooth(.365, .435, p),
      shrink === 1,
    );
    if (shrink < 1) schedule();
  }

  function schedule() {
    if (!reduced.matches && !frame) frame = requestAnimationFrame(render);
  }

  function track(event: PointerEvent) {
    mouse = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : undefined;
    if (model.style.visibility === 'visible') schedule();
  }

  function leave() {
    mouse = undefined;
    section.removeAttribute('data-cursor');
    schedule();
  }

  function measure() {
    stageHeight = stage.getBoundingClientRect().height;
    const start = home.getBoundingClientRect();
    center = start.top + start.height / 2;
    // The projected Z occupies about 65% of the square canvas.
    initial = home.firstElementChild.getBoundingClientRect().width * 1.55;
    box = model.offsetWidth;
    schedule();
  }

  function configure() {
    section.toggleAttribute('data-motion', !reduced.matches);
    reset();
    letters.forEach(letter => { letter.removeAttribute('data-pending'); });
    lastStep = -1;
    measure();
  }

  configure();
  reduced.addEventListener('change', configure);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pointermove', track);
  document.documentElement.addEventListener('pointerleave', leave);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    scene?.dispose();
    reduced.removeEventListener('change', configure);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    window.removeEventListener('pointermove', track);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}
