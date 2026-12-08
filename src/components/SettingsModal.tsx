import React, { useState } from 'react';
import { motion } from 'motion/react';
import { RotateCcw, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  platformMuted?: boolean;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  platformMuted = false,
  onUpdate,
  onReplayTutorial,
  onResetSave,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#30343B]/35 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] shadow-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#DADDE0] pb-3">
          <h2 id="settings-modal-title" className="font-display text-lg font-semibold text-[#30343B]">
            Settings
          </h2>
          <button
            onClick={onClose}
            aria-label="Close Settings"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#EEECE6] text-[#30343B] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Sound Toggle & Volume */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {settings.sfxEnabled && !platformMuted ? (
                  <Volume2 className="w-4 h-4 text-[#30343B]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#8C929B]" />
                )}
                <div>
                  <span className="text-sm font-medium text-[#30343B]">Sound Effects</span>
                  {platformMuted && (
                    <div className="text-[11px] text-[#8C929B]">Muted by CrazyGames</div>
                  )}
                </div>
              </div>
              <ToggleSwitch
                checked={settings.sfxEnabled && !platformMuted}
                disabled={platformMuted}
                onChange={(val) => {
                  if (!platformMuted) onUpdate({ sfxEnabled: val });
                }}
                label="Toggle sound effects"
              />
            </div>
            {settings.sfxEnabled && !platformMuted && (
              <div className="flex items-center gap-3 pl-6">
                <span className="text-xs text-[#8C929B]">Volume</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
                  className="flex-1 accent-[#30343B]"
                />
                <span className="font-mono text-xs text-[#30343B] w-9 text-right">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
            )}
          </div>

          <SettingRow
            title="Trajectory Assist"
            desc="Show bounce preview line while aiming"
            checked={settings.trajectoryAssist}
            onChange={(val) => onUpdate({ trajectoryAssist: val })}
          />

          <SettingRow
            title="Impact Screen Shake"
            desc="Subtle camera shake on heavy hits and bursts"
            checked={settings.screenShake}
            onChange={(val) => onUpdate({ screenShake: val })}
          />

          <SettingRow
            title="Reduced Motion"
            desc="Minimizes transitions, flash, and particle density"
            checked={settings.reducedMotion}
            onChange={(val) => onUpdate({ reducedMotion: val })}
          />
        </div>

        {/* Utility & Reset Actions */}
        <div className="pt-3 border-t border-[#DADDE0] space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                onReplayTutorial();
                onClose();
              }}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#DADDE0] bg-[#EEECE6] text-xs font-medium text-[#30343B] hover:bg-[#E5E2DA] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay Tutorial
            </button>
            <PWAInstallButton />
          </div>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full min-h-[44px] px-4 rounded-xl border border-[#DDAFBE] bg-[#F7F6F2] text-xs font-medium text-[#9C4A66] hover:bg-[#F2DBE3]/40 inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Local Progression
            </button>
          ) : (
            <div className="rounded-xl border border-[#DDAFBE] bg-[#F2DBE3]/35 p-3 space-y-2">
              <p className="text-xs text-[#30343B] font-medium">
                Erase all Shards, upgrades, unlocked shells, and daily records?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[40px] rounded-lg bg-[#F7F6F2] border border-[#DADDE0] text-xs font-medium text-[#30343B]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 min-h-[40px] rounded-lg bg-[#9C4A66] text-xs font-semibold text-[#F7F6F2]"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const SettingRow: React.FC<{
  title: string;
  desc: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ title, desc, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <div>
      <div className="text-sm font-medium text-[#30343B]">{title}</div>
      <div className="text-xs text-[#8C929B]">{desc}</div>
    </div>
    <ToggleSwitch checked={checked} onChange={onChange} label={title} />
  </div>
);

const ToggleSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  onChange: (val: boolean) => void;
  label: string;
}> = ({ checked, disabled = false, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
      disabled ? 'bg-[#DADDE0] opacity-60 cursor-not-allowed' : checked ? 'bg-[#30343B]' : 'bg-[#DADDE0]'
    }`}
  >
    <motion.span
      layout
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`w-5 h-5 rounded-full bg-[#F7F6F2] shadow-xs ${checked ? 'ml-auto' : ''}`}
    />
  </button>
);
