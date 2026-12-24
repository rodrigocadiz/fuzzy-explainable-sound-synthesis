// Fuzzy Particles, head-to-head of controllers on one engine (1 Dec 2026). Runs in Node and in the page.
// The same sentences go to several controllers. Each controller answers with word degrees and (optionally) a rule
// base. Every answer is rendered and measured against ONE reference: the word degrees annotated for the sentence.
//   hand        the annotated degrees, played by the hand-written rules (the rule-based controller, with perfect reading)
//   lexicon     degrees read from the sentence by a fixed word list ("Words only"), hand-written rules
//   retrieval   the worked example whose sentence shares most words with this one, as it stands
//   model       what the language model writes (page only)
//   random      a random answer that is valid under the schema: random words, degrees and rules
//   randomRules the annotated degrees, with random rules for those words
// THE SENTENCES AND THEIR ANNOTATIONS WERE WRITTEN BY THE IMPLEMENTING AGENT, NOT BY RODRIGO. He is to replace or correct them.
var _fbN = (typeof require !== 'undefined' && typeof module !== 'undefined');
var _fbC = _fbN ? require('./core.js') : null, _fbM = _fbN ? require('./measures.js') : null, _fbT = _fbN ? require('./tune.js') : null, _fbL = _fbN ? require('./llm.js') : null;
function fbDeps() {
  if (_fbN) return Object.assign({}, _fbC, _fbM, _fbT, _fbL);
  return { FP_WORDS, FP_GRAIN_WORDS, FP_RULES, fpRng, FM_WORDS, ftMeasure, ftTune, ftCourse, flWordsOnly, flParse, flExampleAnswer, flRandomRules, FL_EXAMPLES, FL_DEGREES, FL_DURATIONS };
}
const FB_SENTENCES = [
  { id: 's01', say: 'a very hollow tone', engine: 'additive', duration: 0, words: { hollow: 1 } },
  { id: 's02', say: 'somewhat nasal, clearly pulsing', engine: 'additive', duration: 0, words: { nasal: 0.5, pulsing: 0.75 } },
  { id: 's03', say: 'a metallic sound, like a bell', engine: 'additive', duration: 0, words: { metallic: 0.75 } },
  { id: 's04', say: 'airy and shimmering', engine: 'additive', duration: 0, words: { airy: 0.75, shimmering: 0.75 } },
  { id: 's05', say: 'one fused voice with vibrato, slightly hollow', engine: 'additive', duration: 0, words: { fused: 0.75, hollow: 0.25 } },
  { id: 's06', say: 'a very unstable crowd of partials, each going its own way', engine: 'additive', duration: 0, words: { swarming: 1 } },
  { id: 's07', say: 'a hollow tone that slowly becomes metallic', engine: 'additive', duration: 8, words: { hollow: 0.75, metallic: 0.75 }, course: { metallic: 1 } },
  { id: 's08', say: 'it begins pulsing and ends airy', engine: 'additive', duration: 8, words: { pulsing: 0.75, airy: 0.75 }, course: { pulsing: -1, airy: 1 } },
  { id: 's09', say: 'not hollow at all, but very airy', engine: 'additive', duration: 0, words: { airy: 1 } },
  { id: 's10', say: 'a cloud of tiny grains, sparse and scattered', engine: 'granular', duration: 0, words: { grainy: 0.75, sparse: 0.75, scattered: 0.75 } },
  { id: 's11', say: 'grainy and nasal', engine: 'granular', duration: 0, words: { grainy: 0.75, nasal: 0.75 } },
  { id: 's12', say: 'a smooth texture of grains that slowly thins out until it is sparse', engine: 'granular', duration: 8, words: { sparse: 0.75 }, course: { sparse: 1 } },
  // Added 2 Dec 2026 (also by the implementing agent): collective behaviour, and sentences in which a fixed word list has little to hold on to.
  { id: 's13', say: 'the partials glide together as one flock', engine: 'additive', duration: 0, words: { aligned: 1 } },
  { id: 's14', say: 'every partial wanders off in its own direction, with no order at all', engine: 'additive', duration: 0, words: { drifting: 0.75 } },
  { id: 's15', say: 'a turbulent, disordered cloud', engine: 'additive', duration: 0, words: { agitated: 0.75, drifting: 0.5 } },
  { id: 's16', say: 'it starts as an ordered flock and gradually falls apart into disorder', engine: 'additive', duration: 32, words: { aligned: 1, agitated: 0.75 }, course: { aligned: -1, agitated: 1 } },
  { id: 's17', say: 'chaos at first; little by little the partials agree on a direction', engine: 'additive', duration: 32, words: { aligned: 1, agitated: 0.75 }, course: { aligned: 1, agitated: -1 } },
  { id: 's18', say: 'the partials bunch up into a few knots and travel as one', engine: 'additive', duration: 0, words: { gathered: 0.75, aligned: 0.75 } },
  { id: 's19', say: 'like a clarinet heard through a breathing wind', engine: 'additive', duration: 0, words: { hollow: 0.75, airy: 0.5, pulsing: 0.25 } },
  { id: 's20', say: 'a flock of grains that scatters when it is disturbed near the end', engine: 'granular', duration: 32, words: { aligned: 1, agitated: 0.75 }, course: { aligned: -1, agitated: 1 } }
];
const FB_STOP = new Set(['a', 'an', 'the', 'and', 'of', 'it', 'is', 'that', 'with', 'but', 'at', 'all', 'its', 'like', 'into', 'then', 'until', 'one', 'each', 'in', 'on', 'to']);
const fbTokens = s => String(s).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(t => t && !FB_STOP.has(t)).map(t => t.replace(/(ing|ed|ly|s)$/, ''));
function fbRetrieve(say) {              // nearest worked example by shared words (Jaccard). No embeddings are used.
  const D = fbDeps(), q = new Set(fbTokens(say)); let best = null, bs = -1;
  for (const ex of D.FL_EXAMPLES) { const e = new Set(fbTokens(ex.say)); let inter = 0; for (const t of q) if (e.has(t)) inter++; const sc = inter / (q.size + e.size - inter || 1); if (sc > bs) { bs = sc; best = ex; } }
  const p = D.flParse(D.flExampleAnswer(best)); p.from = best.say; p.similarity = bs; return p;
}
function fbControllers(s, seed) {       // every controller that needs no language model
  const D = fbDeps(), rnd = D.fpRng(seed || 1), zero = () => { const w = {}; for (const k of D.FP_WORDS) w[k] = 0; return w; };
  const lex = D.flWordsOnly(s.say), ret = fbRetrieve(s.say);
  const rw = zero(), nW = 1 + Math.floor(rnd() * 3); for (let i = 0; i < nW; i++) rw[D.FP_WORDS[Math.floor(rnd() * D.FP_WORDS.length)]] = D.FL_DEGREES[1 + Math.floor(rnd() * 4)];
  return {
    hand: { engine: s.engine, duration: s.duration, words: Object.assign(zero(), s.words), rules: null },
    lexicon: { engine: D.FP_GRAIN_WORDS.some(w => lex[w] > 0) ? 'granular' : 'additive', duration: 0, words: lex, rules: null },
    retrieval: { engine: ret.engine, duration: ret.duration, words: ret.words, rules: ret.rules, from: ret.from },
    random: { engine: rnd() < 0.5 ? 'additive' : 'granular', duration: D.FL_DURATIONS[Math.floor(rnd() * D.FL_DURATIONS.length)], words: rw, rules: D.flRandomRules(rw, 2 + Math.floor(rnd() * 5), rnd) },
    randomRules: { engine: s.engine, duration: s.duration, words: Object.assign(zero(), s.words), rules: D.flRandomRules(s.words, 2 * Object.keys(s.words).length, rnd) }
  };
}
// One answer against the annotation. Strengths are tuned on seed 1 toward the controller's OWN words; everything is
// measured on seed 11 against the ANNOTATED words. Rules that read time are measured with time held at its end.
function fbEvaluate(s, c, opts) {
  opts = opts || {};
  const D = fbDeps(), none = {}; for (const w of D.FP_WORDS) none[w] = 0;
  const rules = c.rules && c.rules.length ? c.rules : undefined, engine = c.engine === 'granular' ? 'granular' : 'additive';
  const cfg = seed => ({ seed, engine, rules, words: c.words, timeHold: 1, stages: c.stages || undefined });
  const ref = D.ftMeasure({ seed: 11, engine: s.engine, words: none, timeHold: 1 });      // the plain sound of the engine the sentence was annotated for
  const score = m => { let e = 0, n = 0, spill = 0, ns = 0;
    for (const w of D.FP_WORDS) { const full = D.FM_WORDS[w].full, sc = Math.abs(full - ref[w]) || 1;
      if (s.words[w] > 0) { const tgt = ref[w] + s.words[w] * (full - ref[w]); e += Math.min(2, Number.isFinite(m[w]) ? Math.abs(m[w] - tgt) / sc : 2); n++; }
      else if (s.engine === 'granular' || !D.FP_GRAIN_WORDS.includes(w)) { spill += Math.min(2, Number.isFinite(m[w]) ? Math.abs(m[w] - ref[w]) / sc : 0); ns++; } }
    return { err: n ? e / n : NaN, spill: ns ? spill / ns : NaN }; };
  const un = D.ftMeasure(cfg(11)), out = { untuned: score(un) };
  // words the controller itself asked for whose rules do nothing measurable (less than a tenth of the way)
  const own = D.ftMeasure(Object.assign(cfg(11), { words: none })); let dead = 0, askedOwn = 0;
  for (const w of D.FP_WORDS) if (c.words[w] > 0) { askedOwn++; const full = D.FM_WORDS[w].full, d = c.words[w] * (full - own[w]); if (!(Math.abs(d) > 1e-12) || (un[w] - own[w]) / d < 0.1) dead++; }
  out.ownAsked = askedOwn; out.ownNoEffect = dead;
  let gain = {};
  if (opts.tune !== false && askedOwn) { const rep = D.ftTune(cfg(1), { maxEvals: opts.maxEvals || 30 }); gain = rep.gain; out.tuned = score(D.ftMeasure(Object.assign(cfg(11), { gain }))); out.evals = rep.evals; }
  else out.tuned = out.untuned;
  if (s.course) {                       // does the sound change in time the way the sentence says
    // Passes when the measure moves the way the sentence says, by more than 5 % of the word's range AND by more than
    // twice what the same sound does with time standing still (the measures of three windows differ a little by themselves).
    const cc = { seed: 11, engine, rules, words: c.words, gain, stages: c.stages || undefined }, cr = D.ftCourse(cc), c0 = D.ftCourse(cc, { hold: 0.5 }), res = {}; let ok = 0, n = 0;
    for (const w in s.course) { const v = cr[w], sc = Math.abs(D.FM_WORDS[w].full - ref[w]) || 1, d = (v[2] - v[0]) / sc, d0 = (c0[w][2] - c0[w][0]) / sc; res[w] = { thirds: v, change: d, still: d0, ok: Math.sign(d) === s.course[w] && Math.abs(d) > Math.max(0.05, 2 * Math.abs(d0)) }; n++; if (res[w].ok) ok++; }
    out.course = { ok, n, words: res };
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { FB_SENTENCES, fbControllers, fbEvaluate, fbRetrieve, fbTokens };
