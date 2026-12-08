import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { EASE_PRISM } from './motionPresets';

interface AmbientBackdropProps {
  activeScreen: string;
  reducedMotion?: boolean;
}

interface FloatingPrismShape {
  id: string;
  shape: 'triangle' | 'diamond' | 'hex';
  left: string;
  top: string;
  size: number;
  fill: string;
  stroke: string;
  duration: number;
  driftX: number;
  driftY: number;
  rot: number;
  depth: number;
}

const FLOATING_SHAPES: FloatingPrismShape[] = [
  { id: 's1', shape: 'triangle', left: '6%', top: '14%', size: 84, fill: '#A9CBE8', stroke: '#7CAAD1', duration: 22, driftX: 24, driftY: -26, rot: 18, depth: 0.8 },
  { id: 's2', shape: 'diamond', left: '84%', top: '16%', size: 96, fill: '#C8B9E8', stroke: '#9F8BC9', duration: 26, driftX: -28, driftY: 22, rot: -20, depth: 1.0 },
  { id: 's3', shape: 'hex', left: '12%', top: '74%', size: 76, fill: '#B7DCCB', stroke: '#86BAA3', duration: 24, driftX: 20, driftY: -20, rot: 14, depth: 0.6 },
  { id: 's4', shape: 'triangle', left: '78%', top: '72%', size: 70, fill: '#F0D99A', stroke: '#C9AF68', duration: 20, driftX: -18, driftY: -24, rot: 22, depth: 0.7 },
  { id: 's5', shape: 'diamond', left: '48%', top: '8%', size: 54, fill: '#EFC0A7', stroke: '#C9967B', duration: 28, driftX: 16, driftY: 18, rot: -16, depth: 0.5 },
  { id: 's6', shape: 'hex', left: '54%', top: '84%', size: 62, fill: '#A7D8D3', stroke: '#75B0AA', duration: 25, driftX: -22, driftY: -18, rot: 15, depth: 0.65 },
];

const FLOATING_MOTES = [
  { id: 'm1', left: '18%', top: '28%', size: 7, color: '#A9CBE8', duration: 14, dy: -28 },
  { id: 'm2', left: '34%', top: '64%', size: 6, color: '#C8B9E8', duration: 17, dy: -32 },
  { id: 'm3', left: '66%', top: '24%', size: 8, color: '#B7DCCB', duration: 15, dy: -26 },
  { id: 'm4', left: '74%', top: '54%', size: 6, color: '#F0D99A', duration: 18, dy: -30 },
  { id: 'm5', left: '26%', top: '84%', size: 5, color: '#EFC0A7', duration: 16, dy: -24 },
  { id: 'm6', left: '88%', top: '40%', size: 7, color: '#DDAFBE', duration: 19, dy: -28 },
  { id: 'm7', left: '44%', top: '44%', size: 5, color: '#A7D8D3', duration: 13, dy: -22 },
  { id: 'm8', left: '10%', top: '48%', size: 6, color: '#B6BFE8', duration: 16, dy: -26 },
];

/**
 * Continuous soft warm-ivory parallax backdrop with drifting translucent pastel
 * prism fragments, floating light motes, and subtle pointer parallax across screens.
 */
export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({ activeScreen, reducedMotion = false }) => {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) {
      setPointer({ x: 0, y: 0 });
      return;
    }
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  const offsets: Record<string, { x: number; y: number; rotate: number }> = {
    menu: { x: 0, y: 0, rotate: 0 },
    game: { x: -22, y: -14, rotate: 6 },
    codex: { x: 24, y: -10, rotate: -8 },
    fusion: { x: -16, y: 18, rotate: 12 },
    upgrades: { x: 20, y: 16, rotate: -5 },
    shells: { x: -26, y: 8, rotate: 10 },
    daily: { x: 14, y: -20, rotate: -10 },
    stats: { x: -12, y: -18, rotate: 8 },
  };

  const base = reducedMotion ? { x: 0, y: 0, rotate: 0 } : offsets[activeScreen] || offsets.menu;
  const px = reducedMotion ? 0 : pointer.x * 14;
  const py = reducedMotion ? 0 : pointer.y * 10;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 bg-[#F7F6F2]" aria-hidden="true">
      {/* Subtle architectural dot-grid */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#DADDE0 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Soft Powder Blue ambient light wash */}
      <motion.div
        animate={{ x: base.x + px * 0.6, y: base.y + py * 0.6, rotate: base.rotate }}
        transition={{ duration: 0.9, ease: EASE_PRISM }}
        className="absolute -top-28 -left-24 w-[440px] h-[440px] rounded-full bg-[#A9CBE8]/24 blur-3xl"
      />

      {/* Soft Mint gentle ambient bloom */}
      <motion.div
        animate={{ x: -base.x * 0.8 - px * 0.5, y: base.y * 0.7 - py * 0.5 }}
        transition={{ duration: 1.0, ease: EASE_PRISM }}
        className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full bg-[#B7DCCB]/26 blur-3xl"
      />

      {/* Soft Warm Butter central whisper */}
      <motion.div
        animate={{ x: base.x * 0.4 + px * 0.3, y: -base.y * 0.5 + py * 0.3 }}
        transition={{ duration: 1.1, ease: EASE_PRISM }}
        className="absolute top-[36%] left-[38%] w-[320px] h-[320px] rounded-full bg-[#F0D99A]/16 blur-3xl"
      />

      {/* Multi-layer slowly drifting translucent pastel prism fragments */}
      {FLOATING_SHAPES.map((s) => (
        <motion.div
          key={s.id}
          style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
          animate={
            reducedMotion
              ? { x: 0, y: 0, rotate: 0 }
              : {
                  x: [px * s.depth, px * s.depth + s.driftX, px * s.depth],
                  y: [py * s.depth, py * s.depth + s.driftY, py * s.depth],
                  rotate: [0, s.rot, 0],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  duration: s.duration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="absolute opacity-22"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {s.shape === 'triangle' && (
              <polygon points="50,8 92,84 8,84" fill={s.fill} fillOpacity="0.45" stroke={s.stroke} strokeWidth="1.5" />
            )}
            {s.shape === 'diamond' && (
              <polygon points="50,6 88,50 50,94 12,50" fill={s.fill} fillOpacity="0.4" stroke={s.stroke} strokeWidth="1.5" />
            )}
            {s.shape === 'hex' && (
              <polygon points="50,8 86,28 86,72 50,92 14,72 14,28" fill={s.fill} fillOpacity="0.42" stroke={s.stroke} strokeWidth="1.5" />
            )}
          </svg>
        </motion.div>
      ))}

      {/* Subtle floating light motes */}
      {FLOATING_MOTES.map((m) => (
        <motion.div
          key={m.id}
          style={{
            left: m.left,
            top: m.top,
            width: m.size,
            height: m.size,
            backgroundColor: m.color,
          }}
          animate={
            reducedMotion
              ? { opacity: 0.35 }
              : {
                  y: [0, m.dy, 0],
                  opacity: [0.22, 0.52, 0.22],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  duration: m.duration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
};
