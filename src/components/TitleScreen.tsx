import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CircleDot,
  Compass,
  Layers,
  Play,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { CrazyGamesService } from '../game/CrazyGamesService';
import { DailyChallengeSystem } from '../game/DailyChallengeSystem';
import { ORB_SHELL_REGISTRY } from '../game/OrbShellRegistry';
import { UpgradeSystem } from '../game/UpgradeSystem';
import { SaveData, SavedRunState } from '../game/types';
import { AnimatedNumber } from './AnimatedNumber';
import { EASE_PRISM, screenMenuVariants } from './motionPresets';
import { OrbShellIcon, PrismIcon } from './PrismIcon';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView = 'menu' | 'game' | 'codex' | 'fusion' | 'upgrades' | 'shells' | 'daily' | 'stats';

interface TitleScreenProps {
  save: SaveData;
  savedRun: SavedRunState | null;
  onStartCampaign: () => void;
  onContinueRun: () => void;
  onNavigate: (view: AppView) => void;
  onOpenSettings: () => void;
  onPrismChime: (index: number) => void;
}

const SHOWCASE_PRISMS = ['reflector', 'splitter', 'refractor', 'flame', 'frost'] as const;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  savedRun,
  onStartCampaign,
  onContinueRun,
  onNavigate,
  onOpenSettings,
  onPrismChime,
}) => {
  const [prismAngles, setPrismAngles] = useState<number[]>([0, 0, 0, 0, 0]);
  const todayDaily = DailyChallengeSystem.generateForDate();
  const todayRecord = save.dailyRecords[todayDaily.dateKey];
  const activeShell = ORB_SHELL_REGISTRY[save.selectedShell];
  const affordableUpgrades = UpgradeSystem.countAffordable(save);

  const handleTapShowcasePrism = (idx: number) => {
    onPrismChime(idx);
    setPrismAngles((prev) => prev.map((a, i) => (i === idx ? a + 45 : a)));
  };

  return (
    <motion.div
      variants={screenMenuVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="relative z-10 h-full w-full overflow-y-auto safe-top safe-bottom"
    >
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-5 sm:py-8 min-h-full flex flex-col justify-between gap-6">
        {/* Clean Top Row */}
        <header className="flex items-center justify-between gap-4 border-b border-[#DADDE0] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <PrismIcon prismId="reflector" size={32} className="shrink-0" />
            <span className="font-display text-lg font-semibold tracking-tight text-[#30343B] whitespace-nowrap">
              Prism Sling
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-[#8C929B]">
            <button
              onClick={() => onNavigate('stats')}
              className="hidden sm:inline-flex items-center gap-1.5 text-[#30343B] font-medium hover:underline underline-offset-4 whitespace-nowrap tabular-nums"
            >
              <span className="text-[#8C929B]">Lv</span>
              <span className="font-mono font-semibold">{save.playerLevel}</span>
            </button>
            <span aria-hidden="true" className="hidden sm:inline text-[#DADDE0]">·</span>
            <div className="flex items-center gap-1.5 text-[#30343B] font-medium whitespace-nowrap">
              <span className="text-[#8C929B]">Shards</span>
              <AnimatedNumber value={save.shards} className="font-mono font-semibold" />
            </div>
            <span aria-hidden="true" className="hidden md:inline text-[#DADDE0]">·</span>
            <span className="hidden md:inline whitespace-nowrap tabular-nums">
              Best Wave {save.highestWave}/12
            </span>
            <PWAInstallButton className="hidden sm:inline-flex" />
            <button
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] hover:bg-[#EEECE6] active:scale-[0.97] transition-all"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Responsive Two-Column Progression Hub */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center my-auto py-2">
          {/* Left Hero & Primary Play Actions */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#8C929B] tracking-wide">
                Optical Physics Roguelite · 24 Prisms · 12 Waves
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#30343B] leading-[1.08] text-balance">
                Arrange light. Bend every ricochet.
              </h1>
              <p className="text-sm sm:text-base text-[#8C929B] max-w-lg leading-relaxed">
                Place frosted prisms on the 4×4 grid, rotate their angles, craft crystal fusions, level up mid-run, and sling your orb through twelve tactical waves.
              </p>
            </div>

            {/* Active Loadout Strip (clean unboxed metadata) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#8C929B] py-1">
              <button
                onClick={() => onNavigate('shells')}
                className="inline-flex items-center gap-2 text-[#30343B] font-medium hover:underline underline-offset-4 min-h-[36px]"
              >
                <OrbShellIcon shellId={save.selectedShell} size={24} />
                <span>{activeShell.name}</span>
              </button>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{save.discoveredPrisms.length}/24 Prisms</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{save.unlockedShells.length}/8 Shells</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Best Score {save.bestScore.toLocaleString()}</span>
            </div>

            {/* Resume Active Run Banner when saved run exists */}
            {savedRun && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_PRISM }}
                whileTap={{ scale: 0.985 }}
                onClick={onContinueRun}
                className="w-full min-h-[58px] px-5 py-3 rounded-2xl bg-[#B7DCCB]/35 border border-[#367A5F]/40 hover:bg-[#B7DCCB]/50 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#30343B] flex items-center gap-2">
                    <Play className="w-3.5 h-3.5 text-[#367A5F] fill-[#367A5F]" />
                    <span>Continue Saved {savedRun.mode === 'daily' ? 'Daily Run' : 'Campaign'}</span>
                  </div>
                  <div className="text-xs text-[#30343B]/75 mt-0.5 tabular-nums">
                    Wave {savedRun.wave}/{savedRun.maxWaves} · Lv {savedRun.runLevel || 1} · Core {savedRun.hp}/{savedRun.maxHp} HP
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#367A5F] shrink-0" />
              </motion.button>
            )}

            {/* Primary CTA + Daily Challenge Secondary CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              <motion.button
                whileTap={{ scale: 0.985 }}
                onClick={onStartCampaign}
                className="flex-1 min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#30343B] text-[#F7F6F2] font-display font-semibold text-base flex items-center justify-between shadow-sm hover:bg-[#3E434C] transition-colors whitespace-nowrap"
              >
                <span>{savedRun ? 'New 12-Wave Campaign' : 'Play 12-Wave Campaign'}</span>
                <ArrowRight className="w-5 h-5" />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.985 }}
                onClick={() => onNavigate('daily')}
                className="sm:w-auto min-h-[54px] px-5 py-3.5 rounded-2xl border border-[#DADDE0] bg-[#EEECE6] text-[#30343B] font-medium text-sm flex items-center justify-center gap-2.5 hover:bg-[#E6E3DB] transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#3E6E99]" />
                <span>Daily Challenge</span>
                {todayRecord ? (
                  <span className="font-mono text-xs text-[#367A5F] font-semibold">
                    · {todayRecord.rating}
                  </span>
                ) : (
                  <span className="font-mono text-xs text-[#8F6A14] font-semibold">
                    · {todayDaily.rewardMultiplier.toFixed(1)}×
                  </span>
                )}
              </motion.button>
            </div>
          </div>

          {/* Right Interactive Frosted Prism Showcase & Progression Hub Navigation */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Interactive Tactile Prism Preview Panel */}
            <div className="rounded-2xl bg-[#EEECE6] border border-[#DADDE0] p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#8C929B]">Tap Prisms to Rotate &amp; Chime</span>
                <span className="text-xs font-mono text-[#8C929B]">{todayDaily.dateKey}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {SHOWCASE_PRISMS.map((pid, idx) => (
                  <motion.button
                    key={pid}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.04, duration: 0.25 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleTapShowcasePrism(idx)}
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#F7F6F2] border border-[#DADDE0]/80 hover:border-[#A9CBE8] transition-colors"
                    title={`Rotate ${pid}`}
                  >
                    <motion.div
                      animate={{ rotate: prismAngles[idx] }}
                      transition={{ duration: 0.3, ease: EASE_PRISM }}
                    >
                      <PrismIcon prismId={pid} size={34} />
                    </motion.div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Clean Progression Hub Navigation Grid */}
            <div className="grid grid-cols-2 gap-3">
              <NavTile
                icon={<SlidersHorizontal className="w-4 h-4 text-[#B55B34]" />}
                title="Upgrade Shop"
                meta={
                  affordableUpgrades > 0
                    ? `${affordableUpgrades} upgrade${affordableUpgrades === 1 ? '' : 's'} ready`
                    : `${save.shards} Shards`
                }
                highlightMeta={affordableUpgrades > 0}
                accentBg="bg-[#EFC0A7]/26"
                onClick={() => onNavigate('upgrades')}
              />
              <NavTile
                icon={<Compass className="w-4 h-4 text-[#3E6E99]" />}
                title="Prism Collection"
                meta={`${save.discoveredPrisms.length}/24 discovered`}
                accentBg="bg-[#A9CBE8]/24"
                onClick={() => onNavigate('codex')}
              />
              <NavTile
                icon={<Layers className="w-4 h-4 text-[#665299]" />}
                title="Fusion Lab"
                meta={`${save.discoveredRecipes.length}/14 recipes`}
                accentBg="bg-[#C8B9E8]/26"
                onClick={() => onNavigate('fusion')}
              />
              <NavTile
                icon={<CircleDot className="w-4 h-4 text-[#367A5F]" />}
                title="Orb Shells"
                meta={`${save.unlockedShells.length}/8 unlocked`}
                accentBg="bg-[#B7DCCB]/28"
                onClick={() => onNavigate('shells')}
              />
            </div>

            {/* Full-Width Statistics & Account Progress Bar Tile */}
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => onNavigate('stats')}
              className="w-full min-h-[54px] rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] px-4 py-3 hover:bg-[#EEECE6] transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F0D99A]/35 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-[#8F6A14]" />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-sm font-semibold text-[#30343B] leading-tight">
                    Statistics &amp; Rank
                  </div>
                  <div className="text-xs text-[#8C929B] mt-0.5 tabular-nums truncate">
                    Account Lv {save.playerLevel} · {save.totalRuns} runs · {save.totalKills} foes shattered
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8C929B] shrink-0" />
            </motion.button>
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="flex items-center justify-between text-xs text-[#8C929B] pt-2 border-t border-[#DADDE0]/70">
          <span>
            {CrazyGamesService.isCrazyGamesHost() && CrazyGamesService.canUseDataModule()
              ? 'CrazyGames Cloud Save active'
              : 'Local save active'}
          </span>
          <div className="sm:hidden">
            <PWAInstallButton />
          </div>
          <span className="hidden sm:inline">One-thumb touch &amp; mouse slingshot ready</span>
        </footer>
      </div>
    </motion.div>
  );
};

interface NavTileProps {
  icon: React.ReactNode;
  title: string;
  meta: string;
  highlightMeta?: boolean;
  accentBg: string;
  onClick: () => void;
}

const NavTile: React.FC<NavTileProps> = ({ icon, title, meta, highlightMeta, accentBg, onClick }) => (
  <motion.button
    whileHover={{ y: -1 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="min-h-[78px] text-left rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-3.5 hover:bg-[#EEECE6] transition-colors flex flex-col justify-between gap-2"
  >
    <div className={`w-8 h-8 rounded-lg ${accentBg} flex items-center justify-center`}>{icon}</div>
    <div>
      <div className="text-sm font-semibold text-[#30343B] leading-tight">{title}</div>
      <div
        className={`text-xs mt-0.5 tabular-nums ${
          highlightMeta ? 'text-[#B55B34] font-semibold' : 'text-[#8C929B]'
        }`}
      >
        {meta}
      </div>
    </div>
  </motion.button>
);
