// A benchtop whole-slide scanner (original design). Slides leave the rack, ride
// the stage under the objective in a serpentine path, and the small display
// builds up the image tile by tile.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slideId, slideImage, slides } from "../../data/slides";

const COLS = 10;
const ROWS = 5;
const TIME = { load: 1.5, scan: 9, hold: 2.2, unload: 1.3 };

// stage geometry, in scanner coordinates
const OBJ_X = -0.9;
const OBJ_Z = 0.25;
const STAGE_Y = 0.98;
const RACKED = 0.78; // slide size in the rack; full size on the stage
const LIFT = 0.95; // pedestal, so the rack never hides the stage
const TISSUE = { w: 1.12, h: 0.58, offset: 0.24 };

type Phase = keyof typeof TIME;

export type Scanner = {
  group: THREE.Group;
  /** meshes that react to a click */
  targets: THREE.Object3D[];
  click: (target: THREE.Object3D) => void;
  load: (index: number) => void;
  update: (dt: number) => void;
};

const box = (w: number, h: number, d: number, r: number, mat: THREE.Material) =>
  new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);

const cylinder = (
  top: number,
  bottom: number,
  h: number,
  mat: THREE.Material
) => new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 40), mat);

const canvas2d = (w: number, h: number) => {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const ctx = el.getContext("2d") as CanvasRenderingContext2D;
  const texture = new THREE.CanvasTexture(el);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx, texture };
};

const flat = (w: number, h: number, map: THREE.Texture) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, toneMapped: false })
  );

const ease = (t: number) => t * t * (3 - 2 * t);

export const createScanner = (still: boolean): Scanner => {
  const group = new THREE.Group();

  const shell = new THREE.MeshStandardMaterial({
    color: 0xe9ebee,
    metalness: 0.15,
    roughness: 0.38,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    metalness: 0.5,
    roughness: 0.4,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0xb9c0c9,
    metalness: 0.9,
    roughness: 0.25,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb99a5b,
    metalness: 0.85,
    roughness: 0.3,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xdfeef2,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.55,
  });
  const lamp = new THREE.MeshBasicMaterial({
    color: 0xfff6df,
    toneMapped: false,
  });
  const led = new THREE.MeshBasicMaterial({
    color: 0x23c483,
    toneMapped: false,
  });

  const put = (
    mesh: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group
  ) => {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  /* ---- body ---- */
  const unit = new THREE.Group();
  unit.position.y = LIFT;
  group.add(unit);
  const body = new THREE.Group();
  group.add(body);
  put(box(4.7, 0.14, 3.5, 0.05, dark), 0, 0.07, -0.25, body);
  put(box(4.5, LIFT + 0.1, 3.3, 0.12, shell), 0, LIFT / 2 + 0.1, -0.25, body);
  body.add(unit);
  put(box(4.6, 0.55, 3.4, 0.2, shell), 0, 0.4, -0.25, unit);
  put(box(4.6, 3.5, 1.2, 0.3, shell), 0, 2.4, -1.35, unit);
  // dark scan chamber behind the stage
  put(box(2.3, 1.75, 0.06, 0.03, dark), OBJ_X, 1.55, -0.74, unit);
  put(box(1.9, 0.85, 2.0, 0.28, shell), OBJ_X, 2.55, -0.05, unit);
  // objective turret
  put(cylinder(0.4, 0.4, 0.16, steel), OBJ_X, 2.04, OBJ_Z, unit);
  put(cylinder(0.23, 0.2, 0.36, dark), OBJ_X, 1.8, OBJ_Z, unit);
  put(cylinder(0.205, 0.205, 0.07, brass), OBJ_X, 1.64, OBJ_Z, unit);
  put(cylinder(0.19, 0.09, 0.28, steel), OBJ_X, 1.45, OBJ_Z, unit);
  // condenser lamp below the stage
  put(cylinder(0.34, 0.4, 0.18, dark), OBJ_X, 0.75, OBJ_Z, unit);
  put(cylinder(0.2, 0.2, 0.02, lamp), OBJ_X, 0.85, OBJ_Z, unit);

  const status = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), led);
  put(status, 1.85, 0.7, 1.42);

  const plate = canvas2d(768, 96);
  plate.ctx.fillStyle = "#6b727c";
  plate.ctx.textAlign = "center";
  plate.ctx.font = "500 44px ui-sans-serif, system-ui, sans-serif";
  plate.ctx.fillText("Whole-Slide Imaging System", 384, 62);
  const nameplate = flat(1.6, 0.2, plate.texture);
  (nameplate.material as THREE.MeshBasicMaterial).transparent = true;
  put(nameplate, OBJ_X, 2.55, 0.958, unit);

  /* ---- moving stage: a frame around the aperture ---- */
  const stage = new THREE.Group();
  put(stage, OBJ_X, STAGE_Y - 0.08, OBJ_Z, unit);
  put(box(2.35, 0.08, 0.14, 0.03, dark), 0, 0, -0.43, stage);
  put(box(2.35, 0.08, 0.14, 0.03, dark), 0, 0, 0.43, stage);
  put(box(0.2, 0.08, 1.0, 0.03, dark), -1.08, 0, 0, stage);
  put(box(0.2, 0.08, 1.0, 0.03, dark), 1.08, 0, 0, stage);
  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(0.035, 0.34),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    })
  );
  beam.rotation.x = -Math.PI / 2;
  put(beam, OBJ_X, STAGE_Y + 0.045, OBJ_Z, unit);

  /* ---- display ---- */
  const screen = canvas2d(640, 520);
  put(box(2.18, 1.8, 0.08, 0.04, dark), 1.17, 3.0, -0.74, unit);
  put(flat(2.08, 1.69, screen.texture), 1.17, 3.0, -0.695, unit);

  /* ---- slides and rack ---- */
  const rack = new THREE.Group();
  put(rack, 0, 0, 2.75);
  put(box(3.6, 0.2, 0.8, 0.07, dark), 0, 0.1, 0, rack);
  put(box(3.5, 0.12, 0.1, 0.04, steel), 0, 0.26, 0.24, rack);

  const tilt = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-0.42, 0, 0)
  );
  const lying = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2)
  );
  const images: HTMLImageElement[] = [];
  const targets: THREE.Object3D[] = [body];

  const items = slides.map((slide, i) => {
    const item = new THREE.Group();
    item.scale.setScalar(RACKED);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.76, 0.035), glass);
    item.add(pane);

    const label = canvas2d(280, 225);
    const c = label.ctx;
    c.fillStyle = "#fbfbf8";
    c.fillRect(0, 0, 280, 225);
    c.fillStyle = "#17202c";
    c.textAlign = "left";
    c.font = "600 54px ui-sans-serif, system-ui, sans-serif";
    c.fillText(slide.label, 22, 72);
    c.font = "500 30px ui-monospace, monospace";
    c.fillText(slideId(i), 22, 122);
    // a decorative 2D code, deterministic per slide
    const cell = 6;
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 12; x++)
        if (
          x === 0 ||
          y === 11 ||
          ((x * 7 + y * 13 + i * 5) * (x + y + 3)) % 7 < 3
        )
          c.fillRect(22 + x * cell, 138 + y * cell, cell, cell);
    put(flat(0.56, 0.45, label.texture), 0, 0.62, 0.02, item);

    // the specimen: the micrograph turned to run along the glass
    const tissue = new THREE.Texture();
    tissue.colorSpace = THREE.SRGBColorSpace;
    tissue.anisotropy = 8;
    const specimen = flat(TISSUE.w, TISSUE.h * 0.9, tissue);
    specimen.rotation.z = -Math.PI / 2;
    specimen.visible = false;
    put(specimen, 0, -TISSUE.offset, 0.021, item);

    const image = new Image();
    image.onload = () => {
      tissue.image = image;
      tissue.needsUpdate = true;
      specimen.visible = true;
      drawn = -1;
    };
    image.src = slideImage(slide.file);
    images[i] = image;

    const home = new THREE.Vector3(-1.3 + i * 0.65, 0.78, 2.7);
    item.position.copy(home);
    item.quaternion.copy(tilt);
    group.add(item);
    targets.push(item);
    return { item, home };
  });

  /* ---- sequence ---- */
  let index = 0;
  let queued: number | null = null;
  let phase: Phase = still ? "hold" : "load";
  let t = 0;
  let drawn = -1;
  let clock = 0;

  const draw = (tiles: number) => {
    const c = screen.ctx;
    const slide = slides[index];
    c.fillStyle = "#0f141b";
    c.fillRect(0, 0, 640, 520);
    c.textAlign = "left";
    c.fillStyle = "#ffffff";
    c.font = "600 34px ui-sans-serif, system-ui, sans-serif";
    c.fillText(slideId(index), 20, 44);
    c.fillStyle = "#9aa8ba";
    c.font = "500 26px ui-sans-serif, system-ui, sans-serif";
    c.fillText(`${slide.stain} · ${slide.type}`, 20, 80);

    const x = 20;
    const y = 98;
    const w = 600;
    const h = 360;
    c.fillStyle = "#1b232e";
    c.fillRect(x, y, w, h);
    const image = images[index];
    const tw = w / COLS;
    const th = h / ROWS;
    for (let n = 0; n < tiles; n++) {
      const row = Math.floor(n / COLS);
      const col = row % 2 ? COLS - 1 - (n % COLS) : n % COLS;
      if (image.complete && image.naturalWidth) {
        const sw = image.naturalWidth / COLS;
        const sh = image.naturalHeight / ROWS;
        c.drawImage(
          image,
          col * sw,
          row * sh,
          sw,
          sh,
          x + col * tw,
          y + row * th,
          tw + 0.5,
          th + 0.5
        );
      }
      if (n === tiles - 1 && tiles < COLS * ROWS) {
        c.strokeStyle = "#23c483";
        c.lineWidth = 4;
        c.strokeRect(x + col * tw, y + row * th, tw, th);
      }
    }

    const done = tiles / (COLS * ROWS);
    c.fillStyle = "#26313f";
    c.fillRect(20, 478, 360, 10);
    c.fillStyle = "#23c483";
    c.fillRect(20, 478, 360 * done, 10);
    c.fillStyle = "#c9d4e2";
    c.font = "500 24px ui-sans-serif, system-ui, sans-serif";
    c.textAlign = "right";
    const state =
      done === 1
        ? "Complete"
        : done
        ? `Scanning ${Math.round(done * 100)}%`
        : "Loading";
    c.fillText(state, 620, 492);
    screen.texture.needsUpdate = true;
  };

  const pose = () => {
    const progress =
      phase === "scan" ? t / TIME.scan : phase === "load" ? 0 : 1;
    // serpentine position of the objective over the specimen (0..1)
    const r = Math.min(progress * ROWS, ROWS - 1e-6);
    const row = Math.floor(r);
    const u = row % 2 ? 1 - (r - row) : r - row;
    const v = (row + 0.5) / ROWS;
    const rest =
      phase === "unload" ? 1 - ease(Math.min(1, (t / TIME.unload) * 3)) : 1;
    const sx =
      OBJ_X +
      (-TISSUE.offset + (0.5 - u) * TISSUE.w) *
        (phase === "load" ? ease(t / TIME.load) : rest);
    const sz =
      OBJ_Z +
      (0.5 - v) * TISSUE.h * (phase === "load" ? ease(t / TIME.load) : rest);
    stage.position.x = sx;
    stage.position.z = sz;

    items.forEach(({ item, home }, i) => {
      let k = 0; // 0 in the rack, 1 on the stage
      if (i === index)
        k =
          phase === "load"
            ? ease(t / TIME.load)
            : phase === "unload"
            ? 1 - ease(t / TIME.unload)
            : 1;
      item.position.set(
        THREE.MathUtils.lerp(home.x, sx, k),
        THREE.MathUtils.lerp(home.y, STAGE_Y + LIFT, k) +
          Math.sin(k * Math.PI) * 0.9,
        THREE.MathUtils.lerp(home.z, sz, k)
      );
      item.quaternion.slerpQuaternions(tilt, lying, k);
      item.scale.setScalar(THREE.MathUtils.lerp(RACKED, 1, k));
    });

    beam.visible = phase === "scan";
    const tiles = Math.ceil(progress * COLS * ROWS);
    if (tiles !== drawn) draw((drawn = tiles));
  };

  const load = (next: number) => {
    if (next < 0 || next >= slides.length) return;
    if (still) {
      index = next;
      drawn = -1;
      pose();
      return;
    }
    if (next === index && phase !== "unload") return;
    queued = next;
    if (phase === "load") {
      // turn straight back from wherever the slide has got to
      t = TIME.unload * (1 - t / TIME.load);
      phase = "unload";
    } else if (phase !== "unload") {
      phase = "unload";
      t = 0;
    }
  };

  const update = (dt: number) => {
    clock += dt;
    led.color.set(
      phase === "scan" && Math.sin(clock * 9) < 0 ? 0x0e4f36 : 0x23c483
    );
    if (!still) {
      t += dt;
      if (t >= TIME[phase]) {
        t = 0;
        if (phase === "unload") {
          index = queued ?? (index + 1) % slides.length;
          queued = null;
          drawn = -1;
        }
        phase =
          phase === "load"
            ? "scan"
            : phase === "scan"
            ? "hold"
            : phase === "hold"
            ? "unload"
            : "load";
      }
    }
    pose();
  };

  pose();

  return {
    group,
    targets,
    load,
    update,
    click: target => {
      const i = items.findIndex(x => x.item === target);
      load(i >= 0 ? i : (index + 1) % slides.length);
    },
  };
};
