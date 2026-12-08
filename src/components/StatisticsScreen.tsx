import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Award, BarChart3, Calendar, Compass, Layers } from 'lucide-react';
import { FUSION_RECIPES } from '../game/FusionSystem';
import { LevelSystem } from '../game/LevelSystem';
import { ALL_ORB_SHELL_IDS } from '../game/OrbShellRegistry';
import { ALL_PRISM_IDS } from '../game/PrismRegistry';
import { PERMANENT_UPGRADES } from '../game/UpgradeSystem';
import { SaveData } from '../game/types';
import { AnimatedNumber } from './AnimatedNumber';
import { EASE_PRISM, screenSlideVariants } from './motionPresets';

interface StatisticsScreenProps {
  save: SaveData;
  onBack: () => void;
}

export const StatisticsScreen: React.FC<StatisticsScreenProps> = ({ save, onBack }) => {
  const xpNeeded = LevelSystem.xpForAccountLevel(save.playerLevel);
  const xpPercent = Math.min(100, Math.round((save.playerXp / Math.max(1, xpNeeded)) * 100));
  const winRate = save.totalRuns > 0 ? Math.round((save.totalWins / save.totalRuns) * 100) : 0;

  const totalUpgradeLevels = PERMANENT_UPGRADES.reduce((acc, u) => acc + (save.upgrades[u.id] || 0), 0);
  const maxUpgradeLevels = PERMANENT_UPGRADES.reduce((acc, u) => acc + u.maxLevel, 0);

  const recentDailies = Object.values(save.dailyRecords)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 6);

  return (
    <motion.div
      variants={screenSlideVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="relative z-10 h-full w-full flex flex-col safe-top safe-bottom"
    >
      <header className="shrink-0 max-w-5xl w-full mx-auto px-4 sm:px-8 pt-4 pb-3 flex items-center justify-between gap-3 border-b border-[#DADDE0]">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back to Menu"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] hover:bg-[#EEECE6] active:scale-[0.97] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#30343B] leading-tight">
              Player Statistics
            </h1>
            <p className="text-xs text-[#8C929B]">
              Lifetime optical performance, mastery progress, and daily challenge records.
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-[#8C929B]">Account Rank</div>
          <div className="font-mono text-base font-bold text-[#30343B] tabular-nums">
            Level {save.playerLevel}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-5 space-y-6">
          {/* Account Level Banner */}
          <section className="rounded-2xl bg-[#EEECE6] border border-[#DADDE0] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#A9CBE8]/40 border border-[#DADDE0] flex items-center justify-center">
                  <Award className="w-5 h-5 text-[#3E6E99]" />
                </div>
                <div>
                  <div className="font-display text-lg font-bold text-[#30343B]">
                    Refractor Level {save.playerLevel}
                  </div>
                  <div className="text-xs text-[#8C929B]">
                    Earn Account XP from waves cleared, enemies shattered, and in-run level-ups.
                  </div>
                </div>
              </div>
              <div className="font-mono text-xs text-[#30343B] tabular-nums">
                {save.playerXp.toLocaleString()} / {xpNeeded.toLocaleString()} XP
              </div>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#DADDE0] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${xpPercent}%` }}
                transition={{ duration: 0.6, ease: EASE_PRISM }}
                className="h-full rounded-full bg-[#3E6E99]"
              />
            </div>
          </section>

          {/* Lifetime Numbers Grid */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#30343B]">
              <BarChart3 className="w-4 h-4 text-[#367A5F]" />
              <span>Lifetime Combat &amp; Economy</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              <MetricCard label="Total Runs" value={save.totalRuns} />
              <MetricCard label="Campaign Wins" value={save.totalWins} suffix={` (${winRate}%)`} />
              <MetricCard label="Highest Wave" value={save.highestWave} suffix="/12" />
              <MetricCard label="Best Score" value={save.bestScore} />
              <MetricCard label="Enemies Shattered" value={save.totalKills} />
              <MetricCard label="Fusions Crafted" value={save.totalFusions} />
              <MetricCard label="In-Run Level-Ups" value={save.totalLevelUps} />
              <MetricCard label="Lifetime Shards" value={save.totalShardsEarned} />
            </div>
          </section>

          {/* Collection & Upgrade Mastery */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#30343B]">
                <Compass className="w-4 h-4 text-[#665299]" />
                <span>Mastery Progress</span>
              </div>
              <ProgressRow
                label="Prisms Discovered"
                current={save.discoveredPrisms.length}
                total={ALL_PRISM_IDS.length}
                color="#3E6E99"
              />
              <ProgressRow
                label="Fusion Recipes Unlocked"
                current={save.discoveredRecipes.length}
                total={FUSION_RECIPES.length}
                color="#665299"
              />
              <ProgressRow
                label="Orb Shells Unlocked"
                current={save.unlockedShells.length}
                total={ALL_ORB_SHELL_IDS.length}
                color="#367A5F"
              />
              <ProgressRow
                label="Permanent Upgrade Tiers"
                current={totalUpgradeLevels}
                total={maxUpgradeLevels}
                color="#B55B34"
              />
            </div>

            {/* Recent Daily Challenge Log */}
            <div className="rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#30343B]">
                <Calendar className="w-4 h-4 text-[#8F6A14]" />
                <span>Daily Challenge History</span>
              </div>
              {recentDailies.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#8C929B]">
                  <Layers className="w-5 h-5 mx-auto mb-2 text-[#DADDE0]" />
                  No daily challenges recorded yet. Complete a seeded daily run to log ratings here.
                </div>
              ) : (
                <div className="divide-y divide-[#DADDE0]">
                  {recentDailies.map((rec) => (
                    <div
                      key={rec.dateKey}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[#30343B]">{rec.dateKey}</span>
                        <span className="text-[#8C929B] ml-2">
                          Wave {rec.bestWave} · {rec.completed ? 'Cleared' : 'Attempted'}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#30343B] tabular-nums">
                        {rec.bestScore.toLocaleString()} · {rec.rating}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
};

const MetricCard: React.FC<{ label: string; value: number; suffix?: string }> = ({
  label,
  value,
  suffix = '',
}) => (
  <div className="rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-4">
    <div className="text-xs text-[#8C929B]">{label}</div>
    <div className="mt-1 font-mono text-lg font-bold text-[#30343B] tabular-nums">
      <AnimatedNumber value={value} />
      {suffix && <span className="text-xs font-medium text-[#8C929B]">{suffix}</span>}
    </div>
  </div>
);

const ProgressRow: React.FC<{ label: string; current: number; total: number; color: string }> = ({
  label,
  current,
  total,
  color,
}) => {
  const pct = Math.min(100, Math.round((current / Math.max(1, total)) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#30343B] font-medium">{label}</span>
        <span className="font-mono text-[#8C929B] tabular-nums">
          {current}/{total}
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-[#EEECE6] overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.55, ease: EASE_PRISM }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
};
