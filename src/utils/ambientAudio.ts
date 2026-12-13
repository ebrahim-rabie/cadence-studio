import type { SoundscapeId } from '../types';

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class AmbientAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeStopFns: Array<() => void> = [];
  private currentMode: SoundscapeId = 'off';
  private volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private stopActiveNodes(): void {
    for (const stop of this.activeStopFns) {
      try {
        stop();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeStopFns = [];
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public setSoundscape(mode: SoundscapeId, volume?: number): void {
    if (typeof volume === 'number') {
      this.volume = Math.max(0, Math.min(1, volume));
    }
    if (mode === this.currentMode && mode !== 'off') {
      this.setVolume(this.volume);
      return;
    }

    this.stopActiveNodes();
    this.currentMode = mode;

    if (mode === 'off') {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.masterGain.gain.setValueAtTime(this.volume, ctx.currentTime);

    if (mode === 'brown-noise') {
      this.startBrownNoise(ctx, this.masterGain);
    } else if (mode === 'rain') {
      this.startSoftRain(ctx, this.masterGain);
    } else if (mode === 'warm-drone') {
      this.startWarmDrone(ctx, this.masterGain);
    }
  }

  private startBrownNoise(ctx: AudioContext, destination: AudioNode): void {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.8;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;

    source.connect(filter);
    filter.connect(destination);
    source.start();

    this.activeStopFns.push(() => {
      source.stop();
      source.disconnect();
      filter.disconnect();
    });
  }

  private startSoftRain(ctx: AudioContext, destination: AudioNode): void {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1050;
    bandpass.Q.value = 0.65;

    source.connect(bandpass);
    bandpass.connect(destination);
    source.start();

    this.activeStopFns.push(() => {
      source.stop();
      source.disconnect();
      bandpass.disconnect();
    });
  }

  private startWarmDrone(ctx: AudioContext, destination: AudioNode): void {
    const freqs = [110, 164.81, 220.5];
    const padGain = ctx.createGain();
    padGain.gain.value = 0.22;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    padGain.connect(filter);
    filter.connect(destination);

    const oscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.connect(padGain);
      osc.start();
      return osc;
    });

    this.activeStopFns.push(() => {
      for (const osc of oscs) {
        osc.stop();
        osc.disconnect();
      }
      padGain.disconnect();
      filter.disconnect();
    });
  }

  public playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1174.66]; // C5, E5, G5, D6
    const now = ctx.currentTime;

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const startAt = now + index * 0.09;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.11, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 1.4);
    });
  }

  public dispose(): void {
    this.stopActiveNodes();
    this.currentMode = 'off';
  }
}

export const ambientAudio = new AmbientAudioController();
