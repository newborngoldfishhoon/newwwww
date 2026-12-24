// Centralized Web Audio API engine. Never auto-plays before user gesture.

class ChristmasAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.unlocked = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.85;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  canPlay() {
    return this.unlocked && !this.muted && this.ensureContext() !== null;
  }

  playTick(isTock = false) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTock ? 980 : 1240, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
    filter.type = 'bandpass';
    filter.frequency.value = isTock ? 1400 : 1850;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playChime(chimeIndex = 1) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Deep Westminster-style warm midnight bell harmonics
    const baseFreqs = [293.66, 329.63, 369.99, 246.94];
    const base = chimeIndex === 12 ? 293.66 : baseFreqs[(chimeIndex - 1) % baseFreqs.length];
    const partials = [
      { ratio: 0.5, amp: 0.14, dur: 2.8 },
      { ratio: 1.0, amp: 0.18, dur: 2.6 },
      { ratio: 2.0, amp: 0.08, dur: 1.9 },
      { ratio: 2.4, amp: 0.05, dur: 1.4 },
      { ratio: 3.0, amp: 0.035, dur: 1.1 },
    ];
    partials.forEach(({ ratio, amp, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp * (chimeIndex === 12 ? 1.15 : 1), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  playSleighBells() {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bellFreqs = [2637, 3136, 3520, 4186, 4698];
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.11;
      bellFreqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + (i % 2) * 35 + idx * 12, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.016, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  playSnowFootsteps(steps = 4) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (let i = 0; i < steps; i++) {
      const t = now + i * 0.48;
      const proximity = 0.45 + (i / Math.max(1, steps - 1)) * 0.55;

      // Crunchy snow noise burst
      const dur = 0.19;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let s = 0; s < data.length; s++) {
        const env = Math.sin((s / data.length) * Math.PI);
        data[s] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.Q.value = 0.9;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11 * proximity, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(t);

      // Soft boot thud + gentle sleigh bell jingle per step
      this.playTone(92, 0.12, 0.07 * proximity, 'sine', i * 0.48);
      this.playTone(2960 + (i % 2) * 180, 0.22, 0.014 * proximity, 'sine', i * 0.48 + 0.03);
    }
  }

  playDoorKnock(knocks = 3) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const offsets = knocks === 3 ? [0, 0.26, 0.52] : Array.from({ length: knocks }, (_, i) => i * 0.26);

    offsets.forEach((off) => {
      const t = now + off;

      // Resonant oak door body thud
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(145, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(64, t + 0.11);
      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.linearRampToValueAtTime(0.32, t + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(this.masterGain);
      bodyOsc.start(t);
      bodyOsc.stop(t + 0.18);

      // Wood panel cavity knock transient
      const knockDur = 0.07;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * knockDur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 540;
      filter.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + knockDur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(t);
    });
  }

  playGiftOpen() {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  playWaxBreak() {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Crisp wax snap
    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Gentle paper unfold shimmer
    this.playTone(587.33, 0.85, 0.045, 'sine', 0.12);
    this.playTone(880, 1.1, 0.035, 'sine', 0.22);
  }

  playTone(freq, duration = 0.4, volume = 0.08, type = 'sine', delay = 0) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  playWoodMove(isCapture = false) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isCapture ? 210 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playCubeTurn() {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playHorrorCue(type = 'creak') {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (type === 'creak') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(138, now + 0.25);
      osc.frequency.linearRampToValueAtTime(76, now + 0.55);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.65);
    } else if (type === 'clue') {
      [523.25, 622.25, 783.99].forEach((f, i) => this.playTone(f, 0.9, 0.05, 'sine', i * 0.12));
    } else if (type === 'heartbeat') {
      this.playTone(58, 0.14, 0.24, 'sine', 0);
      this.playTone(48, 0.18, 0.18, 'sine', 0.16);
    } else if (type === 'thunder') {
      const dur = 1.4;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } else if (type === 'sting') {
      // Non-graphic dramatic suspense chord sting
      [146.83, 155.56, 220.0, 311.13].forEach((f) => this.playTone(f, 1.1, 0.075, 'sawtooth', 0));
    } else if (type === 'slam') {
      this.playTone(75, 0.28, 0.3, 'triangle', 0);
      this.playTone(42, 0.35, 0.26, 'sine', 0.02);
    } else if (type === 'flash') {
      [880, 1174.66, 1567.98].forEach((f, i) => this.playTone(f, 0.45, 0.07, 'triangle', i * 0.04));
    } else if (type === 'jumpscare') {
      // Piercing horror screech + distorted white-noise gasp + sub-bass slam
      [185, 196, 370, 523.25, 740, 1046.5].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 1.18, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.65);
        g.gain.setValueAtTime(0.085, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.75);
      });
      const nDur = 0.55;
      const nBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * nDur), ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.16));
      }
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = nBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1900;
      const nG = ctx.createGain();
      nG.gain.setValueAtTime(0.28, now);
      nG.gain.exponentialRampToValueAtTime(0.001, now + nDur);
      nSrc.connect(bp);
      bp.connect(nG);
      nG.connect(this.masterGain);
      nSrc.start(now);
      this.playTone(46, 0.7, 0.42, 'sine', 0);
    } else if (type === 'musicbox') {
      // Eerie antique music box lullaby notes
      const notes = [659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440];
      notes.forEach((f, i) => this.playTone(f, 0.55, 0.06, 'sine', i * 0.36));
    } else if (type === 'unlock') {
      this.playTone(320, 0.1, 0.12, 'triangle', 0);
      this.playTone(480, 0.14, 0.12, 'triangle', 0.09);
      this.playTone(720, 0.28, 0.09, 'sine', 0.18);
    } else if (type === 'warmth') {
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => this.playTone(f, 1.6, 0.065, 'triangle', i * 0.1));
    } else if (type === 'bats') {
      // Rapid leathery wing flaps + high-pitched bat screeches
      for (let i = 0; i < 8; i++) {
        const delay = i * 0.065 + Math.random() * 0.03;
        const chirpStart = 2600 + Math.random() * 1400;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chirpStart, now + delay);
        osc.frequency.exponentialRampToValueAtTime(1150, now + delay + 0.09);
        g.gain.setValueAtTime(0.055, now + delay);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.1);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + delay);
        osc.stop(now + delay + 0.11);
      }
      const fDur = 0.75;
      const fBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * fDur), ctx.sampleRate);
      const ch = fBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const flapEnv = Math.pow(Math.sin((i / ctx.sampleRate) * 28 * Math.PI), 2);
        ch[i] = (Math.random() * 2 - 1) * flapEnv * Math.exp(-i / (ctx.sampleRate * 0.45));
      }
      const fSrc = ctx.createBufferSource();
      fSrc.buffer = fBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 620;
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.24, now);
      fg.gain.exponentialRampToValueAtTime(0.001, now + fDur);
      fSrc.connect(bp);
      bp.connect(fg);
      fg.connect(this.masterGain);
      fSrc.start(now);
    } else if (type === 'whisper') {
      // Breathy eerie whisper + cold spectral sub-drone
      const wDur = 0.9;
      const wBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * wDur), ctx.sampleRate);
      const ch = wBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        const t = i / ctx.sampleRate;
        const env = Math.sin((t / wDur) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.65;
      }
      const wSrc = ctx.createBufferSource();
      wSrc.buffer = wBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.linearRampToValueAtTime(2200, now + 0.45);
      bp.frequency.linearRampToValueAtTime(900, now + 0.9);
      bp.Q.value = 3.2;
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.14, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + wDur);
      wSrc.connect(bp);
      bp.connect(wg);
      wg.connect(this.masterGain);
      wSrc.start(now);
      this.playTone(62, 0.85, 0.08, 'sine', 0);
    } else if (type === 'crate') {
      // Heavy wooden crate lid slam + rattling dry bones
      this.playTone(86, 0.24, 0.34, 'sawtooth', 0);
      this.playTone(54, 0.3, 0.28, 'sine', 0.03);
      [640, 920, 1280, 760].forEach((f, idx) => this.playTone(f, 0.07, 0.07, 'square', 0.05 + idx * 0.045));
    }
  }

  playInstrument(instrument, freq, options = {}) {
    if (!this.canPlay()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const triggerVoice = (wave, f, dur, vol, cutoff = 4200, attack = 0.01, detune = 0) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, now);
      if (detune) osc.detune.setValueAtTime(detune, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(350, cutoff * 0.35), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    };

    switch (instrument) {
      case 'Acoustic Guitar':
        triggerVoice('triangle', freq, 1.15, 0.14, 2400, 0.006);
        triggerVoice('sawtooth', freq * 2, 0.45, 0.04, 1800, 0.004);
        break;
      case 'Electric Guitar': {
        const overdrive = options.overdrive ?? true;
        triggerVoice('sawtooth', freq, 1.35, overdrive ? 0.11 : 0.09, overdrive ? 3400 : 2100, 0.008, 4);
        triggerVoice('square', freq * 0.5, 1.1, 0.04, 1400, 0.01);
        break;
      }
      case 'Piano':
        triggerVoice('triangle', freq, 1.4, 0.15, 3800, 0.005);
        triggerVoice('sine', freq * 2, 0.9, 0.06, 4600, 0.004);
        triggerVoice('sine', freq * 3, 0.5, 0.025, 5000, 0.004);
        break;
      case 'Keyboard':
        triggerVoice('sine', freq, 1.2, 0.13, 2800, 0.01);
        triggerVoice('triangle', freq * 2, 0.85, 0.06, 3200, 0.01, 6);
        break;
      case 'Drums':
      case 'Electronic Drum Pad': {
        const drumType = options.drumType || 'snare';
        if (drumType === 'kick' || drumType === '808') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(drumType === '808' ? 120 : 155, now);
          osc.frequency.exponentialRampToValueAtTime(drumType === '808' ? 38 : 44, now + 0.28);
          gain.gain.setValueAtTime(0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (drumType === '808' ? 0.55 : 0.32));
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.6);
        } else if (drumType === 'hihat' || drumType === 'crash' || drumType === 'ride') {
          const dur = drumType === 'crash' ? 0.85 : drumType === 'ride' ? 0.5 : 0.09;
          const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < ch.length; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (dur * 0.35)));
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = drumType === 'hihat' ? 6800 : 4200;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
          src.connect(hp);
          hp.connect(gain);
          gain.connect(this.masterGain);
          src.start(now);
        } else if (drumType === 'tom1' || drumType === 'tom2' || drumType === 'bass') {
          const startF = drumType === 'tom1' ? 210 : drumType === 'tom2' ? 145 : 95;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(startF, now);
          osc.frequency.exponentialRampToValueAtTime(startF * 0.52, now + 0.22);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.3);
        } else {
          // Snare / Clap / Synth perc
          const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.18), ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < ch.length; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.045));
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = drumType === 'clap' ? 1600 : 2200;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.2, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          src.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          src.start(now);
          if (drumType !== 'clap') triggerVoice('triangle', freq || 185, 0.11, 0.14, 1200, 0.002);
        }
        break;
      }
      case 'Violin':
        triggerVoice('sawtooth', freq, 1.15, 0.09, 2600, 0.12, -3);
        triggerVoice('sawtooth', freq, 1.15, 0.08, 2400, 0.14, 4);
        break;
      case 'Flute':
        triggerVoice('sine', freq, 0.95, 0.15, 3200, 0.06);
        triggerVoice('sine', freq * 2, 0.7, 0.03, 3500, 0.08);
        break;
      case 'Saxophone':
        triggerVoice('sawtooth', freq, 0.9, 0.11, 1850, 0.04, 3);
        triggerVoice('square', freq * 0.5, 0.85, 0.04, 1100, 0.05);
        break;
      case 'Trumpet':
        triggerVoice('sawtooth', freq, 0.75, 0.12, 3400, 0.025);
        triggerVoice('square', freq, 0.7, 0.045, 2900, 0.025, 2);
        break;
      case 'Xylophone':
        triggerVoice('sine', freq * 2, 0.48, 0.16, 6500, 0.002);
        triggerVoice('triangle', freq * 4, 0.18, 0.05, 7000, 0.002);
        break;
      case 'Tabla': {
        const stroke = options.drumType || 'na';
        const baseF = stroke === 'ge' ? 92 : stroke === 'tun' ? 240 : stroke === 'tin' ? 320 : 285;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseF * 1.18, now);
        osc.frequency.exponentialRampToValueAtTime(baseF, now + 0.09);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (stroke === 'ge' ? 0.45 : 0.32));
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.5);
        if (stroke === 'na' || stroke === 'dha') triggerVoice('triangle', baseF * 2.02, 0.24, 0.08, 3200, 0.002);
        break;
      }
      case 'Sitar':
        triggerVoice('sawtooth', freq, 1.45, 0.09, 3600, 0.004, 7);
        triggerVoice('triangle', freq * 2, 1.2, 0.06, 4800, 0.005, -5);
        triggerVoice('sine', 130.81, 1.6, 0.035, 1100, 0.01); // sympathetic drone
        break;
      case 'Ukulele':
        triggerVoice('triangle', freq * 1.5, 0.72, 0.14, 3400, 0.005);
        triggerVoice('sine', freq * 3, 0.32, 0.04, 4400, 0.005);
        break;
      case 'Synthesizer': {
        const wave = options.wave || 'sawtooth';
        const cutoff = options.cutoff || 2600;
        triggerVoice(wave, freq, 1.1, 0.11, cutoff, 0.02, 6);
        triggerVoice(wave, freq, 1.1, 0.09, cutoff, 0.02, -6);
        break;
      }
      default:
        triggerVoice('triangle', freq, 0.8, 0.12);
    }
  }

  startJingleBells() {
    if (this.jingleTimer) return;
    if (!this.ensureContext()) return;

    // Classic Jingle Bells chorus (note freq, beat duration in steps of 240ms)
    const E5 = 659.25;
    const G5 = 783.99;
    const C5 = 523.25;
    const D5 = 587.33;
    const F5 = 698.46;

    const melody = [
      [E5, 1], [E5, 1], [E5, 2],
      [E5, 1], [E5, 1], [E5, 2],
      [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
      [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5],
      [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
      [E5, 1], [D5, 1], [D5, 1], [E5, 1], [D5, 2], [G5, 2],
      [E5, 1], [E5, 1], [E5, 2],
      [E5, 1], [E5, 1], [E5, 2],
      [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
      [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5],
      [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
      [G5, 1], [G5, 1], [F5, 1], [D5, 1], [C5, 4],
    ];

    let stepIdx = 0;
    const beatMs = 260;

    const playNext = () => {
      if (!this.jingleActive) return;
      const [freq, beats] = melody[stepIdx % melody.length];
      stepIdx += 1;

      if (this.canPlay()) {
        // Warm music-box / celesta bell note + octave shimmer
        this.playTone(freq, Math.max(0.32, beats * 0.24), 0.085, 'triangle', 0);
        this.playTone(freq * 2, Math.max(0.25, beats * 0.18), 0.028, 'sine', 0);
        // Subtle rhythmic sleigh-bell jingle on downbeats
        if (stepIdx % 2 === 1) {
          this.playTone(3136 + (stepIdx % 3) * 140, 0.14, 0.012, 'sine', 0.01);
        }
      }

      this.jingleTimer = window.setTimeout(playNext, beats * beatMs);
    };

    this.jingleActive = true;
    playNext();
  }

  stopJingleBells() {
    this.jingleActive = false;
    if (this.jingleTimer) {
      window.clearTimeout(this.jingleTimer);
      this.jingleTimer = null;
    }
  }
}

export const audioEngine = new ChristmasAudioEngine();
