// Ο ουρανός και η πόλη που «ακούν» τη μουσική.
// Ουρανός: χρώμα από θερμοκρασία, ώρα και νέφωση.
// Πόλη: τα παράθυρα ανάβουν με την ενέργεια των συχνοτήτων.
// Νότες: κάθε νότα της μελωδίας αφήνει έναν κύκλο στον ουρανό, πιο ψηλά όσο πιο οξεία.

const lerp = (a, b, k) => a + (b - a) * k;

function mulberry(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Visuals {
  constructor(canvas, getAnalyser) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getAnalyser = getAnalyser;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.target = this.#palette({ temp: 0.5, cloud: 0.3, night: false, wind: 0.2, rain: 0, snow: 0 });
    this.col = { ...this.target };
    this.p = { wind: 0.2, rain: 0, snow: 0, night: false };
    this.ripples = [];
    this.freq = new Uint8Array(512);
    this.seed = 7;
    this.#resize();
    addEventListener('resize', () => this.#resize());
    this.motes = Array.from({ length: 110 }, () => this.#mote(true));
    this.drops = Array.from({ length: 320 }, () => this.#drop(true));
    this.last = performance.now();
    requestAnimationFrame((t) => this.#frame(t));
  }

  /** Νέα πόλη ή καιρός. Τα χρώματα αλλάζουν ομαλά. */
  setMusic(p, citySeed = 7) {
    this.p = p;
    this.target = this.#palette(p);
    if (citySeed !== this.seed) {
      this.seed = citySeed;
      this.#buildCity();
    }
  }

  noteEvent(ev) {
    if (this.reduced || ev.type === 'drop') return;
    const W = this.W, H = this.H;
    const skyH = H * 0.62;
    const y = ev.midi ? skyH - ((ev.midi - 40) / 55) * skyH * 0.85 : skyH * 0.4;
    const x = ev.type === 'pad' ? W * 0.5 : ev.type === 'bass' ? W * (0.15 + Math.random() * 0.1) : W * (0.08 + Math.random() * 0.84);
    this.ripples.push({
      x, y: Math.max(40, y), r: 2, life: 1,
      max: ev.type === 'pad' ? Math.max(W, H) * 0.5 : ev.type === 'bass' ? 140 : 60 + (ev.vel || 0.5) * 50,
      kind: ev.type,
    });
    if (this.ripples.length > 60) this.ripples.shift();
  }

  // ---------- χρώματα ----------

  #palette({ temp, cloud, night }) {
    // κρύο: μπλε, ζέστη: πορτοκαλί, περνώντας από μωβ και ροζ (όχι από πράσινο)
    const hue = 210 + temp * 180;
    const sat = 72 - cloud * 48;
    if (night) {
      return { h1: 232, s1: 45 - cloud * 25, l1: 7, h2: lerp(232, hue, 0.35), s2: 40 - cloud * 20, l2: 17, glow: 0.25 };
    }
    return { h1: lerp(208, hue, 0.12), s1: sat, l1: 52 - cloud * 14, h2: hue, s2: sat + 8, l2: 74 - cloud * 10, glow: 1 - cloud * 0.6 };
  }

  // ---------- πόλη ----------

  #resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.W = innerWidth;
    this.H = innerHeight;
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#buildCity();
  }

  #buildCity() {
    const rnd = mulberry(this.seed);
    const W = this.W, H = this.H;
    const layers = [];
    for (let layer = 0; layer < 2; layer++) {
      const buildings = [];
      let x = -20;
      while (x < W + 20) {
        const w = 28 + rnd() * (layer ? 70 : 50);
        const h = H * (layer ? 0.1 + rnd() * 0.2 : 0.16 + rnd() * 0.22);
        const windows = [];
        if (layer) {
          for (let wy = 14; wy < h - 10; wy += 13) {
            for (let wx = 7; wx < w - 9; wx += 11) windows.push({ x: wx, y: wy, th: rnd() });
          }
        }
        buildings.push({ x, w, h, bin: 2 + Math.floor(rnd() * 90), roof: rnd() < 0.2 ? 6 + rnd() * 18 : 0, windows });
        x += w + (layer ? 2 + rnd() * 6 : rnd() * 4);
      }
      layers.push(buildings);
    }
    this.city = layers;
  }

  // ---------- σωματίδια ----------

  #mote(init) {
    return { x: Math.random() * this.W, y: Math.random() * this.H * 0.75, s: 0.6 + Math.random() * 1.8, ph: Math.random() * 6.28, sp: 0.4 + Math.random() };
  }

  #drop(init) {
    return { x: Math.random() * (this.W + 200) - 100, y: init ? Math.random() * this.H : -20 - Math.random() * 100, v: 0.7 + Math.random() * 0.6, l: 8 + Math.random() * 12, ph: Math.random() * 6.28 };
  }

  // ---------- βρόχος ----------

  #frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const k = 1 - Math.exp(-dt * 1.2);
    for (const key in this.target) this.col[key] = lerp(this.col[key], this.target[key], k);

    const an = this.getAnalyser();
    let bass = 0, energy = 0;
    if (an) {
      an.getByteFrequencyData(this.freq);
      for (let i = 1; i < 8; i++) bass += this.freq[i];
      for (let i = 0; i < 128; i++) energy += this.freq[i];
      bass /= 7 * 255;
      energy /= 128 * 255;
    } else {
      this.freq.fill(0);
    }
    this.#draw(dt, bass, energy, now / 1000);
    requestAnimationFrame((t) => this.#frame(t));
  }

  #draw(dt, bass, energy, time) {
    const { ctx, W, H, col, p } = this;
    const motion = this.reduced ? 0.12 : 1;

    // Ουρανός
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `hsl(${col.h1} ${col.s1}% ${col.l1}%)`);
    g.addColorStop(0.75, `hsl(${col.h2} ${col.s2}% ${col.l2}%)`);
    g.addColorStop(1, `hsl(${col.h2} ${col.s2}% ${col.l2 * 0.8}%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Ήλιος ή φεγγάρι, πάλλεται με το μπάσο
    const narrow = W < 760;
    const sx = W * (narrow ? 0.8 : 0.56), sy = H * (narrow ? 0.36 : 0.2);
    const r = Math.min(W, H) * 0.06 * (1 + bass * 0.35);
    const halo = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 5);
    const sunCol = p.night ? '220 230 255' : '255 236 200';
    halo.addColorStop(0, `rgb(${sunCol} / ${0.35 * col.glow + bass * 0.2})`);
    halo.addColorStop(1, `rgb(${sunCol} / 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgb(${sunCol} / ${0.55 + col.glow * 0.45})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // Κύκλοι από τις νότες
    for (const rp of this.ripples) {
      rp.r += (rp.max - rp.r) * dt * (rp.kind === 'pad' ? 0.6 : 2.2);
      rp.life -= dt * (rp.kind === 'pad' ? 0.25 : 0.7);
      if (rp.life <= 0) continue;
      ctx.strokeStyle = `rgb(255 255 255 / ${rp.life * (rp.kind === 'pad' ? 0.12 : 0.45)})`;
      ctx.lineWidth = rp.kind === 'bass' ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.ripples = this.ripples.filter((rp) => rp.life > 0);

    // Σωματίδια αέρα, παρασύρονται από τον άνεμο
    const windPx = (12 + p.wind * 160) * motion;
    ctx.fillStyle = `rgb(255 255 255 / ${p.night ? 0.5 : 0.35})`;
    for (const m of this.motes) {
      m.x += windPx * m.sp * dt;
      m.y += Math.sin(time * 0.7 + m.ph) * 8 * dt * motion;
      if (m.x > W + 10) { m.x = -10; m.y = Math.random() * H * 0.75; }
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.5 + m.ph));
      ctx.fillRect(m.x, m.y, m.s, m.s);
    }
    ctx.globalAlpha = 1;

    // Βροχή ή χιόνι
    const amount = p.rain || p.snow || 0;
    if (amount) {
      const n = Math.floor(this.drops.length * amount);
      const slant = p.wind * 0.6;
      if (p.snow) {
        ctx.fillStyle = 'rgb(255 255 255 / 0.85)';
        for (let i = 0; i < n; i++) {
          const d = this.drops[i];
          d.y += 40 * d.v * dt * motion;
          d.x += (Math.sin(time + d.ph) * 20 + windPx * 0.5) * dt;
          if (d.y > H) Object.assign(d, this.#drop(false));
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.l * 0.13, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = `rgb(220 235 255 / ${0.35 + amount * 0.25})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const d = this.drops[i];
          d.y += 900 * d.v * dt * motion;
          d.x += 900 * d.v * dt * slant * motion;
          if (d.y > H || d.x > W + 100) Object.assign(d, this.#drop(false));
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.l * slant, d.y - d.l);
        }
        ctx.stroke();
      }
    }

    // Πόλη: πίσω σειρά, μετά η μπροστινή με τα παράθυρα
    const [back, front] = this.city;
    ctx.fillStyle = `hsl(${col.h2} ${col.s2 * 0.5}% ${p.night ? 11 : col.l2 * 0.62}%)`;
    for (const b of back) ctx.fillRect(b.x, H - b.h, b.w, b.h);

    const bodyL = p.night ? 6 : col.l1 * 0.42;
    ctx.fillStyle = `hsl(${col.h1} ${col.s1 * 0.35}% ${bodyL}%)`;
    for (const b of front) {
      ctx.fillRect(b.x, H - b.h, b.w, b.h);
      if (b.roof) ctx.fillRect(b.x + b.w * 0.45, H - b.h - b.roof, 2, b.roof);
    }
    const lit = p.night ? '255 210 120' : '255 250 225';
    for (const b of front) {
      const e = this.freq[b.bin] / 255;
      for (const w of b.windows) {
        const on = e * 1.15 > w.th || w.th < (p.night ? 0.12 : 0.04);
        if (!on) continue;
        ctx.fillStyle = `rgb(${lit} / ${p.night ? 0.55 + e * 0.45 : 0.25 + e * 0.5})`;
        ctx.fillRect(b.x + w.x, H - b.h + w.y, 5, 7);
      }
    }

    // Λεπτή γραμμή «παλμού» στον ορίζοντα
    if (energy > 0.01) {
      ctx.fillStyle = `rgb(255 255 255 / ${energy * 0.25})`;
      ctx.fillRect(0, H - 2, W, 2);
    }
  }
}
