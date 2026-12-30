'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl';

const IMAGE_WIDTH = 2494;
const IMAGE_HEIGHT = 908;

const vertexShader = `
precision highp float;

attribute vec3 position;
attribute vec2 uv;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform sampler2D tMap;
uniform float uVelocity;
uniform float uPointer;
uniform vec2 uMouse;
uniform float uViewportAspect;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;

  // Keep the distortion away from the borders so the artwork never smears.
  float edgeX = smoothstep(0.0, 0.05, uv.x) * (1.0 - smoothstep(0.95, 1.0, uv.x));
  float edgeY = smoothstep(0.0, 0.10, uv.y) * (1.0 - smoothstep(0.90, 1.0, uv.y));
  float edge = edgeX * edgeY;

  // Scroll velocity becomes a soft horizontal ripple across the halftone.
  float ripple = sin(uv.y * 9.0 + uv.x * 3.0) * 0.007
               + sin(uv.y * 21.0 - uv.x * 5.0) * 0.0025;
  vec2 offset = vec2(ripple, cos(uv.x * 6.0) * 0.0035) * uVelocity;

  // Pointer acts as a quiet lens, aspect-corrected in screen space.
  vec2 delta = uv - uMouse;
  delta.x *= uViewportAspect;
  float dist = length(delta);
  float lens = (1.0 - smoothstep(0.0, 0.3, dist)) * uPointer;
  vec2 dir = delta / max(dist, 0.0001);
  dir.x /= uViewportAspect;
  offset -= dir * lens * 0.022;

  uv += offset * edge;

  gl_FragColor = texture2D(tMap, uv);
}
`;

interface HalftoneUniforms {
  tMap: { value: Texture | null };
  uVelocity: { value: number };
  uPointer: { value: number };
  uMouse: { value: [number, number] };
  uViewportAspect: { value: number };
}

/**
 * The footer halftone, animated by an OGL displacement pass.
 * The static <picture> sits underneath as the no-JS / reduced-motion /
 * no-WebGL fallback and is faded out once the shader has its texture.
 */
export default function HalftoneFooter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const host = hostRef.current;
    if (!container || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    setReady(false);

    let renderer: Renderer | null = null;
    let camera: Camera | null = null;
    let scene: Transform | null = null;
    let texture: Texture | null = null;
    let uniforms: HalftoneUniforms | null = null;
    let pictureImage: HTMLImageElement | null = null;
    let raf = 0;

    let disposed = false;
    let started = false;
    let visible = false;
    let velocity = 0;
    let pointer = 0;
    let pointerTarget = 0;
    let lastScroll = window.scrollY;
    let lastSource = '';

    const mouse: [number, number] = [0.5, 0.5];

    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      mouse[0] = (event.clientX - rect.left) / rect.width;
      mouse[1] = 1 - (event.clientY - rect.top) / rect.height;
      pointerTarget = 1;
    };

    const onPointerLeave = () => {
      pointerTarget = 0;
    };

    const onVisibilityChange = () => {
      if (!document.hidden && visible && started && !raf) {
        raf = requestAnimationFrame(tick);
      }
    };

    const addPointerListeners = () => {
      if (!hoverQuery.matches) return;
      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('pointerleave', onPointerLeave);
    };

    const removePointerListeners = () => {
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };

    const uploadTexture = () => {
      if (disposed || !renderer || !pictureImage) return;

      const img = pictureImage;
      const source = img.currentSrc;

      if (!img.naturalWidth || !source) return;
      if (source === lastSource && texture) return;

      lastSource = source;

      const gl = renderer.gl;

      // A halftone banner does not need a 2500px texture on a phone. Cap the
      // upload so the footer stays light on mobile GPUs.
      let bitmap: HTMLImageElement | HTMLCanvasElement = img;
      const maxWidth = 1600;
      if (img.naturalWidth > maxWidth) {
        const scale = maxWidth / img.naturalWidth;
        const canvas = document.createElement('canvas');
        canvas.width = maxWidth;
        canvas.height = Math.round(img.naturalHeight * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          bitmap = canvas;
        }
      }

      const next = new Texture(gl, {
        image: bitmap,
        generateMipmaps: true,
        minFilter: gl.LINEAR_MIPMAP_LINEAR,
        magFilter: gl.LINEAR,
      });

      if (uniforms) uniforms.tMap.value = next;

      const previous = texture;
      texture = next;
      if (previous) gl.deleteTexture(previous.texture);

      // Paint one frame before revealing the canvas.
      if (scene && camera) renderer.render({ scene, camera });
      setReady(true);
    };

    const onImageLoad = () => uploadTexture();

    const resize = () => {
      if (!renderer || !uniforms) return;

      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      renderer.setSize(width, height);
      uniforms.uViewportAspect.value = width / height;
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (!disposed) setReady(false);
    };

    const tick = () => {
      raf = 0;

      if (!renderer || !scene || !camera || !uniforms) return;
      if (!visible || document.hidden) return;

      // Keep the loop alive while the texture uploads, but never draw with a
      // null sampler — OGL throws if a sampler uniform has no texture.
      raf = requestAnimationFrame(tick);
      if (!uniforms.tMap.value) return;

      const y = window.scrollY;
      const delta = y - lastScroll;
      lastScroll = y;

      const target = Math.max(-1.2, Math.min(1.2, delta / 42));
      velocity += (target - velocity) * 0.12;
      pointer += (pointerTarget - pointer) * 0.08;

      uniforms.uVelocity.value = velocity;
      uniforms.uPointer.value = pointer;
      uniforms.uMouse.value = mouse;

      renderer.render({ scene, camera });
    };

    const resizeObserver = new ResizeObserver(() => resize());

    const init = () => {
      try {
        renderer = new Renderer({
          alpha: true,
          antialias: false,
          dpr: Math.min(window.devicePixelRatio || 1, 2),
        });
      } catch {
        renderer = null;
        return;
      }

      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);

      camera = new Camera(gl, {
        left: -1,
        right: 1,
        bottom: -1,
        top: 1,
        near: 0.1,
        far: 100,
      });
      camera.position.z = 1;

      uniforms = {
        tMap: { value: null },
        uVelocity: { value: 0 },
        uPointer: { value: 0 },
        uMouse: { value: mouse },
        uViewportAspect: { value: 1 },
      };

      const program = new Program(gl, {
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertex: vertexShader,
        fragment: fragmentShader,
        uniforms,
      });

      scene = new Transform();
      scene.addChild(new Mesh(gl, { geometry: new Plane(gl, { width: 2, height: 2 }), program }));

      host.appendChild(gl.canvas);
      gl.canvas.style.display = 'block';
      gl.canvas.style.width = '100%';
      gl.canvas.style.height = '100%';
      gl.canvas.addEventListener('webglcontextlost', onContextLost);

      resize();

      pictureImage = container.querySelector('img');
      if (pictureImage) {
        pictureImage.addEventListener('load', onImageLoad);
        uploadTexture();
      }

      addPointerListeners();
      resizeObserver.observe(container);

      if (visible) raf = requestAnimationFrame(tick);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        visible = entry.isIntersecting;

        if (!entry.isIntersecting) return;

        lastScroll = window.scrollY;
        velocity = 0;

        if (!started) {
          started = true;
          init();
        } else if (!raf) {
          raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: '300px 0px' }
    );

    intersectionObserver.observe(container);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      removePointerListeners();
      document.removeEventListener('visibilitychange', onVisibilityChange);

      if (pictureImage) pictureImage.removeEventListener('load', onImageLoad);

      if (renderer) {
        const gl = renderer.gl;
        gl.canvas.removeEventListener('webglcontextlost', onContextLost);
        gl.canvas.remove();

        if (texture) gl.deleteTexture(texture.texture);

        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }

      renderer = null;
      scene = null;
      camera = null;
      uniforms = null;
      texture = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative z-0 block -mt-10 overflow-hidden mix-blend-multiply brightness-[1.041] sm:-mt-16 lg:-mt-24"
      style={{ aspectRatio: `${IMAGE_WIDTH} / ${IMAGE_HEIGHT}` }}
    >
      <picture
        className={`block h-full w-full transition-opacity duration-700 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <source media="(max-width: 767px)" srcSet="/assets/images/footer_mobile.png" />
        <Image
          src="/assets/images/halftone_footer.png"
          alt=""
          width={IMAGE_WIDTH}
          height={IMAGE_HEIGHT}
          sizes="100vw"
          className="h-full w-full object-cover"
        />
      </picture>

      <div
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
