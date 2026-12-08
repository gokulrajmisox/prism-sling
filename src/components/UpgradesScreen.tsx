import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Coins,
  Flame,
  Gem,
  Grid2x2,
  Heart,
  Layers,
  Merge,
  MoveUp,
  Shield,
  ShieldPlus,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import { UPGRADE_CATEGORIES, UpgradeSystem } from '../game/UpgradeSystem';
import { PermanentUpgradeId, SaveData, UpgradeCategory } from '../game/types';
import { AnimatedNumber } from './AnimatedNumber';
import { EASE_PRISM, screenSlideVariants } from './motionPresets';

interface UpgradesScreenProps {
  save: SaveData;
  onPurchase: (id: PermanentUpgradeId) => void;
  onBack: () => void;
}

function renderUpgradeIcon(iconName: string, color: string) {
  const props = { className: 'w-4 h-4', style: { color } };
  switch (iconName) {
    case 'zap':
      return <Zap {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'arrow-up-right':
      return <ArrowUpRight {...props} />;
    case 'wind':
      return <Wind {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'snowflake':
      return <Snowflake {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'shield-plus':
      return <ShieldPlus {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'move-up':
      return <MoveUp {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'gem':
      return <Gem {...props} />;
    case 'trending-up':
      return <TrendingUp {...props} />;
    case 'grid':
      return <Grid2x2 {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'merge':
      return <Merge {...props} />;
    case 'coins':
      return <Coins {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

export const UpgradesScreen: React.FC<UpgradesScreenProps> = ({ save, onPurchase, onBack }) => {
  const [activeCategory, setActiveCategory] = useState<UpgradeCategory>('offensive');
  const [justPurchased, setJustPurchased] = useState<PermanentUpgradeId | null>(null);

  const categoryDef = UPGRADE_CATEGORIES.find((c) => c.id === activeCategory) || UPGRADE_CATEGORIES[0];
  const upgrades = UpgradeSystem.getByCategory(activeCategory);

  const handleBuy = (id: PermanentUpgradeId) => {
    onPurchase(id);
    setJustPurchased(id);
    window.setTimeout(() => {
      setJustPurchased((curr) => (curr === id ? null : curr));
    }, 480);
  };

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
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] hover:bg-[#EEECE6] active:scale-[0.97] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#30343B] leading-tight">
              Permanent Upgrades
            </h1>
            <p className="text-xs text-[#8C929B]">
              18 persistent upgrades across Offensive, Defensive &amp; Utility trees.
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-[#8C929B]">Prism Shards</div>
          <AnimatedNumber value={save.shards} className="font-mono text-base font-bold text-[#30343B]" />
        </div>
      </header>

      {/* Clean Category Tab Strip */}
      <div className="shrink-0 max-w-5xl w-full mx-auto px-4 sm:px-8 pt-3.5 pb-2">
        <div className="grid grid-cols-3 gap-2">
          {UPGRADE_CATEGORIES.map((cat) => {
            const list = UpgradeSystem.getByCategory(cat.id);
            const affordableCount = list.filter((u) => {
              const lvl = save.upgrades[u.id] || 0;
              return lvl < u.maxLevel && save.shards >= UpgradeSystem.getCost(u, lvl);
            }).length;
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-[#EEECE6] border-[#30343B] text-[#30343B]'
                    : 'bg-[#F7F6F2] border-[#DADDE0] text-[#8C929B] hover:bg-[#EEECE6]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-sm font-semibold text-[#30343B]">{cat.label}</span>
                  {affordableCount > 0 && (
                    <span
                      className="font-mono text-[11px] font-bold tabular-nums"
                      style={{ color: cat.ink }}
                    >
                      +{affordableCount}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#8C929B] truncate hidden sm:block mt-0.5">
                  {cat.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_PRISM }}
            className="max-w-5xl mx-auto px-4 sm:px-8 py-4 grid grid-cols-1 md:grid-cols-2 gap-3.5"
          >
            {upgrades.map((def, idx) => {
              const level = save.upgrades[def.id] || 0;
              const maxed = level >= def.maxLevel;
              const cost = UpgradeSystem.getCost(def, level);
              const canAfford = !maxed && save.shards >= cost;
              const isHighlighted = justPurchased === def.id;

              return (
                <motion.div
                  key={def.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: isHighlighted ? [1, 1.02, 1] : 1,
                  }}
                  transition={{ delay: idx * 0.025, duration: 0.24, ease: EASE_PRISM }}
                  className={`rounded-2xl bg-[#F7F6F2] border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isHighlighted ? 'border-[#367A5F] bg-[#B7DCCB]/15' : 'border-[#DADDE0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                        style={{ backgroundColor: `${categoryDef.pastel}44` }}
                      >
                        {renderUpgradeIcon(def.iconName, categoryDef.ink)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-semibold text-[#30343B] leading-tight">
                          {def.name}
                        </h2>
                        <p className="text-xs text-[#8C929B] mt-0.5 leading-relaxed">{def.description}</p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#8C929B] whitespace-nowrap shrink-0 tabular-nums">
                      Lv {level}/{def.maxLevel}
                    </span>
                  </div>

                  {/* Segmented Level Progress Bar */}
                  <div className="flex gap-1.5">
                    {Array.from({ length: def.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className="h-1.5 flex-1 rounded-full transition-colors duration-300"
                        style={{
                          backgroundColor: i < level ? categoryDef.ink : '#DADDE0',
                        }}
                      />
                    ))}
                  </div>

                  {/* Stat Preview & Purchase Button */}
                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="text-xs tabular-nums">
                      <span className="font-medium text-[#30343B]">{def.formatValue(level)}</span>
                      {!maxed && (
                        <span className="text-[#8C929B]"> → {def.formatValue(level + 1)}</span>
                      )}
                    </div>

                    {maxed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#367A5F] min-h-[40px] px-3">
                        <Check className="w-3.5 h-3.5" />
                        Maxed
                      </span>
                    ) : (
                      <motion.button
                        whileTap={canAfford ? { scale: 0.95 } : undefined}
                        disabled={!canAfford}
                        onClick={() => handleBuy(def.id)}
                        className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                          canAfford
                            ? 'bg-[#30343B] text-[#F7F6F2] hover:bg-[#414751]'
                            : 'bg-[#EEECE6] text-[#8C929B] cursor-not-allowed'
                        }`}
                      >
                        Upgrade · {cost}
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
