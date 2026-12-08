export {};

export type CrazyGamesEnvironment = 'crazygames' | 'local' | 'disabled';

export interface CrazyGamesGameSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

export interface CrazyGamesGameModule {
  gameplayStart: () => void;
  gameplayStop: () => void;
  loadingStart?: () => void;
  loadingStop?: () => void;
  happytime?: () => Promise<void> | void;
  settings?: CrazyGamesGameSettings;
  addSettingsChangeListener?: (listener: (settings: CrazyGamesGameSettings) => void) => void;
  removeSettingsChangeListener?: (listener: (settings: CrazyGamesGameSettings) => void) => void;
}

export interface CrazyGamesDataModule {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear: () => void;
}

export interface CrazyGamesSDKv3 {
  environment?: CrazyGamesEnvironment;
  init: () => Promise<void>;
  game?: CrazyGamesGameModule;
  data?: CrazyGamesDataModule;
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDKv3;
    };
  }
}
