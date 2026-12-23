import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (dx: number, dy: number) => void;
}

const MAX_RADIUS = 40;
const DEAD_ZONE = 0.14;

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(rawY, rawX);
    const kx = dist > 0.001 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clamped : 0;

    setKnob({ x: kx, y: ky });

    const normMag = clamped / MAX_RADIUS;
    if (normMag < DEAD_ZONE) {
      onChange(0, 0);
    } else {
      const scaled = (normMag - DEAD_ZONE) / (1 - DEAD_ZONE);
      onChange(Math.cos(angle) * scaled, Math.sin(angle) * scaled);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const resetStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetStick}
      onPointerCancel={resetStick}
      className="joystick-zone pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full"
      style={{
        backgroundColor: active ? 'rgba(255, 248, 236, 0.56)' : 'rgba(255, 248, 236, 0.36)',
        border: '3px solid rgba(110, 67, 37, 0.38)',
        boxShadow: 'inset 0 2px 8px rgba(61, 36, 21, 0.14)',
      }}
    >
      {/* Directional notches */}
      <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-[#6E4325]/45" />
      <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-[#6E4325]/45" />
      <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-[#6E4325]/45" />
      <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-[#6E4325]/45" />

      {/* Thumb knob */}
      <div
        className="pointer-events-none h-12 w-12 sm:h-14 sm:w-14 rounded-full"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          backgroundColor: active ? '#E46C55' : '#FFF8EC',
          border: '3px solid #6E4325',
          boxShadow: '0 4px 0 rgba(110, 67, 37, 0.35), 0 6px 12px rgba(61, 36, 21, 0.25)',
        }}
      />
    </div>
  );
};
