import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  CornerDownLeft,
  FastForward,
  Gem,
  Layers,
  Pause,
  Play,
  RotateCw,
  Settings,
  SkipForward,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { GameManager } from '../game/GameManager';
import { RELIC_REGISTRY } from '../game/LevelSystem';
import { ORB_SHELL_REGISTRY } from '../game/OrbShellRegistry';
import { PRISM_REGISTRY } from '../game/PrismRegistry';
import { ARENA_HEIGHT, ARENA_WIDTH } from '../game/PrismSystem';
import { GameSnapshot } from '../game/types';
import { AnimatedNumber } from './AnimatedNumber';
import { EASE_PRISM, modalCardVariants } from './motionPresets';
import { OrbShellIcon, PrismIcon } from './PrismIcon';

interface GameplayScreenProps {
  manager: GameManager;
  snapshot: GameSnapshot;
  onOpenSettings: () => void;
  onReturnToMenu: () => void;
}

function isCompactLandscapeViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 560 && window.innerHeight <= 620 && window.innerWidth > window.innerHeight;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  manager,
  snapshot,
  onOpenSettings,
  onReturnToMenu,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number } | null>(null);
  const [compactLandscape, setCompactLandscape] = useState<boolean>(() => isCompactLandscapeViewport());
  const [ghostHpPct, setGhostHpPct] = useState(100);

  const hpPercent = Math.max(0, Math.min(100, (snapshot.hp / Math.max(1, snapshot.maxHp)) * 100));
  const xpPercent = Math.max(0, Math.min(100, (snapshot.runXp / Math.max(1, snapshot.xpToNext)) * 100));

  // Smooth trailing damage ghost bar for Core HP
  useEffect(() => {
    const t = window.setTimeout(() => {
      setGhostHpPct(hpPercent);
    }, 320);
    return () => window.clearTimeout(t);
  }, [hpPercent]);

  const setCanvasNode = React.useCallback(
    (node: HTMLCanvasElement | null) => {
      canvasRef.current = node;
      manager.attachCanvas(node);
    },
    [manager]
  );

  useEffect(() => {
    const onBlur = () => {
      activePointerIdRef.current = null;
      manager.cancelAim();
    };
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      manager.attachCanvas(null);
    };
  }, [manager]);

  useEffect(() => {
    const el = arenaContainerRef.current;

    const updateLayout = () => {
      setCompactLandscape(isCompactLandscapeViewport());
      if (el) {
        const availW = el.clientWidth;
        const availH = el.clientHeight;
        if (availW > 0 && availH > 0) {
          const aspect = ARENA_WIDTH / ARENA_HEIGHT;
          let w = availW;
          let h = w / aspect;
          if (h > availH) {
            h = availH;
            w = h * aspect;
          }
          setCanvasSize({ width: Math.max(1, Math.floor(w)), height: Math.max(1, Math.floor(h)) });
        }
      }
      manager.syncCanvasResolution();
    };

    updateLayout();
    const ro = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateLayout) : null;
    if (el && ro) ro.observe(el);
    window.addEventListener('resize', updateLayout);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateLayout);
    };
  }, [manager, compactLandscape]);

  const selectedPlaced = snapshot.selectedCell
    ? snapshot.placedPrisms.find(
        (p) => p.row === snapshot.selectedCell!.row && p.col === snapshot.selectedCell!.col
      )
    : undefined;

  const selectedInv = snapshot.selectedInventoryUid
    ? snapshot.inventory.find((i) => i.uid === snapshot.selectedInventoryUid)
    : undefined;

  const activeInspection = selectedPlaced || selectedInv;
  const activeDef = activeInspection ? PRISM_REGISTRY[activeInspection.prismId] : null;
  const shell = ORB_SHELL_REGISTRY[snapshot.shellId];

  const isBuildOrAim = snapshot.phase === 'BUILD' || snapshot.phase === 'AIMING';
  const isFlight = snapshot.phase === 'SIMULATING' || snapshot.phase === 'ENEMY_TURN';

  const hudHeader = (
    <header
      className={
        compactLandscape ? 'col-start-2 row-start-1 shrink-0 space-y-1.5 px-1' : 'shrink-0 space-y-1.5 px-1'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#30343B] leading-tight whitespace-nowrap">
              <motion.span
                key={snapshot.wave}
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: EASE_PRISM }}
              >
                {snapshot.mode === 'daily' ? 'Daily' : 'Wave'} {snapshot.wave}/{snapshot.maxWaves}
              </motion.span>
              <span aria-hidden="true" className="text-[#DADDE0]">·</span>
              <span className="font-mono text-[#3E6E99] tabular-nums">Lv {snapshot.runLevel}</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              {/* Core HP Bar with Smooth Trailing Damage Ghost */}
              <div className="relative w-24 sm:w-28 h-2 rounded-full bg-[#DADDE0] overflow-hidden">
                <motion.div
                  animate={{ width: `${Math.max(hpPercent, ghostHpPct)}%` }}
                  transition={{ duration: 0.45, ease: EASE_PRISM }}
                  className="absolute inset-y-0 left-0 rounded-full bg-[#EFC0A7]"
                />
                <motion.div
                  animate={{ width: `${hpPercent}%` }}
                  transition={{ duration: 0.25, ease: EASE_PRISM }}
                  className={`relative h-full rounded-full ${
                    hpPercent > 40 ? 'bg-[#367A5F]' : 'bg-[#B55B34]'
                  }`}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#30343B] tabular-nums whitespace-nowrap">
                {snapshot.hp}/{snapshot.maxHp}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {snapshot.combo >= 2 && (
            <motion.div
              key={snapshot.combo}
              initial={{ scale: 0.8, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              className="font-mono text-xs font-bold text-[#3E6E99] tabular-nums whitespace-nowrap"
            >
              {snapshot.combo}×
            </motion.div>
          )}

          <div className="text-right">
            <div className="text-[10px] text-[#8C929B] leading-none">Score</div>
            <AnimatedNumber
              value={snapshot.score}
              className="font-mono text-xs sm:text-sm font-bold text-[#30343B]"
            />
          </div>

          <div className="text-right">
            <div className="text-[10px] text-[#8C929B] leading-none">Shards</div>
            <AnimatedNumber
              value={snapshot.runShards}
              className="font-mono text-xs sm:text-sm font-bold text-[#8F6A14]"
            />
          </div>

          <button
            onClick={() => manager.pause()}
            aria-label="Pause Game"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] hover:bg-[#EEECE6] active:scale-[0.96] transition-all"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim Animated Run XP Progress Bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-[#DADDE0]/90 overflow-hidden">
          <motion.div
            animate={{ width: `${xpPercent}%` }}
            transition={{ duration: 0.35, ease: EASE_PRISM }}
            className="h-full rounded-full bg-[#3E6E99]"
          />
        </div>
        <span className="font-mono text-[10px] text-[#8C929B] tabular-nums whitespace-nowrap">
          {snapshot.runXp}/{snapshot.xpToNext} XP
        </span>
      </div>
    </header>
  );

  const arenaStage = (
    <div
      ref={arenaContainerRef}
      className={
        compactLandscape
          ? 'col-start-1 row-start-1 row-span-2 relative h-full min-w-0 min-h-0 flex items-center justify-center'
          : 'relative flex-1 min-h-0 w-full flex items-center justify-center'
      }
    >
      <div
        style={canvasSize ? { width: `${canvasSize.width}px`, height: `${canvasSize.height}px` } : undefined}
        className={`relative ${
          canvasSize ? '' : 'h-full max-h-full aspect-[420/660] max-w-full'
        } rounded-2xl overflow-hidden shadow-sm border border-[#DADDE0] bg-[#EEECE6]`}
      >
        <canvas
          ref={setCanvasNode}
          width={ARENA_WIDTH}
          height={ARENA_HEIGHT}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            if (activePointerIdRef.current !== null) return;
            activePointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore environments where pointer capture is unavailable
            }
            manager.handlePointerDown(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
            manager.handlePointerMove(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
            activePointerIdRef.current = null;
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
            manager.handlePointerUp();
          }}
          onPointerCancel={(e) => {
            if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
            activePointerIdRef.current = null;
            manager.cancelAim();
          }}
          onLostPointerCapture={(e) => {
            if (activePointerIdRef.current === e.pointerId) {
              activePointerIdRef.current = null;
              manager.cancelAim();
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="w-full h-full block arena-touch cursor-crosshair"
        />

        {/* Smooth Animated Wave Transition Banner */}
        <AnimatePresence>
          {snapshot.waveBanner && (
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: EASE_PRISM }}
              className="pointer-events-none absolute top-3 inset-x-3 rounded-xl bg-[#F7F6F2]/94 border border-[#DADDE0] px-3.5 py-2.5 shadow-sm text-center"
            >
              <div
                className={`font-display text-sm font-semibold ${
                  snapshot.waveBanner.isBoss ? 'text-[#8F6A14]' : 'text-[#30343B]'
                }`}
              >
                {snapshot.waveBanner.title}
              </div>
              <div className="text-[11px] text-[#8C929B] mt-0.5">
                {snapshot.waveBanner.subtitle}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Objective / Relic Toast Banner */}
        <AnimatePresence>
          {snapshot.toastBanner && !snapshot.waveBanner && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE_PRISM }}
              className="pointer-events-none absolute top-3 inset-x-4 rounded-xl bg-[#F7F6F2]/95 border border-[#DADDE0] px-3.5 py-2 shadow-sm text-center"
            >
              <div
                className="font-display text-xs font-bold"
                style={{ color: snapshot.toastBanner.color }}
              >
                {snapshot.toastBanner.title}
              </div>
              <div className="text-[11px] text-[#30343B] mt-0.5">
                {snapshot.toastBanner.subtitle}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Non-Intrusive First-Run 3-Step Onboarding Strip */}
        <AnimatePresence>
          {snapshot.tutorialStep > 0 &&
            snapshot.phase === 'BUILD' &&
            !snapshot.waveBanner &&
            !snapshot.toastBanner && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-2.5 inset-x-2.5 rounded-xl bg-[#F7F6F2]/95 border border-[#DADDE0] px-3.5 py-2 shadow-sm flex items-center justify-between gap-2"
            >
              <div className="text-xs text-[#30343B] leading-snug">
                {snapshot.tutorialStep === 1 && (
                  <>
                    <strong>Step 1/3:</strong> Tap a prism in your tray, then tap an empty cell on the 4×4 grid.
                  </>
                )}
                {snapshot.tutorialStep === 2 && (
                  <>
                    <strong>Step 2/3:</strong> Tap a placed prism again (or press Rotate) to angle its reflection.
                  </>
                )}
                {snapshot.tutorialStep === 3 && (
                  <>
                    <strong>Step 3/3:</strong> Pull down from the bottom orb to aim and release to sling!
                  </>
                )}
              </div>
              <button
                onClick={() => manager.dismissTutorial()}
                className="pointer-events-auto shrink-0 min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium text-[#8C929B] hover:text-[#30343B]"
              >
                Skip
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  const thumbDock = (
    <footer className="shrink-0 rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-2.5 space-y-2">
      {/* Contextual Action Strip */}
      <div className="flex items-center justify-between gap-2 min-h-[40px]">
        {isFlight ? (
          <>
            <div className="text-xs text-[#8C929B] pl-1 tabular-nums">
              {snapshot.activeOrbCount} orb{snapshot.activeOrbCount === 1 ? '' : 's'} active ·{' '}
              {snapshot.enemyCount} foes left
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => manager.toggleSpeed()}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  snapshot.speedMultiplier === 2
                    ? 'bg-[#30343B] text-[#F7F6F2]'
                    : 'bg-[#EEECE6] text-[#30343B]'
                }`}
              >
                <FastForward className="w-3.5 h-3.5" />
                {snapshot.speedMultiplier}× Speed
              </button>
              <button
                onClick={() => manager.recallOrbs()}
                className="min-h-[40px] px-3 rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-xs font-medium text-[#30343B] hover:bg-[#EEECE6] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Recall
              </button>
            </div>
          </>
        ) : activeInspection && activeDef ? (
          <>
            <div className="min-w-0 flex-1 pl-1">
              <div className="text-xs font-semibold text-[#30343B] truncate">
                {activeInspection.fused ? activeInspection.fused.fusedName : activeDef.name}
                {activeInspection.tier > 1 ? ` Mk.${activeInspection.tier}` : ''}
              </div>
              <div className="text-[11px] text-[#8C929B] truncate">
                {snapshot.fusionMode
                  ? 'Tap a highlighted gold prism on the grid to fuse'
                  : activeDef.shortDesc}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {selectedPlaced && activeDef.rotatable && (
                <button
                  onClick={() => manager.rotateSelectedPrism()}
                  aria-label="Rotate prism"
                  className="min-h-[40px] px-3 rounded-xl bg-[#EEECE6] text-[#30343B] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#E4E1D9] active:scale-[0.96] transition-all"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Rotate</span>
                </button>
              )}

              {snapshot.compatibleTargets.length > 0 && (
                <button
                  onClick={() => manager.toggleFusionMode()}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-all whitespace-nowrap ${
                    snapshot.fusionMode
                      ? 'bg-[#8F6A14] text-[#F7F6F2]'
                      : 'bg-[#F0D99A] text-[#30343B] hover:bg-[#E7CC83]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {snapshot.fusionMode ? 'Cancel' : 'Fuse'}
                </button>
              )}

              {selectedPlaced && (
                <button
                  onClick={() => manager.stashSelectedPrism()}
                  aria-label="Return prism to tray"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#DADDE0] text-[#8C929B] hover:text-[#30343B] hover:bg-[#EEECE6] transition-colors"
                  title="Return to tray"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full px-1 text-xs text-[#8C929B]">
            <span>
              Grid {snapshot.placedPrisms.length}/{snapshot.maxPlacedPrisms} · Tap tray to place or drag orb
            </span>
            {snapshot.relics.length > 0 && (
              <span className="font-mono text-[#665299] font-medium whitespace-nowrap">
                {snapshot.relics.length} Relic{snapshot.relics.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Quick-Fuse Confirm Row */}
      <AnimatePresence>
        {snapshot.fusionMode && snapshot.compatibleTargets.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {snapshot.compatibleTargets.map((t) => (
              <button
                key={t.uid}
                onClick={() => manager.executeQuickFusion(t.uid)}
                className="min-h-[36px] px-3 rounded-xl bg-[#30343B] text-[#F7F6F2] text-xs font-medium whitespace-nowrap shrink-0 hover:bg-[#414751]"
              >
                Fuse → {t.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* One-Thumb Prism Inventory Tray */}
      <div
        className={`flex items-center gap-2 pb-0.5 ${
          compactLandscape ? 'flex-wrap max-h-[140px] overflow-y-auto' : 'overflow-x-auto'
        }`}
      >
        {snapshot.inventory.length === 0 ? (
          <div className="w-full py-2 text-center text-xs text-[#8C929B]">
            Tray empty · Tap any placed prism to move, rotate, or fuse
          </div>
        ) : (
          snapshot.inventory.map((item) => {
            const def = PRISM_REGISTRY[item.prismId];
            const isSelected = snapshot.selectedInventoryUid === item.uid;
            return (
              <motion.button
                key={item.uid}
                whileTap={{ scale: 0.95 }}
                disabled={!isBuildOrAim}
                onClick={() => manager.selectInventoryPrism(item.uid)}
                className={`min-h-[52px] px-2.5 py-1.5 rounded-xl border flex items-center gap-2 shrink-0 transition-all ${
                  isSelected
                    ? 'bg-[#EEECE6] border-[#30343B]'
                    : 'bg-[#F7F6F2] border-[#DADDE0] hover:bg-[#EEECE6]/70'
                }`}
              >
                <PrismIcon prismId={item.prismId} size={30} fusedColor={item.fused?.color} />
                <div className="text-left">
                  <div className="text-xs font-semibold text-[#30343B] leading-tight whitespace-nowrap">
                    {item.fused ? item.fused.fusedName : def.name}
                  </div>
                  <div className="text-[10px] text-[#8C929B] leading-tight whitespace-nowrap">
                    {item.tier > 1 ? `Tier ${item.tier}` : def.category}
                  </div>
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </footer>
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.25, ease: EASE_PRISM }}
      className="relative z-10 h-full w-full flex flex-col lg:flex-row items-center justify-center lg:gap-8 px-2 sm:px-6 safe-top safe-bottom overflow-hidden"
    >
      {/* SINGLE UNIFIED PLAYFIELD TREE (never unmounts canvas across portrait <-> compact landscape resize) */}
      <div
        className={
          compactLandscape
            ? 'h-full w-full max-w-[760px] grid grid-cols-[minmax(0,1fr)_270px] sm:grid-cols-[minmax(0,1fr)_340px] grid-rows-[auto_minmax(0,1fr)] gap-x-3 sm:gap-x-5 gap-y-2 py-1.5'
            : 'h-full w-full max-w-[460px] flex flex-col justify-between py-1.5 sm:py-3 gap-1.5 sm:gap-2'
        }
      >
        {hudHeader}
        {arenaStage}
        <div
          className={
            compactLandscape
              ? 'col-start-2 row-start-2 self-center max-h-full overflow-y-auto space-y-2 pr-0.5'
              : 'shrink-0'
          }
        >
          {thumbDock}
          {compactLandscape && activeInspection && activeDef && (
            <div className="hidden sm:block rounded-xl bg-[#F7F6F2]/90 border border-[#DADDE0] px-3 py-2 text-[11px] text-[#30343B]/85 leading-snug">
              {activeInspection.fused ? activeInspection.fused.bonusDesc : activeDef.detailDesc}
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP TACTICAL SIDE DOSSIER */}
      {!compactLandscape && (
        <aside className="hidden lg:flex w-80 h-[min(660px,90vh)] flex-col justify-between rounded-2xl bg-[#F7F6F2]/92 border border-[#DADDE0] p-5">
        <div className="space-y-4 overflow-y-auto pr-1">
          <div className="flex items-center justify-between border-b border-[#DADDE0] pb-3.5">
            <div className="flex items-center gap-2.5">
              <OrbShellIcon shellId={snapshot.shellId} size={34} />
              <div>
                <div className="font-display text-sm font-semibold text-[#30343B]">{shell.name}</div>
                <div className="text-xs text-[#8C929B]">{shell.tagline}</div>
              </div>
            </div>
            <span className="font-mono text-xs text-[#8C929B]">Turn {snapshot.turn}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#EEECE6] p-3">
              <div className="text-[#8C929B]">Run Level</div>
              <div className="font-mono text-base font-bold text-[#3E6E99] tabular-nums">
                Lv {snapshot.runLevel}
              </div>
            </div>
            <div className="rounded-xl bg-[#EEECE6] p-3">
              <div className="text-[#8C929B]">Max Combo</div>
              <div className="font-mono text-base font-bold text-[#30343B] tabular-nums">
                {snapshot.maxCombo}×
              </div>
            </div>
          </div>

          {/* Active Prism Inspector */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#8C929B]">Selected Prism Inspector</div>
            {activeInspection && activeDef ? (
              <div className="rounded-xl bg-[#EEECE6] border border-[#DADDE0] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <PrismIcon prismId={activeInspection.prismId} size={36} fusedColor={activeInspection.fused?.color} />
                  <div>
                    <div className="text-sm font-semibold text-[#30343B]">
                      {activeInspection.fused ? activeInspection.fused.fusedName : activeDef.name}
                    </div>
                    <div className="text-xs text-[#8C929B] capitalize">
                      {activeDef.category} · Tier {activeInspection.tier}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#30343B]/85 leading-relaxed">
                  {activeInspection.fused ? activeInspection.fused.bonusDesc : activeDef.detailDesc}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#8C929B] leading-relaxed">
                Select any prism on the 4×4 grid or in your tray to inspect its optical mechanics, rotate it (<span className="font-mono text-[#30343B]">R</span>), or fuse matching pairs.
              </p>
            )}
          </div>

          {/* Active Run Relics */}
          {snapshot.relics.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#DADDE0]">
              <div className="text-xs font-medium text-[#8C929B]">Active Relics</div>
              <div className="space-y-2">
                {snapshot.relics.map((rid) => {
                  const r = RELIC_REGISTRY[rid];
                  return (
                    <div key={rid} className="rounded-xl bg-[#EEECE6]/80 p-2.5">
                      <div className="text-xs font-semibold" style={{ color: r.accentColor }}>
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#8C929B] mt-0.5 leading-snug">
                        {r.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Run Objectives */}
          {snapshot.objectives.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#DADDE0]">
              <div className="text-xs font-medium text-[#8C929B]">Run Objectives</div>
              <div className="space-y-2">
                {snapshot.objectives.map((obj) => (
                  <div key={obj.id} className="text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex items-center gap-1.5 ${
                          obj.completed ? 'text-[#367A5F] font-medium' : 'text-[#30343B]'
                        }`}
                      >
                        {obj.completed && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        {obj.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#8C929B] tabular-nums">
                        {obj.completed ? `+${obj.rewardShards}` : `${obj.progress}/${obj.target}`}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[#EEECE6] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (obj.progress / Math.max(1, obj.target)) * 100)}%`,
                          backgroundColor: obj.completed ? '#367A5F' : '#3E6E99',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {snapshot.dailyConfig && (
            <div className="space-y-1.5 pt-2 border-t border-[#DADDE0]">
              <div className="text-xs font-medium text-[#8C929B]">Active Daily Modifiers</div>
              {snapshot.dailyConfig.modifiers.map((m) => (
                <div key={m.id} className="text-xs text-[#30343B]">
                  <strong>{m.name}:</strong> <span className="text-[#8C929B]">{m.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#DADDE0] text-xs text-[#8C929B]">
          Shortcuts: <span className="font-mono text-[#30343B]">R</span> Rotate ·{' '}
          <span className="font-mono text-[#30343B]">Space</span> Speed ·{' '}
          <span className="font-mono text-[#30343B]">Esc</span> Pause
        </div>
      </aside>
      )}

      {/* ==================== MODAL OVERLAYS ==================== */}
      <AnimatePresence>
        {/* 1. MID-RUN LEVEL UP SELECTION MODAL */}
        {snapshot.phase === 'LEVEL_UP' && (
          <motion.div
            key="levelup-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#30343B]/38 backdrop-blur-xs p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Level Up Optical Boon"
              variants={modalCardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] shadow-xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#3E6E99] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Level Up · Reached Level {snapshot.runLevel}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#30343B] mt-0.5">
                    Choose an Optical Boon
                  </h2>
                  <p className="text-xs text-[#8C929B] mt-0.5">
                    Combat is safely paused. Pick 1 upgrade to apply immediately.
                  </p>
                </div>
                <div className="font-mono text-lg font-bold text-[#3E6E99] tabular-nums">
                  Lv {snapshot.runLevel}
                </div>
              </div>

              <div className="space-y-2.5">
                {snapshot.levelUpChoices.map((choice, idx) => (
                  <motion.button
                    key={choice.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.055, duration: 0.24, ease: EASE_PRISM }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => manager.chooseLevelUp(choice.id)}
                    className="w-full text-left rounded-2xl bg-[#EEECE6] border border-[#DADDE0] hover:border-[#30343B] p-3.5 flex items-center gap-3.5 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#DADDE0] flex items-center justify-center shrink-0">
                      {choice.effect.type === 'prism' ? (
                        <PrismIcon prismId={choice.effect.prismId} size={36} />
                      ) : choice.effect.type === 'shards' ? (
                        <Gem className="w-5 h-5" style={{ color: choice.accentColor }} />
                      ) : (
                        <Sparkles className="w-5 h-5" style={{ color: choice.accentColor }} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#30343B]">{choice.title}</span>
                        <span
                          className="text-[11px] font-semibold whitespace-nowrap"
                          style={{ color: choice.accentColor }}
                        >
                          {choice.tag}
                        </span>
                      </div>
                      <div className="text-xs text-[#8C929B] mt-0.5 leading-snug">
                        {choice.subtitle}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* 2. BETWEEN-WAVE REWARD DRAFT */}
        {snapshot.phase === 'WAVE_REWARD' && (
          <motion.div
            key="reward-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#30343B]/35 backdrop-blur-xs p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Wave Reward Selection"
              variants={modalCardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] shadow-xl p-5 sm:p-6 space-y-4"
            >
              <div>
                <p className="text-xs font-semibold text-[#367A5F]">Wave {snapshot.wave} Cleared</p>
                <h2 className="font-display text-xl font-bold text-[#30343B] mt-0.5">
                  Choose Your Wave Reward
                </h2>
                <p className="text-xs text-[#8C929B] mt-0.5">
                  Select 1 reward before advancing to Wave {snapshot.wave + 1}.
                </p>
              </div>

              <div className="space-y-2.5">
                {snapshot.rewardOptions.map((opt, idx) => (
                  <motion.button
                    key={opt.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.22, ease: EASE_PRISM }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => manager.chooseWaveReward(opt.id)}
                    className="w-full text-left rounded-2xl bg-[#EEECE6] border border-[#DADDE0] hover:border-[#30343B] p-3.5 flex items-center gap-3.5 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#F7F6F2] border border-[#DADDE0] flex items-center justify-center shrink-0">
                      {opt.prismId ? (
                        <PrismIcon prismId={opt.prismId} size={36} />
                      ) : opt.kind === 'shards' ? (
                        <Gem className="w-5 h-5" style={{ color: opt.accentColor }} />
                      ) : opt.kind === 'relic' ? (
                        <Sparkles className="w-5 h-5" style={{ color: opt.accentColor }} />
                      ) : (
                        <span
                          className="font-mono text-base font-bold"
                          style={{ color: opt.accentColor }}
                        >
                          {opt.kind === 'heal' ? '+HP' : '+'}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#30343B]">{opt.title}</span>
                        {opt.categoryLabel && (
                          <span
                            className="text-[11px] font-semibold whitespace-nowrap"
                            style={{ color: opt.accentColor }}
                          >
                            {opt.categoryLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8C929B] mt-0.5 leading-snug">{opt.subtitle}</div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* 3. PAUSE MENU */}
        {snapshot.phase === 'PAUSED' && (
          <motion.div
            key="pause-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#30343B]/35 backdrop-blur-xs p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Game Paused"
              variants={modalCardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-xs max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] shadow-xl p-6 space-y-4 text-center"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-[#30343B]">Paused</h2>
                <p className="text-xs text-[#8C929B] mt-1 tabular-nums">
                  Wave {snapshot.wave}/{snapshot.maxWaves} · Lv {snapshot.runLevel} · Score{' '}
                  {snapshot.score.toLocaleString()}
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  onClick={() => manager.resume()}
                  className="w-full min-h-[48px] rounded-xl bg-[#30343B] text-[#F7F6F2] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#414751]"
                >
                  <Play className="w-4 h-4" />
                  Resume Run
                </button>
                <button
                  onClick={() => manager.restartCurrentRun()}
                  className="w-full min-h-[46px] rounded-xl bg-[#EEECE6] border border-[#DADDE0] text-[#30343B] text-sm font-medium hover:bg-[#E4E1D9]"
                >
                  Restart Run
                </button>
                <button
                  onClick={onOpenSettings}
                  className="w-full min-h-[46px] rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#EEECE6]"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
                <button
                  onClick={() => {
                    manager.returnToMenu();
                    onReturnToMenu();
                  }}
                  className="w-full min-h-[44px] rounded-xl text-xs font-medium text-[#8C929B] hover:text-[#30343B] inline-flex items-center justify-center gap-1.5"
                >
                  <CornerDownLeft className="w-3.5 h-3.5" />
                  Save &amp; Exit to Menu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* 4. VICTORY / GAME OVER SUMMARY */}
        {(snapshot.phase === 'VICTORY' || snapshot.phase === 'GAME_OVER') && (
          <motion.div
            key="end-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#30343B]/38 backdrop-blur-xs p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Run Summary"
              variants={modalCardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-sm max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] shadow-xl p-6 space-y-5"
            >
              <div className="text-center">
                <p
                  className={`text-xs font-semibold ${
                    snapshot.phase === 'VICTORY' ? 'text-[#367A5F]' : 'text-[#B55B34]'
                  }`}
                >
                  {snapshot.phase === 'VICTORY'
                    ? snapshot.mode === 'daily'
                      ? `Daily Challenge Cleared · Rank ${snapshot.runStats.rating}`
                      : '12-Wave Campaign Complete'
                    : `Core Shattered on Wave ${snapshot.wave}`}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#30343B] mt-1">
                  {snapshot.phase === 'VICTORY' ? 'Refraction Mastered' : 'Run Ended'}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <StatBox label="Final Score" value={snapshot.score.toLocaleString()} />
                <StatBox
                  label="Shards Earned"
                  value={`+${snapshot.runStats.earnedMetaShards + snapshot.runStats.completionBonusShards}`}
                />
                <StatBox label="Account XP" value={`+${snapshot.runStats.earnedAccountXp} XP`} />
                <StatBox label="Run Level" value={`Lv ${snapshot.runLevel}`} />
                <StatBox label="Enemies Cleared" value={`${snapshot.kills}`} />
                <StatBox label="Max Combo" value={`${snapshot.maxCombo}×`} />
              </div>

              {snapshot.runStats.completionBonusShards > 0 && (
                <div className="text-center text-xs font-medium text-[#367A5F]">
                  Includes +{snapshot.runStats.completionBonusShards} First-Clear Daily Bonus Shards
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={() => manager.restartCurrentRun()}
                  className="w-full min-h-[48px] rounded-xl bg-[#30343B] text-[#F7F6F2] text-sm font-semibold hover:bg-[#414751] transition-colors"
                >
                  Play Again
                </button>
                <button
                  onClick={() => {
                    manager.returnToMenu();
                    onReturnToMenu();
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#EEECE6] border border-[#DADDE0] text-[#30343B] text-sm font-medium hover:bg-[#E4E1D9] transition-colors"
                >
                  Main Menu &amp; Upgrades
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const StatBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-[#EEECE6] border border-[#DADDE0]/80 p-3">
    <div className="text-[11px] text-[#8C929B]">{label}</div>
    <div className="font-mono text-sm font-bold text-[#30343B] mt-0.5 tabular-nums">{value}</div>
  </div>
);
