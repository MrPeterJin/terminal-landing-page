// The room around the desk: a lab bench against a wall, a window with blinds,
// a shelf of reagent bottles, a pinboard and a few personal things. All
// original, built from primitives and canvas textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { slideImage, slides } from "../../data/slides";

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
  // The photo hangs well behind the wall, so it shifts as the camera moves.
  const VIEW_W = 17;
  const VIEW_H = (VIEW_W * 804) / 1800;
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
    WX + 0.6,
    WY + 0.75,
    WALL_Z - 6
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
      c.fillStyle = light ? "#3a3326" : "#d9c08a";
      c.fillRect(0, 34, 96, 6);
      c.fillRect(0, 472, 96, 6);
      c.save();
      c.translate(56, 256);
      c.rotate(Math.PI / 2);
      c.textAlign = "center";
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
