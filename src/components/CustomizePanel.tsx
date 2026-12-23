import { useEffect, useState } from 'react';
import { Check, Lock, Maximize2, Sparkles, Type } from 'lucide-react';
import {
  AWNING_THEMES,
  DECOR_CATALOG,
  EXPANSION_CATALOG,
  FLOOR_THEMES,
  WALL_THEMES,
  type AwningThemeId,
  type CafeCustomization,
  type CafeExpansions,
  type DecorId,
  type ExpansionId,
  type FloorThemeId,
  type WallThemeId,
} from '../game/types';

interface CustomizePanelProps {
  money: number;
  customization: CafeCustomization;
  expansions?: CafeExpansions;
  onSetCafeName: (name: string) => void;
  onWallTheme: (id: WallThemeId) => void;
  onAwningTheme: (id: AwningThemeId) => void;
  onFloorTheme: (id: FloorThemeId) => void;
  onToggleDecor: (id: DecorId) => void;
  onBuyExpansion?: (id: ExpansionId) => void;
}

export function CustomizePanel({
  money,
  customization,
  expansions,
  onSetCafeName,
  onWallTheme,
  onAwningTheme,
  onFloorTheme,
  onToggleDecor,
  onBuyExpansion,
}: CustomizePanelProps) {
  const [nameDraft, setNameDraft] = useState(customization.cafeName);

  useEffect(() => {
    setNameDraft(customization.cafeName);
  }, [customization.cafeName]);

  const submitName = () => {
    onSetCafeName(nameDraft);
  };

  return (
    <div className="flex flex-col gap-3 text-left">
      {/* Cafe Expansions (Live Preview & Build) */}
      {expansions && onBuyExpansion && (
        <div>
          <div className="mb-1.5 flex items-center gap-1 px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Cafe Expansions</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {EXPANSION_CATALOG.map((exp) => {
              const built = exp.id === 'patio' ? expansions.patio : expansions.eastWing;
              const canAfford = money >= exp.cost;
              return (
                <div
                  key={exp.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-2 ${
                    built
                      ? 'border-[#355C3B] bg-[#EDF7EE]'
                      : 'border-[#D9C3A3] bg-[#FFFDF8]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[#3D2415]">{exp.label}</div>
                    <div className="text-[10px] font-bold text-[#4F7F56]">{exp.seatSummary}</div>
                  </div>
                  {built ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#355C3B] bg-[#4F7F56] px-2.5 py-1 text-[11px] font-extrabold text-[#FFF8EC]">
                      <Check className="h-3 w-3" />
                      Built
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`style-buy-expansion-${exp.id}`}
                      disabled={!canAfford}
                      onClick={() => onBuyExpansion(exp.id)}
                      className={`cafe-btn shrink-0 rounded-lg border-2 px-2.5 py-1 text-[11px] font-extrabold ${
                        canAfford
                          ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                          : 'border-[#DFD0B8] bg-[#EFE0C7] text-[#8C6140]'
                      }`}
                    >
                      Build ${exp.cost}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cafe Name */}
      <div className="rounded-2xl border-2 border-[#D9C3A3] bg-[#FFFDF8] p-2.5">
        <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
          <Type className="h-3.5 w-3.5" />
          <span>Cafe Sign Name</span>
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={18}
            data-testid="input-cafe-name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitName();
              }
            }}
            placeholder="COZY CAFE"
            className="min-w-0 flex-1 rounded-xl border-2 border-[#D9C3A3] bg-[#FFF8EC] px-3 py-1.5 text-sm font-extrabold uppercase tracking-wide text-[#3D2415] outline-none focus:border-[#4F7F56]"
          />
          <button
            type="button"
            data-testid="btn-apply-cafe-name"
            onClick={submitName}
            className="cafe-btn shrink-0 rounded-xl border-2 border-[#355C3B] bg-[#4F7F56] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8EC]"
          >
            Save
          </button>
        </div>
      </div>

      {/* Wall Themes */}
      <div>
        <div className="mb-1.5 px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
          Wall &amp; Interior Theme
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {WALL_THEMES.map((t) => {
            const owned = customization.unlockedWallThemes.includes(t.id);
            const active = customization.wallTheme === t.id;
            const canBuy = owned || money >= t.cost;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`wall-theme-${t.id}`}
                disabled={!canBuy}
                onClick={() => onWallTheme(t.id)}
                className={`cafe-btn flex items-center gap-2 rounded-xl border-2 p-2 text-left ${
                  active
                    ? 'border-[#355C3B] bg-[#EDF7EE]'
                    : owned
                      ? 'border-[#D9C3A3] bg-[#FFFDF8]'
                      : canBuy
                        ? 'border-[#D9C3A3] bg-[#FFF8EC]'
                        : 'border-[#DFD0B8] bg-[#EFE0C7]/70 opacity-75'
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 flex-col overflow-hidden rounded-lg border border-[#3D2415]/30">
                  <div className="flex-1" style={{ backgroundColor: t.swatchTop }} />
                  <div className="flex-1" style={{ backgroundColor: t.swatchBottom }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-extrabold text-[#3D2415]">{t.label}</div>
                  <div className="flex items-center gap-0.5 text-[10px] font-bold">
                    {active ? (
                      <span className="inline-flex items-center gap-0.5 text-[#237A3A]">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    ) : owned ? (
                      <span className="text-[#6E4325]">Owned</span>
                    ) : (
                      <span className={`inline-flex items-center gap-0.5 ${canBuy ? 'text-[#B86812]' : 'text-[#8C6140]'}`}>
                        <Lock className="h-2.5 w-2.5" /> ${t.cost}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Floor Styles */}
      <div>
        <div className="mb-1.5 px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
          Floor Style
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FLOOR_THEMES.map((f) => {
            const owned = customization.unlockedFloorThemes.includes(f.id);
            const active = customization.floorTheme === f.id;
            const canBuy = owned || money >= f.cost;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`floor-theme-${f.id}`}
                disabled={!canBuy}
                onClick={() => onFloorTheme(f.id)}
                className={`cafe-btn flex items-center gap-2 rounded-xl border-2 p-2 text-left ${
                  active
                    ? 'border-[#355C3B] bg-[#EDF7EE]'
                    : owned
                      ? 'border-[#D9C3A3] bg-[#FFFDF8]'
                      : canBuy
                        ? 'border-[#D9C3A3] bg-[#FFF8EC]'
                        : 'border-[#DFD0B8] bg-[#EFE0C7]/70 opacity-75'
                }`}
              >
                <div
                  className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-[#3D2415]/30"
                  style={
                    f.pattern === 'checker'
                      ? {
                          backgroundImage: `linear-gradient(45deg, ${f.tones[1]} 25%, transparent 25%), linear-gradient(-45deg, ${f.tones[1]} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${f.tones[1]} 75%), linear-gradient(-45deg, transparent 75%, ${f.tones[1]} 75%)`,
                          backgroundSize: '12px 12px',
                          backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                          backgroundColor: f.tones[0],
                        }
                      : { backgroundColor: f.swatch }
                  }
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-extrabold text-[#3D2415]">{f.label}</div>
                  <div className="text-[10px] font-bold">
                    {active ? (
                      <span className="inline-flex items-center gap-0.5 text-[#237A3A]">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    ) : owned ? (
                      <span className="text-[#6E4325]">Owned</span>
                    ) : (
                      <span className={`inline-flex items-center gap-0.5 ${canBuy ? 'text-[#B86812]' : 'text-[#8C6140]'}`}>
                        <Lock className="h-2.5 w-2.5" /> ${f.cost}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Awning Stripes */}
      <div>
        <div className="mb-1.5 px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
          Entrance Awning
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {AWNING_THEMES.map((a) => {
            const owned = customization.unlockedAwningThemes.includes(a.id);
            const active = customization.awningTheme === a.id;
            const canBuy = owned || money >= a.cost;
            return (
              <button
                key={a.id}
                type="button"
                data-testid={`awning-theme-${a.id}`}
                disabled={!canBuy}
                onClick={() => onAwningTheme(a.id)}
                className={`cafe-btn flex items-center gap-2 rounded-xl border-2 p-2 text-left ${
                  active
                    ? 'border-[#355C3B] bg-[#EDF7EE]'
                    : owned
                      ? 'border-[#D9C3A3] bg-[#FFFDF8]'
                      : canBuy
                        ? 'border-[#D9C3A3] bg-[#FFF8EC]'
                        : 'border-[#DFD0B8] bg-[#EFE0C7]/70 opacity-75'
                }`}
              >
                <div
                  className="h-8 w-8 shrink-0 rounded-lg border border-[#3D2415]/30"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${a.swatchA} 0 6px, ${a.swatchB} 6px 12px)`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-extrabold text-[#3D2415]">{a.label}</div>
                  <div className="text-[10px] font-bold">
                    {active ? (
                      <span className="inline-flex items-center gap-0.5 text-[#237A3A]">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    ) : owned ? (
                      <span className="text-[#6E4325]">Owned</span>
                    ) : (
                      <span className={`inline-flex items-center gap-0.5 ${canBuy ? 'text-[#B86812]' : 'text-[#8C6140]'}`}>
                        <Lock className="h-2.5 w-2.5" /> ${a.cost}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Decor Props */}
      <div>
        <div className="mb-1.5 flex items-center gap-1 px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8C6140]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>3D Cafe Decor</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {DECOR_CATALOG.map((d) => {
            const owned = customization.unlockedDecor.includes(d.id);
            const active = customization.activeDecor.includes(d.id);
            const canBuy = owned || money >= d.cost;
            return (
              <div
                key={d.id}
                className={`flex items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-2 ${
                  active
                    ? 'border-[#355C3B] bg-[#EDF7EE]'
                    : 'border-[#D9C3A3] bg-[#FFFDF8]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-[#3D2415]">{d.label}</div>
                  <div className="text-[10px] font-bold text-[#8C6140]">{d.hint}</div>
                </div>
                <button
                  type="button"
                  data-testid={`decor-${d.id}`}
                  disabled={!canBuy}
                  onClick={() => onToggleDecor(d.id)}
                  className={`cafe-btn shrink-0 rounded-lg border-2 px-2.5 py-1 text-[11px] font-extrabold ${
                    active
                      ? 'border-[#355C3B] bg-[#4F7F56] text-[#FFF8EC]'
                      : owned
                        ? 'border-[#C9B290] bg-[#FFF8EC] text-[#6E4325]'
                        : canBuy
                          ? 'border-[#3D2415] bg-[#F6CF65] text-[#3D2415]'
                          : 'border-[#DFD0B8] bg-[#EFE0C7] text-[#8C6140]'
                  }`}
                >
                  {owned ? (active ? 'ON' : 'OFF') : `$${d.cost}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
