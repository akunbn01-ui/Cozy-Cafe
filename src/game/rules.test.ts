import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceCooking,
  applyStationInteraction,
  calculateOrderPayment,
  canServeCustomer,
  findNearestInteraction,
  findPath,
  resolveActorPosition,
} from './rules';
import {
  buildStaticObstacles,
  createInitialStations,
  ECONOMY,
  INITIAL_SEATS,
  ROOM_BOUNDS,
  type CustomerData,
} from './types';

test('cooking transitions cleanly raw -> cooked -> burnt', () => {
  const stations = createInitialStations();
  const stove = stations.find((s) => s.id === 'stove_1')!;
  const pickupRaw = applyStationInteraction(stations.find((s) => s.id === 'meat_storage')!, null);
  assert.equal(pickupRaw.newHeld?.kind, 'raw_steak');

  const placeOnStove = applyStationInteraction(stove, pickupRaw.newHeld);
  assert.equal(placeOnStove.newHeld, null);
  assert.equal(stove.panState, 'cooking');
  assert.equal(stove.foodState, 'raw');

  // Halfway through cooking should still be raw
  const mid = advanceCooking(stove, ECONOMY.cookDurationSec * 0.5);
  assert.equal(mid.transitionedTo, null);
  assert.equal(stove.foodState, 'raw');

  // Reaching cookDuration transitions to cooked
  const done = advanceCooking(stove, ECONOMY.cookDurationSec * 0.6);
  assert.equal(done.transitionedTo, 'cooked');
  assert.equal(stove.foodState, 'cooked');

  // Leaving it too long burns it
  const burn = advanceCooking(stove, ECONOMY.burnDurationSec + 0.2);
  assert.equal(burn.transitionedTo, 'burnt');
  assert.equal(stove.foodState, 'burnt');
});

test('full fried steak workflow: pickup meat -> fry -> plate -> serve -> pay', () => {
  const stations = createInitialStations();
  const meat = stations.find((s) => s.id === 'meat_storage')!;
  const stove = stations.find((s) => s.id === 'stove_1')!;
  const plates = stations.find((s) => s.id === 'plate_storage')!;
  const cashier = stations.find((s) => s.id === 'cashier')!;

  let held = applyStationInteraction(meat, null).newHeld;
  assert.equal(held?.kind, 'raw_steak');

  held = applyStationInteraction(stove, held).newHeld;
  assert.equal(held, null);

  advanceCooking(stove, ECONOMY.cookDurationSec + 0.1);
  assert.equal(stove.foodState, 'cooked');

  held = applyStationInteraction(plates, held).newHeld;
  assert.equal(held?.kind, 'empty_plate');

  const plated = applyStationInteraction(stove, held);
  held = plated.newHeld;
  assert.equal(held?.kind, 'plated_steak');
  assert.equal(stove.panState, 'empty');

  const customer: CustomerData = {
    id: 'cust_1',
    name: 'Maya',
    kind: 'solo',
    groupId: null,
    archetypeIndex: 0,
    state: 'WAITING_FOR_FOOD',
    x: -1.02,
    z: 2.45,
    rotationY: 0,
    speed: 2,
    seatId: 'seat_2a',
    tableNumber: 2,
    stateTimer: 0,
    patience: 0.9,
    maxPatience: ECONOMY.customerPatienceSec,
    orderItem: 'fried_steak',
    hasFood: false,
    servedDish: null,
    paymentAmount: 0,
    paidAtRegister: false,
    path: [],
  };

  assert.equal(canServeCustomer(customer, held), true);
  assert.equal(canServeCustomer(customer, { kind: 'raw_steak' }), false);

  const pay = calculateOrderPayment('plated_steak', customer.patience);
  assert.equal(pay, ECONOMY.steakPrice + ECONOMY.quickBonusTip);

  cashier.pendingCash += pay;
  const collected = applyStationInteraction(cashier, null);
  assert.equal(collected.result.earnedMoney, pay);
  assert.equal(cashier.pendingCash, 0);
});

test('collision keeps player out of furniture and walls', () => {
  const stations = createInitialStations();
  const obstacles = buildStaticObstacles(stations);

  // Try walking straight into Table 2 center
  const hitTable = resolveActorPosition(0.0, 2.45, ECONOMY.playerRadius, obstacles, false);
  const insideTable =
    Math.abs(hitTable.x - 0.0) < 0.675 && Math.abs(hitTable.z - 2.45) < 0.675;
  assert.equal(insideTable, false);

  // Try walking out past west wall
  const hitWall = resolveActorPosition(-10, 0, ECONOMY.playerRadius, obstacles, false);
  assert.ok(hitWall.x >= ROOM_BOUNDS.minX);
});

test('pathfinding reaches every seat from the entrance door without crossing tables', () => {
  const stations = createInitialStations();
  const obstacles = buildStaticObstacles(stations);

  for (const seat of INITIAL_SEATS) {
    const path = findPath(ROOM_BOUNDS.doorX, 4.9, seat.standX, seat.standZ, obstacles, 0.32);
    assert.ok(path.length > 0, `expected path to ${seat.id}`);
    const last = path[path.length - 1];
    assert.ok(
      Math.hypot(last.x - seat.standX, last.z - seat.standZ) < 0.6,
      `path end should reach ${seat.id}`,
    );
  }
});

test('nearest interaction prefers serving waiting customer when holding plated steak', () => {
  const stations = createInitialStations();
  const seats = INITIAL_SEATS.map((s) => ({ ...s }));
  const customer: CustomerData = {
    id: 'cust_2',
    name: 'Leo',
    kind: 'solo',
    groupId: null,
    archetypeIndex: 1,
    state: 'WAITING_FOR_FOOD',
    x: seats[2].seatX,
    z: seats[2].seatZ,
    rotationY: 0,
    speed: 2,
    seatId: seats[2].id,
    tableNumber: 2,
    stateTimer: 0,
    patience: 0.85,
    maxPatience: ECONOMY.customerPatienceSec,
    orderItem: 'fried_steak',
    hasFood: false,
    servedDish: null,
    paymentAmount: 0,
    paidAtRegister: false,
    path: [],
  };

  const prompt = findNearestInteraction(
    seats[2].seatX - 0.8,
    seats[2].seatZ,
    { kind: 'plated_steak' },
    stations,
    [customer],
    seats,
  );
  assert.equal(prompt?.label, 'SERVE');
  assert.equal(prompt?.targetId, 'cust_2');
});

test('early days keep customer traffic calm and relaxed', async () => {
  const { getDayPacing } = await import('./rules');
  const day1 = getDayPacing(1);
  const day2 = getDayPacing(2);
  const day3 = getDayPacing(3);
  assert.equal(day1.maxCustomers, 2);
  assert.ok(day1.minSpawnIntervalSec > day2.minSpawnIntervalSec);
  assert.ok(day2.maxCustomers <= day3.maxCustomers);
  assert.ok(day1.firstSpawnDelaySec >= 3);
});

test('house latte brew workflow works and never burns', async () => {
  const { advanceBrewing, purchaseMenuUnlock } = await import('./rules');
  const unlock = purchaseMenuUnlock(200, ['fried_steak'], ['fried_steak'], 'house_latte');
  assert.equal(unlock.ok, true);
  assert.equal(unlock.money, 60);
  assert.ok(unlock.unlockedMenus.includes('house_latte'));
  assert.ok(unlock.activeMenus.includes('house_latte'));

  const stations = createInitialStations();
  const espresso = stations.find((s) => s.id === 'coffee_bar')!;

  // Locked espresso bar cannot brew
  const lockedAttempt = applyStationInteraction(espresso, null, ['fried_steak']);
  assert.equal(lockedAttempt.result.handled, false);

  // Unlocked espresso bar starts brewing
  const start = applyStationInteraction(espresso, null, unlock.unlockedMenus);
  assert.equal(start.result.handled, true);
  assert.equal(espresso.brewState, 'brewing');

  const mid = advanceBrewing(espresso, ECONOMY.brewDurationSec * 0.5);
  assert.equal(mid.readyNow, false);
  assert.equal(espresso.brewState, 'brewing');

  const done = advanceBrewing(espresso, ECONOMY.brewDurationSec * 0.6);
  assert.equal(done.readyNow, true);
  assert.equal(espresso.brewState, 'ready');

  // Even sitting for a long time does not burn latte
  advanceBrewing(espresso, 999);
  assert.equal(espresso.brewState, 'ready');

  const pickup = applyStationInteraction(espresso, null, unlock.unlockedMenus);
  assert.equal(pickup.newHeld?.kind, 'house_latte');
  assert.equal(espresso.brewState, 'idle');

  const latteCustomer: CustomerData = {
    id: 'cust_latte',
    name: 'Nadia',
    kind: 'solo',
    groupId: null,
    archetypeIndex: 2,
    state: 'WAITING_FOR_FOOD',
    x: 0,
    z: 0,
    rotationY: 0,
    speed: 2,
    seatId: 'seat_1a',
    tableNumber: 1,
    stateTimer: 0,
    patience: 0.8,
    maxPatience: ECONOMY.customerPatienceSec,
    orderItem: 'house_latte',
    hasFood: false,
    servedDish: null,
    paymentAmount: 0,
    paidAtRegister: false,
    path: [],
  };
  assert.equal(canServeCustomer(latteCustomer, pickup.newHeld), true);
  assert.equal(canServeCustomer(latteCustomer, { kind: 'plated_steak' }), false);
  assert.equal(
    calculateOrderPayment('house_latte', 0.8),
    ECONOMY.lattePrice + ECONOMY.latteQuickTip,
  );
});

test('garlic butter steak prep -> cook -> plate -> serve workflow', async () => {
  const { advancePrep } = await import('./rules');
  const stations = createInitialStations();
  const meat = stations.find((s) => s.id === 'meat_storage')!;
  const prep = stations.find((s) => s.id === 'prep_counter')!;
  const stove = stations.find((s) => s.id === 'stove_1')!;
  const plates = stations.find((s) => s.id === 'plate_storage')!;
  const unlocked = ['fried_steak', 'garlic_steak'] as const;

  let held = applyStationInteraction(meat, null, [...unlocked]).newHeld;
  assert.equal(held?.kind, 'raw_steak');

  held = applyStationInteraction(prep, held, [...unlocked]).newHeld;
  assert.equal(held, null);
  assert.equal(prep.prepState, 'prepping');

  const prepped = advancePrep(prep, ECONOMY.prepDurationSec + 0.1);
  assert.equal(prepped.readyNow, true);
  assert.equal(prep.prepState, 'ready');
  assert.equal(prep.item?.kind, 'seasoned_steak');

  held = applyStationInteraction(prep, null, [...unlocked]).newHeld;
  assert.equal(held?.kind, 'seasoned_steak');

  held = applyStationInteraction(stove, held, [...unlocked]).newHeld;
  assert.equal(held, null);
  assert.equal(stove.panRecipe, 'garlic_steak');

  advanceCooking(stove, ECONOMY.cookDurationSec + 0.1);
  assert.equal(stove.foodState, 'cooked');

  held = applyStationInteraction(plates, null, [...unlocked]).newHeld;
  held = applyStationInteraction(stove, held, [...unlocked]).newHeld;
  assert.equal(held?.kind, 'plated_garlic_steak');

  const garlicCustomer: CustomerData = {
    id: 'cust_garlic',
    name: 'Bima',
    kind: 'solo',
    groupId: null,
    archetypeIndex: 1,
    state: 'WAITING_FOR_FOOD',
    x: 0,
    z: 0,
    rotationY: 0,
    speed: 2,
    seatId: 'seat_2a',
    tableNumber: 2,
    stateTimer: 0,
    patience: 0.9,
    maxPatience: ECONOMY.customerPatienceSec,
    orderItem: 'garlic_steak',
    hasFood: false,
    servedDish: null,
    paymentAmount: 0,
    paidAtRegister: false,
    path: [],
  };
  assert.equal(canServeCustomer(garlicCustomer, held), true);
  assert.equal(canServeCustomer(garlicCustomer, { kind: 'plated_steak' }), false);
  assert.equal(
    calculateOrderPayment('plated_garlic_steak', 0.9),
    ECONOMY.garlicSteakPrice + ECONOMY.garlicQuickTip,
  );
});

test('economy, variety bonus, rent, menu toggles, and upgrades behave accurately', async () => {
  const {
    defaultUpgrades,
    getDailyRent,
    getEffectiveStats,
    getVarietyBonusRate,
    purchaseMenuUnlock,
    purchaseUpgrade,
    toggleActiveMenu,
  } = await import('./rules');

  assert.equal(ECONOMY.startingMoney, 25);
  assert.equal(getDailyRent(1), 30);
  assert.equal(getDailyRent(2), 40);
  assert.equal(getDailyRent(3), 50);

  assert.equal(getVarietyBonusRate(1), 0);
  assert.equal(getVarietyBonusRate(2), 0.15);
  assert.equal(getVarietyBonusRate(3), 0.3);
  assert.equal(getVarietyBonusRate(4), 0.4);

  // Cannot disable the last remaining active menu
  assert.deepEqual(toggleActiveMenu(['fried_steak'], ['fried_steak'], 'fried_steak'), ['fried_steak']);
  // Can toggle off when 2+ are active
  assert.deepEqual(
    toggleActiveMenu(['fried_steak', 'house_latte'], ['fried_steak', 'house_latte'], 'fried_steak'),
    ['house_latte'],
  );

  // Cannot unlock without enough money
  const failedUnlock = purchaseMenuUnlock(100, ['fried_steak'], ['fried_steak'], 'house_latte');
  assert.equal(failedUnlock.ok, false);
  assert.equal(failedUnlock.money, 100);

  // Upgrade scaling & cap at Lv 3
  let money = 2500;
  let upgrades = defaultUpgrades();
  const baseStats = getEffectiveStats(upgrades);
  for (let i = 0; i < 3; i++) {
    const res = purchaseUpgrade(money, upgrades, 'turbo_stove');
    assert.equal(res.ok, true);
    money = res.money;
    upgrades = res.upgrades;
  }
  assert.equal(upgrades.turbo_stove, 3);
  const capped = purchaseUpgrade(money, upgrades, 'turbo_stove');
  assert.equal(capped.ok, false);
  const upgradedStats = getEffectiveStats(upgrades);
  assert.ok(upgradedStats.cookDurationSec < baseStats.cookDurationSec);
  assert.ok(upgradedStats.burnDurationSec > baseStats.burnDurationSec);
});

test('4-minute day clock and Day 2+ Rush Hour schedule work accurately', async () => {
  const { getCafeClockLabel, getDayPacing, getRushHourStatus } = await import('./rules');

  assert.equal(ECONOMY.dayDurationSec, 240);
  assert.equal(getCafeClockLabel(240, 240), '08:00');
  assert.equal(getCafeClockLabel(160, 240), '12:00'); // 1/3 elapsed = 4h after 08:00
  assert.equal(getCafeClockLabel(0, 240), '20:00');

  // Day 1 has NO Rush Hour at any time
  assert.equal(getRushHourStatus(1, 150, 240).active, false);
  assert.equal(getRushHourStatus(1, 30, 240).active, false);

  // Day 2 has Lunch Rush (12:00-14:30), NO Dinner Rush
  const day2Lunch = getRushHourStatus(2, 150, 240); // ~12:30
  assert.equal(day2Lunch.active, true);
  assert.equal(day2Lunch.kind, 'lunch');
  assert.equal(getRushHourStatus(2, 30, 240).active, false); // ~18:30

  // Day 3 has BOTH Lunch Rush and Dinner Rush
  assert.equal(getRushHourStatus(3, 150, 240).kind, 'lunch');
  const day3Dinner = getRushHourStatus(3, 30, 240); // ~18:30
  assert.equal(day3Dinner.active, true);
  assert.equal(day3Dinner.kind, 'dinner');

  // Rush Hour raises customer cap and tightens spawn intervals
  const d2Normal = getDayPacing(2, false);
  const d2Rush = getDayPacing(2, true);
  assert.ok(d2Rush.maxCustomers > d2Normal.maxCustomers);
  assert.ok(d2Rush.minSpawnIntervalSec < d2Normal.minSpawnIntervalSec);
});

test('dirty plates, plate shelf stock limit, Dish Sink auto-wash, and trash guard work cleanly', async () => {
  const { advanceWashing } = await import('./rules');
  const stations = createInitialStations();
  const plates = stations.find((s) => s.id === 'plate_storage')!;
  const sink = stations.find((s) => s.id === 'sink')!;
  const trash = stations.find((s) => s.id === 'trash_bin')!;
  const seats = INITIAL_SEATS.map((s) => ({ ...s, dirtyPlate: false }));

  assert.equal(plates.cleanPlates, ECONOMY.startingCleanPlates);

  // Drain all clean plates
  for (let i = 0; i < ECONOMY.startingCleanPlates; i++) {
    const pick = applyStationInteraction(plates, null);
    assert.equal(pick.newHeld?.kind, 'empty_plate');
  }
  assert.equal(plates.cleanPlates, 0);

  // Cannot pick up when shelf is empty
  const emptyPick = applyStationInteraction(plates, null);
  assert.equal(emptyPick.newHeld, null);
  assert.equal(emptyPick.result.sound, 'error');

  // Dirty plate sitting on empty seat produces CLEAR prompt
  seats[0].dirtyPlate = true;
  const clearPrompt = findNearestInteraction(
    seats[0].plateX,
    seats[0].plateZ + 0.5,
    null,
    stations,
    [],
    seats,
  );
  assert.equal(clearPrompt?.targetType, 'seat');
  assert.equal(clearPrompt?.label, 'CLEAR');

  // Trash bin refuses dirty plate to prevent soft-locking plate stock
  const refuseTrash = applyStationInteraction(trash, { kind: 'dirty_plate' });
  assert.equal(refuseTrash.newHeld?.kind, 'dirty_plate');
  assert.equal(refuseTrash.result.sound, 'error');

  // Putting dirty plate in sink queues auto-wash and restores cleanPlates
  const putInSink = applyStationInteraction(sink, { kind: 'dirty_plate' });
  assert.equal(putInSink.newHeld, null);
  assert.equal(sink.dirtyCount, 1);

  const mid = advanceWashing(sink, ECONOMY.washDurationSec * 0.5, plates);
  assert.equal(mid.washedOne, false);
  assert.equal(plates.cleanPlates, 0);

  const done = advanceWashing(sink, ECONOMY.washDurationSec * 0.6, plates);
  assert.equal(done.washedOne, true);
  assert.equal(sink.dirtyCount, 0);
  assert.equal(plates.cleanPlates, 1);
});

test('Berry Pastry baking never burns, unlocks at $360, and pays correctly', async () => {
  const { advanceBaking, purchaseMenuUnlock } = await import('./rules');
  const unlock = purchaseMenuUnlock(400, ['fried_steak'], ['fried_steak'], 'berry_cake');
  assert.equal(unlock.ok, true);
  assert.equal(unlock.money, 40);

  const stations = createInitialStations();
  const oven = stations.find((s) => s.id === 'pastry_case')!;

  // Locked oven refuses to bake
  assert.equal(applyStationInteraction(oven, null, ['fried_steak']).result.handled, false);

  // Unlocked oven bakes and never burns
  assert.equal(applyStationInteraction(oven, null, unlock.unlockedMenus).result.handled, true);
  assert.equal(oven.bakeState, 'baking');
  assert.equal(advanceBaking(oven, ECONOMY.bakeDurationSec + 0.1).readyNow, true);
  assert.equal(oven.bakeState, 'ready');
  advanceBaking(oven, 999);
  assert.equal(oven.bakeState, 'ready');

  const picked = applyStationInteraction(oven, null, unlock.unlockedMenus).newHeld;
  assert.equal(picked?.kind, 'berry_cake');

  const customer: CustomerData = {
    id: 'cust_cake',
    name: 'Nora',
    kind: 'solo',
    groupId: null,
    archetypeIndex: 0,
    state: 'WAITING_FOR_FOOD',
    x: 0,
    z: 0,
    rotationY: 0,
    speed: 2,
    seatId: 'seat_1a',
    tableNumber: 1,
    stateTimer: 0,
    patience: 0.9,
    maxPatience: ECONOMY.customerPatienceSec,
    orderItem: 'berry_cake',
    hasFood: false,
    servedDish: null,
    paymentAmount: 0,
    paidAtRegister: false,
    path: [],
  };
  assert.equal(canServeCustomer(customer, picked), true);
  assert.equal(canServeCustomer(customer, { kind: 'house_latte' }), false);
  assert.equal(
    calculateOrderPayment('berry_cake', 0.9, 'solo'),
    ECONOMY.cakePrice + ECONOMY.cakeQuickTip,
  );
});

test('Food Critic pays 2x for fresh dishes and $0 for burnt dishes', () => {
  const soloSteak = calculateOrderPayment('plated_steak', 0.85, 'solo');
  const criticSteak = calculateOrderPayment('plated_steak', 0.85, 'critic');
  assert.equal(criticSteak, soloSteak * 2);

  const soloCake = calculateOrderPayment('berry_cake', 0.85, 'solo');
  const criticCake = calculateOrderPayment('berry_cake', 0.85, 'critic');
  assert.equal(criticCake, soloCake * 2);

  assert.equal(calculateOrderPayment('plated_burnt', 0.85, 'solo'), ECONOMY.burntSteakPrice);
  assert.equal(calculateOrderPayment('plated_burnt', 0.85, 'critic'), 0);
});

test('combo streak bonus tiers scale accurately', async () => {
  const { getComboBonusTip } = await import('./rules');
  assert.equal(getComboBonusTip(0), 0);
  assert.equal(getComboBonusTip(1), 0);
  assert.equal(getComboBonusTip(2), 2);
  assert.equal(getComboBonusTip(3), 2);
  assert.equal(getComboBonusTip(4), 5);
  assert.equal(getComboBonusTip(5), 5);
  assert.equal(getComboBonusTip(6), 9);
  assert.equal(getComboBonusTip(10), 9);
});

test('star rating clamps cleanly to [1.0, 5.0] and rounds to two decimals', async () => {
  const { updateStarRating } = await import('./rules');
  assert.equal(updateStarRating(3.0, 0.123), 3.12);
  assert.equal(updateStarRating(4.95, 0.3), 5.0);
  assert.equal(updateStarRating(1.05, -0.5), 1.0);
});

test('daily events and dish bonuses resolve deterministically and ignore burnt food', async () => {
  const { getDailyEvent, getEventDishBonus } = await import('./rules');

  const d1 = getDailyEvent(1, ['fried_steak']);
  assert.equal(d1.id, 'cozy_opening');
  assert.equal(getEventDishBonus(d1, 'plated_steak', 'solo'), 0);

  const d2Latte = getDailyEvent(2, ['fried_steak', 'house_latte']);
  assert.equal(d2Latte.id, 'coffee_morning');
  assert.equal(getEventDishBonus(d2Latte, 'house_latte', 'solo'), 5);
  assert.equal(getEventDishBonus(d2Latte, 'plated_steak', 'solo'), 0);

  const d3Steak = getDailyEvent(3, ['fried_steak']);
  assert.equal(d3Steak.id, 'steak_festival');
  assert.equal(getEventDishBonus(d3Steak, 'plated_steak', 'solo'), 6);
  assert.equal(getEventDishBonus(d3Steak, 'plated_garlic_steak', 'solo'), 6);
  assert.equal(getEventDishBonus(d3Steak, 'plated_burnt', 'solo'), 0);

  const d4Critic = getDailyEvent(4, ['fried_steak']);
  assert.equal(d4Critic.id, 'critic_day');
  assert.equal(getEventDishBonus(d4Critic, 'plated_steak', 'critic'), 10);
  assert.equal(getEventDishBonus(d4Critic, 'plated_burnt', 'critic'), 0);

  const d5Sweet = getDailyEvent(5, ['fried_steak', 'berry_cake']);
  assert.equal(d5Sweet.id, 'sweet_afternoon');
  assert.equal(getEventDishBonus(d5Sweet, 'berry_cake', 'solo'), 8);
});

test('daily missions generate 3 entries and claim each completion reward once', async () => {
  const { advanceMissions, generateDailyMissions } = await import('./rules');
  const missions = generateDailyMissions(1, ['fried_steak']);
  assert.equal(missions.length, 3);
  assert.equal(missions[0].kind, 'serve_total');
  assert.equal(missions[1].kind, 'reach_combo');
  assert.equal(missions[2].kind, 'clear_plates');

  const firstClear = advanceMissions(missions, { type: 'cleared_plate' });
  assert.equal(firstClear.length, 0);
  const secondClear = advanceMissions(missions, { type: 'cleared_plate' });
  assert.equal(secondClear.length, 1);
  assert.equal(secondClear[0].id, missions[2].id);
  // Subsequent clear does not double-claim
  const thirdClear = advanceMissions(missions, { type: 'cleared_plate' });
  assert.equal(thirdClear.length, 0);

  const comboHit = advanceMissions(missions, {
    type: 'served',
    dish: 'fried_steak',
    isRush: false,
    comboStreak: 2,
  });
  assert.ok(comboHit.some((m) => m.kind === 'reach_combo'));
});

test('staff hiring, active toggle, and daily wages behave accurately', async () => {
  const { defaultStaff, getDailyStaffWages, purchaseStaff, toggleStaffActive } = await import('./rules');
  let staff = defaultStaff();
  assert.equal(getDailyStaffWages(staff), 0);

  // Cannot hire without enough money
  const failHire = purchaseStaff(200, staff, 'busser');
  assert.equal(failHire.ok, false);
  assert.equal(failHire.money, 200);

  // Hire busser ($420, $35/day)
  const hiredBusser = purchaseStaff(500, staff, 'busser');
  assert.equal(hiredBusser.ok, true);
  assert.equal(hiredBusser.money, 80);
  staff = hiredBusser.staff;
  assert.equal(getDailyStaffWages(staff), 35);

  // Toggling busser off stops charging wages
  staff = toggleStaffActive(staff, 'busser');
  assert.equal(staff.busser.active, false);
  assert.equal(getDailyStaffWages(staff), 0);

  // Toggling unhired barista does nothing
  staff = toggleStaffActive(staff, 'barista');
  assert.equal(staff.barista.hired, false);
});

test('cafe customization sanitizes names and buys/toggles themes and decor', async () => {
  const {
    defaultCustomization,
    sanitizeCafeName,
    selectOrBuyAwningTheme,
    selectOrBuyFloorTheme,
    selectOrBuyWallTheme,
    toggleOrBuyDecor,
  } = await import('./rules');

  assert.equal(sanitizeCafeName('   '), 'COZY CAFE');
  assert.equal(sanitizeCafeName('luna  cafe!!'), 'LUNA CAFE');
  assert.equal(sanitizeCafeName('a very long cafe name over limit').length, 18);

  let cust = defaultCustomization();
  // Buy wall theme
  const failWall = selectOrBuyWallTheme(10, cust, 'terracotta_sun');
  assert.equal(failWall.ok, false);

  const buyWall = selectOrBuyWallTheme(200, cust, 'terracotta_sun');
  assert.equal(buyWall.ok, true);
  assert.equal(buyWall.purchased, true);
  cust = buyWall.customization;
  const afterBuyMoney = buyWall.money;

  // Re-selecting already unlocked theme is free
  const reselWall = selectOrBuyWallTheme(afterBuyMoney, cust, 'matcha_cream');
  assert.equal(reselWall.ok, true);
  assert.equal(reselWall.purchased, false);
  assert.equal(reselWall.money, afterBuyMoney);

  // Awning and floor purchases
  const buyAwning = selectOrBuyAwningTheme(200, cust, 'matcha_stripe');
  assert.equal(buyAwning.ok, true);
  assert.equal(buyAwning.purchased, true);
  cust = buyAwning.customization;

  const buyFloor = selectOrBuyFloorTheme(300, cust, 'checker_retro');
  assert.equal(buyFloor.ok, true);
  assert.equal(buyFloor.purchased, true);
  cust = buyFloor.customization;

  // Decor buy & toggle on/off for free
  const buyDecor = toggleOrBuyDecor(200, cust, 'string_lights');
  assert.equal(buyDecor.ok, true);
  assert.equal(buyDecor.purchased, true);
  assert.ok(buyDecor.customization.activeDecor.includes('string_lights'));
  cust = buyDecor.customization;

  const toggleOff = toggleOrBuyDecor(buyDecor.money, cust, 'string_lights');
  assert.equal(toggleOff.ok, true);
  assert.equal(toggleOff.purchased, false);
  assert.equal(toggleOff.customization.activeDecor.includes('string_lights'), false);
});

test('cafe expansions unlock patio and east wing, scale seats & pacing, and allow clean pathfinding', async () => {
  const { defaultExpansions, getActiveSeats, getDayPacing, purchaseExpansion } = await import('./rules');
  const stations = createInitialStations();

  let exp = defaultExpansions();
  assert.equal(getActiveSeats(exp).length, 8);
  assert.equal(getDayPacing(1, false, exp).maxCustomers, 2);

  // Insufficient funds fails cleanly
  const failPatio = purchaseExpansion(200, exp, 'patio');
  assert.equal(failPatio.ok, false);
  assert.equal(failPatio.expansions.patio, false);

  // Buy Outdoor Patio ($480)
  const buyPatio = purchaseExpansion(1500, exp, 'patio');
  assert.equal(buyPatio.ok, true);
  assert.equal(buyPatio.money, 1020);
  assert.equal(buyPatio.expansions.patio, true);
  exp = buyPatio.expansions;
  assert.equal(getActiveSeats(exp).length, 12);
  assert.equal(getDayPacing(1, false, exp).maxCustomers, 4);

  // Re-buying patio fails cleanly
  assert.equal(purchaseExpansion(1020, exp, 'patio').ok, false);

  // Buy East Dining Wing ($850)
  const buyWing = purchaseExpansion(1020, exp, 'east_wing');
  assert.equal(buyWing.ok, true);
  assert.equal(buyWing.money, 170);
  assert.equal(buyWing.expansions.eastWing, true);
  exp = buyWing.expansions;
  assert.equal(getActiveSeats(exp).length, 16);
  assert.equal(getDayPacing(3, true, exp).maxCustomers, ECONOMY.maxActiveCustomers + 5);

  const obstacles = buildStaticObstacles(stations, exp);
  // Pathfinding from inside kitchen & entrance door must cleanly reach every one of the 16 seats
  for (const seat of getActiveSeats(exp)) {
    const path = findPath(ROOM_BOUNDS.doorX, 4.9, seat.standX, seat.standZ, obstacles, 0.34, exp);
    assert.ok(path.length > 0, `expected path to ${seat.id}`);
    const last = path[path.length - 1];
    assert.ok(
      Math.hypot(last.x - seat.standX, last.z - seat.standZ) < 0.6,
      `path end should reach ${seat.id} (got ${last.x},${last.z} vs ${seat.standX},${seat.standZ})`,
    );
  }

  // Player walking inside East Wing can go past old x=6.75 wall up to expandedMaxX
  const eastPos = resolveActorPosition(9.5, 0.5, ECONOMY.playerRadius, obstacles, false, exp);
  assert.ok(eastPos.x > 8.5, 'player should move freely inside East Wing');

  // Player stepping through front door onto Patio reaches patio Z smoothly
  const doorStep = resolveActorPosition(ROOM_BOUNDS.doorX, 6.2, ECONOMY.playerRadius, obstacles, false, exp);
  assert.ok(doorStep.z > 5.7, 'player should step cleanly through front door onto Patio');
});


