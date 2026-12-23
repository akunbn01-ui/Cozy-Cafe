import React from 'react';
import type { ItemKind } from '../game/types';

export const TitleLockupSvg: React.FC = () => (
  <svg
    viewBox="0 0 460 128"
    className="w-[300px] sm:w-[400px] md:w-[450px] h-auto select-none"
    role="img"
    aria-label="Cozy Cafe Simulator"
  >
    {/* Warm wooden plaque ribbon behind title */}
    <rect x="24" y="18" width="412" height="84" rx="28" fill="#6E4325" opacity="0.22" />
    <rect x="18" y="12" width="424" height="84" rx="28" fill="#FFF8EC" stroke="#6E4325" strokeWidth="5" />
    <rect x="28" y="21" width="404" height="66" rx="21" fill="none" stroke="#E46C55" strokeWidth="2.5" strokeDasharray="6 6" />

    {/* Little cloche icon accent left */}
    <g transform="translate(46, 36)">
      <path d="M4 26 H34" stroke="#6E4325" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M6 25 C6 12, 32 12, 32 25 Z" fill="#F6CF65" stroke="#6E4325" strokeWidth="3" />
      <circle cx="19" cy="9" r="3" fill="#E46C55" stroke="#6E4325" strokeWidth="2" />
    </g>

    {/* Title text */}
    <text
      x="244"
      y="62"
      textAnchor="middle"
      fill="#3D2415"
      fontFamily="Fredoka, system-ui, sans-serif"
      fontWeight="700"
      fontSize="43"
      letterSpacing="-0.5"
    >
      Cozy Cafe
    </text>

    {/* Subtitle ribbon */}
    <rect x="148" y="79" width="164" height="30" rx="15" fill="#4F7F56" stroke="#3D2415" strokeWidth="3" />
    <text
      x="230"
      y="99"
      textAnchor="middle"
      fill="#FFF8EC"
      fontFamily="Fredoka, system-ui, sans-serif"
      fontWeight="600"
      fontSize="15.5"
      letterSpacing="1.4"
    >
      SIMULATOR
    </text>
  </svg>
);

export const SteakIcon: React.FC<{ state: 'raw' | 'cooked' | 'burnt'; className?: string }> = ({
  state,
  className = 'w-6 h-6',
}) => {
  const fill = state === 'raw' ? '#C93B3F' : state === 'cooked' ? '#8C4724' : '#2D2522';
  const rim = state === 'raw' ? '#F7E3D4' : state === 'cooked' ? '#D99E57' : '#4A403C';
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 13 C3 8, 8 5, 14 6 C19 6.5, 21 10, 19.5 14.5 C18 18.5, 11 19.5, 6.5 17.5 C4.5 16.5, 4.3 15, 4 13 Z"
        fill={fill}
        stroke="#3D2415"
        strokeWidth="1.8"
      />
      <path
        d="M7 11 C9 9, 13 9, 15.5 11"
        stroke={rim}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {state === 'cooked' && (
        <>
          <line x1="8" y1="13" x2="11" y2="16" stroke="#452010" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="12.5" y1="12" x2="15.5" y2="15" stroke="#452010" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const PlateIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="12" cy="13" rx="9" ry="5.5" fill="#FFF9EE" stroke="#3D2415" strokeWidth="1.8" />
    <ellipse cx="12" cy="12.5" rx="6" ry="3.2" fill="none" stroke="#6A996F" strokeWidth="1.5" />
  </svg>
);

export const LatteIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="11.5" cy="18.5" rx="7.5" ry="2.6" fill="#FFF9EE" stroke="#3D2415" strokeWidth="1.6" />
    <path
      d="M6.5 9.5 H16.5 L15.5 16.5 C15.2 17.8, 13.8 18.5, 11.5 18.5 C9.2 18.5, 7.8 17.8, 7.5 16.5 Z"
      fill="#FFF9EE"
      stroke="#3D2415"
      strokeWidth="1.7"
    />
    <path
      d="M16.2 11 C19 11, 19.2 15.2, 16 15.2"
      fill="none"
      stroke="#3D2415"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <rect x="7.4" y="12.2" width="8.2" height="2.4" rx="0.5" fill="#5C9062" />
    <ellipse cx="11.5" cy="9.5" rx="5" ry="1.8" fill="#8B5A34" stroke="#3D2415" strokeWidth="1.4" />
    <ellipse cx="11.5" cy="9.5" rx="2.2" ry="0.9" fill="#F9EFE1" />
  </svg>
);

export const CakeIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="12" cy="18.5" rx="8.5" ry="2.8" fill="#FFF9EE" stroke="#3D2415" strokeWidth="1.6" />
    <rect x="6" y="10.5" width="12" height="7" rx="1.6" fill="#F4D299" stroke="#3D2415" strokeWidth="1.6" />
    <rect x="6" y="13.2" width="12" height="1.8" fill="#C95A87" />
    <path d="M5.5 11.2 C5.5 9, 18.5 9, 18.5 11.2 Z" fill="#FFF5EC" stroke="#3D2415" strokeWidth="1.4" />
    <circle cx="9.8" cy="8.2" r="2.1" fill="#C8375A" stroke="#3D2415" strokeWidth="1.2" />
    <circle cx="14.2" cy="8.4" r="1.9" fill="#C8375A" stroke="#3D2415" strokeWidth="1.2" />
    <circle cx="12" cy="7.2" r="1.3" fill="#4B4E8F" />
  </svg>
);

export const DirtyPlateIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="12" cy="13" rx="9" ry="5.5" fill="#EDE3D1" stroke="#3D2415" strokeWidth="1.8" />
    <ellipse cx="10.5" cy="13" rx="4.2" ry="2.2" fill="#8E6B4A" opacity="0.85" />
    <circle cx="15" cy="12" r="1.6" fill="#6E4A2D" />
    <circle cx="13.5" cy="15" r="1.2" fill="#6E4A2D" />
  </svg>
);

export const ItemBadgeIcon: React.FC<{ kind: ItemKind; className?: string }> = ({
  kind,
  className = 'w-7 h-7',
}) => {
  if (kind === 'raw_steak') return <SteakIcon state="raw" className={className} />;
  if (kind === 'seasoned_steak') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M4 13 C3 8, 8 5, 14 6 C19 6.5, 21 10, 19.5 14.5 C18 18.5, 11 19.5, 6.5 17.5 C4.5 16.5, 4.3 15, 4 13 Z"
          fill="#C93B3F"
          stroke="#3D2415"
          strokeWidth="1.8"
        />
        <rect x="9.5" y="9.5" width="5" height="4" rx="1" fill="#F9DE70" stroke="#3D2415" strokeWidth="1" />
        <circle cx="8" cy="14" r="1.4" fill="#4F9948" />
        <circle cx="15.5" cy="14" r="1.3" fill="#4F9948" />
      </svg>
    );
  }
  if (kind === 'cooked_steak') return <SteakIcon state="cooked" className={className} />;
  if (kind === 'cooked_garlic_steak') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M4 13 C3 8, 8 5, 14 6 C19 6.5, 21 10, 19.5 14.5 C18 18.5, 11 19.5, 6.5 17.5 C4.5 16.5, 4.3 15, 4 13 Z"
          fill="#8C4724"
          stroke="#3D2415"
          strokeWidth="1.8"
        />
        <rect x="9.5" y="9.5" width="5" height="4" rx="1" fill="#F9DE70" stroke="#3D2415" strokeWidth="1" />
        <circle cx="15.5" cy="14" r="1.5" fill="#4F9948" />
      </svg>
    );
  }
  if (kind === 'burnt_steak') return <SteakIcon state="burnt" className={className} />;
  if (kind === 'empty_plate') return <PlateIcon className={className} />;
  if (kind === 'dirty_plate') return <DirtyPlateIcon className={className} />;
  if (kind === 'house_latte') return <LatteIcon className={className} />;
  if (kind === 'berry_cake') return <CakeIcon className={className} />;
  return (
    <svg viewBox="0 0 28 24" className={className} aria-hidden="true">
      <ellipse cx="14" cy="14" rx="11.5" ry="6.5" fill="#FFF9EE" stroke="#3D2415" strokeWidth="1.8" />
      <ellipse cx="14" cy="13.5" rx="8.5" ry="4" fill="none" stroke="#6A996F" strokeWidth="1.3" />
      <path
        d="M7 11.5 C7 7.5, 11 6, 15.5 6.8 C19.5 7.5, 21.5 10, 20 13 C18.5 15.5, 12 16, 8.5 14.5 C7.5 14, 7 12.8, 7 11.5 Z"
        fill={kind === 'plated_burnt' ? '#2A2320' : '#8C4724'}
        stroke="#3D2415"
        strokeWidth="1.5"
      />
      {kind === 'plated_garlic_steak' && (
        <>
          <rect x="11.5" y="8" width="5" height="3.5" rx="0.9" fill="#F9DE70" stroke="#3D2415" strokeWidth="0.9" />
          <circle cx="17.5" cy="12" r="1.6" fill="#4F9948" />
        </>
      )}
    </svg>
  );
};
