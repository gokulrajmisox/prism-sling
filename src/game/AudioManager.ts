import { ORB_SHELL_REGISTRY } from './OrbShellRegistry';
import { OrbShellId } from './types';

/**
 * Pure procedural Web Audio API synthesizer for Prism Sling.
 * Zero audio asset downloads, instant response, mobile unlock-safe.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private platformMuted = false;
  private volume = 0.7;

  setConfig(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  setPlatformMuted(muted: boolean): void {
    this.platformMuted = muted;
    if (muted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!muted && this.enabled && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeIfActive(): void {
    if (!this.platformMuted && this.enabled && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  unlock(): void {
    if (typeof window === 'undefined' || this.platformMuted) return;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(params: {
    freq: number;
    endFreq?: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
  }): void {
    if (!this.enabled || this.platformMuted || this.volume <= 0.01) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + (params.delay || 0);
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = params.type || 'sine';
    osc.frequency.setValueAtTime(params.freq, now);
    if (params.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, params.endFreq), now + params.duration);
    }

    const peak = (params.gain ?? 0.16) * this.volume;
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(peak, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + params.duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + params.duration + 0.02);
  }

  playLaunch(shellId: OrbShellId, powerRatio: number): void {
    const shell = ORB_SHELL_REGISTRY[shellId];
    const base = shell.pitchBase * (0.85 + powerRatio * 0.35);
    this.playTone({ freq: base * 0.7, endFreq: base * 1.45, duration: 0.14, type: 'triangle', gain: 0.22 });
    this.playTone({ freq: base * 1.5, endFreq: base * 2.1, duration: 0.09, type: 'sine', gain: 0.1, delay: 0.02 });
  }

  playWallBounce(): void {
    this.playTone({ freq: 210, endFreq: 140, duration: 0.06, type: 'triangle', gain: 0.1 });
  }

  playPrismHit(combo: number, category: string): void {
    // Pentatonic crystalline chime rising cleanly with combo
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(pentatonic.length - 1, combo % pentatonic.length);
    const octave = combo >= 8 ? 1.25 : 1.0;
    const freq = pentatonic[idx] * octave;
    const wave: OscillatorType = category === 'damage' ? 'sawtooth' : category === 'advanced' ? 'triangle' : 'sine';
    this.playTone({ freq, endFreq: freq * 1.06, duration: 0.14, type: wave, gain: category === 'damage' ? 0.1 : 0.16 });
    this.playTone({ freq: freq * 1.5, duration: 0.09, type: 'sine', gain: 0.07, delay: 0.02 });
  }

  playEnemyHit(isCrit: boolean): void {
    if (isCrit) {
      this.playTone({ freq: 620, endFreq: 980, duration: 0.12, type: 'triangle', gain: 0.22 });
      this.playTone({ freq: 240, endFreq: 90, duration: 0.11, type: 'sawtooth', gain: 0.14 });
    } else {
      this.playTone({ freq: 300, endFreq: 160, duration: 0.07, type: 'square', gain: 0.09 });
    }
  }

  playEnemyKill(isBoss = false): void {
    if (isBoss) {
      this.playTone({ freq: 180, endFreq: 55, duration: 0.45, type: 'sawtooth', gain: 0.26 });
      this.playTone({ freq: 523, duration: 0.25, type: 'triangle', gain: 0.18, delay: 0.15 });
      this.playTone({ freq: 659, duration: 0.25, type: 'triangle', gain: 0.18, delay: 0.28 });
      this.playTone({ freq: 784, duration: 0.4, type: 'sine', gain: 0.22, delay: 0.4 });
    } else {
      this.playTone({ freq: 420, endFreq: 740, duration: 0.11, type: 'triangle', gain: 0.15 });
    }
  }

  playExplosion(): void {
    this.playTone({ freq: 165, endFreq: 42, duration: 0.24, type: 'sawtooth', gain: 0.22 });
    this.playTone({ freq: 95, endFreq: 35, duration: 0.26, type: 'triangle', gain: 0.2 });
  }

  playFusion(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => {
      this.playTone({ freq: n, duration: 0.22, type: 'triangle', gain: 0.15, delay: i * 0.055 });
    });
  }

  playPlacePrism(): void {
    this.playTone({ freq: 380, endFreq: 540, duration: 0.07, type: 'sine', gain: 0.14 });
  }

  playRotatePrism(): void {
    this.playTone({ freq: 520, endFreq: 640, duration: 0.05, type: 'triangle', gain: 0.1 });
  }

  playCoreDamage(): void {
    this.playTone({ freq: 150, endFreq: 58, duration: 0.25, type: 'sawtooth', gain: 0.26 });
  }

  playWaveClear(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone({ freq, duration: 0.24, type: 'triangle', gain: 0.15, delay: i * 0.08 });
    });
  }

  playBossWarning(): void {
    this.playTone({ freq: 130, endFreq: 110, duration: 0.35, type: 'sawtooth', gain: 0.2 });
    this.playTone({ freq: 130, endFreq: 98, duration: 0.4, type: 'sawtooth', gain: 0.2, delay: 0.38 });
  }

  playUiClick(): void {
    this.playTone({ freq: 620, endFreq: 740, duration: 0.04, type: 'sine', gain: 0.08 });
  }

  playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      this.playTone({ freq, duration: 0.24, type: 'triangle', gain: 0.14, delay: i * 0.055 });
    });
  }

  playShardCollect(): void {
    this.playTone({ freq: 880, endFreq: 1174.66, duration: 0.09, type: 'sine', gain: 0.1 });
  }

  playPurchase(): void {
    this.playTone({ freq: 587.33, endFreq: 880, duration: 0.11, type: 'triangle', gain: 0.14 });
    this.playTone({ freq: 880, endFreq: 1174.66, duration: 0.13, type: 'sine', gain: 0.11, delay: 0.06 });
  }
}
