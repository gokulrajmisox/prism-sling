import type { CrazyGamesEnvironment, CrazyGamesGameSettings } from '../crazygames';

export type SdkStatus = CrazyGamesEnvironment | 'unavailable' | 'failed';

const IFRAME_BOOT_WAIT_MS = 8500;
const STANDALONE_BOOT_WAIT_MS = 800;

/**
 * Safe, non-blocking CrazyGames HTML5 SDK v3 wrapper.
 * - Awaits window.CrazyGames.SDK.init() without aborting slower platform handshakes.
 * - Keeps the game unblocked if SDK script is absent, offline, disabled, or slow.
 * - Defers & flushes loadingStop() / gameplayStart() if SDK finishes initializing after boot.
 * - Uses SDK.data with automatic localStorage fallback and honors platform muteAudio.
 */
class CrazyGamesServiceImpl {
  private initPromise: Promise<void> | null = null;
  private status: SdkStatus = 'unavailable';
  private dataDisabled = false;
  private gameplayActive = false;
  private gameplayStartSent = false;
  private loadingStarted = false;
  private loadingStopRequested = false;
  private loadingStopped = false;
  private platformMuted = false;
  private muteListeners = new Set<(muted: boolean) => void>();
  private readyListeners = new Set<() => void>();
  private settingsListenerAttached = false;

  private shouldLogDiagnostics(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const metaEnv = (import.meta as { env?: { DEV?: boolean } }).env;
      if (metaEnv?.DEV) return true;
      const host = window.location?.hostname ?? '';
      const href = window.location?.href ?? '';
      const ref = typeof document !== 'undefined' ? document.referrer : '';
      return (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        href.includes('sdk_debug=true') ||
        href.includes('/preview') ||
        ref.includes('/preview')
      );
    } catch {
      return false;
    }
  }

  private logDiag(message: string, details?: unknown): void {
    if (!this.shouldLogDiagnostics()) return;
    if (details !== undefined) {
      console.info(`[Prism Sling CG SDK] ${message}`, details);
    } else {
      console.info(`[Prism Sling CG SDK] ${message}`);
    }
  }

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.performInit();
    return this.initPromise;
  }

  /**
   * Waits briefly for SDK initialization during app startup so CrazyGames cloud save
   * is ready before initial render, without ever leaving the user stuck on a loading screen.
   */
  async waitForInitialBoot(): Promise<void> {
    const initTask = this.init();
    if (typeof window === 'undefined' || !window.CrazyGames?.SDK) {
      await initTask;
      return;
    }

    const host = window.location?.hostname ?? '';
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    const maxWaitMs =
      this.isEmbeddedIframe() || isLocalHost ? IFRAME_BOOT_WAIT_MS : STANDALONE_BOOT_WAIT_MS;

    let timerId: number | undefined;
    try {
      await Promise.race([
        initTask,
        new Promise<void>((resolve) => {
          timerId = window.setTimeout(() => {
            this.logDiag(
              `Boot wait (${maxWaitMs}ms) reached; continuing UI boot while SDK.init() completes in background.`
            );
            resolve();
          }, maxWaitMs);
        }),
      ]);
    } finally {
      if (timerId !== undefined) window.clearTimeout(timerId);
    }
  }

  private async performInit(): Promise<void> {
    if (typeof window === 'undefined') {
      this.status = 'unavailable';
      return;
    }

    const scriptTagPresent =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('script[src*="crazygames-sdk-v3.js"]'));
    const sdk = window.CrazyGames?.SDK;

    this.logDiag('SDK startup check', {
      sdkScriptTagPresent: scriptTagPresent,
      sdkObjectExists: Boolean(sdk),
      embeddedIframe: this.isEmbeddedIframe(),
    });

    if (!sdk || typeof sdk.init !== 'function') {
      this.status = 'unavailable';
      this.logDiag('SDK script not loaded or window.CrazyGames.SDK missing; using local fallback.');
      return;
    }

    try {
      await sdk.init();
      const env = sdk.environment;

      this.logDiag('SDK.init() succeeded', {
        environment: env,
      });

      if (env === 'disabled') {
        this.status = 'disabled';
        this.dataDisabled = true;
        return;
      }

      this.status = env === 'crazygames' ? 'crazygames' : 'local';

      // Sync initial platform settings (e.g. muteAudio) and subscribe to changes
      this.applySettings(sdk.game?.settings);
      if (!this.settingsListenerAttached && sdk.game?.addSettingsChangeListener) {
        try {
          sdk.game.addSettingsChangeListener((next) => this.applySettings(next));
          this.settingsListenerAttached = true;
        } catch {
          // Ignore listener registration errors
        }
      }

      if (!this.loadingStarted && sdk.game?.loadingStart) {
        try {
          sdk.game.loadingStart();
          this.loadingStarted = true;
          this.logDiag('loadingStart() triggered');
        } catch {
          // Ignore loading event errors
        }
      }

      if (this.loadingStopRequested && !this.loadingStopped && sdk.game?.loadingStop) {
        try {
          sdk.game.loadingStop();
          this.loadingStopped = true;
          this.logDiag('loadingStop() triggered (flushed after init)');
        } catch {
          // ignore
        }
      }

      // If gameplay already began while SDK.init() was finishing, emit gameplayStart immediately
      if (this.gameplayActive && !this.gameplayStartSent && sdk.game?.gameplayStart) {
        try {
          sdk.game.gameplayStart();
          this.gameplayStartSent = true;
          this.logDiag('gameplayStart() triggered (flushed after init)');
        } catch {
          // ignore
        }
      }

      for (const listener of this.readyListeners) {
        listener();
      }
    } catch (err) {
      this.status = 'failed';
      this.dataDisabled = true;
      this.logDiag('SDK.init() failed; falling back to local mode.', err);
    }
  }

  private applySettings(settings?: CrazyGamesGameSettings): void {
    const nextMuted = Boolean(settings?.muteAudio);
    if (nextMuted !== this.platformMuted) {
      this.platformMuted = nextMuted;
      for (const listener of this.muteListeners) {
        listener(nextMuted);
      }
    }
  }

  getStatus(): SdkStatus {
    return this.status;
  }

  isSdkActive(): boolean {
    return (
      typeof window !== 'undefined' &&
      (this.status === 'crazygames' || this.status === 'local') &&
      Boolean(window.CrazyGames?.SDK)
    );
  }

  isCrazyGamesHost(): boolean {
    return this.status === 'crazygames';
  }

  isEmbeddedIframe(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }

  isPlatformMuted(): boolean {
    return this.platformMuted;
  }

  onPlatformMuteChange(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    listener(this.platformMuted);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  onSdkReady(listener: () => void): () => void {
    this.readyListeners.add(listener);
    return () => {
      this.readyListeners.delete(listener);
    };
  }

  canUseDataModule(): boolean {
    return this.isSdkActive() && !this.dataDisabled && Boolean(window.CrazyGames?.SDK?.data);
  }

  getDataItem(key: string): string | null {
    if (typeof window === 'undefined') return null;

    if (this.canUseDataModule()) {
      try {
        return window.CrazyGames!.SDK!.data!.getItem(key);
      } catch {
        this.dataDisabled = true;
      }
    }

    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setDataItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;

    if (this.canUseDataModule()) {
      try {
        window.CrazyGames!.SDK!.data!.setItem(key, value);
        return;
      } catch (err) {
        const code = (err as { code?: string } | null)?.code;
        if (code === 'dataLimitExcedeed' || code === 'dataLimitExceeded') {
          return;
        }
        this.dataDisabled = true;
      }
    }

    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Gracefully ignore storage quota / privacy mode errors
    }
  }

  removeDataItem(key: string): void {
    if (typeof window === 'undefined') return;

    if (this.canUseDataModule()) {
      try {
        window.CrazyGames!.SDK!.data!.removeItem(key);
        return;
      } catch {
        this.dataDisabled = true;
      }
    }

    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }

  loadingStop(): void {
    this.loadingStopRequested = true;
    if (this.loadingStopped || !this.isSdkActive()) return;
    this.loadingStopped = true;
    try {
      window.CrazyGames?.SDK?.game?.loadingStop?.();
      this.logDiag('loadingStop() triggered');
    } catch {
      // ignore
    }
  }

  setGameplayActive(active: boolean): void {
    if (this.gameplayActive === active) return;
    this.gameplayActive = active;
    if (!this.isSdkActive()) return;

    try {
      const game = window.CrazyGames?.SDK?.game;
      if (!game) return;
      if (active) {
        game.gameplayStart();
        this.gameplayStartSent = true;
        this.logDiag('gameplayStart() triggered');
      } else {
        game.gameplayStop();
        this.gameplayStartSent = false;
        this.logDiag('gameplayStop() triggered');
      }
    } catch {
      // ignore
    }
  }

  happytime(): void {
    if (!this.isSdkActive()) return;
    try {
      const result = window.CrazyGames?.SDK?.game?.happytime?.();
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {});
      }
    } catch {
      // ignore
    }
  }
}

export const CrazyGamesService = new CrazyGamesServiceImpl();
