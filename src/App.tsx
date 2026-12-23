import { useEffect, useRef, useState } from 'react';
import {
  CakeSlice,
  Check,
  Coffee,
  Droplets,
  Flame,
  ListChecks,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { CustomizePanel } from './components/CustomizePanel';
import { DaySummaryModal } from './components/DaySummaryModal';
import {
  CakeIcon,
  DirtyPlateIcon,
  ItemBadgeIcon,
  LatteIcon,
  PlateIcon,
  SteakIcon,
  TitleLockupSvg,
} from './components/HudIcons';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VirtualJoystick } from './components/VirtualJoystick';
import { CafeEngine } from './game/CafeEngine';
import {
  defaultCustomization,
  defaultExpansions,
  defaultStaff,
  defaultUpgrades,
  generateDailyMissions,
  getDailyEvent,
  getDailyRent,
} from './game/rules';
import {
  ECONOMY,
  ITEM_LABELS,
  MENU_CATALOG,
  type GraphicsQuality,
  type HudSnapshot,
} from './game/types';

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  money: ECONOMY.startingMoney,
  day: 1,
  cafeOpen: true,
  cafeClock: '08:00',
  dayTimeRemaining: ECONOMY.dayDurationSec,
  dayDuration: ECONOMY.dayDurationSec,
  rushHourActive: false,
  rushHourLabel: null,
  heldItem: null,
  cleanPlates: ECONOMY.startingCleanPlates,
  dirtyPlatesOnTables: 0,
  unlockedMenus: ['fried_steak'],
  activeMenus: ['fried_steak'],
  varietyBonusRate: 0,
  upgrades: defaultUpgrades(),
  rentBill: getDailyRent(1),
  activeOrders: [],
  customerMeters: [],
  cookingMeters: [],
  prompt: null,
  projectedPrompt: null,
  pendingCash: 0,
  ordersCompleted: 0,
  dayEarnings: 0,
  burntItems: 0,
  starRating: 3.0,
  comboStreak: 0,
  bestCombo: 0,
  dailyEvent: getDailyEvent(1, ['fried_steak']),
  missions: generateDailyMissions(1, ['fried_steak']),
  staff: defaultStaff(),
  staffWages: 0,
  expansions: defaultExpansions(),
  customization: defaultCustomization(),
  floatingPopups: [],
  musicMuted: false,
  summary: null,
  toast: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CafeEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [quality, setQuality] = useState<GraphicsQuality>('medium');
  const [muted, setMuted] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [showMissions, setShowMissions] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const engine = new CafeEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    setQuality(engine.getQuality());
    setMuted(engine.isMuted());

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewDay(false, false);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleQualityChange = (q: GraphicsQuality) => {
    engineRef.current?.setQuality(q);
    setQuality(q);
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
    if (engineRef.current) setMuted(engineRef.current.isMuted());
  };

  const handleToggleMusic = () => {
    engineRef.current?.toggleMusicMute();
  };

  const handleStart = (advanceDay = false) => {
    setShowCustomize(false);
    setShowMissions(false);
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.startNewDay(advanceDay);
  };

  const accentBg = (accent?: string) => {
    if (accent === 'serve' || accent === 'cash') return 'bg-[#54945A] hover:bg-[#49844E] text-[#FFF8EC]';
    if (accent === 'trash') return 'bg-[#D95B43] hover:bg-[#C44D36] text-[#FFF8EC]';
    if (accent === 'cook') return 'bg-[#E58C2B] hover:bg-[#D17C1F] text-[#FFF8EC]';
    if (accent === 'place') return 'bg-[#5B94BD] hover:bg-[#4D83AA] text-[#FFF8EC]';
    return 'bg-[#E46C55] hover:bg-[#D25B44] text-[#FFF8EC]';
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none bg-[#CDE8F7]">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        data-testid="cafe-canvas-mount"
        className="absolute inset-0 h-full w-full"
      />

      {/* ────────────────── TITLE SCREEN ────────────────── */}
      {hud.phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-6 sm:py-9">
          {/* Upper negative-space title emblem */}
          <div className="flex flex-col items-center">
            <TitleLockupSvg />
          </div>

          {/* Bottom calm CTA strip keeping center 3D cafe unobstructed */}
          <div className="pointer-events-auto flex flex-col items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={() => handleStart(false)}
              className="cafe-btn font-display flex items-center gap-2.5 rounded-2xl border-[3px] border-[#3D2415] bg-[#E46C55] px-10 py-3.5 text-2xl font-bold tracking-wide text-[#FFF8EC] shadow-[0_6px_0_#3D2415,0_12px_24px_rgba(61,36,21,0.28)] hover:bg-[#D85E47]"
            >
              <Play className="h-6 w-6 fill-current" />
              <span>Play Day {hud.day}</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="cafe-panel flex items-center gap-1.5 rounded-xl px-2 py-1">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleQualityChange(q)}
                    className={`cafe-btn rounded-lg px-3 py-1 text-xs font-extrabold capitalize whitespace-nowrap ${
                      quality === q
                        ? 'bg-[#4F7F56] text-[#FFF8EC]'
                        : 'text-[#6E4325] hover:bg-[#EFE0C7]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="btn-title-style"
                onClick={() => setShowCustomize(true)}
                className="cafe-btn cafe-panel flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#3D2415] hover:bg-[#EFE0C7]"
              >
                <Palette className="h-3.5 w-3.5 text-[#E46C55]" />
                <span>Style</span>
              </button>
              <PWAInstallButton />
            </div>

            <p className="rounded-full border border-[#3D2415]/15 bg-[#FFF9F0]/88 px-3.5 py-1 text-center text-[11px] sm:text-xs font-bold text-[#3D2415] shadow-sm">
              WASD / Joystick Move · Space / E / Action Button Interact · P Pause
            </p>
          </div>
        </div>
      )}

      {/* ────────────────── PLAYING HUD ────────────────── */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
          {/* Top Perimeter Row */}
          <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-1.5 sm:gap-2">
            {/* Top-Left: Day, Money & Cafe Open/Close */}
            <div className="pointer-events-auto flex flex-col gap-1.5">
              <div className="cafe-panel flex items-center gap-1.5 sm:gap-3 rounded-2xl px-2.5 py-1.5 sm:px-3.5 sm:py-2">
                <div className="flex flex-col leading-none">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#8C6140]">
                    Day
                  </span>
                  <span className="font-display tabular-nums text-base sm:text-xl font-bold text-[#3D2415]">
                    {hud.day}
                  </span>
                </div>

                <div className="h-5 sm:h-6 w-[2px] rounded bg-[#D9C3A3]" />

                <div className="flex items-center gap-1">
                  <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-[#4F7F56]" />
                  <span
                    data-testid="hud-money"
                    className="font-display tabular-nums text-base sm:text-xl font-bold text-[#2F5B35]"
                  >
                    ${hud.money}
                  </span>
                </div>

                <div className="h-5 sm:h-6 w-[2px] rounded bg-[#D9C3A3]" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.toggleCafeOpen();
                  }}
                  aria-label={hud.cafeOpen ? 'Close cafe door' : 'Open cafe door'}
                  className={`cafe-btn flex items-center gap-1 rounded-lg px-1.5 sm:px-2 py-1 text-[10px] sm:text-[11px] font-extrabold whitespace-nowrap ${
                    hud.cafeOpen
                      ? 'bg-[#4F7F56] text-[#FFF8EC]'
                      : 'bg-[#D95B43] text-[#FFF8EC]'
                  }`}
                >
                  <Store className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">{hud.cafeOpen ? 'OPEN' : 'CLOSED'}</span>
                  <span data-testid="hud-cafe-clock" className="tabular-nums font-black">{hud.cafeClock}</span>
                  <span className="hidden sm:inline tabular-nums opacity-80">({formatClock(hud.dayTimeRemaining)})</span>
                </button>

                <div className="h-5 sm:h-6 w-[2px] rounded bg-[#D9C3A3]" />

                <div
                  data-testid="hud-clean-plates"
                  className={`flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-extrabold ${
                    hud.cleanPlates <= 1
                      ? 'bg-[#FDE5E5] text-[#A62428] animate-pulse'
                      : 'text-[#3D2415]'
                  }`}
                  title="Clean plates on shelf"
                >
                  <PlateIcon className="h-4 w-4 shrink-0" />
                  <span className="tabular-nums">{hud.cleanPlates}</span>
                </div>

                <div className="h-5 sm:h-6 w-[2px] rounded bg-[#D9C3A3]" />

                <div
                  data-testid="hud-stars"
                  className="flex items-center gap-0.5 text-xs font-extrabold text-[#3D2415]"
                  title="Cafe Star Rating"
                >
                  <Star className="h-3.5 w-3.5 fill-[#F0B429] text-[#B87D0E]" />
                  <span className="tabular-nums">{hud.starRating.toFixed(1)}</span>
                </div>

                {hud.dirtyPlatesOnTables > 0 && (
                  <div
                    data-testid="hud-dirty-alert"
                    className="hidden sm:flex items-center gap-1 rounded-lg bg-[#FFF2D6] px-1.5 py-0.5 text-[11px] font-extrabold text-[#9A5B14]"
                    title="Dirty plates waiting on tables"
                  >
                    <DirtyPlateIcon className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">{hud.dirtyPlatesOnTables}</span>
                  </div>
                )}

                {hud.rushHourActive && hud.rushHourLabel && (
                  <div
                    data-testid="hud-rush-badge"
                    className="flex animate-pulse items-center gap-1 rounded-lg border-2 border-[#B33920] bg-[#FFE3D6] px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-[#A62428] whitespace-nowrap"
                  >
                    <Flame className="h-3 w-3 fill-[#E46C55] text-[#A62428]" />
                    <span className="hidden sm:inline">{hud.rushHourLabel}</span>
                    <span>+${ECONOMY.rushHourTip}</span>
                  </div>
                )}
              </div>

              {/* Compact Daily Event + Combo Streak strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  data-testid="hud-daily-event"
                  className="cafe-panel hidden sm:flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-extrabold text-[#3D2415]"
                  title={hud.dailyEvent.shortHint}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: hud.dailyEvent.accentColor }}
                  />
                  <span>{hud.dailyEvent.label}</span>
                  <span className="text-[#8C6140]">· {hud.dailyEvent.shortHint}</span>
                </div>
                {hud.comboStreak >= 2 && (
                  <div
                    data-testid="hud-combo"
                    className="flex items-center gap-1 rounded-xl border-2 border-[#B33920] bg-[#FFF4D6] px-2.5 py-1 text-[11px] font-black text-[#A62428] shadow-[0_2px_0_rgba(61,36,21,0.2)]"
                  >
                    <Sparkles className="h-3 w-3 text-[#D9821E]" />
                    <span>{hud.comboStreak}× Combo</span>
                  </div>
                )}
              </div>

              {/* Compact cooking / brewing / prep status indicator(s) */}
              {hud.cookingMeters.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {hud.cookingMeters.map((m) => {
                    const isRaw = m.foodState === 'raw';
                    const isCooked = m.foodState === 'cooked';
                    const isStove = m.stationKind === 'stove';
                    const pct = isRaw
                      ? Math.min(100, Math.round(m.progress * 100))
                      : isCooked
                        ? isStove
                          ? Math.max(0, Math.min(100, Math.round((2 - m.progress) * 100)))
                          : 100
                        : 100;
                    const barColor = isRaw
                      ? m.stationKind === 'espresso'
                        ? 'bg-[#8B5A34]'
                        : m.stationKind === 'bake'
                          ? 'bg-[#C95A87]'
                          : m.stationKind === 'sink'
                            ? 'bg-[#3EA3D8]'
                            : 'bg-[#E99B3C]'
                      : isCooked
                        ? 'bg-[#3CA358]'
                        : 'bg-[#C93B3F]';
                    const statusLabel = isRaw
                      ? m.stationKind === 'espresso'
                        ? `Brew ${pct}%`
                        : m.stationKind === 'prep'
                          ? `Prep ${pct}%`
                          : m.stationKind === 'bake'
                            ? `Bake ${pct}%`
                            : m.stationKind === 'sink'
                              ? `Wash ${pct}%`
                              : `Cook ${pct}%`
                      : isCooked
                        ? 'READY!'
                        : 'BURNT!';
                    return (
                      <div
                        key={m.stationId}
                        className={`cafe-panel flex items-center gap-2 rounded-xl px-2.5 py-1.5 ${
                          isCooked ? 'ring-2 ring-[#3CA358]' : m.foodState === 'burnt' ? 'ring-2 ring-[#C93B3F]' : ''
                        }`}
                      >
                        {m.stationKind === 'espresso' ? (
                          <LatteIcon className="h-5 w-5 shrink-0" />
                        ) : m.stationKind === 'bake' ? (
                          <CakeIcon className="h-5 w-5 shrink-0" />
                        ) : m.stationKind === 'sink' ? (
                          <DirtyPlateIcon className="h-5 w-5 shrink-0" />
                        ) : (
                          <SteakIcon state={m.foodState} className="h-5 w-5 shrink-0" />
                        )}
                        <div className="w-24 sm:w-28">
                          <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold leading-none text-[#3D2415]">
                            <span>{m.label}</span>
                            <span
                              className={
                                isCooked
                                  ? 'text-[#237A3A]'
                                  : isRaw
                                    ? 'text-[#B86812]'
                                    : 'text-[#A62428]'
                              }
                            >
                              {statusLabel}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E5D3B8]">
                            <div
                              className={`h-full rounded-full transition-all duration-100 ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top-Center: Active Customer Order Tickets */}
            {hud.activeOrders.length > 0 && (
              <div className="hidden md:flex items-center gap-2">
                {hud.activeOrders.map((ord) => (
                  <div
                    key={ord.customerId}
                    className="cafe-panel flex min-w-[122px] flex-col rounded-xl px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#3D2415]">
                      <span className="whitespace-nowrap">
                        {ord.kind === 'critic' && <span className="mr-0.5 text-[#B87D0E]">★</span>}
                        {ord.kind === 'couple' && <span className="mr-0.5 text-[#C95A87]">♥</span>}
                        T{ord.tableNumber} · {ord.customerName}
                      </span>
                      <span className="text-[10px] font-bold text-[#6E4325]">
                        {ord.state === 'EATING'
                          ? 'Eating'
                          : ord.state === 'ORDERING'
                            ? 'Menu'
                            : 'Wait'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      {ord.orderItem === 'house_latte' ? (
                        <LatteIcon className="h-4 w-4 shrink-0" />
                      ) : ord.orderItem === 'berry_cake' ? (
                        <CakeIcon className="h-4 w-4 shrink-0" />
                      ) : ord.orderItem === 'garlic_steak' ? (
                        <ItemBadgeIcon kind="plated_garlic_steak" className="h-4 w-4 shrink-0" />
                      ) : (
                        <SteakIcon state="cooked" className="h-4 w-4 shrink-0" />
                      )}
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D3B8]">
                        <div
                          className={`h-full rounded-full ${
                            ord.state === 'EATING'
                              ? 'bg-[#54945A]'
                              : ord.patience > 0.45
                                ? 'bg-[#6A996F]'
                                : ord.patience > 0.22
                                  ? 'bg-[#E99B3C]'
                                  : 'bg-[#D95B43]'
                          }`}
                          style={{ width: `${ord.state === 'EATING' ? 100 : Math.round(ord.patience * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Top-Right: Utility Icon Buttons */}
            <div className="pointer-events-auto relative ml-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
              {hud.pendingCash > 0 && (
                <div className="cafe-panel hidden sm:flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#2F5B35]">
                  <span>Tip</span>
                  <span className="tabular-nums">${hud.pendingCash}</span>
                </div>
              )}
              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-missions"
                aria-label="Daily missions"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowMissions((prev) => !prev);
                }}
                className={`cafe-btn cafe-panel flex h-9 sm:h-10 items-center gap-1 rounded-xl px-2 text-[11px] font-extrabold whitespace-nowrap ${
                  showMissions ? 'ring-2 ring-[#4F7F56] bg-[#EDF7EE]' : 'text-[#3D2415] hover:bg-[#EFE0C7]'
                }`}
              >
                <ListChecks className="h-4 w-4 text-[#4F7F56]" />
                <span className="tabular-nums">
                  {hud.missions.filter((m) => m.completed).length}/{hud.missions.length}
                </span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="End day summary"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.endDay();
                }}
                className="cafe-btn cafe-panel flex h-9 sm:h-10 items-center justify-center rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-extrabold text-[#6E4325] hover:bg-[#EFE0C7] whitespace-nowrap"
              >
                <span className="sm:hidden">End</span>
                <span className="hidden sm:inline">End Day</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-music-toggle"
                aria-label={hud.musicMuted ? 'Unmute music' : 'Mute music'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMusic();
                }}
                className={`cafe-btn cafe-panel flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl hover:bg-[#EFE0C7] ${
                  hud.musicMuted ? 'text-[#8C6140] opacity-65' : 'text-[#4F7F56]'
                }`}
              >
                <Music className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                className="cafe-btn cafe-panel flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-[#3D2415] hover:bg-[#EFE0C7]"
              >
                {muted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Pause game"
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.togglePause();
                }}
                className="cafe-btn cafe-panel flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-[#3D2415] hover:bg-[#EFE0C7]"
              >
                <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              {/* Collapsible Daily Missions & Event Popover */}
              {showMissions && (
                <div
                  data-testid="missions-popover"
                  className="cafe-panel absolute right-0 top-11 sm:top-12 z-20 flex w-64 flex-col gap-2 rounded-2xl p-3 text-left"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#4F7F56]">
                      Today&apos;s Event
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMissions(false)}
                      className="rounded-lg p-0.5 text-[#6E4325] hover:bg-[#EFE0C7]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="rounded-xl bg-[#F5EBD6] px-2.5 py-1.5">
                    <div className="text-xs font-extrabold text-[#3D2415]">
                      {hud.dailyEvent.label}
                    </div>
                    <div className="text-[10px] font-bold text-[#6E4325]">
                      {hud.dailyEvent.shortHint}
                    </div>
                  </div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#8C6140]">
                    Daily Missions
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {hud.missions.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl border px-2.5 py-1.5 ${
                          m.completed
                            ? 'border-[#4F7F56] bg-[#EDF7EE]'
                            : 'border-[#DFD0B8] bg-[#FFFDF8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-[#3D2415]">
                          <span>{m.label}</span>
                          <span className={m.completed ? 'text-[#237A3A]' : 'text-[#B86812]'}>
                            {m.completed ? 'Done!' : `+$${m.reward}`}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D3B8]">
                            <div
                              className={`h-full rounded-full ${
                                m.completed ? 'bg-[#3CA358]' : 'bg-[#E99B3C]'
                              }`}
                              style={{ width: `${Math.min(100, Math.round((m.progress / m.target) * 100))}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-[10px] font-bold text-[#6E4325]">
                            {m.progress}/{m.target}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Compact Order Strip (shown below top bar on narrow screens) */}
          {hud.activeOrders.length > 0 && (
            <div className="mt-1.5 flex md:hidden flex-wrap gap-1.5 self-start">
              {hud.activeOrders.map((ord) => (
                <div
                  key={ord.customerId}
                  className="cafe-panel flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-extrabold text-[#3D2415]"
                >
                  <span>
                    {ord.kind === 'critic' && <span className="mr-0.5 text-[#B87D0E]">★</span>}
                    {ord.kind === 'couple' && <span className="mr-0.5 text-[#C95A87]">♥</span>}
                    T{ord.tableNumber}
                  </span>
                  {ord.orderItem === 'house_latte' ? (
                    <LatteIcon className="h-3.5 w-3.5" />
                  ) : ord.orderItem === 'berry_cake' ? (
                    <CakeIcon className="h-3.5 w-3.5" />
                  ) : ord.orderItem === 'garlic_steak' ? (
                    <ItemBadgeIcon kind="plated_garlic_steak" className="h-3.5 w-3.5" />
                  ) : (
                    <SteakIcon state="cooked" className="h-3.5 w-3.5" />
                  )}
                  <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#E5D3B8]">
                    <div
                      className={`h-full rounded-full ${
                        ord.state === 'EATING'
                          ? 'bg-[#54945A]'
                          : ord.patience > 0.35
                            ? 'bg-[#6A996F]'
                            : 'bg-[#D95B43]'
                      }`}
                      style={{ width: `${ord.state === 'EATING' ? 100 : Math.round(ord.patience * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* World-space floating cooking / espresso / prep indicator badges */}
          {hud.cookingMeters.map((m) => {
            if (!m.screenVisible) return null;
            const isRaw = m.foodState === 'raw';
            const isCooked = m.foodState === 'cooked';
            const isStove = m.stationKind === 'stove';
            const pct = isRaw
              ? Math.min(100, Math.round(m.progress * 100))
              : isCooked
                ? isStove
                  ? Math.max(0, Math.min(100, Math.round((2 - m.progress) * 100)))
                  : 100
                : 100;
            const badgeBorder = isCooked
              ? 'border-[#237A3A] bg-[#EAF9EE]'
              : isRaw
                ? 'border-[#3D2415] bg-[#FFF8EC]'
                : 'border-[#A62428] bg-[#FDE5E5]';
            const barColor = isRaw
              ? m.stationKind === 'espresso'
                ? 'bg-[#8B5A34]'
                : m.stationKind === 'bake'
                  ? 'bg-[#C95A87]'
                  : m.stationKind === 'sink'
                    ? 'bg-[#3EA3D8]'
                    : 'bg-[#E99B3C]'
              : isCooked
                ? 'bg-[#3CA358]'
                : 'bg-[#C93B3F]';
            const prefix =
              m.stationKind === 'espresso'
                ? '☕ '
                : m.stationKind === 'prep'
                  ? '🌿 '
                  : m.stationKind === 'bake'
                    ? '🍰 '
                    : m.stationKind === 'sink'
                      ? '💧 '
                      : '';
            return (
              <div
                key={`world_${m.stationId}`}
                data-testid={`cook-badge-${m.stationId}`}
                className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${Math.min(window.innerWidth - 64, Math.max(64, m.screenX))}px`,
                  top: `${Math.min(window.innerHeight - 140, Math.max(58, m.screenY))}px`,
                }}
              >
                <div
                  className={`flex min-w-[82px] flex-col items-center rounded-xl border-2 px-2 py-1 shadow-[0_3px_0_rgba(61,36,21,0.35)] ${badgeBorder} ${
                    isCooked ? 'animate-pulse' : ''
                  }`}
                >
                  <span
                    className={`font-display text-[11px] font-bold leading-none whitespace-nowrap ${
                      isCooked
                        ? 'text-[#1D6B32]'
                        : isRaw
                          ? 'text-[#B86812]'
                          : 'text-[#A62428]'
                    }`}
                  >
                    {isRaw ? `${prefix}${pct}%` : isCooked ? '✓ READY!' : 'BURNT!'}
                  </span>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E5D3B8]">
                    <div
                      className={`h-full rounded-full transition-all duration-100 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {/* World-space floating customer waiting & patience indicators */}
          {hud.customerMeters.map((cm) => {
            if (!cm.screenVisible) return null;
            const pct = Math.max(0, Math.min(100, Math.round(cm.patience * 100)));
            const isOrdering = cm.state === 'ORDERING';
            const isUrgent = !isOrdering && cm.patience <= 0.25;
            const isWarn = !isOrdering && cm.patience > 0.25 && cm.patience <= 0.5;
            const borderClass = isOrdering
              ? 'border-[#8C6140] bg-[#FFF8EC]'
              : isUrgent
                ? 'border-[#A62428] bg-[#FDE5E5] animate-pulse'
                : isWarn
                  ? 'border-[#B86812] bg-[#FFF4E0]'
                  : 'border-[#3D2415] bg-[#FFF8EC]';
            const barClass = isUrgent
              ? 'bg-[#C93B3F]'
              : isWarn
                ? 'bg-[#E99B3C]'
                : 'bg-[#4F9A58]';
            return (
              <div
                key={`wait_${cm.customerId}`}
                data-testid={`wait-badge-${cm.customerId}`}
                className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${Math.min(window.innerWidth - 58, Math.max(58, cm.screenX))}px`,
                  top: `${Math.min(window.innerHeight - 135, Math.max(58, cm.screenY))}px`,
                }}
              >
                <div
                  className={`flex min-w-[74px] flex-col items-center rounded-xl border-2 px-1.5 py-1 shadow-[0_3px_0_rgba(61,36,21,0.3)] ${
                    cm.kind === 'critic' && !isUrgent ? 'border-[#C9962B] bg-[#FFF8DC]' : borderClass
                  }`}
                >
                  {cm.kind === 'critic' && (
                    <span className="mb-0.5 text-[8px] font-black uppercase tracking-wider text-[#9A6B06] leading-none">
                      ★ Critic
                    </span>
                  )}
                  {cm.kind === 'couple' && (
                    <span className="mb-0.5 text-[8px] font-black uppercase tracking-wider text-[#C95A87] leading-none">
                      ♥ Couple
                    </span>
                  )}
                  {isOrdering ? (
                    <span className="font-display text-[10px] font-bold leading-none text-[#6E4325] whitespace-nowrap">
                      Menu…
                    </span>
                  ) : (
                    <>
                      <div className="flex w-full items-center justify-between gap-1 leading-none">
                        {cm.orderItem === 'house_latte' ? (
                          <LatteIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : cm.orderItem === 'berry_cake' ? (
                          <CakeIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : cm.orderItem === 'garlic_steak' ? (
                          <ItemBadgeIcon kind="plated_garlic_steak" className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <SteakIcon state="cooked" className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span
                          className={`font-display tabular-nums text-[10px] font-bold ${
                            isUrgent
                              ? 'text-[#A62428]'
                              : isWarn
                                ? 'text-[#B86812]'
                                : 'text-[#2F5B35]'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E5D3B8]">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* World-space projected station/customer prompt badge */}
          {hud.prompt && hud.projectedPrompt?.visible && (
            <div
              className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-full"
              style={{
                left: `${Math.min(window.innerWidth - 76, Math.max(76, hud.projectedPrompt.x))}px`,
                top: `${Math.min(window.innerHeight - 130, Math.max(66, hud.projectedPrompt.y))}px`,
              }}
            >
              <div className="flex flex-col items-center rounded-xl border-2 border-[#3D2415] bg-[#FFF8EC] px-2.5 py-1 shadow-[0_3px_0_#3D2415]">
                <span className="font-display text-[11px] font-bold leading-tight tracking-wide text-[#E46C55]">
                  {hud.prompt.label}
                </span>
                <span className="text-[10px] font-bold leading-tight text-[#3D2415] whitespace-nowrap">
                  {hud.prompt.sublabel}
                </span>
              </div>
            </div>
          )}

          {/* World-space floating cash, combo & star popups */}
          {hud.floatingPopups.map((p) => (
            <div
              key={p.id}
              className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              style={{
                left: `${p.screenX}px`,
                top: `${p.screenY}px`,
                opacity: p.opacity,
                transform: `translate(-50%, -50%) scale(${p.scale})`,
              }}
            >
              <span
                className={`font-display text-lg sm:text-xl font-bold leading-none whitespace-nowrap ${
                  p.tone === 'cash'
                    ? 'text-[#237A3A]'
                    : p.tone === 'combo'
                      ? 'text-[#D97706]'
                      : p.tone === 'star'
                        ? 'text-[#B87D0E]'
                        : 'text-[#A62428]'
                }`}
                style={{ textShadow: '0 2px 0 #FFF8EC, 0 -1px 0 #FFF8EC, 1px 0 0 #FFF8EC, -1px 0 0 #FFF8EC' }}
              >
                {p.text}
              </span>
              {p.subtext && (
                <span
                  className="text-[10px] font-black text-[#3D2415] whitespace-nowrap"
                  style={{ textShadow: '0 1px 0 #FFF8EC' }}
                >
                  {p.subtext}
                </span>
              )}
            </div>
          ))}

          {/* Subtle status toast */}
          {hud.toast && (
            <div className="pointer-events-none fixed left-1/2 top-28 sm:top-20 z-20 -translate-x-1/2">
              <div
                className={`rounded-xl border-2 border-[#3D2415] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold shadow-[0_4px_0_rgba(61,36,21,0.2)] whitespace-nowrap ${
                  hud.toast.tone === 'good'
                    ? 'bg-[#E5F4E5] text-[#26522B]'
                    : hud.toast.tone === 'warn'
                      ? 'bg-[#FDE5E0] text-[#7A2416]'
                      : 'bg-[#FFF8EC] text-[#3D2415]'
                }`}
              >
                {hud.toast.text}
              </div>
            </div>
          )}

          {/* Bottom Controls Row: Virtual Joystick (Left) + Held Item + Action Button (Right) */}
          <div className="mt-auto flex items-end justify-between gap-2 pb-1 sm:pb-2">
            {/* Left Virtual Joystick */}
            <VirtualJoystick
              onChange={(dx, dy) => engineRef.current?.setJoystick(dx, dy)}
            />

            {/* Right: Held Object Indicator + Context-Sensitive Action Button */}
            <div className="pointer-events-auto flex flex-col items-end gap-2">
              {/* Held item readout */}
              <div className="cafe-panel flex items-center gap-2 rounded-xl px-3 py-1.5">
                {hud.heldItem ? (
                  <>
                    <ItemBadgeIcon kind={hud.heldItem.kind} className="h-6 w-6 shrink-0" />
                    <span
                      data-testid="hud-held"
                      className="text-xs font-extrabold text-[#3D2415] whitespace-nowrap"
                    >
                      {ITEM_LABELS[hud.heldItem.kind]}
                    </span>
                  </>
                ) : (
                  <span
                    data-testid="hud-held"
                    className="text-xs font-bold text-[#8C6140] whitespace-nowrap"
                  >
                    Hands Free
                  </span>
                )}
              </div>

              {/* Context-Sensitive Circular Action Button */}
              <button
                type="button"
                aria-label={hud.prompt ? `${hud.prompt.label} ${hud.prompt.sublabel}` : 'Interact'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  engineRef.current?.triggerInteract();
                }}
                onClick={(e) => {
                  e.currentTarget.blur();
                }}
                disabled={
                  !hud.prompt ||
                  ['COOKING', 'BREWING', 'PREPPING', 'BAKING', 'WASHING', 'NO PLATES', 'SINK FULL', 'WASH IT'].includes(
                    hud.prompt.label,
                  )
                }
                className={`cafe-btn font-display flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border-[3.5px] border-[#3D2415] shadow-[0_6px_0_#3D2415,0_12px_20px_rgba(61,36,21,0.28)] ${
                  hud.prompt &&
                  !['COOKING', 'BREWING', 'PREPPING', 'BAKING', 'WASHING', 'NO PLATES', 'SINK FULL', 'WASH IT'].includes(
                    hud.prompt.label,
                  )
                    ? accentBg(hud.prompt.accent)
                    : 'bg-[#E9DCC8] text-[#8C6140] opacity-75'
                }`}
              >
                {hud.prompt?.label === 'BREW' || hud.prompt?.label === 'BREWING' ? (
                  <Coffee className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.label === 'BAKE' || hud.prompt?.label === 'BAKING' ? (
                  <CakeSlice className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.label === 'WASH' || hud.prompt?.label === 'WASHING' ? (
                  <Droplets className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.label === 'CLEAR' ? (
                  <Sparkles className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.accent === 'cook' ? (
                  <Flame className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.accent === 'trash' ? (
                  <Trash2 className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : hud.prompt?.accent === 'cash' ? (
                  <Wallet className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                ) : (
                  <UtensilsCrossed className="h-7 w-7 sm:h-8 sm:w-8 mb-0.5" />
                )}
                <span className="text-xs sm:text-sm font-bold tracking-wide leading-tight">
                  {hud.prompt ? hud.prompt.label : 'ACTION'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── PAUSE MODAL ────────────────── */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#3D2415]/45 p-4">
          <div className="cafe-panel flex w-full max-w-sm flex-col gap-4 rounded-3xl p-6 text-center">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#3D2415]">Paused</h2>
              <button
                type="button"
                aria-label="Resume game"
                onClick={() => engineRef.current?.togglePause()}
                className="cafe-btn rounded-xl p-1.5 text-[#6E4325] hover:bg-[#EFE0C7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#F5EBD6] p-2.5">
                <div className="text-[10px] font-extrabold uppercase text-[#8C6140]">Sales</div>
                <div className="font-display tabular-nums text-lg font-bold text-[#2F5B35]">
                  ${hud.dayEarnings}
                </div>
              </div>
              <div className="rounded-xl bg-[#F5EBD6] p-2.5">
                <div className="text-[10px] font-extrabold uppercase text-[#8C6140]">Rent</div>
                <div className="font-display tabular-nums text-lg font-bold text-[#A62428]">
                  -${hud.rentBill}
                </div>
              </div>
              <div className="rounded-xl bg-[#F5EBD6] p-2.5">
                <div className="text-[10px] font-extrabold uppercase text-[#8C6140]">Served</div>
                <div className="font-display tabular-nums text-lg font-bold text-[#3D2415]">
                  {hud.ordersCompleted}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F5EBD6] px-3 py-2 text-xs font-bold text-[#6E4325]">
              <span>Today&apos;s Menu: </span>
              <span className="text-[#3D2415]">
                {hud.activeMenus
                  .map((id) => MENU_CATALOG.find((m) => m.id === id)?.shortLabel ?? id)
                  .join(' · ')}
              </span>
              {hud.varietyBonusRate > 0 && (
                <span className="ml-1.5 text-[#237A3A]">
                  (+{Math.round(hud.varietyBonusRate * 100)}%)
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase text-[#8C6140]">
                <span>Daily Missions</span>
                <span>{hud.dailyEvent.label}</span>
              </div>
              <div className="flex flex-col gap-1 text-left">
                {hud.missions.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-bold ${
                      m.completed ? 'bg-[#EDF7EE] text-[#237A3A]' : 'bg-[#F5EBD6] text-[#3D2415]'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span className="tabular-nums font-extrabold">
                      {m.completed ? 'Done!' : `${m.progress}/${m.target}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-extrabold uppercase text-[#8C6140]">Graphics &amp; Audio</span>
              <div className="flex justify-center gap-1.5 rounded-xl bg-[#EFE0C7] p-1">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleQualityChange(q)}
                    className={`cafe-btn flex-1 rounded-lg py-1.5 text-xs font-extrabold capitalize ${
                      quality === q
                        ? 'bg-[#4F7F56] text-[#FFF8EC]'
                        : 'text-[#6E4325] hover:bg-[#E4D1B3]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMusic}
                  className={`cafe-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 py-1.5 text-xs font-extrabold ${
                    hud.musicMuted
                      ? 'border-[#D9C3A3] bg-[#F5EBD6] text-[#8C6140]'
                      : 'border-[#4F7F56] bg-[#EDF7EE] text-[#2F5B35]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>{hud.musicMuted ? 'Music OFF' : 'Music ON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomize(true)}
                  className="cafe-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#D9C3A3] bg-[#FFF8EC] py-1.5 text-xs font-extrabold text-[#3D2415]"
                >
                  <Palette className="h-3.5 w-3.5 text-[#E46C55]" />
                  <span>Customize</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="cafe-btn font-display flex items-center justify-center gap-2 rounded-xl border-2 border-[#3D2415] bg-[#4F7F56] py-2.5 text-lg font-bold text-[#FFF8EC] shadow-[0_4px_0_#3D2415]"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => handleStart(false)}
                className="cafe-btn font-display flex items-center justify-center gap-2 rounded-xl border-2 border-[#3D2415] bg-[#F6CF65] py-2 text-base font-bold text-[#3D2415] shadow-[0_4px_0_#3D2415]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart Day {hud.day}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.goToTitle()}
                className="cafe-btn rounded-xl py-2 text-sm font-extrabold text-[#6E4325] hover:bg-[#EFE0C7]"
              >
                Back to Title
              </button>
              <div className="flex justify-center pt-1">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────── LIVE CUSTOMIZE MODAL (Title & Pause) ────────────────── */}
      {showCustomize && (hud.phase === 'title' || hud.phase === 'paused') && (
        <div
          data-testid="customize-modal"
          className="fixed inset-0 z-40 flex items-center justify-end bg-[#3D2415]/28 p-3 sm:p-5"
        >
          <div className="cafe-panel flex max-h-[92vh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-[#E46C55]" />
                <h2 className="font-display text-xl font-bold text-[#3D2415]">
                  Customize Cafe
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 rounded-xl border border-[#D9C3A3] bg-[#F5EBD6] px-2.5 py-1 text-xs font-extrabold text-[#2F5B35]">
                  <Wallet className="h-3.5 w-3.5" />
                  ${hud.money}
                </span>
                <button
                  type="button"
                  data-testid="btn-close-customize"
                  aria-label="Close customize"
                  onClick={() => setShowCustomize(false)}
                  className="cafe-btn rounded-xl p-1.5 text-[#6E4325] hover:bg-[#EFE0C7]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <CustomizePanel
              money={hud.money}
              customization={hud.customization}
              expansions={hud.expansions}
              onSetCafeName={(name) => engineRef.current?.setCafeName(name)}
              onWallTheme={(id) => engineRef.current?.applyWallTheme(id)}
              onAwningTheme={(id) => engineRef.current?.applyAwningTheme(id)}
              onFloorTheme={(id) => engineRef.current?.applyFloorTheme(id)}
              onToggleDecor={(id) => engineRef.current?.applyDecorToggle(id)}
              onBuyExpansion={(id) => engineRef.current?.buyExpansion(id)}
            />
          </div>
        </div>
      )}

      {/* ────────────────── END-OF-DAY SUMMARY, MENU, EXPAND, STAFF & STYLE MODAL ────────────────── */}
      {hud.phase === 'gameover' && hud.summary && (
        <DaySummaryModal
          hud={hud}
          onStartNextDay={() => handleStart(false)}
          onRestartFresh={() => engineRef.current?.restartFreshCafe()}
          onGoToTitle={() => engineRef.current?.goToTitle()}
          onToggleMenu={(id) => engineRef.current?.toggleMenuForToday(id)}
          onUnlockMenu={(id) => engineRef.current?.buyMenuUnlock(id)}
          onBuyUpgrade={(id) => engineRef.current?.buyUpgrade(id)}
          onBuyExpansion={(id) => engineRef.current?.buyExpansion(id)}
          onHireStaff={(id) => engineRef.current?.hireStaff(id)}
          onToggleStaff={(id) => engineRef.current?.toggleStaff(id)}
          onSetCafeName={(name) => engineRef.current?.setCafeName(name)}
          onWallTheme={(id) => engineRef.current?.applyWallTheme(id)}
          onAwningTheme={(id) => engineRef.current?.applyAwningTheme(id)}
          onFloorTheme={(id) => engineRef.current?.applyFloorTheme(id)}
          onToggleDecor={(id) => engineRef.current?.applyDecorToggle(id)}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}
