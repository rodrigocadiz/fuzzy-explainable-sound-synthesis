// Fuzzy Particles, tuning of the rule strengths on the fly (phase 4, WP-D). No data, no gradients:
// render a short excerpt, measure it, compare with what the words ask for, nudge one strength up and down,
// keep the nudge that brings the measures closer, repeat. Only strengths change, within fixed bounds,
// so no rule can change direction and every sentence stays true.
//
// What "the words ask for": for a word asked at degree d, the target of its tuning measure is
//   plain + d x (full - plain)
// where `plain` is the measure of the same instrument with no word asked (same pitch, particles and seed)
// and `full` is our definition of the word at degree 1 (FM_WORDS in measures.js).
// The loss is the mean squared distance to the targets of the ASKED words, each in units of (full - plain).

var _ftC = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./core.js') : null;
var _ftM = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./measures.js') : null;
function ftDeps() {
  if (_ftC) return { FP_RULES: _ftC.FP_RULES, FP_WORDS: _ftC.FP_WORDS, lo: _ftC.FP_GAIN_MIN, hi: _ftC.FP_GAIN_MAX, render: _ftC.fpRenderOffline, preroll: _ftC.fpPreroll, stageSets: _ftC.fpStageSets, FLOCK: _ftC.FP_FLOCK_WORDS, FM: _ftM.FM, FM_WORDS: _ftM.FM_WORDS, analyse: _ftM.fmAnalyse };
  return { FP_RULES, FP_WORDS, lo: FP_GAIN_MIN, hi: FP_GAIN_MAX, render: fpRenderOffline, preroll: fpPreroll, stageSets: fpStageSets, FLOCK: FP_FLOCK_WORDS, FM, FM_WORDS, analyse: fmAnalyse };
}
function ftMeasure(cfg, seconds, extra) {      // the tuning measure of every word, for one setting
  const D = ftDeps(), pre = D.preroll(cfg), o = D.render(cfg, seconds || 3, pre ? { preroll: pre } : undefined), A = D.analyse(o), m = {};
  for (const w of D.FP_WORDS) m[w] = D.FM[D.FM_WORDS[w].tune](A);
  if (extra) for (const k of extra) m[k] = D.FM[k](A);
  return m;
}
// A generator, so that a page can let the screen breathe between renders. Yields { evals, loss, gain } and
// returns the full report.
function* ftTuneSteps(cfg, opts) {
  opts = opts || {};
  const D = ftDeps(), seconds = opts.seconds || 3, maxEvals = opts.maxEvals || 90, t0 = Date.now();
  const words = Object.assign({}, cfg.words || {}), asked = D.FP_WORDS.filter(w => words[w] > 0);
  const RULES = cfg.rules && cfg.rules.length ? cfg.rules : D.FP_RULES;      // the hand-written base, or one written from a sentence
  const gain = {}; for (const r of RULES) gain[r.id] = (cfg.gain && cfg.gain[r.id]) || 1;
  const start = Object.assign({}, gain);
  const ruleOn = cfg.ruleOn || {};
  const free = RULES.filter(r => asked.includes(r.word) && ruleOn[r.id] !== false).map(r => r.id);
  let evals = 0;
  const measure = g => { evals++; return ftMeasure(Object.assign({}, cfg, { words, gain: g }), seconds); };
  const none = {}; for (const w of D.FP_WORDS) none[w] = 0;
  const plain = ftMeasure(Object.assign({}, cfg, { words: none, gain }), seconds);
  const target = {}, scale = {};
  for (const w of asked) { const full = D.FM_WORDS[w].full; scale[w] = Math.abs(full - plain[w]) || 1; target[w] = plain[w] + words[w] * (full - plain[w]); }
  const lossOf = m => { let s = 0; for (const w of asked) { const e = (m[w] - target[w]) / scale[w]; s += Number.isFinite(e) ? e * e : 4; } return asked.length ? s / asked.length : 0; };
  let cur = measure(gain), loss = lossOf(cur);
  const before = cur, loss0 = loss, history = [{ evals, loss }], sens = {};
  for (const id of free) sens[id] = {};
  let step = opts.step || 1.5;
  yield { evals, loss, gain: Object.assign({}, gain) };
  while (asked.length && free.length && evals < maxEvals && step > 1.04 && loss > 1e-4) {
    let moved = false;
    for (const id of free) {
      if (evals >= maxEvals) break;
      const g0 = gain[id], trials = [];
      for (const g1 of [Math.min(D.hi, g0 * step), Math.max(D.lo, g0 / step)]) {
        if (Math.abs(g1 - g0) < 1e-9) { trials.push(null); continue; }
        const g = Object.assign({}, gain); g[id] = g1; const m = measure(g); trials.push({ g1, m, loss: lossOf(m) });
      }
      // by-product: which way each measure goes when this rule gets stronger (difference per doubling of strength)
      const up = trials[0] || { g1: g0, m: cur }, dn = trials[1] || { g1: g0, m: cur };
      if (up.g1 > dn.g1) for (const w of D.FP_WORDS) { const d = (up.m[w] - dn.m[w]) / Math.log2(up.g1 / dn.g1); if (Number.isFinite(d)) (sens[id][w] = sens[id][w] || []).push(d); }
      let best = null; for (const t of trials) if (t && t.loss < loss - 1e-7 && (!best || t.loss < best.loss)) best = t;
      if (best) { gain[id] = best.g1; cur = best.m; loss = best.loss; moved = true; history.push({ evals, loss, id, gain: best.g1 }); }
      yield { evals, loss, gain: Object.assign({}, gain) };
    }
    if (!moved) step = Math.sqrt(step);
  }
  const report = { asked, free, words, gainStart: start, gain, plain, target, scale, before, after: cur, loss0, loss1: loss, evals, ms: Date.now() - t0, history, sens: {}, notReached: [], atBound: [] };
  for (const id of free) { report.sens[id] = {}; for (const w in sens[id]) { const a = sens[id][w]; report.sens[id][w] = a.reduce((x, y) => x + y, 0) / a.length; } }
  for (const w of asked) if (Math.abs(cur[w] - target[w]) / scale[w] > 0.1) report.notReached.push(w);     // more than 10 % of the word's range away
  for (const id of free) if (gain[id] <= D.lo * 1.001 || gain[id] >= D.hi * 0.999) report.atBound.push(id);
  return report;
}
function ftTune(cfg, opts) { const it = ftTuneSteps(cfg, opts); let r = it.next(); while (!r.done) r = it.next(); return r.value; }

if (typeof module !== 'undefined') module.exports = { ftTune, ftTuneSteps, ftMeasure };

// ---------------------------------------------------------------- the course of a sound in time (1 Dec 2026)
// One pass of time from 0 to 1 over `seconds`, cut in three equal parts; the tuning measure of every word in each part.
// It answers "does the sound change the way the rules say": a word whose rules read 'late' has to measure more in the
// last third than in the first. The shape rules are left out (the sound is rendered as one loop), so that fading in
// and out does not disturb the measures. Scattered is read from the grain statistics, which are not kept per part.
function ftCourse(cfg, opts) {
  opts = opts || {};
  const D = ftDeps(), flock = D.preroll(Object.assign({}, cfg, { mode: 'loop', timeHold: -1 })) > 0, seconds = opts.seconds || (flock ? 30 : 9);      // a flock needs time: 30 s when rules read the neighbours
  const o = D.render(Object.assign({}, cfg, { mode: 'loop', timeSpan: seconds, timeHold: opts.hold === undefined ? -1 : opts.hold }), seconds, { settle: 0 });       // opts.hold: time standing still, as a control
  const n = o.L.length, out = {}, tr = o.trace;
  for (const w of D.FP_WORDS) out[w] = [];
  for (let k = 0; k < 3; k++) {
    const a = Math.floor(k * n / 3), b = Math.floor((k + 1) * n / 3), ta = a / o.sr, tb = b / o.sr, idx = [];
    for (let i = 0; i < tr.t.length; i++) if (tr.t[i] >= ta && tr.t[i] < tb) idx.push(i);
    const sub = { t: idx.map(i => tr.t[i]), f: idx.map(i => tr.f[i]), a: idx.map(i => tr.a[i]), c: idx.map(i => tr.c[i]), fire: idx.map(i => tr.fire[i]), band: idx.map(i => tr.band[i]), grain: null, vx: idx.map(i => tr.vx[i]), vy: idx.map(i => tr.vy[i]), x: idx.map(i => tr.x[i]), psi: idx.map(i => tr.psi[i]), cruise: tr.cruise, radius: tr.radius, rate: tr.rate };
    const A = D.analyse({ L: o.L.subarray(a, b), R: o.R.subarray(a, b), sr: o.sr, pitch: o.pitch, trace: sub });
    for (const w of D.FP_WORDS) out[w].push(w === 'scattered' ? NaN : D.FM[D.FM_WORDS[w].tune](A));
  }
  return out;
}
// What the rules themselves say about each word's course: +1 if its rules read late or end, -1 if early or start, 0 if neither or both.
function ftCourseClaim(rules) {
  const D = ftDeps(), claim = {};
  for (const w of D.FP_WORDS) { let up = false, down = false; for (const r of (rules || D.FP_RULES)) if (r.word === w) { if (r.ante.some(k => k === 'time.late' || k === 'time.end')) up = true; if (r.ante.some(k => k === 'time.early' || k === 'time.start')) down = true; } claim[w] = up && !down ? 1 : down && !up ? -1 : 0; }
  return claim;
}

// ---------------------------------------------------------------- a sound against its plan of stages (2 Dec 2026)
// The sound is rendered once, as it will be heard (finite, with its stages). Each word the plan uses is measured in
// the core of every stage, the part outside the transitions, and compared with what the plan asks there:
//   timbre words      plain + degree x (full - plain), as in the tuning
//   collective words  the degree is a rate, so the target is put on the state: degree x full; for aligned, from the
//                     polarization of random directions (1 / sqrt N) when anything in the stage moves the particles
// Three verdicts: the error per stage (share of the word's range); "order": where the plan changes a word by a quarter
// or more between two stages, does the tuning measure move that way by a tenth of the range or more; "check": the
// same on the check measure, which the tuning never sees. And the level: is a silent stage 30 dB under the loudest.
function ftStages(cfg, plan, opts) {
  opts = opts || {};
  const D = ftDeps(), T = plan.duration, sets = D.stageSets(plan.stages), c = Object.assign({}, cfg, { mode: 'finite', timeSpan: T, timeHold: -1, engine: plan.engine, stages: plan.stages.map(x => ({ name: x.name, share: x.share, arrive: x.arrive })) });
  const o = D.render(c, T, { settle: 0 }), tr = o.trace, anyFlock = plan.stages.some(x => D.FLOCK.some(w => x.words[w] > 0)),
    // not measured here: scattered (its measure is not kept per part) and, when the plan moves the particles, swarming (its measure reads every movement of pitch as swarming)
    used = D.FP_WORDS.filter(w => plan.stages.some(x => x.words[w] > 0) && w !== 'scattered' && !(w === 'swarming' && anyFlock));
  const plain = opts.plain || ftMeasure({ seed: cfg.seed, engine: plan.engine, pitch: cfg.pitch, particles: cfg.particles, words: {} }, 3, used.map(w => D.FM_WORDS[w].check));
  const base = 1 / Math.sqrt(o.particles), res = [];
  sets.forEach((s, k) => {
    let t0 = (s.a + s.ha) * T, t1 = (s.b - s.hb) * T; if (t1 - t0 < 0.6) { const m = 0.5 * (s.a + s.b) * T; t0 = Math.max(0, m - 0.3); t1 = Math.min(T, m + 0.3); }
    const a = Math.floor(t0 * o.sr), b = Math.min(o.L.length, Math.floor(t1 * o.sr)), idx = []; for (let i = 0; i < tr.t.length; i++) if (tr.t[i] >= t0 && tr.t[i] < t1) idx.push(i);
    const pick = arr => idx.map(i => arr[i]), sub = { t: pick(tr.t), f: pick(tr.f), a: pick(tr.a), c: pick(tr.c), fire: pick(tr.fire), band: pick(tr.band), grain: null, vx: pick(tr.vx), vy: pick(tr.vy), x: pick(tr.x), psi: pick(tr.psi), cruise: tr.cruise, radius: tr.radius, rate: tr.rate };
    const A = D.analyse({ L: o.L.subarray(a, b), R: o.R.subarray(a, b), sr: o.sr, pitch: o.pitch, trace: sub }), st = plan.stages[k], words = {}; let e = 0;
    for (let i = a; i < b; i++) e += o.L[i] * o.L[i] + o.R[i] * o.R[i];
    const moving = D.FLOCK.some(w => st.words[w] > 0);
    for (const w of used) { const W = D.FM_WORDS[w], d = st.words[w] || 0, got = D.FM[W.tune](A), chk = D.FM[W.check](A), flock = D.FLOCK.includes(w);
      const zero = flock ? (w === 'aligned' && moving ? base : w === 'gathered' ? plain[w] : 0) : plain[w], target = w === 'calm' && !d && !moving ? got : zero + d * (W.full - zero),      // a stage in which nothing moves the particles is still whether calm is asked or not
        range = Math.abs(W.full - (flock && w !== 'gathered' ? 0 : plain[w])) || 1;
      words[w] = { asked: d, got, target, err: Number.isFinite(got) ? Math.min(2, Math.abs(got - target) / range) : NaN, check: chk, range }; }
    res.push({ name: st.name, t0, t1, loud: st.loud, levelDb: 10 * Math.log10(e / (2 * Math.max(1, b - a)) + 1e-12), words });
  });
  const top = Math.max(...res.map(r => r.levelDb)); let ne = 0, se = 0; const order = [], check = [], level = [];
  for (const r of res) { if (r.loud === 'silent') continue; for (const w of used) if (Number.isFinite(r.words[w].err)) { se += r.words[w].err; ne++; } }      // a silent stage has no timbre to measure
  for (let k = 1; k < res.length; k++) for (const w of used) { if (res[k].loud === 'silent' || res[k - 1].loud === 'silent') continue; const dd = res[k].words[w].asked - res[k - 1].words[w].asked; if (Math.abs(dd) < 0.25) continue;
    const dg = (res[k].words[w].got - res[k - 1].words[w].got) / res[k].words[w].range, dc = res[k].words[w].check - res[k - 1].words[w].check, dir = D.FM_WORDS[w].checkDir;
    order.push({ word: w, from: k, to: k + 1, asked: dd, moved: dg, ok: Math.sign(dg) === Math.sign(dd) && Math.abs(dg) >= 0.1 }); check.push({ word: w, from: k, to: k + 1, ok: Math.sign(dc * dir) === Math.sign(dd) }); }
  res.forEach((r, k) => { if (r.loud === 'silent') level.push({ stage: k + 1, under: top - r.levelDb, ok: top - r.levelDb >= 30 }); else if (r.loud === 'soft') level.push({ stage: k + 1, under: top - r.levelDb, ok: top - r.levelDb >= 6 }); });
  const cnt = a => ({ ok: a.filter(x => x.ok).length, n: a.length, list: a });
  return { stages: res, err: ne ? se / ne : NaN, order: cnt(order), check: cnt(check), level: cnt(level), plain, sound: opts.keep ? o : null };
}
// Tuning against the plan: one strength per word and stage (it multiplies every rule that serves that word in that
// stage), found by the same search as before, now on the error summed over all stages. Tuned on one seed.
function ftTuneStages(cfg, plan, opts) {
  opts = opts || {};
  const D = ftDeps(), rules = cfg.rules, groups = {}; for (const r of rules) if (r.stage && r.word !== 'shape') (groups[r.word + '@' + r.stage] = groups[r.word + '@' + r.stage] || []).push(r.id);
  const keys = Object.keys(groups), mult = {}; for (const k of keys) mult[k] = 1;
  const gainOf = m => { const g = {}; for (const k of keys) for (const id of groups[k]) g[id] = m[k]; return g; };
  let evals = 0, plain = null; const run = m => { evals++; const r = ftStages(Object.assign({}, cfg, { gain: gainOf(m) }), plan, { plain }); plain = r.plain; return r; };
  const first = run(mult); let cur = first, step = 1.6; const maxEvals = opts.maxEvals || 30;
  while (keys.length && evals < maxEvals && step > 1.08) { let moved = false;
    for (const k of keys) { if (evals >= maxEvals) break; let best = null;
      for (const g1 of [Math.min(D.hi, mult[k] * step), Math.max(D.lo, mult[k] / step)]) { if (Math.abs(g1 - mult[k]) < 1e-9) continue; const m = Object.assign({}, mult); m[k] = g1; const r = run(m); if (r.err < cur.err - 1e-6 && (!best || r.err < best.r.err)) best = { g1, r }; }
      if (best) { mult[k] = best.g1; cur = best.r; moved = true; } }
    if (!moved) step = Math.sqrt(step); }
  return { gain: gainOf(mult), strengths: mult, before: first, after: cur, evals };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { ftCourse, ftCourseClaim, ftStages, ftTuneStages });
