// STARSHARD sound: every effect is synthesised live with WebAudio — no audio
// files, no network. A tiny step sequencer plays a bass-and-hat loop while the
// game runs; one-shots cover shooting, hits, catches, damage and game over.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.musicOn = false;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone({ frequency = 440, endFrequency = null, duration = 0.12, type = 'square', volume = 0.2, delay = 0 }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise({ duration = 0.2, volume = 0.25, lowpass = 1200, delay = 0 }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  shoot() { this.tone({ frequency: 720, endFrequency: 240, duration: 0.08, type: 'square', volume: 0.08 }); }
  hit() { this.noise({ duration: 0.12, volume: 0.2, lowpass: 2400 }); this.tone({ frequency: 320, endFrequency: 90, duration: 0.12, type: 'triangle', volume: 0.16 }); }
  catchShard(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    this.tone({ frequency: base, duration: 0.09, type: 'sine', volume: 0.2 });
    this.tone({ frequency: base * 1.5, duration: 0.12, type: 'sine', volume: 0.16, delay: 0.05 });
  }
  graze() { this.tone({ frequency: 1180, endFrequency: 1560, duration: 0.07, type: 'sine', volume: 0.12 }); }
  hurt() {
    this.noise({ duration: 0.35, volume: 0.3, lowpass: 900 });
    this.tone({ frequency: 220, endFrequency: 55, duration: 0.4, type: 'sawtooth', volume: 0.22 });
  }
  powerUp() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone({ frequency: f, duration: 0.1, type: 'triangle', volume: 0.16, delay: i * 0.06 }));
  }
  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => this.tone({ frequency: f, duration: 0.14, type: 'square', volume: 0.12, delay: i * 0.09 }));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone({ frequency: f, duration: 0.28, type: 'triangle', volume: 0.18, delay: i * 0.22 }));
  }

  startMusic() {
    if (!this.context || this.musicOn) return;
    this.musicOn = true;
    const bass = [55, 0, 65.4, 0, 49, 0, 58.3, 73.4];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) { this.step++; return; }
      const note = bass[this.step % bass.length];
      if (note) this.tone({ frequency: note, duration: 0.22, type: 'triangle', volume: 0.10 });
      if (this.step % 2 === 0) this.noise({ duration: 0.03, volume: 0.05, lowpass: 6000 });
      this.step++;
    }, 190);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
