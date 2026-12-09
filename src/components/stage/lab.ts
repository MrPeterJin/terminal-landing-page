// The room around the desk: a lab bench against a wall, a window with blinds,
// a shelf of reagent bottles, a pinboard and a few personal things. All
// original, built from primitives and canvas textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slideImage, slides } from "../../data/slides";
import { projects } from "../../data/profile";

export const WALL_Z = -4.6;
export const BENCH_FRONT = 4.7;
/** Port Shelter from the campus: "HKUST Ocean view" by fading, CC BY-SA 3.0,
 * via Wikimedia Commons; cropped, with the sky extended upward. */
export const VIEW_IMAGE = "/hkust-view.jpg";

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
      new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 8.6, 0.03),
        std(0x8b9a96, 0.8)
      ),
      x,
      -5,
      0.11,
      cabinets
    );
    put(box(1.2, 0.1, 0.12, 0.04, alu), x - 0.9, -1.1, 0.16, cabinets);
  }

  /* ---- wall, with a window opening and a service rail along the bench ---- */
  const WX = -10.6; // window centre and size
  const WY = 5.95;
  const WW = 8.8;
  const WH = 5.2;
  const REVEAL = 0.7; // depth of the window recess
  const plaster = canvasTexture(256, 256, c => {
    const rand = seeded(5);
    c.fillStyle = "#e9e4da";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle =
        rand() > 0.5 ? "rgba(120,105,85,0.05)" : "rgba(255,255,255,0.07)";
      c.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2, 1 + rand() * 2);
    }
  }).texture;
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  plaster.repeat.set(1 / 4, 1 / 4); // shape UVs are in world units
  const wall = new THREE.MeshStandardMaterial({
    map: plaster,
    roughness: 0.95,
  });
  const outline = new THREE.Shape()
    .moveTo(-45, -1)
    .lineTo(45, -1)
    .lineTo(45, 40)
    .lineTo(-45, 40)
    .closePath();
  outline.holes.push(
    new THREE.Path()
      .moveTo(WX - WW / 2, WY - WH / 2)
      .lineTo(WX - WW / 2, WY + WH / 2)
      .lineTo(WX + WW / 2, WY + WH / 2)
      .lineTo(WX + WW / 2, WY - WH / 2)
      .closePath()
  );
  const wallMesh = put(
    new THREE.Mesh(new THREE.ShapeGeometry(outline), wall),
    0,
    0,
    WALL_Z
  );
  wallMesh.receiveShadow = true;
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

  /* ---- the window: Port Shelter from the HKUST campus ---- */
  // The photo hangs a little behind the wall, so it shifts as the camera
  // moves. It is sized so that every view the drag allows (yaw within ±0.7,
  // looking down at most ~0.63 rad) still sees photo through the opening:
  // 125 px of the 3630 × 1108 image per world unit, horizon at y = 5.4.
  const VIEW_DEPTH = 1.5;
  const VIEW_W = 3630 / 125;
  const VIEW_H = 1108 / 125;
  const VIEW_TOP = 5.4 + 717 / 125; // the horizon is 717 px from the top
  const photo = new THREE.TextureLoader().load(VIEW_IMAGE);
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = 8;
  put(
    new THREE.Mesh(
      new THREE.PlaneGeometry(VIEW_W, VIEW_H),
      new THREE.MeshBasicMaterial({
        map: photo,
        color: 0xf4f6f8,
        toneMapped: false,
      })
    ),
    // the bay (1600 px from the left) faces the middle of the window
    WX + 0.6 - 1600 / 125 + VIEW_W / 2,
    VIEW_TOP - VIEW_H / 2,
    WALL_Z - VIEW_DEPTH
  );
  // and if anything is ever seen past the photo, it is sky
  put(
    new THREE.Mesh(
      new THREE.PlaneGeometry(80, 40),
      new THREE.MeshBasicMaterial({ color: 0xa9c7e4, toneMapped: false })
    ),
    WX,
    WY,
    WALL_Z - VIEW_DEPTH - 2
  );
  const reveal = (w: number, h: number, x: number, y: number) =>
    put(
      new THREE.Mesh(new THREE.BoxGeometry(w, h, REVEAL), white),
      WX + x,
      WY + y,
      WALL_Z - REVEAL / 2
    );
  reveal(WW + 0.2, 0.1, 0, WH / 2 + 0.05);
  reveal(WW + 0.2, 0.1, 0, -WH / 2 - 0.05);
  reveal(0.1, WH, -WW / 2 - 0.05, 0);
  reveal(0.1, WH, WW / 2 + 0.05, 0);
  // slim graphite frame, three panes
  const frameMat = std(0x3b4048, 0.4, 0.6);
  const FZ = WALL_Z - REVEAL + 0.12;
  const bar = (w: number, h: number, x: number, y: number) =>
    put(box(w, h, 0.12, 0.02, frameMat), WX + x, WY + y, FZ);
  bar(WW, 0.14, 0, WH / 2 - 0.07);
  bar(WW, 0.14, 0, -WH / 2 + 0.07);
  bar(0.14, WH, -WW / 2 + 0.07, 0);
  bar(0.14, WH, WW / 2 - 0.07, 0);
  bar(0.09, WH, -WW / 6, 0);
  bar(0.09, WH, WW / 6, 0);
  put(
    new THREE.Mesh(
      new THREE.PlaneGeometry(WW, WH),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.07,
        envMapIntensity: 1.6,
      })
    ),
    WX,
    WY,
    FZ - 0.02
  );
  // a deep sill
  put(
    box(WW + 0.9, 0.14, 0.75, 0.04, white),
    WX,
    WY - WH / 2 - 0.07,
    WALL_Z + 0.2
  );

  /* ---- oak shelf: stain bottles, slide boxes and books ---- */
  const SY = 9.0;
  const SZ = WALL_Z + 0.62;
  const shelfGrain = grain.clone();
  shelfGrain.repeat.set(1, 0.3);
  shelfGrain.needsUpdate = true;
  put(
    box(
      9.6,
      0.2,
      1.3,
      0.03,
      new THREE.MeshStandardMaterial({ map: shelfGrain, roughness: 0.55 })
    ),
    8.7,
    SY,
    SZ
  );
  for (const x of [4.8, 12.6]) {
    put(box(0.1, 0.9, 0.08, 0.02, dark), x, SY - 0.55, WALL_Z + 0.06);
    put(box(0.1, 0.08, 1.0, 0.02, dark), x, SY - 0.14, WALL_Z + 0.5);
  }
  const TOP = SY + 0.1;

  const amber = new THREE.MeshPhysicalMaterial({
    color: 0x6b3208,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const clear = new THREE.MeshPhysicalMaterial({
    color: 0xeef5f7,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  /** round-shouldered lab bottle, turned on a lathe */
  const lathe = (r: number, h: number, neck: number) =>
    new THREE.LatheGeometry(
      [
        [0, 0],
        [r * 0.94, 0],
        [r, r * 0.08],
        [r, h * 0.7],
        [r * 0.93, h * 0.8],
        [r * 0.66, h * 0.88],
        [neck * 1.08, h * 0.93],
        [neck, h * 0.95],
        [neck, h],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      40
    );
  const label = (name: string, note: string, stripe: string) =>
    canvasTexture(384, 256, c => {
      c.fillStyle = "#fbfaf6";
      c.fillRect(0, 0, 384, 256);
      c.fillStyle = stripe;
      c.fillRect(0, 0, 384, 46);
      c.fillStyle = "#1d2027";
      c.textAlign = "center";
      c.font = "700 50px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.fillText(name, 192, 120, 360);
      c.fillStyle = "#5b606b";
      c.font = "500 32px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.fillText(note, 192, 172, 360);
      c.fillRect(48, 206, 288, 4);
    }).texture;
  const bottle = (
    x: number,
    r: number,
    h: number,
    glass: THREE.Material,
    cap: number,
    text: [string, string, string],
    liquid?: number
  ) => {
    const b = new THREE.Group();
    put(b, x, TOP, SZ - 0.05);
    const neck = r * 0.42;
    const body = put(new THREE.Mesh(lathe(r, h, neck), glass), 0, 0, 0, b);
    body.renderOrder = 2;
    put(
      cylinder(neck * 1.25, neck * 1.25, h * 0.16, std(cap, 0.45)),
      0,
      h + h * 0.07,
      0,
      b
    );
    if (liquid !== undefined)
      put(
        new THREE.Mesh(lathe(r * 0.93, h * 0.6, r * 0.93), std(liquid, 0.25)),
        0,
        0.02,
        0,
        b
      );
    const tag = new THREE.Mesh(
      new THREE.CylinderGeometry(
        r + 0.008,
        r + 0.008,
        h * 0.4,
        32,
        1,
        true,
        -1,
        2
      ),
      new THREE.MeshStandardMaterial({ map: label(...text), roughness: 0.8 })
    );
    put(tag, 0, h * 0.4, 0, b);
    b.rotation.y = x * 0.37; // not all squared up
    b.rotation.y = (b.rotation.y % 0.5) - 0.25;
  };
  bottle(5.4, 0.36, 1.35, amber, 0x1d1f22, [
    "Haematoxylin",
    "Mayer's · 1 L",
    "#5a3d9a",
  ]);
  bottle(6.3, 0.32, 1.2, amber, 0x1d1f22, ["Eosin Y", "1% aqueous", "#d4467c"]);
  bottle(7.15, 0.2, 0.8, amber, 0xb8322f, ["Xylene", "500 mL", "#e0902e"]);
  bottle(
    8.0,
    0.36,
    1.3,
    clear,
    0x2d6fd8,
    ["PBS 1×", "pH 7.4", "#2d6fd8"],
    0xdde9ef
  );
  bottle(
    8.9,
    0.32,
    1.15,
    clear,
    0x2d6fd8,
    ["Ethanol", "95%", "#3d8a5b"],
    0xe9f0f2
  );

  // slide storage boxes, stacked
  put(
    box(1.25, 0.36, 0.95, 0.03, std(0x2f4f8f, 0.55)),
    10.0,
    TOP + 0.18,
    SZ - 0.05
  ).rotation.y = 0.1;
  put(
    box(1.2, 0.34, 0.9, 0.03, std(0xe9e3d6, 0.7)),
    10.02,
    TOP + 0.53,
    SZ - 0.05
  ).rotation.y = -0.06;

  // books: spines with titles, cream page edges on top
  const pages = std(0xf1ead8, 0.9);
  const paper = std(0xfbfaf6, 0.8);
  const books: [string, number, number, number][] = [
    ["Histopathology", 0x7a2e3b, 1.75, 0.34],
    ["Cytology", 0x22384f, 1.55, 0.28],
    ["Deep Learning", 0x1f2a2e, 1.85, 0.38],
    ["Pattern Recognition", 0xd8cbb0, 1.7, 0.32],
    ["Medical Imaging", 0x3d5f4c, 1.6, 0.3],
  ];
  let bx = 10.85;
  books.forEach(([title, color, h, t], i) => {
    const light = (color & 0xff) + ((color >> 8) & 0xff) > 300;
    const spine = canvasTexture(96, 512, c => {
      c.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
      c.fillRect(0, 0, 96, 512);
      c.fillStyle = light ? "#2b2519" : "#e2c98f";
      c.fillRect(0, 34, 96, 6);
      c.fillRect(0, 472, 96, 6);
      c.save();
      // centred on the spine: the middle of the text, not its baseline
      c.translate(48, 256);
      c.rotate(Math.PI / 2);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "600 38px -apple-system, 'Helvetica Neue', Arial, sans-serif";
      c.fillText(title, 0, 0, 400);
      c.restore();
    }).texture;
    const cover = std(color, 0.7);
    const book = new THREE.Mesh(new THREE.BoxGeometry(t, h, 1.0), [
      cover,
      cover,
      pages,
      pages,
      new THREE.MeshStandardMaterial({ map: spine, roughness: 0.7 }),
      cover,
    ]);
    const lean = i === books.length - 1;
    book.position.set(
      bx + t / 2 + (lean ? 0.38 : 0),
      TOP + h / 2 - (lean ? 0.06 : 0),
      SZ - 0.05
    );
    if (lean) book.rotation.z = -0.26;
    group.add(book);
    bx += t + 0.02;
  });

  /* ---- pinboard: first pages of my papers, notes and a calendar ---- */
  const BW = 7.0;
  const BH = 3.5;
  const CW = 2048;
  const CH = 1024;
  const pinned = projects.filter(p => p.kind === "Research").slice(0, 5);
  const pin = canvasTexture(CW, CH, () => undefined);
  const SANS = "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";
  /** fills text across lines; returns the y below it */
  const wrap = (
    cx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    width: number,
    lineHeight: number,
    max: number
  ) => {
    const words = text.split(" ");
    let line = "";
    let n = 0;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (cx.measureText(next).width > width && line) {
        cx.fillText(n === max - 1 ? `${line}…` : line, x, y);
        y += lineHeight;
        if (++n === max) return y;
        line = word;
      } else line = next;
    }
    if (line) cx.fillText(line, x, y);
    return y + lineHeight;
  };
  const drawBoard = (images: HTMLImageElement[]) => {
    const c = pin.c;
    const rand = seeded(7);
    c.fillStyle = "#c79d6c";
    c.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 30000; i++) {
      c.fillStyle =
        rand() > 0.5 ? "rgba(90,55,20,0.16)" : "rgba(255,235,200,0.14)";
      c.fillRect(rand() * CW, rand() * CH, 2 + rand() * 5, 2 + rand() * 5);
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
      c.shadowBlur = 18;
      c.shadowOffsetY = 7;
      c.fillStyle = color;
      c.fillRect(-w / 2, -h / 2, w, h);
      c.shadowColor = "transparent";
      c.translate(-w / 2, -h / 2);
      fill(c);
      c.fillStyle = pinColor;
      c.beginPath();
      c.arc(w / 2, 24, 15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.55)";
      c.beginPath();
      c.arc(w / 2 - 5, 19, 5, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    const lines = (
      cx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      n: number,
      gap = 22
    ) => {
      cx.fillStyle = "#c3c6cd";
      for (let i = 0; i < n; i++)
        cx.fillRect(x, y + i * gap, w * (i % 4 === 3 ? 0.55 : 1), 8);
    };

    // the first page of each paper
    const PINS = ["#d24b4b", "#3b6fd6", "#2f8f5b", "#e0a030", "#7a4fc4"];
    const W = 352;
    pinned.forEach((paper, i) => {
      const x = 44 + i * (W + 46);
      const y = i % 2 ? 66 : 40;
      sheet(
        x,
        y,
        W,
        600,
        ((i * 37) % 7) / 100 - 0.03,
        "#fdfdfb",
        cx => {
          const pad = 30;
          cx.fillStyle = "#6e7480";
          cx.font = `700 19px ${SANS}`;
          wrap(cx, paper.venue.toUpperCase(), pad, 72, W - pad * 2, 24, 2);
          cx.fillStyle = "#17191f";
          cx.font = `800 54px ${SANS}`;
          let ty = wrap(cx, paper.title, pad, 156, W - pad * 2, 58, 2);
          cx.fillStyle = "#3e434d";
          cx.font = `500 21px ${SANS}`;
          ty = wrap(cx, paper.desc, pad, ty + 6, W - pad * 2, 28, 3);
          const img = images[i % Math.max(images.length, 1)];
          const fy = Math.max(ty + 8, 330);
          if (img) {
            const fw = W - pad * 2;
            cx.drawImage(img, pad, fy, fw / 2 - 6, 118);
            const other = images[(i + 2) % images.length];
            if (other)
              cx.drawImage(other, pad + fw / 2 + 6, fy, fw / 2 - 6, 118);
          }
          lines(cx, pad, fy + 142, W - pad * 2, 5);
        },
        PINS[i % PINS.length]
      );
    });

    // notes and a calendar along the bottom
    sheet(
      70,
      740,
      240,
      230,
      -0.06,
      "#ffe27a",
      cx => {
        cx.fillStyle = "#3b3520";
        cx.font = `600 30px ${SANS}`;
        cx.fillText("rebuttal", 26, 78);
        lines(cx, 26, 110, 186, 4, 26);
      },
      "#2f8f5b"
    );
    sheet(
      360,
      760,
      240,
      220,
      0.05,
      "#ffb3c7",
      cx => {
        cx.fillStyle = "#4a2230";
        cx.font = `600 30px ${SANS}`;
        cx.fillText("scan batch 3", 26, 78);
        lines(cx, 26, 110, 186, 3, 26);
      },
      "#3b6fd6"
    );
    sheet(
      660,
      730,
      520,
      260,
      0.02,
      "#fdfdfb",
      cx => {
        cx.strokeStyle = "#3b3f48";
        cx.lineWidth = 4;
        cx.beginPath();
        cx.moveTo(50, 50);
        cx.lineTo(50, 220);
        cx.lineTo(490, 220);
        cx.stroke();
        const curve = (color: string, k: number) => {
          cx.strokeStyle = color;
          cx.lineWidth = 7;
          cx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const t = i / 24;
            const y = 214 - 150 * (1 - Math.exp(-t * k));
            i ? cx.lineTo(56 + t * 420, y) : cx.moveTo(56 + t * 420, y);
          }
          cx.stroke();
        };
        curve("#4a3aa0", 4.5);
        curve("#d4467c", 2.6);
        curve("#9aa1ad", 1.4);
      },
      "#e0a030"
    );
    sheet(
      1240,
      720,
      300,
      280,
      -0.03,
      "#fdfdfb",
      cx => {
        cx.fillStyle = "#d4467c";
        cx.fillRect(0, 0, 300, 64);
        cx.fillStyle = "#c9ccd3";
        for (let r = 0; r < 5; r++)
          for (let k = 0; k < 7; k++)
            cx.fillRect(22 + k * 38, 86 + r * 36, 24, 18);
        cx.strokeStyle = "#d4467c";
        cx.lineWidth = 5;
        cx.beginPath();
        cx.arc(22 + 4 * 38 + 12, 86 + 3 * 36 + 9, 24, 0, Math.PI * 2);
        cx.stroke();
      },
      "#2f8f5b"
    );
    sheet(
      1600,
      740,
      380,
      250,
      0.04,
      "#fdfdfb",
      cx => {
        if (images[0]) cx.drawImage(images[0], 18, 18, 344, 214);
      },
      "#7a4fc4"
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
  put(board, 8.9, 6.75, WALL_Z + 0.08);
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
  const ceramic = std(0xe8e2d6, 0.85);
  put(
    new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.5, 0],
          [0.56, 0.06],
          [0.68, 1.1],
          [0.72, 1.22],
          [0.66, 1.24],
          [0.62, 1.16],
          [0, 1.16],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        48
      ),
      ceramic
    ),
    0,
    0,
    0,
    plant
  );
  put(cylinder(0.62, 0.62, 0.04, std(0x33261b, 1)), 0, 1.13, 0, plant);
  const rand = seeded(3);
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.25 + rand() * 0.3;
    const stone = new THREE.Mesh(
      new THREE.SphereGeometry(0.05 + rand() * 0.04, 10, 8),
      std(0xb9b2a6, 0.8)
    );
    stone.scale.y = 0.6;
    put(stone, Math.cos(a) * r, 1.16, Math.sin(a) * r, plant);
  }
  // Sansevieria blades: dark green with pale cross-bands and a gold edge
  const blade = canvasTexture(128, 512, c => {
    c.fillStyle = "#264f30";
    c.fillRect(0, 0, 128, 512);
    for (let y = 8; y < 512; y += 19) {
      c.strokeStyle = `rgba(165,200,140,${0.18 + rand() * 0.22})`;
      c.lineWidth = 3 + rand() * 4;
      c.beginPath();
      for (let x = 0; x <= 128; x += 16)
        c.lineTo(x, y + ((x / 16) % 2 ? 6 : -6));
      c.stroke();
    }
    c.fillStyle = "#c8c36a";
    c.fillRect(0, 0, 7, 512);
    c.fillRect(121, 0, 7, 512);
  }).texture;
  const leafMat = new THREE.MeshStandardMaterial({
    map: blade,
    roughness: 0.45,
  });
  const leafGeometry = (w: number, h: number, bend: number) => {
    const outline = new THREE.Shape()
      .moveTo(-w / 2, 0)
      .quadraticCurveTo(-w * 0.64, h * 0.5, -w * 0.07, h * 0.95)
      .lineTo(0, h)
      .lineTo(w * 0.07, h * 0.95)
      .quadraticCurveTo(w * 0.64, h * 0.5, w / 2, 0)
      .closePath();
    const g = new THREE.ExtrudeGeometry(outline, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 14,
    });
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      const y = pos.getY(k);
      uv.setXY(k, x / w + 0.5, y / h);
      // lean the blade outward, more toward the tip
      pos.setZ(k, pos.getZ(k) + bend * h * (y / h) ** 2);
    }
    g.computeVertexNormals();
    return g;
  };
  for (let i = 0; i < 10; i++) {
    const h = 2.0 + rand() * 1.8;
    const w = 0.34 + rand() * 0.16;
    const leaf = new THREE.Mesh(
      leafGeometry(w, h, 0.08 + rand() * 0.12),
      leafMat
    );
    const a = (i / 10) * Math.PI * 2 + rand() * 0.5;
    const r = 0.06 + rand() * 0.2;
    leaf.position.set(Math.sin(a) * r, 1.12, Math.cos(a) * r);
    leaf.rotation.set(0.06 + rand() * 0.12, a, (rand() - 0.5) * 0.12, "YXZ");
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
