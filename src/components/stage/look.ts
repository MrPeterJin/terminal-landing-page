// What makes the desk read as a photograph rather than a model: surface
// detail for the materials, and a camera-like finish on the render (ambient
// occlusion, a filmic curve, a little bloom, lens falloff and grain).
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/* ---------------- surface detail ---------------- */

/** a fixed pseudo-random sequence, so the surfaces look the same every visit */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const data = (
  size: number,
  draw: (c: CanvasRenderingContext2D, rand: () => number) => void,
  seed: number
) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  draw(c, seeded(seed));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture; // linear data: these feed bump and roughness, not colour
};

const cache = new Map<string, THREE.Texture>();
const once = (key: string, make: () => THREE.Texture) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

/** fine speckle: bead-blasted metal, PBT plastic, plaster */
export const grit = (repeat = 1) => {
  const t = once("grit", () =>
    data(
      256,
      (c, rand) => {
        c.fillStyle = "#808080";
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 9000; i++) {
          const v = Math.round(90 + rand() * 80);
          c.fillStyle = `rgba(${v},${v},${v},0.55)`;
          c.fillRect(rand() * 256, rand() * 256, 1 + rand() * 1.6, 1 + rand());
        }
      },
      7
    )
  ).clone();
  t.repeat.set(repeat, repeat);
  return t;
};

/** soft blotches: wear and fingerprints, for roughness that is not uniform */
export const smudge = (repeat = 1) => {
  const t = once("smudge", () =>
    data(
      256,
      (c, rand) => {
        c.fillStyle = "#8a8a8a";
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 70; i++) {
          const x = rand() * 256;
          const y = rand() * 256;
          const r = 10 + rand() * 46;
          const dark = rand() > 0.5;
          // draw each blot on every side, so the texture tiles
          for (const dx of [-256, 0, 256])
            for (const dy of [-256, 0, 256]) {
              const cx = x + dx;
              const cy = y + dy;
              const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
              const v = dark ? "60,60,60" : "190,190,190";
              g.addColorStop(0, `rgba(${v},0.22)`);
              g.addColorStop(1, `rgba(${v},0)`);
              c.fillStyle = g;
              c.fillRect(cx - r, cy - r, r * 2, r * 2);
            }
        }
      },
      19
    )
  ).clone();
  t.repeat.set(repeat, repeat);
  return t;
};

/** long fine streaks along x: brushed aluminium */
export const brushed = (repeat = 1) => {
  const t = once("brushed", () =>
    data(
      512,
      (c, rand) => {
        c.fillStyle = "#808080";
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2600; i++) {
          const v = Math.round(70 + rand() * 110);
          c.fillStyle = `rgba(${v},${v},${v},0.35)`;
          const y = rand() * 512;
          const x = rand() * 512;
          const len = 60 + rand() * 400;
          c.fillRect(x, y, len, 0.6 + rand() * 0.8);
          c.fillRect(x - 512, y, len, 0.6 + rand() * 0.8);
        }
      },
      23
    )
  ).clone();
  t.repeat.set(repeat, repeat);
  return t;
};

/** anodised, brushed aluminium with soft, directional highlights */
export const aluminium = (color = 0xc6cbd2, roughness = 0.34) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 1,
    roughness,
    roughnessMap: brushed(2),
    bumpMap: brushed(2),
    bumpScale: 0.25,
    anisotropy: 0.55,
    clearcoat: 0.15,
    clearcoatRoughness: 0.4,
  });

/** matte, bead-blasted metal or textured plastic */
export const satin = (
  color: number,
  roughness = 0.55,
  metalness = 0,
  repeat = 4
) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    roughnessMap: smudge(repeat / 4),
    bumpMap: grit(repeat),
    bumpScale: 0.35,
  });

/** glazed ceramic or gloss-painted plastic: a hard, clear coat */
export const glazed = (color: number, roughness = 0.5) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    roughnessMap: smudge(1),
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });

/* ---------------- the camera ---------------- */

// lens falloff, a hint of chromatic fringing toward the edges, and grain
const Lens = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    time: { value: 0 },
    vignette: { value: 0.3 },
    grain: { value: 0.035 },
    fringe: { value: 0.00035 },
    contrast: { value: 1.1 },
    saturation: { value: 1.08 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time, vignette, grain, fringe, contrast, saturation;
    varying vec2 vUv;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453);
    }
    void main() {
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec2 shift = d * r2 * fringe * 8.0;
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = vec3(
        texture2D(tDiffuse, vUv + shift).r,
        base.g,
        texture2D(tDiffuse, vUv - shift).b
      );
      // a gentle S-curve and a little colour back after the filmic curve
      col = clamp((col - 0.5) * contrast + 0.5, 0.0, 1.0);
      col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, saturation);
      // cos^4-like falloff, kept gentle
      col *= mix(1.0, smoothstep(0.85, 0.15, r2 * 1.6), vignette);
      // grain sits mostly in the mid-tones, like film
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float n = hash(vUv * vec2(1931.0, 1171.0)) - 0.5;
      col += n * grain * (1.0 - abs(luma - 0.5) * 1.4);
      gl_FragColor = vec4(col, base.a);
    }`,
};

export type Camera = {
  render: (dt: number) => void;
  setSize: (w: number, h: number) => void;
  dispose: () => void;
};

/** the full finish, or a plain render where the machine cannot afford it */
export const createCamera = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  rich: boolean
): Camera => {
  if (!rich)
    return {
      render: () => renderer.render(scene, camera),
      setSize: () => undefined, // the renderer is sized by the caller
      dispose: () => undefined,
    };

  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.updateGtaoMaterial({
    radius: 0.9,
    distanceExponent: 1.6,
    thickness: 1.2,
    scale: 1.15,
    samples: 12,
  });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6 });
  ao.blendIntensity = 0.85;
  composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.14, 0.5, 0.95);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const lens = new ShaderPass(Lens);
  composer.addPass(lens);

  // if the finish costs too much here, first render it at a lower
  // resolution, and only then fall back to a plain render
  let level = 0; // 0 full, 1 reduced, 2 plain
  let frames = 0;
  let spent = 0;
  let size = { w: 1, h: 1 };
  const apply = () => {
    composer.setPixelRatio(level ? 1 : renderer.getPixelRatio());
    composer.setSize(size.w, size.h);
  };
  return {
    render: dt => {
      if (level === 2) return renderer.render(scene, camera);
      lens.uniforms.time.value = (lens.uniforms.time.value + dt * 7.3) % 100;
      composer.render(dt);
      // the GPU works asynchronously: judge by the time between frames
      if (frames < 90) {
        frames++;
        if (frames > 30) spent += dt * 1000;
        if (frames === 90 && spent / 60 > (level ? 30 : 20)) {
          level++;
          frames = spent = 0;
          if (level === 1) {
            ao.updateGtaoMaterial({ samples: 8 });
            apply();
          }
        }
      }
    },
    setSize: (w, h) => {
      size = { w, h };
      apply();
    },
    dispose: () => {
      composer.dispose();
      target.dispose();
      ao.dispose();
      bloom.dispose();
      cache.forEach(t => t.dispose());
      cache.clear();
    },
  };
};
