import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CafeAudio } from './audio';
import { buildCozyCafe, type BuiltCafe } from './cafeBuilder';
import { buildCityEnvironment, type CityEnvironment } from './cityBuilder';
import {
  BARISTA_HELPER_STYLE,
  BARISTA_STYLE,
  BUSSER_STYLE,
  CRITIC_STYLE,
  CUSTOMER_STYLES,
  buildDirtyPlateMesh,
  buildItemMesh,
  buildOrderBubble,
  createCharacterRig,
  type CharacterRig,
} from './characters';
import { createCafeMaterials, type CafeMaterials } from './materials';
import {
  advanceBaking,
  advanceBrewing,
  advanceCooking,
  advanceMissions,
  advancePrep,
  advanceWashing,
  applyStationInteraction,
  calculateOrderPayment,
  defaultCustomization,
  defaultExpansions,
  defaultStaff,
  defaultUpgrades,
  findNearestInteraction,
  findPath,
  generateDailyMissions,
  getActiveSeats,
  getCafeClockLabel,
  getComboBonusTip,
  getDailyEvent,
  getDailyRent,
  getDailyStaffWages,
  getDayPacing,
  getEffectiveStats,
  getEventDishBonus,
  getRushHourStatus,
  getVarietyBonusRate,
  loadProgress,
  purchaseExpansion,
  purchaseMenuUnlock,
  purchaseStaff,
  purchaseUpgrade,
  resolveActorPosition,
  sanitizeCafeName,
  saveProgress,
  selectOrBuyAwningTheme,
  selectOrBuyFloorTheme,
  selectOrBuyWallTheme,
  toggleActiveMenu,
  toggleOrBuyDecor,
  toggleStaffActive,
  updateStarRating,
} from './rules';
import {
  AWNING_THEMES,
  CUSTOMER_NAMES,
  ECONOMY,
  EXPANSION_CATALOG,
  FLOOR_THEMES,
  MENU_CATALOG,
  MENU_LABELS,
  ROOM_BOUNDS,
  WALL_THEMES,
  buildStaticObstacles,
  createInitialStations,
  type AwningThemeId,
  type CafeCustomization,
  type CafeExpansions,
  type CustomerData,
  type CustomerKind,
  type CustomerMeterHud,
  type DailyEventDef,
  type DailyMission,
  type DaySummary,
  type DecorId,
  type ExpansionId,
  type FloatingPopupHud,
  type FloorThemeId,
  type GamePhase,
  type GraphicsQuality,
  type GridPoint,
  type HeldItem,
  type HudSnapshot,
  type InteractionPrompt,
  type MenuId,
  type RectObstacle,
  type SeatDef,
  type StaffId,
  type StaffRoster,
  type StationData,
  type StationMeterHud,
  type UpgradeId,
  type UpgradeLevels,
  type WallThemeId,
} from './types';

interface CustomerVisual {
  rig: CharacterRig;
  bubble: THREE.Group;
  servedPlate: THREE.Group | null;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  color: number;
}

interface FloatingPopup {
  id: number;
  text: string;
  subtext?: string;
  tone: 'cash' | 'combo' | 'star' | 'warn';
  worldX: number;
  worldY: number;
  worldZ: number;
  age: number;
  life: number;
}

interface StaffActor {
  id: StaffId;
  rig: CharacterRig;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  rotY: number;
  speed: number;
  held: HeldItem | null;
  task: 'idle' | 'to_seat_clear' | 'to_sink' | 'to_station_start' | 'to_station_pickup' | 'to_customer_serve';
  targetId: string | null;
  path: GridPoint[];
}

const MAX_PARTICLES = 90;
const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export class CafeEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private isSoftwareGl: boolean;
  private mats: CafeMaterials;
  private cafe: BuiltCafe;
  private city: CityEnvironment;
  private audio: CafeAudio;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private pointLights: THREE.PointLight[] = [];

  private playerRig: CharacterRig;
  private highlightRing: THREE.Mesh;
  private customerVisuals = new Map<string, CustomerVisual>();
  private seatDirtyVisuals = new Map<string, THREE.Object3D>();

  // Pooled instanced particles (steam, sparkles, smoke, coins)
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Game state
  private phase: GamePhase = 'title';
  private quality: GraphicsQuality = 'medium';
  private stations: StationData[] = [];
  private obstacles: RectObstacle[] = [];
  private seats: SeatDef[] = [];
  private customers: CustomerData[] = [];
  private customerCounter = 0;

  private playerX = 0.0;
  private playerZ = -2.25;
  private playerRotY = 0.0; // facing +Z (south toward serving counter & dining area)
  private playerHeld: HeldItem | null = null;
  private footstepTimer = 0;

  private money: number = ECONOMY.startingMoney;
  private day: number = 1;
  private startingMoney: number = ECONOMY.startingMoney;
  private dayEarnings: number = 0;
  private ordersCompleted: number = 0;
  private ordersMissed: number = 0;
  private burntItems: number = 0;
  private totalOrdersAllTime: number = 0;
  private bestDayEarnings: number = 0;
  private unlockedMenus: MenuId[] = ['fried_steak'];
  private activeMenus: MenuId[] = ['fried_steak'];
  private upgrades: UpgradeLevels = defaultUpgrades();
  private staff: StaffRoster = defaultStaff();
  private staffActors = new Map<StaffId, StaffActor>();
  private expansions: CafeExpansions = defaultExpansions();
  private customization: CafeCustomization = defaultCustomization();
  private starRating = 3.0;
  private starDayStart = 3.0;
  private comboStreak = 0;
  private bestCombo = 0;
  private dailyEvent: DailyEventDef = getDailyEvent(1, ['fried_steak']);
  private missions: DailyMission[] = [];
  private missionBonusEarned = 0;
  private floatingPopups: FloatingPopup[] = [];
  private popupCounter = 0;
  private cafeOpen: boolean = true;
  private dayTimeRemaining: number = ECONOMY.dayDurationSec;
  private spawnTimer = 3.6;
  private lastRushKind: 'lunch' | 'dinner' | null = null;
  private summary: DaySummary | null = null;
  private toast: HudSnapshot['toast'] = null;
  private toastId = 0;
  private toastTimer = 0;

  // Camera follow
  private camTarget = new THREE.Vector3(0, 0.7, -0.3);
  private camPosOffset = new THREE.Vector3(14.5, 14.8, 16.0);
  private tourTime = 0;
  private doorOpenAmount = 0;
  private screenShake = 0;
  private steamTimer = 0;

  // Inputs
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private resizeObserver: ResizeObserver | null = null;

  // Loop
  private frameId = 0;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private disposed = false;
  private viewW = 1280;
  private viewH = 720;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    const progress = loadProgress();
    this.money = progress.money;
    this.day = progress.day;
    this.totalOrdersAllTime = progress.totalOrders;
    this.bestDayEarnings = progress.bestDayEarnings;
    this.unlockedMenus = progress.unlockedMenus;
    this.activeMenus = progress.activeMenus;
    this.upgrades = progress.upgrades;
    this.staff = progress.staff;
    this.expansions = progress.expansions;
    this.customization = progress.customization;
    this.starRating = progress.starRating;
    this.starDayStart = progress.starRating;
    this.dailyEvent = getDailyEvent(this.day, this.unlockedMenus);
    this.missions = generateDailyMissions(this.day, this.unlockedMenus);
    this.quality = progress.quality;
    this.audio = new CafeAudio(progress.muted, progress.musicMuted);

    // Detect software WebGL strictly by GPU renderer string (never UA)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.viewW = w;
    this.viewH = h;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & bright sunny sky background + matching horizon fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbce0f4);
    this.scene.fog = new THREE.Fog(0xbce0f4, 30, 68);

    // Studio environment map for crisp metallic & ceramic reflections without bleaching matte materials
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.42;
    pmrem.dispose();

    // Orthographic isometric-style camera (negative near avoids bottom ground clipping on tall phones)
    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, -35, 110);
    this.updateCameraFrustum();

    // 3-point warm/cool daylight lighting rig with balanced saturation
    this.hemiLight = new THREE.HemisphereLight(0xaad6f5, 0xa8764a, 0.58);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe6b3, 1.85);
    this.keyLight.position.set(12, 18, 13);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 52;
    const sd = 16.0;
    this.keyLight.shadow.camera.left = -sd;
    this.keyLight.shadow.camera.right = sd;
    this.keyLight.shadow.camera.top = sd;
    this.keyLight.shadow.camera.bottom = -sd;
    this.keyLight.shadow.bias = -0.0008;
    this.keyLight.shadow.normalBias = 0.045;
    this.scene.add(this.keyLight);

    // Subtle warm fill/rim light so back shadows stay cozy and vibrant
    const rimLight = new THREE.DirectionalLight(0xffddb3, 0.52);
    rimLight.position.set(-10, 9, -8);
    this.scene.add(rimLight);

    // Warm interior pendant point lights (unshadowed, compact range)
    for (const [lx, ly, lz] of [
      [-2.2, 2.65, -3.5],
      [2.8, 2.65, -3.3],
      [-0.5, 2.8, 2.2],
    ]) {
      const pl = new THREE.PointLight(0xffd088, 3.2, 10, 1.8);
      pl.position.set(lx, ly, lz);
      this.scene.add(pl);
      this.pointLights.push(pl);
    }

    // Build procedural PBR materials, cafe diorama & surrounding city neighborhood
    this.mats = createCafeMaterials(this.renderer, this.isSoftwareGl);
    this.stations = createInitialStations();
    this.obstacles = buildStaticObstacles(this.stations, this.expansions);
    this.seats = getActiveSeats(this.expansions);
    this.cafe = buildCozyCafe(this.stations, this.mats);
    this.scene.add(this.cafe.group);
    this.city = buildCityEnvironment(this.mats);
    this.scene.add(this.city.group);
    this.syncChalkboardMenu();
    this.applyCustomizationToScene();
    this.applyExpansionsToScene();

    // Build player barista character rig
    this.playerRig = createCharacterRig(BARISTA_STYLE, this.mats, true);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.root);

    // Build AI helper staff rigs (shown only when hired & active)
    const busserRig = createCharacterRig(BUSSER_STYLE, this.mats, false);
    this.scene.add(busserRig.root);
    this.staffActors.set('busser', {
      id: 'busser',
      rig: busserRig,
      x: -2.6,
      z: 0.75,
      homeX: -2.6,
      homeZ: 0.75,
      rotY: Math.PI * 0.15,
      speed: 3.1,
      held: null,
      task: 'idle',
      targetId: null,
      path: [],
    });
    const baristaRig = createCharacterRig(BARISTA_HELPER_STYLE, this.mats, false);
    this.scene.add(baristaRig.root);
    this.staffActors.set('barista', {
      id: 'barista',
      rig: baristaRig,
      x: 1.55,
      z: -3.1,
      homeX: 1.55,
      homeZ: -3.1,
      rotY: 0,
      speed: 3.25,
      held: null,
      task: 'idle',
      targetId: null,
      path: [],
    });
    this.syncStaffVisibility();

    // Interactive ground highlight ring showing target station/customer
    const ringGeo = new THREE.RingGeometry(0.68, 0.84, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf6cf65,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.highlightRing = new THREE.Mesh(ringGeo, ringMat);
    this.highlightRing.position.y = 0.048;
    this.highlightRing.visible = false;
    this.scene.add(this.highlightRing);

    // Pooled instanced particle system
    const pGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 1,
        scale: 0,
        color: 0xffffff,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.applyQualitySettings();

    // Seed a cozy initial ambient frame (no dead screen)
    this.syncBodyState();
    this.positionTitleCamera(0);

    // Pre-warm shaders once on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.emitHud();

    // Paint frame 0 immediately so the title screen shows the cozy cafe right away
    this.renderer.render(this.scene, this.camera);

    // Start loop
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this.handleResize);
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleBlur = () => {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    this.audio.unlock();

    // Never hijack Enter/Space when the user is typing inside an input (e.g. custom Cafe Name)
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewDay(false);
      return;
    }

    if (this.phase === 'playing') {
      if (code === 'Escape' || code === 'KeyP') {
        this.togglePause();
        return;
      }
      if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
        if (!e.repeat) {
          this.triggerInteract();
        }
        return;
      }
      if (code === 'KeyM') {
        this.toggleMute();
        return;
      }
    } else if (this.phase === 'paused' && (code === 'Escape' || code === 'KeyP')) {
      this.togglePause();
      return;
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w === 0 || h === 0) return;
    this.viewW = w;
    this.viewH = h;
    this.renderer.setSize(w, h);
    this.updateCameraFrustum();
  };

  private updateCameraFrustum(): void {
    const aspect = this.viewW / Math.max(1, this.viewH);
    // Guarantee full horizontal room readability on portrait Android phones AND crisp zoom on desktop!
    const isPortrait = aspect < 0.85;
    const baseWidth = isPortrait ? 16.4 : 18.8;
    const targetRoomWorldWidth = this.expansions.eastWing
      ? baseWidth + (isPortrait ? 3.8 : 2.8)
      : baseWidth;
    const minFrustumHForWidth = targetRoomWorldWidth / Math.max(0.42, aspect);
    const frustumH = Math.max(11.8, minFrustumHForWidth);
    this.camera.left = (-frustumH * aspect) / 2;
    this.camera.right = (frustumH * aspect) / 2;
    this.camera.top = frustumH / 2;
    this.camera.bottom = -frustumH / 2;
    this.camera.updateProjectionMatrix();
  }

  public getQuality(): GraphicsQuality {
    return this.quality;
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    this.applyQualitySettings();
    this.persist();
    this.emitHud();
  }

  private applyQualitySettings(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      return;
    }
    if (this.quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      this.pointLights.forEach((p, idx) => (p.visible = idx < 1));
    } else if (this.quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.pointLights.forEach((p) => (p.visible = true));
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.pointLights.forEach((p) => (p.visible = true));
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): void {
    this.audio.setMuted(!this.audio.isMuted());
    this.persist();
    this.emitHud();
  }

  public isMusicMuted(): boolean {
    return this.audio.isMusicMuted();
  }

  public toggleMusicMute(): void {
    this.audio.setMusicMuted(!this.audio.isMusicMuted());
    this.persist();
    this.emitHud();
  }

  public setJoystick(dx: number, dy: number): void {
    this.joyX = dx;
    this.joyY = dy;
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.setMusicPaused(true);
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
      this.syncBodyState();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.audio.setMusicPaused(false);
      this.lastTimestamp = performance.now();
      this.syncBodyState();
      this.emitHud();
    }
  }

  public toggleCafeOpen(): void {
    if (this.phase !== 'playing') return;
    this.cafeOpen = !this.cafeOpen;
    this.showToast(
      this.cafeOpen ? 'Cafe is OPEN for guests!' : 'Cafe sign flipped to CLOSED',
      this.cafeOpen ? 'good' : 'info',
    );
    this.emitHud();
  }

  public goToTitle(): void {
    this.audio.stopMusic();
    // If returning to Title after bankruptcy, prepare a clean fresh Day 1 (keeping Cafe Style!)
    if (this.phase === 'gameover' && this.summary?.isBankrupt) {
      this.money = ECONOMY.startingMoney;
      this.day = 1;
      this.unlockedMenus = ['fried_steak'];
      this.activeMenus = ['fried_steak'];
      this.upgrades = defaultUpgrades();
      this.staff = defaultStaff();
      this.expansions = defaultExpansions();
      this.obstacles = buildStaticObstacles(this.stations, this.expansions);
      this.seats = getActiveSeats(this.expansions);
      this.starRating = 3.0;
      this.starDayStart = 3.0;
      this.totalOrdersAllTime = 0;
      this.bestDayEarnings = 0;
      this.summary = null;
      this.syncChalkboardMenu();
      this.syncStaffVisibility();
      this.applyExpansionsToScene();
      this.persist();
    }
    this.phase = 'title';
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.syncBodyState();
    this.emitHud();
  }

  private applyCustomizationToScene(): void {
    this.mats.updateCafeSign(this.customization.cafeName);
    const wall = WALL_THEMES.find((w) => w.id === this.customization.wallTheme) ?? WALL_THEMES[0];
    this.mats.updateWallTheme(wall);
    const awning = AWNING_THEMES.find((a) => a.id === this.customization.awningTheme) ?? AWNING_THEMES[0];
    this.mats.updateAwningTheme(awning);
    const floor = FLOOR_THEMES.find((f) => f.id === this.customization.floorTheme) ?? FLOOR_THEMES[0];
    this.mats.updateFloorTheme(floor);
    for (const [decorId, group] of this.cafe.decorGroups) {
      group.visible = this.customization.activeDecor.includes(decorId);
    }
  }

  private applyExpansionsToScene(): void {
    this.cafe.patioGroup.visible = this.expansions.patio;
    this.cafe.eastWingGroup.visible = this.expansions.eastWing;
    this.cafe.eastDefaultWallGroup.visible = !this.expansions.eastWing;
    this.cafe.eastBlockedTreesGroup.visible = !this.expansions.eastWing;
    const sidewalkSign = this.cafe.decorGroups.get('menu_board_extra');
    if (sidewalkSign) {
      sidewalkSign.position.y = this.expansions.patio ? -0.024 : -0.04;
    }
    this.updateCameraFrustum();
  }

  private syncStaffVisibility(): void {
    for (const [id, actor] of this.staffActors) {
      const st = this.staff[id];
      const show = Boolean(st?.hired && st?.active);
      actor.rig.root.visible = show;
      if (!show) {
        actor.held = null;
        actor.rig.setHeldVisual(null, this.mats);
        actor.task = 'idle';
        actor.targetId = null;
        actor.path = [];
      }
      actor.rig.root.position.set(actor.x, 0, actor.z);
      actor.rig.root.rotation.y = actor.rotY;
    }
  }

  public setCafeName(name: string): void {
    const clean = sanitizeCafeName(name);
    this.customization = { ...this.customization, cafeName: clean };
    this.mats.updateCafeSign(clean);
    this.audio.playPickup();
    this.showToast(`Sign updated: ${clean}`, 'good');
    this.persist();
    this.emitHud();
  }

  public applyWallTheme(id: WallThemeId): void {
    const res = selectOrBuyWallTheme(this.money, this.customization, id);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.customization = res.customization;
    this.syncSummaryMoney();
    this.applyCustomizationToScene();
    res.purchased ? this.audio.playCash() : this.audio.playPickup();
    this.persist();
    this.emitHud();
  }

  public applyAwningTheme(id: AwningThemeId): void {
    const res = selectOrBuyAwningTheme(this.money, this.customization, id);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.customization = res.customization;
    this.syncSummaryMoney();
    this.applyCustomizationToScene();
    res.purchased ? this.audio.playCash() : this.audio.playPickup();
    this.persist();
    this.emitHud();
  }

  public applyFloorTheme(id: FloorThemeId): void {
    const res = selectOrBuyFloorTheme(this.money, this.customization, id);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.customization = res.customization;
    this.syncSummaryMoney();
    this.applyCustomizationToScene();
    res.purchased ? this.audio.playCash() : this.audio.playPickup();
    this.persist();
    this.emitHud();
  }

  public applyDecorToggle(id: DecorId): void {
    const res = toggleOrBuyDecor(this.money, this.customization, id);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.customization = res.customization;
    this.syncSummaryMoney();
    this.applyCustomizationToScene();
    res.purchased ? this.audio.playCash() : this.audio.playPickup();
    this.persist();
    this.emitHud();
  }

  public hireStaff(staffId: StaffId): void {
    const res = purchaseStaff(this.money, this.staff, staffId);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.staff = res.staff;
    this.syncSummaryMoney();
    this.syncStaffVisibility();
    this.audio.playCash();
    this.showToast(
      staffId === 'busser' ? 'Busser Helper hired!' : 'Barista Helper hired!',
      'good',
    );
    this.persist();
    this.emitHud();
  }

  public toggleStaff(staffId: StaffId): void {
    const next = toggleStaffActive(this.staff, staffId);
    if (next === this.staff) return;
    this.staff = next;
    this.syncStaffVisibility();
    this.audio.playPickup();
    this.persist();
    this.emitHud();
  }

  private syncSummaryMoney(): void {
    if (this.summary) {
      const wages = getDailyStaffWages(this.staff);
      this.summary = {
        ...this.summary,
        endingMoney: this.money,
        staffWages: wages,
        isBankrupt: this.money < 0,
      };
    }
  }

  private syncChalkboardMenu(): void {
    const items = this.activeMenus
      .map((id) => MENU_CATALOG.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => ({ label: m.shortLabel, price: m.price }));
    this.mats.updateChalkboardMenu(items);
  }

  public toggleMenuForToday(menuId: MenuId): void {
    const next = toggleActiveMenu(this.activeMenus, this.unlockedMenus, menuId);
    if (next === this.activeMenus) return;
    this.activeMenus = next;
    this.syncChalkboardMenu();
    this.persist();
    this.emitHud();
  }

  public buyMenuUnlock(menuId: MenuId): void {
    const res = purchaseMenuUnlock(this.money, this.unlockedMenus, this.activeMenus, menuId);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.unlockedMenus = res.unlockedMenus;
    this.activeMenus = res.activeMenus;
    this.syncSummaryMoney();
    this.audio.playCash();
    this.syncChalkboardMenu();
    this.persist();
    this.emitHud();
  }

  public buyExpansion(expansionId: ExpansionId): void {
    const res = purchaseExpansion(this.money, this.expansions, expansionId);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.expansions = res.expansions;
    this.obstacles = buildStaticObstacles(this.stations, this.expansions);

    const nextSeats = getActiveSeats(this.expansions);
    const existingIds = new Set(this.seats.map((s) => s.id));
    for (const seat of nextSeats) {
      if (!existingIds.has(seat.id)) {
        this.seats.push(seat);
      }
    }

    this.applyExpansionsToScene();
    this.syncSummaryMoney();
    this.audio.playCash();
    if (expansionId === 'patio') {
      this.spawnBurst(-2.2, 0.85, 7.6, 0xf6cf65, 18);
    } else {
      this.spawnBurst(8.8, 0.85, 0.8, 0xf6cf65, 18);
    }
    const item = EXPANSION_CATALOG.find((e) => e.id === expansionId);
    this.showToast(`${item?.label ?? 'Cafe Expansion'} built!`, 'good');
    this.persist();
    this.emitHud();
  }

  public buyUpgrade(upgradeId: UpgradeId): void {
    const res = purchaseUpgrade(this.money, this.upgrades, upgradeId);
    if (!res.ok) {
      this.audio.playBurnWarn();
      return;
    }
    this.money = res.money;
    this.upgrades = res.upgrades;
    this.syncSummaryMoney();
    this.audio.playCash();
    this.persist();
    this.emitHud();
  }

  public restartFreshCafe(): void {
    this.money = ECONOMY.startingMoney;
    this.day = 1;
    this.unlockedMenus = ['fried_steak'];
    this.activeMenus = ['fried_steak'];
    this.upgrades = defaultUpgrades();
    this.staff = defaultStaff();
    this.expansions = defaultExpansions();
    this.starRating = 3.0;
    this.starDayStart = 3.0;
    this.totalOrdersAllTime = 0;
    this.bestDayEarnings = 0;
    this.syncChalkboardMenu();
    this.syncStaffVisibility();
    this.applyExpansionsToScene();
    this.startNewDay(false, true);
  }

  public startNewDay(advanceDayNumber: boolean, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    if (advanceDayNumber) {
      this.day += 1;
    }

    // Clear existing customers & table plates
    for (const [id, vis] of this.customerVisuals) {
      this.scene.remove(vis.rig.root);
      this.scene.remove(vis.bubble);
      if (vis.servedPlate) {
        vis.servedPlate.parent?.remove(vis.servedPlate);
      }
      this.customerVisuals.delete(id);
    }
    this.customers = [];
    for (const [, dirtyMesh] of this.seatDirtyVisuals) {
      dirtyMesh.parent?.remove(dirtyMesh);
    }
    this.seatDirtyVisuals.clear();
    for (const [, anchor] of this.cafe.tablePlateAnchors) {
      while (anchor.children.length > 0) {
        anchor.remove(anchor.children[0]);
      }
    }
    this.seats = getActiveSeats(this.expansions);

    // Reset stations cleanly
    this.stations = createInitialStations();
    this.obstacles = buildStaticObstacles(this.stations, this.expansions);
    this.syncAllStationVisuals();

    // Reset player to spacious open kitchen aisle facing south
    this.playerX = 0.0;
    this.playerZ = -2.25;
    this.playerRotY = 0.0;
    this.playerHeld = null;
    this.playerRig.setHeldVisual(null, this.mats);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerRotY;

    this.startingMoney = this.money;
    this.starDayStart = this.starRating;
    this.comboStreak = 0;
    this.bestCombo = 0;
    this.missionBonusEarned = 0;
    this.floatingPopups = [];
    this.dailyEvent = getDailyEvent(this.day, this.unlockedMenus);
    this.missions = generateDailyMissions(this.day, this.unlockedMenus);
    this.dayEarnings = 0;
    this.ordersCompleted = 0;
    this.ordersMissed = 0;
    this.burntItems = 0;
    this.cafeOpen = true;
    this.dayTimeRemaining = ECONOMY.dayDurationSec;
    this.spawnTimer = getDayPacing(this.day, false, this.expansions).firstSpawnDelaySec;
    this.lastRushKind = null;
    this.summary = null;
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;

    // Reset AI staff helpers to home positions
    for (const actor of this.staffActors.values()) {
      actor.x = actor.homeX;
      actor.z = actor.homeZ;
      actor.held = null;
      actor.task = 'idle';
      actor.targetId = null;
      actor.path = [];
      actor.rig.setHeldVisual(null, this.mats);
    }
    this.syncStaffVisibility();

    this.phase = 'playing';
    this.audio.startMusic();

    this.syncBodyState();
    this.showToast(`Day ${this.day} · ${this.dailyEvent.label}!`, 'info');
    this.persist();
    this.emitHud();
  }

  public endDay(): void {
    if (this.phase === 'gameover') return;
    this.audio.stopMusic();
    // Auto-collect any pending cash tips left at the register
    const cashier = this.stations.find((s) => s.kind === 'cashier');
    if (cashier && cashier.pendingCash > 0) {
      this.money += cashier.pendingCash;
      this.dayEarnings += cashier.pendingCash;
      cashier.pendingCash = 0;
    }

    const grossEarnings = this.dayEarnings;
    const varietyBonusRate = getVarietyBonusRate(this.activeMenus.length);
    const varietyBonus = Math.round(grossEarnings * varietyBonusRate);
    const staffWages = getDailyStaffWages(this.staff);
    const rentBill = getDailyRent(this.day);
    const netProfit = grossEarnings + varietyBonus - rentBill - staffWages;
    this.money += varietyBonus - rentBill - staffWages;

    if (grossEarnings + varietyBonus > this.bestDayEarnings) {
      this.bestDayEarnings = grossEarnings + varietyBonus;
    }

    const finishedDay = this.day;
    const isBankrupt = this.money < 0;
    const missionsCompleted = this.missions.filter((m) => m.completed).length;
    const starDelta = Math.round((this.starRating - this.starDayStart) * 100) / 100;

    this.summary = {
      day: finishedDay,
      startingMoney: this.startingMoney,
      grossEarnings,
      varietyBonusRate,
      varietyBonus,
      missionBonus: this.missionBonusEarned,
      staffWages,
      rentBill,
      netProfit,
      endingMoney: this.money,
      earnings: grossEarnings + varietyBonus,
      ordersCompleted: this.ordersCompleted,
      ordersMissed: this.ordersMissed,
      burntItems: this.burntItems,
      bestCombo: this.bestCombo,
      starRating: this.starRating,
      starDelta,
      missionsCompleted,
      isBankrupt,
    };

    // Advance & persist next day immediately so Return to Title or reload keeps progress!
    if (!isBankrupt) {
      this.day = finishedDay + 1;
    }

    this.phase = 'gameover';
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.audio.playDayComplete();
    this.persist();
    this.syncBodyState();
    this.emitHud();
  }

  private syncBodyState(): void {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = this.phase;
    }
  }

  private showToast(text: string, tone: 'good' | 'warn' | 'info'): void {
    this.toastId += 1;
    this.toast = { id: this.toastId, text, tone };
    this.toastTimer = 2.4;
  }

  private spawnFloatingPopup(
    worldX: number,
    worldY: number,
    worldZ: number,
    text: string,
    tone: FloatingPopup['tone'],
    subtext?: string,
  ): void {
    this.popupCounter += 1;
    this.floatingPopups.push({
      id: this.popupCounter,
      text,
      subtext,
      tone,
      worldX,
      worldY,
      worldZ,
      age: 0,
      life: 1.45,
    });
    if (this.floatingPopups.length > 12) {
      this.floatingPopups.shift();
    }
  }

  private processMissionEvent(
    event:
      | { type: 'served'; dish: MenuId; isRush: boolean; comboStreak: number }
      | { type: 'cleared_plate' },
  ): void {
    const newlyCompleted = advanceMissions(this.missions, event);
    for (const m of newlyCompleted) {
      this.money += m.reward;
      this.dayEarnings += m.reward;
      this.missionBonusEarned += m.reward;
      this.audio.playMissionComplete();
      this.spawnBurst(this.playerX, 1.85, this.playerZ, 0x63b568, 16);
      this.spawnFloatingPopup(
        this.playerX,
        2.35,
        this.playerZ,
        `+$${m.reward}`,
        'combo',
        'Mission Done!',
      );
      this.showToast(`★ Mission Done: ${m.label} (+$${m.reward})`, 'good');
      this.persist();
    }
  }

  private persist(): void {
    saveProgress({
      money: this.money,
      day: this.day,
      totalOrders: this.totalOrdersAllTime,
      bestDayEarnings: this.bestDayEarnings,
      starRating: this.starRating,
      quality: this.quality,
      muted: this.audio.isMuted(),
      musicMuted: this.audio.isMusicMuted(),
      unlockedMenus: this.unlockedMenus,
      activeMenus: this.activeMenus,
      upgrades: this.upgrades,
      staff: this.staff,
      expansions: this.expansions,
      customization: this.customization,
    });
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();

    const prompt = findNearestInteraction(
      this.playerX,
      this.playerZ,
      this.playerHeld,
      this.stations,
      this.customers,
      this.seats,
      this.unlockedMenus,
    );
    if (!prompt) return;

    if (prompt.targetType === 'seat') {
      const seat = this.seats.find((s) => s.id === prompt.targetId);
      if (!seat || !seat.dirtyPlate || this.playerHeld) return;
      seat.dirtyPlate = false;
      const dirtyMesh = this.seatDirtyVisuals.get(seat.id);
      if (dirtyMesh) {
        dirtyMesh.parent?.remove(dirtyMesh);
        this.seatDirtyVisuals.delete(seat.id);
      }
      this.playerHeld = { kind: 'dirty_plate' };
      this.playerRig.setHeldVisual('dirty_plate', this.mats);
      this.playerRotY = Math.atan2(seat.plateX - this.playerX, seat.plateZ - this.playerZ);
      this.playerRig.actionTimer = 0.25;
      this.playerRig.actionKind = 'pickup';
      this.audio.playPickup();
      this.processMissionEvent({ type: 'cleared_plate' });
      this.showToast('Cleared dirty plate — wash at Dish Sink!', 'info');
      this.emitHud();
      return;
    }

    if (prompt.targetType === 'customer') {
      const cust = this.customers.find((c) => c.id === prompt.targetId);
      if (!cust || !this.playerHeld) return;
      const dish = this.playerHeld.kind;
      if (
        dish !== 'plated_steak' &&
        dish !== 'plated_garlic_steak' &&
        dish !== 'house_latte' &&
        dish !== 'berry_cake' &&
        dish !== 'plated_burnt'
      ) {
        return;
      }

      this.playerRotY = Math.atan2(cust.x - this.playerX, cust.z - this.playerZ);
      this.playerRig.actionTimer = 0.28;
      this.playerRig.actionKind = 'serve';
      this.playerHeld = null;
      this.playerRig.setHeldVisual(null, this.mats);

      this.completeCustomerServe(cust, dish, 'player');
      this.emitHud();
      return;
    }

    const station = this.stations.find((s) => s.id === prompt.targetId);
    if (!station) return;

    const prevKind = station.kind;
    const { newHeld, result } = applyStationInteraction(station, this.playerHeld, this.unlockedMenus);
    if (!result.handled) return;

    this.playerHeld = newHeld;
    this.playerRig.setHeldVisual(this.playerHeld?.kind ?? null, this.mats);
    this.playerRotY = Math.atan2(station.x - this.playerX, station.z - this.playerZ);
    this.playerRig.actionTimer = 0.28;
    this.playerRig.actionKind = prevKind === 'stove' ? 'cook' : 'pickup';

    if (result.burntIncrement) {
      this.burntItems += result.burntIncrement;
    }
    if (result.earnedMoney) {
      this.money += result.earnedMoney;
      this.dayEarnings += result.earnedMoney;
      this.screenShake = Math.min(0.4, this.screenShake + 0.14);
      this.spawnBurst(station.x, 1.45, station.z, 0xf6cf65, 14);
      this.spawnFloatingPopup(station.x, 1.85, station.z, `+$${result.earnedMoney}`, 'cash', 'Tips');
      this.persist();
    }

    if (result.sound === 'pickup') this.audio.playPickup();
    else if (result.sound === 'place') this.audio.playPlace();
    else if (result.sound === 'plate') this.audio.playPlate();
    else if (result.sound === 'sizzle') {
      this.audio.playSizzle();
      this.spawnBurst(station.x, 1.15, station.z, 0xfff5e4, 6);
    } else if (result.sound === 'cash') this.audio.playCash();
    else if (result.sound === 'trash') this.audio.playTrash();
    else if (result.sound === 'error') this.audio.playBurnWarn();

    if (result.message) {
      this.showToast(result.message, result.tone ?? 'info');
    }

    this.syncStationVisual(station);
    this.emitHud();
  }

  private completeCustomerServe(
    cust: CustomerData,
    dish: 'plated_steak' | 'plated_garlic_steak' | 'house_latte' | 'berry_cake' | 'plated_burnt',
    source: 'player' | 'barista',
  ): void {
    const rushNow = getRushHourStatus(this.day, this.dayTimeRemaining, ECONOMY.dayDurationSec);
    const isFresh = dish !== 'plated_burnt';
    const rushBonus = rushNow.active && isFresh ? ECONOMY.rushHourTip : 0;
    const coupleBonus =
      cust.kind === 'couple' &&
      cust.groupId !== null &&
      isFresh &&
      this.customers.some(
        (other) => other.id !== cust.id && other.groupId === cust.groupId && other.hasFood,
      )
        ? ECONOMY.coupleBonusTip
        : 0;
    const eventBonus = getEventDishBonus(this.dailyEvent, dish, cust.kind);

    let comboBonus = 0;
    if (isFresh) {
      this.comboStreak += 1;
      if (this.comboStreak > this.bestCombo) this.bestCombo = this.comboStreak;
      comboBonus = getComboBonusTip(this.comboStreak);
      const starGain = cust.kind === 'critic' ? 0.25 : 0.08;
      this.starRating = updateStarRating(this.starRating, starGain);
      if (comboBonus > 0) {
        this.audio.playCombo(this.comboStreak);
        this.spawnFloatingPopup(
          cust.x,
          2.25,
          cust.z,
          `${this.comboStreak}× COMBO`,
          'combo',
          `+$${comboBonus}`,
        );
      }
      if (cust.kind === 'critic') {
        this.spawnFloatingPopup(cust.x, 2.7, cust.z, '★ +0.25', 'star', 'Critic Loved It!');
      }
    } else {
      this.comboStreak = 0;
      const starDrop = cust.kind === 'critic' ? -0.4 : -0.18;
      this.starRating = updateStarRating(this.starRating, starDrop);
      this.spawnFloatingPopup(cust.x, 2.25, cust.z, `★ ${starDrop.toFixed(2)}`, 'warn', 'Burnt!');
    }

    cust.hasFood = true;
    cust.servedDish = dish;
    cust.state = 'EATING';
    cust.stateTimer = ECONOMY.eatDurationSec;
    cust.paymentAmount =
      calculateOrderPayment(dish, cust.patience, cust.kind) +
      rushBonus +
      coupleBonus +
      eventBonus +
      comboBonus;

    // Place finished dish visibly on the dining table in front of the customer!
    const vis = this.customerVisuals.get(cust.id);
    if (vis && cust.seatId) {
      const anchor = this.cafe.tablePlateAnchors.get(cust.seatId);
      if (anchor) {
        const plateMesh = buildItemMesh(dish, this.mats);
        plateMesh.scale.setScalar(dish === 'house_latte' ? 1.0 : 0.95);
        anchor.add(plateMesh);
        vis.servedPlate = plateMesh;
      }
      vis.bubble.visible = false;
    }

    this.audio.playServe();
    this.spawnBurst(
      cust.x,
      1.35,
      cust.z,
      isFresh ? 0xf6cf65 : 0x777777,
      coupleBonus > 0 || eventBonus > 0 ? 18 : 10,
    );

    if (isFresh) {
      this.processMissionEvent({
        type: 'served',
        dish: cust.orderItem,
        isRush: rushNow.active,
        comboStreak: this.comboStreak,
      });
    }

    const extras: string[] = [];
    if (comboBonus > 0) extras.push(`+$${comboBonus} ${this.comboStreak}×`);
    if (eventBonus > 0) extras.push(`+$${eventBonus} Event`);
    if (rushBonus > 0) extras.push(`+$${rushBonus} Rush`);
    if (coupleBonus > 0) extras.push(`+$${coupleBonus} Couple`);
    if (cust.kind === 'critic' && isFresh) extras.push('2× Critic');
    if (source === 'barista') extras.push('Helper');

    this.showToast(
      !isFresh
        ? cust.kind === 'critic'
          ? `Burnt dish! Critic ${cust.name} pays $0!`
          : `Served burnt steak to ${cust.name}`
        : extras.length > 0
          ? `Served ${MENU_LABELS[cust.orderItem]} to ${cust.name}! (${extras.join(', ')})`
          : `Served ${MENU_LABELS[cust.orderItem]} to ${cust.name}!`,
      isFresh ? 'good' : 'warn',
    );
  }

  private createCustomerEntity(
    seat: SeatDef,
    kind: CustomerKind,
    groupId: string | null,
    zOffset: number,
  ): void {
    this.customerCounter += 1;
    const id = `cust_${this.customerCounter}`;
    const name =
      kind === 'critic'
        ? `Critic ${CUSTOMER_NAMES[(this.customerCounter - 1) % CUSTOMER_NAMES.length]}`
        : CUSTOMER_NAMES[(this.customerCounter - 1) % CUSTOMER_NAMES.length];
    const archetypeIndex = (this.customerCounter - 1) % CUSTOMER_STYLES.length;
    seat.occupiedBy = id;

    const pool: MenuId[] = this.activeMenus.length > 0 ? this.activeMenus : ['fried_steak'];
    const orderItem = pool[Math.floor(Math.random() * pool.length)];
    const stats = getEffectiveStats(this.upgrades);
    const openingPatienceMult = this.dailyEvent.id === 'cozy_opening' ? 1.12 : 1.0;
    const starPatienceMult = 0.92 + (this.starRating - 1) * 0.04; // 0.92..1.08
    const basePatience = stats.customerPatienceSec * openingPatienceMult * starPatienceMult;

    const isPatioSeat = seat.tableNumber === 5 || seat.tableNumber === 6;
    const cust: CustomerData = {
      id,
      name,
      kind,
      groupId,
      archetypeIndex,
      state: 'ENTERING',
      x: ROOM_BOUNDS.doorX + (zOffset > 0 ? 0.22 : 0),
      z: ROOM_BOUNDS.outsideZ - 0.15 + zOffset,
      rotationY: Math.PI,
      speed: kind === 'critic' ? 2.2 : 2.05,
      seatId: seat.id,
      tableNumber: seat.tableNumber,
      stateTimer: 0,
      patience: 1,
      maxPatience: kind === 'critic' ? basePatience * 0.7 : basePatience,
      orderItem,
      hasFood: false,
      servedDish: null,
      paymentAmount: 0,
      paidAtRegister: false,
      path: [{ x: ROOM_BOUNDS.doorX, z: isPatioSeat ? 6.65 : 4.75 }],
    };

    this.customers.push(cust);

    const style = kind === 'critic' ? CRITIC_STYLE : CUSTOMER_STYLES[archetypeIndex];
    const rig = createCharacterRig(style, this.mats, false);
    rig.root.position.set(cust.x, 0, cust.z);
    rig.root.rotation.y = cust.rotationY;
    this.scene.add(rig.root);

    const bubble = buildOrderBubble(this.mats, orderItem);
    bubble.visible = false;
    this.scene.add(bubble);

    this.customerVisuals.set(id, { rig, bubble, servedPlate: null });
  }

  private spawnCustomer(): void {
    const cleanSeats = this.seats.filter((s) => s.occupiedBy === null && !s.dirtyPlate);
    if (cleanSeats.length === 0) return;

    const rush = getRushHourStatus(this.day, this.dayTimeRemaining, ECONOMY.dayDurationSec);
    const pacing = getDayPacing(this.day, rush.active, this.expansions);
    const hasActiveCritic = this.customers.some((c) => c.kind === 'critic');

    // Find tables where BOTH seats are empty and clean (eligible for Couples on Day 2+)
    const freeTables = new Map<string, SeatDef[]>();
    for (const s of cleanSeats) {
      const list = freeTables.get(s.tableId) ?? [];
      list.push(s);
      freeTables.set(s.tableId, list);
    }
    const emptyPairs = Array.from(freeTables.values()).filter((pair) => pair.length === 2);

    const criticChance = this.dailyEvent.id === 'critic_day' ? 0.36 : 0.18;
    const roll = Math.random();
    if (this.day >= 2 && !hasActiveCritic && roll < criticChance) {
      this.createCustomerEntity(cleanSeats[0], 'critic', null, 0);
      this.audio.playDoorBell();
      this.showToast('★ Food Critic arrived! (0.7× patience, 2× pay!)', 'warn');
      return;
    }

    if (
      this.day >= 2 &&
      emptyPairs.length > 0 &&
      this.customers.length + 2 <= pacing.maxCustomers &&
      roll < criticChance + 0.3
    ) {
      const pair = emptyPairs[0];
      const groupId = `grp_${this.customerCounter + 1}`;
      this.createCustomerEntity(pair[0], 'couple', groupId, 0);
      this.createCustomerEntity(pair[1], 'couple', groupId, 0.55);
      this.audio.playDoorBell();
      this.showToast(`♥ Couple seated at Table ${pair[0].tableNumber}! (+$${ECONOMY.coupleBonusTip} bonus)`, 'info');
      return;
    }

    this.createCustomerEntity(cleanSeats[0], 'solo', null, 0);
    this.audio.playDoorBell();
  }

  private updateCustomers(dt: number): void {
    // Track whether any customer is passing near the entrance doors
    let doorBusy = false;

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const vis = this.customerVisuals.get(c.id);
      if (!vis) continue;

      if (Math.hypot(c.x - ROOM_BOUNDS.doorX, c.z - ROOM_BOUNDS.doorZ) < 1.85) {
        doorBusy = true;
      }

      const seat = this.seats.find((s) => s.id === c.seatId);

      switch (c.state) {
        case 'ENTERING': {
          const arrived = this.moveAlongPath(c, dt);
          vis.rig.updateAnimation(dt, 'walk', false, 1);
          if (arrived) {
            c.state = 'FINDING_TABLE';
          }
          break;
        }

        case 'FINDING_TABLE': {
          if (seat) {
            c.path = findPath(c.x, c.z, seat.standX, seat.standZ, this.obstacles, 0.34, this.expansions);
            c.state = 'WALKING_TO_TABLE';
          } else {
            c.state = 'LEAVING';
            c.path = findPath(c.x, c.z, ROOM_BOUNDS.doorX, 4.75, this.obstacles, 0.34, this.expansions);
            c.path.push({ x: ROOM_BOUNDS.doorX, z: ROOM_BOUNDS.outsideZ });
          }
          break;
        }

        case 'WALKING_TO_TABLE': {
          const arrived = this.moveAlongPath(c, dt);
          vis.rig.updateAnimation(dt, 'walk', false, 1);
          if (arrived && seat) {
            c.x = seat.seatX;
            c.z = seat.seatZ;
            c.rotationY = Math.atan2(seat.faceX, seat.faceZ);
            c.state = 'SITTING';
            c.stateTimer = 0.55;
          }
          break;
        }

        case 'SITTING': {
          vis.rig.updateAnimation(dt, 'sit', false, 0);
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.state = 'ORDERING';
            c.stateTimer = ECONOMY.orderThinkSec;
          }
          break;
        }

        case 'ORDERING': {
          vis.rig.updateAnimation(dt, 'sit', false, 0);
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.state = 'WAITING_FOR_FOOD';
            c.patience = 1;
            vis.bubble.visible = true;
          }
          break;
        }

        case 'WAITING_FOR_FOOD': {
          vis.rig.updateAnimation(dt, 'sit', false, 0);
          c.patience = Math.max(0, c.patience - dt / c.maxPatience);
          // Float & gently orient order bubble toward isometric camera
          vis.bubble.position.set(
            c.x,
            2.12 + Math.sin(this.tourTime * 3.6 + i) * 0.08,
            c.z,
          );
          vis.bubble.quaternion.copy(this.camera.quaternion);

          if (c.patience <= 0) {
            vis.bubble.visible = false;
            this.ordersMissed += 1;
            this.comboStreak = 0;
            const drop = c.kind === 'critic' ? -0.45 : -0.25;
            this.starRating = updateStarRating(this.starRating, drop);
            this.spawnFloatingPopup(c.x, 2.2, c.z, `★ ${drop.toFixed(2)}`, 'warn', 'Walked Out');
            this.showToast(`${c.name} waited too long and left`, 'warn');
            if (seat) {
              seat.occupiedBy = null;
              c.x = seat.standX;
              c.z = seat.standZ;
            }
            const exitZ = seat && (seat.tableNumber === 5 || seat.tableNumber === 6) ? 6.85 : 4.75;
            c.state = 'LEAVING';
            c.path = findPath(c.x, c.z, ROOM_BOUNDS.doorX, exitZ, this.obstacles, 0.34, this.expansions);
            c.path.push({ x: ROOM_BOUNDS.doorX, z: ROOM_BOUNDS.outsideZ });
          }
          break;
        }

        case 'EATING': {
          vis.rig.updateAnimation(dt, 'eat', false, 0);
          // Delicate rising steam on freshly served hot dishes
          if (
            seat &&
            (c.servedDish === 'plated_steak' ||
              c.servedDish === 'plated_garlic_steak' ||
              c.servedDish === 'house_latte') &&
            Math.random() < dt * 2.2
          ) {
            this.spawnParticle(
              seat.plateX + (Math.random() - 0.5) * 0.14,
              1.02,
              seat.plateZ + (Math.random() - 0.5) * 0.14,
              (Math.random() - 0.5) * 0.06,
              0.55,
              (Math.random() - 0.5) * 0.06,
              0.85,
              0.34,
              0xfff8ef,
            );
          }
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.state = 'PAYING';
            c.stateTimer = 0.7;
            // Swap served dish for a dirty plate left on the table
            if (vis.servedPlate) {
              vis.servedPlate.parent?.remove(vis.servedPlate);
              vis.servedPlate = null;
            }
            if (seat) {
              seat.dirtyPlate = true;
              const anchor = this.cafe.tablePlateAnchors.get(seat.id);
              if (anchor && !this.seatDirtyVisuals.has(seat.id)) {
                const dirty = buildDirtyPlateMesh(this.mats);
                dirty.scale.setScalar(0.95);
                anchor.add(dirty);
                this.seatDirtyVisuals.set(seat.id, dirty);
              }
            }
          }
          break;
        }

        case 'PAYING': {
          vis.rig.updateAnimation(dt, 'sit', false, 0);
          c.stateTimer -= dt;
          if (c.stateTimer <= 0 && !c.paidAtRegister) {
            c.paidAtRegister = true;
            const amount = c.paymentAmount || ECONOMY.steakPrice;
            this.money += amount;
            this.dayEarnings += amount;
            this.ordersCompleted += 1;
            this.totalOrdersAllTime += 1;

            // Bonus tip accumulates on the cashier counter for satisfying collection!
            const dishTip =
              c.servedDish === 'berry_cake'
                ? 4
                : c.servedDish === 'plated_garlic_steak'
                  ? 3
                  : c.servedDish === 'plated_steak' || c.servedDish === 'house_latte'
                    ? 2
                    : 0;
            const criticTip =
              c.kind === 'critic' && c.servedDish !== 'plated_burnt'
                ? ECONOMY.criticBonusTip
                : 0;
            const bonusTip = dishTip + criticTip;
            if (bonusTip > 0) {
              const cashier = this.stations.find((s) => s.kind === 'cashier');
              if (cashier) {
                cashier.pendingCash += bonusTip;
                this.syncStationVisual(cashier);
              }
            }

            this.audio.playCash();
            this.spawnBurst(c.x, 1.55, c.z, 0xf6cf65, 14);
            this.spawnFloatingPopup(
              c.x,
              1.95,
              c.z,
              `+$${amount}`,
              'cash',
              bonusTip > 0 ? `+$${bonusTip} tip` : undefined,
            );
            this.showToast(
              bonusTip > 0
                ? `${c.name} paid $${amount}! (+$${bonusTip} tip at Cashier)`
                : `${c.name} paid $${amount}!`,
              'good',
            );
            this.persist();

            if (seat) {
              seat.occupiedBy = null;
              c.x = seat.standX;
              c.z = seat.standZ;
            }
            const exitZ = seat && (seat.tableNumber === 5 || seat.tableNumber === 6) ? 6.85 : 4.75;
            c.state = 'LEAVING';
            c.path = findPath(c.x, c.z, ROOM_BOUNDS.doorX, exitZ, this.obstacles, 0.34, this.expansions);
            c.path.push({ x: ROOM_BOUNDS.doorX, z: ROOM_BOUNDS.outsideZ });
          }
          break;
        }

        case 'LEAVING': {
          const arrived = this.moveAlongPath(c, dt);
          vis.rig.updateAnimation(dt, 'walk', false, 1);
          if (arrived) {
            this.scene.remove(vis.rig.root);
            this.scene.remove(vis.bubble);
            if (vis.servedPlate) {
              vis.servedPlate.parent?.remove(vis.servedPlate);
            }
            this.customerVisuals.delete(c.id);
            this.customers.splice(i, 1);
            continue;
          }
          break;
        }
      }

      vis.rig.root.position.set(c.x, 0, c.z);
      vis.rig.root.rotation.y = c.rotationY;
    }

    // Smoothly swing double entrance doors open when a customer walks through
    const targetDoor = doorBusy ? 1.05 : 0;
    this.doorOpenAmount += (targetDoor - this.doorOpenAmount) * (1 - Math.exp(-7 * dt));
    this.cafe.doorLeft.rotation.y = this.doorOpenAmount;
    this.cafe.doorRight.rotation.y = -this.doorOpenAmount;
  }

  private moveAlongPath(c: CustomerData, dt: number): boolean {
    if (c.path.length === 0) return true;
    const wp = c.path[0];
    const dx = wp.x - c.x;
    const dz = wp.z - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.14) {
      c.path.shift();
      return c.path.length === 0;
    }
    const step = Math.min(dist, c.speed * dt);
    c.x += (dx / dist) * step;
    c.z += (dz / dist) * step;
    const targetRot = Math.atan2(dx, dz);
    let diff = targetRot - c.rotationY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    c.rotationY += diff * Math.min(1, 10 * dt);
    return false;
  }

  private moveActorAlongPath(actor: StaffActor, dt: number): boolean {
    if (actor.path.length === 0) return true;
    const wp = actor.path[0];
    const dx = wp.x - actor.x;
    const dz = wp.z - actor.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.16) {
      actor.path.shift();
      return actor.path.length === 0;
    }
    const step = Math.min(dist, actor.speed * dt);
    actor.x += (dx / dist) * step;
    actor.z += (dz / dist) * step;
    const targetRot = Math.atan2(dx, dz);
    let diff = targetRot - actor.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    actor.rotY += diff * Math.min(1, 10 * dt);
    return false;
  }

  private updateStaff(dt: number): void {
    const busser = this.staffActors.get('busser');
    if (busser && this.staff.busser.hired && this.staff.busser.active) {
      this.updateBusserAI(busser, dt);
      busser.rig.root.position.set(busser.x, 0, busser.z);
      busser.rig.root.rotation.y = busser.rotY;
    }
    const barista = this.staffActors.get('barista');
    if (barista && this.staff.barista.hired && this.staff.barista.active) {
      this.updateBaristaAI(barista, dt);
      barista.rig.root.position.set(barista.x, 0, barista.z);
      barista.rig.root.rotation.y = barista.rotY;
    }
  }

  private updateBusserAI(actor: StaffActor, dt: number): void {
    const sink = this.stations.find((s) => s.kind === 'sink');
    if (actor.task === 'to_sink') {
      const arrived = this.moveActorAlongPath(actor, dt);
      actor.rig.updateAnimation(dt, arrived ? 'idle' : 'walk', true, 1);
      if (arrived && sink) {
        if (sink.dirtyCount < 6) {
          sink.dirtyCount += 1;
          actor.held = null;
          actor.rig.setHeldVisual(null, this.mats);
          actor.task = 'idle';
          actor.targetId = null;
          this.syncStationVisual(sink);
          this.audio.playPlace();
          this.spawnBurst(sink.x - 0.1, 1.2, sink.z, 0x8ad8fa, 5);
        }
      }
      return;
    }

    if (actor.task === 'to_seat_clear' && actor.targetId) {
      const seat = this.seats.find((s) => s.id === actor.targetId);
      if (!seat || !seat.dirtyPlate || seat.occupiedBy) {
        actor.task = 'idle';
        actor.targetId = null;
        actor.path = [];
        return;
      }
      const arrived = this.moveActorAlongPath(actor, dt);
      actor.rig.updateAnimation(dt, arrived ? 'idle' : 'walk', false, 1);
      if (arrived) {
        seat.dirtyPlate = false;
        const dirtyMesh = this.seatDirtyVisuals.get(seat.id);
        if (dirtyMesh) {
          dirtyMesh.parent?.remove(dirtyMesh);
          this.seatDirtyVisuals.delete(seat.id);
        }
        actor.held = { kind: 'dirty_plate' };
        actor.rig.setHeldVisual('dirty_plate', this.mats);
        this.processMissionEvent({ type: 'cleared_plate' });
        this.audio.playPickup();
        if (sink) {
          actor.task = 'to_sink';
          actor.targetId = sink.id;
          actor.path = findPath(
            actor.x,
            actor.z,
            sink.interactX,
            sink.interactZ,
            this.obstacles,
            0.32,
            this.expansions,
          );
        }
      }
      return;
    }

    // Idle: look for any dirty plate left on an empty seat
    const dirtySeat = this.seats.find((s) => s.dirtyPlate && !s.occupiedBy);
    if (dirtySeat) {
      actor.task = 'to_seat_clear';
      actor.targetId = dirtySeat.id;
      actor.path = findPath(
        actor.x,
        actor.z,
        dirtySeat.standX,
        dirtySeat.standZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
      actor.rig.updateAnimation(dt, 'walk', false, 0.8);
      return;
    }

    const arrivedHome = this.moveActorAlongPath(actor, dt);
    if (arrivedHome && Math.hypot(actor.x - actor.homeX, actor.z - actor.homeZ) > 0.35) {
      actor.path = findPath(
        actor.x,
        actor.z,
        actor.homeX,
        actor.homeZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
    }
    actor.rig.updateAnimation(dt, arrivedHome ? 'idle' : 'walk', actor.held !== null, 0.7);
  }

  private updateBaristaAI(actor: StaffActor, dt: number): void {
    const coffee = this.stations.find((s) => s.kind === 'coffee_bar');
    const pastry = this.stations.find((s) => s.kind === 'pastry_case');

    // If holding a finished drink/pastry, deliver it to the matching waiting customer
    if (actor.held?.kind === 'house_latte' || actor.held?.kind === 'berry_cake') {
      const targetMenu: MenuId = actor.held.kind;
      let cust = this.customers.find(
        (c) => c.id === actor.targetId && c.state === 'WAITING_FOR_FOOD' && c.orderItem === targetMenu,
      );
      if (!cust) {
        cust = this.customers
          .filter((c) => c.state === 'WAITING_FOR_FOOD' && c.orderItem === targetMenu)
          .sort((a, b) => a.patience - b.patience)[0];
        if (cust) {
          const seat = this.seats.find((s) => s.id === cust!.seatId);
          actor.targetId = cust.id;
          actor.task = 'to_customer_serve';
          actor.path = findPath(
            actor.x,
            actor.z,
            seat ? seat.standX : cust.x,
            seat ? seat.standZ : cust.z,
            this.obstacles,
            0.32,
            this.expansions,
          );
        } else {
          // Put held item back down gently on serving counter if available, or wait at home
          actor.rig.updateAnimation(dt, 'idle', true, 0);
          return;
        }
      }
      const arrived = this.moveActorAlongPath(actor, dt);
      actor.rig.updateAnimation(dt, arrived ? 'idle' : 'walk', true, 1);
      if (arrived) {
        const dish = actor.held.kind;
        actor.held = null;
        actor.rig.setHeldVisual(null, this.mats);
        actor.task = 'idle';
        actor.targetId = null;
        this.completeCustomerServe(cust, dish, 'barista');
      }
      return;
    }

    if (actor.task === 'to_station_pickup' && actor.targetId) {
      const st = this.stations.find((s) => s.id === actor.targetId);
      if (!st) {
        actor.task = 'idle';
        return;
      }
      const arrived = this.moveActorAlongPath(actor, dt);
      actor.rig.updateAnimation(dt, arrived ? 'idle' : 'walk', false, 1);
      if (arrived) {
        if (st.kind === 'coffee_bar' && st.brewState === 'ready') {
          st.brewState = 'idle';
          st.brewProgress = 0;
          actor.held = { kind: 'house_latte' };
          actor.rig.setHeldVisual('house_latte', this.mats);
          this.syncStationVisual(st);
          this.audio.playPickup();
        } else if (st.kind === 'pastry_case' && st.bakeState === 'ready') {
          st.bakeState = 'idle';
          st.bakeProgress = 0;
          actor.held = { kind: 'berry_cake' };
          actor.rig.setHeldVisual('berry_cake', this.mats);
          this.syncStationVisual(st);
          this.audio.playPickup();
        }
        actor.task = 'idle';
        actor.targetId = null;
      }
      return;
    }

    if (actor.task === 'to_station_start' && actor.targetId) {
      const st = this.stations.find((s) => s.id === actor.targetId);
      if (!st) {
        actor.task = 'idle';
        return;
      }
      const arrived = this.moveActorAlongPath(actor, dt);
      actor.rig.updateAnimation(dt, arrived ? 'idle' : 'walk', false, 1);
      if (arrived) {
        if (st.kind === 'coffee_bar' && st.brewState === 'idle' && this.unlockedMenus.includes('house_latte')) {
          st.brewState = 'brewing';
          st.brewProgress = 0;
          this.syncStationVisual(st);
          this.audio.playSizzle();
        } else if (st.kind === 'pastry_case' && st.bakeState === 'idle' && this.unlockedMenus.includes('berry_cake')) {
          st.bakeState = 'baking';
          st.bakeProgress = 0;
          this.syncStationVisual(st);
          this.audio.playSizzle();
        }
        actor.task = 'idle';
        actor.targetId = null;
      }
      return;
    }

    // Idle decisions: prioritize picking up ready orders for waiting customers, then starting idle machines
    const needsLatte = this.customers.some(
      (c) => (c.state === 'WAITING_FOR_FOOD' || c.state === 'ORDERING') && c.orderItem === 'house_latte',
    );
    const needsCake = this.customers.some(
      (c) => (c.state === 'WAITING_FOR_FOOD' || c.state === 'ORDERING') && c.orderItem === 'berry_cake',
    );

    if (needsLatte && coffee?.brewState === 'ready') {
      actor.task = 'to_station_pickup';
      actor.targetId = coffee.id;
      actor.path = findPath(
        actor.x,
        actor.z,
        coffee.interactX,
        coffee.interactZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
      return;
    }
    if (needsCake && pastry?.bakeState === 'ready') {
      actor.task = 'to_station_pickup';
      actor.targetId = pastry.id;
      actor.path = findPath(
        actor.x,
        actor.z,
        pastry.interactX,
        pastry.interactZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
      return;
    }
    if (needsLatte && coffee?.brewState === 'idle' && this.unlockedMenus.includes('house_latte')) {
      actor.task = 'to_station_start';
      actor.targetId = coffee.id;
      actor.path = findPath(
        actor.x,
        actor.z,
        coffee.interactX,
        coffee.interactZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
      return;
    }
    if (needsCake && pastry?.bakeState === 'idle' && this.unlockedMenus.includes('berry_cake')) {
      actor.task = 'to_station_start';
      actor.targetId = pastry.id;
      actor.path = findPath(
        actor.x,
        actor.z,
        pastry.interactX,
        pastry.interactZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
      return;
    }

    const arrivedHome = this.moveActorAlongPath(actor, dt);
    if (arrivedHome && Math.hypot(actor.x - actor.homeX, actor.z - actor.homeZ) > 0.35) {
      actor.path = findPath(
        actor.x,
        actor.z,
        actor.homeX,
        actor.homeZ,
        this.obstacles,
        0.32,
        this.expansions,
      );
    }
    actor.rig.updateAnimation(dt, arrivedHome ? 'idle' : 'walk', false, 0.7);
  }

  private updatePlayer(dt: number): void {
    // Combine keyboard + virtual joystick in isometric screen space
    let inputX = this.joyX;
    let inputY = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    const len = Math.hypot(inputX, inputY);
    let moving = false;
    let moveMag = 0;

    if (len > 0.08) {
      moving = true;
      moveMag = Math.min(1, len);
      const nx = inputX / Math.max(1, len);
      const ny = inputY / Math.max(1, len);

      // Project screen direction (right/down) onto world XZ relative to isometric camera yaw!
      const forward = _vec3.copy(this.camPosOffset).setY(0).normalize().negate();
      const fx = forward.x;
      const fz = forward.z;
      const rx = -fz;
      const rz = fx;

      const worldDX = rx * nx - fx * ny;
      const worldDZ = rz * nx - fz * ny;
      const wLen = Math.hypot(worldDX, worldDZ) || 1;
      const stats = getEffectiveStats(this.upgrades);
      const vx = (worldDX / wLen) * stats.playerSpeed * moveMag;
      const vz = (worldDZ / wLen) * stats.playerSpeed * moveMag;

      const resolved = resolveActorPosition(
        this.playerX + vx * dt,
        this.playerZ + vz * dt,
        ECONOMY.playerRadius,
        this.obstacles,
        false,
        this.expansions,
      );
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const targetRot = Math.atan2(worldDX, worldDZ);
      let diff = targetRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * Math.min(1, 14 * dt);

      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.audio.playFootstep();
        this.footstepTimer = moveMag > 0.8 ? 0.3 : 0.4;
      }
    }

    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerRotY;

    const animState = moving ? (moveMag > 0.85 ? 'run' : 'walk') : 'idle';
    this.playerRig.updateAnimation(dt, animState, this.playerHeld !== null, moveMag);
  }

  private updateStations(dt: number): void {
    this.steamTimer += dt;
    const emitSteam = this.steamTimer >= 0.28;
    if (emitSteam) this.steamTimer = 0;
    const stats = getEffectiveStats(this.upgrades);

    for (const s of this.stations) {
      if (s.kind === 'stove' && s.panState === 'cooking') {
        const { transitionedTo } = advanceCooking(s, dt, stats);
        if (transitionedTo === 'cooked') {
          this.audio.playCookedDing();
          this.showToast(
            `${s.label}: ${s.panRecipe === 'garlic_steak' ? 'Garlic Steak' : 'Steak'} is READY!`,
            'good',
          );
          this.spawnBurst(s.x, 1.25, s.z, 0xf6cf65, 10);
          this.syncStationVisual(s);
        } else if (transitionedTo === 'burnt') {
          this.audio.playBurnWarn();
          this.showToast(`${s.label}: Steak burnt! Discard it.`, 'warn');
          this.spawnBurst(s.x, 1.25, s.z, 0x3b3532, 10);
          this.syncStationVisual(s);
        }

        if (emitSteam) {
          if (s.foodState === 'burnt') {
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.22, 1.15, s.z, 0.08, 0.9, 0.05, 1.0, 0.95, 0x3a3634);
          } else if (s.foodState === 'cooked') {
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.34, 1.24, s.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.18, 0.92, (Math.random() - 0.5) * 0.18, 0.78, 0.58, 0xf6cf65);
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.18, 1.16, s.z, 0, 0.75, 0, 0.8, 0.55, 0xfff8ef);
          } else {
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.22, 1.14, s.z, (Math.random() - 0.5) * 0.12, 0.82, (Math.random() - 0.5) * 0.12, 0.9, 0.72, 0xfff8ef);
          }
        }
      } else if (s.kind === 'coffee_bar') {
        if (s.brewState === 'brewing') {
          const { readyNow } = advanceBrewing(s, dt, stats);
          if (readyNow) {
            this.audio.playCookedDing();
            this.showToast('Espresso Bar: House Latte is READY!', 'good');
            this.spawnBurst(s.x - 0.25, 1.35, s.z + 0.15, 0xf6cf65, 8);
            this.syncStationVisual(s);
          }
        }
        if (emitSteam) {
          if (s.brewState === 'brewing') {
            this.spawnParticle(s.x - 0.25, 1.32, s.z + 0.18, (Math.random() - 0.5) * 0.08, 0.72, 0, 0.85, 0.55, 0xf6e8d4);
          } else if (s.brewState === 'ready') {
            this.spawnParticle(s.x - 0.25 + (Math.random() - 0.5) * 0.18, 1.28, s.z + 0.18, 0, 0.85, 0, 0.75, 0.48, 0xf6cf65);
          } else if (Math.random() < 0.35) {
            this.spawnParticle(s.x - 0.25, 1.56, s.z - 0.08, 0, 0.45, 0, 1.1, 0.42, 0xfff8ee);
          }
        }
      } else if (s.kind === 'prep_counter' && s.prepState === 'prepping') {
        const { readyNow } = advancePrep(s, dt);
        if (readyNow) {
          this.audio.playPlate();
          this.showToast('Prep Counter: Garlic Raw Steak ready!', 'good');
          this.spawnBurst(s.x, 1.25, s.z, 0x7cb868, 8);
          this.syncStationVisual(s);
        } else if (emitSteam) {
          this.spawnParticle(s.x + (Math.random() - 0.5) * 0.22, 1.12, s.z, (Math.random() - 0.5) * 0.1, 0.65, 0, 0.65, 0.42, 0xf9de70);
        }
      } else if (s.kind === 'pastry_case') {
        if (s.bakeState === 'baking') {
          const { readyNow } = advanceBaking(s, dt);
          if (readyNow) {
            this.audio.playCookedDing();
            this.showToast('Pastry Oven: Berry Pastry is READY!', 'good');
            this.spawnBurst(s.x, 1.35, s.z, 0xe87ba8, 10);
            this.syncStationVisual(s);
          }
        }
        if (emitSteam) {
          if (s.bakeState === 'baking') {
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.2, 1.35, s.z, 0, 0.68, 0, 0.8, 0.48, 0xffe4ee);
          } else if (s.bakeState === 'ready') {
            this.spawnParticle(s.x + (Math.random() - 0.5) * 0.22, 1.32, s.z, 0, 0.8, 0, 0.72, 0.45, 0xf6cf65);
          }
        }
      } else if (s.kind === 'sink' && s.dirtyCount > 0) {
        const plateStorage = this.stations.find((st) => st.kind === 'plate_storage');
        const { washedOne } = advanceWashing(s, dt, plateStorage);
        if (washedOne) {
          this.audio.playPlate();
          this.spawnBurst(s.x - 0.1, 1.22, s.z, 0x8ad8fa, 7);
          this.syncStationVisual(s);
          if (plateStorage) this.syncStationVisual(plateStorage);
        } else if (emitSteam) {
          this.spawnParticle(
            s.x - 0.1 + (Math.random() - 0.5) * 0.28,
            1.14,
            s.z + (Math.random() - 0.5) * 0.18,
            (Math.random() - 0.5) * 0.08,
            0.55,
            0,
            0.7,
            0.44,
            0xb8ebff,
          );
        }
      }
    }
  }

  private syncAllStationVisuals(): void {
    for (const s of this.stations) {
      this.syncStationVisual(s);
    }
  }

  private syncStationVisual(s: StationData): void {
    const vis = this.cafe.stationVisuals.get(s.id);
    if (!vis) return;

    // Counter resting item
    const nextItemKind = s.item?.kind ?? null;
    if (vis.currentItemKind !== nextItemKind) {
      while (vis.itemAnchor.children.length > 0) {
        vis.itemAnchor.remove(vis.itemAnchor.children[0]);
      }
      vis.currentItemKind = nextItemKind;
      if (nextItemKind) {
        const mesh = buildItemMesh(nextItemKind, this.mats);
        vis.itemAnchor.add(mesh);
      }
    }

    // Stove burner glow & steak in frying pan
    if (s.kind === 'stove' && vis.burnerRing && vis.panSteakAnchor) {
      if (s.panState === 'cooking') {
        vis.burnerRing.material =
          s.foodState === 'cooked'
            ? this.mats.stoveGlowReady
            : s.foodState === 'burnt'
              ? this.mats.stoveGlowBurnt
              : this.mats.stoveGlowOn;
      } else {
        vis.burnerRing.material = this.mats.stoveGlowOff;
      }

      const nextFoodKey =
        s.panState === 'cooking' && s.foodState
          ? `${s.foodState}:${s.panRecipe ?? 'fried_steak'}`
          : null;
      if (vis.currentFoodState !== nextFoodKey) {
        while (vis.panSteakAnchor.children.length > 0) {
          vis.panSteakAnchor.remove(vis.panSteakAnchor.children[0]);
        }
        vis.currentFoodState = nextFoodKey;
        if (s.panState === 'cooking' && s.foodState) {
          const isGarlic = s.panRecipe === 'garlic_steak';
          const kind =
            s.foodState === 'raw'
              ? isGarlic
                ? 'seasoned_steak'
                : 'raw_steak'
              : s.foodState === 'cooked'
                ? isGarlic
                  ? 'cooked_garlic_steak'
                  : 'cooked_steak'
                : 'burnt_steak';
          const steak = buildItemMesh(kind, this.mats);
          vis.panSteakAnchor.add(steak);
        }
      }
    }

    // Espresso cup visual while brewing / ready
    if (s.kind === 'coffee_bar' && vis.brewCupAnchor) {
      const nextBrew = s.brewState === 'idle' ? null : s.brewState;
      if (vis.currentBrewState !== nextBrew) {
        while (vis.brewCupAnchor.children.length > 0) {
          vis.brewCupAnchor.remove(vis.brewCupAnchor.children[0]);
        }
        vis.currentBrewState = nextBrew;
        if (nextBrew) {
          const cup = buildItemMesh('house_latte', this.mats);
          cup.scale.setScalar(nextBrew === 'ready' ? 1.05 : 0.92);
          vis.brewCupAnchor.add(cup);
        }
      }
    }

    // Cashier tip stack visibility
    if (s.kind === 'cashier' && vis.cashStack) {
      vis.cashStack.visible = s.pendingCash > 0;
    }

    // Dynamic plate shelf stack visibility
    if (s.kind === 'plate_storage' && vis.plateStackMeshes) {
      vis.plateStackMeshes.forEach((mesh, idx) => {
        mesh.visible = idx < s.cleanPlates;
      });
    }

    // Pastry Oven baking / ready cake visual
    if (s.kind === 'pastry_case' && vis.bakeCakeAnchor) {
      const nextBake = s.bakeState === 'idle' ? null : s.bakeState;
      if (vis.currentBakeState !== nextBake) {
        while (vis.bakeCakeAnchor.children.length > 0) {
          vis.bakeCakeAnchor.remove(vis.bakeCakeAnchor.children[0]);
        }
        vis.currentBakeState = nextBake;
        if (nextBake) {
          const cake = buildItemMesh('berry_cake', this.mats);
          cake.scale.setScalar(nextBake === 'ready' ? 1.12 : 0.85);
          vis.bakeCakeAnchor.add(cake);
        }
      }
    }

    // Dish Sink dirty stack visual
    if (s.kind === 'sink' && vis.dirtyStackAnchor) {
      if (vis.currentDirtyCount !== s.dirtyCount) {
        while (vis.dirtyStackAnchor.children.length > 0) {
          vis.dirtyStackAnchor.remove(vis.dirtyStackAnchor.children[0]);
        }
        vis.currentDirtyCount = s.dirtyCount;
        const count = Math.min(s.dirtyCount, 5);
        for (let i = 0; i < count; i++) {
          const p = buildDirtyPlateMesh(this.mats);
          p.scale.setScalar(0.88);
          p.position.y = i * 0.045;
          vis.dirtyStackAnchor.add(p);
        }
      }
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    color: number,
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = life;
    p.scale = scale;
    p.color = color;
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 1.4;
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(ang) * spd,
        1.6 + Math.random() * 1.5,
        Math.sin(ang) * spd,
        0.55 + Math.random() * 0.25,
        0.65 + Math.random() * 0.35,
        color,
      );
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = 1 - p.age / p.life;
      const s = p.scale * (0.4 + ratio * 0.85);
      _vec3.set(p.x, p.y, p.z);
      _scale.setScalar(s);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.color));
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private positionTitleCamera(elapsed: number): void {
    const sway = Math.sin(elapsed * 0.28) * 1.4;
    const baseLookX = this.expansions.eastWing ? 1.5 : 0.0;
    const baseLookZ = this.expansions.patio ? 0.65 : -0.35;
    this.camera.position.set(baseLookX + 14.5 + sway, 14.2, baseLookZ + 16.5 - sway * 0.35);
    // Slightly higher look target shifts the cafe down cleanly below the title SVG!
    this.camera.lookAt(baseLookX, 1.35, baseLookZ);
  }

  private updateCameraFollow(dt: number): void {
    // Gently track player while keeping most of the cozy cafe framed
    const maxClampX = this.expansions.eastWing ? 4.4 : 2.5;
    const maxClampZ = this.expansions.patio ? 3.5 : 1.8;
    const desiredX = THREE.MathUtils.clamp(this.playerX * 0.46, -2.5, maxClampX);
    const desiredZ = THREE.MathUtils.clamp(this.playerZ * 0.46, -1.8, maxClampZ);
    const k = 1 - Math.exp(-5.0 * dt);
    this.camTarget.x += (desiredX - this.camTarget.x) * k;
    this.camTarget.z += (desiredZ - this.camTarget.z) * k;

    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0.001) {
      this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
      const mag = this.screenShake * this.screenShake * 0.55;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    this.camera.position.set(
      this.camTarget.x + this.camPosOffset.x + shakeX,
      this.camTarget.y + this.camPosOffset.y + shakeY,
      this.camTarget.z + this.camPosOffset.z,
    );
    this.camera.lookAt(this.camTarget.x, this.camTarget.y, this.camTarget.z);
  }

  private updateHighlightRing(prompt: InteractionPrompt | null): void {
    if (!prompt || this.phase !== 'playing') {
      this.highlightRing.visible = false;
      return;
    }
    this.highlightRing.visible = true;
    this.highlightRing.position.set(prompt.worldX, 0.048, prompt.worldZ);
    const pulse = 1 + Math.sin(this.tourTime * 6.5) * 0.06;
    this.highlightRing.scale.setScalar(pulse);
    const mat = this.highlightRing.material as THREE.MeshBasicMaterial;
    if (prompt.accent === 'serve' || prompt.accent === 'cash') mat.color.setHex(0x63b568);
    else if (prompt.accent === 'trash') mat.color.setHex(0xe46c55);
    else if (prompt.accent === 'cook') mat.color.setHex(0xf29f3d);
    else mat.color.setHex(0xf6cf65);
  }

  private projectToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    _vec3.set(x, y, z).project(this.camera);
    const visible = _vec3.z >= -1 && _vec3.z <= 1;
    return {
      x: ((_vec3.x + 1) * 0.5) * this.viewW,
      y: ((-_vec3.y + 1) * 0.5) * this.viewH,
      visible,
    };
  }

  private emitHud(): void {
    const prompt =
      this.phase === 'playing'
        ? findNearestInteraction(
            this.playerX,
            this.playerZ,
            this.playerHeld,
            this.stations,
            this.customers,
            this.seats,
            this.unlockedMenus,
          )
        : null;

    this.updateHighlightRing(prompt);

    const projectedPrompt = prompt
      ? this.projectToScreen(prompt.worldX, prompt.worldY + 0.35, prompt.worldZ)
      : null;

    const cashier = this.stations.find((s) => s.kind === 'cashier');

    const plateStorage = this.stations.find((s) => s.kind === 'plate_storage');
    const dirtyPlatesOnTables = this.seats.filter((s) => s.dirtyPlate).length;

    const activeOrders = this.customers
      .filter((c) => c.state === 'WAITING_FOR_FOOD' || c.state === 'ORDERING' || c.state === 'EATING')
      .map((c) => ({
        customerId: c.id,
        customerName: c.name,
        kind: c.kind,
        tableNumber: c.tableNumber ?? 1,
        state: c.state,
        patience: c.patience,
        orderItem: c.orderItem,
        dish: MENU_LABELS[c.orderItem],
      }));

    const cookingMeters: StationMeterHud[] = [];
    for (const s of this.stations) {
      if (s.kind === 'stove' && s.panState === 'cooking' && s.foodState) {
        const proj = this.projectToScreen(s.x, 1.62, s.z);
        cookingMeters.push({
          stationId: s.id,
          stationKind: 'stove',
          label: s.label,
          foodState: s.foodState,
          progress: s.cookProgress,
          worldX: s.x,
          worldY: 1.62,
          worldZ: s.z,
          screenX: proj.x,
          screenY: proj.y,
          screenVisible: proj.visible,
        });
      } else if (s.kind === 'coffee_bar' && (s.brewState === 'brewing' || s.brewState === 'ready')) {
        const proj = this.projectToScreen(s.x - 0.25, 1.82, s.z);
        cookingMeters.push({
          stationId: s.id,
          stationKind: 'espresso',
          label: 'Espresso',
          foodState: s.brewState === 'ready' ? 'cooked' : 'raw',
          progress: s.brewState === 'ready' ? 1 : s.brewProgress,
          worldX: s.x - 0.25,
          worldY: 1.82,
          worldZ: s.z,
          screenX: proj.x,
          screenY: proj.y,
          screenVisible: proj.visible,
        });
      } else if (s.kind === 'prep_counter' && (s.prepState === 'prepping' || s.prepState === 'ready')) {
        const proj = this.projectToScreen(s.x, 1.56, s.z);
        cookingMeters.push({
          stationId: s.id,
          stationKind: 'prep',
          label: 'Prep',
          foodState: s.prepState === 'ready' ? 'cooked' : 'raw',
          progress: s.prepState === 'ready' ? 1 : s.prepProgress,
          worldX: s.x,
          worldY: 1.56,
          worldZ: s.z,
          screenX: proj.x,
          screenY: proj.y,
          screenVisible: proj.visible,
        });
      } else if (s.kind === 'pastry_case' && (s.bakeState === 'baking' || s.bakeState === 'ready')) {
        const proj = this.projectToScreen(s.x, 1.88, s.z);
        cookingMeters.push({
          stationId: s.id,
          stationKind: 'bake',
          label: 'Pastry',
          foodState: s.bakeState === 'ready' ? 'cooked' : 'raw',
          progress: s.bakeState === 'ready' ? 1 : s.bakeProgress,
          worldX: s.x,
          worldY: 1.88,
          worldZ: s.z,
          screenX: proj.x,
          screenY: proj.y,
          screenVisible: proj.visible,
        });
      } else if (s.kind === 'sink' && s.dirtyCount > 0) {
        const proj = this.projectToScreen(s.x, 1.68, s.z);
        cookingMeters.push({
          stationId: s.id,
          stationKind: 'sink',
          label: `Sink (${s.dirtyCount})`,
          foodState: 'raw',
          progress: s.washProgress,
          extraCount: s.dirtyCount,
          worldX: s.x,
          worldY: 1.68,
          worldZ: s.z,
          screenX: proj.x,
          screenY: proj.y,
          screenVisible: proj.visible,
        });
      }
    }

    const customerMeters: CustomerMeterHud[] = [];
    for (const c of this.customers) {
      if (c.state !== 'ORDERING' && c.state !== 'WAITING_FOR_FOOD') continue;
      const proj = this.projectToScreen(c.x, c.state === 'WAITING_FOR_FOOD' ? 2.68 : 2.18, c.z);
      customerMeters.push({
        customerId: c.id,
        customerName: c.name,
        kind: c.kind,
        state: c.state,
        orderItem: c.orderItem,
        patience: c.patience,
        screenX: proj.x,
        screenY: proj.y,
        screenVisible: proj.visible,
      });
    }

    const rush = getRushHourStatus(this.day, this.dayTimeRemaining, ECONOMY.dayDurationSec);

    const floatingPopupsHud: FloatingPopupHud[] = this.floatingPopups
      .map((p) => {
        const t = p.age / p.life;
        const proj = this.projectToScreen(p.worldX, p.worldY + t * 1.15, p.worldZ);
        if (!proj.visible) return null;
        return {
          id: p.id,
          text: p.text,
          subtext: p.subtext,
          tone: p.tone,
          screenX: proj.x,
          screenY: proj.y,
          opacity: t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85),
          scale: t < 0.18 ? 0.75 + (t / 0.18) * 0.3 : 1.05 - t * 0.1,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    this.onHudUpdate({
      phase: this.phase,
      money: this.money,
      day: this.day,
      cafeOpen: this.cafeOpen,
      cafeClock: getCafeClockLabel(this.dayTimeRemaining, ECONOMY.dayDurationSec),
      dayTimeRemaining: Math.max(0, Math.ceil(this.dayTimeRemaining)),
      dayDuration: ECONOMY.dayDurationSec,
      rushHourActive: this.phase === 'playing' && rush.active,
      rushHourLabel: this.phase === 'playing' ? rush.label : null,
      heldItem: this.playerHeld,
      cleanPlates: plateStorage?.cleanPlates ?? ECONOMY.startingCleanPlates,
      dirtyPlatesOnTables,
      unlockedMenus: this.unlockedMenus,
      activeMenus: this.activeMenus,
      varietyBonusRate: getVarietyBonusRate(this.activeMenus.length),
      upgrades: this.upgrades,
      rentBill: getDailyRent(this.day),
      activeOrders,
      customerMeters,
      cookingMeters,
      prompt,
      projectedPrompt,
      pendingCash: cashier?.pendingCash ?? 0,
      ordersCompleted: this.ordersCompleted,
      dayEarnings: this.dayEarnings,
      burntItems: this.burntItems,
      starRating: this.starRating,
      comboStreak: this.comboStreak,
      bestCombo: this.bestCombo,
      dailyEvent: this.dailyEvent,
      missions: this.missions.map((m) => ({ ...m })),
      staff: {
        busser: { ...this.staff.busser },
        barista: { ...this.staff.barista },
      },
      staffWages: getDailyStaffWages(this.staff),
      expansions: { ...this.expansions },
      customization: {
        ...this.customization,
        unlockedWallThemes: [...this.customization.unlockedWallThemes],
        unlockedAwningThemes: [...this.customization.unlockedAwningThemes],
        unlockedFloorThemes: [...this.customization.unlockedFloorThemes],
        unlockedDecor: [...this.customization.unlockedDecor],
        activeDecor: [...this.customization.activeDecor],
      },
      floatingPopups: floatingPopupsHud,
      musicMuted: this.audio.isMusicMuted(),
      summary: this.summary,
      toast: this.toast,
    });
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.tourTime += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
      }
    }

    if (this.phase === 'title') {
      this.positionTitleCamera(this.tourTime);
      this.playerRig.updateAnimation(dt, 'idle', false, 0);
      this.city.updateCityLife(dt);
      // Ambient espresso steam on title screen for living world feel
      this.steamTimer += dt;
      if (this.steamTimer > 0.35) {
        this.steamTimer = 0;
        this.spawnParticle(1.0, 1.55, -4.5, 0, 0.5, 0, 1.1, 0.45, 0xfff8ee);
      }
      this.updateParticles(dt);
    } else if (this.phase === 'playing') {
      this.updatePlayer(dt);
      this.updateStations(dt);
      this.updateCustomers(dt);
      this.updateStaff(dt);
      this.city.updateCityLife(dt);
      this.updateParticles(dt);
      this.updateCameraFollow(dt);
      for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
        this.floatingPopups[i].age += dt;
        if (this.floatingPopups[i].age >= this.floatingPopups[i].life) {
          this.floatingPopups.splice(i, 1);
        }
      }

      // Day clock, Rush Hour transitions (Day 2+), & customer spawning
      if (this.cafeOpen) {
        this.dayTimeRemaining -= dt;
        const rush = getRushHourStatus(this.day, this.dayTimeRemaining, ECONOMY.dayDurationSec);
        if (rush.kind !== this.lastRushKind) {
          if (rush.active && rush.label) {
            this.audio.playDoorBell();
            this.showToast(`🔥 ${rush.label}! +$${ECONOMY.rushHourTip} Rush Tip!`, 'warn');
            // Pull next spawn forward slightly so rush feels lively right away
            this.spawnTimer = Math.min(this.spawnTimer, 2.0);
          } else if (this.lastRushKind !== null) {
            this.showToast('Rush Hour ended — breather time!', 'info');
          }
          this.lastRushKind = rush.kind;
        }

        this.spawnTimer -= dt;
        const pacing = getDayPacing(this.day, rush.active, this.expansions);
        if (
          this.spawnTimer <= 0 &&
          this.customers.length < pacing.maxCustomers &&
          this.dayTimeRemaining > 14
        ) {
          this.spawnCustomer();
          this.spawnTimer =
            pacing.minSpawnIntervalSec +
            Math.random() * (pacing.maxSpawnIntervalSec - pacing.minSpawnIntervalSec);
        }
        if (this.dayTimeRemaining <= 0 && this.customers.length === 0) {
          this.endDay();
        } else if (this.dayTimeRemaining <= -12) {
          // Graceful close if a guest lingered past closing
          this.endDay();
        }
      }

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.1) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (sync && state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.resizeObserver?.disconnect();

    this.mats.dispose();
    this.audio.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
