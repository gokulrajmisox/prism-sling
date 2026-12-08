import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { CollectionAndFusionScreen } from './components/CollectionAndFusionScreen';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShellsScreen } from './components/ShellsScreen';
import { StatisticsScreen } from './components/StatisticsScreen';
import { AppView, TitleScreen } from './components/TitleScreen';
import { UpgradesScreen } from './components/UpgradesScreen';
import { CrazyGamesService } from './game/CrazyGamesService';
import { GameManager } from './game/GameManager';
import { SaveSystem } from './game/SaveSystem';
import {
  GameSettings,
  GameSnapshot,
  OrbShellId,
  PermanentUpgradeId,
  SaveData,
  SavedRunState,
} from './game/types';

export default function App() {
  const manager = useMemo(() => new GameManager(), []);
  const [view, setView] = useState<AppView>('menu');
  const [save, setSave] = useState<SaveData>(() => SaveSystem.load());
  const [savedRun, setSavedRun] = useState<SavedRunState | null>(() => SaveSystem.loadActiveRun());
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => manager.getSnapshot());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [platformMuted, setPlatformMuted] = useState(() => CrazyGamesService.isPlatformMuted());

  // Notify CrazyGames SDK that initial UI is interactive & clean up manager on unmount
  useEffect(() => {
    CrazyGamesService.loadingStop();
    const unsubMute = CrazyGamesService.onPlatformMuteChange(setPlatformMuted);
    const unsubReady = CrazyGamesService.onSdkReady(() => {
      if (manager.getSnapshot().phase === 'MENU') {
        setSave({ ...SaveSystem.reload() });
        setSavedRun(SaveSystem.loadActiveRun());
        manager.syncSettings();
      }
    });
    return () => {
      unsubMute();
      unsubReady();
      CrazyGamesService.setGameplayActive(false);
      manager.dispose();
    };
  }, [manager]);

  // Pause audio when tab/iframe loses visibility
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        manager.audio.suspend();
        manager.cancelAim();
      } else {
        manager.audio.resumeIfActive();
      }
    };
    const onPageHide = () => {
      CrazyGamesService.setGameplayActive(false);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [manager]);

  // Track CrazyGames gameplayStart / gameplayStop accurately
  useEffect(() => {
    const isPlayablePhase =
      snapshot.phase === 'BUILD' ||
      snapshot.phase === 'AIMING' ||
      snapshot.phase === 'SIMULATING' ||
      snapshot.phase === 'ENEMY_TURN' ||
      snapshot.phase === 'LEVEL_UP' ||
      snapshot.phase === 'WAVE_REWARD';
    CrazyGamesService.setGameplayActive(view === 'game' && isPlayablePhase && !settingsOpen);
  }, [view, snapshot.phase, settingsOpen]);

  useEffect(() => {
    const unsub = manager.subscribe((next) => {
      setSnapshot(next);
      if (next.phase === 'VICTORY' || next.phase === 'GAME_OVER' || next.phase === 'WAVE_REWARD') {
        setSave({ ...SaveSystem.load() });
        setSavedRun(SaveSystem.loadActiveRun());
      }
    });
    return unsub;
  }, [manager]);

  // Desktop keyboard shortcuts for crisp accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (view !== 'game') return;
      if (e.key === 'Escape') {
        if (snapshot.phase === 'PAUSED') manager.resume();
        else if (snapshot.phase !== 'LEVEL_UP' && snapshot.phase !== 'WAVE_REWARD') manager.pause();
      } else if ((e.key === 'r' || e.key === 'R') && snapshot.phase === 'BUILD') {
        manager.rotateSelectedPrism();
      } else if (e.key === ' ' && snapshot.phase === 'SIMULATING') {
        e.preventDefault();
        manager.toggleSpeed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, snapshot.phase, settingsOpen, manager]);

  const handleStartCampaign = () => {
    manager.startCampaign();
    setSavedRun(SaveSystem.loadActiveRun());
    setView('game');
  };

  const handleContinueRun = () => {
    const ok = manager.continueSavedRun();
    if (ok) {
      setView('game');
    } else {
      handleStartCampaign();
    }
  };

  const handleStartDaily = (dateKey: string) => {
    manager.startDailyChallenge(dateKey);
    setSavedRun(SaveSystem.loadActiveRun());
    setView('game');
  };

  const handlePurchaseUpgrade = (id: PermanentUpgradeId) => {
    const res = SaveSystem.purchaseUpgrade(id);
    if (res.ok) {
      manager.audio.playPurchase();
      setSave({ ...res.data });
    }
  };

  const handleSelectOrUnlockShell = (shellId: OrbShellId) => {
    const res = SaveSystem.unlockOrSelectShell(shellId);
    if (res.ok) {
      if (res.action === 'unlocked') manager.audio.playFusion();
      else manager.audio.playUiClick();
      setSave({ ...res.data });
    }
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    const updated = SaveSystem.updateSettings(partial);
    setSave({ ...updated });
    manager.syncSettings();
  };

  const handleResetSave = () => {
    const fresh = SaveSystem.reset();
    setSave({ ...fresh });
    setSavedRun(null);
    manager.syncSettings();
  };

  const handleReturnToMenu = () => {
    setSave({ ...SaveSystem.load() });
    setSavedRun(SaveSystem.loadActiveRun());
    setView('menu');
  };

  return (
    <MotionConfig reducedMotion={save.settings.reducedMotion ? 'always' : 'user'}>
      <div className="relative h-full w-full overflow-hidden bg-[#F7F6F2] text-[#30343B]">
        <AmbientBackdrop activeScreen={view} reducedMotion={save.settings.reducedMotion} />

        <AnimatePresence mode="wait">
          {view === 'menu' && (
            <TitleScreen
              key="menu"
              save={save}
              savedRun={savedRun}
              onStartCampaign={handleStartCampaign}
              onContinueRun={handleContinueRun}
              onNavigate={(target) => {
                manager.audio.playUiClick();
                setSave({ ...SaveSystem.load() });
                setSavedRun(SaveSystem.loadActiveRun());
                setView(target);
              }}
              onOpenSettings={() => {
                manager.audio.playUiClick();
                setSettingsOpen(true);
              }}
              onPrismChime={(idx) => {
                manager.audio.unlock();
                manager.audio.playPrismHit(idx + 1, idx < 3 ? 'directional' : 'damage');
              }}
            />
          )}

          {view === 'game' && (
            <GameplayScreen
              key="game"
              manager={manager}
              snapshot={snapshot}
              onOpenSettings={() => setSettingsOpen(true)}
              onReturnToMenu={handleReturnToMenu}
            />
          )}

          {(view === 'codex' || view === 'fusion') && (
            <CollectionAndFusionScreen
              key={view}
              mode={view}
              save={save}
              onBack={handleReturnToMenu}
              onNavigate={(target) => {
                manager.audio.playUiClick();
                setView(target);
              }}
            />
          )}

          {view === 'upgrades' && (
            <UpgradesScreen
              key="upgrades"
              save={save}
              onPurchase={handlePurchaseUpgrade}
              onBack={handleReturnToMenu}
            />
          )}

          {view === 'shells' && (
            <ShellsScreen
              key="shells"
              save={save}
              onSelectOrUnlock={handleSelectOrUnlockShell}
              onBack={handleReturnToMenu}
            />
          )}

          {view === 'daily' && (
            <DailyChallengeScreen
              key="daily"
              save={save}
              onStartDaily={handleStartDaily}
              onBack={handleReturnToMenu}
            />
          )}

          {view === 'stats' && (
            <StatisticsScreen
              key="stats"
              save={save}
              onBack={handleReturnToMenu}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {settingsOpen && (
            <SettingsModal
              settings={save.settings}
              platformMuted={platformMuted}
              onUpdate={handleUpdateSettings}
              onReplayTutorial={() => {
                manager.replayTutorial();
                setSave({ ...SaveSystem.load() });
              }}
              onResetSave={handleResetSave}
              onClose={() => setSettingsOpen(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
