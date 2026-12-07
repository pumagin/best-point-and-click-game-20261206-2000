// The Last Lamp — audio: tiny WebAudio tones and rain, generated in code.
// One file, one job: no audio files, no network, and sound can never break
// the game — every call is guarded, and nothing starts before a gesture.

/** A soft sound engine: rain noise, click blips, and the lamp's chime. */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.rainGain = null;
    this.muted = false;
  }

  /** Create the context (only after a user gesture) and start the rain. */
  ensure() {
    if (this.ctx !== null || this.muted) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.startRain();
    } catch {
      this.ctx = null;
    }
  }

  /** Looping filtered noise, quiet enough to sit under the game. */
  startRain() {
    try {
      const ctx = this.ctx;
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.rainGain = ctx.createGain();
      this.rainGain.gain.value = 0.045;
      source.connect(filter);
      filter.connect(this.rainGain);
      this.rainGain.connect(ctx.destination);
      source.start();
    } catch {
      // Rain is decoration; a failure here changes nothing.
    }
  }

  /** One short tone: frequency in Hz, seconds long, quiet. */
  blip(freq, seconds, volume) {
    if (this.ctx === null || this.muted) return;
    try {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // A missed blip is never worth an error.
    }
  }

  click() {
    this.blip(660, 0.07, 0.06);
  }

  success() {
    this.blip(523, 0.12, 0.08);
    setTimeout(() => this.blip(784, 0.18, 0.08), 90);
  }

  /** The lamp waking: a low bell, three notes up. */
  chime() {
    this.blip(392, 0.5, 0.09);
    setTimeout(() => this.blip(523, 0.5, 0.09), 140);
    setTimeout(() => this.blip(659, 0.8, 0.1), 280);
  }

  setMuted(muted) {
    this.muted = muted;
    try {
      if (this.rainGain) this.rainGain.gain.value = muted ? 0 : 0.045;
    } catch {
      // Muting is a best effort.
    }
  }
}
