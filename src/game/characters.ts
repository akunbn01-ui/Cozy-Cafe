import * as THREE from 'three';
import type { CafeMaterials } from './materials';
import type { ItemKind, MenuId } from './types';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'eat'
  | 'cook'
  | 'interact';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  carrySocket: THREE.Group;
  shadow: THREE.Mesh;
  heldMesh: THREE.Group | null;
  heldKind: ItemKind | null;
  animTime: number;
  actionTimer: number;
  actionKind: 'pickup' | 'place' | 'cook' | 'serve' | null;
  updateAnimation: (
    dt: number,
    state: CharacterAnimState,
    carrying: boolean,
    moveSpeedRatio: number,
  ) => void;
  setHeldVisual: (kind: ItemKind | null, mats: CafeMaterials) => void;
}

interface CharacterStyle {
  skin: number;
  hair: number;
  hairStyle: 'bun' | 'short' | 'bob' | 'curly' | 'ponytail' | 'parted';
  shirt: number;
  pants: number;
  shoes: number;
  apron?: boolean;
  apronColor?: number;
  scaleY?: number;
  scaleXZ?: number;
  glasses?: boolean;
  beret?: number;
  scarf?: number;
  blush?: number;
}

export const BARISTA_STYLE: CharacterStyle = {
  skin: 0xf4c7a3,
  hair: 0x5c3620,
  hairStyle: 'bun',
  shirt: 0xfff5e4,
  pants: 0x4b5c6b,
  shoes: 0x6b3f24,
  apron: true,
  apronColor: 0x4f7f56,
  scaleY: 1.0,
  scaleXZ: 1.0,
  blush: 0xeb8d7d,
};

export const BUSSER_STYLE: CharacterStyle = {
  skin: 0xe6b48e,
  hair: 0x2b211a,
  hairStyle: 'short',
  shirt: 0xeef5fa,
  pants: 0x3b4d5e,
  shoes: 0x4a3322,
  apron: true,
  apronColor: 0x4d8fb8,
  scaleY: 0.96,
  scaleXZ: 0.96,
  blush: 0xd98070,
};

export const BARISTA_HELPER_STYLE: CharacterStyle = {
  skin: 0xf2c8a4,
  hair: 0x7c4625,
  hairStyle: 'ponytail',
  shirt: 0xfaf0df,
  pants: 0x4a3b2e,
  shoes: 0x59341e,
  apron: true,
  apronColor: 0x8e5e3c,
  scaleY: 0.98,
  scaleXZ: 0.97,
  glasses: true,
  blush: 0xe68d7d,
};

export const CUSTOMER_STYLES: CharacterStyle[] = [
  {
    skin: 0xf2bfa0,
    hair: 0x2c221e,
    hairStyle: 'bob',
    shirt: 0xe46c55,
    pants: 0x44576c,
    shoes: 0xfff3de,
    scaleY: 0.97,
    scaleXZ: 0.97,
    blush: 0xe68478,
  },
  {
    skin: 0xd99b72,
    hair: 0x1e1714,
    hairStyle: 'short',
    shirt: 0x5b9bc4,
    pants: 0x4a3f35,
    shoes: 0x3b2d23,
    scaleY: 1.04,
    scaleXZ: 1.02,
    glasses: true,
    blush: 0xc9765c,
  },
  {
    skin: 0xf7d2b6,
    hair: 0xd17e3c,
    hairStyle: 'ponytail',
    shirt: 0xf1be4c,
    pants: 0x566c55,
    shoes: 0x7d4c2c,
    scaleY: 0.96,
    scaleXZ: 0.95,
    blush: 0xed9284,
  },
  {
    skin: 0xa66e4e,
    hair: 0x241a16,
    hairStyle: 'curly',
    shirt: 0x6fa173,
    pants: 0x3f4754,
    shoes: 0xe8d9c0,
    scaleY: 1.03,
    scaleXZ: 1.0,
    blush: 0x9b5a42,
  },
  {
    skin: 0xeec4a8,
    hair: 0x7a4b2b,
    hairStyle: 'parted',
    shirt: 0x9b7ab8,
    pants: 0x3e4c5c,
    shoes: 0x523424,
    scaleY: 0.99,
    scaleXZ: 0.98,
    blush: 0xe68a7c,
  },
];

export const CRITIC_STYLE: CharacterStyle = {
  skin: 0xf1c7a6,
  hair: 0x3b2c26,
  hairStyle: 'bob',
  shirt: 0x2e313d,
  pants: 0x252833,
  shoes: 0x5c3620,
  scaleY: 1.04,
  scaleXZ: 0.99,
  glasses: true,
  beret: 0x8d2b44,
  scarf: 0xf3c34d,
  blush: 0xe38a7c,
};

// Shared low-poly helper materials cache per style
function stdMat(color: number, roughness = 0.72, metalness = 0.02): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * Builds a stylized organic steak mesh group using extruded rounded contour + fat rim.
 */
export function buildSteakMesh(
  mats: CafeMaterials,
  stage: 'raw' | 'cooked' | 'burnt',
  withGarnish = false,
): THREE.Group {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-0.18, -0.08);
  shape.bezierCurveTo(-0.22, 0.06, -0.1, 0.16, 0.05, 0.14);
  shape.bezierCurveTo(0.2, 0.13, 0.24, 0.0, 0.19, -0.11);
  shape.bezierCurveTo(0.14, -0.18, -0.04, -0.16, -0.18, -0.08);

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 10,
  });
  extrudeGeo.rotateX(Math.PI / 2);
  extrudeGeo.center();

  const meatMat =
    stage === 'raw' ? mats.steakRaw : stage === 'cooked' ? mats.steakCooked : mats.steakBurnt;

  const body = new THREE.Mesh(extrudeGeo, meatMat);
  body.position.y = 0.04;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Subtle fat trim band along outer edge (raw & cooked)
  if (stage !== 'burnt') {
    const trimGeo = new THREE.TorusGeometry(0.16, 0.016, 6, 16, Math.PI * 1.15);
    trimGeo.rotateX(Math.PI / 2);
    const trim = new THREE.Mesh(
      trimGeo,
      stage === 'raw' ? mats.steakFat : mats.butterPat,
    );
    trim.scale.set(1.12, 0.85, 0.86);
    trim.position.set(0.01, 0.046, 0.0);
    g.add(trim);
  }

  // Marbling for raw OR grill sear lines for cooked
  if (stage === 'raw') {
    const marbleGeo = new THREE.BoxGeometry(0.09, 0.008, 0.016);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(marbleGeo, mats.steakFat);
      m.position.set(-0.07 + i * 0.065, 0.088, -0.02 + (i % 2) * 0.045);
      m.rotation.y = 0.55 - i * 0.18;
      g.add(m);
    }
  } else if (stage === 'cooked') {
    const searGeo = new THREE.BoxGeometry(0.24, 0.01, 0.018);
    for (let i = -1; i <= 1; i++) {
      const s = new THREE.Mesh(searGeo, mats.steakChar);
      s.position.set(0, 0.088, i * 0.065);
      s.rotation.y = 0.35;
      g.add(s);
    }
  }

  // Seasoned garlic butter raw steak garnish (herbs + golden butter pat)
  if (stage === 'raw' && withGarnish) {
    const butter = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.085), mats.butterPat);
    butter.position.set(0.0, 0.1, 0.0);
    butter.rotation.y = 0.5;
    g.add(butter);

    const herbGeo = new THREE.DodecahedronGeometry(0.025, 0);
    for (const [hx, hz] of [[-0.08, 0.04], [0.09, -0.04], [-0.04, -0.06], [0.06, 0.06]]) {
      const h = new THREE.Mesh(herbGeo, mats.herbGarnish);
      h.position.set(hx, 0.096, hz);
      g.add(h);
    }
  }

  // Plated garnish: melting golden herb butter pat + fresh rosemary/parsley leaves
  if (withGarnish && stage === 'cooked') {
    const butter = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.036, 0.095), mats.butterPat);
    butter.position.set(0.01, 0.108, -0.01);
    butter.rotation.y = 0.4;
    g.add(butter);

    const leafGeo = new THREE.ConeGeometry(0.034, 0.085, 5);
    leafGeo.rotateZ(Math.PI / 2.2);
    const l1 = new THREE.Mesh(leafGeo, mats.herbGarnish);
    l1.position.set(0.11, 0.096, 0.05);
    l1.rotation.y = 0.6;
    g.add(l1);
    const l2 = new THREE.Mesh(leafGeo, mats.herbGarnish);
    l2.position.set(0.1, 0.096, -0.05);
    l2.rotation.y = -0.8;
    g.add(l2);
    const l3 = new THREE.Mesh(leafGeo, mats.herbGarnish);
    l3.position.set(-0.08, 0.096, 0.06);
    l3.rotation.y = 2.1;
    g.add(l3);
  }

  return g;
}

/**
 * Stylized cozy ceramic House Latte cup on a matching saucer with creamy foam art.
 */
export function buildLatteMesh(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();

  // Saucer
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.14, 0.032, 16),
    mats.ceramicCream,
  );
  saucer.position.y = 0.016;
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  g.add(saucer);

  // Cup body
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.1, 0.19, 14),
    mats.ceramicCream,
  );
  cup.position.y = 0.125;
  cup.castShadow = true;
  cup.receiveShadow = true;
  g.add(cup);

  // Sage accent band around cup
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.121, 0.112, 0.055, 14),
    mats.ceramicSage,
  );
  band.position.y = 0.115;
  g.add(band);

  // Handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.016, 6, 12, Math.PI * 1.15),
    mats.ceramicCream,
  );
  handle.position.set(0.12, 0.125, 0);
  handle.rotation.z = -Math.PI * 0.55;
  g.add(handle);

  // Rich espresso + creamy milk foam top
  const coffeeTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.112, 0.02, 14),
    stdMat(0x6b3e22, 0.35, 0.05),
  );
  coffeeTop.position.y = 0.214;
  g.add(coffeeTop);

  // Latte foam heart/dot
  const foam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.014, 12),
    stdMat(0xf9efe1, 0.72, 0.0),
  );
  foam.position.set(0, 0.222, 0);
  g.add(foam);

  return g;
}

export function buildPlateMesh(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.22, 0.025),
    new THREE.Vector2(0.29, 0.055),
    new THREE.Vector2(0.275, 0.065),
    new THREE.Vector2(0.20, 0.035),
    new THREE.Vector2(0, 0.03),
  ];
  const plateGeo = new THREE.LatheGeometry(profile, 20);
  const plate = new THREE.Mesh(plateGeo, mats.ceramicCream);
  plate.castShadow = true;
  plate.receiveShadow = true;
  g.add(plate);

  // Subtle sage decorative rim stripe
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.008, 6, 20),
    mats.ceramicSage,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.055;
  g.add(rim);

  return g;
}

export function buildBerryCakeMesh(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();
  const plate = buildPlateMesh(mats);
  plate.scale.setScalar(0.95);
  g.add(plate);

  // Sponge layer
  const sponge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.165, 0.11, 16),
    stdMat(0xf4d299, 0.72, 0.0),
  );
  sponge.position.y = 0.095;
  sponge.castShadow = true;
  g.add(sponge);

  // Berry cream filling stripe
  const jam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.164, 0.164, 0.026, 16),
    stdMat(0xc95a87, 0.35, 0.05),
  );
  jam.position.y = 0.1;
  g.add(jam);

  // Whipped cream frosting cap
  const icing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162, 0.168, 0.055, 16),
    stdMat(0xfff5ec, 0.65, 0.0),
  );
  icing.position.y = 0.168;
  icing.castShadow = true;
  g.add(icing);

  // Top berries (2 strawberries + 1 blueberry)
  const berryMat = stdMat(0xc8375a, 0.32, 0.04);
  const blueMat = stdMat(0x4b4e8f, 0.36, 0.05);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), berryMat);
  b1.position.set(-0.045, 0.22, 0.02);
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), berryMat);
  b2.position.set(0.052, 0.215, -0.02);
  g.add(b2);
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), blueMat);
  b3.position.set(0.0, 0.215, 0.055);
  g.add(b3);

  // Mint leaf garnish
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 5), mats.herbGarnish);
  leaf.rotation.z = Math.PI / 2.3;
  leaf.position.set(0.03, 0.23, 0.04);
  g.add(leaf);

  return g;
}

export function buildDirtyPlateMesh(mats: CafeMaterials): THREE.Group {
  const g = buildPlateMesh(mats);
  const smudgeMat = stdMat(0x8e6b4a, 0.5, 0.04);
  const crumbMat = stdMat(0x5b3c25, 0.85, 0.0);

  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.012, 10), smudgeMat);
  s1.position.set(-0.03, 0.036, 0.02);
  g.add(s1);
  const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.012, 8), smudgeMat);
  s2.position.set(0.07, 0.036, -0.04);
  g.add(s2);

  for (const [cx, cz] of [[-0.08, -0.05], [0.05, 0.06], [0.01, -0.09]]) {
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.024, 0), crumbMat);
    c.position.set(cx, 0.048, cz);
    g.add(c);
  }

  return g;
}

export function buildItemMesh(kind: ItemKind, mats: CafeMaterials): THREE.Group {
  switch (kind) {
    case 'raw_steak':
      return buildSteakMesh(mats, 'raw', false);
    case 'seasoned_steak':
      return buildSteakMesh(mats, 'raw', true);
    case 'cooked_steak':
      return buildSteakMesh(mats, 'cooked', false);
    case 'cooked_garlic_steak':
      return buildSteakMesh(mats, 'cooked', true);
    case 'burnt_steak':
      return buildSteakMesh(mats, 'burnt', false);
    case 'empty_plate':
      return buildPlateMesh(mats);
    case 'dirty_plate':
      return buildDirtyPlateMesh(mats);
    case 'house_latte':
      return buildLatteMesh(mats);
    case 'berry_cake':
      return buildBerryCakeMesh(mats);
    case 'plated_steak': {
      const g = buildPlateMesh(mats);
      const steak = buildSteakMesh(mats, 'cooked', false);
      steak.scale.setScalar(0.88);
      steak.position.y = 0.032;
      g.add(steak);
      return g;
    }
    case 'plated_garlic_steak': {
      const g = buildPlateMesh(mats);
      const steak = buildSteakMesh(mats, 'cooked', true);
      steak.scale.setScalar(0.92);
      steak.position.y = 0.034;
      g.add(steak);
      return g;
    }
    case 'plated_burnt': {
      const g = buildPlateMesh(mats);
      const steak = buildSteakMesh(mats, 'burnt', false);
      steak.scale.setScalar(0.86);
      steak.position.y = 0.03;
      g.add(steak);
      return g;
    }
  }
}

function addHairGeometry(
  head: THREE.Group,
  hairMat: THREE.MeshStandardMaterial,
  style: CharacterStyle['hairStyle'],
): void {
  // Base sculpted cap slightly offset backward so face is clean and open
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  cap.position.set(0, 0.028, -0.022);
  cap.rotation.x = -0.18;
  cap.castShadow = true;
  head.add(cap);

  // Back hair cushion
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), hairMat);
  back.position.set(0, -0.02, -0.09);
  back.scale.set(1.06, 0.96, 0.85);
  back.castShadow = true;
  head.add(back);

  // Front bangs / framing sections (multi-section hair, never a single sphere!)
  const bangLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 8), hairMat);
  bangLeft.position.set(-0.145, 0.09, 0.145);
  bangLeft.rotation.set(0.28, 0.25, 0.72);
  head.add(bangLeft);

  const bangRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 6, 8), hairMat);
  bangRight.position.set(0.14, 0.105, 0.148);
  bangRight.rotation.set(0.28, -0.22, -0.68);
  head.add(bangRight);

  const sideLockL = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.13, 5, 8), hairMat);
  sideLockL.position.set(-0.215, -0.01, 0.03);
  sideLockL.rotation.z = 0.08;
  head.add(sideLockL);

  const sideLockR = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.13, 5, 8), hairMat);
  sideLockR.position.set(0.215, -0.01, 0.03);
  sideLockR.rotation.z = -0.08;
  head.add(sideLockR);

  if (style === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hairMat);
    bun.position.set(0, 0.17, -0.19);
    bun.castShadow = true;
    head.add(bun);

    // Cute cream hair tie
    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.018, 6, 12),
      stdMat(0xe46c55, 0.7),
    );
    tie.position.set(0, 0.14, -0.145);
    tie.rotation.x = Math.PI * 0.3;
    head.add(tie);
  } else if (style === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), hairMat);
    tail.position.set(0, -0.02, -0.26);
    tail.rotation.x = 0.48;
    tail.castShadow = true;
    head.add(tail);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.058, 0.016, 6, 12),
      stdMat(0xf6cf65, 0.6),
    );
    band.position.set(0, 0.065, -0.21);
    band.rotation.x = 0.5;
    head.add(band);
  } else if (style === 'bob') {
    const flareL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 10), hairMat);
    flareL.position.set(-0.2, -0.075, -0.02);
    flareL.rotation.z = 0.12;
    head.add(flareL);
    const flareR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 10), hairMat);
    flareR.position.set(0.2, -0.075, -0.02);
    flareR.rotation.z = -0.12;
    head.add(flareR);
  } else if (style === 'curly') {
    const puffs = [
      [-0.14, 0.18, 0.04, 0.105],
      [0.0, 0.23, 0.02, 0.115],
      [0.14, 0.18, 0.04, 0.105],
      [-0.18, 0.08, -0.11, 0.10],
      [0.18, 0.08, -0.11, 0.10],
      [0.0, 0.15, -0.16, 0.11],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), hairMat);
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      head.add(puff);
    }
  } else if (style === 'short' || style === 'parted') {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.15, 6, 8), hairMat);
    tuft.position.set(-0.04, 0.215, 0.08);
    tuft.rotation.set(0.3, 0.1, 1.15);
    head.add(tuft);
  }
}

export function createCharacterRig(
  style: CharacterStyle,
  mats: CafeMaterials,
  isPlayer = false,
): CharacterRig {
  const root = new THREE.Group();
  const bodyScale = new THREE.Group();
  bodyScale.scale.set(style.scaleXZ ?? 1, style.scaleY ?? 1, style.scaleXZ ?? 1);
  root.add(bodyScale);

  // Soft contact shadow disc directly beneath feet
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.038;
  root.add(shadow);

  const skinMat = stdMat(style.skin, 0.62, 0.0);
  const hairMat = stdMat(style.hair, 0.72, 0.04);
  const shirtMat = stdMat(style.shirt, 0.84, 0.0);
  const pantsMat = stdMat(style.pants, 0.88, 0.0);
  const shoeMat = stdMat(style.shoes, 0.64, 0.04);
  const eyeMat = stdMat(0x1f1916, 0.2, 0.08);
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = stdMat(style.blush ?? 0xeb8d7d, 0.9, 0.0);
  const mouthMat = stdMat(0xb65e50, 0.65, 0.0);

  // Hips pivot (at ~0.58m height)
  const hips = new THREE.Group();
  hips.position.y = 0.58;
  bodyScale.add(hips);

  // Pelvis / Shorts band
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.08, 6, 12), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 0.78, 0.86);
  pelvis.position.y = 0.01;
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Legs
  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.115, -0.02, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 10), pantsMat);
    leg.position.y = -0.24;
    leg.castShadow = true;
    pivot.add(leg);

    // Distinct rounded shoe with slight toe protrusion
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.22), shoeMat);
    shoe.position.set(0, -0.51, 0.045);
    shoe.castShadow = true;
    pivot.add(shoe);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), shoeMat);
    toeCap.scale.set(1, 0.68, 1.0);
    toeCap.position.set(0, -0.51, 0.145);
    pivot.add(toeCap);

    // Sole accent
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.028, 0.23),
      stdMat(0xf5ece0, 0.8),
    );
    sole.position.set(0, -0.548, 0.048);
    pivot.add(sole);

    hips.add(pivot);
    return pivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.26, 8, 14), shirtMat);
  chest.scale.set(1.06, 1.0, 0.82);
  chest.position.y = 0.26;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Shirt collar detail
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.024, 6, 14),
    isPlayer ? stdMat(0xe46c55, 0.72) : stdMat(0xffffff, 0.8),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.455, 0.01);
  torso.add(collar);

  // Cozy barista apron with separate raised geometry & pocket
  if (style.apron) {
    const apronMat = stdMat(style.apronColor ?? 0x4f7f56, 0.82);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.036), apronMat);
    bib.position.set(0, 0.3, 0.145);
    bib.castShadow = true;
    torso.add(bib);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.235, 0.32, 12), apronMat);
    skirt.scale.set(1.05, 1.0, 0.88);
    skirt.position.set(0, 0.04, 0.01);
    skirt.castShadow = true;
    torso.add(skirt);

    const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.02, 6, 16), apronMat);
    waistBand.rotation.x = Math.PI / 2;
    waistBand.scale.set(1.05, 0.88, 1);
    waistBand.position.set(0, 0.175, 0.008);
    torso.add(waistBand);

    // Front pocket + brass name tag
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.095, 0.02),
      stdMat(0x3f6b46, 0.86),
    );
    pocket.position.set(0, 0.06, 0.185);
    torso.add(pocket);

    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.025), apronMat);
    strapL.position.set(-0.09, 0.42, 0.115);
    strapL.rotation.x = -0.45;
    torso.add(strapL);

    const strapR = strapL.clone();
    strapR.position.x = 0.09;
    torso.add(strapR);

    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.03, 0.012), mats.brass);
    tag.position.set(0.06, 0.34, 0.168);
    torso.add(tag);

    // Little apron bow at back
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), apronMat);
    bow.scale.set(1.5, 0.7, 0.65);
    bow.position.set(0, 0.17, -0.18);
    torso.add(bow);
  }

  // Arms with sleeves & hands
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.245, 0.405, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.11, 6, 10), shirtMat);
    sleeve.position.y = -0.075;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 6, 10), skinMat);
    forearm.position.y = -0.23;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), skinMat);
    hand.position.y = -0.35;
    hand.castShadow = true;
    pivot.add(hand);

    torso.add(pivot);
    return pivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);

  // Carry socket attached neatly in front of torso hands
  const carrySocket = new THREE.Group();
  carrySocket.position.set(0, 0.27, 0.42);
  torso.add(carrySocket);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.12, 10), skinMat);
  neck.position.y = 0.5;
  torso.add(neck);

  // Head group (appealing slightly stylized larger proportions for isometric readability)
  const head = new THREE.Group();
  head.position.y = 0.73;
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.228, 18, 16), skinMat);
  cranium.scale.set(1.03, 1.0, 0.96);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.048, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.225, -0.01, -0.01);
  earL.scale.set(0.55, 0.9, 0.75);
  head.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.225;
  head.add(earR);

  // Expressive Eyes with catchlight specular dot
  for (const sx of [-0.078, 0.078]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
    eye.scale.set(0.85, 1.25, 0.65);
    eye.position.set(sx, 0.015, 0.205);
    head.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), eyeHighlightMat);
    glint.position.set(sx + 0.01, 0.028, 0.22);
    head.add(glint);

    // Eyebrows
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.015), hairMat);
    brow.position.set(sx, 0.076, 0.203);
    brow.rotation.z = sx < 0 ? 0.08 : -0.08;
    head.add(brow);

    // Warm cheek blush
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), blushMat);
    cheek.scale.set(1.25, 0.55, 0.35);
    cheek.position.set(sx * 1.65, -0.042, 0.184);
    head.add(cheek);
  }

  // Cute sculpted nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skinMat);
  nose.scale.set(0.9, 0.85, 1.15);
  nose.position.set(0, -0.025, 0.226);
  head.add(nose);

  // Friendly smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.0085, 6, 12, Math.PI),
    mouthMat,
  );
  smile.position.set(0, -0.072, 0.2);
  smile.rotation.z = Math.PI;
  smile.rotation.x = 0.25;
  head.add(smile);

  // Optional glasses on one NPC archetype for extra variety
  if (style.glasses) {
    const frameMat = stdMat(0x3a2a1e, 0.4, 0.5);
    for (const sx of [-0.078, 0.078]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 6, 14), frameMat);
      rim.position.set(sx, 0.015, 0.222);
      head.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.008), frameMat);
    bridge.position.set(0, 0.022, 0.224);
    head.add(bridge);
  }

  // Multi-section 3D hair
  addHairGeometry(head, hairMat, style.hairStyle);

  // Optional critic beret & golden scarf for unmistakable VIP silhouette
  if (style.scarf !== undefined) {
    const scarfMat = stdMat(style.scarf, 0.72, 0.08);
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 7, 16), scarfMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.48, 0.01);
    torso.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.025), scarfMat);
    tail.position.set(0.08, 0.36, 0.145);
    tail.rotation.z = -0.18;
    torso.add(tail);
  }
  if (style.beret !== undefined) {
    const beretMat = stdMat(style.beret, 0.78, 0.02);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 16), beretMat);
    rim.position.set(0, 0.185, -0.01);
    rim.rotation.z = -0.16;
    head.add(rim);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 10), beretMat);
    puff.scale.set(1.05, 0.42, 1.02);
    puff.position.set(0.03, 0.245, -0.01);
    puff.rotation.z = -0.2;
    puff.castShadow = true;
    head.add(puff);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.brass);
    pin.position.set(0.02, 0.34, -0.01);
    head.add(pin);
  }

  // Cute cafe barista cap / visor for the player so player silhouette pops instantly!
  if (isPlayer) {
    const capBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.23, 0.08, 16),
      stdMat(0xe46c55, 0.72),
    );
    capBand.position.set(0, 0.175, -0.01);
    capBand.rotation.x = -0.14;
    head.add(capBand);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.028, 0.15),
      stdMat(0xd45b44, 0.72),
    );
    visor.position.set(0, 0.145, 0.185);
    visor.rotation.x = 0.12;
    head.add(visor);
  }

  const rig: CharacterRig = {
    root,
    hips,
    torso,
    head,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    carrySocket,
    shadow,
    heldMesh: null,
    heldKind: null,
    animTime: Math.random() * 6,
    actionTimer: 0,
    actionKind: null,
    setHeldVisual(kind, m) {
      if (rig.heldKind === kind) return;
      if (rig.heldMesh) {
        carrySocket.remove(rig.heldMesh);
        rig.heldMesh = null;
      }
      rig.heldKind = kind;
      if (kind) {
        const mesh = buildItemMesh(kind, m);
        mesh.scale.setScalar(1.08);
        carrySocket.add(mesh);
        rig.heldMesh = mesh;
      }
    },
    updateAnimation(dt, state, carrying, moveSpeedRatio) {
      rig.animTime += dt;
      if (rig.actionTimer > 0) {
        rig.actionTimer = Math.max(0, rig.actionTimer - dt);
      }

      const t = rig.animTime;
      const damp = 1 - Math.exp(-14 * dt);

      let targetHipsY = 0.58;
      let targetTorsoX = 0;
      let targetTorsoZ = 0;
      let targetHeadX = 0;
      let targetHeadY = 0;
      let targetLegL = 0;
      let targetLegR = 0;
      let targetArmLX = 0;
      let targetArmRX = 0;
      let targetArmLZ = 0.12;
      let targetArmRZ = -0.12;

      if (state === 'walk' || state === 'run') {
        const freq = state === 'run' ? 14.5 : 10.5;
        const amp = state === 'run' ? 0.72 : 0.52 * Math.max(0.4, moveSpeedRatio);
        const phase = t * freq;
        targetLegL = Math.sin(phase) * amp;
        targetLegR = -Math.sin(phase) * amp;
        targetHipsY = 0.58 + Math.abs(Math.cos(phase)) * (state === 'run' ? 0.055 : 0.032);
        targetTorsoX = state === 'run' ? 0.14 : 0.07;
        targetTorsoZ = Math.sin(phase) * 0.04;
        if (!carrying) {
          targetArmLX = -Math.sin(phase) * amp * 0.75;
          targetArmRX = Math.sin(phase) * amp * 0.75;
        }
      } else if (state === 'sit' || state === 'eat') {
        targetHipsY = 0.44;
        targetLegL = -Math.PI * 0.46;
        targetLegR = -Math.PI * 0.46;
        targetTorsoX = Math.sin(t * 2.1) * 0.025;
        targetHeadX = state === 'eat' ? 0.18 + Math.sin(t * 6.5) * 0.09 : Math.sin(t * 1.3) * 0.04;
        targetHeadY = state === 'sit' ? Math.sin(t * 0.9) * 0.16 : 0;
        if (state === 'eat') {
          targetArmRX = -1.15 + Math.sin(t * 6.5) * 0.42;
          targetArmRZ = 0.25;
          targetArmLX = -0.65;
          targetArmLZ = -0.22;
        } else {
          targetArmLX = -0.52;
          targetArmRX = -0.52;
          targetArmLZ = -0.18;
          targetArmRZ = 0.18;
        }
      } else if (state === 'cook') {
        targetHipsY = 0.58 + Math.sin(t * 8) * 0.015;
        targetTorsoX = 0.16;
        targetArmRX = -1.1 + Math.sin(t * 12) * 0.22;
        targetArmLX = -0.85;
      } else {
        // Gentle idle breathing
        targetHipsY = 0.58 + Math.sin(t * 2.4) * 0.012;
        targetTorsoX = Math.sin(t * 2.4) * 0.015;
        targetHeadY = Math.sin(t * 1.1) * 0.06;
        targetArmLZ = 0.12 + Math.sin(t * 2.4) * 0.02;
        targetArmRZ = -0.12 - Math.sin(t * 2.4) * 0.02;
      }

      if (carrying) {
        targetArmLX = -1.05;
        targetArmRX = -1.05;
        targetArmLZ = -0.16;
        targetArmRZ = 0.16;
      }

      if (rig.actionTimer > 0 && rig.actionKind) {
        const pulse = Math.sin((rig.actionTimer / 0.28) * Math.PI);
        if (rig.actionKind === 'pickup' || rig.actionKind === 'place' || rig.actionKind === 'serve') {
          targetTorsoX += 0.22 * pulse;
          targetArmLX = -1.15;
          targetArmRX = -1.15;
        }
      }

      hips.position.y += (targetHipsY - hips.position.y) * damp;
      torso.rotation.x += (targetTorsoX - torso.rotation.x) * damp;
      torso.rotation.z += (targetTorsoZ - torso.rotation.z) * damp;
      head.rotation.x += (targetHeadX - head.rotation.x) * damp;
      head.rotation.y += (targetHeadY - head.rotation.y) * damp;
      leftLegPivot.rotation.x += (targetLegL - leftLegPivot.rotation.x) * damp;
      rightLegPivot.rotation.x += (targetLegR - rightLegPivot.rotation.x) * damp;
      leftArmPivot.rotation.x += (targetArmLX - leftArmPivot.rotation.x) * damp;
      rightArmPivot.rotation.x += (targetArmRX - rightArmPivot.rotation.x) * damp;
      leftArmPivot.rotation.z += (targetArmLZ - leftArmPivot.rotation.z) * damp;
      rightArmPivot.rotation.z += (targetArmRZ - rightArmPivot.rotation.z) * damp;
    },
  };

  return rig;
}

/**
 * Builds a cute 3D order speech bubble floating above a waiting/ordering customer.
 */
export function buildOrderBubble(mats: CafeMaterials, orderItem: MenuId = 'fried_steak'): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18),
    mats.ceramicCream,
  );
  disc.rotation.x = Math.PI / 2;
  g.add(disc);

  const ringMat =
    orderItem === 'house_latte'
      ? mats.copper
      : orderItem === 'garlic_steak'
        ? mats.brass
        : orderItem === 'berry_cake'
          ? stdMat(0xc95a87, 0.4, 0.06)
          : mats.fabricCoral;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.034, 6, 18), ringMat);
  g.add(ring);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), mats.ceramicCream);
  tail.rotation.z = Math.PI;
  tail.position.set(0, -0.36, 0);
  g.add(tail);

  if (orderItem === 'house_latte') {
    const miniCup = buildLatteMesh(mats);
    miniCup.scale.setScalar(1.05);
    miniCup.position.set(0, -0.1, 0.08);
    miniCup.rotation.x = 0.35;
    g.add(miniCup);
  } else if (orderItem === 'berry_cake') {
    const miniCake = buildBerryCakeMesh(mats);
    miniCake.scale.setScalar(1.0);
    miniCake.position.set(0, -0.09, 0.07);
    miniCake.rotation.x = 0.4;
    g.add(miniCake);
  } else {
    const miniSteak = buildSteakMesh(mats, 'cooked', orderItem === 'garlic_steak');
    miniSteak.scale.setScalar(0.95);
    miniSteak.rotation.x = Math.PI / 2;
    miniSteak.position.set(0, 0.0, 0.03);
    g.add(miniSteak);
  }

  return g;
}
