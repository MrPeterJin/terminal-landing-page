// The 3D desk: an original display, mechanical keyboard and mouse built from
// primitives. The screen is real DOM (CSS3D), so the terminal stays live.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CSS3DObject,
  CSS3DRenderer,
} from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { createScanner } from "./scanner";

export const SCREEN = { width: 1040, height: 624 };
const PX = 0.01; // world units per screen pixel
const SW = SCREEN.width * PX;
const SH = SCREEN.height * PX;
const SCREEN_Y = 4.6;

export type Desk = {
  scan: (index: number) => void;
  setZoom: (zoom: boolean) => void;
  dispose: () => void;
};

type KeyCap = {
  mesh: THREE.Mesh;
  code: string;
  send: string;
  y: number;
  down: boolean;
};

// [label, KeyboardEvent.code, width in units]
type K = [string, string, number?];
const letters = (s: string): K[] =>
  s.split("").map(c => [c, `Key${c.toUpperCase()}`]);
const ROWS: K[][] = [
  [
    ["esc", "Escape"],
    ..."1234567890".split("").map((c): K => [c, `Digit${c}`]),
    ["-", "Minus"],
    ["=", "Equal"],
    ["⌫", "Backspace", 2],
  ],
  [
    ["tab", "Tab", 1.5],
    ...letters("qwertyuiop"),
    ["[", "BracketLeft"],
    ["]", "BracketRight"],
    ["\\", "Backslash", 1.5],
  ],
  [
    ["caps", "CapsLock", 1.75],
    ...letters("asdfghjkl"),
    [";", "Semicolon"],
    ["'", "Quote"],
    ["enter", "Enter", 2.25],
  ],
  [
    ["shift", "ShiftLeft", 2.25],
    ...letters("zxcvbnm"),
    [",", "Comma"],
    [".", "Period"],
    ["/", "Slash"],
    ["↑", "ArrowUp"],
    ["shift", "ShiftRight", 1.75],
  ],
  [
    ["ctrl", "ControlLeft", 1.5],
    ["alt", "AltLeft", 1.5],
    ["", "Space", 7],
    ["alt", "AltRight", 1.5],
    ["←", "ArrowLeft"],
    ["↓", "ArrowDown"],
    ["→", "ArrowRight"],
  ],
];
const SEND: Record<string, string> = {
  Backspace: "Backspace",
  Tab: "Tab",
  Enter: "Enter",
  Space: " ",
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
};

const box = (w: number, h: number, d: number, r: number, mat: THREE.Material) =>
  new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);

const canvasTexture = (
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void
) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

export const createDesk = (
  host: HTMLElement,
  screen: HTMLElement,
  onKey: (key: string) => void,
  onToggleZoom: () => void
): Desk => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "desk-gl";
  const css = new CSS3DRenderer();
  css.domElement.className = "desk-css";
  host.append(renderer.domElement, css.domElement);

  const scene = new THREE.Scene();
  const cssScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 200);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-6, 12, 10);
  scene.add(sun);

  const alu = new THREE.MeshStandardMaterial({
    color: 0xc9ced6,
    metalness: 0.85,
    roughness: 0.32,
  });
  const graphite = new THREE.MeshStandardMaterial({
    color: 0x20242b,
    metalness: 0.55,
    roughness: 0.42,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2c313a,
    metalness: 0.1,
    roughness: 0.55,
  });
  const modMat = new THREE.MeshStandardMaterial({
    color: 0x484f5b,
    metalness: 0.1,
    roughness: 0.55,
  });

  /* ---- display ---- */
  const display = new THREE.Group();
  display.position.y = SCREEN_Y;
  const body = box(SW + 0.34, SH + 0.34, 0.34, 0.16, graphite);
  body.position.z = -0.19;
  const back = box(4.2, 2.6, 0.4, 0.2, alu);
  back.position.set(0, -0.4, -0.5);
  display.add(body, back);

  const neck = box(0.9, SCREEN_Y - 0.5, 0.26, 0.12, alu);
  neck.position.set(0, (SCREEN_Y - 0.5) / 2, -0.85);
  const foot = box(4.2, 0.16, 2.3, 0.07, alu);
  foot.position.set(0, 0.08, -0.5);
  scene.add(display, neck, foot);

  const object = new CSS3DObject(screen);
  object.scale.setScalar(PX);
  object.position.set(0, SCREEN_Y, 0.001);
  cssScene.add(object);

  /* ---- keyboard ---- */
  const U = 0.52;
  const board = new THREE.Group();
  board.position.set(-0.55, 0, 2.5);
  board.rotation.x = 0.07;
  const deck = box(15 * U + 0.36, 0.26, 5 * U + 0.36, 0.1, alu);
  deck.position.y = 0.2;
  board.add(deck);

  const keys: KeyCap[] = [];
  ROWS.forEach((row, r) => {
    let x = (-15 * U) / 2;
    row.forEach(([label, code, w = 1]) => {
      const isMod =
        label.length > 1 ||
        w > 1 ||
        label.startsWith("←") ||
        "↑↓→".includes(label || " ");
      const cap = box(
        w * U - 0.06,
        0.2,
        U - 0.06,
        0.05,
        isMod ? modMat : capMat
      );
      cap.position.set(x + (w * U) / 2, 0.42, (r - 2) * U);
      if (label) {
        const text = canvasTexture(Math.round(128 * w), 128, c => {
          c.fillStyle = "#e8edf4";
          c.font = `600 ${
            label.length > 1 ? 34 : 56
          }px ui-sans-serif, system-ui, sans-serif`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(
            label.length === 1 ? label.toUpperCase() : label,
            64 * w,
            64
          );
        });
        const face = new THREE.Mesh(
          new THREE.PlaneGeometry(w * U - 0.12, U - 0.12),
          new THREE.MeshBasicMaterial({ map: text, transparent: true })
        );
        face.rotation.x = -Math.PI / 2;
        face.position.y = 0.102;
        cap.add(face);
      }
      const send = SEND[code] ?? (label.length === 1 ? label : "");
      keys.push({ mesh: cap, code, send, y: 0.42, down: false });
      board.add(cap);
      x += w * U;
    });
  });
  scene.add(board);

  /* ---- mouse ---- */
  const mouse = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    graphite
  );
  shell.scale.set(0.82, 0.62, 1.3);
  const wheel = box(0.09, 0.09, 0.3, 0.04, alu);
  wheel.position.set(0, 0.37, -0.36);
  mouse.add(shell, wheel);
  mouse.position.set(4.7, 0.04, 2.5);
  scene.add(mouse);

  /* ---- soft contact shadows ---- */
  const shadowMap = canvasTexture(256, 256, c => {
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, "rgba(20,30,50,0.42)");
    g.addColorStop(1, "rgba(20,30,50,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const shadow = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0, z);
    scene.add(m);
  };
  shadow(7, 4.4, 0, -0.4);
  shadow(11, 4.8, -0.55, 2.6);
  shadow(1.9, 2.5, 4.7, 2.5);

  /* ---- slide scanner ---- */
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scanner = createScanner(still);
  scanner.group.position.set(8.3, 0, 0.3);
  scanner.group.rotation.y = -0.3;
  scene.add(scanner.group);
  shadow(7.4, 5.8, 8.3, 0.1);
  shadow(4.8, 1.8, 7.6, 2.75);

  /* ---- camera ---- */
  // the desk view is centred between the monitor and the scanner
  const MIDDLE = 2.75;
  let width = 1;
  let height = 1;
  let zoomed = false;
  // where a press on the monitor began, to tell a click from a drag
  let tap: { x: number; y: number } | null = null;
  const pointer = new THREE.Vector2();
  const drag = { yaw: 0, pitch: 0, active: false, x: 0, y: 0, moved: 0 };
  // start off-axis and ease in
  const view = {
    x: MIDDLE,
    yaw: still ? 0 : -0.55,
    pitch: still ? 0.2 : 0.36,
    dist: still ? 25.6 : 42,
    y: 4.7,
  };
  let overScreen = false;

  const fit = (w: number, h: number) => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(h / 2 / t, w / 2 / (t * camera.aspect));
  };

  const resize = () => {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    css.setSize(width, height);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  /* ---- input ---- */
  const ray = new THREE.Raycaster();
  const aim = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1
      ),
      camera
    );
  };
  const hit = (e: PointerEvent) => {
    aim(e);
    const found = ray.intersectObjects(
      keys.map(k => k.mesh),
      false
    )[0];
    return keys.find(k => k.mesh === found?.object);
  };
  /** the scanner part under the pointer: a slide, or the body */
  const onScanner = (e: PointerEvent) => {
    if (screen.contains(e.target as Node)) return undefined;
    aim(e);
    let found: THREE.Object3D | null =
      ray.intersectObjects(scanner.targets, true)[0]?.object ?? null;
    while (found && !scanner.targets.includes(found)) found = found.parent;
    return found ?? undefined;
  };
  const onMonitor = (e: PointerEvent) => {
    if (screen.contains(e.target as Node)) return true;
    aim(e);
    return ray.intersectObjects([body, back], false).length > 0;
  };
  const press = (key: KeyCap, down: boolean) => (key.down = down);

  const onDown = (e: PointerEvent) => {
    tap = null;
    if (e.button !== 0) return;
    if (screen.contains(e.target as Node)) {
      // links keep their own click
      if (!(e.target as Element).closest("a"))
        tap = { x: e.clientX, y: e.clientY };
      return;
    }
    const key = hit(e);
    if (key) {
      e.preventDefault(); // keep the terminal focused
      press(key, true);
      setTimeout(() => press(key, false), 110);
      if (key.send) onKey(key.send);
      return;
    }
    e.preventDefault(); // clicks around the desk keep the terminal focused
    const part = onScanner(e);
    if (part) return scanner.click(part);
    if (onMonitor(e)) tap = { x: e.clientX, y: e.clientY };
    Object.assign(drag, { active: true, x: e.clientX, y: e.clientY, moved: 0 });
  };
  const onMove = (e: PointerEvent) => {
    pointer.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      (e.clientY / window.innerHeight) * 2 - 1
    );
    overScreen = screen.contains(e.target as Node);
    if (drag.active) {
      drag.yaw = THREE.MathUtils.clamp(
        drag.yaw - (e.clientX - drag.x) * 0.004,
        -0.7,
        0.7
      );
      drag.pitch = THREE.MathUtils.clamp(
        drag.pitch + (e.clientY - drag.y) * 0.003,
        -0.08,
        0.45
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (host.contains(e.target as Node)) {
      host.dataset.over = onMonitor(e) ? "monitor" : "";
      host.style.cursor =
        !overScreen && (hit(e) || onScanner(e))
          ? "pointer"
          : overScreen
          ? "auto"
          : "grab";
    }
  };
  const onUp = (e: PointerEvent) => {
    drag.active = false;
    const start = tap;
    tap = null;
    if (!start || e.type !== "pointerup") return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    // dragging to look around or to select text is not a click
    if (moved < 6 && !window.getSelection()?.toString()) onToggleZoom();
  };
  const onKeyboard = (e: KeyboardEvent) => {
    const key = keys.find(k => k.code === e.code);
    if (key) press(key, e.type === "keydown");
  };
  const onBlur = () => keys.forEach(k => press(k, false));
  const onDouble = (e: MouseEvent) => {
    if (!screen.contains(e.target as Node)) drag.yaw = drag.pitch = 0;
  };

  host.addEventListener("pointerdown", onDown);
  host.addEventListener("dblclick", onDouble);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("keydown", onKeyboard);
  window.addEventListener("keyup", onKeyboard);
  window.addEventListener("blur", onBlur);

  /* ---- loop (paused while the desk is off screen) ---- */
  const clock = new THREE.Clock();
  let calm = pointer.clone();
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const ease = still ? 1 : 1 - Math.exp(-dt * 4.5);
    // hold the view steady while the visitor is using the screen
    if (!overScreen && !still) calm = calm.lerp(pointer, ease);

    const goal = zoomed
      ? { x: 0, yaw: 0, pitch: 0, dist: fit(SW / 0.94, SH / 0.9), y: SCREEN_Y }
      : {
          x: MIDDLE,
          yaw: drag.yaw + calm.x * 0.09,
          pitch: 0.2 + drag.pitch + calm.y * 0.035,
          // leaves the top of the page free for the opening text
          dist: Math.max(25.6, fit(17.4, 0)),
          y: 4.7,
        };
    view.x += (goal.x - view.x) * ease;
    view.yaw += (goal.yaw - view.yaw) * ease;
    view.pitch += (goal.pitch - view.pitch) * ease;
    view.dist += (goal.dist - view.dist) * ease;
    view.y += (goal.y - view.y) * ease;
    camera.position.set(
      view.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist,
      view.y + Math.sin(view.pitch) * view.dist,
      Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist
    );
    camera.lookAt(view.x, view.y, 0);
    scanner.update(dt);

    keys.forEach(k => {
      k.mesh.position.y +=
        ((k.down ? k.y - 0.09 : k.y) - k.mesh.position.y) * 0.5;
    });
    mouse.position.x = 4.7 + calm.x * 0.22;
    mouse.position.z = 2.5 + calm.y * 0.18;

    renderer.render(scene, camera);
    css.render(cssScene, camera);
  };
  frame(); // attaches the screen to the page straight away
  const visible = new IntersectionObserver(entries =>
    renderer.setAnimationLoop(
      entries[entries.length - 1].isIntersecting ? frame : null
    )
  );
  visible.observe(host);

  return {
    scan: scanner.load,
    setZoom: value => {
      zoomed = value;
      host.dataset.zoom = String(value);
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      visible.disconnect();
      observer.disconnect();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("dblclick", onDouble);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKeyboard);
      window.removeEventListener("keyup", onKeyboard);
      window.removeEventListener("blur", onBlur);
      scene.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.MeshBasicMaterial;
          m.map?.dispose();
          m.dispose();
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      css.domElement.remove();
    },
  };
};
