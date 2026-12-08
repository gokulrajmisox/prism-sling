import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Calendar, Sparkles, Trophy } from 'lucide-react';
import { CrazyGamesService } from '../game/CrazyGamesService';
import { DailyChallengeSystem } from '../game/DailyChallengeSystem';
import { ORB_SHELL_REGISTRY } from '../game/OrbShellRegistry';
import { PRISM_REGISTRY } from '../game/PrismRegistry';
import { SaveData } from '../game/types';
import { screenSlideVariants } from './motionPresets';
import { OrbShellIcon, PrismIcon } from './PrismIcon';

interface DailyChallengeScreenProps {
  save: SaveData;
  onStartDaily: (dateKey: string) => void;
  onBack: () => void;
}

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({
  save,
  onStartDaily,
  onBack,
}) => {
  const todayKey = DailyChallengeSystem.getTodayKey();
  const config = DailyChallengeSystem.generateForDate(todayKey);
  const record = save.dailyRecords[todayKey];
  const shell = ORB_SHELL_REGISTRY[config.startingShell];

  const recentDates = Object.values(save.dailyRecords)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 5);

  return (
    <motion.div
      variants={screenSlideVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="relative z-10 h-full w-full flex flex-col safe-top safe-bottom"
    >
      <header className="shrink-0 max-w-4xl w-full mx-auto px-4 sm:px-8 pt-4 pb-3 flex items-center justify-between gap-3 border-b border-[#DADDE0]">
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
              Daily Challenge
            </h1>
            <p className="text-xs text-[#8C929B]">
              Local date seed · Same ruleset for every player on {todayKey}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-[#8C929B] hidden sm:inline">
          Seed #{config.seed.toString(16).slice(0, 6).toUpperCase()}
        </span>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
          {/* Today's Featured Daily Card */}
          <div className="rounded-2xl bg-[#EEECE6] border border-[#DADDE0] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C929B]">
                  <Calendar className="w-3.5 h-3.5 text-[#3E6E99]" />
                  <span>{todayKey}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#8F6A14]">
                    {config.rewardMultiplier.toFixed(2)}× Shards
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#367A5F] font-semibold">
                    {record?.bonusClaimed
                      ? 'First-Clear Bonus Claimed'
                      : `+${config.completionBonusShards} First-Clear Bonus`}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#30343B] mt-1">{config.title}</h2>
                <p className="text-sm text-[#8C929B] mt-1">{config.objectiveText}</p>
              </div>

              {record && (
                <div className="rounded-xl bg-[#F7F6F2] border border-[#DADDE0] px-4 py-2.5 text-right">
                  <div className="text-xs text-[#8C929B]">Local Best</div>
                  <div className="font-mono text-base font-bold text-[#30343B] tabular-nums">
                    {record.bestScore.toLocaleString()} · Rank {record.rating}
                  </div>
                </div>
              )}
            </div>

            {/* Reward & Difficulty Summary */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#30343B] py-2 border-y border-[#DADDE0]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#8F6A14]" />
                Reward Multiplier: <strong className="font-mono">{config.rewardMultiplier.toFixed(2)}×</strong>
              </span>
              <span className="text-[#8C929B]">
                Enemy Vitality: <strong className="font-mono text-[#30343B]">{Math.round(config.enemyHpMult * 100)}%</strong>
              </span>
              <span className="text-[#8C929B]">
                Target: <strong className="font-mono text-[#30343B]">{config.targetWaves} Waves</strong>
              </span>
            </div>

            {/* Modifiers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {config.modifiers.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl bg-[#F7F6F2] border border-[#DADDE0] p-3.5"
                >
                  <div className="text-sm font-semibold text-[#30343B]">{mod.name}</div>
                  <p className="text-xs text-[#8C929B] mt-1 leading-relaxed">{mod.description}</p>
                </div>
              ))}
            </div>

            {/* Starting Loadout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#DADDE0]">
              <div>
                <div className="text-xs font-medium text-[#8C929B] mb-2">Assigned Orb Shell</div>
                <div className="flex items-center gap-3">
                  <OrbShellIcon shellId={config.startingShell} size={36} />
                  <div>
                    <div className="text-sm font-semibold text-[#30343B]">{shell.name}</div>
                    <div className="text-xs text-[#8C929B]">{shell.tagline}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#8C929B] mb-2">
                  Starting Prisms (Grid Cap: {config.maxPlacedPrisms})
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {config.startingPrisms.map((pid, idx) => (
                    <div
                      key={`${pid}-${idx}`}
                      className="flex items-center gap-1.5 bg-[#F7F6F2] border border-[#DADDE0] rounded-xl px-2.5 py-1.5"
                    >
                      <PrismIcon prismId={pid} size={24} />
                      <span className="text-xs font-medium text-[#30343B]">
                        {PRISM_REGISTRY[pid].name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#8C929B]">
                {CrazyGamesService.isCrazyGamesHost() && CrazyGamesService.canUseDataModule()
                  ? 'Scores and ratings are saved to your CrazyGames progress.'
                  : 'Scores and ratings are stored locally on this device.'}
              </p>
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => onStartDaily(todayKey)}
                className="min-h-[50px] px-6 rounded-2xl bg-[#30343B] text-[#F7F6F2] font-display font-semibold text-sm inline-flex items-center justify-center gap-2.5 hover:bg-[#414751] transition-colors whitespace-nowrap"
              >
                <span>Start Today’s Challenge</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>

          {/* Local History */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#30343B]">
              <Trophy className="w-4 h-4 text-[#8F6A14]" />
              <span>Recent Local Daily Records</span>
            </div>
            {recentDates.length === 0 ? (
              <p className="text-xs text-[#8C929B] py-3">
                No daily runs recorded yet. Complete today’s seeded challenge to log your first local rating.
              </p>
            ) : (
              <div className="divide-y divide-[#DADDE0] border-t border-b border-[#DADDE0]">
                {recentDates.map((rec) => (
                  <div key={rec.dateKey} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#30343B]">{rec.dateKey}</span>
                      <span className="text-[#8C929B]">
                        Wave {rec.bestWave} · {rec.completed ? 'Cleared' : 'Attempted'}
                      </span>
                    </div>
                    <div className="font-mono font-semibold text-[#30343B] tabular-nums">
                      {rec.bestScore.toLocaleString()} · Rank {rec.rating}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </motion.div>
  );
};
