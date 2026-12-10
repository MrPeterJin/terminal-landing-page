// The 3D lab desk: an original display, mechanical keyboard, mouse, tablet
// and slide scanner, built from primitives. The two screens are real DOM
// (CSS3D), so the terminal and the profile app on them stay live.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CSS3DObject,
  CSS3DRenderer,
} from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { createScanner } from "./scanner";
import { createLab } from "./lab";
import { createTablet, TABLET_PX, TABLET_TILT } from "./tablet";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { aluminium, createCamera, satin } from "./look";

const WALL_BACK = -4.6;
export const SCREEN = { width: 1040, height: 624 };
const PX = 0.01; // world units per screen pixel
const SW = SCREEN.width * PX;
const SH = SCREEN.height * PX;
const SCREEN_Y = 4.6;

/** where the camera is: the whole lab, or close up on one of the devices */
export type View = "lab" | "desktop" | "tablet";

export type Desk = {
  scan: (index: number) => void;
  setView: (view: View) => void;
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
  screens: { monitor: HTMLElement; tablet: HTMLElement },
  handlers: { onKey: (key: string) => void; onPick: (view: View) => void }
): Desk => {
  const { monitor: screen, tablet: pad } = screens;
  const { onKey, onPick } = handlers;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // AgX rolls highlights off like film instead of clipping them to flat colour
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "desk-gl";
  const css = new CSS3DRenderer();
  css.domElement.className = "desk-css";
  host.append(renderer.domElement, css.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9e5de);
  const cssScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 200);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.38;
  // the studio's bright panels come from the left, where the window is
  scene.environmentRotation.set(0, -0.9, 0);
  scene.add(new THREE.HemisphereLight(0xdfe8f5, 0xc9b9a2, 0.16));
  // a ceiling light: a broad pool on the wall that falls away to the edges
  const ceiling = new THREE.SpotLight(0xfff3e4, 260, 60, 0.75, 1, 1.6);
  ceiling.position.set(-2, 22, 9);
  ceiling.target.position.set(0, 4, WALL_BACK);
  scene.add(ceiling, ceiling.target);
  // the key: low, warm afternoon light from a window off to the front left,
  // throwing long shadows across the bench
  const sun = new THREE.DirectionalLight(0xffe6c8, 1.9);
  sun.position.set(-20, 13, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 16,
    bottom: -12,
    near: 1,
    far: 60,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  // and the same sun through the window behind: a warm strip on the bench
  // past the tablet, and a rim on everything it grazes
  const low = new THREE.DirectionalLight(0xffcf96, 2.6);
  low.position.set(-19.8, 17.85, -17.8);
  low.target.position.set(-6, 0, 2);
  low.castShadow = true;
  low.shadow.mapSize.set(2048, 2048);
  Object.assign(low.shadow.camera, {
    left: -16,
    right: 16,
    top: 16,
    bottom: -16,
    near: 1,
    far: 70,
  });
  low.shadow.bias = -0.0003;
  low.shadow.normalBias = 0.03;
  low.shadow.radius = 3;
  scene.add(low, low.target);

  scene.add(createLab().group);

  const alu = aluminium();
  const graphite = satin(0x1c1f25, 0.48, 0.6);
  // PBT caps: dry, slightly textured plastic
  const capMat = satin(0x1d2026, 0.8, 0, 12);
  const modMat = satin(0x363b44, 0.8, 0, 12);
  const devices = new THREE.Group();
  scene.add(devices);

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
  devices.add(display, neck, foot);

  const object = new CSS3DObject(screen);
  object.scale.setScalar(PX);
  object.position.set(0, SCREEN_Y, 0.001);
  cssScene.add(object);
  // the lit screen spills a cool glow onto the keyboard and the bench
  RectAreaLightUniformsLib.init();
  const glow = new THREE.RectAreaLight(0xbcd2ff, 0.55, SW, SH);
  glow.position.set(0, SCREEN_Y, 0.05);
  glow.lookAt(0, SCREEN_Y - 2, 6);
  scene.add(glow);

  /* ---- tablet on its stand, left of the display ---- */
  const tablet = createTablet();
  const TABLET_YAW = 0.34;
  tablet.group.position.set(-9.1, 0, 0.9);
  tablet.group.rotation.y = TABLET_YAW;
  scene.add(tablet.group);
  tablet.group.updateMatrixWorld(true);
  const padObject = new CSS3DObject(pad);
  tablet.anchor.getWorldPosition(padObject.position);
  tablet.anchor.getWorldQuaternion(padObject.quaternion);
  padObject.scale.setScalar(TABLET_PX);
  cssScene.add(padObject);
  // aim a little below the middle of the tablet, so it sits above the switcher
  const padCentre = padObject.position
    .clone()
    .add(
      new THREE.Vector3(0, -0.07 * tablet.size.height, 0).applyQuaternion(
        padObject.quaternion
      )
    );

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
          // printed legends take the room's light, like the caps do
          new THREE.MeshStandardMaterial({
            map: text,
            transparent: true,
            roughness: 0.8,
            depthWrite: false,
          })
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
  devices.add(board);

  /* ---- mouse ---- */
  const mouse = new THREE.Group();
  // a low, egg-shaped shell, highest toward the back where the palm sits,
  // with the two buttons split by a seam
  const shellGeometry = new THREE.SphereGeometry(
    0.62,
    64,
    32,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2
  );
  const p = shellGeometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) / 0.62; // -1 front .. 1 back
    p.setY(i, p.getY(i) * (0.82 + 0.18 * z));
    p.setX(i, p.getX(i) * (0.92 + 0.08 * z));
  }
  shellGeometry.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeometry, satin(0x1a1d22, 0.38, 0.2, 6));
  shell.scale.set(0.82, 0.62, 1.3);
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.03, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x050607 })
  );
  seam.position.set(0, 0.335, -0.5);
  seam.rotation.x = -0.32;
  const wheel = box(0.09, 0.09, 0.22, 0.04, satin(0x55595f, 0.7, 0, 8));
  wheel.position.set(0, 0.36, -0.38);
  mouse.add(shell, seam, wheel);
  mouse.position.set(4.7, 0.04, 2.5);
  devices.add(mouse);

  /* ---- slide scanner ---- */
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scanner = createScanner(still);
  scanner.group.position.set(8.3, 0, 0.3);
  scanner.group.rotation.y = -0.3;
  devices.add(scanner.group);

  devices.traverse(o => {
    if (
      o instanceof THREE.Mesh &&
      !(o.material instanceof THREE.MeshBasicMaterial)
    ) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  /* ---- soft contact shadows, under the real ones ---- */
  const shadowMap = canvasTexture(256, 256, c => {
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, "rgba(40,30,20,0.28)");
    g.addColorStop(1, "rgba(40,30,20,0)");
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
    m.position.set(x, 0.01, z);
    scene.add(m);
  };
  shadow(7, 4.4, 0, -0.4);
  shadow(11, 4.8, -0.55, 2.6);
  shadow(1.9, 2.5, 4.7, 2.5);
  shadow(7.4, 5.8, 8.3, 0.1);
  shadow(4.8, 1.8, 7.6, 2.75);
  shadow(4.6, 4, -9.1, 0.4);

  /* ---- camera ---- */
  // the lab view frames the tablet, display and scanner together
  const LAB = { x: -0.4, y: 4.1, width: 27, minDist: 28 };
  let width = 1;
  let height = 1;
  let current: View = "lab";
  // where a press began and what a click there would show
  let tap: { x: number; y: number; view: View } | null = null;
  // a press that only brought the tablet close; its click must not reach the app
  let swallow = false;
  const pointer = new THREE.Vector2();
  const drag = { yaw: 0, pitch: 0, active: false, x: 0, y: 0 };
  // start off-axis and ease in
  const view = {
    target: new THREE.Vector3(LAB.x, LAB.y, 0),
    yaw: still ? 0 : -0.55,
    pitch: still ? 0.2 : 0.36,
    dist: still ? LAB.minDist : 44,
  };
  let overScreen = false;

  const rich =
    !window.matchMedia("(pointer: coarse)").matches &&
    (navigator.hardwareConcurrency ?? 4) >= 4;
  const lens = createCamera(renderer, scene, camera, rich);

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
    lens.setSize(width, height);
    css.setSize(width, height);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  /* ---- input ---- */
  const ray = new THREE.Raycaster();
  const aim = (e: PointerEvent | MouseEvent) => {
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1
      ),
      camera
    );
  };
  const inside = (e: Event, el: HTMLElement) => el.contains(e.target as Node);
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
    aim(e);
    let found: THREE.Object3D | null =
      ray.intersectObjects(scanner.targets, true)[0]?.object ?? null;
    while (found && !scanner.targets.includes(found)) found = found.parent;
    return found ?? undefined;
  };
  /** the device under the pointer, by its screen or its body */
  const deviceAt = (e: PointerEvent): View | null => {
    if (inside(e, screen)) return "desktop";
    if (inside(e, pad)) return "tablet";
    aim(e);
    const found = ray.intersectObjects([body, back, ...tablet.parts], false)[0];
    if (!found) return null;
    return tablet.parts.includes(found.object) ? "tablet" : "desktop";
  };
  const press = (key: KeyCap, down: boolean) => (key.down = down);

  const onDown = (e: PointerEvent) => {
    tap = null;
    if (e.button !== 0) return;
    const at = { x: e.clientX, y: e.clientY };
    if (inside(e, pad)) {
      // from afar, a press on the tablet only brings it close
      if (current !== "tablet") {
        e.preventDefault();
        swallow = true;
        tap = { ...at, view: "tablet" };
      }
      return;
    }
    if (inside(e, screen)) {
      // links keep their own click; up close the terminal is just used
      if (current !== "desktop" && !(e.target as Element).closest("a"))
        tap = { ...at, view: "desktop" };
      return;
    }
    e.preventDefault(); // clicks around the desk keep the focus where it is
    const key = current !== "tablet" ? hit(e) : undefined;
    if (key) {
      press(key, true);
      setTimeout(() => press(key, false), 110);
      if (key.send) onKey(key.send);
      return;
    }
    const part = onScanner(e);
    if (part) return scanner.click(part);
    const device = deviceAt(e);
    if (device && device !== current) tap = { ...at, view: device };
    else if (!device && current !== "lab") tap = { ...at, view: "lab" };
    if (current === "lab")
      Object.assign(drag, { active: true, x: e.clientX, y: e.clientY });
  };
  const onMove = (e: PointerEvent) => {
    pointer.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      (e.clientY / window.innerHeight) * 2 - 1
    );
    overScreen = inside(e, screen) || inside(e, pad);
    if (drag.active) {
      drag.yaw = THREE.MathUtils.clamp(
        drag.yaw - (e.clientX - drag.x) * 0.004,
        -0.6,
        0.6
      );
      drag.pitch = THREE.MathUtils.clamp(
        drag.pitch + (e.clientY - drag.y) * 0.003,
        -0.08,
        0.4
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (!host.contains(e.target as Node)) return;
    const device = deviceAt(e);
    host.style.cursor =
      device === current
        ? ""
        : device
        ? "zoom-in"
        : current === "lab"
        ? hit(e) || onScanner(e)
          ? "pointer"
          : "grab"
        : current === "desktop" && hit(e)
        ? "pointer"
        : "zoom-out";
  };
  const onUp = (e: PointerEvent) => {
    drag.active = false;
    const start = tap;
    tap = null;
    if (!start || e.type !== "pointerup") return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    // dragging to look around or to select text is not a click
    if (moved < 6 && !window.getSelection()?.toString()) onPick(start.view);
  };
  const onClick = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const onKeyboard = (e: KeyboardEvent) => {
    const key = keys.find(k => k.code === e.code);
    if (key) press(key, e.type === "keydown");
  };
  const onBlur = () => keys.forEach(k => press(k, false));
  const onDouble = (e: MouseEvent) => {
    if (current === "lab" && !inside(e, screen) && !inside(e, pad))
      drag.yaw = drag.pitch = 0;
  };

  host.addEventListener("pointerdown", onDown);
  host.addEventListener("dblclick", onDouble);
  pad.addEventListener("click", onClick, true);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  window.addEventListener("keydown", onKeyboard);
  window.addEventListener("keyup", onKeyboard);
  window.addEventListener("blur", onBlur);

  /* ---- loop (paused while the desk is off screen) ---- */
  const clock = new THREE.Clock();
  let calm = pointer.clone();
  const goal = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 0 };
  const aimAt = () => {
    if (current === "desktop") {
      // room below for the switcher
      goal.target.set(0, SCREEN_Y - SH * 0.07, 0);
      goal.yaw = goal.pitch = 0;
      goal.dist = fit(SW / 0.92, SH / 0.76);
    } else if (current === "tablet") {
      goal.target.copy(padCentre);
      goal.yaw = TABLET_YAW;
      goal.pitch = TABLET_TILT;
      goal.dist = fit(tablet.size.width / 0.88, tablet.size.height / 0.76);
    } else {
      goal.target.set(LAB.x, LAB.y, 0);
      goal.yaw = drag.yaw + calm.x * 0.08;
      goal.pitch = 0.2 + drag.pitch + calm.y * 0.03;
      goal.dist = Math.max(LAB.minDist, fit(LAB.width, 0));
    }
  };
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const ease = still ? 1 : 1 - Math.exp(-dt * 4);
    // hold the view steady while the visitor is using a screen
    if (!overScreen && !still) calm = calm.lerp(pointer, ease);
    aimAt();
    view.target.lerp(goal.target, ease);
    view.yaw += (goal.yaw - view.yaw) * ease;
    view.pitch += (goal.pitch - view.pitch) * ease;
    view.dist += (goal.dist - view.dist) * ease;
    camera.position.set(
      view.target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist,
      view.target.y + Math.sin(view.pitch) * view.dist,
      view.target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist
    );
    camera.lookAt(view.target);
    scanner.update(dt);

    keys.forEach(k => {
      k.mesh.position.y +=
        ((k.down ? k.y - 0.09 : k.y) - k.mesh.position.y) * 0.5;
    });
    mouse.position.x = 4.7 + calm.x * 0.22;
    mouse.position.z = 2.5 + calm.y * 0.18;

    lens.render(dt);
    css.render(cssScene, camera);
  };
  frame(); // attaches the screens to the page straight away
  const visible = new IntersectionObserver(entries =>
    renderer.setAnimationLoop(
      entries[entries.length - 1].isIntersecting ? frame : null
    )
  );
  visible.observe(host);

  return {
    scan: scanner.load,
    setView: next => {
      current = next;
      host.dataset.view = next;
      if (next !== "lab") drag.yaw = drag.pitch = 0;
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      visible.disconnect();
      observer.disconnect();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("dblclick", onDouble);
      pad.removeEventListener("click", onClick, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKeyboard);
      window.removeEventListener("keyup", onKeyboard);
      window.removeEventListener("blur", onBlur);
      scene.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const materials = [o.material].flat() as THREE.MeshBasicMaterial[];
          materials.forEach(m => {
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      lens.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      css.domElement.remove();
    },
  };
};
