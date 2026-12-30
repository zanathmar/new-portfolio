'use client';

import { paper } from '../app/palette';

import {
  Camera,
  Mesh,
  Plane,
  Program,
  Renderer,
  Texture,
  Transform
} from 'ogl';

import { useEffect, useRef } from 'react';

import './CircularGallery.css';

export interface GalleryItem {
  image: string;
  text?: string;
  description?: string;
}

interface ScrollState {
  ease: number;
  current: number;
  target: number;
  last: number;
  position?: number;
}

function debounce<T extends (...args: any[]) => void>(func: T, wait: number): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  return function (this: any, ...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

async function loadGoogleFont(fontUrl: string): Promise<void> {
  try {
    const response = await fetch(fontUrl);

    if (!response.ok) {
      throw new Error(`Font request failed: ${response.status}`);
    }

    const css = await response.text();
    const fontFaces = css.match(/@font-face\s*{[^}]*}/g) || [];

    for (const block of fontFaces) {
      const familyMatch = block.match(/font-family:\s*['"]?([^;'"]+)['"]?/);
      const urlMatch = block.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/);

      if (!familyMatch || !urlMatch) {
        continue;
      }

      const family = familyMatch[1].trim();
      const fontFace = new FontFace(family, `url(${urlMatch[1]})`);

      await fontFace.load();
      document.fonts.add(fontFace);
    }
  } catch (error) {
    console.warn('CircularGallery: font loading failed.', error);
  }
}

interface MediaParams {
  geometry: Plane;
  gl: Renderer['gl'];
  image: string;
  index: number;
  length: number;
  scene: Transform;
  screen: { width: number; height: number };
  text?: string;
  viewport: { width: number; height: number };
  bend: number;
  textColor?: string;
}

class Media {
  geometry: Plane;
  gl: Renderer['gl'];
  image: string;
  index: number;
  length: number;
  scene: Transform;
  screen: { width: number; height: number };
  text: string;
  viewport: { width: number; height: number };
  bend: number;
  textColor?: string;
  extra: number;
  texture!: Texture;
  program!: Program;
  plane!: Mesh;
  scale!: number;
  padding!: number;
  width!: number;
  widthTotal!: number;
  x!: number;
  speed!: number;
  isBefore!: boolean;
  isAfter!: boolean;

  constructor({
    geometry,
    gl,
    image,
    index,
    length,
    scene,
    screen,
    text,
    viewport,
    bend,
    textColor
  }: MediaParams) {
    this.geometry = geometry;
    this.gl = gl;
    this.image = image;
    this.index = index;
    this.length = length;
    this.scene = scene;
    this.screen = screen;
    this.text = text || '';
    this.viewport = viewport;
    this.bend = bend;
    this.textColor = textColor;

    this.extra = 0;

    this.createShader();
    this.createMesh();
    this.onResize();
  }

  createShader() {
    const texture = new Texture(this.gl, {
      generateMipmaps: false,
      minFilter: this.gl.LINEAR,
      magFilter: this.gl.LINEAR
    });

    this.texture = texture;

    this.program = new Program(this.gl, {
      depthTest: false,
      depthWrite: false,

      vertex: `
        precision highp float;

        attribute vec3 position;
        attribute vec2 uv;

        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;

        uniform float uTime;
        uniform float uSpeed;

        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 p = position;
          p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment: `
        precision highp float;

        uniform sampler2D tMap;
        varying vec2 vUv;

        void main() {
          gl_FragColor = texture2D(tMap, vUv);
        }
      `,

      uniforms: {
        tMap: { value: texture },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() }
      },

      transparent: true
    });

    const img = new Image();

    img.crossOrigin = 'anonymous';

    img.onload = () => {
      this.createCardTexture(img, texture);
    };

    img.onerror = error => {
      console.error('[CircularGallery] Image failed:', this.image, error);
    };

    img.src = this.image;
  }

  createCardTexture(img: HTMLImageElement, texture: Texture) {
    const canvas = document.createElement('canvas');

    const canvasWidth = 800;
    const canvasHeight = 1100;
    const cardHeight = 850;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      console.error('[CircularGallery] Canvas context unavailable.');
      return;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    ctx.save();
    this.roundRect(ctx, 0, 0, canvasWidth, cardHeight, 45);
    ctx.clip();

    ctx.fillStyle = '#242424';
    ctx.fill();

    const padding = 150;
    const boxWidth = canvasWidth - padding * 2;
    const boxHeight = cardHeight - padding * 2;

    const naturalWidth = img.naturalWidth || 512;
    const naturalHeight = img.naturalHeight || 512;
    const imageRatio = naturalWidth / naturalHeight;
    const boxRatio = boxWidth / boxHeight;

    let drawWidth: number;
    let drawHeight: number;

    if (imageRatio > boxRatio) {
      drawWidth = boxWidth;
      drawHeight = drawWidth / imageRatio;
    } else {
      drawHeight = boxHeight;
      drawWidth = drawHeight * imageRatio;
    }

    const drawX = padding + (boxWidth - drawWidth) / 2;
    const drawY = padding + (boxHeight - drawHeight) / 2;

    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = this.textColor || paper;
    ctx.font = '600 52px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(this.text, canvasWidth / 2, cardHeight + 50);

    texture.image = canvas;
    texture.needsUpdate = true;
  }

  roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  createMesh() {
    this.plane = new Mesh(this.gl, {
      geometry: this.geometry,
      program: this.program
    });

    this.plane.setParent(this.scene);
  }

  update(scroll: ScrollState, direction: 'left' | 'right') {
    this.plane.position.x = this.x - scroll.current - this.extra;

    const x = this.plane.position.x;
    const H = this.viewport.width / 2;

    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const bendAbs = Math.abs(this.bend);
      const R = (H * H + bendAbs * bendAbs) / (2 * bendAbs);
      const effectiveX = Math.min(Math.abs(x), H);
      const inside = Math.max(R * R - effectiveX * effectiveX, 0);
      const arc = R - Math.sqrt(inside);

      if (this.bend > 0) {
        this.plane.position.y = -arc;
        this.plane.rotation.z = -Math.sign(x) * Math.asin(effectiveX / R);
      } else {
        this.plane.position.y = arc;
        this.plane.rotation.z = Math.sign(x) * Math.asin(effectiveX / R);
      }
    }

    this.speed = scroll.current - scroll.last;
    (this.program.uniforms.uTime as { value: number }).value += 0.04;
    (this.program.uniforms.uSpeed as { value: number }).value = this.speed;

    const planeOffset = this.plane.scale.x / 2;
    const viewportOffset = this.viewport.width / 2;

    this.isBefore = this.plane.position.x + planeOffset < -viewportOffset;
    this.isAfter = this.plane.position.x - planeOffset > viewportOffset;

    if (direction === 'right' && this.isBefore) {
      this.extra -= this.widthTotal;
      this.isBefore = false;
      this.isAfter = false;
    }

    if (direction === 'left' && this.isAfter) {
      this.extra += this.widthTotal;
      this.isBefore = false;
      this.isAfter = false;
    }
  }

  onResize({ screen, viewport }: { screen?: { width: number; height: number }; viewport?: { width: number; height: number } } = {}) {
    if (screen) {
      this.screen = screen;
    }

    if (viewport) {
      this.viewport = viewport;
    }

    this.scale = Math.min(this.screen.height / 1500, this.screen.width / 1800);

    this.plane.scale.y = (this.viewport.height * (960 * this.scale)) / this.screen.height;
    this.plane.scale.x = (this.viewport.width * (700 * this.scale)) / this.screen.width;

    this.padding = 2;
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }
}

const AXIS_LOCK_THRESHOLD = 6;

export interface AppOptions {
  items?: GalleryItem[];
  bend?: number;
  textColor?: string;
  scrollSpeed?: number;
  scrollEase?: number;
}

class App {
  container: HTMLDivElement;
  scrollSpeed: number;
  scroll: ScrollState;
  isDown: boolean;
  axis: 'x' | 'y' | null;
  raf: number | null;
  onCheckDebounce: () => void;
  renderer!: Renderer;
  gl!: Renderer['gl'];
  camera!: Camera;
  scene!: Transform;
  planeGeometry!: Plane;
  mediasImages!: GalleryItem[];
  medias!: Media[];
  screen!: { width: number; height: number };
  viewport!: { width: number; height: number };
  startX!: number;
  startY!: number;
  boundUpdate: () => void;
  boundOnWheel!: (e: WheelEvent) => void;
  boundOnTouchDown!: (e: MouseEvent | TouchEvent) => void;
  boundOnTouchMove!: (e: MouseEvent | TouchEvent) => void;
  boundOnTouchUp!: () => void;
  boundOnKeyDown!: (e: KeyboardEvent) => void;
  resizeObserver?: ResizeObserver;
  intersectionObserver?: IntersectionObserver;

  constructor(
    container: HTMLDivElement,
    { items, bend = 2, textColor = paper, scrollSpeed = 1.5, scrollEase = 0.04 }: AppOptions = {}
  ) {
    this.container = container;
    this.scrollSpeed = scrollSpeed;

    this.scroll = {
      ease: scrollEase,
      current: 0,
      target: 0,
      last: 0
    };

    this.isDown = false;
    this.axis = null;
    this.raf = null;

    this.onCheckDebounce = debounce(this.onCheck.bind(this), 200);

    this.createRenderer();
    this.createCamera();
    this.createScene();

    this.onResize();

    this.createGeometry();
    this.createMedias(items, bend, textColor);

    this.boundUpdate = this.update.bind(this);
    this.start();
    this.addEventListeners();
  }

  createRenderer() {
    this.renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, 2)
    });

    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);

    this.container.appendChild(this.gl.canvas);
  }

  createCamera() {
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
  }

  createScene() {
    this.scene = new Transform();
  }

  createGeometry() {
    this.planeGeometry = new Plane(this.gl, {
      heightSegments: 50,
      widthSegments: 100
    });
  }

  createMedias(items?: GalleryItem[], bend = 2, textColor = paper) {
    const defaultItems: GalleryItem[] = [
      { image: 'https://picsum.photos/seed/1/800/600', text: 'Bridge' },
      { image: 'https://picsum.photos/seed/2/800/600', text: 'Desk Setup' },
      { image: 'https://picsum.photos/seed/3/800/600', text: 'Waterfall' }
    ];

    const galleryItems = items && items.length ? items : defaultItems;

    this.mediasImages = galleryItems.concat(galleryItems);

    this.medias = this.mediasImages.map((data, index) => {
      return new Media({
        geometry: this.planeGeometry,
        gl: this.gl,
        image: data.image,
        index,
        length: this.mediasImages.length,
        scene: this.scene,
        screen: this.screen,
        text: data.text,
        viewport: this.viewport,
        bend,
        textColor
      });
    });
  }

  pxToWorld() {
    return this.viewport.width / this.screen.width;
  }

  onTouchDown(e: MouseEvent | TouchEvent) {
    const point = 'touches' in e && e.touches ? e.touches[0] : (e as MouseEvent);

    this.isDown = true;
    this.axis = 'touches' in e ? null : 'x';
    this.scroll.position = this.scroll.current;
    this.startX = point.clientX;
    this.startY = point.clientY;
  }

  onTouchMove(e: MouseEvent | TouchEvent) {
    if (!this.isDown) {
      return;
    }

    const point = 'touches' in e && e.touches ? e.touches[0] : (e as MouseEvent);
    const dx = this.startX - point.clientX;
    const dy = this.startY - point.clientY;

    if (!this.axis) {
      if (Math.abs(dx) < AXIS_LOCK_THRESHOLD && Math.abs(dy) < AXIS_LOCK_THRESHOLD) {
        return;
      }

      this.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';

      if (this.axis === 'y') {
        this.isDown = false;
        this.onCheck();
        return;
      }
    }

    const distance = dx * this.pxToWorld() * (this.scrollSpeed / 1.5);

    this.scroll.target = (this.scroll.position ?? this.scroll.current) + distance;
  }

  onTouchUp() {
    if (!this.isDown) {
      return;
    }

    this.isDown = false;
    this.onCheck();
  }

  onWheel(e: WheelEvent) {
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const delta = horizontal ? e.deltaX : e.deltaY || (e as any).wheelDelta || (e as any).detail;

    this.scroll.target += (delta > 0 ? this.scrollSpeed : -this.scrollSpeed) * 0.2;
    this.onCheckDebounce();
  }

  onKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        this.scroll.target += this.scrollSpeed * 5;
        this.onCheckDebounce();
        break;

      case 'ArrowLeft':
        e.preventDefault();
        this.scroll.target -= this.scrollSpeed * 5;
        this.onCheckDebounce();
        break;

      case 'Home':
        e.preventDefault();
        this.scroll.target = 0;
        this.onCheckDebounce();
        break;

      default:
        break;
    }
  }

  onCheck() {
    if (!this.medias || !this.medias[0]) {
      return;
    }

    const width = this.medias[0].width;
    const itemIndex = Math.round(Math.abs(this.scroll.target) / width);
    const item = width * itemIndex;

    this.scroll.target = this.scroll.target < 0 ? -item : item;
  }

  onResize() {
    this.screen = {
      width: this.container.clientWidth,
      height: this.container.clientHeight
    };

    if (!this.screen.width || !this.screen.height) {
      return;
    }

    this.renderer.setSize(this.screen.width, this.screen.height);

    this.camera.perspective({
      aspect: this.screen.width / this.screen.height
    });

    const fov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    const width = height * this.camera.aspect;

    this.viewport = { width, height };

    if (this.medias) {
      this.medias.forEach(media => {
        media.onResize({ screen: this.screen, viewport: this.viewport });
      });
    }
  }

  start() {
    if (!this.raf) {
      this.raf = window.requestAnimationFrame(this.boundUpdate);
    }
  }

  stop() {
    if (this.raf) {
      window.cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  update() {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);

    const direction = this.scroll.current > this.scroll.last ? 'right' : 'left';

    if (this.medias) {
      this.medias.forEach(media => {
        media.update(this.scroll, direction);
      });
    }

    this.renderer.render({ scene: this.scene, camera: this.camera });

    this.scroll.last = this.scroll.current;

    this.raf = window.requestAnimationFrame(this.boundUpdate);
  }

  addEventListeners() {
    this.boundOnWheel = this.onWheel.bind(this);
    this.boundOnTouchDown = this.onTouchDown.bind(this);
    this.boundOnTouchMove = this.onTouchMove.bind(this);
    this.boundOnTouchUp = this.onTouchUp.bind(this);
    this.boundOnKeyDown = this.onKeyDown.bind(this);

    this.container.addEventListener('wheel', this.boundOnWheel, { passive: true });
    this.container.addEventListener('mousedown', this.boundOnTouchDown);
    this.container.addEventListener('touchstart', this.boundOnTouchDown, { passive: true });
    this.container.addEventListener('touchmove', this.boundOnTouchMove, { passive: true });
    this.container.addEventListener('touchend', this.boundOnTouchUp);
    this.container.addEventListener('touchcancel', this.boundOnTouchUp);
    this.container.addEventListener('keydown', this.boundOnKeyDown);

    window.addEventListener('mousemove', this.boundOnTouchMove);
    window.addEventListener('mouseup', this.boundOnTouchUp);

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          this.start();
        } else {
          this.stop();
        }
      },
      { threshold: 0 }
    );
    this.intersectionObserver.observe(this.container);
  }

  destroy() {
    this.stop();

    this.container.removeEventListener('wheel', this.boundOnWheel);
    this.container.removeEventListener('mousedown', this.boundOnTouchDown);
    this.container.removeEventListener('touchstart', this.boundOnTouchDown);
    this.container.removeEventListener('touchmove', this.boundOnTouchMove);
    this.container.removeEventListener('touchend', this.boundOnTouchUp);
    this.container.removeEventListener('touchcancel', this.boundOnTouchUp);
    this.container.removeEventListener('keydown', this.boundOnKeyDown);

    window.removeEventListener('mousemove', this.boundOnTouchMove);
    window.removeEventListener('mouseup', this.boundOnTouchUp);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
    }

    if (this.gl && this.gl.canvas && this.gl.canvas.parentNode) {
      this.gl.canvas.parentNode.removeChild(this.gl.canvas);
    }
  }
}

export interface CircularGalleryProps {
  items?: GalleryItem[];
  bend?: number;
  textColor?: string;
  fontUrl?: string;
  scrollSpeed?: number;
  scrollEase?: number;
}

export default function CircularGallery({
  items,
  bend = 2,
  textColor = paper,
  fontUrl,
  scrollSpeed = 1.5,
  scrollEase = 0.04
}: CircularGalleryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    let app: App | undefined;
    let mounted = true;

    const initialize = async () => {
      if (fontUrl) {
        await loadGoogleFont(fontUrl);
      }

      if (!mounted || !containerRef.current) {
        return;
      }

      app = new App(containerRef.current, {
        items,
        bend,
        textColor,
        scrollSpeed,
        scrollEase
      });
    };

    initialize();

    return () => {
      mounted = false;

      if (app) {
        app.destroy();
      }
    };
  }, [items, bend, textColor, fontUrl, scrollSpeed, scrollEase]);

  return (
    <div
      className="circular-gallery relative size-full touch-pan-y select-none overflow-hidden -outline-offset-4"
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Skills gallery"
    />
  );
}
