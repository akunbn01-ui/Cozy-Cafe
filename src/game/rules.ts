import {
  AWNING_THEMES,
  DECOR_CATALOG,
  EAST_WING_SEATS,
  ECONOMY,
  EXPANSION_CATALOG,
  FLOOR_THEMES,
  INITIAL_SEATS,
  ITEM_LABELS,
  MENU_CATALOG,
  MENU_LABELS,
  PATIO_SEATS,
  ROOM_BOUNDS,
  STAFF_CATALOG,
  UPGRADE_CATALOG,
  WALL_THEMES,
  type AwningThemeId,
  type CafeCustomization,
  type CafeExpansions,
  type CustomerData,
  type CustomerKind,
  type DailyEventDef,
  type DailyMission,
  type DecorId,
  type ExpansionId,
  type FloorThemeId,
  type FoodState,
  type GridPoint,
  type HeldItem,
  type InteractionPrompt,
  type MenuId,
  type PersistedProgress,
  type RectObstacle,
  type SeatDef,
  type StaffId,
  type StaffRoster,
  type StationData,
  type UpgradeId,
  type UpgradeLevels,
  type WallThemeId,
} from './types';

export interface EffectiveStats {
  playerSpeed: number;
  cookDurationSec: number;
  burnDurationSec: number;
  brewDurationSec: number;
  customerPatienceSec: number;
}

export function defaultUpgrades(): UpgradeLevels {
  return {
    fast_boots: 0,
    turbo_stove: 0,
    quick_espresso: 0,
    cozy_vibe: 0,
  };
}

export function getDailyRent(day: number): number {
  return ECONOMY.rentBase + Math.max(0, Math.floor(day) - 1) * ECONOMY.rentStepPerDay;
}

export function getVarietyBonusRate(activeMenuCount: number): number {
  if (activeMenuCount >= 4) return 0.4;
  if (activeMenuCount === 3) return 0.3;
  if (activeMenuCount === 2) return 0.15;
  return 0;
}

export function getEffectiveStats(upgrades: UpgradeLevels): EffectiveStats {
  const bootsLv = clamp(upgrades.fast_boots, 0, 3);
  const stoveLv = clamp(upgrades.turbo_stove, 0, 3);
  const espLv = clamp(upgrades.quick_espresso, 0, 3);
  const vibeLv = clamp(upgrades.cozy_vibe, 0, 3);

  const stoveMult = [1, 0.88, 0.76, 0.65][stoveLv];
  const espMult = [1, 0.84, 0.7, 0.58][espLv];

  return {
    playerSpeed: ECONOMY.playerSpeed * (1 + 0.12 * bootsLv),
    cookDurationSec: ECONOMY.cookDurationSec * stoveMult,
    burnDurationSec: ECONOMY.burnDurationSec + 1.2 * stoveLv,
    brewDurationSec: ECONOMY.brewDurationSec * espMult,
    customerPatienceSec: ECONOMY.customerPatienceSec * (1 + 0.14 * vibeLv),
  };
}

export function toggleActiveMenu(
  currentActive: MenuId[],
  unlockedMenus: MenuId[],
  menuId: MenuId,
): MenuId[] {
  if (!unlockedMenus.includes(menuId)) return currentActive;
  if (currentActive.includes(menuId)) {
    // Keep at least 1 active menu on Today's Menu
    if (currentActive.length <= 1) return currentActive;
    return currentActive.filter((id) => id !== menuId);
  }
  return [...currentActive, menuId];
}

export function purchaseMenuUnlock(
  money: number,
  unlockedMenus: MenuId[],
  activeMenus: MenuId[],
  menuId: MenuId,
): { ok: boolean; money: number; unlockedMenus: MenuId[]; activeMenus: MenuId[] } {
  const entry = MENU_CATALOG.find((m) => m.id === menuId);
  if (!entry || unlockedMenus.includes(menuId) || money < entry.unlockPrice) {
    return { ok: false, money, unlockedMenus, activeMenus };
  }
  return {
    ok: true,
    money: money - entry.unlockPrice,
    unlockedMenus: [...unlockedMenus, menuId],
    activeMenus: activeMenus.includes(menuId) ? activeMenus : [...activeMenus, menuId],
  };
}

export function purchaseUpgrade(
  money: number,
  upgrades: UpgradeLevels,
  upgradeId: UpgradeId,
): { ok: boolean; money: number; upgrades: UpgradeLevels } {
  const entry = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!entry) return { ok: false, money, upgrades };
  const lv = upgrades[upgradeId] ?? 0;
  if (lv >= entry.maxLevel) return { ok: false, money, upgrades };
  const cost = entry.costs[lv];
  if (money < cost) return { ok: false, money, upgrades };
  return {
    ok: true,
    money: money - cost,
    upgrades: { ...upgrades, [upgradeId]: lv + 1 },
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Resolves circle-vs-AABB collisions against all obstacles and keeps actor inside room walls
 * (unless allowOutsideDoor is true for entering/leaving customers).
 */
export function resolveActorPosition(
  x: number,
  z: number,
  radius: number,
  obstacles: RectObstacle[],
  allowOutsideDoor = false,
  expansions: CafeExpansions = { patio: false, eastWing: false },
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (const o of obstacles) {
      const closestX = clamp(rx, o.minX, o.maxX);
      const closestZ = clamp(rz, o.minZ, o.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Inside box: push out toward nearest edge
          const left = rx - o.minX;
          const right = o.maxX - rx;
          const top = rz - o.minZ;
          const bottom = o.maxZ - rz;
          const m = Math.min(left, right, top, bottom);
          if (m === left) rx = o.minX - radius;
          else if (m === right) rx = o.maxX + radius;
          else if (m === top) rz = o.minZ - radius;
          else rz = o.maxZ + radius;
        }
      }
    }
  }

  const maxRoomX = expansions.eastWing ? ROOM_BOUNDS.expandedMaxX : ROOM_BOUNDS.maxX;
  const inDoorBand = Math.abs(rx - ROOM_BOUNDS.doorX) < 0.85;

  if (expansions.patio && rz > ROOM_BOUNDS.maxZ + 0.1) {
    // Player/staff/customers on front patio terrace
    rx = clamp(rx, ROOM_BOUNDS.patioMinX + radius * 0.5, ROOM_BOUNDS.patioMaxX - radius * 0.5);
    const maxPatioZ = allowOutsideDoor && inDoorBand ? ROOM_BOUNDS.outsideZ + 0.6 : ROOM_BOUNDS.patioMaxZ - radius * 0.5;
    rz = clamp(rz, ROOM_BOUNDS.minZ + radius * 0.5, maxPatioZ);
  } else {
    rx = clamp(rx, ROOM_BOUNDS.minX + radius * 0.5, maxRoomX - radius * 0.5);
    if (allowOutsideDoor && inDoorBand) {
      rz = clamp(rz, ROOM_BOUNDS.minZ + radius * 0.5, ROOM_BOUNDS.outsideZ + 0.6);
    } else if (expansions.patio && inDoorBand) {
      // Allow walking cleanly out through the open front door onto the patio
      rz = clamp(rz, ROOM_BOUNDS.minZ + radius * 0.5, ROOM_BOUNDS.patioMaxZ - radius * 0.5);
    } else {
      rz = clamp(rz, ROOM_BOUNDS.minZ + radius * 0.5, ROOM_BOUNDS.maxZ - radius * 0.5);
    }
  }

  return { x: rx, z: rz };
}

/**
 * Advances cooking progress on a stove pan.
 * 0 -> 1: raw to cooked
 * 1 -> 2: cooked to burnt
 */
export function advanceCooking(
  station: StationData,
  dt: number,
  stats?: Pick<EffectiveStats, 'cookDurationSec' | 'burnDurationSec'>,
): { transitionedTo: FoodState | null } {
  if (station.kind !== 'stove' || station.panState !== 'cooking' || !station.foodState) {
    return { transitionedTo: null };
  }

  const cookSec = stats?.cookDurationSec ?? ECONOMY.cookDurationSec;
  const burnSec = stats?.burnDurationSec ?? ECONOMY.burnDurationSec;

  const prevState = station.foodState;
  if (station.cookProgress < 1) {
    station.cookProgress = Math.min(1, station.cookProgress + dt / cookSec);
    if (station.cookProgress >= 1) {
      station.foodState = 'cooked';
      return { transitionedTo: 'cooked' };
    }
  } else if (station.cookProgress < 2) {
    station.cookProgress = Math.min(2, station.cookProgress + dt / burnSec);
    if (station.cookProgress >= 2) {
      station.foodState = 'burnt';
      return { transitionedTo: 'burnt' };
    }
  }

  return { transitionedTo: station.foodState !== prevState ? station.foodState : null };
}

/**
 * Advances brewing on the Espresso Bar (never burns!).
 */
export function advanceBrewing(
  station: StationData,
  dt: number,
  stats?: Pick<EffectiveStats, 'brewDurationSec'>,
): { readyNow: boolean } {
  if (station.kind !== 'coffee_bar' || station.brewState !== 'brewing') {
    return { readyNow: false };
  }
  const brewSec = stats?.brewDurationSec ?? ECONOMY.brewDurationSec;
  station.brewProgress = Math.min(1, station.brewProgress + dt / brewSec);
  if (station.brewProgress >= 1) {
    station.brewState = 'ready';
    return { readyNow: true };
  }
  return { readyNow: false };
}

/**
 * Advances garlic butter seasoning prep on the Prep Counter.
 */
export function advancePrep(
  station: StationData,
  dt: number,
): { readyNow: boolean } {
  if (station.kind !== 'prep_counter' || station.prepState !== 'prepping') {
    return { readyNow: false };
  }
  station.prepProgress = Math.min(1, station.prepProgress + dt / ECONOMY.prepDurationSec);
  if (station.prepProgress >= 1) {
    station.prepState = 'ready';
    station.item = { kind: 'seasoned_steak' };
    return { readyNow: true };
  }
  return { readyNow: false };
}

/**
 * Advances baking of Berry Pastry in the Pastry Oven (never burns!).
 */
export function advanceBaking(
  station: StationData,
  dt: number,
): { readyNow: boolean } {
  if (station.kind !== 'pastry_case' || station.bakeState !== 'baking') {
    return { readyNow: false };
  }
  station.bakeProgress = Math.min(1, station.bakeProgress + dt / ECONOMY.bakeDurationSec);
  if (station.bakeProgress >= 1) {
    station.bakeState = 'ready';
    return { readyNow: true };
  }
  return { readyNow: false };
}

/**
 * Auto-washes dirty plates stacked in the Dish Sink, returning clean plates to Plate Shelf.
 */
export function advanceWashing(
  sink: StationData,
  dt: number,
  plateStorage: StationData | undefined,
): { washedOne: boolean } {
  if (sink.kind !== 'sink' || sink.dirtyCount <= 0) {
    return { washedOne: false };
  }
  sink.washProgress = Math.min(1, sink.washProgress + dt / ECONOMY.washDurationSec);
  if (sink.washProgress >= 1) {
    sink.dirtyCount = Math.max(0, sink.dirtyCount - 1);
    sink.washProgress = 0;
    if (plateStorage) {
      plateStorage.cleanPlates += 1;
    }
    return { washedOne: true };
  }
  return { washedOne: false };
}

export interface InteractionResult {
  handled: boolean;
  message?: string;
  tone?: 'good' | 'warn' | 'info';
  sound?: 'pickup' | 'place' | 'sizzle' | 'plate' | 'serve' | 'cash' | 'trash' | 'error';
  earnedMoney?: number;
  burntIncrement?: number;
  orderCompleted?: boolean;
}

export function resolveStationInteraction(
  station: StationData,
  held: HeldItem | null,
  unlockedMenus: MenuId[] = ['fried_steak'],
): { prompt: InteractionPrompt | null; canAct: boolean } {
  const worldY = 1.45;
  switch (station.kind) {
    case 'meat_storage':
      if (!held) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PICK UP',
            sublabel: 'Raw Steak',
            worldX: station.x,
            worldY: 2.1,
            worldZ: station.z,
            accent: 'pickup',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'plate_storage':
      if (!held) {
        if (station.cleanPlates <= 0) {
          return {
            canAct: false,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'NO PLATES',
              sublabel: 'Wash at Dish Sink',
              worldX: station.x,
              worldY: 1.65,
              worldZ: station.z,
              accent: 'trash',
            },
          };
        }
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PICK UP',
            sublabel: `Clean Plate (${station.cleanPlates})`,
            worldX: station.x,
            worldY: 1.65,
            worldZ: station.z,
            accent: 'pickup',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'coffee_bar':
      if (station.brewState === 'ready' && !held) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PICK UP',
            sublabel: 'House Latte',
            worldX: station.x,
            worldY: 1.65,
            worldZ: station.z,
            accent: 'serve',
          },
        };
      }
      if (station.brewState === 'brewing') {
        return {
          canAct: false,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'BREWING',
            sublabel: 'Espresso…',
            worldX: station.x,
            worldY: 1.65,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      if (station.brewState === 'idle' && !held && unlockedMenus.includes('house_latte')) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'BREW',
            sublabel: 'House Latte',
            worldX: station.x,
            worldY: 1.65,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'stove':
      if (station.panState === 'empty') {
        if (held?.kind === 'raw_steak') {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'COOK',
              sublabel: 'Fry Raw Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'cook',
            },
          };
        }
        if (held?.kind === 'seasoned_steak') {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'COOK',
              sublabel: 'Garlic Butter Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'cook',
            },
          };
        }
        return { canAct: false, prompt: null };
      }

      // Pan has food in it
      if (station.foodState === 'cooked') {
        const isGarlic = station.panRecipe === 'garlic_steak';
        if (held?.kind === 'empty_plate') {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'PLATE',
              sublabel: isGarlic ? 'Garlic Steak' : 'Fried Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'place',
            },
          };
        }
        if (!held) {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'PICK UP',
              sublabel: isGarlic ? 'Cooked Garlic Steak' : 'Cooked Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'pickup',
            },
          };
        }
      } else if (station.foodState === 'burnt') {
        if (held?.kind === 'empty_plate') {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'PLATE',
              sublabel: 'Burnt Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'trash',
            },
          };
        }
        if (!held) {
          return {
            canAct: true,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'REMOVE',
              sublabel: 'Burnt Steak',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'trash',
            },
          };
        }
      } else if (station.foodState === 'raw') {
        if (!held) {
          return {
            canAct: false,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'COOKING',
              sublabel: 'Wait for sear…',
              worldX: station.x,
              worldY,
              worldZ: station.z,
              accent: 'cook',
            },
          };
        }
      }
      return { canAct: false, prompt: null };

    case 'prep_counter': {
      if (station.prepState === 'prepping') {
        return {
          canAct: false,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PREPPING',
            sublabel: 'Garlic Butter…',
            worldX: station.x,
            worldY,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      if (station.prepState === 'ready' && !held && station.item) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PICK UP',
            sublabel: ITEM_LABELS[station.item.kind],
            worldX: station.x,
            worldY,
            worldZ: station.z,
            accent: 'serve',
          },
        };
      }
      if (
        held?.kind === 'raw_steak' &&
        !station.item &&
        station.prepState === 'idle' &&
        unlockedMenus.includes('garlic_steak')
      ) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'SEASON',
            sublabel: 'Garlic Butter Prep',
            worldX: station.x,
            worldY,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      // Fall through to shared counter placement/plating rules
      return resolveCounterInteraction(station, held, worldY);
    }

    case 'serving_counter':
      return resolveCounterInteraction(station, held, worldY);

    case 'sink':
      if (held?.kind === 'dirty_plate') {
        if (station.dirtyCount >= 6) {
          return {
            canAct: false,
            prompt: {
              targetType: 'station',
              targetId: station.id,
              label: 'SINK FULL',
              sublabel: 'Wait for washing…',
              worldX: station.x,
              worldY: 1.55,
              worldZ: station.z,
              accent: 'cook',
            },
          };
        }
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'WASH',
            sublabel: station.dirtyCount > 0 ? `Add (${station.dirtyCount} washing)` : 'Dirty Plate',
            worldX: station.x,
            worldY: 1.55,
            worldZ: station.z,
            accent: 'place',
          },
        };
      }
      if (station.dirtyCount > 0) {
        return {
          canAct: false,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'WASHING',
            sublabel: `${station.dirtyCount} in sink`,
            worldX: station.x,
            worldY: 1.55,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'pastry_case':
      if (station.bakeState === 'ready' && !held) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'PICK UP',
            sublabel: 'Berry Pastry',
            worldX: station.x,
            worldY: 1.7,
            worldZ: station.z,
            accent: 'serve',
          },
        };
      }
      if (station.bakeState === 'baking') {
        return {
          canAct: false,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'BAKING',
            sublabel: 'Berry Pastry…',
            worldX: station.x,
            worldY: 1.7,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      if (station.bakeState === 'idle' && !held && unlockedMenus.includes('berry_cake')) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'BAKE',
            sublabel: 'Berry Pastry',
            worldX: station.x,
            worldY: 1.7,
            worldZ: station.z,
            accent: 'cook',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'trash_bin':
      if (held?.kind === 'dirty_plate') {
        return {
          canAct: false,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'WASH IT',
            sublabel: 'Bring to Dish Sink',
            worldX: station.x,
            worldY: 1.35,
            worldZ: station.z,
            accent: 'place',
          },
        };
      }
      if (held) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'DISCARD',
            sublabel: ITEM_LABELS[held.kind],
            worldX: station.x,
            worldY: 1.35,
            worldZ: station.z,
            accent: 'trash',
          },
        };
      }
      return { canAct: false, prompt: null };

    case 'cashier':
      if (station.pendingCash > 0) {
        return {
          canAct: true,
          prompt: {
            targetType: 'station',
            targetId: station.id,
            label: 'COLLECT',
            sublabel: `$${station.pendingCash} Waiting`,
            worldX: station.x,
            worldY: 1.6,
            worldZ: station.z,
            accent: 'cash',
          },
        };
      }
      return { canAct: false, prompt: null };

    default:
      return { canAct: false, prompt: null };
  }
}

function resolveCounterInteraction(
  station: StationData,
  held: HeldItem | null,
  worldY: number,
): { prompt: InteractionPrompt | null; canAct: boolean } {
  const isCookedSteak = (k?: string) => k === 'cooked_steak' || k === 'cooked_garlic_steak';
  if (held?.kind === 'empty_plate' && isCookedSteak(station.item?.kind)) {
    const label = station.item?.kind === 'cooked_garlic_steak' ? 'Garlic Steak' : 'Fried Steak';
    return {
      canAct: true,
      prompt: {
        targetType: 'station',
        targetId: station.id,
        label: 'PLATE',
        sublabel: label,
        worldX: station.x,
        worldY,
        worldZ: station.z,
        accent: 'place',
      },
    };
  }
  if (isCookedSteak(held?.kind) && station.item?.kind === 'empty_plate') {
    const label = held?.kind === 'cooked_garlic_steak' ? 'Garlic Steak' : 'Fried Steak';
    return {
      canAct: true,
      prompt: {
        targetType: 'station',
        targetId: station.id,
        label: 'PLATE',
        sublabel: label,
        worldX: station.x,
        worldY,
        worldZ: station.z,
        accent: 'place',
      },
    };
  }
  if (!held && station.item) {
    return {
      canAct: true,
      prompt: {
        targetType: 'station',
        targetId: station.id,
        label: 'PICK UP',
        sublabel: ITEM_LABELS[station.item.kind],
        worldX: station.x,
        worldY,
        worldZ: station.z,
        accent: 'pickup',
      },
    };
  }
  if (held && !station.item) {
    return {
      canAct: true,
      prompt: {
        targetType: 'station',
        targetId: station.id,
        label: 'PLACE',
        sublabel: ITEM_LABELS[held.kind],
        worldX: station.x,
        worldY,
        worldZ: station.z,
        accent: 'place',
      },
    };
  }
  return { canAct: false, prompt: null };
}

export function applyStationInteraction(
  station: StationData,
  held: HeldItem | null,
  unlockedMenus: MenuId[] = ['fried_steak'],
): { newHeld: HeldItem | null; result: InteractionResult } {
  switch (station.kind) {
    case 'meat_storage':
      if (!held) {
        return {
          newHeld: { kind: 'raw_steak' },
          result: { handled: true, sound: 'pickup', message: 'Picked up Raw Steak', tone: 'info' },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'plate_storage':
      if (!held) {
        if (station.cleanPlates <= 0) {
          return {
            newHeld: null,
            result: { handled: true, sound: 'error', message: 'No clean plates! Wash at Sink', tone: 'warn' },
          };
        }
        station.cleanPlates -= 1;
        return {
          newHeld: { kind: 'empty_plate' },
          result: { handled: true, sound: 'pickup', message: `Picked up Clean Plate (${station.cleanPlates} left)`, tone: 'info' },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'coffee_bar':
      if (station.brewState === 'ready' && !held) {
        station.brewState = 'idle';
        station.brewProgress = 0;
        return {
          newHeld: { kind: 'house_latte' },
          result: { handled: true, sound: 'pickup', message: 'Picked up House Latte!', tone: 'good' },
        };
      }
      if (station.brewState === 'idle' && !held && unlockedMenus.includes('house_latte')) {
        station.brewState = 'brewing';
        station.brewProgress = 0;
        return {
          newHeld: null,
          result: { handled: true, sound: 'sizzle', message: 'Brewing House Latte…', tone: 'info' },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'stove':
      if (station.panState === 'empty' && held?.kind === 'raw_steak') {
        station.panState = 'cooking';
        station.panRecipe = 'fried_steak';
        station.foodState = 'raw';
        station.cookProgress = 0;
        return {
          newHeld: null,
          result: { handled: true, sound: 'sizzle', message: 'Sizzling! Watch the timer', tone: 'info' },
        };
      }
      if (station.panState === 'empty' && held?.kind === 'seasoned_steak') {
        station.panState = 'cooking';
        station.panRecipe = 'garlic_steak';
        station.foodState = 'raw';
        station.cookProgress = 0;
        return {
          newHeld: null,
          result: { handled: true, sound: 'sizzle', message: 'Sizzling Garlic Butter Steak!', tone: 'info' },
        };
      }
      if (station.panState === 'cooking' && station.foodState === 'cooked') {
        const isGarlic = station.panRecipe === 'garlic_steak';
        if (held?.kind === 'empty_plate') {
          station.panState = 'empty';
          station.panRecipe = null;
          station.foodState = null;
          station.cookProgress = 0;
          return {
            newHeld: { kind: isGarlic ? 'plated_garlic_steak' : 'plated_steak' },
            result: {
              handled: true,
              sound: 'plate',
              message: isGarlic ? 'Garlic Steak plated!' : 'Fried Steak plated!',
              tone: 'good',
            },
          };
        }
        if (!held) {
          station.panState = 'empty';
          station.panRecipe = null;
          station.foodState = null;
          station.cookProgress = 0;
          return {
            newHeld: { kind: isGarlic ? 'cooked_garlic_steak' : 'cooked_steak' },
            result: {
              handled: true,
              sound: 'pickup',
              message: isGarlic ? 'Picked up Cooked Garlic Steak' : 'Picked up Cooked Steak',
              tone: 'good',
            },
          };
        }
      }
      if (station.panState === 'cooking' && station.foodState === 'burnt') {
        if (held?.kind === 'empty_plate') {
          station.panState = 'empty';
          station.panRecipe = null;
          station.foodState = null;
          station.cookProgress = 0;
          return {
            newHeld: { kind: 'plated_burnt' },
            result: { handled: true, sound: 'plate', message: 'Oops, steak is burnt!', tone: 'warn', burntIncrement: 1 },
          };
        }
        if (!held) {
          station.panState = 'empty';
          station.panRecipe = null;
          station.foodState = null;
          station.cookProgress = 0;
          return {
            newHeld: { kind: 'burnt_steak' },
            result: { handled: true, sound: 'trash', message: 'Removed burnt steak', tone: 'warn', burntIncrement: 1 },
          };
        }
      }
      return { newHeld: held, result: { handled: false } };

    case 'prep_counter': {
      if (station.prepState === 'ready' && !held && station.item) {
        const picked = station.item;
        station.item = null;
        station.prepState = 'idle';
        station.prepProgress = 0;
        return {
          newHeld: picked,
          result: { handled: true, sound: 'pickup', message: 'Picked up Garlic Raw Steak!', tone: 'good' },
        };
      }
      if (
        held?.kind === 'raw_steak' &&
        !station.item &&
        station.prepState === 'idle' &&
        unlockedMenus.includes('garlic_steak')
      ) {
        station.item = held;
        station.prepState = 'prepping';
        station.prepProgress = 0;
        return {
          newHeld: null,
          result: { handled: true, sound: 'place', message: 'Seasoning Garlic Butter…', tone: 'info' },
        };
      }
      if (station.prepState === 'prepping') {
        return { newHeld: held, result: { handled: false } };
      }
      return applyCounterInteraction(station, held);
    }

    case 'serving_counter':
      return applyCounterInteraction(station, held);

    case 'sink':
      if (held?.kind === 'dirty_plate' && station.dirtyCount < 6) {
        station.dirtyCount += 1;
        return {
          newHeld: null,
          result: { handled: true, sound: 'place', message: `Washing dish (${station.dirtyCount} in sink)`, tone: 'info' },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'pastry_case':
      if (station.bakeState === 'ready' && !held) {
        station.bakeState = 'idle';
        station.bakeProgress = 0;
        return {
          newHeld: { kind: 'berry_cake' },
          result: { handled: true, sound: 'pickup', message: 'Picked up Berry Pastry!', tone: 'good' },
        };
      }
      if (station.bakeState === 'idle' && !held && unlockedMenus.includes('berry_cake')) {
        station.bakeState = 'baking';
        station.bakeProgress = 0;
        return {
          newHeld: null,
          result: { handled: true, sound: 'sizzle', message: 'Baking Berry Pastry…', tone: 'info' },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'trash_bin':
      if (held?.kind === 'dirty_plate') {
        return {
          newHeld: held,
          result: {
            handled: true,
            sound: 'error',
            message: 'Wash dirty plates at the Dish Sink!',
            tone: 'warn',
          },
        };
      }
      if (held) {
        return {
          newHeld: null,
          result: {
            handled: true,
            sound: 'trash',
            message: `Tossed ${ITEM_LABELS[held.kind]}`,
            tone: 'info',
            burntIncrement: 0,
          },
        };
      }
      return { newHeld: held, result: { handled: false } };

    case 'cashier':
      if (station.pendingCash > 0) {
        const collected = station.pendingCash;
        station.pendingCash = 0;
        return {
          newHeld: held,
          result: {
            handled: true,
            sound: 'cash',
            earnedMoney: collected,
            message: `Collected $${collected}!`,
            tone: 'good',
          },
        };
      }
      return { newHeld: held, result: { handled: false } };

    default:
      return { newHeld: held, result: { handled: false } };
  }
}

function applyCounterInteraction(
  station: StationData,
  held: HeldItem | null,
): { newHeld: HeldItem | null; result: InteractionResult } {
  const isCookedSteak = (k?: string) => k === 'cooked_steak' || k === 'cooked_garlic_steak';
  if (held?.kind === 'empty_plate' && isCookedSteak(station.item?.kind)) {
    const isGarlic = station.item?.kind === 'cooked_garlic_steak';
    station.item = null;
    return {
      newHeld: { kind: isGarlic ? 'plated_garlic_steak' : 'plated_steak' },
      result: { handled: true, sound: 'plate', message: isGarlic ? 'Garlic Steak plated!' : 'Fried Steak plated!', tone: 'good' },
    };
  }
  if (isCookedSteak(held?.kind) && station.item?.kind === 'empty_plate') {
    const isGarlic = held?.kind === 'cooked_garlic_steak';
    station.item = null;
    return {
      newHeld: { kind: isGarlic ? 'plated_garlic_steak' : 'plated_steak' },
      result: { handled: true, sound: 'plate', message: isGarlic ? 'Garlic Steak plated!' : 'Fried Steak plated!', tone: 'good' },
    };
  }
  if (!held && station.item) {
    const picked = station.item;
    station.item = null;
    return {
      newHeld: picked,
      result: { handled: true, sound: 'pickup', message: `Picked up ${ITEM_LABELS[picked.kind]}`, tone: 'info' },
    };
  }
  if (held && !station.item) {
    station.item = held;
    return {
      newHeld: null,
      result: { handled: true, sound: 'place', message: `Placed ${ITEM_LABELS[held.kind]}`, tone: 'info' },
    };
  }
  return { newHeld: held, result: { handled: false } };
}

export function canServeCustomer(customer: CustomerData, held: HeldItem | null): boolean {
  if (!held) return false;
  if (customer.state !== 'WAITING_FOR_FOOD') return false;
  if (customer.orderItem === 'house_latte') {
    return held.kind === 'house_latte';
  }
  if (customer.orderItem === 'berry_cake') {
    return held.kind === 'berry_cake';
  }
  if (customer.orderItem === 'garlic_steak') {
    return held.kind === 'plated_garlic_steak' || held.kind === 'plated_burnt';
  }
  return held.kind === 'plated_steak' || held.kind === 'plated_burnt';
}

export function calculateOrderPayment(
  dish: 'plated_steak' | 'plated_garlic_steak' | 'house_latte' | 'berry_cake' | 'plated_burnt',
  patienceRemainingRatio: number,
  customerKind: CustomerKind = 'solo',
): number {
  if (dish === 'plated_burnt') {
    return customerKind === 'critic' ? 0 : ECONOMY.burntSteakPrice;
  }
  let base: number;
  if (dish === 'house_latte') {
    const tip = patienceRemainingRatio > 0.5 ? ECONOMY.latteQuickTip : Math.max(1, Math.round(ECONOMY.latteQuickTip * 0.5));
    base = ECONOMY.lattePrice + tip;
  } else if (dish === 'berry_cake') {
    const tip = patienceRemainingRatio > 0.5 ? ECONOMY.cakeQuickTip : Math.round(ECONOMY.cakeQuickTip * 0.6);
    base = ECONOMY.cakePrice + tip;
  } else if (dish === 'plated_garlic_steak') {
    const tip = patienceRemainingRatio > 0.5 ? ECONOMY.garlicQuickTip : Math.round(ECONOMY.garlicQuickTip * 0.6);
    base = ECONOMY.garlicSteakPrice + tip;
  } else {
    const tip = patienceRemainingRatio > 0.5 ? ECONOMY.quickBonusTip : Math.round(ECONOMY.quickBonusTip * 0.6);
    base = ECONOMY.steakPrice + tip;
  }
  return customerKind === 'critic' ? Math.round(base * 2) : base;
}

export function findNearestInteraction(
  playerX: number,
  playerZ: number,
  held: HeldItem | null,
  stations: StationData[],
  customers: CustomerData[],
  seats: SeatDef[],
  unlockedMenus: MenuId[] = ['fried_steak'],
): InteractionPrompt | null {
  let bestPrompt: InteractionPrompt | null = null;
  let bestScore = Infinity;

  // Priority check: serving a waiting customer if holding a finished dish
  if (
    held?.kind === 'plated_steak' ||
    held?.kind === 'plated_garlic_steak' ||
    held?.kind === 'house_latte' ||
    held?.kind === 'berry_cake' ||
    held?.kind === 'plated_burnt'
  ) {
    for (const c of customers) {
      if (!canServeCustomer(c, held)) continue;
      const seat = seats.find((s) => s.id === c.seatId);
      const tx = seat ? seat.tableX : c.x;
      const tz = seat ? seat.tableZ : c.z;
      const distPlayer = Math.hypot(playerX - c.x, playerZ - c.z);
      const distTable = Math.hypot(playerX - tx, playerZ - tz);
      const dist = Math.min(distPlayer, distTable);
      if (dist <= ECONOMY.interactRadius + 0.65 && dist < bestScore) {
        bestScore = dist - 0.35; // gently favor serving when standing next to table
        bestPrompt = {
          targetType: 'customer',
          targetId: c.id,
          label: 'SERVE',
          sublabel: `${MENU_LABELS[c.orderItem]} · T${c.tableNumber ?? ''}`,
          worldX: c.x,
          worldY: 2.15,
          worldZ: c.z,
          accent: 'serve',
        };
      }
    }
  }

  // Clearing dirty plates left on empty seats when hands are empty
  if (!held) {
    for (const seat of seats) {
      if (!seat.dirtyPlate || seat.occupiedBy) continue;
      const distPlate = Math.hypot(playerX - seat.plateX, playerZ - seat.plateZ);
      const distTable = Math.hypot(playerX - seat.tableX, playerZ - seat.tableZ);
      const dist = Math.min(distPlate, distTable);
      if (dist <= ECONOMY.interactRadius + 0.35 && dist < bestScore) {
        bestScore = dist - 0.1;
        bestPrompt = {
          targetType: 'seat',
          targetId: seat.id,
          label: 'CLEAR',
          sublabel: `Dirty Plate · T${seat.tableNumber}`,
          worldX: seat.plateX,
          worldY: 1.45,
          worldZ: seat.plateZ,
          accent: 'place',
        };
      }
    }
  }

  for (const s of stations) {
    const { prompt, canAct } = resolveStationInteraction(s, held, unlockedMenus);
    if (!prompt) continue;
    const distInteract = Math.hypot(playerX - s.interactX, playerZ - s.interactZ);
    const distCenter = Math.hypot(playerX - s.x, playerZ - s.z);
    const dist = Math.min(distInteract, distCenter - 0.25);
    const effectiveRadius = s.kind === 'cashier' ? ECONOMY.interactRadius + 0.35 : ECONOMY.interactRadius;
    if (dist <= effectiveRadius) {
      // Actionable prompts always beat non-actionable status prompts
      const score = canAct ? dist : dist + 10;
      if (score < bestScore) {
        bestScore = score;
        bestPrompt = prompt;
      }
    }
  }

  return bestPrompt;
}

/**
 * Simple, rock-solid A* pathfinding on a 0.5m grid covering the cafe room, patio, east wing, and door exit.
 */
const GRID_STEP = 0.5;
const GRID_MIN_X = -6.5;
const GRID_MIN_Z = -5.0;

function getGridDims(expansions: CafeExpansions): { gridW: number; gridH: number } {
  const maxX = expansions.eastWing ? 10.5 : 6.5;
  const maxZ = expansions.patio ? 9.5 : 7.5;
  return {
    gridW: Math.round((maxX - GRID_MIN_X) / GRID_STEP) + 1,
    gridH: Math.round((maxZ - GRID_MIN_Z) / GRID_STEP) + 1,
  };
}

function worldToGrid(x: number, z: number, gridW: number, gridH: number): { gx: number; gz: number } {
  return {
    gx: clamp(Math.round((x - GRID_MIN_X) / GRID_STEP), 0, gridW - 1),
    gz: clamp(Math.round((z - GRID_MIN_Z) / GRID_STEP), 0, gridH - 1),
  };
}

function gridToWorld(gx: number, gz: number): GridPoint {
  return {
    x: GRID_MIN_X + gx * GRID_STEP,
    z: GRID_MIN_Z + gz * GRID_STEP,
  };
}

function isCellBlocked(
  gx: number,
  gz: number,
  obstacles: RectObstacle[],
  padding: number,
  expansions: CafeExpansions,
): boolean {
  const { x, z } = gridToWorld(gx, gz);
  if (!expansions.patio) {
    // Outside the front wall (z > 5.05): only allow door corridor
    if (z > 5.05 && Math.abs(x - ROOM_BOUNDS.doorX) > 0.72) {
      return true;
    }
  } else {
    // Keep within patio width & curb unless walking through street entrance corridor
    if (z > 5.85 && (x < ROOM_BOUNDS.patioMinX + 0.15 || x > ROOM_BOUNDS.patioMaxX - 0.15)) {
      return true;
    }
    if (z > 8.9 && Math.abs(x - ROOM_BOUNDS.doorX) > 0.75) {
      return true;
    }
  }
  for (const o of obstacles) {
    if (
      x >= o.minX - padding &&
      x <= o.maxX + padding &&
      z >= o.minZ - padding &&
      z <= o.maxZ + padding
    ) {
      return true;
    }
  }
  return false;
}

export function findPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  obstacles: RectObstacle[],
  padding = 0.36,
  expansions: CafeExpansions = { patio: false, eastWing: false },
): GridPoint[] {
  const { gridW, gridH } = getGridDims(expansions);
  const start = worldToGrid(startX, startZ, gridW, gridH);
  let goal = worldToGrid(goalX, goalZ, gridW, gridH);

  // If goal cell is blocked, pick closest unblocked neighbor
  if (isCellBlocked(goal.gx, goal.gz, obstacles, padding, expansions)) {
    let found = false;
    let bestD = Infinity;
    const orig = { ...goal };
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = clamp(orig.gx + dx, 0, gridW - 1);
        const nz = clamp(orig.gz + dz, 0, gridH - 1);
        if (!isCellBlocked(nx, nz, obstacles, padding, expansions)) {
          const d = dx * dx + dz * dz;
          if (d < bestD) {
            bestD = d;
            goal = { gx: nx, gz: nz };
            found = true;
          }
        }
      }
    }
    if (!found) {
      return [{ x: goalX, z: goalZ }];
    }
  }

  const key = (gx: number, gz: number) => gz * gridW + gx;
  const startK = key(start.gx, start.gz);
  const goalK = key(goal.gx, goal.gz);

  const open: number[] = [startK];
  const openSet = new Set<number>([startK]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startK, 0]]);
  const fScore = new Map<number, number>([
    [startK, Math.hypot(goal.gx - start.gx, goal.gz - start.gz)],
  ]);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let iter = 0;
  while (open.length > 0 && iter < 1500) {
    iter++;
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open[bestIdx];
    if (current === goalK) {
      const path: GridPoint[] = [];
      let cur: number | undefined = current;
      while (cur !== undefined && cur !== startK) {
        const cx = cur % gridW;
        const cz = Math.floor(cur / gridW);
        path.push(gridToWorld(cx, cz));
        cur = cameFrom.get(cur);
      }
      path.reverse();
      // Replace final grid point with exact goal
      if (path.length > 0) {
        path[path.length - 1] = { x: goalX, z: goalZ };
      } else {
        path.push({ x: goalX, z: goalZ });
      }
      return path;
    }

    open.splice(bestIdx, 1);
    openSet.delete(current);
    closed.add(current);

    const cx = current % gridW;
    const cz = Math.floor(current / gridW);

    for (const [dx, dz, cost] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nx >= gridW || nz < 0 || nz >= gridH) continue;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      if (nk !== goalK && isCellBlocked(nx, nz, obstacles, padding, expansions)) continue;
      // Prevent corner cutting
      if (dx !== 0 && dz !== 0) {
        if (
          isCellBlocked(cx + dx, cz, obstacles, padding, expansions) ||
          isCellBlocked(cx, cz + dz, obstacles, padding, expansions)
        ) {
          continue;
        }
      }
      const tentativeG = (gScore.get(current) ?? Infinity) + cost;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + Math.hypot(goal.gx - nx, goal.gz - nz));
        if (!openSet.has(nk)) {
          open.push(nk);
          openSet.add(nk);
        }
      }
    }
  }

  return [{ x: goalX, z: goalZ }];
}

export function defaultStaff(): StaffRoster {
  return {
    busser: { hired: false, active: false },
    barista: { hired: false, active: false },
  };
}

export function getDailyStaffWages(staff: StaffRoster): number {
  let total = 0;
  for (const s of STAFF_CATALOG) {
    if (staff[s.id]?.hired && staff[s.id]?.active) {
      total += s.dailyWage;
    }
  }
  return total;
}

export function purchaseStaff(
  money: number,
  staff: StaffRoster,
  staffId: StaffId,
): { ok: boolean; money: number; staff: StaffRoster } {
  const entry = STAFF_CATALOG.find((s) => s.id === staffId);
  if (!entry || staff[staffId]?.hired || money < entry.hireCost) {
    return { ok: false, money, staff };
  }
  return {
    ok: true,
    money: money - entry.hireCost,
    staff: {
      ...staff,
      [staffId]: { hired: true, active: true },
    },
  };
}

export function toggleStaffActive(staff: StaffRoster, staffId: StaffId): StaffRoster {
  if (!staff[staffId]?.hired) return staff;
  return {
    ...staff,
    [staffId]: { ...staff[staffId], active: !staff[staffId].active },
  };
}

export function defaultExpansions(): CafeExpansions {
  return { patio: false, eastWing: false };
}

export function getActiveSeats(expansions: CafeExpansions): SeatDef[] {
  const list: SeatDef[] = INITIAL_SEATS.map((s) => ({ ...s, occupiedBy: null, dirtyPlate: false }));
  if (expansions.patio) {
    for (const s of PATIO_SEATS) {
      list.push({ ...s, occupiedBy: null, dirtyPlate: false });
    }
  }
  if (expansions.eastWing) {
    for (const s of EAST_WING_SEATS) {
      list.push({ ...s, occupiedBy: null, dirtyPlate: false });
    }
  }
  return list;
}

export function purchaseExpansion(
  money: number,
  expansions: CafeExpansions,
  id: ExpansionId,
): { ok: boolean; money: number; expansions: CafeExpansions } {
  const entry = EXPANSION_CATALOG.find((e) => e.id === id);
  if (!entry) return { ok: false, money, expansions };
  const owned = id === 'patio' ? expansions.patio : expansions.eastWing;
  if (owned || money < entry.cost) {
    return { ok: false, money, expansions };
  }
  return {
    ok: true,
    money: money - entry.cost,
    expansions: {
      patio: id === 'patio' ? true : expansions.patio,
      eastWing: id === 'east_wing' ? true : expansions.eastWing,
    },
  };
}

export function defaultCustomization(): CafeCustomization {
  return {
    cafeName: 'COZY CAFE',
    wallTheme: 'matcha_cream',
    awningTheme: 'coral_classic',
    floorTheme: 'honey_oak',
    unlockedWallThemes: ['matcha_cream'],
    unlockedAwningThemes: ['coral_classic'],
    unlockedFloorThemes: ['honey_oak'],
    unlockedDecor: [],
    activeDecor: [],
  };
}

export function sanitizeCafeName(name: string): string {
  const cleaned = name.replace(/[^\w\s&'-]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'COZY CAFE';
  return cleaned.slice(0, 18).toUpperCase();
}

export function selectOrBuyWallTheme(
  money: number,
  cust: CafeCustomization,
  id: WallThemeId,
): { ok: boolean; money: number; customization: CafeCustomization; purchased: boolean } {
  const entry = WALL_THEMES.find((t) => t.id === id);
  if (!entry) return { ok: false, money, customization: cust, purchased: false };
  if (cust.unlockedWallThemes.includes(id)) {
    return { ok: true, money, customization: { ...cust, wallTheme: id }, purchased: false };
  }
  if (money < entry.cost) return { ok: false, money, customization: cust, purchased: false };
  return {
    ok: true,
    money: money - entry.cost,
    purchased: true,
    customization: {
      ...cust,
      wallTheme: id,
      unlockedWallThemes: [...cust.unlockedWallThemes, id],
    },
  };
}

export function selectOrBuyAwningTheme(
  money: number,
  cust: CafeCustomization,
  id: AwningThemeId,
): { ok: boolean; money: number; customization: CafeCustomization; purchased: boolean } {
  const entry = AWNING_THEMES.find((t) => t.id === id);
  if (!entry) return { ok: false, money, customization: cust, purchased: false };
  if (cust.unlockedAwningThemes.includes(id)) {
    return { ok: true, money, customization: { ...cust, awningTheme: id }, purchased: false };
  }
  if (money < entry.cost) return { ok: false, money, customization: cust, purchased: false };
  return {
    ok: true,
    money: money - entry.cost,
    purchased: true,
    customization: {
      ...cust,
      awningTheme: id,
      unlockedAwningThemes: [...cust.unlockedAwningThemes, id],
    },
  };
}

export function selectOrBuyFloorTheme(
  money: number,
  cust: CafeCustomization,
  id: FloorThemeId,
): { ok: boolean; money: number; customization: CafeCustomization; purchased: boolean } {
  const entry = FLOOR_THEMES.find((t) => t.id === id);
  if (!entry) return { ok: false, money, customization: cust, purchased: false };
  if (cust.unlockedFloorThemes.includes(id)) {
    return { ok: true, money, customization: { ...cust, floorTheme: id }, purchased: false };
  }
  if (money < entry.cost) return { ok: false, money, customization: cust, purchased: false };
  return {
    ok: true,
    money: money - entry.cost,
    purchased: true,
    customization: {
      ...cust,
      floorTheme: id,
      unlockedFloorThemes: [...cust.unlockedFloorThemes, id],
    },
  };
}

export function toggleOrBuyDecor(
  money: number,
  cust: CafeCustomization,
  id: DecorId,
): { ok: boolean; money: number; customization: CafeCustomization; purchased: boolean } {
  const entry = DECOR_CATALOG.find((d) => d.id === id);
  if (!entry) return { ok: false, money, customization: cust, purchased: false };
  if (cust.unlockedDecor.includes(id)) {
    const isActive = cust.activeDecor.includes(id);
    return {
      ok: true,
      money,
      purchased: false,
      customization: {
        ...cust,
        activeDecor: isActive
          ? cust.activeDecor.filter((d) => d !== id)
          : [...cust.activeDecor, id],
      },
    };
  }
  if (money < entry.cost) return { ok: false, money, customization: cust, purchased: false };
  return {
    ok: true,
    money: money - entry.cost,
    purchased: true,
    customization: {
      ...cust,
      unlockedDecor: [...cust.unlockedDecor, id],
      activeDecor: [...cust.activeDecor, id],
    },
  };
}

export function getComboBonusTip(streak: number): number {
  if (streak >= 6) return 9;
  if (streak >= 4) return 5;
  if (streak >= 2) return 2;
  return 0;
}

export function updateStarRating(current: number, delta: number): number {
  return Math.round(clamp(current + delta, 1.0, 5.0) * 100) / 100;
}

export function getDailyEvent(day: number, unlockedMenus: MenuId[]): DailyEventDef {
  if (day <= 1) {
    return {
      id: 'cozy_opening',
      label: 'Grand Opening',
      shortHint: '+12% guest patience all day',
      accentColor: '#4F7F56',
    };
  }
  const hasLatte = unlockedMenus.includes('house_latte');
  const hasCake = unlockedMenus.includes('berry_cake');
  const cycle = day % 4;
  if (cycle === 2 && hasLatte) {
    return {
      id: 'coffee_morning',
      label: 'Coffee Morning',
      shortHint: 'Latte pays +$5 extra tip',
      accentColor: '#8B5A34',
    };
  }
  if (cycle === 3) {
    return {
      id: 'steak_festival',
      label: 'Steak Festival',
      shortHint: 'Steaks pay +$6 extra tip',
      accentColor: '#C9633B',
    };
  }
  if (cycle === 0) {
    return {
      id: 'critic_day',
      label: 'VIP Critic Day',
      shortHint: 'More Critics · +$10 Critic tip',
      accentColor: '#B87D0E',
    };
  }
  if (hasCake) {
    return {
      id: 'sweet_afternoon',
      label: 'Sweet Afternoon',
      shortHint: 'Berry Pastry pays +$8 extra',
      accentColor: '#C95A87',
    };
  }
  return {
    id: 'steak_festival',
    label: 'Steak Festival',
    shortHint: 'Steaks pay +$6 extra tip',
    accentColor: '#C9633B',
  };
}

export function getEventDishBonus(
  event: DailyEventDef,
  dish: 'plated_steak' | 'plated_garlic_steak' | 'house_latte' | 'berry_cake' | 'plated_burnt',
  customerKind: CustomerKind,
): number {
  if (dish === 'plated_burnt') return 0;
  if (event.id === 'coffee_morning' && dish === 'house_latte') return 5;
  if (event.id === 'steak_festival' && (dish === 'plated_steak' || dish === 'plated_garlic_steak')) return 6;
  if (event.id === 'sweet_afternoon' && dish === 'berry_cake') return 8;
  if (event.id === 'critic_day' && customerKind === 'critic') return 10;
  return 0;
}

export function generateDailyMissions(day: number, unlockedMenus: MenuId[]): DailyMission[] {
  const serveTarget = Math.min(10, 3 + Math.floor(day * 1.1));
  const m1: DailyMission = {
    id: `d${day}_serve`,
    kind: 'serve_total',
    label: `Serve ${serveTarget} guests`,
    target: serveTarget,
    progress: 0,
    reward: 20 + Math.min(30, day * 5),
    completed: false,
    claimed: false,
  };

  let m2: DailyMission;
  if (unlockedMenus.includes('berry_cake') && day % 3 === 0) {
    m2 = {
      id: `d${day}_cake`,
      kind: 'serve_dish',
      dishId: 'berry_cake',
      label: 'Serve 2 Berry Pastries',
      target: 2,
      progress: 0,
      reward: 35,
      completed: false,
      claimed: false,
    };
  } else if (unlockedMenus.includes('house_latte') && day % 2 === 0) {
    m2 = {
      id: `d${day}_latte`,
      kind: 'serve_dish',
      dishId: 'house_latte',
      label: 'Serve 2 House Lattes',
      target: 2,
      progress: 0,
      reward: 28,
      completed: false,
      claimed: false,
    };
  } else if (unlockedMenus.includes('garlic_steak')) {
    m2 = {
      id: `d${day}_garlic`,
      kind: 'serve_dish',
      dishId: 'garlic_steak',
      label: 'Serve 2 Garlic Steaks',
      target: 2,
      progress: 0,
      reward: 32,
      completed: false,
      claimed: false,
    };
  } else {
    const comboTarget = day <= 1 ? 2 : 3;
    m2 = {
      id: `d${day}_combo`,
      kind: 'reach_combo',
      label: `Hit a ${comboTarget}× serve combo`,
      target: comboTarget,
      progress: 0,
      reward: 24,
      completed: false,
      claimed: false,
    };
  }

  const m3: DailyMission =
    day >= 2 && day % 2 === 0
      ? {
          id: `d${day}_rush`,
          kind: 'serve_rush',
          label: 'Serve 2 guests in Rush Hour',
          target: 2,
          progress: 0,
          reward: 30,
          completed: false,
          claimed: false,
        }
      : {
          id: `d${day}_clear`,
          kind: 'clear_plates',
          label: 'Clear 2 dirty plates',
          target: 2,
          progress: 0,
          reward: 22,
          completed: false,
          claimed: false,
        };

  return [m1, m2, m3];
}

export function advanceMissions(
  missions: DailyMission[],
  event:
    | { type: 'served'; dish: MenuId; isRush: boolean; comboStreak: number }
    | { type: 'cleared_plate' },
): DailyMission[] {
  const newlyCompleted: DailyMission[] = [];
  for (const m of missions) {
    if (m.completed) continue;
    let changed = false;
    if (event.type === 'served') {
      if (m.kind === 'serve_total') {
        m.progress = Math.min(m.target, m.progress + 1);
        changed = true;
      } else if (m.kind === 'serve_dish' && m.dishId === event.dish) {
        m.progress = Math.min(m.target, m.progress + 1);
        changed = true;
      } else if (m.kind === 'serve_rush' && event.isRush) {
        m.progress = Math.min(m.target, m.progress + 1);
        changed = true;
      } else if (m.kind === 'reach_combo' && event.comboStreak > m.progress) {
        m.progress = Math.min(m.target, event.comboStreak);
        changed = true;
      }
    } else if (event.type === 'cleared_plate' && m.kind === 'clear_plates') {
      m.progress = Math.min(m.target, m.progress + 1);
      changed = true;
    }

    if (changed && m.progress >= m.target) {
      m.completed = true;
      if (!m.claimed) {
        m.claimed = true;
        newlyCompleted.push(m);
      }
    }
  }
  return newlyCompleted;
}

const STORAGE_KEY = 'cozy_cafe_sim_v2';

export function defaultProgress(): PersistedProgress {
  return {
    money: ECONOMY.startingMoney,
    day: 1,
    totalOrders: 0,
    bestDayEarnings: 0,
    starRating: 3.0,
    quality: 'medium',
    muted: false,
    musicMuted: false,
    unlockedMenus: ['fried_steak'],
    activeMenus: ['fried_steak'],
    upgrades: defaultUpgrades(),
    staff: defaultStaff(),
    expansions: defaultExpansions(),
    customization: defaultCustomization(),
  };
}

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaultProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const validMenu = (id: unknown): id is MenuId =>
      id === 'fried_steak' || id === 'house_latte' || id === 'garlic_steak' || id === 'berry_cake';
    const unlockedRaw = Array.isArray(parsed.unlockedMenus)
      ? parsed.unlockedMenus.filter(validMenu)
      : [];
    const unlockedMenus: MenuId[] = unlockedRaw.length > 0 ? Array.from(new Set(unlockedRaw)) : ['fried_steak'];
    const activeRaw = Array.isArray(parsed.activeMenus)
      ? parsed.activeMenus.filter((id): id is MenuId => validMenu(id) && unlockedMenus.includes(id))
      : [];
    const activeMenus: MenuId[] = activeRaw.length > 0 ? Array.from(new Set(activeRaw)) : [unlockedMenus[0]];
    const up = parsed.upgrades ?? defaultUpgrades();
    const upgrades: UpgradeLevels = {
      fast_boots: typeof up.fast_boots === 'number' ? clamp(Math.floor(up.fast_boots), 0, 3) : 0,
      turbo_stove: typeof up.turbo_stove === 'number' ? clamp(Math.floor(up.turbo_stove), 0, 3) : 0,
      quick_espresso: typeof up.quick_espresso === 'number' ? clamp(Math.floor(up.quick_espresso), 0, 3) : 0,
      cozy_vibe: typeof up.cozy_vibe === 'number' ? clamp(Math.floor(up.cozy_vibe), 0, 3) : 0,
    };

    const st = parsed.staff;
    const staff: StaffRoster = {
      busser: {
        hired: Boolean(st?.busser?.hired),
        active: Boolean(st?.busser?.hired && st?.busser?.active),
      },
      barista: {
        hired: Boolean(st?.barista?.hired),
        active: Boolean(st?.barista?.hired && st?.barista?.active),
      },
    };

    const exp = parsed.expansions;
    const expansions: CafeExpansions = {
      patio: Boolean(exp?.patio),
      eastWing: Boolean(exp?.eastWing),
    };

    const dc = defaultCustomization();
    const pc = parsed.customization;
    const validWall = (v: unknown): v is WallThemeId => WALL_THEMES.some((w) => w.id === v);
    const validAwning = (v: unknown): v is AwningThemeId => AWNING_THEMES.some((a) => a.id === v);
    const validFloor = (v: unknown): v is FloorThemeId => FLOOR_THEMES.some((f) => f.id === v);
    const validDecor = (v: unknown): v is DecorId => DECOR_CATALOG.some((d) => d.id === v);

    const unlockedWallThemes: WallThemeId[] = Array.isArray(pc?.unlockedWallThemes)
      ? Array.from(new Set<WallThemeId>(['matcha_cream', ...pc.unlockedWallThemes.filter(validWall)]))
      : dc.unlockedWallThemes;
    const unlockedAwningThemes: AwningThemeId[] = Array.isArray(pc?.unlockedAwningThemes)
      ? Array.from(new Set<AwningThemeId>(['coral_classic', ...pc.unlockedAwningThemes.filter(validAwning)]))
      : dc.unlockedAwningThemes;
    const unlockedFloorThemes: FloorThemeId[] = Array.isArray(pc?.unlockedFloorThemes)
      ? Array.from(new Set<FloorThemeId>(['honey_oak', ...pc.unlockedFloorThemes.filter(validFloor)]))
      : dc.unlockedFloorThemes;
    const unlockedDecor: DecorId[] = Array.isArray(pc?.unlockedDecor)
      ? Array.from(new Set<DecorId>(pc.unlockedDecor.filter(validDecor)))
      : [];
    const activeDecor: DecorId[] = Array.isArray(pc?.activeDecor)
      ? Array.from(new Set<DecorId>(pc.activeDecor.filter((d): d is DecorId => validDecor(d) && unlockedDecor.includes(d))))
      : [];

    const customization: CafeCustomization = {
      cafeName: typeof pc?.cafeName === 'string' ? sanitizeCafeName(pc.cafeName) : dc.cafeName,
      wallTheme: validWall(pc?.wallTheme) && unlockedWallThemes.includes(pc.wallTheme) ? pc.wallTheme : dc.wallTheme,
      awningTheme: validAwning(pc?.awningTheme) && unlockedAwningThemes.includes(pc.awningTheme) ? pc.awningTheme : dc.awningTheme,
      floorTheme: validFloor(pc?.floorTheme) && unlockedFloorThemes.includes(pc.floorTheme) ? pc.floorTheme : dc.floorTheme,
      unlockedWallThemes,
      unlockedAwningThemes,
      unlockedFloorThemes,
      unlockedDecor,
      activeDecor,
    };

    return {
      money: typeof parsed.money === 'number' && Number.isFinite(parsed.money) && parsed.money >= 0 ? parsed.money : ECONOMY.startingMoney,
      day: typeof parsed.day === 'number' && parsed.day >= 1 ? Math.floor(parsed.day) : 1,
      totalOrders: typeof parsed.totalOrders === 'number' ? Math.max(0, Math.floor(parsed.totalOrders)) : 0,
      bestDayEarnings: typeof parsed.bestDayEarnings === 'number' ? Math.max(0, parsed.bestDayEarnings) : 0,
      starRating: typeof parsed.starRating === 'number' && Number.isFinite(parsed.starRating)
        ? clamp(parsed.starRating, 1.0, 5.0)
        : 3.0,
      quality: parsed.quality === 'low' || parsed.quality === 'medium' || parsed.quality === 'high' ? parsed.quality : 'medium',
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      unlockedMenus,
      activeMenus,
      upgrades,
      staff,
      expansions,
      customization,
    };
  } catch {
    return defaultProgress();
  }
}

export interface RushHourStatus {
  active: boolean;
  label: string | null;
  kind: 'lunch' | 'dinner' | null;
}

/**
 * Maps day countdown linearly onto cafe opening hours 08:00 - 20:00.
 */
export function getCafeClockLabel(
  remainingSec: number,
  totalSec: number = ECONOMY.dayDurationSec,
): string {
  const safeTotal = Math.max(1, totalSec);
  const progress = clamp(1 - remainingSec / safeTotal, 0, 1);
  const totalMinutes = Math.round(progress * 12 * 60); // 12 cafe hours (08:00 -> 20:00)
  const displayMinutes = Math.floor(totalMinutes / 5) * 5;
  const hour = 8 + Math.floor(displayMinutes / 60);
  const minute = displayMinutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Rush Hour starts on Day 2 so Day 1 remains a calm warm-up.
 * - Day 2+: Lunch Rush (12:00 - 14:30)
 * - Day 3+: Dinner Rush (17:30 - 19:15)
 */
export function getRushHourStatus(
  day: number,
  remainingSec: number,
  totalSec: number = ECONOMY.dayDurationSec,
): RushHourStatus {
  if (day < 2) {
    return { active: false, label: null, kind: null };
  }
  const safeTotal = Math.max(1, totalSec);
  const progress = clamp(1 - remainingSec / safeTotal, 0, 1);

  // Lunch Rush: 12:00 - 14:30 (4h to 6.5h out of 12h)
  if (progress >= 4 / 12 && progress < 6.5 / 12) {
    return { active: true, label: 'Lunch Rush', kind: 'lunch' };
  }
  // Dinner Rush: 17:30 - 19:15 (9.5h to 11.25h out of 12h) starting Day 3+
  if (day >= 3 && progress >= 9.5 / 12 && progress < 11.25 / 12) {
    return { active: true, label: 'Dinner Rush', kind: 'dinner' };
  }
  return { active: false, label: null, kind: null };
}

export interface DayPacing {
  maxCustomers: number;
  firstSpawnDelaySec: number;
  minSpawnIntervalSec: number;
  maxSpawnIntervalSec: number;
}

/**
 * Keeps early days calm and welcoming so players can comfortably learn cooking
 * before the cafe gets busier on later days. Rush Hour raises tempo starting Day 2.
 */
export function getDayPacing(
  day: number,
  isRushHour = false,
  expansions: CafeExpansions = { patio: false, eastWing: false },
): DayPacing {
  const tierCount = (expansions.patio ? 1 : 0) + (expansions.eastWing ? 1 : 0);
  const bonusGuests = tierCount * 2;
  const intervalScale = tierCount === 2 ? 0.78 : tierCount === 1 ? 0.88 : 1.0;

  if (day <= 1) {
    return {
      maxCustomers: 2 + bonusGuests,
      firstSpawnDelaySec: 3.6,
      minSpawnIntervalSec: 18 * intervalScale,
      maxSpawnIntervalSec: 23 * intervalScale,
    };
  }
  if (day === 2) {
    return isRushHour
      ? {
          maxCustomers: 4 + bonusGuests,
          firstSpawnDelaySec: 2.0,
          minSpawnIntervalSec: 8 * intervalScale,
          maxSpawnIntervalSec: 11 * intervalScale,
        }
      : {
          maxCustomers: 3 + bonusGuests,
          firstSpawnDelaySec: 2.8,
          minSpawnIntervalSec: 14 * intervalScale,
          maxSpawnIntervalSec: 19 * intervalScale,
        };
  }
  return isRushHour
    ? {
        maxCustomers: ECONOMY.maxActiveCustomers + 1 + bonusGuests,
        firstSpawnDelaySec: 1.8,
        minSpawnIntervalSec: 6.5 * intervalScale,
        maxSpawnIntervalSec: 9.5 * intervalScale,
      }
    : {
        maxCustomers: ECONOMY.maxActiveCustomers + bonusGuests,
        firstSpawnDelaySec: 2.2,
        minSpawnIntervalSec: 11 * intervalScale,
        maxSpawnIntervalSec: 15 * intervalScale,
      };
}

export function saveProgress(progress: PersistedProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}
