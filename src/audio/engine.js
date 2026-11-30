// Generative μηχανή ήχου, μόνο με Web Audio API (χωρίς samples).
//
// Ροή σήματος:
//   pad, μπάσο, drone ─┐
//   μελωδία ─ delay ───┼─ bus ─ lowpass ─┬─ dry ────────┐
//                      │                 └─ reverb ─ wet ┼─ master ─ compressor ─ analyser ─ έξοδος
//   βροχή, ριπές ─ fx ─┴──────────────── (λίγο reverb) ──┘

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Πιθανές επόμενες συγχορδίες (βαθμίδες της κλίμακας, 0 = τονική).
const PROGRESSIONS = {
  0: [3, 4, 5, 2, 3],
  1: [4, 6, 4],
  2: [5, 3],
  3: [0, 4, 1, 0],
  4: [0, 5, 0],
  5: [3, 1, 4],
  6: [0],
};

export class Engine {
  constructor() {
    this.ctx = null;
    this.params = null;
    this.volume = 0.8;
    this.ambience = 0.5;
    this.running = false;
    this.listeners = new Set();
    this.step = 0;
    this.chordDeg = 0;
    this.melDeg = 9;
    this.currentDecay = 0;
  }

  get analyser() {
    return this.analyserNode || null;
  }

  /** Ειδοποίηση για κάθε νότα που παίζει, ώστε να αντιδρούν τα οπτικά. */
  onNote(fn) {
    this.listeners.add(fn);
  }

  async start() {
    if (!this.ctx) this.#build();
    await this.ctx.resume();
    const now = this.ctx.currentTime;
    this.nextTime = now + 0.1;
    this.step = 0;
    this.running = true;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.#tick(), 25);
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.#gainFor(this.volume), now, 0.6);
  }

  stop() {
    if (!this.ctx || !this.running) return;
    this.running = false;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.15);
    clearInterval(this.timer);
    setTimeout(() => {
      if (!this.running) this.ctx.suspend();
    }, 700);
  }

  /** Πόσο ακούγονται άνεμος και βροχή (0–1). */
  setAmbience(v) {
    this.ambience = v;
    if (this.ctx) this.fxBus.gain.setTargetAtTime(v * 0.8, this.ctx.currentTime, 0.1);
  }

  setVolume(v) {
    this.volume = v;
    if (this.ctx && this.running) {
      this.master.gain.setTargetAtTime(this.#gainFor(v), this.ctx.currentTime, 0.08);
    }
  }

  /** Νέες μουσικές παράμετροι. Με transition, ο ήχος «βουτάει» και ξαναβγαίνει (αλλαγή πόλης). */
  update(params, { transition = false } = {}) {
    this.params = params;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const p = params;

    this.filter.frequency.setTargetAtTime(p.cutoff, now, 1.5);
    this.dry.gain.setTargetAtTime(1 - p.reverbMix * 0.5, now, 1);
    this.wet.gain.setTargetAtTime(p.reverbMix * 1.4, now, 1);
    if (Math.abs(p.reverbDecay - this.currentDecay) > 0.4) {
      this.convolver.buffer = this.#impulse(p.reverbDecay);
      this.currentDecay = p.reverbDecay;
    }
    this.delay.delayTime.setTargetAtTime((60 / p.bpm) * 0.75, now, 0.5);

    // Drone: τονική και πέμπτη, δύο οκτάβες κάτω
    this.droneOscs[0].frequency.setTargetAtTime(mtof(p.root - 12), now, 2);
    this.droneOscs[1].frequency.setTargetAtTime(mtof(p.root - 5), now, 2);
    this.droneGain.gain.setTargetAtTime(p.night ? 0.11 : 0.04, now, 2);

    if (transition) {
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(0.1, now, 0.25);
      this.bus.gain.setTargetAtTime(1, now + 1.1, 0.7);
      this.chordDeg = 0;
    }
  }

  // ---------- κατασκευή γράφου ----------

  #build() {
    const ctx = (this.ctx = new AudioContext());

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;
    comp.attack.value = 0.02;
    comp.release.value = 0.3;
    this.analyserNode = ctx.createAnalyser();
    this.analyserNode.fftSize = 1024;
    this.analyserNode.smoothingTimeConstant = 0.85;
    const air = ctx.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 6000;
    air.gain.value = -9;
    this.master.connect(air).connect(comp).connect(this.analyserNode).connect(ctx.destination);

    this.bus = ctx.createGain();
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.Q.value = 0.6;
    this.filter.frequency.value = 3000;
    this.bus.connect(this.filter);

    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.convolver = ctx.createConvolver();
    this.filter.connect(this.dry).connect(this.master);
    this.filter.connect(this.convolver);
    const damping = ctx.createBiquadFilter();
    damping.type = 'lowpass';
    damping.frequency.value = 2600;
    damping.Q.value = 0.5;
    this.convolver.connect(damping).connect(this.wet).connect(this.master);

    // Μελωδία με delay ανάδρασης
    this.melodyBus = ctx.createGain();
    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.5;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.35;
    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 2200;
    this.melodyBus.connect(this.bus);
    this.melodyBus.connect(this.delay);
    this.delay.connect(delayTone).connect(feedback).connect(this.delay);
    delayTone.connect(delayOut).connect(this.bus);

    // Εφέ (βροχή, ριπές): εκτός του κύριου φίλτρου, για να μένουν «αέρινα»
    this.fxBus = ctx.createGain();
    this.fxBus.gain.value = this.ambience * 0.8;
    this.fxBus.connect(this.master);
    const fxSend = ctx.createGain();
    fxSend.gain.value = 0.12;
    this.fxBus.connect(fxSend).connect(this.convolver);

    // Λευκός θόρυβος για βροχή και άνεμο
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Ριπές ανέμου: συνεχής θόρυβος μέσα από bandpass που «περιπλανιέται»
    const gustSrc = ctx.createBufferSource();
    gustSrc.buffer = this.noise;
    gustSrc.loop = true;
    this.gustFilter = ctx.createBiquadFilter();
    this.gustFilter.type = 'bandpass';
    this.gustFilter.Q.value = 1.4;
    this.gustFilter.frequency.value = 600;
    this.gustGain = ctx.createGain();
    this.gustGain.gain.value = 0;
    const gustSoft = ctx.createBiquadFilter();
    gustSoft.type = 'lowpass';
    gustSoft.frequency.value = 900;
    gustSrc.connect(this.gustFilter).connect(gustSoft).connect(this.gustGain).connect(this.fxBus);
    gustSrc.start();

    // Drone
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    this.droneGain.connect(this.bus);
    this.droneOscs = [0, 1].map((i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 55;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 1 : 0.45;
      o.connect(g).connect(this.droneGain);
      o.start();
      return o;
    });

    if (this.params) this.update(this.params);
  }

  #gainFor(v) {
    return v * v * 0.9;
  }

  #impulse(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    return buf;
  }

  // ---------- χρονοπρογραμματισμός ----------

  #tick() {
    const p = this.params;
    if (!p || !this.running) return;
    const now = this.ctx.currentTime;
    // Σε κρυφή καρτέλα ο browser «φρενάρει» τα timers, οπότε προγραμματίζουμε πιο μακριά.
    const ahead = document.hidden ? 1.5 : 0.15;
    if (this.nextTime < now - 0.05) this.nextTime = now + 0.05;
    while (this.nextTime < now + ahead) {
      this.#playStep(this.step, this.nextTime);
      this.nextTime += 60 / p.bpm / 2; // όγδοα
      this.step++;
    }
  }

  #degToMidi(base, deg) {
    const steps = this.params.mode.steps;
    const oct = Math.floor(deg / 7);
    const idx = ((deg % 7) + 7) % 7;
    return base + oct * 12 + steps[idx];
  }

  #playStep(s, t) {
    const p = this.params;
    const stepDur = 60 / p.bpm / 2;
    const inBar = s % 8;

    // Νέα συγχορδία κάθε δύο μέτρα
    if (s % 16 === 0) {
      if (s > 0) this.chordDeg = pick(PROGRESSIONS[this.chordDeg] || [0]);
      this.#pad(t, stepDur * 16);
    }

    // Μπάσο
    if (inBar === 0) this.#bass(t, this.chordDeg, stepDur * 6);
    else if (inBar === 4 && Math.random() < 0.35) this.#bass(t, this.chordDeg + 4, stepDur * 3);

    // Μελωδία: πιο πιθανή στους δυνατούς χρόνους
    const accent = inBar % 2 === 0 ? 1 : 0.55;
    if (Math.random() < p.density * accent) this.#melody(t, stepDur, inBar);

    // Βροχή
    for (let k = 0; k < 4; k++) {
      if (Math.random() < p.rain * 0.35) this.#drop(t + Math.random() * stepDur, p.rain);
    }
    // Χιόνι
    if (p.snow && Math.random() < p.snow * 0.35) this.#flake(t + Math.random() * stepDur);

    // Ριπές ανέμου: νέος στόχος κάθε μέτρο
    if (inBar === 0) {
      // Ακούγεται μόνο με αισθητό αέρα (πάνω από ~15 km/h)
      const strength = Math.max(0, (p.gust - 0.3) / 0.7);
      const g = strength * rand(0.3, 1) * 0.14;
      this.gustGain.gain.setTargetAtTime(g, t, stepDur * 4);
      this.gustFilter.frequency.setTargetAtTime(rand(160, 600), t, stepDur * 5);
    }
  }

  #emit(ev, t) {
    const delay = Math.max(0, (t - this.ctx.currentTime) * 1000);
    setTimeout(() => this.listeners.forEach((fn) => fn(ev)), delay);
  }

  #voice({ freq, t, dur, type = 'sine', gain = 0.1, attack = 0.02, release = 1, dest, detune = 0, lowpass }) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur));
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur), release / 7);
    let node = o;
    if (lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      node = node.connect(f);
    }
    node.connect(g).connect(dest);
    o.start(t);
    o.stop(t + Math.max(attack, dur) + release + 0.1);
  }

  #pad(t, dur) {
    const p = this.params;
    const base = p.root + 12;
    const degs = [0, 2, 4];
    if (p.temp > 0.55) degs.push(6); // ζέστη: πλουσιότερη συγχορδία με 7η
    const attack = Math.min(2.5, dur * 0.3);
    for (const d of degs) {
      const freq = mtof(this.#degToMidi(base, this.chordDeg + d));
      for (const detune of [-7, 7]) {
        this.#voice({
          freq, t, dur, detune, attack, release: 3,
          type: p.night ? 'triangle' : 'sawtooth',
          gain: p.night ? 0.05 : 0.028,
          lowpass: 950,
          dest: this.bus,
        });
      }
    }
    this.#emit({ type: 'pad', midi: this.#degToMidi(base, this.chordDeg) }, t);
  }

  #bass(t, deg, dur) {
    const p = this.params;
    let midi = this.#degToMidi(p.root, deg);
    if (midi > p.root + 6) midi -= 12;
    this.#voice({ freq: mtof(midi), t, dur, type: 'triangle', gain: 0.22, attack: 0.03, release: 0.8, dest: this.bus, lowpass: 600 });
    this.#emit({ type: 'bass', midi }, t);
  }

  #melody(t, stepDur, inBar) {
    const p = this.params;
    // Τυχαίος περίπατος πάνω στην κλίμακα, με έλξη προς τις νότες της συγχορδίας
    this.melDeg += pick([-2, -1, -1, 0, 1, 1, 2, 3, -3]);
    if (inBar % 4 === 0 && Math.random() < 0.6) {
      const rel = this.melDeg - this.chordDeg;
      const off = ((rel % 7) + 7) % 7;
      const nearest = [0, 2, 4, 7].reduce((a, b) => (Math.abs(b - off) < Math.abs(a - off) ? b : a));
      this.melDeg += nearest - off;
    }
    this.melDeg = Math.min(14, Math.max(3, this.melDeg));
    const base = p.root + (p.night ? 12 : 24);
    const midi = this.#degToMidi(base - 12, this.melDeg);
    const vel = rand(0.6, 1);
    const release = Math.min(2.6, stepDur * 6);
    this.#voice({ freq: mtof(midi), t, dur: stepDur * 0.6, type: 'triangle', gain: 0.11 * vel, attack: 0.012, release, dest: this.melodyBus });
    this.#voice({ freq: mtof(midi + 12), t, dur: stepDur * 0.3, type: 'sine', gain: 0.03 * vel, attack: 0.01, release: release * 0.6, dest: this.melodyBus });
    this.#emit({ type: 'melody', midi, vel }, t);
  }

  #drop(t, intensity) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = rand(900, 3200);
    f.Q.value = rand(6, 14);
    const g = ctx.createGain();
    const amp = rand(0.04, 0.14) * (0.6 + intensity * 0.4);
    const len = rand(0.025, 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(this.fxBus);
    src.start(t, Math.random() * 1.8, len + 0.02);
    this.#emit({ type: 'drop' }, t);
  }

  #flake(t) {
    const p = this.params;
    const midi = this.#degToMidi(p.root + 36, Math.floor(rand(0, 8)));
    this.#voice({ freq: mtof(midi), t, dur: 0.05, type: 'sine', gain: 0.035, attack: 0.005, release: 2.2, dest: this.melodyBus });
    this.#emit({ type: 'flake', midi }, t);
  }
}
