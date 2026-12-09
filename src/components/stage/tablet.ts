// A tablet leaning on an aluminium stand (original design). Like the monitor,
// its screen is real DOM placed in 3D, so the profile app on it stays live.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const TABLET = { width: 1040, height: 720 };
/** world units per tablet pixel */
export const TABLET_PX = 0.0049;
/** lean back from upright, in radians */
export const TABLET_TILT = 0.36;

const TW = TABLET.width * TABLET_PX;
const TH = TABLET.height * TABLET_PX;
const BEZEL = 0.16;

const box = (w: number, h: number, d: number, r: number, mat: THREE.Material) =>
  new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);

export const createTablet = () => {
  const group = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({
    color: 0xc9ced6,
    metalness: 0.85,
    roughness: 0.3,
  });
  const shell = new THREE.MeshStandardMaterial({
    color: 0x2b2f36,
    metalness: 0.6,
    roughness: 0.35,
  });
  const glass = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });

  // base and front lip of the stand
  const base = box(3.1, 0.1, 2.5, 0.05, alu);
  base.position.set(0, 0.05, -0.35);
  const lip = box(3.1, 0.3, 0.26, 0.06, alu);
  lip.position.set(0, 0.2, 0.82);
  group.add(base, lip);

  // the tablet pivots on the lip
  const slab = new THREE.Group();
  slab.position.set(0, 0.26, 0.6);
  slab.rotation.x = -TABLET_TILT;
  group.add(slab);
  const height = TH + BEZEL * 2;
  const body = box(TW + BEZEL * 2, height, 0.13, 0.14, shell);
  body.position.set(0, height / 2, 0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), glass);
  screen.position.set(0, height / 2, 0.066);
  // front camera on the long edge
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.03, 16),
    new THREE.MeshBasicMaterial({ color: 0x1b2230 })
  );
  lens.position.set(0, height - BEZEL / 2, 0.066);
  slab.add(body, screen, lens);

  /** where the DOM screen goes: its centre, just above the glass */
  const anchor = new THREE.Object3D();
  anchor.position.set(0, height / 2, 0.068);
  slab.add(anchor);

  // the arm from the back of the base up to the back of the tablet
  group.updateMatrixWorld(true);
  const top = slab.localToWorld(new THREE.Vector3(0, height * 0.55, -0.07));
  const foot = new THREE.Vector3(0, 0.1, -1.45);
  const arm = box(1.5, 0.1, top.distanceTo(foot), 0.04, alu);
  arm.position.copy(top).add(foot).multiplyScalar(0.5);
  arm.lookAt(top);
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.6, 20),
    alu
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.copy(foot);
  group.add(arm, hinge);

  group.traverse(o => {
    if (
      o instanceof THREE.Mesh &&
      !(o.material instanceof THREE.MeshBasicMaterial)
    ) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    group,
    anchor,
    /** meshes that count as the tablet for clicks */
    parts: [body, screen, base, lip, arm] as THREE.Object3D[],
    size: { width: TW, height: TH },
  };
};
