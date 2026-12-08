import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { ALL_ORB_SHELL_IDS, ORB_SHELL_REGISTRY } from '../game/OrbShellRegistry';
import { OrbShellId, SaveData } from '../game/types';
import { AnimatedNumber } from './AnimatedNumber';
import { OrbShellIcon } from './PrismIcon';

interface ShellsScreenProps {
  save: SaveData;
  onSelectOrUnlock: (shellId: OrbShellId) => void;
  onBack: () => void;
}

export const ShellsScreen: React.FC<ShellsScreenProps> = ({ save, onSelectOrUnlock, onBack }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -18 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 h-full w-full flex flex-col safe-top safe-bottom"
    >
      <header className="shrink-0 max-w-5xl w-full mx-auto px-4 sm:px-8 pt-4 pb-3 flex items-center justify-between gap-3 border-b border-[#DADDE0]">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] hover:bg-[#EEECE6] active:scale-[0.97] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#30343B] leading-tight">
              Orb Shells
            </h1>
            <p className="text-xs text-[#8C929B]">
              8 distinct shells unlocked purely through gameplay milestones and Shards.
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-[#8C929B]">Prism Shards</div>
          <AnimatedNumber value={save.shards} className="font-mono text-base font-bold text-[#30343B]" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ALL_ORB_SHELL_IDS.map((shellId, idx) => {
            const shell = ORB_SHELL_REGISTRY[shellId];
            const unlocked = save.unlockedShells.includes(shellId);
            const equipped = save.selectedShell === shellId;
            const canUnlock = !unlocked && save.shards >= shell.unlockCost;

            return (
              <motion.div
                key={shellId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.24 }}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  equipped
                    ? 'bg-[#EEECE6] border-[#30343B]'
                    : 'bg-[#F7F6F2] border-[#DADDE0]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-13 h-13 rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] flex items-center justify-center shrink-0">
                    <OrbShellIcon shellId={shellId} size={40} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-[#30343B]">{shell.name}</h2>
                      <span className="font-mono text-xs text-[#8C929B] whitespace-nowrap">
                        {Math.round(shell.damageMult * 100)}% DMG · {shell.maxBounces} Bnc
                      </span>
                    </div>
                    <p className="text-xs text-[#8C929B] mt-0.5">{shell.tagline}</p>
                    <p className="text-xs text-[#30343B]/85 mt-2 leading-relaxed">{shell.description}</p>
                    <p className="text-xs text-[#3E6E99] mt-1.5">{shell.synergyTip}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#DADDE0]/80">
                  <span className="text-xs text-[#8C929B]">{shell.unlockConditionText}</span>

                  {equipped ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#367A5F] min-h-[40px] px-3">
                      <Check className="w-4 h-4" />
                      Equipped
                    </span>
                  ) : unlocked ? (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onSelectOrUnlock(shellId)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#30343B] text-[#F7F6F2] text-xs font-semibold hover:bg-[#414751] transition-colors whitespace-nowrap"
                    >
                      Equip Shell
                    </motion.button>
                  ) : (
                    <motion.button
                      whileTap={canUnlock ? { scale: 0.96 } : undefined}
                      disabled={!canUnlock}
                      onClick={() => onSelectOrUnlock(shellId)}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        canUnlock
                          ? 'bg-[#30343B] text-[#F7F6F2] hover:bg-[#414751]'
                          : 'bg-[#EEECE6] text-[#8C929B] cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock · {shell.unlockCost}
                    </motion.button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
