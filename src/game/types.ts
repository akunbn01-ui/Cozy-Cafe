export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FoodState = 'raw' | 'cooked' | 'burnt';

export type MenuId = 'fried_steak' | 'house_latte' | 'garlic_steak' | 'berry_cake';

export type CustomerKind = 'solo' | 'couple' | 'critic';

export type UpgradeId = 'fast_boots' | 'turbo_stove' | 'quick_espresso' | 'cozy_vibe';

export type UpgradeLevels = Record<UpgradeId, number>;

export type ItemKind =
  | 'raw_steak'
  | 'seasoned_steak'
  | 'cooked_steak'
  | 'cooked_garlic_steak'
  | 'burnt_steak'
  | 'empty_plate'
  | 'dirty_plate'
  | 'plated_steak'
  | 'plated_garlic_steak'
  | 'plated_burnt'
  | 'house_latte'
  | 'berry_cake';

export interface HeldItem {
  kind: ItemKind;
}

export type StationKind =
  | 'meat_storage'
  | 'prep_counter'
  | 'stove'
  | 'plate_storage'
  | 'serving_counter'
  | 'trash_bin'
  | 'cashier'
  | 'coffee_bar'
  | 'sink'
  | 'pastry_case';

export interface RectObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface StationData {
  id: string;
  kind: StationKind;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  facingX: number;
  facingZ: number;
  interactX: number;
  interactZ: number;
  /** Item currently resting on counter/prep/serving station */
  item: HeldItem | null;
  /** Only for stove stations */
  panState: 'empty' | 'cooking';
  panRecipe: 'fried_steak' | 'garlic_steak' | null;
  foodState: FoodState | null;
  cookProgress: number; // 0..1 raw->cooked, 1..2 cooked->burnt
  /** Only for coffee_bar stations */
  brewState: 'idle' | 'brewing' | 'ready';
  brewProgress: number; // 0..1
  /** Only for prep_counter stations */
  prepState: 'idle' | 'prepping' | 'ready';
  prepProgress: number; // 0..1
  /** Only for pastry_case stations */
  bakeState: 'idle' | 'baking' | 'ready';
  bakeProgress: number; // 0..1
  /** Only for sink stations */
  dirtyCount: number;
  washProgress: number; // 0..1
  /** Only for plate_storage station */
  cleanPlates: number;
  /** Only for cashier station */
  pendingCash: number;
}

export type CustomerState =
  | 'ENTERING'
  | 'FINDING_TABLE'
  | 'WALKING_TO_TABLE'
  | 'SITTING'
  | 'ORDERING'
  | 'WAITING_FOR_FOOD'
  | 'EATING'
  | 'PAYING'
  | 'LEAVING';

export interface SeatDef {
  id: string;
  tableId: string;
  tableNumber: number;
  seatX: number;
  seatZ: number;
  standX: number;
  standZ: number;
  tableX: number;
  tableZ: number;
  faceX: number; // direction customer faces when seated (toward table center)
  faceZ: number;
  plateX: number; // where served plate rests on the table
  plateZ: number;
  occupiedBy: string | null;
  dirtyPlate: boolean;
}

export interface TableDef {
  id: string;
  number: number;
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface GridPoint {
  x: number;
  z: number;
}

export interface CustomerData {
  id: string;
  name: string;
  kind: CustomerKind;
  groupId: string | null;
  archetypeIndex: number;
  state: CustomerState;
  x: number;
  z: number;
  rotationY: number;
  speed: number;
  seatId: string | null;
  tableNumber: number | null;
  stateTimer: number;
  patience: number; // 0..1
  maxPatience: number;
  orderItem: MenuId;
  hasFood: boolean;
  servedDish: 'plated_steak' | 'plated_garlic_steak' | 'house_latte' | 'berry_cake' | 'plated_burnt' | null;
  paymentAmount: number;
  paidAtRegister: boolean;
  path: GridPoint[];
}

export interface InteractionPrompt {
  targetType: 'station' | 'customer' | 'seat';
  targetId: string;
  label: string;
  sublabel: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  accent: 'cook' | 'pickup' | 'place' | 'serve' | 'cash' | 'trash';
}

export interface DaySummary {
  day: number;
  startingMoney: number;
  grossEarnings: number;
  varietyBonusRate: number;
  varietyBonus: number;
  rentBill: number;
  netProfit: number;
  endingMoney: number;
  earnings: number;
  ordersCompleted: number;
  ordersMissed: number;
  burntItems: number;
  isBankrupt: boolean;
}

export interface PersistedProgress {
  money: number;
  day: number;
  totalOrders: number;
  bestDayEarnings: number;
  quality: GraphicsQuality;
  muted: boolean;
  unlockedMenus: MenuId[];
  activeMenus: MenuId[];
  upgrades: UpgradeLevels;
}

export interface StationMeterHud {
  stationId: string;
  stationKind: 'stove' | 'espresso' | 'prep' | 'bake' | 'sink';
  label: string;
  foodState: FoodState; // 'raw' = in progress, 'cooked' = ready, 'burnt' = burnt
  progress: number; // 0..1 working, 1..2 ready->burnt (stove)
  extraCount?: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  screenX: number;
  screenY: number;
  screenVisible: boolean;
}

export interface CustomerMeterHud {
  customerId: string;
  customerName: string;
  kind: CustomerKind;
  state: 'ORDERING' | 'WAITING_FOR_FOOD';
  orderItem: MenuId;
  patience: number; // 0..1
  screenX: number;
  screenY: number;
  screenVisible: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  money: number;
  day: number;
  cafeOpen: boolean;
  cafeClock: string;
  dayTimeRemaining: number;
  dayDuration: number;
  rushHourActive: boolean;
  rushHourLabel: string | null;
  heldItem: HeldItem | null;
  cleanPlates: number;
  dirtyPlatesOnTables: number;
  unlockedMenus: MenuId[];
  activeMenus: MenuId[];
  varietyBonusRate: number;
  upgrades: UpgradeLevels;
  rentBill: number;
  activeOrders: Array<{
    customerId: string;
    customerName: string;
    kind: CustomerKind;
    tableNumber: number;
    state: CustomerState;
    patience: number;
    orderItem: MenuId;
    dish: string;
  }>;
  customerMeters: CustomerMeterHud[];
  cookingMeters: StationMeterHud[];
  prompt: InteractionPrompt | null;
  projectedPrompt: { x: number; y: number; visible: boolean } | null;
  pendingCash: number;
  ordersCompleted: number;
  dayEarnings: number;
  burntItems: number;
  summary: DaySummary | null;
  toast: { id: number; text: string; tone: 'good' | 'warn' | 'info' } | null;
}

export interface MenuCatalogItem {
  id: MenuId;
  label: string;
  shortLabel: string;
  price: number;
  quickTip: number;
  unlockPrice: number;
  stepsHint: string;
  badgeColor: string;
}

export interface UpgradeCatalogItem {
  id: UpgradeId;
  label: string;
  effectHint: string;
  costs: [number, number, number];
  maxLevel: number;
}

export const MENU_CATALOG: MenuCatalogItem[] = [
  {
    id: 'fried_steak',
    label: 'Fried Steak',
    shortLabel: 'Steak',
    price: 16,
    quickTip: 3,
    unlockPrice: 0,
    stepsHint: 'Fridge → Stove → Plate',
    badgeColor: '#C9633B',
  },
  {
    id: 'house_latte',
    label: 'House Latte',
    shortLabel: 'Latte',
    price: 12,
    quickTip: 2,
    unlockPrice: 140,
    stepsHint: 'Espresso Bar (3s) → Serve',
    badgeColor: '#8B5A34',
  },
  {
    id: 'garlic_steak',
    label: 'Garlic Butter Steak',
    shortLabel: 'Garlic Steak',
    price: 26,
    quickTip: 5,
    unlockPrice: 260,
    stepsHint: 'Fridge → Prep (1.5s) → Stove → Plate',
    badgeColor: '#C9962B',
  },
  {
    id: 'berry_cake',
    label: 'Berry Pastry',
    shortLabel: 'Berry Cake',
    price: 32,
    quickTip: 6,
    unlockPrice: 360,
    stepsHint: 'Pastry Case (4s) → Serve',
    badgeColor: '#C95A87',
  },
];

export const UPGRADE_CATALOG: UpgradeCatalogItem[] = [
  {
    id: 'fast_boots',
    label: 'Fast Boots',
    effectHint: '+12% move speed / lv',
    costs: [90, 180, 320],
    maxLevel: 3,
  },
  {
    id: 'turbo_stove',
    label: 'Turbo Stove',
    effectHint: 'Faster cook & longer safe time',
    costs: [110, 220, 380],
    maxLevel: 3,
  },
  {
    id: 'quick_espresso',
    label: 'Quick Espresso',
    effectHint: 'Faster coffee brewing',
    costs: [120, 240, 400],
    maxLevel: 3,
  },
  {
    id: 'cozy_vibe',
    label: 'Cozy Vibe',
    effectHint: '+14% guest patience / lv',
    costs: [100, 200, 350],
    maxLevel: 3,
  },
];

export const ROOM_BOUNDS = {
  minX: -6.75,
  maxX: 6.75,
  minZ: -5.25,
  maxZ: 5.25,
  doorX: 1.85,
  doorZ: 5.5,
  outsideZ: 7.4,
} as const;

export const ECONOMY = {
  startingMoney: 25,
  rentBase: 30,
  rentStepPerDay: 10,
  steakPrice: 16,
  lattePrice: 12,
  garlicSteakPrice: 26,
  cakePrice: 32,
  burntSteakPrice: 4,
  quickBonusTip: 3,
  latteQuickTip: 2,
  garlicQuickTip: 5,
  cakeQuickTip: 6,
  rushHourTip: 2,
  coupleBonusTip: 5,
  criticBonusTip: 6,
  startingCleanPlates: 6,
  cookDurationSec: 5.2, // RAW -> COOKED
  burnDurationSec: 4.5, // COOKED -> BURNT (tighter challenging window)
  brewDurationSec: 3.0, // ESPRESSO IDLE -> READY (never burns)
  prepDurationSec: 1.5, // RAW STEAK -> SEASONED STEAK
  bakeDurationSec: 4.0, // BERRY CAKE (never burns)
  washDurationSec: 2.2, // DIRTY PLATE -> CLEAN PLATE
  eatDurationSec: 6.5,
  orderThinkSec: 2.2,
  customerPatienceSec: 58, // tighter challenging patience
  dayDurationSec: 240, // 4 full minutes per cafe day
  maxActiveCustomers: 4,
  playerSpeed: 4.3,
  playerRadius: 0.42,
  customerRadius: 0.36,
  interactRadius: 1.85,
} as const;

export const TABLES: TableDef[] = [
  { id: 'table_1', number: 1, x: -3.5, z: 2.35, width: 1.35, depth: 1.35 },
  { id: 'table_2', number: 2, x: 0.0, z: 2.45, width: 1.35, depth: 1.35 },
  { id: 'table_3', number: 3, x: 4.05, z: 0.85, width: 1.35, depth: 1.35 },
  { id: 'table_4', number: 4, x: 4.15, z: 3.35, width: 1.35, depth: 1.35 },
];

export const INITIAL_SEATS: SeatDef[] = [
  // Table 1 (West)
  {
    id: 'seat_1a',
    tableId: 'table_1',
    tableNumber: 1,
    seatX: -4.52,
    seatZ: 2.35,
    standX: -4.85,
    standZ: 1.55,
    tableX: -3.5,
    tableZ: 2.35,
    faceX: 1,
    faceZ: 0,
    plateX: -3.9,
    plateZ: 2.35,
    occupiedBy: null,
    dirtyPlate: false,
  },
  {
    id: 'seat_1b',
    tableId: 'table_1',
    tableNumber: 1,
    seatX: -2.48,
    seatZ: 2.35,
    standX: -2.05,
    standZ: 1.55,
    tableX: -3.5,
    tableZ: 2.35,
    faceX: -1,
    faceZ: 0,
    plateX: -3.1,
    plateZ: 2.35,
    occupiedBy: null,
    dirtyPlate: false,
  },
  // Table 2 (Center)
  {
    id: 'seat_2a',
    tableId: 'table_2',
    tableNumber: 2,
    seatX: -1.02,
    seatZ: 2.45,
    standX: -1.35,
    standZ: 1.55,
    tableX: 0.0,
    tableZ: 2.45,
    faceX: 1,
    faceZ: 0,
    plateX: -0.4,
    plateZ: 2.45,
    occupiedBy: null,
    dirtyPlate: false,
  },
  {
    id: 'seat_2b',
    tableId: 'table_2',
    tableNumber: 2,
    seatX: 1.02,
    seatZ: 2.45,
    standX: 1.45,
    standZ: 1.55,
    tableX: 0.0,
    tableZ: 2.45,
    faceX: -1,
    faceZ: 0,
    plateX: 0.4,
    plateZ: 2.45,
    occupiedBy: null,
    dirtyPlate: false,
  },
  // Table 3 (East North)
  {
    id: 'seat_3a',
    tableId: 'table_3',
    tableNumber: 3,
    seatX: 3.03,
    seatZ: 0.85,
    standX: 2.45,
    standZ: 0.85,
    tableX: 4.05,
    tableZ: 0.85,
    faceX: 1,
    faceZ: 0,
    plateX: 3.65,
    plateZ: 0.85,
    occupiedBy: null,
    dirtyPlate: false,
  },
  {
    id: 'seat_3b',
    tableId: 'table_3',
    tableNumber: 3,
    seatX: 5.07,
    seatZ: 0.85,
    standX: 5.45,
    standZ: 0.05,
    tableX: 4.05,
    tableZ: 0.85,
    faceX: -1,
    faceZ: 0,
    plateX: 4.45,
    plateZ: 0.85,
    occupiedBy: null,
    dirtyPlate: false,
  },
  // Table 4 (East South)
  {
    id: 'seat_4a',
    tableId: 'table_4',
    tableNumber: 4,
    seatX: 3.13,
    seatZ: 3.35,
    standX: 2.55,
    standZ: 3.35,
    tableX: 4.15,
    tableZ: 3.35,
    faceX: 1,
    faceZ: 0,
    plateX: 3.75,
    plateZ: 3.35,
    occupiedBy: null,
    dirtyPlate: false,
  },
  {
    id: 'seat_4b',
    tableId: 'table_4',
    tableNumber: 4,
    seatX: 5.17,
    seatZ: 3.35,
    standX: 5.55,
    standZ: 2.55,
    tableX: 4.15,
    tableZ: 3.35,
    faceX: -1,
    faceZ: 0,
    plateX: 4.55,
    plateZ: 3.35,
    occupiedBy: null,
    dirtyPlate: false,
  },
];

export function createInitialStations(): StationData[] {
  const base = {
    item: null as HeldItem | null,
    panState: 'empty' as const,
    panRecipe: null,
    foodState: null,
    cookProgress: 0,
    brewState: 'idle' as const,
    brewProgress: 0,
    prepState: 'idle' as const,
    prepProgress: 0,
    bakeState: 'idle' as const,
    bakeProgress: 0,
    dirtyCount: 0,
    washProgress: 0,
    cleanPlates: 0,
    pendingCash: 0,
  };

  return [
    {
      ...base,
      id: 'meat_storage',
      kind: 'meat_storage',
      label: 'Meat Fridge',
      x: -5.5,
      z: -4.45,
      width: 1.45,
      depth: 1.05,
      facingX: 0,
      facingZ: 1,
      interactX: -5.5,
      interactZ: -3.65,
    },
    {
      ...base,
      id: 'prep_counter',
      kind: 'prep_counter',
      label: 'Prep Counter',
      x: -3.9,
      z: -4.45,
      width: 1.5,
      depth: 1.05,
      facingX: 0,
      facingZ: 1,
      interactX: -3.9,
      interactZ: -3.65,
    },
    {
      ...base,
      id: 'stove_1',
      kind: 'stove',
      label: 'Stove 1',
      x: -2.25,
      z: -4.45,
      width: 1.45,
      depth: 1.05,
      facingX: 0,
      facingZ: 1,
      interactX: -2.25,
      interactZ: -3.65,
    },
    {
      ...base,
      id: 'stove_2',
      kind: 'stove',
      label: 'Stove 2',
      x: -0.65,
      z: -4.45,
      width: 1.45,
      depth: 1.05,
      facingX: 0,
      facingZ: 1,
      interactX: -0.65,
      interactZ: -3.65,
    },
    {
      ...base,
      id: 'coffee_bar',
      kind: 'coffee_bar',
      label: 'Espresso Bar',
      x: 1.25,
      z: -4.45,
      width: 1.85,
      depth: 1.05,
      facingX: 0,
      facingZ: 1,
      interactX: 1.25,
      interactZ: -3.65,
    },
    {
      ...base,
      id: 'cashier',
      kind: 'cashier',
      label: 'Cashier',
      x: 3.7,
      z: -4.2,
      width: 2.55,
      depth: 1.15,
      facingX: 0,
      facingZ: 1,
      interactX: 3.7,
      interactZ: -3.3,
    },
    {
      ...base,
      id: 'trash_bin',
      kind: 'trash_bin',
      label: 'Trash Bin',
      x: -6.05,
      z: -2.65,
      width: 0.9,
      depth: 0.9,
      facingX: 1,
      facingZ: 0,
      interactX: -5.3,
      interactZ: -2.65,
    },
    {
      ...base,
      id: 'plate_storage',
      kind: 'plate_storage',
      label: 'Plate Shelf',
      x: -6.0,
      z: -1.1,
      width: 1.0,
      depth: 1.6,
      facingX: 1,
      facingZ: 0,
      interactX: -5.2,
      interactZ: -1.1,
      cleanPlates: ECONOMY.startingCleanPlates,
    },
    {
      ...base,
      id: 'serving_counter_1',
      kind: 'serving_counter',
      label: 'Serving Counter',
      x: -2.85,
      z: -0.65,
      width: 1.55,
      depth: 0.92,
      facingX: 0,
      facingZ: 1,
      interactX: -2.85,
      interactZ: 0.05,
    },
    {
      ...base,
      id: 'serving_counter_2',
      kind: 'serving_counter',
      label: 'Serving Counter',
      x: -1.25,
      z: -0.65,
      width: 1.55,
      depth: 0.92,
      facingX: 0,
      facingZ: 1,
      interactX: -1.25,
      interactZ: 0.05,
    },
    {
      ...base,
      id: 'sink',
      kind: 'sink',
      label: 'Dish Sink',
      x: 0.25,
      z: -0.65,
      width: 1.35,
      depth: 0.92,
      facingX: 0,
      facingZ: 1,
      interactX: 0.25,
      interactZ: 0.05,
    },
    {
      ...base,
      id: 'pastry_case',
      kind: 'pastry_case',
      label: 'Pastry Oven',
      x: 5.95,
      z: -2.45,
      width: 1.05,
      depth: 1.55,
      facingX: -1,
      facingZ: 0,
      interactX: 5.1,
      interactZ: -2.45,
    },
  ];
}

export function buildStaticObstacles(stations: StationData[]): RectObstacle[] {
  const obs: RectObstacle[] = stations.map((s) => ({
    id: s.id,
    minX: s.x - s.width / 2,
    maxX: s.x + s.width / 2,
    minZ: s.z - s.depth / 2,
    maxZ: s.z + s.depth / 2,
  }));

  for (const t of TABLES) {
    obs.push({
      id: t.id,
      minX: t.x - t.width / 2,
      maxX: t.x + t.width / 2,
      minZ: t.z - t.depth / 2,
      maxZ: t.z + t.depth / 2,
    });
  }

  // Corner potted plants (east plant cleared below pastry oven)
  const plants = [
    { id: 'plant_sw', x: -6.0, z: 4.5, r: 0.45 },
    { id: 'plant_w', x: -6.05, z: 1.65, r: 0.42 },
    { id: 'plant_ne', x: 5.95, z: -4.25, r: 0.45 },
  ];
  for (const p of plants) {
    obs.push({
      id: p.id,
      minX: p.x - p.r,
      maxX: p.x + p.r,
      minZ: p.z - p.r,
      maxZ: p.z + p.r,
    });
  }

  return obs;
}

export const ITEM_LABELS: Record<ItemKind, string> = {
  raw_steak: 'Raw Steak',
  seasoned_steak: 'Garlic Raw Steak',
  cooked_steak: 'Cooked Steak',
  cooked_garlic_steak: 'Cooked Garlic Steak',
  burnt_steak: 'Burnt Steak',
  empty_plate: 'Clean Plate',
  dirty_plate: 'Dirty Plate',
  plated_steak: 'Fried Steak',
  plated_garlic_steak: 'Garlic Steak',
  plated_burnt: 'Burnt Dish',
  house_latte: 'House Latte',
  berry_cake: 'Berry Pastry',
};

export const MENU_LABELS: Record<MenuId, string> = {
  fried_steak: 'Fried Steak',
  house_latte: 'House Latte',
  garlic_steak: 'Garlic Steak',
  berry_cake: 'Berry Pastry',
};

export const CUSTOMER_NAMES = [
  'Maya',
  'Leo',
  'Hana',
  'Sam',
  'Chloe',
  'Omar',
  'Nora',
  'Ben',
];
