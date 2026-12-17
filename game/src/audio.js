// Fenlight — original WebAudio soundscape (no samples, no music).
// Wind bed, lapping water, marsh insects and frogs, surface footsteps, pickup chimes + whoosh,
// socket tink, bell strike with sub-swell + water hiss, lantern ignite fwips and the waking insect swell.

export class FenAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.timers = [];
    this.noiseBuf = null;
    this._windGain = null;
    this._insectBus = null;
  }

  async start() {
    if (this.started) { await this.ctx?.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 3.5; comp.release.value = 0.35;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.started = true;
      this._noise = this._makeNoise(5);
      this._startAmbient();
      this._scheduleCritters();
      await this.ctx.resume();
    } catch (e) { console.warn('audio unavailable', e); }
  }

  _makeNoise(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    return buf;
  }

  _startAmbient() {
    const c = this.ctx;
    // low night wind
    const wind = c.createBufferSource(); wind.buffer = this._noise; wind.loop = true;
    const wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 260; wf.Q.value = 0.6;
    const wg = c.createGain(); wg.gain.value = 0.0;
    wg.gain.linearRampToValueAtTime(0.3, c.currentTime + 3);
    wind.connect(wf); wf.connect(wg); wg.connect(this.master); wind.start();
    this._windGain = wg;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 110;
    lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    // water lapping
    const water = c.createBufferSource(); water.buffer = this._noise; water.loop = true; water.playbackRate.value = 1.3;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 540; bp.Q.value = 1.1;
    const wg2 = c.createGain(); wg2.gain.value = 0.07;
    water.connect(bp); bp.connect(wg2); wg2.connect(this.master); water.start();
    const wl = c.createOscillator(); wl.frequency.value = 0.19; const wlg = c.createGain(); wlg.gain.value = 190;
    wl.connect(wlg); wlg.connect(bp.frequency); wl.start();
    const wl2 = c.createOscillator(); wl2.frequency.value = 0.13; const wlg2 = c.createGain(); wlg2.gain.value = 0.03;
    wl2.connect(wlg2); wlg2.connect(wg2.gain); wl2.start();
    // high fen air
    const air = c.createBufferSource(); air.buffer = this._noise; air.loop = true; air.playbackRate.value = 2.3;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
    const ag = c.createGain(); ag.gain.value = 0.016;
    air.connect(hp); hp.connect(ag); ag.connect(this.master); air.start();
    // insect bus (swells on waking)
    this._insectBus = c.createGain(); this._insectBus.gain.value = 0.72; this._insectBus.connect(this.master);
  }

  _scheduleCritters() {
    const chirp = () => {
      if (!this.ctx || this.muted) return;
      const c = this.ctx, t = c.currentTime + Math.random() * 0.1;
      const base = 3600 + Math.random() * 1400;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = base + Math.random() * 120;
        const g = c.createGain(); const tt = t + i * 0.085;
        g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.016 + Math.random() * 0.014, tt + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
        o.connect(g); g.connect(this._insectBus || this.master); o.start(tt); o.stop(tt + 0.08);
      }
    };
    const croak = () => {
      if (!this.ctx || this.muted) return;
      const c = this.ctx, t = c.currentTime + 0.05;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(120 + Math.random() * 40, t);
      o.frequency.linearRampToValueAtTime(86 + Math.random() * 20, t + 0.34);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 3;
      const g = c.createGain(); g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.04); g.gain.linearRampToValueAtTime(0.012, t + 0.16);
      g.gain.linearRampToValueAtTime(0.042, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      const am = c.createOscillator(); am.frequency.value = 22; const amg = c.createGain(); amg.gain.value = 0.018;
      am.connect(amg); amg.connect(g.gain);
      o.connect(lp); lp.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.42); am.start(t); am.stop(t + 0.42);
    };
    this.timers.push(window.setInterval(chirp, 1500));
    this.timers.push(window.setInterval(croak, 5200));
    this.timers.push(window.setInterval(() => { if (Math.random() < 0.45) croak(); }, 7800));
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.08);
  }

  /** Short filtered noise burst helper. */
  _noiseBurst(t, dur, gain, type, f0, f1, q = 1.0) {
    const c = this.ctx;
    const n = c.createBufferSource(); n.buffer = this._noise; n.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.04, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur + 0.05);
  }

  // bell-like partials helper
  _tone(freq, t, dur, gain, type = 'sine', partials = [1, 2.01, 3.02], detune = 0, dest = null) {
    const c = this.ctx;
    partials.forEach((p, i) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = freq * p + detune * (i + 1);
      const g = c.createGain();
      const pp = gain / (1 + i * 1.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pp, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + i * 0.45));
      o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.1);
    });
  }

  /** 1. Title hover / enter: soft lantern clink. */
  clink() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + 0.01;
    this._tone(2140, t, 0.5, 0.035, 'sine', [1, 1.53, 2.41]);
    this._tone(2860, t + 0.03, 0.36, 0.022, 'triangle', [1, 1.4]);
  }

  chime(which = 0) {
    if (!this.ctx || this.muted) return;
    const base = [329.6, 415.3, 493.9][which % 3]; // E4, G#4, B4 — a rising triad as the fen wakes
    const t = this.ctx.currentTime + 0.02;
    this._tone(base, t, 1.6, 0.12);
    this._tone(base * 1.5, t + 0.12, 1.5, 0.09);
    this._tone(base * 2.0, t + 0.24, 1.4, 0.07);
    this._tone(base * 3.0, t + 0.36, 1.1, 0.04, 'triangle');
  }

  /** 4. Pickup: breathy whoosh that follows the wisp. */
  whoosh(dur = 1.6) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.02;
    const n = c.createBufferSource(); n.buffer = this._noise; n.loop = true; n.playbackRate.value = 1.5;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(1650, t + dur * 0.55); bp.frequency.exponentialRampToValueAtTime(700, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.28); g.gain.linearRampToValueAtTime(0.05, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur + 0.1);
  }

  /** 5/6. Socket lock: metal tink with a short reverb tail. */
  tink() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.02;
    const dly = c.createDelay(); dly.delayTime.value = 0.11;
    const fb = c.createGain(); fb.gain.value = 0.34;
    const wet = c.createGain(); wet.gain.value = 0.4;
    dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(this.master);
    this._tone(1560, t, 0.7, 0.07, 'sine', [1, 2.03, 3.17, 4.4], 0, dly);
    this._tone(2340, t + 0.005, 0.45, 0.04, 'triangle', [1, 1.6], 0, this.master);
    this._noiseBurst(t, 0.05, 0.06, 'highpass', 4200, 3000, 0.7);
  }

  /** 6/7. Bell strike: 98 Hz bell + sub swell + water-ring hiss + rising shimmer. */
  bell() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + 0.03;
    const f0 = 98.0;
    const partials = [[0.5, 0.30, 7.5], [1.0, 0.42, 6.0], [1.19, 0.20, 4.6], [1.5, 0.17, 3.8], [2.0, 0.15, 3.0], [2.51, 0.10, 2.3], [3.01, 0.08, 1.9], [4.17, 0.05, 1.4], [5.43, 0.035, 1.0]];
    partials.forEach(([p, g, d]) => {
      [-0.6, 0.6].forEach(det => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * p + det * p * 0.15;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(g * 0.5, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(gain); gain.connect(this.master); o.start(t); o.stop(t + d + 0.2);
      });
    });
    // wooden strike thump
    const th = c.createOscillator(); th.frequency.setValueAtTime(160, t); th.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    const tg = c.createGain(); tg.gain.setValueAtTime(0.22, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    th.connect(tg); tg.connect(this.master); th.start(t); th.stop(t + 0.25);
    // sub swell
    [36.5, 49].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i ? 0.2 : 0.32, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6 + i * 0.6);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 4.5);
    });
    // water-ring hiss
    this._noiseBurst(t + 0.08, 3.4, 0.075, 'bandpass', 2600, 5200, 0.8);
    this._noiseBurst(t + 0.3, 2.6, 0.045, 'highpass', 3400, 6000, 0.6);
    // rising shimmer after the strike
    for (let i = 0; i < 9; i++) {
      const tt = t + 0.5 + i * 0.16;
      const fr = [329.6, 392, 493.9, 587.3, 659.3, 784, 880, 987.8, 1174.7][i];
      this._tone(fr, tt, 2.6, 0.055, 'sine', [1, 2.0, 3.0]);
    }
    // air swell
    const n = c.createBufferSource(); n.buffer = this._noise; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 2.2);
    const ng = c.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.2, t + 1.6); ng.gain.exponentialRampToValueAtTime(0.0001, t + 4.6);
    n.connect(bp); bp.connect(ng); ng.connect(this.master); n.start(t); n.stop(t + 4.8);
  }

  /** 8. Lantern ignite ripple: staggered small fwips. */
  fwip(when = 0, pitch = 1) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.02 + when;
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(1100 * pitch, t); o.frequency.exponentialRampToValueAtTime(320 * pitch, t + 0.11);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.18);
    this._noiseBurst(t, 0.1, 0.03, 'bandpass', 2600 * pitch, 1300 * pitch, 1.2);
  }

  /** 8. Waking: insect chorus +6 dB, wind softens. */
  wakeSwell() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this._insectBus) { this._insectBus.gain.cancelScheduledValues(t); this._insectBus.gain.setTargetAtTime(1.5, t, 0.9); }
    if (this._windGain) { this._windGain.gain.cancelScheduledValues(t); this._windGain.gain.setTargetAtTime(0.15, t, 0.9); }
  }

  tick() {
    if (!this.ctx || this.muted) return;
    this._tone(660, this.ctx.currentTime, 0.22, 0.05, 'triangle', [1, 2.4]);
  }

  /** 2. Footsteps by surface: 'moss' soft thud, 'wood' boardwalk knock. */
  step(surface = 'moss') {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    if (surface === 'wood') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(190 + Math.random() * 30, t); o.frequency.exponentialRampToValueAtTime(92, t + 0.07);
      const g = c.createGain(); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.13);
      this._noiseBurst(t, 0.06, 0.045, 'bandpass', 760, 420, 2.2);
    } else {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(96 + Math.random() * 20, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.1);
      const g = c.createGain(); g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.15);
      this._noiseBurst(t, 0.09, 0.02, 'lowpass', 420, 180, 0.7);
    }
  }

  /** 3. Pell talk: low throaty heron clack + pole thunk. */
  pellClack() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.02;
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.13;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(178 - i * 12, tt); o.frequency.exponentialRampToValueAtTime(108 - i * 8, tt + 0.085);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 2.6;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.075 - i * 0.015, tt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.11);
      o.connect(bp); bp.connect(g); g.connect(this.master); o.start(tt); o.stop(tt + 0.13);
    }
  }
  poleThunk() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.08;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.14);
    const g = c.createGain(); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.26);
    this._noiseBurst(t, 0.12, 0.05, 'lowpass', 640, 240, 1.0);
  }
  talkBlip() { this.pellClack(); this.poleThunk(); }
}
