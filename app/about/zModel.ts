import { Camera, Color, Geometry, Mesh, Program, Renderer } from 'ogl';
import { paper } from '../palette';

// A half-turn of this outline makes the other half of the monogram.
// The second contour is inset for the polished lip on both faces.
const outline = [[-91, 100], [90, 100], [90, 53], [15, -25], [15, 53], [-91, 53]];
const inset = [[-87, 96], [86, 96], [86, 55], [19, -15], [19, 57], [-87, 57]];

function extrudeZ() {
  const positions: number[] = [];
  const normals: number[] = [];

  for (const half of [1, -1]) {
    function vertex(i: number, z: number, nx: number, ny: number, nz: number) {
      const [x, y] = (nz ? inset : outline)[i];
      positions.push(half * x, half * y, z);
      normals.push(half * nx, half * ny, nz);
    }

    for (const face of [1, -1]) {
      for (const i of [0, 1, 4, 4, 5, 0, 1, 2, 4, 2, 3, 4]) {
        vertex(i, face * 23, 0, 0, face);
      }
    }

    outline.forEach(([x, y], i) => {
      const j = (i + 1) % outline.length;
      const dx = outline[j][0] - x;
      const dy = outline[j][1] - y;
      const length = Math.hypot(dx, dy);
      const nx = -dy / length;
      const ny = dx / length;
      // Each strip bridges two adjacent rings. Interpolating the normals
      // across the lip gives a rounded highlight without extra subdivisions.
      for (const [a, b] of [[-23, -19], [-19, 19], [19, 23]]) {
        for (const [index, z] of [[i, a], [j, a], [j, b], [i, a], [j, b], [i, b]]) {
          const lip = Math.abs(z) === 23;
          vertex(index, z, nx, ny, lip ? Math.sign(z) * 5 : 0);
        }
      }
    });
  }

  return {
    position: { data: new Float32Array(positions), size: 3 },
    normal: { data: new Float32Array(normals), size: 3 },
  };
}

const vertex = `
  attribute vec3 position, normal;
  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform mat3 normalMatrix;
  varying vec3 vNormal, vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * vec4(vPosition, 1.);
  }
`;

const fragment = `
  precision highp float;
  varying vec3 vNormal, vPosition;
  uniform float paint;
  uniform vec3 baseColor;

  void main() {
    vec3 eye = normalize(-vPosition);
    vec3 n = normalize(vNormal);
    vec3 r = reflect(-eye, n);
    float rim = pow(1. - clamp(dot(n, eye), 0., 1.), 3.);
    float key = max(dot(n, normalize(vec3(-.45, .75, .65))), 0.);
    float sky = smoothstep(-.4, .8, r.y);
    vec3 red = mix(vec3(.32, .008, .022), vec3(1., .19, .135), .7*key + .5*sky);
    red += vec3(.22, .033, .01) * smoothstep(-.9, -.85, r.y);
    // Reflect a broad overhead light and two narrow studio strips.
    float top = smoothstep(.74, .84, r.y);
    float strip = 1. - smoothstep(.025, .095, abs(abs(r.x + .28 * r.y) - .79));
    float fill = smoothstep(-.65, .4, r.x + r.y * .9);
    red *= .83 + .32 * fill;
    vec3 gloss = vec3(1., .8, .74) * (.35*top + .42*strip + .38*rim);
    gl_FragColor = vec4(mix(baseColor, red + gloss, paint), 1.);
  }
`;

export function createZ(canvas: HTMLCanvasElement) {
  const size = Math.min(768, Math.round(window.innerHeight * .56 * window.devicePixelRatio));
  const renderer = new Renderer({ canvas, width: size, height: size, alpha: true, antialias: true });
  // Keep display size under CSS control when switching to the cursor buffer.
  function fitCanvas() {
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');
  }
  fitCanvas();
  const { gl } = renderer;
  const camera = new Camera(gl, { fov: 29, far: 1200 });
  camera.position.z = 620;
  const geometry = new Geometry(gl, extrudeZ());
  const paint = { value: 0 };
  const baseColor = { value: new Color(paper) };
  const program = new Program(gl, { vertex, fragment, uniforms: { paint, baseColor }, cullFace: false });
  const mesh = new Mesh(gl, { geometry, program });

  return {
    draw(pitch: number, yaw: number, roll: number, color: number, cursor: boolean) {
      const resolution = cursor ? 96 : size;
      if (canvas.width !== resolution) {
        renderer.setSize(resolution, resolution);
        fitCanvas();
      }
      paint.value = color;
      mesh.rotation.set(pitch, yaw, roll);
      renderer.render({ scene: mesh, camera });
    },
    dispose() {
      geometry.remove();
      program.remove();
    },
  };
}
