// The room around the desk: a lab bench against a wall, a window with blinds,
// a shelf of reagent bottles, a pinboard and a few personal things. All
// original, built from primitives and canvas textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slideImage, slides } from "../../data/slides";

export const WALL_Z = -4.6;
export const BENCH_FRONT = 4.7;

const box = (w: number, h: number, d: number, r: number, mat: THREE.Material) =>
  new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);

const cylinder = (
  top: number,
  bottom: number,
  h: number,
  mat: THREE.Material,
  segments = 32
) => new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, segments), mat);

const canvasTexture = (
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void
) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, c };
};

const std = (color: number, roughness = 0.6, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** a fixed pseudo-random sequence, so the room looks the same every visit */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export const createLab = () => {
  const group = new THREE.Group();
  const put = <T extends THREE.Object3D>(
    o: T,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group
  ) => {
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  // an oak worktop, its grain drawn once
  const grain = canvasTexture(1024, 256, c => {
    const rand = seeded(11);
    c.fillStyle = "#c9a27a";
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 140; i++) {
      const y = rand() * 256;
      c.strokeStyle = `rgba(${rand() > 0.5 ? "120,80,45" : "235,205,165"},${
        0.08 + rand() * 0.14
      })`;
      c.lineWidth = 0.6 + rand() * 2.2;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64)
        c.lineTo(x, y + Math.sin(x / 140 + i) * 3 + (rand() - 0.5) * 2);
      c.stroke();
    }
  }).texture;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(4, 1);
  const benchTop = new THREE.MeshStandardMaterial({
    map: grain,
    roughness: 0.55,
  });
  const cabinet = std(0x9fb0ac, 0.75);
  const wall = std(0xe6e1d7, 0.95);
  const white = std(0xf6f5f1, 0.45);
  const alu = std(0xc4c9cf, 0.3, 0.85);
  const dark = std(0x2a2e35, 0.5, 0.3);

  /* ---- bench and cabinets ---- */
  const depth = BENCH_FRONT - WALL_Z;
  put(
    box(60, 0.42, depth, 0.06, benchTop),
    0,
    -0.21,
    (BENCH_FRONT + WALL_Z) / 2
  );
  put(box(60, 0.4, 0.1, 0.03, benchTop), 0, 0.2, WALL_Z + 0.05);
  const cabinets = new THREE.Group();
  put(cabinets, 0, 0, BENCH_FRONT - 0.35);
  put(
    new THREE.Mesh(new THREE.BoxGeometry(60, 9, 0.2), cabinet),
    0,
    -5,
    0,
    cabinets
  );
  for (let x = -27; x <= 27; x += 4.5) {
    put(
      new THREE.Mesh(new THREE.BoxGeometry(0.04, 8.6, 0.04), dark),
      x,
      -5,
      0.11,
      cabinets
    );
    put(box(1.2, 0.1, 0.12, 0.04, alu), x - 0.9, -1.1, 0.16, cabinets);
  }

  /* ---- wall, with a service rail along the bench ---- */
  put(new THREE.Mesh(new THREE.PlaneGeometry(90, 50), wall), 0, 20, WALL_Z);
  put(box(60, 0.3, 0.14, 0.05, alu), 0, 1.45, WALL_Z + 0.07);
  for (const x of [-15, -3.2, 4.4, 13, 21]) {
    const outlet = put(
      box(0.62, 0.62, 0.08, 0.06, white),
      x,
      1.45,
      WALL_Z + 0.16
    );
    for (const dx of [-0.13, 0.13])
      put(
        new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.02), dark),
        dx,
        0,
        0.045,
        outlet
      );
  }

  /* ---- window: the sea and hills, a nod to Clear Water Bay ---- */
  const WX = -11.2;
  const WY = 7.4;
  const WW = 6.4;
  const WH = 7;
  const view = canvasTexture(512, 560, c => {
    const sky = c.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, "#a9cbe6");
    sky.addColorStop(1, "#e9f1f4");
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 560);
    c.fillStyle = "rgba(255,255,255,0.65)";
    for (const [x, y, r] of [
      [120, 120, 60],
      [190, 105, 48],
      [380, 190, 54],
      [430, 175, 38],
    ]) {
      c.beginPath();
      c.ellipse(x, y, r * 1.6, r * 0.45, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#b5c6cf";
    c.beginPath();
    c.moveTo(0, 360);
    c.bezierCurveTo(90, 300, 160, 330, 240, 345);
    c.bezierCurveTo(330, 290, 430, 300, 512, 330);
    c.lineTo(512, 380);
    c.lineTo(0, 380);
    c.fill();
    const sea = c.createLinearGradient(0, 375, 0, 560);
    sea.addColorStop(0, "#8fb3c8");
    sea.addColorStop(1, "#6f98b2");
    c.fillStyle = sea;
    c.fillRect(0, 375, 512, 185);
    c.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 26; i++)
      c.fillRect((i * 97) % 512, 392 + ((i * 53) % 160), 26 + (i % 4) * 9, 2);
  }).texture;
  put(
    new THREE.Mesh(
      new THREE.PlaneGeometry(WW, WH),
      new THREE.MeshBasicMaterial({ map: view, toneMapped: false })
    ),
    WX,
    WY,
    WALL_Z + 0.01
  );
  const frame = (w: number, h: number, x: number, y: number) =>
    put(box(w, h, 0.32, 0.04, white), WX + x, WY + y, WALL_Z + 0.16);
  frame(WW + 0.5, 0.26, 0, WH / 2 + 0.12);
  frame(WW + 0.5, 0.26, 0, -WH / 2 - 0.12);
  frame(0.26, WH, -WW / 2 - 0.12, 0);
  frame(0.26, WH, WW / 2 + 0.12, 0);
  frame(0.14, WH, 0, 0);
  put(
    box(WW + 1.1, 0.14, 0.7, 0.05, white),
    WX,
    WY - WH / 2 - 0.3,
    WALL_Z + 0.35
  );
  // roller blind, a third of the way down
  const blind = 2.4;
  put(
    box(WW + 0.3, 0.28, 0.36, 0.1, white),
    WX,
    WY + WH / 2 - 0.05,
    WALL_Z + 0.4
  );
  put(
    new THREE.Mesh(
      new THREE.BoxGeometry(WW, blind, 0.02),
      new THREE.MeshStandardMaterial({
        color: 0xf3efe6,
        roughness: 1,
        transparent: true,
        opacity: 0.93,
      })
    ),
    WX,
    WY + WH / 2 - blind / 2 - 0.15,
    WALL_Z + 0.38
  );
  put(
    box(WW - 0.2, 0.1, 0.1, 0.04, alu),
    WX,
    WY + WH / 2 - blind - 0.15,
    WALL_Z + 0.39
  );

  /* ---- shelf with bottles, slide boxes and binders ---- */
  const SY = 9.4;
  put(box(10.4, 0.16, 1.25, 0.04, white), 8.4, SY, WALL_Z + 0.63);
  for (const x of [4.6, 12.2])
    put(box(0.14, 0.8, 1.0, 0.03, alu), x, SY - 0.45, WALL_Z + 0.5);
  const amber = new THREE.MeshStandardMaterial({
    color: 0x7a3f0c,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  const clear = new THREE.MeshStandardMaterial({
    color: 0xe8f1f3,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.4,
  });
  const paper = std(0xfbfaf6, 0.8);
  const bottle = (
    x: number,
    r: number,
    h: number,
    glass: THREE.Material,
    cap: number,
    liquid?: number
  ) => {
    const b = new THREE.Group();
    put(b, x, SY + 0.08, WALL_Z + 0.6);
    put(cylinder(r, r, h, glass), 0, h / 2, 0, b);
    put(cylinder(r * 0.45, r, r * 0.6, glass), 0, h + r * 0.3, 0, b);
    put(
      cylinder(r * 0.5, r * 0.5, r * 0.7, std(cap, 0.45)),
      0,
      h + r * 0.85,
      0,
      b
    );
    if (liquid !== undefined)
      put(
        cylinder(r * 0.92, r * 0.92, h * 0.62, std(liquid, 0.3)),
        0,
        h * 0.31 + 0.01,
        0,
        b
      );
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(
        r + 0.01,
        r + 0.01,
        h * 0.42,
        24,
        1,
        true,
        -0.9,
        1.8
      ),
      paper
    );
    put(label, 0, h * 0.48, 0, b);
  };
  bottle(5.3, 0.3, 1.0, amber, 0x1d1f22);
  bottle(6.05, 0.3, 1.0, amber, 0x1d1f22);
  bottle(6.8, 0.24, 0.8, amber, 0xc23b3b);
  bottle(7.8, 0.38, 1.25, clear, 0x2f6fd6, 0xe59ab0);
  bottle(8.75, 0.38, 1.25, clear, 0x2f6fd6, 0xf0c3a0);
  const slideBox = put(
    box(1.3, 0.42, 0.95, 0.05, std(0x3b5da8, 0.5)),
    10.0,
    SY + 0.29,
    WALL_Z + 0.62
  );
  slideBox.rotation.y = 0.12;
  put(
    box(1.2, 0.36, 0.9, 0.05, std(0xe7e1d3, 0.7)),
    10.05,
    SY + 0.68,
    WALL_Z + 0.62
  ).rotation.y = -0.05;
  [0x3d4a5c, 0xc4604f, 0xe0b04e, 0x5b8a74, 0x3d4a5c].forEach((color, i) => {
    const binder = put(
      box(0.3, 1.55, 1.0, 0.04, std(color, 0.75)),
      11.15 + i * 0.33,
      SY + 0.86,
      WALL_Z + 0.62
    );
    if (i === 4) {
      binder.rotation.z = -0.22;
      binder.position.x += 0.14;
      binder.position.y -= 0.04;
    }
  });

  /* ---- pinboard: printed figures, notes and a calendar page ---- */
  const BW = 6.2;
  const BH = 3.3;
  const pin = canvasTexture(1024, 544, () => undefined);
  const drawBoard = (images: HTMLImageElement[]) => {
    const c = pin.c;
    const rand = seeded(7);
    c.fillStyle = "#c79d6c";
    c.fillRect(0, 0, 1024, 544);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle =
        rand() > 0.5 ? "rgba(90,55,20,0.18)" : "rgba(255,235,200,0.16)";
      c.fillRect(rand() * 1024, rand() * 544, 2 + rand() * 3, 2 + rand() * 3);
    }
    const sheet = (
      x: number,
      y: number,
      w: number,
      h: number,
      angle: number,
      color: string,
      fill: (c: CanvasRenderingContext2D) => void,
      pinColor = "#d24b4b"
    ) => {
      c.save();
      c.translate(x + w / 2, y + h / 2);
      c.rotate(angle);
      c.shadowColor = "rgba(40,20,0,0.35)";
      c.shadowBlur = 10;
      c.shadowOffsetY = 4;
      c.fillStyle = color;
      c.fillRect(-w / 2, -h / 2, w, h);
      c.shadowColor = "transparent";
      c.translate(-w / 2, -h / 2);
      fill(c);
      c.fillStyle = pinColor;
      c.beginPath();
      c.arc(w / 2, 14, 9, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    const lines = (
      cx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      n: number
    ) => {
      cx.fillStyle = "#b9bcc4";
      for (let i = 0; i < n; i++)
        cx.fillRect(x, y + i * 16, w * (i % 3 === 2 ? 0.6 : 1), 6);
    };
    // a printed figure: a grid of micrograph tiles with a title
    sheet(40, 40, 330, 440, -0.03, "#fdfdfb", cx => {
      cx.fillStyle = "#30343c";
      cx.fillRect(24, 34, 200, 12);
      images
        .slice(0, 4)
        .forEach((img, i) =>
          cx.drawImage(
            img,
            24 + (i % 2) * 144,
            64 + Math.floor(i / 2) * 110,
            136,
            100
          )
        );
      lines(cx, 24, 296, 282, 7);
    });
    // a plot
    sheet(
      420,
      70,
      300,
      230,
      0.04,
      "#fdfdfb",
      cx => {
        cx.strokeStyle = "#3b3f48";
        cx.lineWidth = 3;
        cx.beginPath();
        cx.moveTo(30, 40);
        cx.lineTo(30, 200);
        cx.lineTo(280, 200);
        cx.stroke();
        const curve = (color: string, k: number) => {
          cx.strokeStyle = color;
          cx.lineWidth = 5;
          cx.beginPath();
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            const y = 195 - 140 * (1 - Math.exp(-t * k));
            i ? cx.lineTo(34 + t * 240, y) : cx.moveTo(34 + t * 240, y);
          }
          cx.stroke();
        };
        curve("#4a3aa0", 4.5);
        curve("#d4467c", 2.6);
        curve("#9aa1ad", 1.4);
      },
      "#3b6fd6"
    );
    // sticky notes
    sheet(
      430,
      340,
      150,
      150,
      -0.07,
      "#ffe27a",
      cx => lines(cx, 18, 44, 114, 5),
      "#2f8f5b"
    );
    sheet(
      610,
      330,
      150,
      150,
      0.05,
      "#ffb3c7",
      cx => lines(cx, 18, 44, 114, 4),
      "#3b6fd6"
    );
    // a calendar page with a deadline circled
    sheet(
      790,
      40,
      200,
      250,
      0.02,
      "#fdfdfb",
      cx => {
        cx.fillStyle = "#d4467c";
        cx.fillRect(0, 0, 200, 50);
        cx.fillStyle = "#c9ccd3";
        for (let r = 0; r < 5; r++)
          for (let k = 0; k < 7; k++)
            cx.fillRect(14 + k * 25, 70 + r * 34, 16, 14);
        cx.strokeStyle = "#d4467c";
        cx.lineWidth = 4;
        cx.beginPath();
        cx.arc(14 + 4 * 25 + 8, 70 + 3 * 34 + 7, 17, 0, Math.PI * 2);
        cx.stroke();
      },
      "#2f8f5b"
    );
    // a photo of a slide
    sheet(
      800,
      330,
      190,
      160,
      -0.05,
      "#fdfdfb",
      cx => {
        if (images[4]) cx.drawImage(images[4], 12, 12, 166, 118);
      },
      "#e0b04e"
    );
    pin.texture.needsUpdate = true;
  };
  const loaded: HTMLImageElement[] = [];
  let pending = slides.length;
  slides.forEach((s, i) => {
    const img = new Image();
    img.onload = img.onerror = () => {
      if (img.naturalWidth) loaded[i] = img;
      if (--pending === 0) drawBoard(loaded.filter(Boolean));
    };
    img.src = slideImage(s.file);
  });
  drawBoard([]);
  const board = new THREE.Group();
  put(board, 8.9, 6.95, WALL_Z + 0.08);
  put(box(BW + 0.24, BH + 0.24, 0.14, 0.05, alu), 0, 0, 0, board);
  put(
    new THREE.Mesh(
      new THREE.PlaneGeometry(BW, BH),
      new THREE.MeshStandardMaterial({ map: pin.texture, roughness: 0.9 })
    ),
    0,
    0,
    0.075,
    board
  );

  /* ---- snake plant under the window ---- */
  const plant = new THREE.Group();
  put(plant, -13.1, 0, -2.9);
  put(cylinder(0.78, 0.6, 1.5, std(0xf1ede6, 0.35), 40), 0, 0.75, 0, plant);
  put(cylinder(0.72, 0.72, 0.05, std(0x3a2a1e, 1)), 0, 1.42, 0, plant);
  const leafA = std(0x2e5b3b, 0.55);
  const leafB = std(0x46804f, 0.55);
  const rand = seeded(3);
  for (let i = 0; i < 11; i++) {
    const h = 2.2 + rand() * 2.2;
    const leaf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.2, h, 6, 1),
      i % 3 ? leafA : leafB
    );
    leaf.scale.z = 0.35;
    const a = (i / 11) * Math.PI * 2 + rand();
    const r = 0.15 + rand() * 0.35;
    leaf.position.set(Math.cos(a) * r, 1.4 + h / 2, Math.sin(a) * r);
    leaf.rotation.set(
      Math.sin(a) * 0.22,
      rand() * Math.PI,
      -Math.cos(a) * 0.22
    );
    plant.add(leaf);
  }

  /* ---- a notebook and pen by the tablet, a mug by the keyboard ---- */
  const notebook = put(
    box(2.0, 0.12, 2.7, 0.04, std(0x283a59, 0.7)),
    -12.3,
    0.06,
    2.6
  );
  notebook.rotation.y = 0.32;
  put(box(1.9, 0.08, 2.6, 0.02, paper), 0.04, -0.03, 0, notebook);
  const pen = put(cylinder(0.05, 0.05, 2.0, dark, 12), 0.6, 0.1, 0, notebook);
  pen.rotation.x = Math.PI / 2;
  pen.rotation.z = 0.15;

  const mug = new THREE.Group();
  put(mug, -6.05, 0, 3.35);
  put(cylinder(0.44, 0.42, 1.0, std(0xf5f2ec, 0.3)), 0, 0.5, 0, mug);
  put(cylinder(0.39, 0.39, 0.02, std(0x3b2618, 0.3)), 0, 0.93, 0, mug);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.065, 12, 24, Math.PI),
    std(0xf5f2ec, 0.3)
  );
  handle.rotation.z = -Math.PI / 2;
  put(handle, 0.44, 0.5, 0, mug);
  mug.rotation.y = -0.6;
  // a band of the house colours around the mug
  put(cylinder(0.445, 0.44, 0.16, std(0x4a3aa0, 0.4)), 0, 0.62, 0, mug);

  group.traverse(o => {
    if (
      o instanceof THREE.Mesh &&
      !(o.material instanceof THREE.MeshBasicMaterial)
    ) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group };
};
