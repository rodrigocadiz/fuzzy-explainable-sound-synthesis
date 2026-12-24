// Fuzzy Particles, measures (phase 4, WP-C). Plain JavaScript, no dependencies; runs in Node and in the page.
// Every word has TWO measures: one the tuning is allowed to look at, and a different one that is only
// used to check the result afterwards. The definitions are ours, not a listener's.
//
//   word        tuning measure (unit)                         check measure (unit)                     computed from
//   hollow      odd to even level of harmonics 2..13 (dB)     odd share of the spectral peaks (0..1)   heterodyne / FFT 16384 peaks
//   nasal       share of energy in the formant bands (0..1)   formant against valley level (dB)        FFT 4096 / heterodyne
//   metallic    mean distance of peaks to harmonics (cents)   periodicity at the pitch period (0..1)   FFT 16384 peaks / autocorrelation
//   fused       common pitch movement of particles (cents)    common pitch movement of harmonics       STATE trace / audio phase tracks
//   swarming    independent pitch movement (cents)            independent movement of harmonics        STATE trace / audio phase tracks
//   pulsing     depth of slow loudness modulation (0..)       depth of the periodic part (autocov.)    RMS envelope spectrum / rectified envelope
//   shimmering  independent flicker of the harmonics (0..)    spectral flux of level-normalised frames heterodyne / STFT 2048
//   airy        share of energy between the harmonics (0..1)  spectral flatness, 100 Hz to 10 kHz (dB) FFT 16384 / FFT 4096
//   grainy      loudness modulation, 15 to 150 Hz (depth)     loud moments over the average (crest)    envelope over one pitch period, every ms
//   sparse      share of time 20 dB under the loud moments    loud moments per second, falls           same envelope
//   scattered   mean detuning of the grains (cents, STATE)    energy between the harmonics             grain statistics / FFT 16384
//   (charge)    spread of the charges (STATE)                 stereo width of the sound                trace / left and right channels
// Fused and swarming are tuned on the particles' state, not on the sound: that is stated wherever they are reported.

function fmFft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
const _fmHann = {};
function fmHann(N) { if (!_fmHann[N]) { const w = new Float64Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); _fmHann[N] = w; } return _fmHann[N]; }
function fmMean(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : NaN; }
function fmStd(a) { const m = fmMean(a); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? Math.sqrt(s / a.length) : NaN; }

// One sound, analysed lazily: each intermediate result is computed once, when a measure first needs it.
class FmAnalysis {
  constructor(L, R, sr, f0, trace, formants) {
    this.sr = sr; this.f0 = f0; this.trace = trace || null; this.formants = formants || [1000, 2500];
    this.L = L; this.R = R || L;
    const n = L.length, x = new Float64Array(n);
    for (let i = 0; i < n; i++) x[i] = 0.5 * (L[i] + this.R[i]);
    this.x = x; this._c = {};
  }
  memo(k, f) { if (!(k in this._c)) this._c[k] = f(); return this._c[k]; }
  spec(N) {                       // mean power spectrum, Hann window, half overlap
    return this.memo('spec' + N, () => {
      const x = this.x, w = fmHann(N), P = new Float64Array(N / 2 + 1), re = new Float64Array(N), im = new Float64Array(N);
      let frames = 0;
      for (let s = 0; s + N <= x.length || frames === 0; s += N / 2) {
        for (let i = 0; i < N; i++) { re[i] = (s + i < x.length ? x[s + i] : 0) * w[i]; im[i] = 0; }
        fmFft(re, im);
        for (let k = 0; k <= N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k];
        frames++;
      }
      for (let k = 0; k <= N / 2; k++) P[k] /= frames;
      return P;
    });
  }
  peaks(N) {                      // local maxima of the mean spectrum down to 50 dB under the largest, refined by a parabola
    return this.memo('peaks' + N, () => {
      const P = this.spec(N), out = []; let mx = 0;
      for (let k = 1; k < P.length - 1; k++) if (P[k] > mx) mx = P[k];
      for (let k = 2; k < P.length - 2; k++) {
        if (P[k] > P[k - 1] && P[k] >= P[k + 1] && P[k] > mx * 1e-5) {
          const a = Math.log(P[k - 1] + 1e-300), b = Math.log(P[k]), c = Math.log(P[k + 1] + 1e-300), d = 0.5 * (a - c) / (a - 2 * b + c);
          out.push({ f: (k + d) * this.sr / N, p: P[k] });
        }
      }
      return out;
    });
  }
  harm(H) {                       // heterodyne: level and phase of harmonics 1..H, one value per pitch period
    return this.memo('harm' + H, () => {
      const x = this.x, n = x.length, sr = this.sr, f0 = this.f0;
      const hop = Math.max(1, Math.round(sr / f0)), Lw = 2 * hop, frames = Math.max(0, Math.floor((n - Lw) / hop) + 1);
      const amp = [], ph = [], pre = new Float64Array(n + 1), pim = new Float64Array(n + 1);
      for (let h = 1; h <= H; h++) {
        const w = 2 * Math.PI * h * f0 / sr, cw = Math.cos(w), sw = Math.sin(w);
        let c = 1, s = 0;
        for (let i = 0; i < n; i++) {
          pre[i + 1] = pre[i] + x[i] * c; pim[i + 1] = pim[i] - x[i] * s;
          const t = c * cw - s * sw; s = c * sw + s * cw; c = t;
        }
        const a = new Float64Array(frames), p = new Float64Array(frames);
        for (let t = 0; t < frames; t++) {
          const re = pre[t * hop + Lw] - pre[t * hop], im = pim[t * hop + Lw] - pim[t * hop];
          a[t] = 2 * Math.hypot(re, im) / Lw; p[t] = Math.atan2(im, re);
        }
        amp.push(a); ph.push(p);
      }
      return { amp, ph, rate: sr / hop, frames, H };
    });
  }
  envRms() {                      // loudness envelope: RMS every 5 ms
    return this.memo('envRms', () => {
      const x = this.x, hop = Math.round(this.sr / 200), n = Math.floor(x.length / hop), e = new Float64Array(n);
      for (let t = 0; t < n; t++) { let s = 0; for (let i = 0; i < hop; i++) s += x[t * hop + i] * x[t * hop + i]; e[t] = Math.sqrt(s / hop); }
      return { e, rate: this.sr / hop };
    });
  }
  envRect() {                     // a second envelope follower: rectifier and one-pole filter (8 ms), read every 5 ms
    return this.memo('envRect', () => {
      const x = this.x, hop = Math.round(this.sr / 200), n = Math.floor(x.length / hop), e = new Float64Array(n), k = 1 - Math.exp(-1 / (0.008 * this.sr));
      let y = 0;
      for (let i = 0; i < n * hop; i++) { y += k * (Math.abs(x[i]) - y); if ((i + 1) % hop === 0) e[(i + 1) / hop - 1] = y; }
      return { e, rate: this.sr / hop };
    });
  }
}
// depth of modulation of a positive series between two rates: 1 means a full sinusoidal swing around the mean
function fmModDepth(e, rate, lo, hi) {
  const n = e.length, m = fmMean(e); if (!(m > 1e-12) || n < 8) return 0;
  let pw = 0;
  const k0 = Math.max(1, Math.ceil(lo * n / rate)), k1 = Math.min(Math.floor(n / 2), Math.floor(hi * n / rate));
  for (let k = k0; k <= k1; k++) {
    let re = 0, im = 0; const w = 2 * Math.PI * k / n;
    for (let t = 0; t < n; t++) { const d = e[t] - m; re += d * Math.cos(w * t); im -= d * Math.sin(w * t); }
    const a = 2 * Math.hypot(re, im) / n; pw += a * a / 2;
  }
  return Math.sqrt(2 * pw) / m;
}

const FM = {
  // ---- hollow
  oddEvenDb(A) { const h = A.harm(13); let o = 0, e = 0; for (let k = 2; k <= 13; k++) { let s = 0; const a = h.amp[k - 1]; for (let t = 0; t < a.length; t++) s += a[t] * a[t]; if (k % 2) o += s; else e += s; } return 10 * Math.log10((o + 1e-20) / (e + 1e-20)); },
  oddSharePeaks(A) { let o = 0, e = 0; for (const p of A.peaks(16384)) { const k = Math.round(p.f / A.f0); if (k < 2 || k > 13) continue; if (k % 2) o += p.p; else e += p.p; } return o + e > 0 ? o / (o + e) : NaN; },
  // ---- nasal
  formantShare(A) { const N = 4096, P = A.spec(N); let inb = 0, all = 0; for (let k = 1; k < P.length; k++) { const f = k * A.sr / N; if (f < 50 || f > 10000) continue; all += P[k]; for (const fc of A.formants) if (Math.abs(Math.log2(f / fc)) < 0.25) { inb += P[k]; break; } } return all > 0 ? inb / all : NaN; },
  formantContrastDb(A) {
    const H = Math.min(60, Math.floor(5000 / A.f0)), h = A.harm(H), fs = A.formants, valleys = [fs[0] / 1.6, Math.sqrt(fs[0] * fs[1]), fs[1] * 1.6];
    const near = [], far = [];
    for (let k = 1; k <= H; k++) { const f = k * A.f0, db = 20 * Math.log10(fmMean(h.amp[k - 1]) + 1e-9); if (fs.some(fc => Math.abs(Math.log2(f / fc)) < 0.25)) near.push(db); else if (valleys.some(v => Math.abs(Math.log2(f / v)) < 0.2)) far.push(db); }
    return near.length && far.length ? fmMean(near) - fmMean(far) : NaN;
  },
  // ---- metallic
  inharmCents(A) { let s = 0, w = 0; for (const p of A.peaks(16384)) { if (p.f < 1.5 * A.f0 || p.f > Math.min(13.5 * A.f0, 0.45 * A.sr)) continue; const k = Math.round(p.f / A.f0); s += p.p * Math.abs(1200 * Math.log2(p.f / (k * A.f0))); w += p.p; } return w > 0 ? s / w : NaN; },
  periodicity(A) {
    const x = A.x, W = 8192, lag0 = A.sr / A.f0, vals = [];
    for (let f = 0; f < 4; f++) {
      const s0 = Math.floor((x.length - W - Math.ceil(lag0 * 1.05) - 1) * f / 3); if (s0 < 0) break;
      let best = -1;
      for (let lag = Math.floor(lag0 * 0.97); lag <= Math.ceil(lag0 * 1.03); lag++) { let ab = 0, aa = 0, bb = 0; for (let i = 0; i < W; i++) { const a = x[s0 + i], b = x[s0 + i + lag]; ab += a * b; aa += a * a; bb += b * b; } const r = ab / Math.sqrt(aa * bb + 1e-30); if (r > best) best = r; }
      vals.push(best);
    }
    return fmMean(vals);
  },
  // ---- pulsing
  slowMod(A) { const e = A.envRms(); return fmModDepth(e.e, e.rate, 0.5, 12); },
  envAutocorr(A) {               // depth of the PERIODIC part of the envelope: largest autocovariance at lags of 1/12 s to 2 s, as a depth
    const E = A.envRect(), e = E.e, n = e.length, m = fmMean(e); if (!(m > 1e-12)) return 0;
    let best = 0;
    for (let lag = Math.round(E.rate / 12); lag <= Math.min(Math.round(E.rate * 2), n >> 1); lag++) { let s = 0; for (let t = 0; t + lag < n; t++) s += (e[t] - m) * (e[t + lag] - m); const r = s / (n - lag); if (r > best) best = r; }
    return Math.sqrt(2 * best) / m;
  },
  // ---- shimmering: flicker of each harmonic that is NOT shared by the whole sound
  shimmer(A) {
    const h = A.harm(13), F = h.frames; if (F < 16) return NaN;
    const tot = new Float64Array(F); for (let k = 0; k < 13; k++) for (let t = 0; t < F; t++) tot[t] += h.amp[k][t] * h.amp[k][t];
    let s = 0, w = 0; const rel = new Float64Array(F);
    for (let k = 0; k < 13; k++) { const m = fmMean(h.amp[k]); for (let t = 0; t < F; t++) rel[t] = h.amp[k][t] / Math.sqrt(tot[t] + 1e-20); s += m * fmModDepth(rel, h.rate, 4, 20); w += m; }
    return w > 0 ? s / w : NaN;
  },
  flux(A) {
    const x = A.x, N = 2048, hop = 512, w = fmHann(N), re = new Float64Array(N), im = new Float64Array(N); let prev = null, s = 0, c = 0;
    for (let st = 0; st + N <= x.length; st += hop) {
      for (let i = 0; i < N; i++) { re[i] = x[st + i] * w[i]; im[i] = 0; } fmFft(re, im);
      const mag = new Float64Array(N / 2); let nrm = 0; for (let k = 0; k < N / 2; k++) { mag[k] = Math.hypot(re[k], im[k]); nrm += mag[k] * mag[k]; }
      nrm = Math.sqrt(nrm) + 1e-20; for (let k = 0; k < N / 2; k++) mag[k] /= nrm;
      if (prev) { let d = 0; for (let k = 0; k < N / 2; k++) d += (mag[k] - prev[k]) * (mag[k] - prev[k]); s += Math.sqrt(d); c++; }
      prev = mag;
    }
    return c ? s / c : NaN;
  },
  // ---- airy
  flatnessDb(A) { const N = 4096, P = A.spec(N); let lg = 0, ar = 0, c = 0; for (let k = 1; k < P.length; k++) { const f = k * A.sr / N; if (f < 100 || f > 10000) continue; lg += Math.log(P[k] + 1e-300); ar += P[k]; c++; } return 10 * Math.log10(Math.exp(lg / c) / (ar / c)); },
  noiseShare(A) { const N = 16384, P = A.spec(N), bw = A.sr / N; let eh = 0, en = 0; for (let k = 1; k < P.length; k++) { const f = k * bw; if (f < 50 || f > 10000) continue; const h = Math.round(f / A.f0); if (h >= 1 && Math.abs(f - h * A.f0) / bw <= 3) eh += P[k]; else en += P[k]; } return eh + en > 0 ? en / (eh + en) : NaN; },
  hnrDb(A) { const N = 16384, P = A.spec(N), bw = A.sr / N; let eh = 0, en = 0; for (let k = 1; k < P.length; k++) { const f = k * bw; if (f < 50 || f > 10000) continue; const d = Math.abs(f - Math.round(f / A.f0) * A.f0) / bw; if (d <= 3 && Math.round(f / A.f0) >= 1) eh += P[k]; else en += P[k]; } return Math.max(-80, Math.min(80, 10 * Math.log10((eh + 1e-30) / (en + 1e-30)))); },
  // ---- fused and swarming, from the STATE of the particles (the trace), in cents
  _stateFm(A) {
    return A.memo('stateFm', () => {
      const tr = A.trace; if (!tr || tr.f.length < 4) return { common: NaN, own: NaN };
      const T = tr.f.length, N = tr.f[0].length, dev = [];
      for (let i = 0; i < N; i++) { const d = new Float64Array(T); let ok = true; for (let t = 0; t < T; t++) { const f = tr.f[t][i]; if (!(f > 0)) { ok = false; break; } d[t] = 1200 * Math.log2(f / ((i + 1) * A.f0)); } if (!ok) continue; const m = fmMean(d); for (let t = 0; t < T; t++) d[t] -= m; dev.push(d); }
      if (!dev.length) return { common: NaN, own: NaN };
      const com = new Float64Array(T); for (const d of dev) for (let t = 0; t < T; t++) com[t] += d[t] / dev.length;
      let own = 0; const r = new Float64Array(T); for (const d of dev) { for (let t = 0; t < T; t++) r[t] = d[t] - com[t]; own += fmStd(r) / dev.length; }
      return { common: fmStd(com), own };
    });
  },
  fusedState(A) { return FM._stateFm(A).common; },
  swarmState(A) { return FM._stateFm(A).own; },
  // ---- the same two, from the SOUND: movement of the phase of harmonics 1..10
  _audioFm(A) {
    return A.memo('audioFm', () => {
      const h = A.harm(13), F = h.frames, tracks = [], wts = []; if (F < 8) return { common: NaN, own: NaN };
      for (let k = 1; k <= 10; k++) {
        const a = h.amp[k - 1], p = h.ph[k - 1], m = fmMean(a); if (!(m > 1e-5)) continue;
        const d = new Float64Array(F - 1), ok = new Uint8Array(F - 1);
        for (let t = 1; t < F; t++) { let dp = p[t] - p[t - 1]; while (dp > Math.PI) dp -= 2 * Math.PI; while (dp < -Math.PI) dp += 2 * Math.PI; d[t - 1] = 1200 * Math.log2(Math.max(0.5, 1 + dp * h.rate / (2 * Math.PI) / (k * A.f0))); ok[t - 1] = a[t] > 0.25 * m && a[t - 1] > 0.25 * m ? 1 : 0; }
        tracks.push({ d, ok }); wts.push(m);
      }
      if (tracks.length < 2) return { common: NaN, own: NaN };
      const T = F - 1, com = new Float64Array(T), cok = new Uint8Array(T);
      for (let t = 0; t < T; t++) { let s = 0, c = 0; for (const tr of tracks) if (tr.ok[t]) { s += tr.d[t]; c++; } if (c >= 2) { com[t] = s / c; cok[t] = 1; } }
      const cs = []; for (let t = 0; t < T; t++) if (cok[t]) cs.push(com[t]);
      let own = 0, oc = 0; for (const tr of tracks) { const r = []; for (let t = 0; t < T; t++) if (tr.ok[t] && cok[t]) r.push(tr.d[t] - com[t]); if (r.length > 4) { own += fmStd(r); oc++; } }
      return { common: fmStd(cs), own: oc ? own / oc : NaN };
    });
  },
  fusedAudio(A) { return FM._audioFm(A).common; },
  swarmAudio(A) { return FM._audioFm(A).own; },
  // ---- granular words (1 Dec 2026). Envelope every millisecond.
  _envFast(A) {                   // RMS over one pitch period (so that the pitch itself leaves no ripple), read every millisecond
    return A.memo('envFast', () => {
      const x = A.x, hop = Math.round(A.sr / 1000), W = Math.max(hop, Math.round(A.sr / A.f0)), n = Math.max(0, Math.floor((x.length - W) / hop)), e = new Float64Array(n), ps = new Float64Array(x.length + 1);
      for (let i = 0; i < x.length; i++) ps[i + 1] = ps[i] + x[i] * x[i];
      for (let t = 0; t < n; t++) e[t] = Math.sqrt(Math.max(0, ps[t * hop + W] - ps[t * hop]) / W);
      const srt = Float64Array.from(e).sort(); return { e, rate: A.sr / hop, p95: n ? srt[Math.floor(0.95 * (n - 1))] : 0, mean: fmMean(e) };
    });
  },
  fastMod(A) {                    // grainy, tuning: depth of loudness modulation between 15 and 150 Hz (too fast to hear as a pulse)
    const E = FM._envFast(A), e = E.e, n = Math.min(e.length, 2048), m = fmMean(e.subarray(0, n)); if (!(m > 1e-12)) return 0;
    const re = new Float64Array(2048), im = new Float64Array(2048); for (let t = 0; t < n; t++) re[t] = e[t] - m; fmFft(re, im);
    let pw = 0; for (let k = Math.ceil(15 * 2048 / E.rate); k <= Math.floor(150 * 2048 / E.rate); k++) { const a = 2 * Math.hypot(re[k], im[k]) / n; pw += a * a / 2; }
    return Math.sqrt(2 * pw) / m;
  },
  envCrest(A) { const E = FM._envFast(A); return E.mean > 1e-12 ? E.p95 / E.mean : NaN; },      // grainy, check: how far the loud moments stand above the average
  silenceShare(A) { const E = FM._envFast(A), th = 0.1 * E.p95; let c = 0; for (let t = 0; t < E.e.length; t++) if (E.e[t] < th) c++; return E.e.length ? c / E.e.length : NaN; },   // sparse, tuning: share of the time spent 20 dB under the loud moments
  eventRate(A) {                  // sparse, check (must fall): separate loud moments per second, from the rectified envelope
    const E = FM._envFast(A), e = E.e, hi = 0.5 * E.p95, lo = 0.2 * E.p95; let up = false, c = 0; for (let t = 0; t < e.length; t++) { if (!up && e[t] > hi) { up = true; c++; } else if (up && e[t] < lo) up = false; } return e.length ? c * E.rate / e.length : NaN; },
  scatterState(A) { const g = A.trace && A.trace.grain; return g && g.n ? g.absCents / g.n : 0; },       // scattered, tuning: mean detuning of the grains, from the STATE
  // ---- collective words (2 Dec 2026). Tuning measures read the STATE of the flock; check measures read the SOUND.
  orderState(A) { const tr = A.trace; if (!tr || !tr.psi || !tr.psi.length) return NaN; return fmMean(tr.psi); },     // aligned: polarization, 1 = one common direction
  speedState(A) {                 // drifting: mean speed of the particles, in units of the cruise speed
    const tr = A.trace; if (!tr || !tr.vx || !tr.vx.length) return NaN; let s = 0, c = 0;
    for (let t = 0; t < tr.vx.length; t++) for (let i = 0; i < tr.vx[t].length; i++) { s += Math.hypot(tr.vx[t][i], tr.vy[t][i]); c++; }
    return c ? s / c / tr.cruise : NaN;
  },
  stillState(A) { const s = FM.speedState(A); return Number.isFinite(s) ? 1 - Math.min(1, s) : NaN; },      // calm: 1 when nothing moves, 0 at the cruise speed or faster
  gatherState(A) {                // gathered: how many near neighbours a particle has, counted the way the particle counts them
    const tr = A.trace; if (!tr || !tr.x || !tr.x.length) return NaN; const LX = 1.3, r = tr.radius; let s = 0, c = 0;
    for (let t = 0; t < tr.x.length; t += Math.max(1, Math.floor(tr.x.length / 24))) { const X = tr.x[t], C = tr.c[t], N = X.length;
      for (let i = 0; i < N; i++) { let n = 0; for (let j = 0; j < N; j++) { if (j === i) continue; let dx = X[j] - X[i]; dx -= LX * Math.round(dx / LX); const d = Math.hypot(dx, 0.5 * (C[j] - C[i])); if (d < r) n += 1 - d / r; } s += n; c++; } }
    return c ? s / c : NaN;
  },
  kickState(A) {                  // agitated: how hard the velocities are shaken, in cruise speeds per root second (smooth motion gives almost nothing)
    const tr = A.trace; if (!tr || !tr.vx || tr.vx.length < 3) return NaN; let s = 0, c = 0; const dt = 1 / tr.rate;
    for (let t = 1; t < tr.vx.length; t++) for (let i = 0; i < tr.vx[t].length; i++) { const dx = tr.vx[t][i] - tr.vx[t - 1][i], dy = tr.vy[t][i] - tr.vy[t - 1][i]; s += dx * dx + dy * dy; c++; }
    return c ? Math.sqrt(s / c / dt) / tr.cruise : 0;
  },
  _logSpec(A) {                   // magnitude spectra on a log-frequency grid (48 points per octave, 150 Hz to 6 kHz), every 43 ms
    return A.memo('logSpec', () => {
      const x = A.x, N = 8192, hop = 2048, w = fmHann(N), re = new Float64Array(N), im = new Float64Array(N), fr = [], G = Math.floor(48 * Math.log2(6000 / 150));
      for (let st = 0; st + N <= x.length; st += hop) {
        for (let i = 0; i < N; i++) { re[i] = x[st + i] * w[i]; im[i] = 0; } fmFft(re, im);
        const g = new Float64Array(G);
        for (let k = 0; k < G; k++) { const b = 150 * Math.pow(2, k / 48) * N / A.sr, b0 = Math.floor(b), fa = b - b0; g[k] = (1 - fa) * Math.hypot(re[b0], im[b0]) + fa * Math.hypot(re[b0 + 1], im[b0 + 1]); }
        fr.push(g);
      }
      return fr;
    });
  },
  _shift(A) {                     // correlation between spectra 170 ms apart: without a shift, and at the best shift up to a sixth of an octave
    return A.memo('shift', () => {
      const fr = FM._logSpec(A), lag = 4, S = 8; let rig = 0, gain = 0, c = 0;
      for (let t = 0; t + lag < fr.length; t++) { const a = fr[t], b = fr[t + lag], G = a.length; let best = -1, zero = 0;
        for (let s = -S; s <= S; s++) { let ma = 0, mb = 0, n = 0; for (let k = S; k < G - S; k++) { ma += a[k]; mb += b[k + s]; n++; } ma /= n; mb /= n; let ab = 0, aa = 0, bb = 0; for (let k = S; k < G - S; k++) { const u = a[k] - ma, v = b[k + s] - mb; ab += u * v; aa += u * u; bb += v * v; } const r = aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0; if (r > best) best = r; if (s === 0) zero = r; }
        rig += best; gain += best - zero; c++; }
      return { rigidity: c ? rig / c : NaN, gain: c ? gain / c : NaN };
    });
  },
  rigidity(A) { return FM._shift(A).rigidity; },      // 1 when the spectrum keeps its shape while it moves (or stands still)
  glideGain(A) { return FM._shift(A).gain; },         // aligned, check: how much better a common shift in pitch explains the next spectrum than no shift does (0 for a still sound)
  specOccupancy(A) {              // gathered, check (must fall): share of the pitch axis (150 Hz to 6 kHz) that holds 90 % of the energy
    const fr = FM._logSpec(A); let tot = 0, c = 0;
    for (let t = 0; t < fr.length; t += 2) { const e = Float64Array.from(fr[t], v => v * v).sort().reverse(); let s = 0, all = 0; for (const v of e) all += v; if (!(all > 0)) continue; let k = 0; while (k < e.length && s < 0.9 * all) s += e[k++]; tot += k / e.length; c++; }
    return c ? tot / c : NaN;
  },
  // ---- charge (hidden state) and the one place it reaches the ear directly
  chargeSpread(A) { const tr = A.trace; if (!tr || !tr.c.length) return NaN; return fmStd(tr.c[tr.c.length - 1]); },
  stereoWidth(A) { let d = 0, s = 0; for (let i = 0; i < A.L.length; i++) { const a = A.L[i], b = A.R[i]; d += (a - b) * (a - b); s += (a + b) * (a + b); } return s > 0 ? Math.sqrt(d / s) : NaN; }
};

// Which measure belongs to which word. `full` is OUR definition of the word asked at degree 1, in the units of
// the tuning measure; `dir` is the direction in which the check measure has to move when the word is asked.
const FM_WORDS = {
  hollow:     { tune: 'oddEvenDb',    check: 'oddSharePeaks',     checkDir: 1,  full: 30,  unit: 'dB' },
  nasal:      { tune: 'formantShare', check: 'formantContrastDb', checkDir: 1,  full: 0.8, unit: 'share' },
  metallic:   { tune: 'inharmCents',  check: 'periodicity',       checkDir: -1, full: 20,  unit: 'cents' },
  fused:      { tune: 'fusedState',   check: 'fusedAudio',        checkDir: 1,  full: 20,  unit: 'cents (state)' },
  swarming:   { tune: 'swarmState',   check: 'swarmAudio',        checkDir: 1,  full: 30,  unit: 'cents (state)' },
  pulsing:    { tune: 'slowMod',      check: 'envAutocorr',       checkDir: 1,  full: 1.0, unit: 'depth' },
  shimmering: { tune: 'shimmer',      check: 'flux',              checkDir: 1,  full: 0.8, unit: 'depth' },
  airy:       { tune: 'noiseShare',   check: 'flatnessDb',        checkDir: 1,  full: 0.15, unit: 'share' },
  grainy:     { tune: 'fastMod',      check: 'envCrest',          checkDir: 1,  full: 1.4,  unit: 'depth' },
  sparse:     { tune: 'silenceShare', check: 'eventRate',         checkDir: -1, full: 0.3,  unit: 'share of time' },
  scattered:  { tune: 'scatterState', check: 'noiseShare',        checkDir: 1,  full: 70,   unit: 'cents (state)' },
  drifting:   { tune: 'speedState',   check: 'noiseShare',        checkDir: 1,  full: 1.0,  unit: 'cruise speeds (state)' },
  aligned:    { tune: 'orderState',   check: 'glideGain',         checkDir: 1,  full: 0.95, unit: 'polarization (state)' },
  gathered:   { tune: 'gatherState',  check: 'specOccupancy',     checkDir: -1, full: 9,    unit: 'near neighbours (state)' },
  calm:       { tune: 'stillState',   check: 'flux',              checkDir: -1, full: 1,    unit: 'stillness (state)' },
  agitated:   { tune: 'kickState',    check: 'flux',              checkDir: 1,  full: 5,    unit: 'cruise speeds per root s (state)' }
};
function fmAnalyse(o, formants) { return new FmAnalysis(o.L, o.R, o.sr, o.pitch, o.trace, formants); }
function fmAll(A) { const out = {}; for (const k of Object.keys(FM)) if (k[0] !== '_') out[k] = FM[k](A); return out; }

if (typeof module !== 'undefined') module.exports = { FM, FM_WORDS, FmAnalysis, fmAnalyse, fmAll, fmFft, fmMean, fmStd, fmModDepth };
