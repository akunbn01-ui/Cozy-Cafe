import { useState } from 'react';
import {
  Check,
  Lock,
  Maximize2,
  Palette,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { getActiveSeats, getDailyRent } from '../game/rules';
import {
  EXPANSION_CATALOG,
  MENU_CATALOG,
  STAFF_CATALOG,
  UPGRADE_CATALOG,
  type AwningThemeId,
  type DecorId,
  type ExpansionId,
  type FloorThemeId,
  type HudSnapshot,
  type MenuId,
  type StaffId,
  type UpgradeId,
  type WallThemeId,
} from '../game/types';
import { CustomizePanel } from './CustomizePanel';
import { CakeIcon, ItemBadgeIcon, LatteIcon } from './HudIcons';

interface DaySummaryModalProps {
  hud: HudSnapshot;
  onStartNextDay: () => void;
  onRestartFresh: () => void;
  onGoToTitle: () => void;
  onToggleMenu: (id: MenuId) => void;
  onUnlockMenu: (id: MenuId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyExpansion: (id: ExpansionId) => void;
  onHireStaff: (id: StaffId) => void;
  onToggleStaff: (id: StaffId) => void;
  onSetCafeName: (name: string) => void;
  onWallTheme: (id: WallThemeId) => void;
  onAwningTheme: (id: AwningThemeId) => void;
  onFloorTheme: (id: FloorThemeId) => void;
  onToggleDecor: (id: DecorId) => void;
}

type ShopTab = 'menu' | 'upgrades' | 'expand' | 'staff' | 'style';

export function DaySummaryModal({
  hud,
  onStartNextDay,
  onRestartFresh,
  onGoToTitle,
  onToggleMenu,
  onUnlockMenu,
  onBuyUpgrade,
  onBuyExpansion,
  onHireStaff,
  onToggleStaff,
  onSetCafeName,
  onWallTheme,
  onAwningTheme,
  onFloorTheme,
  onToggleDecor,
}: DaySummaryModalProps) {
  const [shopTab, setShopTab] = useState<ShopTab>('menu');
  const summary = hud.summary;
  if (!summary) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#3D2415]/55 p-3 sm:p-4">
      <div className="cafe-panel flex max-h-[94vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-3xl p-4 sm:p-5">
        {/* Header & Balance */}
        <div className="flex items-center justify-between gap-2">
          <div className="text-left">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F7F56]">
              Day {summary.day} Complete
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-[#3D2415]">
              {summary.isBankrupt ? 'Cafe Bankrupt!' : 'Daily Summary & Prep'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 rounded-2xl border-2 border-[#3D2415] bg-[#F5EBD6] px-3 py-1.5">
            <Wallet className="h-4 w-4 text-[#4F7F56]" />
            <span
              data-testid="shop-money"
              className={`font-display tabular-nums text-lg font-bold ${
                hud.money < 0 ? 'text-[#A62428]' : 'text-[#2F5B35]'
              }`}
            >
              ${hud.money}
            </span>
          </div>
        </div>

        {/* Rating + Combo + Missions Highlights */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="flex flex-col items-center rounded-xl border border-[#E5D3B8] bg-[#FFF8DC] py-1.5 px-2">
            <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#9A6B06]">
              <Star className="h-3 w-3 fill-[#F0B429] text-[#B87D0E]" />
              <span>Rating</span>
            </div>
            <div className="font-display tabular-nums text-sm sm:text-base font-bold text-[#3D2415]">
              {summary.starRating.toFixed(1)}{' '}
              <span
                className={`text-[11px] ${
                  summary.starDelta >= 0 ? 'text-[#237A3A]' : 'text-[#A62428]'
                }`}
              >
                ({summary.starDelta >= 0 ? '+' : ''}
                {summary.starDelta.toFixed(2)})
              </span>
            </div>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-[#E5D3B8] bg-[#FDEEE7] py-1.5 px-2">
            <div className="text-[10px] font-extrabold uppercase text-[#B33920]">Best Combo</div>
            <div className="font-display tabular-nums text-sm sm:text-base font-bold text-[#3D2415]">
              {summary.bestCombo}×
            </div>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-[#E5D3B8] bg-[#EDF7EE] py-1.5 px-2">
            <div className="text-[10px] font-extrabold uppercase text-[#2F5B35]">Missions</div>
            <div className="font-display tabular-nums text-sm sm:text-base font-bold text-[#3D2415]">
              {summary.missionsCompleted}/{hud.missions.length}
            </div>
          </div>
        </div>

        {/* Financial Ledger */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 rounded-2xl bg-[#F5EBD6] p-2.5 text-center">
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">Sales</div>
            <div className="font-display tabular-nums text-sm font-bold text-[#3D2415]">
              +${summary.grossEarnings}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">
              Variety{summary.varietyBonusRate > 0 ? ` +${Math.round(summary.varietyBonusRate * 100)}%` : ''}
            </div>
            <div className="font-display tabular-nums text-sm font-bold text-[#237A3A]">
              +${summary.varietyBonus}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">Missions</div>
            <div className="font-display tabular-nums text-sm font-bold text-[#237A3A]">
              +${summary.missionBonus}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">Wages</div>
            <div className="font-display tabular-nums text-sm font-bold text-[#A62428]">
              -${summary.staffWages}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">Rent</div>
            <div className="font-display tabular-nums text-sm font-bold text-[#A62428]">
              -${summary.rentBill}
            </div>
          </div>
          <div>
            <div className="text-[9px] font-extrabold uppercase text-[#8C6140]">Net</div>
            <div
              className={`font-display tabular-nums text-sm font-bold ${
                summary.netProfit >= 0 ? 'text-[#2F5B35]' : 'text-[#A62428]'
              }`}
            >
              {summary.netProfit >= 0 ? '+' : ''}${summary.netProfit}
            </div>
          </div>
        </div>

        {summary.isBankrupt && (
          <div className="rounded-xl border-2 border-[#A62428] bg-[#FDE5E5] px-3 py-2 text-xs font-extrabold text-[#7A2416]">
            Cash dropped below $0 after bills. Start fresh from Day 1 (your cafe style stays!).
          </div>
        )}

        {/* 5 Compact Tabs */}
        {!summary.isBankrupt && (
          <>
            <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#EFE0C7] p-1">
              {(
                [
                  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
                  { id: 'upgrades', label: 'Gear', icon: ShoppingBag },
                  { id: 'expand', label: 'Expand', icon: Maximize2 },
                  { id: 'staff', label: 'Staff', icon: Users },
                  { id: 'style', label: 'Style', icon: Palette },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`tab-${id}`}
                  onClick={() => setShopTab(id)}
                  className={`cafe-btn flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${
                    shopTab === id
                      ? 'bg-[#FFF8EC] text-[#3D2415] shadow-sm'
                      : 'text-[#6E4325]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {shopTab === 'menu' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#6E4325]">
                  <span>Pick menus for tomorrow ({hud.activeMenus.length}/4):</span>
                  <span className="inline-flex items-center gap-1 text-[#237A3A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {hud.activeMenus.length >= 4
                      ? '+40% Max Bonus'
                      : hud.activeMenus.length === 3
                        ? '+30% Bonus Active'
                        : hud.activeMenus.length === 2
                          ? '+15% Bonus Active'
                          : '2+ menus = bonus!'}
                  </span>
                </div>

                {MENU_CATALOG.map((item) => {
                  const unlocked = hud.unlockedMenus.includes(item.id);
                  const active = hud.activeMenus.includes(item.id);
                  const canAfford = hud.money >= item.unlockPrice;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 ${
                        active
                          ? 'border-[#4F7F56] bg-[#EDF7EE]'
                          : unlocked
                            ? 'border-[#D9C3A3] bg-[#FFFDF8]'
                            : 'border-[#D9C3A3] bg-[#F5EBD6]/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-left">
                        {item.id === 'house_latte' ? (
                          <LatteIcon className="h-7 w-7 shrink-0" />
                        ) : item.id === 'berry_cake' ? (
                          <CakeIcon className="h-7 w-7 shrink-0" />
                        ) : item.id === 'garlic_steak' ? (
                          <ItemBadgeIcon kind="plated_garlic_steak" className="h-7 w-7 shrink-0" />
                        ) : (
                          <ItemBadgeIcon kind="plated_steak" className="h-7 w-7 shrink-0" />
                        )}
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3D2415]">
                            <span>{item.label}</span>
                            <span className="text-xs font-bold text-[#2F5B35]">${item.price}</span>
                          </div>
                          <div className="text-[10px] font-bold text-[#8C6140]">
                            {item.stepsHint}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          data-testid={`toggle-menu-${item.id}`}
                          disabled={active && hud.activeMenus.length <= 1}
                          onClick={() => onToggleMenu(item.id)}
                          className={`cafe-btn flex shrink-0 items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${
                            active
                              ? 'border-[#355C3B] bg-[#4F7F56] text-[#FFF8EC]'
                              : 'border-[#C9B290] bg-[#FFF8EC] text-[#6E4325]'
                          } ${active && hud.activeMenus.length <= 1 ? 'opacity-80' : ''}`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          <span>{active ? 'ON' : 'OFF'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`unlock-menu-${item.id}`}
                          disabled={!canAfford}
                          onClick={() => onUnlockMenu(item.id)}
                          className={`cafe-btn flex shrink-0 items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${
                            canAfford
                              ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                              : 'border-[#C9B290] bg-[#E9DCC8] text-[#8C6140]'
                          }`}
                        >
                          <Lock className="h-3 w-3" />
                          <span>Unlock ${item.unlockPrice}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {shopTab === 'upgrades' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {UPGRADE_CATALOG.map((u) => {
                  const lv = hud.upgrades[u.id] ?? 0;
                  const isMax = lv >= u.maxLevel;
                  const cost = isMax ? 0 : u.costs[lv];
                  const canAfford = !isMax && hud.money >= cost;
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-[#D9C3A3] bg-[#FFFDF8] p-2.5 text-left"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-[#3D2415]">{u.label}</span>
                          <div className="flex gap-0.5">
                            {[0, 1, 2].map((pip) => (
                              <span
                                key={pip}
                                className={`h-2 w-2 rounded-full ${
                                  pip < lv ? 'bg-[#4F7F56]' : 'bg-[#DFD0B8]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-0.5 text-[10px] font-bold text-[#8C6140]">
                          {u.effectHint}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid={`buy-upgrade-${u.id}`}
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyUpgrade(u.id)}
                        className={`cafe-btn w-full rounded-lg border-2 py-1 text-xs font-extrabold ${
                          isMax
                            ? 'border-[#A8C4AC] bg-[#E5F4E5] text-[#2F5B35]'
                            : canAfford
                              ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                              : 'border-[#D9C3A3] bg-[#EFE0C7] text-[#8C6140]'
                        }`}
                      >
                        {isMax ? 'MAXED' : `Buy $${cost}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {shopTab === 'expand' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#6E4325]">
                  <span>Expand your cafe space &amp; seating capacity:</span>
                  <span className="font-extrabold text-[#2F5B35]">
                    {getActiveSeats(hud.expansions).length} Seats Active
                  </span>
                </div>
                {EXPANSION_CATALOG.map((exp) => {
                  const built =
                    exp.id === 'patio' ? hud.expansions.patio : hud.expansions.eastWing;
                  const canAfford = hud.money >= exp.cost;
                  return (
                    <div
                      key={exp.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left ${
                        built
                          ? 'border-[#4F7F56] bg-[#EDF7EE]'
                          : 'border-[#D9C3A3] bg-[#FFFDF8]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3D2415]/20 text-[#FFF8EC]"
                          style={{ backgroundColor: exp.accentColor }}
                        >
                          <Maximize2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-[#3D2415]">{exp.label}</div>
                          <div className="text-[10px] font-bold text-[#4F7F56]">
                            {exp.seatSummary}
                          </div>
                          <div className="text-[10px] font-bold text-[#8C6140]">
                            {exp.effectHint}
                          </div>
                        </div>
                      </div>

                      {built ? (
                        <span
                          data-testid={`expansion-built-${exp.id}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#355C3B] bg-[#4F7F56] px-3 py-1.5 text-xs font-extrabold text-[#FFF8EC]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Built</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`buy-expansion-${exp.id}`}
                          disabled={!canAfford}
                          onClick={() => onBuyExpansion(exp.id)}
                          className={`cafe-btn shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                            canAfford
                              ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                              : 'border-[#C9B290] bg-[#E9DCC8] text-[#8C6140]'
                          }`}
                        >
                          Build ${exp.cost}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {shopTab === 'staff' && (
              <div className="flex flex-col gap-2">
                <div className="px-1 text-left text-[11px] font-bold text-[#6E4325]">
                  Hire friendly AI helpers to keep service snappy. Daily wages only charge when ON.
                </div>
                {STAFF_CATALOG.map((s) => {
                  const st = hud.staff[s.id];
                  const canAfford = hud.money >= s.hireCost;
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left ${
                        st.hired && st.active
                          ? 'border-[#4F7F56] bg-[#EDF7EE]'
                          : 'border-[#D9C3A3] bg-[#FFFDF8]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#3D2415]/20 text-[#FFF8EC]"
                          style={{ backgroundColor: s.accentColor }}
                        >
                          <Users className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3D2415]">
                            <span>{s.label}</span>
                            <span className="text-[10px] font-bold text-[#A62428]">
                              -${s.dailyWage}/day
                            </span>
                          </div>
                          <div className="text-[10px] font-bold text-[#8C6140]">{s.roleHint}</div>
                        </div>
                      </div>

                      {st.hired ? (
                        <button
                          type="button"
                          data-testid={`toggle-staff-${s.id}`}
                          onClick={() => onToggleStaff(s.id)}
                          className={`cafe-btn shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                            st.active
                              ? 'border-[#355C3B] bg-[#4F7F56] text-[#FFF8EC]'
                              : 'border-[#C9B290] bg-[#FFF8EC] text-[#6E4325]'
                          }`}
                        >
                          {st.active ? 'ON SHIFT' : 'OFF DUTY'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`hire-staff-${s.id}`}
                          disabled={!canAfford}
                          onClick={() => onHireStaff(s.id)}
                          className={`cafe-btn shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                            canAfford
                              ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                              : 'border-[#C9B290] bg-[#E9DCC8] text-[#8C6140]'
                          }`}
                        >
                          Hire ${s.hireCost}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {shopTab === 'style' && (
              <CustomizePanel
                money={hud.money}
                customization={hud.customization}
                expansions={hud.expansions}
                onSetCafeName={onSetCafeName}
                onWallTheme={onWallTheme}
                onAwningTheme={onAwningTheme}
                onFloorTheme={onFloorTheme}
                onToggleDecor={onToggleDecor}
                onBuyExpansion={onBuyExpansion}
              />
            )}
          </>
        )}

        {/* Footer Action Buttons */}
        <div className="flex flex-col gap-1.5 pt-1">
          {summary.isBankrupt ? (
            <button
              type="button"
              data-start="true"
              onClick={onRestartFresh}
              className="cafe-btn font-display flex items-center justify-center gap-2 rounded-2xl border-[3px] border-[#3D2415] bg-[#E46C55] py-2.5 text-lg font-bold text-[#FFF8EC] shadow-[0_4px_0_#3D2415]"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Start Fresh (Day 1)</span>
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartNextDay}
              className="cafe-btn font-display flex items-center justify-center gap-2 rounded-2xl border-[3px] border-[#3D2415] bg-[#E46C55] py-2.5 text-lg font-bold text-[#FFF8EC] shadow-[0_4px_0_#3D2415]"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                Start Day {summary.day + 1} (Bills ${getDailyRent(summary.day + 1) + hud.staffWages})
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToTitle}
            className="cafe-btn rounded-xl py-1 text-xs font-extrabold text-[#6E4325] hover:bg-[#EFE0C7]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
