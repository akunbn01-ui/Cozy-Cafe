import * as THREE from 'three';
import type { CafeMaterials } from './materials';
import { buildPlateMesh, buildSteakMesh } from './characters';
import {
  EAST_WING_SEATS,
  EAST_WING_TABLES,
  INITIAL_SEATS,
  PATIO_SEATS,
  PATIO_TABLES,
  ROOM_BOUNDS,
  TABLES,
  type DecorId,
  type StationData,
} from './types';

export interface StationVisual {
  stationId: string;
  group: THREE.Group;
  itemAnchor: THREE.Group;
  burnerRing?: THREE.Mesh;
  panSteakAnchor?: THREE.Group;
  brewCupAnchor?: THREE.Group;
  bakeCakeAnchor?: THREE.Group;
  dirtyStackAnchor?: THREE.Group;
  plateStackMeshes?: THREE.Object3D[];
  cashStack?: THREE.Group;
  currentItemKind: string | null;
  currentFoodState: string | null;
  currentBrewState: string | null;
  currentBakeState: string | null;
  currentDirtyCount: number;
}

export interface BuiltCafe {
  group: THREE.Group;
  stationVisuals: Map<string, StationVisual>;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  lampBulbs: THREE.Mesh[];
  tablePlateAnchors: Map<string, THREE.Group>;
  decorGroups: Map<DecorId, THREE.Group>;
  patioGroup: THREE.Group;
  eastWingGroup: THREE.Group;
  eastDefaultWallGroup: THREE.Group;
  eastBlockedTreesGroup: THREE.Group;
  disposables: THREE.BufferGeometry[];
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  cast = true,
  receive = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

/**
 * Multi-layered stylized low-poly potted cafe plant (monstera / ficus vibe).
 */
function buildPottedPlant(mats: CafeMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Contact shadow
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.038;
  g.add(sh);

  // Sculpted terracotta pot via LatheGeometry
  const potProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.29, 0.42),
    new THREE.Vector2(0.32, 0.42),
    new THREE.Vector2(0.32, 0.49),
    new THREE.Vector2(0.26, 0.49),
    new THREE.Vector2(0.25, 0.44),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 12), mats.terracotta);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  // Soil disc
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.25, 0.05, 12),
    mats.woodDark,
  );
  soil.position.y = 0.44;
  g.add(soil);

  // Layered leaves radiating naturally
  const leafCount = 9;
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.25;
    const tilt = i < 4 ? 0.35 : 0.72;
    const h = i < 4 ? 0.56 : 0.42;

    const stem = new THREE.Group();
    stem.position.set(0, 0.46, 0);
    stem.rotation.y = angle;
    stem.rotation.x = tilt;

    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.022, h, 5),
      mats.leafDeep,
    );
    stalk.position.y = h * 0.5;
    stem.add(stalk);

    const blade = new THREE.Mesh(
      new THREE.SphereGeometry(0.14 + (i % 3) * 0.025, 7, 6),
      i % 2 === 0 ? mats.leafBright : mats.leafDeep,
    );
    blade.scale.set(0.85, 1.45, 0.22);
    blade.position.y = h + 0.08;
    blade.castShadow = true;
    stem.add(blade);

    g.add(stem);
  }

  return g;
}

/**
 * Stylized low-poly outdoor courtyard tree for lush window views.
 */
function buildOutdoorTree(mats: CafeMaterials, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.6, 8), mats.woodDark);
  trunk.position.y = 0.8;
  trunk.castShadow = true;
  g.add(trunk);

  const clusters = [
    [0, 2.2, 0, 0.92, mats.leafDeep],
    [-0.52, 1.85, 0.26, 0.62, mats.leafBright],
    [0.54, 1.92, -0.22, 0.65, mats.leafBright],
    [0.12, 2.65, 0.14, 0.62, mats.leafBright],
  ] as const;

  for (const [cx, cy, cz, cr, mat] of clusters) {
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mat);
    foliage.position.set(cx, cy, cz);
    foliage.castShadow = true;
    g.add(foliage);
  }
  return g;
}

function buildFramedWindow(
  w: number,
  h: number,
  mats: CafeMaterials,
): THREE.Group {
  const g = new THREE.Group();
  const ft = 0.12;
  const fd = 0.24;

  // Outer timber frame
  addBox(g, w + ft, ft, fd, 0, h / 2, 0, mats.woodOak, true, true);
  addBox(g, w + ft, ft + 0.04, fd + 0.14, 0, -h / 2, 0.05, mats.woodOak, true, true); // sill
  addBox(g, ft, h, fd, -w / 2, 0, 0, mats.woodOak, true, true);
  addBox(g, ft, h, fd, w / 2, 0, 0, mats.woodOak, true, true);

  // Sunlit sky & garden backing inside frame so opaque wall doesn't show through glass
  const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(w - ft * 0.5, h - ft * 0.5), mats.windowSkyView);
  skyBack.position.z = -0.04;
  g.add(skyBack);

  // Mullions
  addBox(g, 0.06, h - ft, 0.09, 0, 0, 0, mats.woodLight, false, false);
  addBox(g, w - ft, 0.06, 0.09, 0, 0.12, 0, mats.woodLight, false, false);

  // Glass pane
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - ft, h - ft), mats.glassWindow);
  glass.position.z = 0.025;
  glass.renderOrder = 2;
  g.add(glass);

  return g;
}

function buildPendantLamp(mats: CafeMaterials): { group: THREE.Group; bulb: THREE.Mesh } {
  const g = new THREE.Group();

  // Cord
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 1.35, 6),
    mats.steelDark,
  );
  cord.position.y = 0.675;
  g.add(cord);

  // Brass cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.08, 10), mats.brass);
  cap.position.y = 0.08;
  g.add(cap);

  // Bell shade
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.24, 14, 1, true),
    mats.lampShade,
  );
  shade.position.y = -0.02;
  shade.castShadow = true;
  g.add(shade);

  // Glowing warm bulb
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mats.lampBulb);
  bulb.position.y = -0.11;
  g.add(bulb);

  return { group: g, bulb };
}

function buildChair(mats: CafeMaterials, cushionMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // Legs
  for (const lx of [-0.21, 0.21]) {
    for (const lz of [-0.21, 0.21]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.44, 6), mats.woodOak);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  // Wooden seat base
  addBox(g, 0.5, 0.05, 0.5, 0, 0.45, 0, mats.woodLight);
  // Cushioned pad
  addBox(g, 0.46, 0.055, 0.46, 0, 0.495, 0, cushionMat);
  // Backrest posts + curved slat
  addBox(g, 0.05, 0.48, 0.05, -0.21, 0.72, -0.21, mats.woodOak);
  addBox(g, 0.05, 0.48, 0.05, 0.21, 0.72, -0.21, mats.woodOak);
  addBox(g, 0.48, 0.19, 0.055, 0, 0.86, -0.21, mats.woodLight);
  addBox(g, 0.44, 0.14, 0.03, 0, 0.86, -0.175, cushionMat);
  return g;
}

function buildDiningTable(
  mats: CafeMaterials,
  accentMat: THREE.Material,
  w: number,
  d: number,
): THREE.Group {
  const g = new THREE.Group();
  // Soft shadow under table (above rug & kitchen tile planes)
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.92, 20), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.038;
  g.add(sh);

  // Pedestal base
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.055, 16), mats.woodDark);
  foot.position.y = 0.028;
  foot.castShadow = true;
  foot.receiveShadow = true;
  g.add(foot);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.68, 10), mats.woodDark);
  post.position.y = 0.38;
  post.castShadow = true;
  g.add(post);

  // Tabletop with clean non-overlapping bevel-style layered rim
  addBox(g, w, 0.07, d, 0, 0.74, 0, mats.woodOak, true, true);
  addBox(g, w - 0.08, 0.022, d - 0.08, 0, 0.787, 0, mats.woodLight, false, true);

  // Table runner strip
  addBox(g, 0.34, 0.012, d - 0.04, 0, 0.806, 0, accentMat, false, true);

  // Tiny ceramic vase with cheerful bud in center
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 0.14, 10),
    mats.ceramicCream,
  );
  vase.position.set(0, 0.882, 0);
  vase.castShadow = true;
  g.add(vase);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 5), mats.leafDeep);
  stem.position.set(0, 0.972, 0);
  g.add(stem);

  const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), mats.fabricCoral);
  flower.position.set(0, 1.032, 0);
  g.add(flower);

  // Condiment shakers
  const salt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.075, 8), mats.ceramicCream);
  salt.position.set(-0.14, 0.848, -0.38);
  g.add(salt);
  const pepper = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.075, 8), mats.steelDark);
  pepper.position.set(-0.07, 0.848, -0.4);
  g.add(pepper);

  return g;
}

function buildFryingPan(mats: CafeMaterials): {
  group: THREE.Group;
  steakAnchor: THREE.Group;
} {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.065, 18), mats.castIron);
  base.position.y = 0.032;
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 18), mats.castIron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.068;
  g.add(rim);

  // Long handle pointing toward player (+Z slightly angled)
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.036, 0.42), mats.woodOak);
  handle.position.set(0.18, 0.095, 0.36);
  handle.rotation.y = 0.45;
  handle.rotation.x = -0.14;
  handle.castShadow = true;
  g.add(handle);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 8), mats.brass);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0.1, 0.075, 0.24);
  grip.rotation.y = 0.45;
  g.add(grip);

  const steakAnchor = new THREE.Group();
  steakAnchor.position.set(0, 0.06, 0);
  g.add(steakAnchor);

  return { group: g, steakAnchor };
}

function buildStation(s: StationData, mats: CafeMaterials): StationVisual {
  const g = new THREE.Group();
  g.position.set(s.x, 0, s.z);

  const itemAnchor = new THREE.Group();
  itemAnchor.position.set(0, 0.96, 0);
  g.add(itemAnchor);

  let burnerRing: THREE.Mesh | undefined;
  let panSteakAnchor: THREE.Group | undefined;
  let brewCupAnchor: THREE.Group | undefined;
  let bakeCakeAnchor: THREE.Group | undefined;
  let dirtyStackAnchor: THREE.Group | undefined;
  let plateStackMeshes: THREE.Object3D[] | undefined;
  let cashStack: THREE.Group | undefined;

  if (s.kind === 'meat_storage') {
    // Tall retro-cozy commercial fridge with recessed brightly-lit interior displaying red raw steaks
    const bodyW = s.width;
    const bodyD = s.depth;
    // Left, right, back, top, bottom enclosure with strict non-overlapping Y bounds (no Z-fighting!)
    addBox(g, bodyW, 0.42, bodyD, 0, 0.21, 0, mats.ceramicCream, true, true);
    addBox(g, bodyW + 0.04, 0.22, bodyD + 0.04, 0, 1.92, 0, mats.wallSage, true, true);
    addBox(g, 0.12, 1.39, bodyD, -bodyW / 2 + 0.06, 1.115, 0, mats.ceramicCream, true, true);
    addBox(g, 0.12, 1.39, bodyD, bodyW / 2 - 0.06, 1.115, 0, mats.ceramicCream, true, true);
    addBox(g, bodyW - 0.24, 1.39, 0.12, 0, 1.115, -bodyD / 2 + 0.06, mats.counterTopCream, false, true);

    // Interior shelves with plump red steaks clearly visible
    for (const sy of [0.68, 1.06, 1.44]) {
      addBox(g, bodyW - 0.24, 0.04, 0.72, 0, sy, 0.04, mats.steelBrushed, false, true);
      for (const sx of [-0.28, 0.24]) {
        const preview = buildSteakMesh(mats, 'raw', false);
        preview.scale.setScalar(0.95);
        preview.position.set(sx, sy + 0.03, 0.12);
        g.add(preview);
      }
    }

    // Subtle tinted glass door + chrome handle (strictly inside cavity opening)
    const doorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(bodyW - 0.26, 1.35),
      mats.glassFridge,
    );
    doorGlass.position.set(0, 1.115, bodyD * 0.48);
    doorGlass.renderOrder = 3;
    g.add(doorGlass);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8),
      mats.steelBrushed,
    );
    handle.position.set(bodyW * 0.37, 1.115, bodyD * 0.54);
    g.add(handle);

    // Butcher coral emblem cleanly mounted proud of the overhanging green header
    addBox(g, 0.72, 0.15, 0.04, 0, 1.92, (bodyD + 0.04) * 0.5 + 0.022, mats.fabricCoral, false, false);
  } else if (s.kind === 'prep_counter') {
    // Cozy wood base + cream countertop + butcher cutting board + chef knife
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodOak);
    addBox(g, s.width + 0.04, 0.09, s.depth + 0.06, 0, 0.905, 0, mats.counterTopCream);
    // Cabinet doors
    for (const cx of [-0.36, 0.36]) {
      addBox(g, 0.58, 0.62, 0.05, cx, 0.42, s.depth * 0.5, mats.wallWainscot, false, false);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.brass);
      knob.position.set(cx + (cx < 0 ? 0.2 : -0.2), 0.52, s.depth * 0.54);
      g.add(knob);
    }
    // Cutting board resting beneath placed items
    addBox(g, 0.72, 0.04, 0.52, 0, 0.96, 0.02, mats.woodLight, true, true);
    itemAnchor.position.set(0, 0.99, 0.02);

    // Stylized chef knife resting to side of board
    addBox(g, 0.045, 0.012, 0.28, 0.48, 0.965, 0.08, mats.steelBrushed, false, false);
    addBox(g, 0.036, 0.026, 0.14, 0.48, 0.968, 0.26, mats.woodDark, false, false);
  } else if (s.kind === 'stove') {
    // Commercial stainless & sage range stove with glowing burner & cast iron frying pan
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.steelDark);
    addBox(g, s.width + 0.02, 0.08, s.depth + 0.04, 0, 0.9, 0, mats.steelBrushed);
    // Oven door front
    addBox(g, s.width - 0.16, 0.48, 0.06, 0, 0.38, s.depth * 0.5, mats.steelBrushed, false, false);
    addBox(g, s.width - 0.38, 0.26, 0.07, 0, 0.4, s.depth * 0.51, mats.castIron, false, false);
    const ovenHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, s.width - 0.32, 8),
      mats.brass,
    );
    ovenHandle.rotation.z = Math.PI / 2;
    ovenHandle.position.set(0, 0.62, s.depth * 0.56);
    g.add(ovenHandle);

    // Control knobs
    for (const kx of [-0.42, -0.14, 0.14, 0.42]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.045, 10), mats.brass);
      k.rotation.x = Math.PI / 2;
      k.position.set(kx, 0.78, s.depth * 0.53);
      g.add(k);
    }

    // Glowing burner coil ring
    burnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 8, 18),
      mats.stoveGlowOff,
    );
    burnerRing.rotation.x = Math.PI / 2;
    burnerRing.position.set(0, 0.955, -0.02);
    g.add(burnerRing);

    // Cast iron frying pan
    const { group: pan, steakAnchor } = buildFryingPan(mats);
    pan.position.set(0, 0.96, -0.02);
    g.add(pan);
    panSteakAnchor = steakAnchor;

    // Back splash guard
    addBox(g, s.width, 0.24, 0.08, 0, 1.04, -s.depth * 0.46, mats.steelBrushed, false, true);
  } else if (s.kind === 'coffee_bar') {
    // Rich cafe espresso bar with vintage copper espresso machine & cups
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodDark);
    addBox(g, s.width + 0.04, 0.09, s.depth + 0.06, 0, 0.905, 0, mats.counterTopWood);
    // Copper espresso machine
    addBox(g, 0.78, 0.52, 0.5, -0.25, 1.21, -0.08, mats.copper);
    addBox(g, 0.82, 0.08, 0.54, -0.25, 1.49, -0.08, mats.brass);
    addBox(g, 0.68, 0.07, 0.22, -0.25, 0.985, 0.16, mats.steelBrushed);
    // Portafilters
    for (const px of [-0.42, -0.12]) {
      const pf = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8),
        mats.woodDark,
      );
      pf.rotation.x = Math.PI / 2;
      pf.position.set(px, 1.15, 0.26);
      g.add(pf);
    }
    // Cute ceramic cups stacked beside machine
    for (const cx of [0.42, 0.64]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.052, 0.12, 10),
        mats.ceramicCream,
      );
      cup.position.set(cx, 1.01, 0.06);
      g.add(cup);
    }
    // Pastry glass cloche on right
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.glassFridge,
    );
    dome.position.set(0.54, 0.96, -0.2);
    g.add(dome);

    // Brewing cup anchor directly on espresso drip tray
    brewCupAnchor = new THREE.Group();
    brewCupAnchor.position.set(-0.25, 1.02, 0.22);
    g.add(brewCupAnchor);
  } else if (s.kind === 'cashier') {
    // Inviting wooden cashier counter with brass vintage register
    addBox(g, s.width, 0.9, s.depth, 0, 0.45, 0, mats.woodOak);
    // Decorative vertical slats across front
    for (let i = -4; i <= 4; i++) {
      addBox(g, 0.12, 0.72, 0.05, i * 0.26, 0.44, s.depth * 0.5, mats.wallSage, false, false);
    }
    addBox(g, s.width + 0.08, 0.09, s.depth + 0.08, 0, 0.945, 0, mats.counterTopCream);

    // Vintage cash register
    const reg = new THREE.Group();
    reg.position.set(-0.42, 0.99, 0.0);
    addBox(reg, 0.58, 0.14, 0.48, 0, 0.07, 0, mats.brass);
    addBox(reg, 0.48, 0.34, 0.32, 0, 0.28, -0.05, mats.brass);
    addBox(reg, 0.34, 0.16, 0.12, 0, 0.52, -0.1, mats.steelDark);
    // Display price card
    addBox(reg, 0.26, 0.1, 0.03, 0, 0.52, -0.03, mats.fabricButter, false, false);
    g.add(reg);

    // Brass service bell
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.brass,
    );
    bell.position.set(0.35, 0.99, 0.16);
    g.add(bell);

    // Cash stack that visibly grows when money awaits pickup!
    cashStack = new THREE.Group();
    cashStack.position.set(0.75, 1.02, 0.05);
    const billMat = new THREE.MeshStandardMaterial({ color: 0x5ca85e, roughness: 0.72 });
    for (let i = 0; i < 4; i++) {
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.14), billMat);
      bill.position.set((i % 2) * 0.02, i * 0.04, 0);
      bill.rotation.y = (i - 1.5) * 0.12;
      bill.castShadow = true;
      cashStack.add(bill);
    }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 12), mats.brass);
    coin.position.set(-0.22, 0.015, 0.1);
    cashStack.add(coin);
    cashStack.visible = false;
    g.add(cashStack);
  } else if (s.kind === 'plate_storage') {
    // Clean shelf counter with neat stacks of glazed ivory ceramic plates (dynamically synced to cleanPlates!)
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodOak);
    addBox(g, s.width + 0.06, 0.09, s.depth + 0.06, 0, 0.905, 0, mats.counterTopCream);
    plateStackMeshes = [];
    for (let i = 0; i < 10; i++) {
      const stackIdx = i < 5 ? 0 : 1;
      const tier = i % 5;
      const p = buildPlateMesh(mats);
      p.position.set(0.02, 0.955 + tier * 0.048, stackIdx === 0 ? -0.34 : 0.34);
      p.visible = i < s.cleanPlates;
      g.add(p);
      plateStackMeshes.push(p);
    }
  } else if (s.kind === 'trash_bin') {
    // Cute rounded sage/wood compost bin
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.27, 0.74, 14),
      mats.wallSage,
    );
    bin.position.y = 0.37;
    bin.castShadow = true;
    g.add(bin);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 16), mats.steelBrushed);
    lid.rotation.x = Math.PI / 2;
    lid.position.y = 0.74;
    g.add(lid);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), mats.castIron);
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 0.73;
    g.add(hole);
  } else if (s.kind === 'serving_counter') {
    // Low pass-through island counter connecting kitchen & dining room
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodOak);
    addBox(g, s.width, 0.62, 0.05, 0, 0.4, s.depth * 0.5, mats.wallWainscot, false, false);
    addBox(g, s.width + 0.06, 0.09, s.depth + 0.08, 0, 0.905, 0, mats.counterTopCream);
    itemAnchor.position.set(0, 0.96, 0);
  } else if (s.kind === 'sink') {
    // Stainless steel dishwashing sink station with curved chrome faucet, soapy basin, and soap bottle
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodOak);
    addBox(g, s.width - 0.16, 0.62, 0.05, 0, 0.4, s.depth * 0.5, mats.fabricSky, false, false);
    // Stainless steel deck around basin
    addBox(g, s.width + 0.04, 0.08, s.depth + 0.04, 0, 0.9, 0, mats.steelBrushed);
    // Recessed soapy water basin (strictly above steel deck so no Z-fighting)
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x6ec3e8,
      emissive: 0x2578a3,
      emissiveIntensity: 0.18,
      roughness: 0.15,
      metalness: 0.2,
    });
    addBox(g, s.width - 0.42, 0.03, s.depth - 0.34, -0.1, 0.942, 0.03, waterMat, false, true);
    // Curved chrome faucet neck
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 8), mats.steelBrushed);
    stem.position.set(-0.1, 1.11, -s.depth * 0.32);
    g.add(stem);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 12, Math.PI), mats.steelBrushed);
    arc.position.set(-0.1, 1.28, -s.depth * 0.32 + 0.11);
    arc.rotation.y = Math.PI / 2;
    g.add(arc);
    // Coral dish soap bottle on drying edge
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.18, 10), mats.fabricCoral);
    bottle.position.set(0.46, 1.03, -0.22);
    g.add(bottle);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 8), mats.ceramicCream);
    cap.position.set(0.46, 1.14, -0.22);
    g.add(cap);
    // Anchor where dirty plate stack sits inside the basin
    dirtyStackAnchor = new THREE.Group();
    dirtyStackAnchor.position.set(-0.1, 0.96, 0.03);
    g.add(dirtyStackAnchor);
  } else if (s.kind === 'pastry_case') {
    // Cozy pink-berry bakery oven & glass showcase facing West (-X) into dining area
    addBox(g, s.width, 0.86, s.depth, 0, 0.43, 0, mats.woodOak);
    addBox(g, s.width + 0.06, 0.09, s.depth + 0.06, 0, 0.905, 0, mats.counterTopCream);
    // Warm oven door facing West (-X)
    const berryTrimMat = new THREE.MeshStandardMaterial({ color: 0xc95a87, roughness: 0.48, metalness: 0.08 });
    addBox(g, 0.06, 0.56, s.depth - 0.28, -s.width * 0.5 - 0.01, 0.44, 0, mats.steelBrushed, false, false);
    addBox(g, 0.07, 0.32, s.depth - 0.58, -s.width * 0.5 - 0.015, 0.44, 0, mats.stoveGlowOn, false, false);
    // Brass oven handle
    const ovenBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, s.depth - 0.52, 8), mats.brass);
    ovenBar.rotation.x = Math.PI / 2;
    ovenBar.position.set(-s.width * 0.5 - 0.07, 0.66, 0);
    g.add(ovenBar);
    // Berry-pink pastry display awning strip + cream fascia trim
    addBox(g, s.width + 0.08, 0.09, s.depth + 0.08, 0, 1.54, 0, berryTrimMat, true, true);
    addBox(g, s.width + 0.1, 0.032, s.depth + 0.1, 0, 1.495, 0, mats.ceramicCream, false, false);
    // Warm cream display rack inside showcase
    addBox(g, s.width - 0.24, 0.03, s.depth - 0.24, 0, 0.96, 0, mats.ceramicCream, false, true);
    // Corner chrome glass frame posts
    for (const px of [-s.width * 0.44, s.width * 0.44]) {
      for (const pz of [-s.depth * 0.44, s.depth * 0.44]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.58, 6), mats.brass);
        post.position.set(px, 1.24, pz);
        g.add(post);
      }
    }
    // Tinted showcase glass enclosure
    const glassBox = new THREE.Mesh(
      new THREE.BoxGeometry(s.width - 0.14, 0.52, s.depth - 0.14),
      mats.glassFridge,
    );
    glassBox.position.set(0, 1.23, 0);
    glassBox.renderOrder = 3;
    g.add(glassBox);
    // Anchor where baking/ready Berry Pastry renders cleanly inside showcase
    bakeCakeAnchor = new THREE.Group();
    bakeCakeAnchor.position.set(0, 0.98, 0);
    g.add(bakeCakeAnchor);
  }

  return {
    stationId: s.id,
    group: g,
    itemAnchor,
    burnerRing,
    panSteakAnchor,
    brewCupAnchor,
    bakeCakeAnchor,
    dirtyStackAnchor,
    plateStackMeshes,
    cashStack,
    currentItemKind: null,
    currentFoodState: null,
    currentBrewState: null,
    currentBakeState: null,
    currentDirtyCount: 0,
  };
}

export function buildCozyCafe(
  stations: StationData[],
  mats: CafeMaterials,
): BuiltCafe {
  const group = new THREE.Group();
  const stationVisuals = new Map<string, StationVisual>();
  const tablePlateAnchors = new Map<string, THREE.Group>();
  const lampBulbs: THREE.Mesh[] = [];
  const disposables: THREE.BufferGeometry[] = [];

  // ── 1. Outdoor Sunny Courtyard (wide lawn avoids any edge cutoff on tall mobile screens) ──
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mats.outdoorGrass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.11, 2.0);
  lawn.receiveShadow = true;
  group.add(lawn);

  // Stone patio terrace right outside cafe entrance (top at -0.04, strictly below foundation slab -0.02)
  addBox(group, 17.5, 0.12, 5.0, 0, -0.1, 7.6, mats.outdoorStone, false, true);
  // Sidewalk leading up to entrance door (top at -0.06, strictly below patio -0.04)
  addBox(group, 3.0, 0.08, 4.0, ROOM_BOUNDS.doorX, -0.1, 9.6, mats.outdoorStone, false, true);

  // Lush courtyard trees flanking the cafe exterior (arranged cleanly around neighborhood buildings)
  const treeCoords: Array<[number, number, number]> = [
    [-10.2, -4.2, 1.15],
    [-9.8, 4.6, 1.0],
    [-3.7, -8.3, 0.78],
    [4.4, -8.3, 0.78],
    [-8.4, 8.6, 0.85],
    [12.2, 7.9, 0.84],
    [13.4, -4.8, 1.12],
    [13.2, 4.2, 0.96],
  ];
  for (const [tx, tz, ts] of treeCoords) {
    const t = buildOutdoorTree(mats, ts);
    t.position.set(tx, -0.11, tz);
    group.add(t);
  }

  // Trees near east side wall (hidden cleanly when East Wing expands into x = 7..11)
  const eastBlockedTreesGroup = new THREE.Group();
  for (const [tx, tz, ts] of [
    [9.8, -5.2, 1.05],
    [10.2, 2.5, 0.95],
  ] as const) {
    const t = buildOutdoorTree(mats, ts);
    t.position.set(tx, -0.11, tz);
    eastBlockedTreesGroup.add(t);
  }
  group.add(eastBlockedTreesGroup);

  // ── 2. Cafe Floor (Dining Warm Oak + Tiled Kitchen Zone) ──
  // Architectural slab foundation sitting strictly BELOW y = 0 (top at -0.02 -> ZERO z-fighting!)
  addBox(group, 14.5, 0.24, 11.5, 0, -0.14, 0, mats.woodDark, false, true);

  // Warm wooden plank dining floor
  const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 11.0), mats.floorWood);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.position.set(0, 0.0, 0);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // Clean cream & sage tile floor for kitchen section (elevated +0.022 above oak floor!)
  const kitchenFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), mats.floorKitchenTile);
  kitchenFloor.rotation.x = -Math.PI / 2;
  kitchenFloor.position.set(-3.45, 0.022, -2.75);
  kitchenFloor.receiveShadow = true;
  group.add(kitchenFloor);

  // Brass divider strip between kitchen tile & dining oak
  addBox(group, 6.85, 0.028, 0.08, -3.45, 0.034, -0.15, mats.brass, false, true);
  addBox(group, 0.08, 0.028, 5.25, -0.05, 0.034, -2.75, mats.brass, false, true);

  // Woven dining rug under center & west tables
  const diningRug = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6), mats.rugWoven);
  diningRug.rotation.x = -Math.PI / 2;
  diningRug.position.set(-1.75, 0.028, 2.4);
  diningRug.receiveShadow = true;
  group.add(diningRug);

  // Welcome mat inside entrance doorway
  const welcome = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.95), mats.welcomeMat);
  welcome.rotation.x = -Math.PI / 2;
  welcome.position.set(ROOM_BOUNDS.doorX, 0.032, 4.78);
  welcome.receiveShadow = true;
  group.add(welcome);

  // ── 3. Four Surrounding Walls (full height back walls + cutaway-friendly front walls) ──
  const wallH = 4.1;
  const wallT = 0.28;

  // Back-North Wall (Z = -5.5) with window cutout framing
  addBox(group, 14.56, wallH, wallT, 0, wallH / 2, -5.62, mats.wallCream, true, true);
  // Lower sage wainscot paneling across back wall (stops cleanly at corner pillars)
  addBox(group, 13.76, 1.15, 0.08, 0, 0.58, -5.45, mats.wallWainscot, false, true);
  // Trim chair rail
  addBox(group, 13.76, 0.1, 0.14, 0, 1.16, -5.43, mats.woodOak, false, true);
  // Ceiling crown beam
  addBox(group, 14.6, 0.24, 0.36, 0, wallH + 0.04, -5.6, mats.woodDark, true, false);

  // Sage subway tile backsplash behind kitchen stations (cleanly from corner pillar to espresso bar, below chalkboard)
  const backsplashMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.08, 0.91), mats.backsplashTile);
  backsplashMesh.position.set(-2.34, 1.665, -5.465);
  group.add(backsplashMesh);

  // Back-West Wall (X = -7.0) full height
  addBox(group, wallT, wallH, 11.4, -7.12, wallH / 2, 0, mats.wallCream, true, true);
  addBox(group, 0.08, 1.15, 10.76, -6.95, 0.58, 0, mats.wallWainscot, false, true);
  addBox(group, 0.14, 0.1, 10.76, -6.93, 1.16, 0, mats.woodOak, false, true);
  addBox(group, 0.36, 0.24, 11.46, -7.1, wallH + 0.04, 0, mats.woodDark, true, false);

  // Front-East Wall (X = +7.0) cutaway low wall + right corners (hidden when East Wing expands!)
  const eastDefaultWallGroup = new THREE.Group();
  addBox(eastDefaultWallGroup, wallT, 0.78, 11.4, 7.12, 0.39, 0, mats.wallCream, true, true);
  addBox(eastDefaultWallGroup, 0.36, 0.1, 11.48, 7.1, 0.8, 0, mats.woodOak, true, true);
  for (const [px, pz] of [
    [7.1, -5.6],
    [7.1, 5.6],
  ]) {
    addBox(
      eastDefaultWallGroup,
      0.44,
      pz < 0 ? wallH + 0.16 : 1.02,
      0.44,
      px,
      pz < 0 ? (wallH + 0.16) / 2 : 0.51,
      pz,
      mats.woodDark,
    );
  }
  group.add(eastDefaultWallGroup);

  // Front-South Wall (Z = +5.5) cutaway low wall with gap for entrance door!
  const doorHalfW = 0.95;
  const leftSegW = (ROOM_BOUNDS.doorX - doorHalfW) - (-7.26);
  addBox(
    group,
    leftSegW,
    0.78,
    wallT,
    -7.26 + leftSegW / 2,
    0.39,
    5.62,
    mats.wallCream,
    true,
    true,
  );
  addBox(
    group,
    leftSegW + 0.06,
    0.1,
    0.36,
    -7.26 + leftSegW / 2,
    0.8,
    5.62,
    mats.woodOak,
    true,
    true,
  );

  const rightStart = ROOM_BOUNDS.doorX + doorHalfW;
  const rightSegW = 7.26 - rightStart;
  addBox(
    group,
    rightSegW,
    0.78,
    wallT,
    rightStart + rightSegW / 2,
    0.39,
    5.62,
    mats.wallCream,
    true,
    true,
  );
  addBox(
    group,
    rightSegW + 0.06,
    0.1,
    0.36,
    rightStart + rightSegW / 2,
    0.8,
    5.62,
    mats.woodOak,
    true,
    true,
  );

  // Left corner structural pillars (always visible)
  for (const [px, pz] of [
    [-7.1, -5.6],
    [-7.1, 5.6],
  ]) {
    addBox(group, 0.44, pz < 0 ? wallH + 0.16 : 1.02, 0.44, px, pz < 0 ? (wallH + 0.16) / 2 : 0.51, pz, mats.woodDark);
  }

  // ── 4. Functional Entrance Door with Striped Cafe Awning ──
  const doorFrame = new THREE.Group();
  doorFrame.position.set(ROOM_BOUNDS.doorX, 0, 5.58);
  group.add(doorFrame);

  // Solid wall jambs + lintel header
  addBox(doorFrame, 0.22, 2.55, 0.38, -doorHalfW - 0.05, 1.275, 0, mats.woodDark);
  addBox(doorFrame, 0.22, 2.55, 0.38, doorHalfW + 0.05, 1.275, 0, mats.woodDark);
  addBox(doorFrame, doorHalfW * 2 + 0.44, 0.26, 0.42, 0, 2.58, 0, mats.woodDark);

  // Striped coral & cream entrance awning above doorway
  const stripes = 7;
  const stripeW = (doorHalfW * 2 + 0.7) / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -(doorHalfW + 0.35) + stripeW * (i + 0.5);
    const awning = addBox(
      doorFrame,
      stripeW,
      0.08,
      0.92,
      sx,
      2.62,
      0.48,
      i % 2 === 0 ? mats.awningCoral : mats.awningCream,
      true,
      true,
    );
    awning.rotation.x = 0.28;
  }

  // Hinged double glass cafe doors (animated when customers walk through!)
  const makeDoorLeaf = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (doorHalfW - 0.04), 0, 0);
    const leafW = doorHalfW - 0.06;
    const cx = -side * (leafW / 2);
    addBox(pivot, leafW, 0.78, 0.07, cx, 0.39, 0, mats.woodOak);
    addBox(pivot, 0.08, 1.56, 0.07, -side * 0.04, 1.55, 0, mats.woodOak);
    addBox(pivot, 0.08, 1.56, 0.07, -side * (leafW - 0.04), 1.55, 0, mats.woodOak);
    addBox(pivot, leafW, 0.1, 0.07, cx, 2.38, 0, mats.woodOak);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(leafW - 0.14, 1.46),
      mats.glassWindow,
    );
    glass.position.set(cx, 1.56, 0);
    pivot.add(glass);
    // Brass push handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), mats.brass);
    handle.position.set(-side * (leafW - 0.14), 1.08, 0.07);
    pivot.add(handle);
    doorFrame.add(pivot);
    return pivot;
  };
  const doorLeft = makeDoorLeaf(-1);
  const doorRight = makeDoorLeaf(1);

  // ── 5. Large Framed Windows & Interior Wall Decor ──
  // Back wall sunny framed windows (mounted slightly proud of wall face at z = -5.42)
  const backWin1 = buildFramedWindow(2.5, 1.85, mats);
  backWin1.position.set(3.8, 2.65, -5.42);
  group.add(backWin1);

  // Back wall Cafe Sign above kitchen / espresso area
  addBox(group, 2.9, 0.88, 0.09, -0.65, 3.18, -5.44, mats.woodDark);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 0.76), mats.cafeSign);
  signFace.position.set(-0.65, 3.18, -5.385);
  group.add(signFace);

  // Chalkboard menu cleanly above backsplash and fully inside desktop framing
  addBox(group, 2.15, 1.16, 0.09, -3.85, 2.74, -5.44, mats.woodOak);
  const menuFace = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.03), mats.chalkboardMenu);
  menuFace.position.set(-3.85, 2.74, -5.385);
  group.add(menuFace);

  // West wall framed sunlit window overlooking courtyard garden (mounted proud of wall face at x = -6.92)
  const westWin = buildFramedWindow(3.1, 1.85, mats);
  westWin.rotation.y = Math.PI / 2;
  westWin.position.set(-6.92, 2.62, 2.15);
  group.add(westWin);

  // Framed illustrations on West wall
  const addFrame = (mat: THREE.Material, z: number, y: number) => {
    addBox(group, 0.08, 1.05, 0.82, -6.96, y, z, mats.woodOak);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.92), mat);
    art.rotation.y = Math.PI / 2;
    art.position.set(-6.91, y, z);
    group.add(art);
  };
  addFrame(mats.artCoffee, -3.75, 2.65);
  addFrame(mats.artBotanical, -1.95, 2.65);
  addFrame(mats.artSunset, -0.45, 2.65);

  // Floating decorative wall shelf with jars & tiny herb pot on Back wall
  addBox(group, 1.9, 0.09, 0.42, 1.35, 2.42, -5.26, mats.woodOak);
  for (const jx of [0.75, 1.08, 1.4, 1.75]) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.24 + (jx > 1.2 ? 0.06 : 0), 10),
      jx === 1.4 ? mats.fabricCoral : jx === 0.75 ? mats.ceramicSage : mats.ceramicCream,
    );
    jar.position.set(jx, 2.58, -5.24);
    jar.castShadow = true;
    group.add(jar);
  }

  // Hanging pendant lamps mounted cleanly over kitchen backsplash (clear of windows & sign!)
  const lampCoords: Array<[number, number, number]> = [
    [-2.25, 2.34, -4.65],
    [-0.65, 2.34, -4.65],
    [1.25, 2.34, -4.65],
  ];
  for (const [lx, ly, lz] of lampCoords) {
    const { group: lamp, bulb } = buildPendantLamp(mats);
    // Keep only compact shade + warm bulb + short wall bracket arm
    lamp.scale.setScalar(0.84);
    lamp.position.set(lx, ly, lz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.85), mats.woodDark);
    arm.position.set(0, 0.34, -0.45);
    lamp.add(arm);
    // Shorten vertical cord
    if (lamp.children[0]) lamp.children[0].scale.y = 0.25;
    if (lamp.children[0]) lamp.children[0].position.y = 0.2;
    group.add(lamp);
    lampBulbs.push(bulb);
  }

  // ── 6. Kitchen & Cashier Stations ──
  for (const s of stations) {
    const vis = buildStation(s, mats);
    group.add(vis.group);
    stationVisuals.set(s.id, vis);
  }

  // ── 7. Dining Area Tables, Chairs & Table Plate Anchors ──
  const tableAccents = [mats.fabricCoral, mats.fabricSage, mats.fabricButter, mats.fabricSky];
  TABLES.forEach((t, idx) => {
    const tableMesh = buildDiningTable(mats, tableAccents[idx % tableAccents.length], t.width, t.depth);
    tableMesh.position.set(t.x, 0, t.z);
    group.add(tableMesh);
  });

  INITIAL_SEATS.forEach((seat, idx) => {
    const cushionMat = tableAccents[Math.floor(idx / 2) % tableAccents.length];
    const chair = buildChair(mats, cushionMat);
    chair.position.set(seat.seatX, 0, seat.seatZ);
    chair.rotation.y = Math.atan2(seat.faceX, seat.faceZ);
    group.add(chair);

    const anchor = new THREE.Group();
    anchor.position.set(seat.plateX, 0.815, seat.plateZ);
    group.add(anchor);
    tablePlateAnchors.set(seat.id, anchor);
  });

  // ── 8. Lush Corner Potted Plants (east plant removed for Pastry Oven clearance) ──
  const plantSpecs: Array<[number, number, number]> = [
    [-6.0, 4.5, 1.15],
    [-6.05, 1.65, 0.96],
    [5.95, -4.25, 1.15],
  ];
  for (const [px, pz, ps] of plantSpecs) {
    const p = buildPottedPlant(mats, ps);
    p.position.set(px, 0, pz);
    group.add(p);
  }

  // ── 9. Customizable Toggleable 3D Decor Groups ──
  const decorGroups = new Map<DecorId, THREE.Group>();

  // 9a. Warm Fairy String Lights along the back wall above the kitchen & window
  const stringLights = new THREE.Group();
  const cordPts: THREE.Vector3[] = [];
  const swags = 3;
  const startX = -6.6;
  const endX = 6.6;
  const span = (endX - startX) / swags;
  for (let s = 0; s < swags; s++) {
    const sx = startX + s * span;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const lx = sx + t * span;
      const sag = Math.sin(t * Math.PI) * 0.32;
      const ly = 3.86 - sag;
      cordPts.push(new THREE.Vector3(lx, ly, -5.36));
      if (i > 0 && i < 10 && i % 2 === 0) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), mats.lampBulb);
        bulb.position.set(lx, ly - 0.08, -5.34);
        stringLights.add(bulb);
      }
    }
  }
  const cordGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(cordPts),
    42,
    0.016,
    5,
    false,
  );
  const cordMesh = new THREE.Mesh(cordGeo, mats.steelDark);
  stringLights.add(cordMesh);
  disposables.push(cordGeo);
  stringLights.visible = false;
  group.add(stringLights);
  decorGroups.set('string_lights', stringLights);

  // 9b. Wooden Sidewalk A-Frame Menu Board outside cafe entrance (clear of walkway!)
  const sidewalkSign = new THREE.Group();
  sidewalkSign.position.set(4.15, -0.04, 6.45);
  sidewalkSign.rotation.y = -0.32;
  const frontLeaf = new THREE.Group();
  frontLeaf.rotation.x = -0.18;
  addBox(frontLeaf, 0.88, 1.18, 0.06, 0, 0.59, 0.14, mats.woodOak, true, true);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.02), mats.sidewalkBoard);
  face.position.set(0, 0.59, 0.175);
  frontLeaf.add(face);
  sidewalkSign.add(frontLeaf);
  const backLeaf = new THREE.Group();
  backLeaf.rotation.x = 0.18;
  addBox(backLeaf, 0.88, 1.18, 0.06, 0, 0.59, -0.14, mats.woodOak, true, true);
  sidewalkSign.add(backLeaf);
  sidewalkSign.visible = false;
  group.add(sidewalkSign);
  decorGroups.set('menu_board_extra', sidewalkSign);

  // 9c. Blooming Window Flower Boxes mounted cleanly under Back & West windows
  const makeFlowerBox = (len: number) => {
    const fb = new THREE.Group();
    addBox(fb, len, 0.24, 0.3, 0, 0, 0, mats.terracotta, true, true);
    addBox(fb, len - 0.08, 0.06, 0.22, 0, 0.12, 0, mats.woodDark, false, true);
    const bushCount = Math.max(4, Math.floor(len / 0.34));
    for (let i = 0; i < bushCount; i++) {
      const bx = -len / 2 + 0.22 + (i / (bushCount - 1)) * (len - 0.44);
      const leaf = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        i % 2 === 0 ? mats.leafBright : mats.leafDeep,
      );
      leaf.position.set(bx, 0.2, (i % 2 === 0 ? 1 : -1) * 0.02);
      fb.add(leaf);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 7, 6),
        i % 3 === 0 ? mats.fabricButter : mats.fabricCoral,
      );
      bloom.position.set(bx + (i % 2 === 0 ? 0.04 : -0.04), 0.31, 0.04);
      fb.add(bloom);
    }
    return fb;
  };
  const flowerBoxes = new THREE.Group();
  const backBox = makeFlowerBox(2.25);
  backBox.position.set(3.8, 1.56, -5.24);
  flowerBoxes.add(backBox);
  const westBox = makeFlowerBox(2.8);
  westBox.rotation.y = Math.PI / 2;
  westBox.position.set(-6.76, 1.54, 2.15);
  flowerBoxes.add(westBox);
  flowerBoxes.visible = false;
  group.add(flowerBoxes);
  decorGroups.set('flower_boxes', flowerBoxes);

  // 9d. Glowing Warm "OPEN" Sign mounted cleanly beside Back Window
  const neonOpen = new THREE.Group();
  neonOpen.position.set(5.85, 2.75, -5.42);
  addBox(neonOpen, 1.12, 0.62, 0.09, 0, 0, 0, mats.woodDark, true, false);
  const neonFace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), mats.neonOpenSign);
  neonFace.position.set(0, 0, 0.052);
  neonOpen.add(neonFace);
  neonOpen.visible = false;
  group.add(neonOpen);
  decorGroups.set('neon_open_sign', neonOpen);

  // ── 10. Expansion Tier 1: Sunny Outdoor Patio Terrace (+2 Patio Tables, +4 Seats) ──
  const patioGroup = new THREE.Group();
  patioGroup.visible = false;

  // Raised timber deck platform outside front wall (top at -0.025, flush & clean)
  addBox(patioGroup, 13.1, 0.05, 3.6, 0.0, -0.05, 7.6, mats.woodLight, false, true);
  // Subtle deck trim border
  addBox(patioGroup, 13.3, 0.04, 3.8, 0.0, -0.06, 7.6, mats.woodDark, false, true);

  // Low timber & planter railing around patio (gap cleanly open at entrance doorX = 1.85)
  addBox(patioGroup, 0.16, 0.56, 3.6, -6.5, 0.26, 7.6, mats.woodOak, true, true);
  addBox(patioGroup, 0.16, 0.56, 3.6, 6.5, 0.26, 7.6, mats.woodOak, true, true);
  // South front rail left & right of walkway
  const patioLeftRailW = (ROOM_BOUNDS.doorX - 1.08) - (-6.5);
  addBox(
    patioGroup,
    patioLeftRailW,
    0.56,
    0.16,
    -6.5 + patioLeftRailW / 2,
    0.26,
    9.32,
    mats.woodOak,
    true,
    true,
  );
  const patioRightRailStart = ROOM_BOUNDS.doorX + 1.08;
  const patioRightRailW = 6.5 - patioRightRailStart;
  addBox(
    patioGroup,
    patioRightRailW,
    0.56,
    0.16,
    patioRightRailStart + patioRightRailW / 2,
    0.26,
    9.32,
    mats.woodOak,
    true,
    true,
  );

  // Cozy patio lantern posts & corner planters
  for (const [px, pz] of [
    [-6.45, 9.25],
    [0.72, 9.25],
    [2.98, 9.25],
    [6.45, 9.25],
  ] as const) {
    addBox(patioGroup, 0.22, 1.55, 0.22, px, 0.76, pz, mats.woodDark);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.lampBulb);
    bulb.position.set(px, 1.62, pz);
    patioGroup.add(bulb);
  }
  const patioPlant = buildPottedPlant(mats, 0.92);
  patioPlant.position.set(5.75, -0.02, 8.55);
  patioGroup.add(patioPlant);

  // Patio dining tables & chairs (Tables 5 & 6)
  PATIO_TABLES.forEach((t, idx) => {
    const tableMesh = buildDiningTable(
      mats,
      idx % 2 === 0 ? mats.fabricButter : mats.fabricCoral,
      t.width,
      t.depth,
    );
    tableMesh.position.set(t.x, -0.02, t.z);
    patioGroup.add(tableMesh);
  });

  PATIO_SEATS.forEach((seat, idx) => {
    const cushionMat = idx < 2 ? mats.fabricButter : mats.fabricCoral;
    const chair = buildChair(mats, cushionMat);
    chair.position.set(seat.seatX, -0.02, seat.seatZ);
    chair.rotation.y = Math.atan2(seat.faceX, seat.faceZ);
    patioGroup.add(chair);

    const anchor = new THREE.Group();
    anchor.position.set(seat.plateX, 0.795, seat.plateZ);
    patioGroup.add(anchor);
    tablePlateAnchors.set(seat.id, anchor);
  });

  group.add(patioGroup);

  // ── 11. Expansion Tier 2: Spacious East Dining Wing (+2 Indoor Tables, +4 Seats) ──
  const eastWingGroup = new THREE.Group();
  eastWingGroup.visible = false;

  // Extended slab & oak floor (X = 7.0 .. 11.0) with 1:1 UV continuity across X = 7.0
  addBox(eastWingGroup, 4.1, 0.24, 11.5, 9.0, -0.14, 0, mats.woodDark, false, true);
  const wingFloorGeo = new THREE.PlaneGeometry(4.0, 11.0);
  const wingUv = wingFloorGeo.attributes.uv;
  for (let i = 0; i < wingUv.count; i++) {
    wingUv.setX(i, 1.0 + wingUv.getX(i) * (4.0 / 14.0));
  }
  wingUv.needsUpdate = true;
  disposables.push(wingFloorGeo);
  const wingFloor = new THREE.Mesh(wingFloorGeo, mats.floorWood);
  wingFloor.rotation.x = -Math.PI / 2;
  wingFloor.position.set(9.0, 0.0, 0);
  wingFloor.receiveShadow = true;
  eastWingGroup.add(wingFloor);

  // Extended Back-North Wall (X = 7.0 .. 11.1)
  addBox(eastWingGroup, 4.05, wallH, wallT, 9.05, wallH / 2, -5.62, mats.wallCream, true, true);
  addBox(eastWingGroup, 3.8, 1.15, 0.08, 8.95, 0.58, -5.45, mats.wallWainscot, false, true);
  addBox(eastWingGroup, 3.8, 0.1, 0.14, 8.95, 1.16, -5.43, mats.woodOak, false, true);
  addBox(eastWingGroup, 4.1, 0.24, 0.36, 9.05, wallH + 0.04, -5.6, mats.woodDark, true, false);

  // Framed sunny window on East Wing back wall
  const eastBackWin = buildFramedWindow(2.2, 1.85, mats);
  eastBackWin.position.set(8.85, 2.65, -5.42);
  eastWingGroup.add(eastBackWin);

  // Extended Front-South cutaway wall (X = 7.26 .. 11.1)
  addBox(eastWingGroup, 3.84, 0.78, wallT, 9.18, 0.39, 5.62, mats.wallCream, true, true);
  addBox(eastWingGroup, 3.88, 0.1, 0.36, 9.18, 0.8, 5.62, mats.woodOak, true, true);

  // Shifted Front-East cutaway wall at X = 10.97 + corner pillars
  addBox(eastWingGroup, wallT, 0.78, 11.4, 10.97, 0.39, 0, mats.wallCream, true, true);
  addBox(eastWingGroup, 0.36, 0.1, 11.48, 10.95, 0.8, 0, mats.woodOak, true, true);
  for (const [px, pz] of [
    [10.95, -5.6],
    [10.95, 5.6],
  ]) {
    addBox(
      eastWingGroup,
      0.44,
      pz < 0 ? wallH + 0.16 : 1.02,
      0.44,
      px,
      pz < 0 ? (wallH + 0.16) / 2 : 0.51,
      pz,
      mats.woodDark,
    );
  }

  // Cozy SE Wing potted plant & woven accent rug
  const wingPlant = buildPottedPlant(mats, 1.05);
  wingPlant.position.set(9.85, 0, 4.45);
  eastWingGroup.add(wingPlant);

  const wingRug = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 6.2), mats.rugWoven);
  wingRug.rotation.x = -Math.PI / 2;
  wingRug.position.set(8.65, 0.028, 0.75);
  wingRug.receiveShadow = true;
  eastWingGroup.add(wingRug);

  // East Wing Tables 7 & 8 + chairs + anchors
  EAST_WING_TABLES.forEach((t, idx) => {
    const tableMesh = buildDiningTable(
      mats,
      idx % 2 === 0 ? mats.fabricSky : mats.fabricSage,
      t.width,
      t.depth,
    );
    tableMesh.position.set(t.x, 0, t.z);
    eastWingGroup.add(tableMesh);
  });

  EAST_WING_SEATS.forEach((seat, idx) => {
    const cushionMat = idx < 2 ? mats.fabricSky : mats.fabricSage;
    const chair = buildChair(mats, cushionMat);
    chair.position.set(seat.seatX, 0, seat.seatZ);
    chair.rotation.y = Math.atan2(seat.faceX, seat.faceZ);
    eastWingGroup.add(chair);

    const anchor = new THREE.Group();
    anchor.position.set(seat.plateX, 0.815, seat.plateZ);
    eastWingGroup.add(anchor);
    tablePlateAnchors.set(seat.id, anchor);
  });

  group.add(eastWingGroup);

  return {
    group,
    stationVisuals,
    doorLeft,
    doorRight,
    lampBulbs,
    tablePlateAnchors,
    decorGroups,
    patioGroup,
    eastWingGroup,
    eastDefaultWallGroup,
    eastBlockedTreesGroup,
    disposables,
  };
}
