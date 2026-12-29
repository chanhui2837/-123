// Web Audio로 직접 합성하는 효과음과 배경음악 (외부 음원 사용 없음)
import type { UserSettings } from './api';

export type Sfx =
  | 'click'
  | 'hover'
  | 'roll'
  | 'land'
  | 'step'
  | 'buy'
  | 'coin'
  | 'pay'
  | 'bigpay'
  | 'build'
  | 'trade'
  | 'turn'
  | 'card'
  | 'bankrupt'
  | 'win'
  | 'lose'
  | 'error'
  | 'island'
  | 'rocket'
  | 'start'
  | 'jackpot'
  | 'firework'
  | 'emote'
  | 'alert'
  | 'whoosh';

class SoundEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxGain!: GainNode;
  bgmGain!: GainNode;
  settings: UserSettings = { master: 0.8, sfx: 0.8, bgm: 0.45, sfxOn: true, bgmOn: true, animSpeed: 1, showCustomPieces: true };
  bgmTimer: number | null = null;
  bgmTrack: 'lobby' | 'game' | 'tension' | null = null;
  bgmStep = 0;
  noiseBuf: AudioBuffer | null = null;

  /** 사용자 제스처 이후에 오디오를 연다 */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.bgmGain = this.ctx.createGain();
    this.sfxGain.connect(this.master);
    this.bgmGain.connect(this.master);
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 0.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.apply(this.settings);
    if (this.bgmTrack) this.startBgm(this.bgmTrack);
  }

  apply(s: UserSettings) {
    this.settings = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.master, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(s.sfxOn ? s.sfx : 0, t, 0.05);
    this.bgmGain.gain.setTargetAtTime(s.bgmOn ? s.bgm * 0.35 : 0, t, 0.2);
    if (s.bgmOn && this.bgmTrack && this.bgmTimer == null) this.startBgm(this.bgmTrack);
  }

  private tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; slide?: number; out?: GainNode; attack?: number } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = c.currentTime + (opts.at ?? 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, opts.slide), t0 + dur);
    const v = opts.vol ?? 0.3;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (opts.attack ?? 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(opts.out ?? this.sfxGain);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, opts: { at?: number; vol?: number; freq?: number; q?: number; type?: BiquadFilterType } = {}) {
    if (!this.ctx || !this.noiseBuf) return;
    const c = this.ctx;
    const t0 = c.currentTime + (opts.at ?? 0);
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = opts.type ?? 'bandpass';
    f.frequency.value = opts.freq ?? 1800;
    f.Q.value = opts.q ?? 1.2;
    const g = c.createGain();
    g.gain.setValueAtTime(opts.vol ?? 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }

  play(name: Sfx) {
    if (!this.ctx || !this.settings.sfxOn) return;
    switch (name) {
      case 'click':
        this.tone(880, 0.06, { type: 'triangle', vol: 0.18 });
        this.tone(1320, 0.05, { type: 'sine', vol: 0.08, at: 0.02 });
        break;
      case 'hover':
        this.tone(1500, 0.03, { type: 'sine', vol: 0.04 });
        break;
      case 'roll':
        for (let i = 0; i < 9; i++) this.noise(0.05, { at: i * 0.075 + Math.random() * 0.02, vol: 0.22, freq: 2200 + Math.random() * 1600, q: 3 });
        break;
      case 'land':
        this.tone(140, 0.18, { type: 'sine', vol: 0.45, slide: 70 });
        this.noise(0.08, { vol: 0.25, freq: 900, q: 1 });
        this.noise(0.06, { vol: 0.15, freq: 2600, q: 4, at: 0.09 });
        break;
      case 'step':
        this.tone(520 + Math.random() * 80, 0.07, { type: 'triangle', vol: 0.12, slide: 760 });
        break;
      case 'buy':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.2, at: i * 0.07 }));
        this.tone(2093, 0.4, { type: 'sine', vol: 0.06, at: 0.3 });
        break;
      case 'coin':
        this.tone(1318, 0.09, { type: 'square', vol: 0.08 });
        this.tone(1976, 0.3, { type: 'square', vol: 0.07, at: 0.08 });
        break;
      case 'pay':
        [660, 520, 400].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', vol: 0.16, at: i * 0.08 }));
        break;
      case 'bigpay':
        this.tone(220, 0.6, { type: 'sawtooth', vol: 0.15, slide: 90 });
        this.tone(330, 0.5, { type: 'square', vol: 0.06, slide: 120, at: 0.05 });
        this.noise(0.4, { vol: 0.2, freq: 400, q: 0.7, type: 'lowpass' });
        break;
      case 'build':
        for (let i = 0; i < 3; i++) {
          this.noise(0.05, { at: i * 0.13, vol: 0.3, freq: 1400, q: 2 });
          this.tone(300, 0.07, { type: 'square', vol: 0.08, at: i * 0.13 });
        }
        [784, 988, 1175].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.15, at: 0.42 + i * 0.06 }));
        break;
      case 'trade':
        this.tone(660, 0.15, { type: 'triangle', vol: 0.2 });
        this.tone(990, 0.3, { type: 'triangle', vol: 0.2, at: 0.12 });
        break;
      case 'turn':
        this.tone(587, 0.18, { type: 'sine', vol: 0.18 });
        this.tone(880, 0.3, { type: 'sine', vol: 0.15, at: 0.1 });
        break;
      case 'card':
        [1200, 1500, 1800, 2400].forEach((f, i) => this.tone(f, 0.18, { type: 'sine', vol: 0.09, at: i * 0.05 }));
        this.noise(0.4, { vol: 0.06, freq: 6000, q: 0.5, type: 'highpass' });
        break;
      case 'bankrupt':
        [392, 370, 349, 262].forEach((f, i) => this.tone(f, i === 3 ? 0.9 : 0.3, { type: 'sawtooth', vol: 0.12, at: i * 0.28 }));
        break;
      case 'win': {
        const seq = [523, 659, 784, 1047, 784, 1047, 1319];
        seq.forEach((f, i) => this.tone(f, i === seq.length - 1 ? 0.8 : 0.16, { type: 'square', vol: 0.09, at: i * 0.13 }));
        seq.forEach((f, i) => this.tone(f / 2, 0.16, { type: 'triangle', vol: 0.12, at: i * 0.13 }));
        break;
      }
      case 'lose':
        [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.15, at: i * 0.32, slide: f * 0.96 }));
        break;
      case 'error':
        this.tone(200, 0.15, { type: 'square', vol: 0.1 });
        this.tone(160, 0.2, { type: 'square', vol: 0.1, at: 0.1 });
        break;
      case 'island':
        [523, 440, 349].forEach((f, i) => this.tone(f, 0.3, { type: 'sine', vol: 0.15, at: i * 0.18 }));
        this.noise(0.9, { vol: 0.07, freq: 500, q: 0.4, type: 'lowpass', at: 0.1 });
        break;
      case 'rocket':
        this.noise(1.1, { vol: 0.25, freq: 300, q: 0.6, type: 'lowpass' });
        this.tone(200, 1.1, { type: 'sawtooth', vol: 0.06, slide: 1400 });
        break;
      case 'start':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.18, at: i * 0.12 }));
        break;
      case 'jackpot':
        // 묵직한 충격음 + 동전 쏟아지는 소리
        this.tone(110, 0.9, { type: 'sine', vol: 0.5, slide: 40 });
        this.noise(0.6, { vol: 0.3, freq: 250, q: 0.5, type: 'lowpass' });
        for (let i = 0; i < 14; i++) this.tone(1500 + Math.random() * 1200, 0.08, { type: 'square', vol: 0.05, at: 0.25 + i * 0.06 + Math.random() * 0.03 });
        break;
      case 'firework':
        this.tone(300, 0.5, { type: 'sine', vol: 0.08, slide: 1800 });
        this.noise(0.7, { vol: 0.35, freq: 3000, q: 0.4, at: 0.45, type: 'highpass' });
        this.noise(0.35, { vol: 0.25, freq: 600, q: 0.6, at: 0.45, type: 'lowpass' });
        [1568, 1976, 2349].forEach((f, i) => this.tone(f, 0.3, { type: 'sine', vol: 0.05, at: 0.6 + i * 0.09 }));
        break;
      case 'emote':
        this.tone(988, 0.08, { type: 'sine', vol: 0.12, slide: 1480 });
        break;
      case 'alert':
        [784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', vol: 0.18, at: i * 0.11 }));
        break;
      case 'whoosh':
        this.noise(0.5, { vol: 0.2, freq: 900, q: 0.8, type: 'bandpass' });
        break;
    }
  }

  // ---------------- 배경음악: 간단한 시퀀서 ----------------
  startBgm(track: 'lobby' | 'game' | 'tension') {
    if (this.bgmTrack === track && this.bgmTimer != null) return;
    this.bgmTrack = track;
    if (!this.ctx || !this.settings.bgmOn) return;
    this.stopBgm(false);
    this.bgmStep = 0;
    if (track === 'tension') return this.startTension();
    const bpm = track === 'lobby' ? 92 : 108;
    const stepDur = 60 / bpm / 2; // 8분음표
    const chords =
      track === 'lobby'
        ? [
            [261.6, 329.6, 392.0],
            [220.0, 261.6, 329.6],
            [174.6, 220.0, 261.6],
            [196.0, 246.9, 293.7],
          ]
        : [
            [293.7, 370.0, 440.0],
            [246.9, 293.7, 370.0],
            [196.0, 246.9, 293.7],
            [220.0, 277.2, 329.6],
          ];
    const melody =
      track === 'lobby'
        ? [784, 0, 659, 0, 587, 659, 0, 523, 659, 0, 523, 0, 440, 523, 0, 0, 698, 0, 659, 0, 523, 587, 0, 0, 587, 0, 494, 0, 523, 587, 659, 0]
        : [880, 740, 0, 880, 988, 0, 880, 740, 740, 587, 0, 740, 880, 0, 740, 587, 784, 0, 740, 659, 0, 587, 659, 0, 659, 740, 0, 880, 0, 740, 0, 0];
    const tick = () => {
      if (!this.ctx) return;
      const s = this.bgmStep++;
      const chord = chords[Math.floor(s / 8) % chords.length];
      if (s % 8 === 0) chord.forEach((f) => this.tone(f / 2, stepDur * 7.6, { type: 'sine', vol: 0.06, out: this.bgmGain, attack: 0.15 }));
      if (s % 2 === 0) this.tone(chord[0] / 4, stepDur * 0.9, { type: 'triangle', vol: 0.1, out: this.bgmGain });
      if (track === 'game' && s % 4 === 2) this.tone(chord[2], stepDur * 0.5, { type: 'triangle', vol: 0.035, out: this.bgmGain });
      const m = melody[s % melody.length];
      if (m) this.tone(m, stepDur * 1.6, { type: 'triangle', vol: 0.045, out: this.bgmGain, attack: 0.02 });
    };
    tick();
    this.bgmTimer = window.setInterval(tick, stepDur * 1000);
  }

  /** 막판·위기 때 긴장감 있는 단조 트랙 (빠른 베이스 + 심장 박동 같은 킥) */
  private startTension() {
    const stepDur = 60 / 132 / 2;
    const chords = [
      [220.0, 261.6, 329.6],
      [174.6, 220.0, 261.6],
      [196.0, 246.9, 293.7],
      [164.8, 207.7, 246.9],
    ];
    const melody = [659, 0, 0, 622, 659, 0, 784, 0, 698, 0, 659, 0, 587, 0, 523, 0, 523, 0, 587, 659, 0, 523, 494, 0, 440, 0, 0, 494, 523, 0, 415, 0];
    const tick = () => {
      if (!this.ctx) return;
      const s = this.bgmStep++;
      const chord = chords[Math.floor(s / 8) % chords.length];
      if (s % 8 === 0) chord.forEach((f) => this.tone(f / 2, stepDur * 7.6, { type: 'sawtooth', vol: 0.018, out: this.bgmGain, attack: 0.2 }));
      this.tone(chord[0] / 4, stepDur * 0.7, { type: 'triangle', vol: 0.11, out: this.bgmGain });
      if (s % 4 === 0) this.tone(70, 0.18, { type: 'sine', vol: 0.22, slide: 40, out: this.bgmGain });
      if (s % 4 === 1) this.tone(60, 0.14, { type: 'sine', vol: 0.12, slide: 38, out: this.bgmGain });
      const m = melody[s % melody.length];
      if (m) this.tone(m, stepDur * 1.4, { type: 'square', vol: 0.022, out: this.bgmGain, attack: 0.01 });
    };
    tick();
    this.bgmTimer = window.setInterval(tick, stepDur * 1000);
  }

  stopBgm(clearTrack = true) {
    if (this.bgmTimer != null) window.clearInterval(this.bgmTimer);
    this.bgmTimer = null;
    if (clearTrack) this.bgmTrack = null;
  }
}

export const sound = new SoundEngine();

// 첫 사용자 입력 시 오디오 잠금 해제
if (typeof window !== 'undefined') {
  const unlock = () => sound.unlock();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
}
