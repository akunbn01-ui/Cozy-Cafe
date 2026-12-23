import * as THREE from 'three';
import { createCharacterRig, CUSTOMER_STYLES, type CharacterRig } from './characters';
import type { CafeMaterials } from './materials';
import { ROOM_BOUNDS } from './types';

interface MovingVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
  pauseTimer: number;
  pauseInterval: number;
}

interface SidewalkStroller {
  rig: CharacterRig;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
  pauseTimer: number;
  hasPausedThisPass: boolean;
  pauseStopX: number;
}

export interface CityEnvironment {
  group: THREE.Group;
  updateCityLife: (dt: number) => void;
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
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function buildStreetLamp(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();
  // Cast-iron plinth & slender pole
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), mats.castIron);
  base.position.y = 0.21;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.75, 8), mats.castIron);
  pole.position.y = 1.78;
  pole.castShadow = true;
  g.add(pole);

  // Curved bracket neck
  addBox(g, 0.07, 0.07, 0.48, 0, 3.12, 0.2, mats.castIron);

  // Cozy lantern housing + warm glowing glass core
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), mats.castIron);
  cap.position.set(0, 3.22, 0.42);
  g.add(cap);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.26, 6), mats.headlightWarm);
  lantern.position.set(0, 3.04, 0.42);
  g.add(lantern);

  return g;
}

function buildParkBench(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();
  // Iron legs
  for (const lx of [-0.72, 0.72]) {
    addBox(g, 0.09, 0.44, 0.56, lx, 0.22, 0, mats.castIron);
    addBox(g, 0.08, 0.48, 0.08, lx, 0.64, -0.24, mats.castIron);
  }
  // Wooden seat & backrest slats
  addBox(g, 1.75, 0.07, 0.22, 0, 0.44, 0.14, mats.woodOak);
  addBox(g, 1.75, 0.07, 0.22, 0, 0.44, -0.1, mats.woodOak);
  addBox(g, 1.75, 0.14, 0.06, 0, 0.66, -0.22, mats.woodLight);
  addBox(g, 1.75, 0.14, 0.06, 0, 0.84, -0.22, mats.woodLight);
  return g;
}

function buildMailbox(mats: CafeMaterials): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.85, 8), mats.castIron);
  post.position.y = 0.425;
  post.castShadow = true;
  g.add(post);
  addBox(g, 0.42, 0.46, 0.34, 0, 1.02, 0, mats.carBodyCoral);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 10, 1, false, 0, Math.PI), mats.carBodyCoral);
  top.rotation.z = Math.PI / 2;
  top.position.set(0, 1.25, 0);
  g.add(top);
  addBox(g, 0.28, 0.05, 0.03, 0, 1.08, 0.175, mats.castIron, false, false);
  return g;
}

function buildNeighborhoodBuilding(
  mats: CafeMaterials,
  opts: {
    w: number;
    h: number;
    d: number;
    bodyMat: THREE.Material;
    roofMat: THREE.Material;
    awningPrimary: THREE.Material;
    awningSecondary: THREE.Material;
    trimMat: THREE.Material;
    facing?: 'south' | 'east';
  },
): THREE.Group {
  const g = new THREE.Group();
  const { w, h, d, bodyMat, roofMat, awningPrimary, awningSecondary, trimMat } = opts;

  // Stone foundation plinth
  addBox(g, w + 0.18, 0.32, d + 0.18, 0, 0.16, 0, mats.sidewalkConcrete);
  // Main plaster / brick massing
  addBox(g, w, h, d, 0, 0.32 + h / 2, 0, bodyMat);
  // Roof cornice trim
  addBox(g, w + 0.26, 0.18, d + 0.26, 0, 0.32 + h + 0.08, 0, trimMat);
  // Sloped/tiered roof cap + cute chimney
  addBox(g, w - 0.15, 0.55, d - 0.15, 0, 0.32 + h + 0.44, 0, roofMat);
  addBox(g, w * 0.68, 0.36, d * 0.68, 0, 0.32 + h + 0.88, 0, roofMat);
  addBox(g, 0.55, 0.72, 0.55, w * 0.26, 0.32 + h + 1.15, -d * 0.15, mats.buildingBrick);

  // Storefront ground window & door on front (+Z)
  const frontZ = d / 2 + 0.03;
  addBox(g, w * 0.44, 1.38, 0.1, -w * 0.18, 1.25, frontZ, mats.woodDark);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.39, 1.2), mats.windowSkyView);
  winGlow.position.set(-w * 0.18, 1.25, frontZ + 0.06);
  g.add(winGlow);

  // Front wooden shop door
  addBox(g, 0.92, 1.72, 0.1, w * 0.25, 1.18, frontZ, trimMat);
  addBox(g, 0.56, 0.82, 0.04, w * 0.25, 1.48, frontZ + 0.05, mats.headlightWarm, false, false);

  // Upper floor windows
  for (const wx of [-w * 0.26, w * 0.24]) {
    addBox(g, 0.95, 1.05, 0.09, wx, 0.32 + h * 0.72, frontZ, mats.woodOak);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.86), mats.headlightWarm);
    pane.position.set(wx, 0.32 + h * 0.72, frontZ + 0.052);
    g.add(pane);
    // Window sill + flowers
    addBox(g, 1.06, 0.14, 0.22, wx, 0.32 + h * 0.72 - 0.56, frontZ + 0.06, mats.terracotta);
  }

  // Striped shop awning
  const stripes = 6;
  const awW = w * 0.84;
  const stW = awW / stripes;
  for (let i = 0; i < stripes; i++) {
    const aw = addBox(
      g,
      stW,
      0.08,
      0.78,
      -awW / 2 + stW * (i + 0.5),
      2.22,
      frontZ + 0.34,
      i % 2 === 0 ? awningPrimary : awningSecondary,
    );
    aw.rotation.x = 0.28;
  }

  if (opts.facing === 'east') {
    g.rotation.y = Math.PI / 2;
  }

  return g;
}

function buildCompactCar(mats: CafeMaterials, bodyMat: THREE.Material): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  // Soft contact shadow under chassis
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  g.add(sh);

  // Lower sculpted body (+X forward)
  addBox(g, 2.75, 0.54, 1.38, 0, 0.48, 0, bodyMat);
  // Greenhouse cabin
  addBox(g, 1.48, 0.48, 1.18, -0.14, 0.96, 0, bodyMat);
  // Cabin windows (front/rear/sides)
  addBox(g, 1.24, 0.35, 1.22, -0.14, 0.96, 0, mats.roofSlate, false, false);
  addBox(g, 1.52, 0.35, 0.96, -0.14, 0.96, 0, mats.roofSlate, false, false);

  // Chrome bumpers
  addBox(g, 0.14, 0.14, 1.42, 1.4, 0.31, 0, mats.steelBrushed);
  addBox(g, 0.14, 0.14, 1.42, -1.4, 0.31, 0, mats.steelBrushed);

  // Headlights (+X front) & ruby taillights (-X back)
  for (const lz of [-0.46, 0.46]) {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), mats.headlightWarm);
    head.rotation.z = Math.PI / 2;
    head.position.set(1.39, 0.52, lz);
    g.add(head);

    addBox(g, 0.06, 0.14, 0.22, -1.39, 0.54, lz, mats.taillightRed, false, false);
  }

  // 4 rubber tires + silver hubcaps
  for (const [wx, wz] of [
    [0.84, 0.68],
    [0.84, -0.68],
    [-0.84, 0.68],
    [-0.84, -0.68],
  ]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), mats.tireRubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.28, wz);
    wheel.castShadow = true;
    g.add(wheel);
    wheels.push(wheel);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), mats.steelBrushed);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
  }

  return { group: g, wheels };
}

function buildDeliveryScooter(mats: CafeMaterials, bodyMat: THREE.Material): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.9), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  g.add(sh);

  // Scooter deck & curvy leg shield (+X forward)
  addBox(g, 1.05, 0.14, 0.44, 0, 0.28, 0, bodyMat);
  addBox(g, 0.34, 0.58, 0.42, 0.42, 0.58, 0, bodyMat);
  // Warm brown seat + cozy delivery box on rear rack
  addBox(g, 0.46, 0.12, 0.34, -0.14, 0.66, 0, mats.woodDark);
  addBox(g, 0.36, 0.32, 0.38, -0.52, 0.68, 0, mats.woodLight);
  addBox(g, 0.38, 0.06, 0.4, -0.52, 0.85, 0, mats.terracotta);

  // Handlebars & warm headlight
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 8), mats.steelBrushed);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.45, 0.96, 0);
  g.add(bar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mats.headlightWarm);
  head.position.set(0.58, 0.84, 0);
  g.add(head);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.12), mats.taillightRed);
  tail.position.set(-0.66, 0.44, 0);
  g.add(tail);

  // 2 scooter wheels
  for (const wx of [0.5, -0.48]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 12), mats.tireRubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.21, 0);
    wheel.castShadow = true;
    g.add(wheel);
    wheels.push(wheel);
  }

  return { group: g, wheels };
}

export function buildCityEnvironment(mats: CafeMaterials): CityEnvironment {
  const group = new THREE.Group();

  // ── 1. Cozy City Sidewalks & Boulevard Street (strictly layered Y below foundation -0.02) ──
  // Continuous front sidewalk promenade running past the cafe (z = 9.35 .. 11.45)
  addBox(group, 110, 0.08, 2.5, 0, -0.1, 10.4, mats.sidewalkConcrete, false, true);
  // Subtle sidewalk curb border strip
  addBox(group, 110, 0.09, 0.18, 0, -0.095, 11.6, mats.outdoorStone, false, true);

  // Asphalt neighborhood street in front of sidewalk (z = 11.65 .. 16.05)
  addBox(group, 110, 0.04, 4.45, 0, -0.12, 13.85, mats.roadAsphalt, false, true);
  // Far sidewalk edge on south side of street
  addBox(group, 110, 0.08, 2.4, 0, -0.1, 17.2, mats.sidewalkConcrete, false, true);

  // Dashed warm lane centerline along X
  for (let lx = -36; lx <= 36; lx += 3.2) {
    addBox(group, 1.5, 0.015, 0.14, lx, -0.092, 13.85, mats.roadLineYellow, false, true);
  }

  // Zebra pedestrian crosswalk lined up cleanly with the cafe entrance walkway (doorX = 1.85)
  for (let cz = 12.1; cz <= 15.6; cz += 0.65) {
    addBox(group, 2.4, 0.016, 0.34, ROOM_BOUNDS.doorX, -0.091, cz, mats.crosswalkWhite, false, true);
  }

  // North & West quiet back-street paving & garden hedgerow borders so world feels connected
  addBox(group, 110, 0.06, 2.8, 0, -0.11, -7.8, mats.sidewalkConcrete, false, true);
  addBox(group, 3.2, 0.06, 30, -10.8, -0.11, 2.0, mats.sidewalkConcrete, false, true);

  // ── 2. Sidewalk Streetlamps, Benches & Postbox ──
  for (const lx of [-8.2, -1.6, 5.4, 12.4]) {
    const lamp = buildStreetLamp(mats);
    lamp.position.set(lx, -0.06, 11.2);
    lamp.rotation.y = 0; // lantern leans subtly over curb
    group.add(lamp);
  }

  const benchWest = buildParkBench(mats);
  benchWest.position.set(-5.6, -0.06, 10.75);
  group.add(benchWest);

  const benchEast = buildParkBench(mats);
  benchEast.position.set(7.4, -0.06, 10.75);
  group.add(benchEast);

  const mailbox = buildMailbox(mats);
  mailbox.position.set(4.1, -0.06, 11.05);
  group.add(mailbox);

  // Low garden hedges framing the North-West & North-East sidewalks
  for (const [hx, hz, hw] of [
    [-8.8, -6.9, 2.4],
    [8.2, -6.9, 2.6],
    [13.4, 1.5, 1.4],
  ] as const) {
    addBox(group, hw, 0.56, 0.65, hx, 0.17, hz, mats.leafDeep, true, true);
    addBox(group, hw - 0.14, 0.18, 0.52, hx, 0.48, hz, mats.leafBright, false, true);
  }

  // ── 3. Cozy Neighborhood Buildings (Strictly North & West Backdrop — NEVER blocks camera!) ──
  const flowerShop = buildNeighborhoodBuilding(mats, {
    w: 5.2,
    h: 3.9,
    d: 4.2,
    bodyMat: mats.buildingCream,
    roofMat: mats.roofTerracotta,
    awningPrimary: mats.awningCoral,
    awningSecondary: mats.awningCream,
    trimMat: mats.woodOak,
  });
  flowerShop.position.set(-7.6, -0.1, -11.4);
  group.add(flowerShop);

  const bakeryShop = buildNeighborhoodBuilding(mats, {
    w: 5.8,
    h: 4.4,
    d: 4.4,
    bodyMat: mats.buildingOchre,
    roofMat: mats.roofSlate,
    awningPrimary: mats.fabricSage,
    awningSecondary: mats.awningCream,
    trimMat: mats.woodDark,
  });
  bakeryShop.position.set(0.2, -0.1, -11.7);
  group.add(bakeryShop);

  const brickTownhouse = buildNeighborhoodBuilding(mats, {
    w: 5.4,
    h: 4.8,
    d: 4.2,
    bodyMat: mats.buildingBrick,
    roofMat: mats.roofSlate,
    awningPrimary: mats.fabricButter,
    awningSecondary: mats.awningCream,
    trimMat: mats.ceramicCream,
  });
  brickTownhouse.position.set(8.2, -0.1, -11.4);
  group.add(brickTownhouse);

  const westBookshop = buildNeighborhoodBuilding(mats, {
    w: 5.0,
    h: 4.1,
    d: 4.0,
    bodyMat: mats.buildingSage,
    roofMat: mats.roofTerracotta,
    awningPrimary: mats.awningCoral,
    awningSecondary: mats.awningCream,
    trimMat: mats.woodOak,
    facing: 'east',
  });
  westBookshop.position.set(-14.6, -0.1, 1.8);
  group.add(westBookshop);

  // ── 4. Calm Passing Vehicles (2 well-spaced vehicles, zero clutter) ──
  const vehicles: MovingVehicle[] = [];

  const mintCar = buildCompactCar(mats, mats.carBodyMint);
  mintCar.group.position.set(-14, -0.1, 14.85);
  group.add(mintCar.group);
  vehicles.push({
    group: mintCar.group,
    wheels: mintCar.wheels,
    x: -14,
    z: 14.85,
    dir: 1,
    speed: 3.9,
    minX: -28,
    maxX: 28,
    pauseTimer: 0,
    pauseInterval: 4.5,
  });

  const coralScooter = buildDeliveryScooter(mats, mats.carBodyCoral);
  coralScooter.group.position.set(18, -0.1, 12.75);
  coralScooter.group.rotation.y = Math.PI; // facing -X (westbound)
  group.add(coralScooter.group);
  vehicles.push({
    group: coralScooter.group,
    wheels: coralScooter.wheels,
    x: 18,
    z: 12.75,
    dir: -1,
    speed: 4.6,
    minX: -28,
    maxX: 28,
    pauseTimer: 0,
    pauseInterval: 3.5,
  });

  // ── 5. Calm Strolling Neighborhood Pedestrians (3 locals along sidewalk) ──
  const strollers: SidewalkStroller[] = [];
  const strollerSpecs: Array<{
    styleIdx: number;
    startX: number;
    z: number;
    dir: 1 | -1;
    speed: number;
    pauseStopX: number;
  }> = [
    { styleIdx: 0, startX: -7.5, z: 10.1, dir: 1, speed: 1.05, pauseStopX: -0.6 },
    { styleIdx: 2, startX: 9.2, z: 10.45, dir: -1, speed: 0.95, pauseStopX: 4.2 },
    { styleIdx: 4, startX: -14.0, z: 10.25, dir: 1, speed: 1.12, pauseStopX: 6.4 },
  ];

  for (const spec of strollerSpecs) {
    const rig = createCharacterRig(CUSTOMER_STYLES[spec.styleIdx], mats, false);
    rig.root.position.set(spec.startX, -0.06, spec.z);
    rig.root.rotation.y = spec.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(rig.root);
    strollers.push({
      rig,
      x: spec.startX,
      z: spec.z,
      dir: spec.dir,
      speed: spec.speed,
      minX: -18,
      maxX: 18,
      pauseTimer: 0,
      hasPausedThisPass: false,
      pauseStopX: spec.pauseStopX,
    });
  }

  const updateCityLife = (dt: number) => {
    // Advance calm cars/scooters
    for (const v of vehicles) {
      if (v.pauseTimer > 0) {
        v.pauseTimer -= dt;
        continue;
      }
      v.x += v.dir * v.speed * dt;
      v.group.position.x = v.x;
      for (const w of v.wheels) {
        w.rotation.z -= v.dir * v.speed * dt * 2.2;
      }
      if (v.dir === 1 && v.x > v.maxX) {
        v.x = v.minX;
        v.pauseTimer = v.pauseInterval;
        v.group.position.x = v.x;
      } else if (v.dir === -1 && v.x < v.minX) {
        v.x = v.maxX;
        v.pauseTimer = v.pauseInterval;
        v.group.position.x = v.x;
      }
    }

    // Advance calm sidewalk strollers with brief window-shopping / bench pauses
    for (const p of strollers) {
      if (p.pauseTimer > 0) {
        p.pauseTimer -= dt;
        p.rig.updateAnimation(dt, 'idle', false, 0);
        // Face slightly toward cafe while admiring menu/window
        p.rig.root.rotation.y = Math.PI;
        continue;
      }

      const prevX = p.x;
      p.x += p.dir * p.speed * dt;

      if (
        !p.hasPausedThisPass &&
        ((p.dir === 1 && prevX < p.pauseStopX && p.x >= p.pauseStopX) ||
          (p.dir === -1 && prevX > p.pauseStopX && p.x <= p.pauseStopX))
      ) {
        p.hasPausedThisPass = true;
        p.pauseTimer = 2.6;
      }

      if (p.x > p.maxX) {
        p.x = p.minX;
        p.hasPausedThisPass = false;
      } else if (p.x < p.minX) {
        p.x = p.maxX;
        p.hasPausedThisPass = false;
      }

      p.rig.root.position.set(p.x, -0.06, p.z);
      p.rig.root.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      p.rig.updateAnimation(dt, 'walk', false, 0.72);
    }
  };

  return {
    group,
    updateCityLife,
  };
}
