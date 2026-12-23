import * as THREE from 'three';
import {
  FLOOR_THEMES,
  WALL_THEMES,
  type AwningThemeItem,
  type FloorThemeItem,
  type WallThemeItem,
} from './types';

export interface CafeMaterials {
  floorWood: THREE.MeshStandardMaterial;
  floorKitchenTile: THREE.MeshStandardMaterial;
  rugWoven: THREE.MeshStandardMaterial;
  welcomeMat: THREE.MeshStandardMaterial;
  wallCream: THREE.MeshStandardMaterial;
  wallWainscot: THREE.MeshStandardMaterial;
  wallSage: THREE.MeshStandardMaterial;
  backsplashTile: THREE.MeshStandardMaterial;
  woodOak: THREE.MeshStandardMaterial;
  woodLight: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  counterTopCream: THREE.MeshStandardMaterial;
  counterTopWood: THREE.MeshStandardMaterial;
  steelBrushed: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  ceramicCream: THREE.MeshStandardMaterial;
  ceramicSage: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshPhysicalMaterial;
  windowSkyView: THREE.MeshBasicMaterial;
  glassFridge: THREE.MeshPhysicalMaterial;
  fabricCoral: THREE.MeshStandardMaterial;
  fabricSage: THREE.MeshStandardMaterial;
  fabricSky: THREE.MeshStandardMaterial;
  fabricButter: THREE.MeshStandardMaterial;
  fabricApron: THREE.MeshStandardMaterial;
  leafBright: THREE.MeshStandardMaterial;
  leafDeep: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  lampShade: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  stoveGlowOff: THREE.MeshStandardMaterial;
  stoveGlowOn: THREE.MeshStandardMaterial;
  stoveGlowReady: THREE.MeshStandardMaterial;
  stoveGlowBurnt: THREE.MeshStandardMaterial;
  awningCoral: THREE.MeshStandardMaterial;
  awningCream: THREE.MeshStandardMaterial;
  chalkboardMenu: THREE.MeshStandardMaterial;
  artBotanical: THREE.MeshStandardMaterial;
  artSunset: THREE.MeshStandardMaterial;
  artCoffee: THREE.MeshStandardMaterial;
  cafeSign: THREE.MeshStandardMaterial;
  outdoorGrass: THREE.MeshStandardMaterial;
  outdoorStone: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  steakRaw: THREE.MeshStandardMaterial;
  steakFat: THREE.MeshStandardMaterial;
  steakCooked: THREE.MeshStandardMaterial;
  steakChar: THREE.MeshStandardMaterial;
  steakBurnt: THREE.MeshStandardMaterial;
  butterPat: THREE.MeshStandardMaterial;
  herbGarnish: THREE.MeshStandardMaterial;
  neonOpenSign: THREE.MeshStandardMaterial;
  sidewalkBoard: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  sidewalkConcrete: THREE.MeshStandardMaterial;
  roadLineYellow: THREE.MeshStandardMaterial;
  crosswalkWhite: THREE.MeshStandardMaterial;
  buildingCream: THREE.MeshStandardMaterial;
  buildingOchre: THREE.MeshStandardMaterial;
  buildingBrick: THREE.MeshStandardMaterial;
  buildingSage: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  carBodyMint: THREE.MeshStandardMaterial;
  carBodyCoral: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  headlightWarm: THREE.MeshStandardMaterial;
  taillightRed: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  updateChalkboardMenu: (activeMenus: Array<{ label: string; price: number }>) => void;
  updateCafeSign: (cafeName: string) => void;
  updateWallTheme: (theme: WallThemeItem) => void;
  updateAwningTheme: (theme: AwningThemeItem) => void;
  updateFloorTheme: (theme: FloorThemeItem) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function registerTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  srgb: boolean,
  repeatX = 1,
  repeatY = 1,
  list: THREE.Texture[],
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  list.push(tex);
  return tex;
}

function drawFloorCanvas(
  ctx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  theme: FloorThemeItem,
) {
  if (theme.pattern === 'checker') {
    const tiles = 4;
    const s = 512 / tiles;
    ctx.fillStyle = theme.baseHex;
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const alt = (x + y) % 2 === 0;
        ctx.fillStyle = alt ? theme.tones[0] : theme.tones[1];
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
        ctx.fillStyle = alt ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(x * s + 6, y * s + 6, s - 12, 10);
        bCtx.fillStyle = '#E6E6E6';
        bCtx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      }
    }
    return;
  }

  const tones = theme.tones;
  const rows = 8;
  const rowH = 512 / rows;

  ctx.fillStyle = theme.baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 512, 512);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 128 + Math.floor(rand() * 32);
    for (let x = -128; x < 512 + 128; x += 256) {
      const px = x + offset;
      const tone = tones[Math.floor(rand() * tones.length)];
      ctx.fillStyle = tone;
      ctx.fillRect(px + 2, y + 2, 252, rowH - 4);

      ctx.strokeStyle = 'rgba(60, 34, 16, 0.14)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 6; g++) {
        const gy = y + 8 + rand() * (rowH - 16);
        ctx.beginPath();
        ctx.moveTo(px + 4, gy);
        ctx.bezierCurveTo(px + 85, gy + (rand() - 0.5) * 6, px + 170, gy + (rand() - 0.5) * 6, px + 250, gy);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 240, 210, 0.14)';
      ctx.fillRect(px + 2, y + 2, 252, 4);

      bCtx.fillStyle = '#E0E0E0';
      bCtx.fillRect(px + 3, y + 3, 250, rowH - 6);
      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(px + 1, y + 1, 254, rowH - 2);
    }
    ctx.fillStyle = 'rgba(60, 36, 16, 0.34)';
    ctx.fillRect(0, y, 512, 2);
  }
}

function createWoodPlankTextures(anisotropy: number, list: THREE.Texture[]) {
  const [colC, ctx] = makeCanvas(512, 512);
  const [bmpC, bCtx] = makeCanvas(512, 512);
  drawFloorCanvas(ctx, bCtx, FLOOR_THEMES[0]);
  return {
    map: registerTex(colC, anisotropy, true, 3.5, 2.8, list),
    bumpMap: registerTex(bmpC, anisotropy, false, 3.5, 2.8, list),
    ctx,
    bCtx,
  };
}

function createKitchenTileTextures(anisotropy: number, list: THREE.Texture[]) {
  const [colC, ctx] = makeCanvas(512, 512);
  const [bmpC, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#BBA98E';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const s = 512 / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const isAlt = (x + y) % 2 === 0;
      ctx.fillStyle = isAlt ? '#EFE1C4' : '#96B895';
      ctx.fillRect(x * s + 5, y * s + 5, s - 10, s - 10);
      ctx.fillStyle = isAlt ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.16)';
      ctx.fillRect(x * s + 8, y * s + 8, s - 16, 10);

      bCtx.fillStyle = '#EAEAEA';
      bCtx.fillRect(x * s + 5, y * s + 5, s - 10, s - 10);
    }
  }

  return {
    map: registerTex(colC, anisotropy, true, 2.6, 2.2, list),
    bumpMap: registerTex(bmpC, anisotropy, false, 2.6, 2.2, list),
  };
}

function drawBacksplashCanvas(
  ctx: CanvasRenderingContext2D,
  shades: [string, string, string, string],
) {
  ctx.fillStyle = '#E8E3D5';
  ctx.fillRect(0, 0, 512, 256);
  const rows = 4;
  const cols = 4;
  const rw = 512 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (rw / 2);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = shades[(r * 3 + col + 8) % shades.length];
      ctx.fillRect(col * rw + off + 4, r * rh + 4, rw - 8, rh - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(col * rw + off + 6, r * rh + 6, rw - 12, 7);
    }
  }
}

function createBacksplashTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(512, 256);
  drawBacksplashCanvas(ctx, WALL_THEMES[0].backsplashColors);
  const tex = registerTex(c, anisotropy, true, 3.0, 1.0, list);
  return { tex, ctx };
}

function createWoodGrainTexture(anisotropy: number, base: string, grain: string, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grain;
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const y = i * 14 + 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 5, 170, y - Math.cos(i) * 5, 256, y);
    ctx.stroke();
  }
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function drawChalkboardCanvas(
  ctx: CanvasRenderingContext2D,
  items: Array<{ label: string; price: number }>,
) {
  ctx.fillStyle = '#2B3A33';
  ctx.fillRect(0, 0, 512, 320);

  const grad = ctx.createRadialGradient(256, 160, 20, 256, 160, 260);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.15)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#F6E8CC';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 284);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(26, 26, 460, 268);

  ctx.fillStyle = '#F9D678';
  ctx.font = 'bold 42px Fredoka, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("TODAY'S MENU", 256, 84);

  ctx.strokeStyle = '#E8A87C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 106);
  ctx.lineTo(422, 106);
  ctx.stroke();

  const count = Math.min(items.length, 4);
  const rowY =
    count >= 4 ? [142, 180, 218, 256] : [162, 214, 266];
  const fontSize = count >= 4 ? 23 : 28;
  items.slice(0, 4).forEach((item, idx) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = idx === 0 ? '#FFF6E5' : '#E7F4E8';
    ctx.font = `bold ${fontSize}px Nunito, system-ui, sans-serif`;
    ctx.fillText(`★ ${item.label}`, 52, rowY[idx]);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F9D678';
    ctx.fillText(`$${item.price}`, 458, rowY[idx]);
  });

  if (items.length === 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#A8D4AD';
    ctx.font = 'bold 22px Nunito, system-ui, sans-serif';
    ctx.fillText('Variety Bonus: +15%', 256, 272);
  } else if (items.length === 3) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F9D678';
    ctx.font = 'bold 18px Nunito, system-ui, sans-serif';
    ctx.fillText('+30% Variety Bonus!', 256, 294);
  } else if (items.length >= 4) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F9D678';
    ctx.font = 'bold 19px Nunito, system-ui, sans-serif';
    ctx.fillText('+40% Max Variety Bonus!', 256, 290);
  }
}

function createChalkboardMenuTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(512, 320);
  drawChalkboardCanvas(ctx, [{ label: 'Fried Steak', price: 16 }]);
  const tex = registerTex(c, anisotropy, true, 1, 1, list);
  return { tex, ctx };
}

function drawCafeSignCanvas(
  ctx: CanvasRenderingContext2D,
  cafeName: string,
  accentHex = '#6A996F',
) {
  const display = (cafeName.trim() || 'COZY CAFE').toUpperCase();
  ctx.fillStyle = '#FFF4E0';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#C88A52';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 116);

  // Shrink font gracefully for long custom names
  let fontSize = 56;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${fontSize}px Fredoka, system-ui, sans-serif`;
  while (fontSize > 26 && ctx.measureText(display).width > 430) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px Fredoka, system-ui, sans-serif`;
  }
  ctx.fillStyle = '#4A2B18';
  ctx.fillText(display, 256, 72);

  ctx.fillStyle = '#C95E45';
  ctx.font = 'bold 22px Nunito, system-ui, sans-serif';
  ctx.fillText('STEAKS  ·  WARM BREWS  ·  OPEN DAILY', 256, 118);
}

function createCafeSignTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(512, 160);
  drawCafeSignCanvas(ctx, 'COZY CAFE');
  const tex = registerTex(c, anisotropy, true, 1, 1, list);
  return { tex, ctx };
}

function createNeonOpenTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#2B1F27';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#FF9A5C';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 104);
  ctx.strokeStyle = '#FFD98E';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 212, 84);
  ctx.fillStyle = '#FFE3A3';
  ctx.font = 'bold 58px Fredoka, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OPEN', 128, 66);
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function createSidewalkBoardTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#2B3A33';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#F6E8CC';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 228, 292);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F9D678';
  ctx.font = 'bold 34px Fredoka, system-ui, sans-serif';
  ctx.fillText('WELCOME', 128, 72);
  ctx.strokeStyle = '#E8A87C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 94);
  ctx.lineTo(210, 94);
  ctx.stroke();
  ctx.fillStyle = '#FFF6E5';
  ctx.font = 'bold 26px Nunito, system-ui, sans-serif';
  ctx.fillText('Hot Steaks', 128, 146);
  ctx.fillText('Fresh Coffee', 128, 190);
  ctx.fillText('Sweet Cakes', 128, 234);
  ctx.fillStyle = '#A8D4AD';
  ctx.font = 'bold 22px Nunito, system-ui, sans-serif';
  ctx.fillText('COME ON IN!', 128, 278);
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function createArtTexture(
  anisotropy: number,
  kind: 'botanical' | 'sunset' | 'coffee',
  list: THREE.Texture[],
) {
  const [c, ctx] = makeCanvas(256, 320);
  if (kind === 'botanical') {
    ctx.fillStyle = '#F7EFE1';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#5B8F60';
    ctx.beginPath();
    ctx.ellipse(128, 140, 54, 88, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7FB083';
    ctx.beginPath();
    ctx.ellipse(162, 182, 40, 62, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B633F';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 285);
    ctx.quadraticCurveTo(122, 180, 124, 64);
    ctx.stroke();
    ctx.fillStyle = '#D96F57';
    ctx.beginPath();
    ctx.arc(82, 118, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#7ABAE0');
    g.addColorStop(0.55, '#FAD28C');
    g.addColorStop(1, '#E88366');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#FFF1C2';
    ctx.beginPath();
    ctx.arc(128, 148, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5A8D63';
    ctx.beginPath();
    ctx.ellipse(70, 295, 160, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#477650';
    ctx.beginPath();
    ctx.ellipse(210, 305, 150, 72, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#F3E3CA';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#E46C55';
    ctx.beginPath();
    ctx.arc(128, 145, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9EE';
    ctx.fillRect(88, 150, 80, 58);
    ctx.beginPath();
    ctx.arc(128, 208, 40, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#6B3E22';
    ctx.fillRect(94, 155, 68, 14);
    ctx.strokeStyle = '#FFF9EE';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const sx of [108, 128, 148]) {
      ctx.beginPath();
      ctx.moveTo(sx, 136);
      ctx.quadraticCurveTo(sx - 8, 118, sx + 4, 100);
      ctx.stroke();
    }
  }
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function createRugTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#EFE2C9';
  ctx.fillRect(0, 0, 512, 384);

  // Outer sage border
  ctx.strokeStyle = '#6A996F';
  ctx.lineWidth = 24;
  ctx.strokeRect(20, 20, 472, 344);

  // Inner coral stripe
  ctx.strokeStyle = '#E07157';
  ctx.lineWidth = 10;
  ctx.strokeRect(48, 48, 416, 288);

  // Soft geometric diamonds
  ctx.fillStyle = '#E6B768';
  for (let x = 110; x <= 402; x += 97) {
    ctx.beginPath();
    ctx.moveTo(x, 152);
    ctx.lineTo(x + 28, 192);
    ctx.lineTo(x, 232);
    ctx.lineTo(x - 28, 192);
    ctx.closePath();
    ctx.fill();
  }
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function createWelcomeMatTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#B9824E';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#6E4325';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 108);
  ctx.fillStyle = '#4A2B18';
  ctx.font = 'bold 34px Fredoka, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WELCOME', 128, 66);
  return registerTex(c, anisotropy, true, 1, 1, list);
}

function createContactShadowTexture(list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(42, 24, 12, 0.42)');
  g.addColorStop(0.55, 'rgba(42, 24, 12, 0.18)');
  g.addColorStop(1, 'rgba(42, 24, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  list.push(tex);
  return tex;
}

function createWindowSkyTexture(anisotropy: number, list: THREE.Texture[]) {
  const [c, ctx] = makeCanvas(256, 192);
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, '#62B8EE');
  g.addColorStop(0.62, '#A7DEFA');
  g.addColorStop(0.63, '#6CA957');
  g.addColorStop(1, '#548E44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 192);
  // Soft sunlit clouds
  ctx.fillStyle = 'rgba(255, 252, 245, 0.88)';
  ctx.beginPath();
  ctx.ellipse(76, 56, 36, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(104, 48, 28, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(186, 68, 32, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft rolling bush silhouette near bottom of window
  ctx.fillStyle = '#4B8540';
  ctx.beginPath();
  ctx.ellipse(50, 128, 48, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(205, 132, 54, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  return registerTex(c, anisotropy, true, 1, 1, list);
}

export function createCafeMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): CafeMaterials {
  const anisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];

  const woodFloor = createWoodPlankTextures(anisotropy, textures);
  const kitchenTile = createKitchenTileTextures(anisotropy, textures);
  const backsplashHandle = createBacksplashTexture(anisotropy, textures);
  const oakGrain = createWoodGrainTexture(anisotropy, '#B47239', 'rgba(72,36,14,0.2)', textures);
  const lightWoodGrain = createWoodGrainTexture(anisotropy, '#D29B62', 'rgba(105,62,26,0.18)', textures);
  const darkWoodGrain = createWoodGrainTexture(anisotropy, '#61381B', 'rgba(30,15,6,0.26)', textures);

  const floorWood = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodFloor.map,
    bumpMap: woodFloor.bumpMap,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.02,
  });

  const floorKitchenTile = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: kitchenTile.map,
    bumpMap: kitchenTile.bumpMap,
    bumpScale: 0.015,
    roughness: 0.34,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const rugWoven = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createRugTexture(anisotropy, textures),
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const welcomeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createWelcomeMatTexture(anisotropy, textures),
    roughness: 0.95,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const wallCream = new THREE.MeshStandardMaterial({
    color: 0xebd6b5,
    roughness: 0.88,
    metalness: 0.0,
  });

  const wallWainscot = new THREE.MeshStandardMaterial({
    color: 0x5c8c62,
    roughness: 0.74,
    metalness: 0.02,
  });

  const wallSage = new THREE.MeshStandardMaterial({
    color: 0x4c7e53,
    roughness: 0.74,
    metalness: 0.02,
  });

  const backsplashTile = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: backsplashHandle.tex,
    roughness: 0.3,
    metalness: 0.05,
  });

  const woodOak = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakGrain,
    roughness: 0.56,
    metalness: 0.03,
  });

  const woodLight = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lightWoodGrain,
    roughness: 0.52,
    metalness: 0.02,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: darkWoodGrain,
    roughness: 0.62,
    metalness: 0.04,
  });

  const counterTopCream = new THREE.MeshStandardMaterial({
    color: 0xf4e8d2,
    roughness: 0.34,
    metalness: 0.04,
  });

  const counterTopWood = new THREE.MeshStandardMaterial({
    color: 0xb8763e,
    roughness: 0.44,
    metalness: 0.02,
  });

  const steelBrushed = new THREE.MeshStandardMaterial({
    color: 0xc2ccd4,
    roughness: 0.28,
    metalness: 0.82,
  });

  const steelDark = new THREE.MeshStandardMaterial({
    color: 0x353d44,
    roughness: 0.36,
    metalness: 0.78,
  });

  const castIron = new THREE.MeshStandardMaterial({
    color: 0x22252a,
    roughness: 0.58,
    metalness: 0.72,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: 0xc96c36,
    roughness: 0.28,
    metalness: 0.86,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd9a43d,
    roughness: 0.26,
    metalness: 0.88,
  });

  const ceramicCream = new THREE.MeshStandardMaterial({
    color: 0xf7eee0,
    roughness: 0.18,
    metalness: 0.04,
  });

  const ceramicSage = new THREE.MeshStandardMaterial({
    color: 0x5c9062,
    roughness: 0.22,
    metalness: 0.04,
  });

  const glassWindow = new THREE.MeshPhysicalMaterial({
    color: 0xbce2fa,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.24,
    depthWrite: false,
    clearcoat: 1.0,
  });

  const glassFridge = new THREE.MeshPhysicalMaterial({
    color: 0xd8f0ff,
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    clearcoat: 0.9,
  });

  const fabricCoral = new THREE.MeshStandardMaterial({
    color: 0xd8553f,
    roughness: 0.86,
    metalness: 0.0,
  });

  const fabricSage = new THREE.MeshStandardMaterial({
    color: 0x4b8052,
    roughness: 0.86,
    metalness: 0.0,
  });

  const fabricSky = new THREE.MeshStandardMaterial({
    color: 0x4287b8,
    roughness: 0.86,
    metalness: 0.0,
  });

  const fabricButter = new THREE.MeshStandardMaterial({
    color: 0xe3a830,
    roughness: 0.86,
    metalness: 0.0,
  });

  const fabricApron = new THREE.MeshStandardMaterial({
    color: 0x43744a,
    roughness: 0.84,
    metalness: 0.0,
  });

  const leafBright = new THREE.MeshStandardMaterial({
    color: 0x479240,
    roughness: 0.65,
    metalness: 0.0,
  });

  const leafDeep = new THREE.MeshStandardMaterial({
    color: 0x2c6934,
    roughness: 0.68,
    metalness: 0.0,
  });

  const terracotta = new THREE.MeshStandardMaterial({
    color: 0xbd5634,
    roughness: 0.82,
    metalness: 0.02,
  });

  const lampShade = new THREE.MeshStandardMaterial({
    color: 0xe9b744,
    emissive: 0xc9881c,
    emissiveIntensity: 0.16,
    roughness: 0.38,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const lampBulb = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffc660,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  const windowSkyView = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: createWindowSkyTexture(anisotropy, textures),
  });

  const stoveGlowOff = new THREE.MeshStandardMaterial({
    color: 0x35373c,
    roughness: 0.4,
    metalness: 0.7,
  });

  const stoveGlowOn = new THREE.MeshStandardMaterial({
    color: 0xff7a2e,
    emissive: 0xff5a18,
    emissiveIntensity: 1.55,
    roughness: 0.3,
  });

  const stoveGlowReady = new THREE.MeshStandardMaterial({
    color: 0x45c466,
    emissive: 0x2ea64f,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });

  const stoveGlowBurnt = new THREE.MeshStandardMaterial({
    color: 0xb82e29,
    emissive: 0x8f1e1a,
    emissiveIntensity: 1.35,
    roughness: 0.4,
  });

  const awningCoral = new THREE.MeshStandardMaterial({
    color: 0xd44f38,
    roughness: 0.76,
    metalness: 0.0,
  });

  const awningCream = new THREE.MeshStandardMaterial({
    color: 0xf7e9cf,
    roughness: 0.78,
    metalness: 0.0,
  });

  const chalkboardHandle = createChalkboardMenuTexture(anisotropy, textures);
  const chalkboardMenu = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: chalkboardHandle.tex,
    roughness: 0.82,
    metalness: 0.0,
  });

  const cafeSignHandle = createCafeSignTexture(anisotropy, textures);
  const cafeSign = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cafeSignHandle.tex,
    roughness: 0.48,
    metalness: 0.02,
  });
  let currentCafeName = 'COZY CAFE';
  let currentSignAccent = '#6A996F';

  const artBotanical = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createArtTexture(anisotropy, 'botanical', textures),
    roughness: 0.75,
  });

  const artSunset = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createArtTexture(anisotropy, 'sunset', textures),
    roughness: 0.75,
  });

  const artCoffee = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createArtTexture(anisotropy, 'coffee', textures),
    roughness: 0.75,
  });

  const outdoorGrass = new THREE.MeshStandardMaterial({
    color: 0x6ba654,
    roughness: 0.92,
    metalness: 0.0,
  });

  const outdoorStone = new THREE.MeshStandardMaterial({
    color: 0xd9c9af,
    roughness: 0.86,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: createContactShadowTexture(textures),
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });

  const steakRaw = new THREE.MeshStandardMaterial({
    color: 0xc93b3f,
    roughness: 0.32,
    metalness: 0.04,
  });

  const steakFat = new THREE.MeshStandardMaterial({
    color: 0xf7e3d4,
    roughness: 0.46,
    metalness: 0.0,
  });

  const steakCooked = new THREE.MeshStandardMaterial({
    color: 0x8c4724,
    roughness: 0.34,
    metalness: 0.06,
  });

  const steakChar = new THREE.MeshStandardMaterial({
    color: 0x452010,
    roughness: 0.65,
    metalness: 0.02,
  });

  const steakBurnt = new THREE.MeshStandardMaterial({
    color: 0x221b18,
    roughness: 0.9,
    metalness: 0.0,
  });

  const butterPat = new THREE.MeshStandardMaterial({
    color: 0xf9de70,
    roughness: 0.25,
    metalness: 0.02,
  });

  const herbGarnish = new THREE.MeshStandardMaterial({
    color: 0x4f9948,
    roughness: 0.62,
    metalness: 0.0,
  });

  const neonOpenTex = createNeonOpenTexture(anisotropy, textures);
  const neonOpenSign = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: neonOpenTex,
    emissive: 0xffa65e,
    emissiveMap: neonOpenTex,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.1,
  });

  const sidewalkBoard = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createSidewalkBoardTexture(anisotropy, textures),
    roughness: 0.85,
    metalness: 0.0,
  });

  const roadAsphalt = new THREE.MeshStandardMaterial({
    color: 0x4b525c,
    roughness: 0.92,
    metalness: 0.02,
  });

  const sidewalkConcrete = new THREE.MeshStandardMaterial({
    color: 0xd9cfc0,
    roughness: 0.88,
    metalness: 0.0,
  });

  const roadLineYellow = new THREE.MeshStandardMaterial({
    color: 0xefc760,
    roughness: 0.72,
    metalness: 0.0,
  });

  const crosswalkWhite = new THREE.MeshStandardMaterial({
    color: 0xf6efe1,
    roughness: 0.76,
    metalness: 0.0,
  });

  const buildingCream = new THREE.MeshStandardMaterial({
    color: 0xf3e4cc,
    roughness: 0.86,
    metalness: 0.0,
  });

  const buildingOchre = new THREE.MeshStandardMaterial({
    color: 0xe6b96a,
    roughness: 0.84,
    metalness: 0.0,
  });

  const buildingBrick = new THREE.MeshStandardMaterial({
    color: 0xb75b45,
    roughness: 0.82,
    metalness: 0.02,
  });

  const buildingSage = new THREE.MeshStandardMaterial({
    color: 0x6f967d,
    roughness: 0.82,
    metalness: 0.02,
  });

  const roofSlate = new THREE.MeshStandardMaterial({
    color: 0x4a5564,
    roughness: 0.74,
    metalness: 0.05,
  });

  const roofTerracotta = new THREE.MeshStandardMaterial({
    color: 0xc26042,
    roughness: 0.76,
    metalness: 0.02,
  });

  const carBodyMint = new THREE.MeshStandardMaterial({
    color: 0x6dbfa0,
    roughness: 0.28,
    metalness: 0.14,
  });

  const carBodyCoral = new THREE.MeshStandardMaterial({
    color: 0xe46b53,
    roughness: 0.28,
    metalness: 0.14,
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    color: 0x262a2f,
    roughness: 0.88,
    metalness: 0.02,
  });

  const headlightWarm = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd675,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const taillightRed = new THREE.MeshStandardMaterial({
    color: 0xd9433e,
    emissive: 0xb52420,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  const allMaterials = [
    floorWood,
    floorKitchenTile,
    rugWoven,
    welcomeMat,
    wallCream,
    wallWainscot,
    wallSage,
    backsplashTile,
    woodOak,
    woodLight,
    woodDark,
    counterTopCream,
    counterTopWood,
    steelBrushed,
    steelDark,
    castIron,
    copper,
    brass,
    ceramicCream,
    ceramicSage,
    glassWindow,
    windowSkyView,
    glassFridge,
    fabricCoral,
    fabricSage,
    fabricSky,
    fabricButter,
    fabricApron,
    leafBright,
    leafDeep,
    terracotta,
    lampShade,
    lampBulb,
    stoveGlowOff,
    stoveGlowOn,
    stoveGlowReady,
    stoveGlowBurnt,
    awningCoral,
    awningCream,
    chalkboardMenu,
    artBotanical,
    artSunset,
    artCoffee,
    cafeSign,
    outdoorGrass,
    outdoorStone,
    contactShadow,
    steakRaw,
    steakFat,
    steakCooked,
    steakChar,
    steakBurnt,
    butterPat,
    herbGarnish,
    neonOpenSign,
    sidewalkBoard,
    roadAsphalt,
    sidewalkConcrete,
    roadLineYellow,
    crosswalkWhite,
    buildingCream,
    buildingOchre,
    buildingBrick,
    buildingSage,
    roofSlate,
    roofTerracotta,
    carBodyMint,
    carBodyCoral,
    tireRubber,
    headlightWarm,
    taillightRed,
  ];

  return {
    floorWood,
    floorKitchenTile,
    rugWoven,
    welcomeMat,
    wallCream,
    wallWainscot,
    wallSage,
    backsplashTile,
    woodOak,
    woodLight,
    woodDark,
    counterTopCream,
    counterTopWood,
    steelBrushed,
    steelDark,
    castIron,
    copper,
    brass,
    ceramicCream,
    ceramicSage,
    glassWindow,
    windowSkyView,
    glassFridge,
    fabricCoral,
    fabricSage,
    fabricSky,
    fabricButter,
    fabricApron,
    leafBright,
    leafDeep,
    terracotta,
    lampShade,
    lampBulb,
    stoveGlowOff,
    stoveGlowOn,
    stoveGlowReady,
    stoveGlowBurnt,
    awningCoral,
    awningCream,
    chalkboardMenu,
    artBotanical,
    artSunset,
    artCoffee,
    cafeSign,
    outdoorGrass,
    outdoorStone,
    contactShadow,
    steakRaw,
    steakFat,
    steakCooked,
    steakChar,
    steakBurnt,
    butterPat,
    herbGarnish,
    neonOpenSign,
    sidewalkBoard,
    roadAsphalt,
    sidewalkConcrete,
    roadLineYellow,
    crosswalkWhite,
    buildingCream,
    buildingOchre,
    buildingBrick,
    buildingSage,
    roofSlate,
    roofTerracotta,
    carBodyMint,
    carBodyCoral,
    tireRubber,
    headlightWarm,
    taillightRed,
    textures,
    updateChalkboardMenu: (items) => {
      drawChalkboardCanvas(chalkboardHandle.ctx, items);
      chalkboardHandle.tex.needsUpdate = true;
    },
    updateCafeSign: (cafeName) => {
      currentCafeName = cafeName;
      drawCafeSignCanvas(cafeSignHandle.ctx, currentCafeName, currentSignAccent);
      cafeSignHandle.tex.needsUpdate = true;
    },
    updateWallTheme: (theme) => {
      wallCream.color.setHex(theme.wallHex);
      wallWainscot.color.setHex(theme.wainscotHex);
      wallSage.color.setHex(theme.sageHex);
      currentSignAccent = theme.swatchBottom;
      drawBacksplashCanvas(backsplashHandle.ctx, theme.backsplashColors);
      backsplashHandle.tex.needsUpdate = true;
      drawCafeSignCanvas(cafeSignHandle.ctx, currentCafeName, currentSignAccent);
      cafeSignHandle.tex.needsUpdate = true;
    },
    updateAwningTheme: (theme) => {
      awningCoral.color.setHex(theme.primaryHex);
      awningCream.color.setHex(theme.secondaryHex);
    },
    updateFloorTheme: (theme) => {
      drawFloorCanvas(woodFloor.ctx, woodFloor.bCtx, theme);
      woodFloor.map.needsUpdate = true;
      woodFloor.bumpMap.needsUpdate = true;
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
