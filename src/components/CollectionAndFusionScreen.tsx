import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Layers, Plus } from 'lucide-react';
import { FUSION_RECIPES, FusionSystem } from '../game/FusionSystem';
import { ALL_PRISM_IDS, PRISM_CATEGORIES, PRISM_REGISTRY } from '../game/PrismRegistry';
import { PrismCategory, PrismId, SaveData } from '../game/types';
import { PrismIcon } from './PrismIcon';
import { AppView } from './TitleScreen';

interface CollectionAndFusionScreenProps {
  mode: 'codex' | 'fusion';
  save: SaveData;
  onBack: () => void;
  onNavigate: (view: AppView) => void;
}

export const CollectionAndFusionScreen: React.FC<CollectionAndFusionScreenProps> = ({
  mode,
  save,
  onBack,
  onNavigate,
}) => {
  const [category, setCategory] = useState<'all' | PrismCategory>('all');
  const [selectedPrism, setSelectedPrism] = useState<PrismId>('reflector');
  // Interactive Fusion Lab Simulator state
  const [slotA, setSlotA] = useState<PrismId>('reflector');
  const [slotB, setSlotB] = useState<PrismId>('flame');

  const filteredPrisms = ALL_PRISM_IDS.filter((id) =>
    category === 'all' ? true : PRISM_REGISTRY[id].category === category
  );

  const previewMatch = FusionSystem.checkCompatibility(
    { prismId: slotA, tier: 1 },
    { prismId: slotB, tier: 1 }
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -18 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 h-full w-full flex flex-col safe-top safe-bottom"
    >
      {/* Top Bar */}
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
              {mode === 'codex' ? 'Prism Collection' : 'Fusion Laboratory'}
            </h1>
            <p className="text-xs text-[#8C929B]">
              {mode === 'codex'
                ? `${save.discoveredPrisms.length}/24 optical crystals cataloged`
                : `${FUSION_RECIPES.length} cross-category recipes · Overclock Tier 1–3`}
            </p>
          </div>
        </div>

        {/* Seamless cross-screen flow: Collection <-> Fusion Lab -> Upgrades */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[#EEECE6] border border-[#DADDE0]">
            <button
              onClick={() => onNavigate('codex')}
              className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'codex'
                  ? 'bg-[#F7F6F2] text-[#30343B] shadow-xs'
                  : 'text-[#8C929B] hover:text-[#30343B]'
              }`}
            >
              Collection
            </button>
            <button
              onClick={() => onNavigate('fusion')}
              className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'fusion'
                  ? 'bg-[#F7F6F2] text-[#30343B] shadow-xs'
                  : 'text-[#8C929B] hover:text-[#30343B]'
              }`}
            >
              Fusion Lab
            </button>
          </div>

          <button
            onClick={() => onNavigate('upgrades')}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-xs font-medium text-[#30343B] hover:bg-[#EEECE6] transition-colors whitespace-nowrap"
          >
            <span>Upgrades</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-5 space-y-6">
          {mode === 'codex' ? (
            <>
              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setCategory('all')}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    category === 'all'
                      ? 'bg-[#30343B] text-[#F7F6F2]'
                      : 'bg-[#EEECE6] text-[#30343B] hover:bg-[#E5E2DA]'
                  }`}
                >
                  All 24
                </button>
                {PRISM_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      category === cat.id
                        ? 'bg-[#30343B] text-[#F7F6F2]'
                        : 'bg-[#EEECE6] text-[#30343B] hover:bg-[#E5E2DA]'
                    }`}
                  >
                    {cat.label} · {cat.shapeLabel}
                  </button>
                ))}
              </div>

              {/* Detail Spotlight for Selected Prism */}
              {(() => {
                const def = PRISM_REGISTRY[selectedPrism];
                const relatedRecipes = FUSION_RECIPES.filter(
                  (r) => r.inputA === selectedPrism || r.inputB === selectedPrism
                );
                return (
                  <motion.div
                    key={selectedPrism}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-2xl bg-[#EEECE6] border border-[#DADDE0] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] flex items-center justify-center shrink-0">
                      <PrismIcon prismId={selectedPrism} size={48} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h2 className="font-display text-lg font-semibold text-[#30343B]">{def.name}</h2>
                        <span className="text-xs text-[#8C929B] capitalize">
                          {def.category} · {def.rarity} · {def.rotatable ? 'Rotatable' : 'Omnidirectional'}
                        </span>
                      </div>
                      <p className="text-sm text-[#30343B]/85 mt-1 leading-relaxed">{def.detailDesc}</p>
                      {relatedRecipes.length > 0 && (
                        <div className="mt-2 text-xs text-[#8C929B]">
                          Fuses with:{' '}
                          {relatedRecipes.map((r, i) => {
                            const partner = r.inputA === selectedPrism ? r.inputB : r.inputA;
                            return (
                              <span key={r.id} className="text-[#30343B] font-medium">
                                {i > 0 ? ', ' : ''}
                                {PRISM_REGISTRY[partner].name} → {r.fusedName}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })()}

              {/* 24-Prism Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredPrisms.map((pid, idx) => {
                  const def = PRISM_REGISTRY[pid];
                  const isSelected = selectedPrism === pid;
                  const discovered = save.discoveredPrisms.includes(pid);
                  return (
                    <motion.button
                      key={pid}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.02, 0.25), duration: 0.22 }}
                      onClick={() => setSelectedPrism(pid)}
                      className={`text-left rounded-2xl p-3.5 border transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#EEECE6] border-[#30343B]'
                          : 'bg-[#F7F6F2] border-[#DADDE0] hover:bg-[#EEECE6]/70'
                      }`}
                    >
                      <PrismIcon prismId={pid} size={36} className="shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#30343B] truncate">{def.name}</div>
                        <div className="text-xs text-[#8C929B] leading-snug mt-0.5 line-clamp-2">
                          {def.shortDesc}
                        </div>
                        <div className="text-[11px] text-[#8C929B] mt-1.5">
                          {discovered ? 'Seen in run' : 'Available in draft'}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </>
          ) : (
            /* FUSION LABORATORY VIEW */
            <>
              {/* Interactive Fusion Preview Bench */}
              <div className="rounded-2xl bg-[#EEECE6] border border-[#DADDE0] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#30343B]">
                      Interactive Fusion Simulator
                    </h2>
                    <p className="text-xs text-[#8C929B]">
                      Test any two prisms to preview their cross-category hybrid or Overclock tier.
                    </p>
                  </div>
                  <Layers className="w-4 h-4 text-[#665299]" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                  <div className="md:col-span-3 flex items-center gap-2.5 bg-[#F7F6F2] border border-[#DADDE0] rounded-xl p-2.5">
                    <PrismIcon prismId={slotA} size={34} className="shrink-0" />
                    <select
                      aria-label="First prism"
                      value={slotA}
                      onChange={(e) => setSlotA(e.target.value as PrismId)}
                      className="w-full bg-transparent text-sm font-medium text-[#30343B] focus:outline-none"
                    >
                      {ALL_PRISM_IDS.map((id) => (
                        <option key={id} value={id}>
                          {PRISM_REGISTRY[id].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-1 flex justify-center text-[#8C929B]">
                    <Plus className="w-4 h-4" />
                  </div>

                  <div className="md:col-span-3 flex items-center gap-2.5 bg-[#F7F6F2] border border-[#DADDE0] rounded-xl p-2.5">
                    <PrismIcon prismId={slotB} size={34} className="shrink-0" />
                    <select
                      aria-label="Second prism"
                      value={slotB}
                      onChange={(e) => setSlotB(e.target.value as PrismId)}
                      className="w-full bg-transparent text-sm font-medium text-[#30343B] focus:outline-none"
                    >
                      {ALL_PRISM_IDS.map((id) => (
                        <option key={id} value={id}>
                          {PRISM_REGISTRY[id].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4 rounded-xl bg-[#F7F6F2] border border-[#DADDE0] p-3">
                    {previewMatch ? (
                      <div className="flex items-center gap-3">
                        <PrismIcon
                          prismId={previewMatch.resultBase}
                          size={38}
                          fusedColor={previewMatch.fusedMeta?.color}
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#30343B] truncate">
                            {previewMatch.resultName}
                          </div>
                          <div className="text-xs text-[#8C929B] leading-snug mt-0.5">
                            {previewMatch.description}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-[#8C929B] py-1">
                        Incompatible pair. Match a recipe below or pair two identical prisms to Overclock.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* All 14 Cross-Category Recipes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FUSION_RECIPES.map((recipe, idx) => {
                  const unlocked = save.discoveredRecipes.includes(recipe.id);
                  return (
                    <motion.button
                      key={recipe.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.025, duration: 0.22 }}
                      onClick={() => {
                        setSlotA(recipe.inputA);
                        setSlotB(recipe.inputB);
                      }}
                      className="text-left rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-4 hover:bg-[#EEECE6]/70 transition-colors flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PrismIcon prismId={recipe.inputA} size={28} />
                          <span className="text-xs text-[#8C929B]">+</span>
                          <PrismIcon prismId={recipe.inputB} size={28} />
                          <span className="text-xs text-[#8C929B]">→</span>
                          <PrismIcon prismId={recipe.resultBase} size={32} fusedColor={recipe.color} />
                        </div>
                        <span className="text-xs text-[#8C929B]">
                          {unlocked ? 'Crafted' : 'Blueprint'}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#30343B]">{recipe.fusedName}</div>
                        <div className="text-xs text-[#8C929B] mt-0.5">
                          {PRISM_REGISTRY[recipe.inputA].name} + {PRISM_REGISTRY[recipe.inputB].name}
                        </div>
                        <p className="text-xs text-[#30343B]/80 mt-1.5 leading-relaxed">{recipe.bonusDesc}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
};
