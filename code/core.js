// Fuzzy Particles, sound core. Plain JavaScript, no dependencies.
// The same text runs in the audio thread (AudioWorklet) and, as a fallback, on the page.
// Two engines share one interface (set, render, snapshot):
//   WordParticles   the new idea: particles are the partials of one sound, rules are written in
//                   perceptual words, and the words are the synthesizer's own parameters.
//   Particles2006   a port of the Pd patches particle.pd / multiple-particles(-time).pd, with the
//                   original .fis rule bases evaluated the way the 2006 fuzzylib evaluated them.

function fpRng(seed) {            // mulberry32, seeded so a run can be repeated
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fpClamp(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }
function fpTri(x, a, b, c) {
  if (x === b) return 1;
  if (x <= a || x >= c) return 0;
  return x < b ? (x - a) / (b - a) : (c - x) / (c - b);
}

// ---------------------------------------------------------------- .fis reader (MATLAB format)
function parseFis(text) {
  const sys = { name: '', inputs: [], outputs: [], rules: [] };
  let cur = null, section = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const sec = line.match(/^\[(\w+?)(\d*)\]$/);
    if (sec) {
      section = sec[1];
      if (section === 'Input' || section === 'Output') {
        cur = { name: '', range: [0, 1], mfs: [] };
        (section === 'Input' ? sys.inputs : sys.outputs).push(cur);
      }
      continue;
    }
    if (section === 'System') {
      const m = line.match(/^Name='(.*)'/); if (m) sys.name = m[1];
    } else if (section === 'Input' || section === 'Output') {
      let m;
      if ((m = line.match(/^Name='(.*)'/))) cur.name = m[1];
      else if ((m = line.match(/^Range=\[(.*)\]/))) cur.range = m[1].trim().split(/\s+/).map(Number);
      else if ((m = line.match(/^MF\d+='(.*)':'(\w+)',\[(.*)\]/)))
        cur.mfs.push({ name: m[1], type: m[2], p: m[3].trim().split(/\s+/).map(Number) });
    } else if (section === 'Rules') {
      const m = line.match(/^([-\d\s.]+),\s*([-\d\s.]+)\(([\d.]+)\)\s*:\s*(\d)/);
      if (m) sys.rules.push({
        ante: m[1].trim().split(/\s+/).map(Number),
        cons: m[2].trim().split(/\s+/).map(Number),
        weight: Number(m[3]), op: Number(m[4])
      });
    }
  }
  return sys;
}
function fisMf(mf, x) {
  const p = mf.p;
  if (mf.type === 'trimf') return fpTri(x, p[0], p[1], p[2]);
  if (mf.type === 'trapmf') {
    if (x <= p[0] || x >= p[3]) return 0;
    if (x < p[1]) return (x - p[0]) / (p[1] - p[0]);
    if (x <= p[2]) return 1;
    return (p[3] - x) / (p[3] - p[2]);
  }
  if (mf.type === 'gaussmf') { const d = (x - p[1]) / p[0]; return Math.exp(-0.5 * d * d); }
  return 0;
}
// Mamdani evaluation as the 2006 fuzzylib did it, whatever the .fis header says:
// AND = min, OR = max; each rule clips its output set at the firing strength; rules are joined
// with the probabilistic sum a + b - ab; centroid over the output range, sampled.
// An output that no rule fires returns NaN, and the caller keeps the previous value.
class FisSystem {
  constructor(text, samples) {
    this.sys = parseFis(text);
    this.M = samples || 101;
    const s = this.sys;
    this.outX = []; this.outMf = [];
    for (const o of s.outputs) {
      const xs = new Float64Array(this.M);
      for (let k = 0; k < this.M; k++) xs[k] = o.range[0] + (o.range[1] - o.range[0]) * k / (this.M - 1);
      this.outX.push(xs);
      this.outMf.push(o.mfs.map(mf => { const v = new Float64Array(this.M); for (let k = 0; k < this.M; k++) v[k] = fisMf(mf, xs[k]); return v; }));
    }
    this.dof = new Float64Array(s.rules.length);
    this.agg = new Float64Array(this.M);
    this.out = new Float64Array(s.outputs.length);
  }
  eval(inp) {
    const s = this.sys, R = s.rules, M = this.M;
    for (let r = 0; r < R.length; r++) {
      const rule = R[r]; let mn = 10, mx = -10;
      for (let j = 0; j < rule.ante.length; j++) {
        const a = rule.ante[j]; if (!a) continue;
        let d = fisMf(s.inputs[j].mfs[Math.abs(a) - 1], inp[j]);
        if (a < 0) d = 1 - d;
        if (d > mx) mx = d; if (d < mn) mn = d;
      }
      const d = rule.op === 2 ? mx : mn;
      this.dof[r] = (d === 10 || d === -10) ? 0 : d;
    }
    for (let o = 0; o < s.outputs.length; o++) {
      const agg = this.agg; agg.fill(0); let fired = false;
      for (let r = 0; r < R.length; r++) {
        const d = this.dof[r], c = R[r].cons[o];
        if (d <= 0 || !c) continue;
        const mf = this.outMf[o][Math.abs(c) - 1], w = R[r].weight; fired = true;
        for (let k = 0; k < M; k++) { const t = Math.min(mf[k], d) * w; agg[k] = agg[k] + t - agg[k] * t; }
      }
      if (!fired) { this.out[o] = NaN; continue; }
      let num = 0, den = 0; const xs = this.outX[o];
      for (let k = 0; k < M; k++) { num += xs[k] * agg[k]; den += agg[k]; }
      this.out[o] = den > 0 ? num / den : NaN;
    }
    return this.out;
  }
}
function fisRuleText(sys, r) {
  const rule = sys.rules[r], a = [], c = [];
  rule.ante.forEach((v, j) => { if (v) a.push(sys.inputs[j].name + (v < 0 ? ' is not ' : ' is ') + sys.inputs[j].mfs[Math.abs(v) - 1].name); });
  rule.cons.forEach((v, j) => { if (v) c.push(sys.outputs[j].name + ' is ' + sys.outputs[j].mfs[Math.abs(v) - 1].name); });
  return 'IF ' + a.join(rule.op === 2 ? ' OR ' : ' AND ') + ' THEN ' + c.join(', ');
}

// ---------------------------------------------------------------- the new idea: word particles
const FP_GRAIN_WORDS = ['grainy', 'sparse', 'scattered'];       // words that only mean something when the particles are grain streams
// Collective words (2 Dec 2026). They are reached only through rules in which a particle reads its neighbours,
// in the plane the cloud view shows: register (log frequency) across, charge (stereo position) up.
const FP_FLOCK_WORDS = ['drifting', 'aligned', 'gathered', 'agitated', 'calm'];
const FP_WORDS = ['hollow', 'nasal', 'metallic', 'fused', 'swarming', 'pulsing', 'shimmering', 'airy'].concat(FP_GRAIN_WORDS, FP_FLOCK_WORDS);
// Outputs. Every rule adds its share (firing x value x strength): a zero-order Sugeno system with weighted sum.
//   level   dB added to the particle's level          bend     cents x 30, a slow movement of pitch
//   stretch cents x 150, a lasting shift of pitch     restless 0..1, how much the particle jitters
//   band    0..1, how much of the particle is a band of noise around its frequency instead of a sine
//   charge  units per second: positive moves the particle's charge away from the mean charge of the cloud,
//           negative moves it toward that mean. Charge is hidden state: it is not heard directly, it places
//           the particle in space, it decides which metallic rule applies, and it enters the influence.
// Inputs added in phase 4: influence (the external influence of 2005 and 2006), 1 when the particle sits
// with the cloud in register and in charge, 0 when it is far from it.
// Strength (phase 4): one positive number per rule, 1 by default, bounded by FP_GAIN_MIN and FP_GAIN_MAX.
// It multiplies the rule's value. Tuning changes strengths only, so a rule can get weaker or stronger
// but can never change direction: the sentence stays true.
const FP_GAIN_MIN = 0.25, FP_GAIN_MAX = 4;
const FP_RULES = [
  { id: 'H1', word: 'hollow',     ante: ['slot.even'],        out: 'level',    val: -40,  then: 'it fades' },
  { id: 'H2', word: 'hollow',     ante: ['slot.odd'],         out: 'level',    val: 3,    then: 'it grows a little' },
  { id: 'N1', word: 'nasal',      ante: ['formant.near'],     out: 'level',    val: 14,   then: 'it grows' },
  { id: 'N2', word: 'nasal',      ante: ['formant.far'],      out: 'level',    val: -14,  then: 'it fades' },
  { id: 'M1', word: 'metallic',   ante: ['register.high'],    out: 'stretch',  val: 1.0,  then: 'it moves well above its harmonic' },
  { id: 'M2', word: 'metallic',   ante: ['register.middle'],  out: 'stretch',  val: 0.35, then: 'it moves slightly above its harmonic' },
  // M3 (IF my charge is negative THEN it is pulled below) was removed on 2 Dec 2026: it read the charges, which are drawn
  // from the seed, so strengths tuned on one seed did not carry to another (results/phase4_metallic.json). The effect
  // 'pulled below' stays in the menus.
  { id: 'F1', word: 'fused',      ante: ['shared clock.high'], out: 'bend',    val: 1,    then: 'it bends up' },
  { id: 'F2', word: 'fused',      ante: ['shared clock.low'],  out: 'bend',    val: -1,   then: 'it bends down' },
  { id: 'F3', word: 'fused',      ante: ['influence.low'],    out: 'charge',   val: -1.5, then: 'its charge moves toward the cloud' },
  { id: 'S1', word: 'swarming',   ante: ['own clock.high'],   out: 'bend',     val: 1.4,  then: 'it bends up' },
  { id: 'S2', word: 'swarming',   ante: ['own clock.low'],    out: 'bend',     val: -1.4, then: 'it bends down' },
  { id: 'S3', word: 'swarming',   ante: ['influence.high'],   out: 'charge',   val: 1.5,  then: 'its charge moves away from the cloud' },
  { id: 'P1', word: 'pulsing',    ante: ['pulse clock.low'],  out: 'level',    val: -36,  then: 'it fades' },
  { id: 'Z1', word: 'shimmering', ante: ['own fast clock.low'], out: 'level',  val: -30,  then: 'it fades' },
  { id: 'A1', word: 'airy',       ante: ['register.high'],    out: 'restless', val: 1.0,  then: 'it becomes restless' },
  { id: 'A2', word: 'airy',       ante: ['register.middle'],  out: 'restless', val: 0.5,  then: 'it becomes somewhat restless' },
  { id: 'A3', word: 'airy',       ante: ['register.high'],    out: 'band',     val: 1.0,  then: 'it spreads into a band of noise' },
  { id: 'A4', word: 'airy',       ante: ['register.middle'],  out: 'band',     val: 0.5,  then: 'it spreads somewhat into noise' },
  // Granular engine (1 Dec 2026): the same particles, each one a stream of grains instead of a continuous sine.
  // Outputs: grain (octaves of grain length), density (octaves of grains per second), jitter 0..1 (irregular onsets),
  // scatter (x 200 cents, each grain detuned at random). They do nothing when the particles are partials.
  { id: 'G1', word: 'grainy',     ante: ['any'],              out: 'grain',    val: -2.5, then: 'its grains get short' },
  { id: 'Q1', word: 'sparse',     ante: ['any'],              out: 'density',  val: -2.5, then: 'it gives fewer grains' },
  { id: 'X1', word: 'scattered',  ante: ['any'],              out: 'jitter',   val: 1.0,  then: 'its grains come at irregular times' },
  { id: 'X2', word: 'scattered',  ante: ['register.middle'],  out: 'scatter',  val: 0.5,  then: 'its grains scatter a little in pitch' },
  { id: 'X3', word: 'scattered',  ante: ['register.high'],    out: 'scatter',  val: 1.0,  then: 'its grains scatter in pitch' },
  // Flock (2 Dec 2026): the Vicsek interaction written as rules. Every particle has a velocity in the plane
  // (register, charge). These rules do not set a value: they change the velocity, and the velocity moves the
  // particle. Outputs: thrust (x cruise speed per second, along the particle's own heading; negative brakes),
  // align (per second, toward the mean velocity of the near neighbours), approach and avoid (x cruise speed per
  // second, toward the group within three radii, away from the very close neighbours), kick (a random push,
  // x cruise speed per root second), centre (x cruise speed per second, toward the middle of the charge axis).
  // One thing is not a rule: friction. A particle that no rule pushes loses its speed (FP_FRICTION).
  { id: 'D1', word: 'drifting',   ante: ['speed.slow'],       out: 'thrust',   val: 6,    then: 'it speeds up' },
  { id: 'D2', word: 'drifting',   ante: ['speed.fast'],       out: 'thrust',   val: -4,   then: 'it slows down' },
  { id: 'D3', word: 'drifting',   ante: ['charge.extreme'],   out: 'centre',   val: 6,    then: 'it turns back toward the centre' },
  { id: 'L2', word: 'aligned',    ante: ['speed.slow'],       out: 'thrust',   val: 6,    then: 'it speeds up' },
  { id: 'L1', word: 'aligned',    ante: ['neighbour.near'],   out: 'align',    val: 6,    then: 'it takes the direction of its neighbours' },
  { id: 'L3', word: 'aligned',    ante: ['charge.extreme'],   out: 'centre',   val: 6,    then: 'it turns back toward the centre' },
  { id: 'C1', word: 'gathered',   ante: ['any'],              out: 'approach', val: 5,    then: 'it moves toward the particles around it' },
  { id: 'C2', word: 'gathered',   ante: ['neighbour.very close'], out: 'avoid', val: 6,   then: 'it moves away from them' },
  { id: 'T1', word: 'agitated',   ante: ['any'],              out: 'kick',     val: 6,    then: 'it is pushed at random' },
  // Calm (2 Dec 2026, after listening: what was called calm was an ordered flock still gliding). The particles stop
  // and go back to their harmonics. Output home: x cruise speed per second, toward the particle's own harmonic slot.
  { id: 'K1', word: 'calm',       ante: ['speed.moving'],     out: 'thrust',   val: -6,   then: 'it slows down' },
  { id: 'K2', word: 'calm',       ante: ['home.far'],         out: 'home',     val: 4,    then: 'it returns toward its harmonic' },
  // Shape: how a sound with a duration begins, evolves and ends. These three only act when the sound is finite.
  { id: 'E1', word: 'shape',      ante: ['time.start'],       out: 'level',    val: -40,  then: 'it is held back' },
  { id: 'E2', word: 'shape',      ante: ['time.end'],         out: 'level',    val: -40,  then: 'it fades away' },
  { id: 'E3', word: 'shape',      ante: ['time.late', 'register.high'], out: 'level', val: -14, then: 'it fades' }
];
const FP_PHASE4_RULES = ['F3', 'S3', 'A3', 'A4', 'E1', 'E2', 'E3', 'G1', 'Q1', 'X1', 'X2', 'X3', 'D1', 'D2', 'D3', 'L1', 'L2', 'L3', 'C1', 'C2', 'T1', 'K1', 'K2'];
const FP_FLOCK_OUTS = ['thrust', 'align', 'approach', 'avoid', 'kick', 'centre', 'home'];
const FP_FLOCK_RULES = ['D1', 'D2', 'D3', 'L1', 'L2', 'L3', 'C1', 'C2', 'T1', 'K1', 'K2'];
const FP_FRICTION = 0.5;       // seconds: a particle that no rule pushes loses its speed with this time constant
const FP_MARGIN = 0.15;        // the register axis runs from -FP_MARGIN to 1 + FP_MARGIN and closes on itself; particles fade in the margins
const FP_GRAIN_OUTS = ['grain', 'density', 'jitter', 'scatter'];     // rules that did not exist in the page of 27 November
const FP_COND_TEXT = {
  'neighbour.near': 'a neighbour is near', 'neighbour.very close': 'a neighbour is very close', 'neighbour.absent': 'no neighbour is near',
  'neighbours.rising': 'my neighbours are rising in pitch', 'neighbours.falling': 'my neighbours are falling in pitch', 'neighbours.still': 'my neighbours stay in place',
  'neighbours.louder': 'my neighbours are louder than me', 'neighbours.softer': 'my neighbours are softer than me',
  'speed.slow': 'I move slowly', 'speed.fast': 'I move fast', 'speed.moving': 'I move', 'home.far': 'I am far from my harmonic', 'charge.extreme': 'my charge is extreme (far left or far right)'
};
function fpRuleText(r, stageNames) {
  const a = r.ante.filter(k => k !== 'any').map(k => { if (k.slice(0, 6) === 'stage.') { const n = +k.slice(6), nm = stageNames && stageNames[n - 1]; return 'the sound is in stage ' + n + (nm ? ' (' + nm + ')' : ''); } if (FP_COND_TEXT[k]) return FP_COND_TEXT[k]; const p = k.split('.'); return (p[0] === 'slot' ? 'my slot' : p[0] === 'register' ? 'my register' : p[0] === 'charge' ? 'my charge' : p[0] === 'formant' ? 'a formant' : p[0] === 'influence' ? 'the influence of the cloud on me' : p[0] === 'time' ? 'time' : 'the ' + p[0]) + ' is ' + p[1]; });
  return [r.word === 'shape' ? 'IF the sound has a duration' : 'IF you want ' + r.word + (r.deg !== undefined && r.deg < 1 ? ' (' + r.deg + ')' : '')].concat(a).join(' AND ') + ' THEN ' + r.then;
}

// The menus a rule can be written from (phase 4, WP-E). A rule is three choices: the word it serves, one or
// two conditions, and one effect. The hand-written rules above are built from the same conditions; their
// effects are close to these but were set by hand. Each entry carries the one-line meaning given to a
// language model and shown in the page.
const FP_CONDS = {
  'any': 'always true: the rule applies to every particle',
  'slot.even': 'the particle sits on an even harmonic (2, 4, 6, ...)',
  'slot.odd': 'the particle sits on an odd harmonic (1, 3, 5, ...)',
  'register.low': 'the particle is among the lowest partials',
  'register.middle': 'the particle is in the middle of the spectrum',
  'register.high': 'the particle is among the highest partials',
  'formant.near': 'the particle is close to a vowel formant (1000 or 2500 Hz)',
  'formant.far': 'the particle is far from the vowel formants',
  'charge.negative': 'the charge of the particle is negative: it sits to the left in the stereo field (about half of the particles at the start)',
  'charge.positive': 'the charge of the particle is positive: it sits to the right',
  'influence.high': 'the particle sits with the rest of the cloud',
  'influence.low': 'the particle is an outlier, far from the rest of the cloud',
  'shared clock.high': 'a slow oscillation shared by all particles is in its upper half (use with .low for a common vibrato)',
  'shared clock.low': 'the shared oscillation is in its lower half',
  'pulse clock.high': 'a pulse shared by all particles is on',
  'pulse clock.low': 'the shared pulse is off (fade here to make the whole sound pulse)',
  'own clock.high': 'the slow private oscillation of this particle is in its upper half (each particle has its own)',
  'own clock.low': 'the private slow oscillation is in its lower half',
  'own fast clock.high': 'the fast private flicker of this particle is on',
  'own fast clock.low': 'the fast private flicker is off (fade here to make particles flicker independently)',
  'neighbour.near': 'at least one other particle is near this one in the plane of register and charge',
  'neighbour.very close': 'another particle is almost on top of this one',
  'neighbour.absent': 'no other particle is near: the particle is on its own',
  'neighbours.rising': 'the near neighbours of the particle are moving up in pitch',
  'neighbours.falling': 'the near neighbours are moving down in pitch',
  'neighbours.still': 'the near neighbours are not moving in pitch',
  'neighbours.louder': 'the near neighbours are louder than this particle',
  'neighbours.softer': 'the near neighbours are softer than this particle',
  'speed.slow': 'the particle moves more slowly than the cruise speed (or not at all)',
  'speed.fast': 'the particle moves faster than the cruise speed',
  'charge.extreme': 'the particle is far to the left or far to the right',
  'speed.moving': 'the particle is moving at all (full at the cruise speed)',
  'home.far': 'the particle has wandered away from its harmonic',
  'stage.1': 'the sound is in stage 1 of the plan (only when the answer has stages)',
  'stage.2': 'the sound is in stage 2 of the plan',
  'stage.3': 'the sound is in stage 3 of the plan',
  'stage.4': 'the sound is in stage 4 of the plan',
  'stage.5': 'the sound is in stage 5 of the plan',
  'time.start': 'the very first instant of the sound (fade here for a slow attack)',
  'time.early': 'the first half of the sound, strongest at the beginning',
  'time.middle': 'the middle of the sound',
  'time.late': 'the second half of the sound, strongest at the end (use for anything that happens slowly or later)',
  'time.end': 'the last fifth of the sound (fade here so that the sound dies away)'
};
const FP_EFFECTS = {
  'fade away':         { out: 'level',    val: -40,  then: 'it fades away',                         means: 'the particle becomes almost silent' },
  'fade':              { out: 'level',    val: -14,  then: 'it fades',                              means: 'the particle gets clearly quieter' },
  'grow a little':     { out: 'level',    val: 3,    then: 'it grows a little',                     means: 'the particle gets slightly louder' },
  'grow':              { out: 'level',    val: 14,   then: 'it grows',                              means: 'the particle gets clearly louder' },
  'far above':         { out: 'stretch',  val: 1.0,  then: 'it moves well above its harmonic',      means: 'the particle is detuned upward a lot (inharmonic, bell-like)' },
  'slightly above':    { out: 'stretch',  val: 0.35, then: 'it moves slightly above its harmonic',  means: 'the particle is detuned upward a little' },
  'pulled below':      { out: 'stretch',  val: -0.5, then: 'it is pulled below its harmonic',       means: 'the particle is detuned downward' },
  'bend up':           { out: 'bend',     val: 1.2,  then: 'it bends up',                           means: 'the pitch of the particle bends up for as long as the condition holds' },
  'bend down':         { out: 'bend',     val: -1.2, then: 'it bends down',                         means: 'the pitch of the particle bends down for as long as the condition holds' },
  'somewhat restless': { out: 'restless', val: 0.5,  then: 'it becomes somewhat restless',          means: 'the particle jitters a little in pitch and level' },
  'restless':          { out: 'restless', val: 1.0,  then: 'it becomes restless',                   means: 'the particle jitters strongly, close to noise' },
  'some noise':        { out: 'band',     val: 0.5,  then: 'it spreads somewhat into noise',        means: 'the particle becomes half sine, half band of noise' },
  'noise band':        { out: 'band',     val: 1.0,  then: 'it spreads into a band of noise',       means: 'the particle becomes a band of noise (breath, air)' },
  'short grains':      { out: 'grain',    val: -2.5, then: 'its grains get short',                  means: 'granular engine only: the grains of the particle become very short (a buzz, a rattle)' },
  'long grains':       { out: 'grain',    val: 1.5,  then: 'its grains get long',                   means: 'granular engine only: the grains become long and overlap (smooth)' },
  'fewer grains':      { out: 'density',  val: -2.5, then: 'it gives fewer grains',                 means: 'granular engine only: few grains per second, with silence between them' },
  'more grains':       { out: 'density',  val: 1.5,  then: 'it gives more grains',                  means: 'granular engine only: many grains per second (dense)' },
  'irregular grains':  { out: 'jitter',   val: 1.0,  then: 'its grains come at irregular times',    means: 'granular engine only: the grains stop coming at a regular rate' },
  'scatter pitch':     { out: 'scatter',  val: 1.0,  then: 'its grains scatter in pitch',           means: 'granular engine only: every grain is detuned at random' },
  'speed up':          { out: 'thrust',   val: 6,    then: 'it speeds up',                          means: 'movement: the particle accelerates along its own direction (it glides in pitch and in space)' },
  'slow down':         { out: 'thrust',   val: -4,   then: 'it slows down',                         means: 'movement: the particle brakes' },
  'align':             { out: 'align',    val: 6,    then: 'it takes the direction of its neighbours', means: 'movement: the particle turns toward the direction its near neighbours move in (use with neighbour.near: this is what makes a flock)' },
  'approach':          { out: 'approach', val: 5,    then: 'it moves toward the particles around it',     means: 'movement: the particle heads for the particles around it (clusters form)' },
  'move away':         { out: 'avoid',    val: 6,    then: 'it moves away from them',               means: 'movement: the particle leaves the particles that are very close to it' },
  'random push':       { out: 'kick',     val: 6,    then: 'it is pushed at random',                means: 'movement: the particle is pushed in random directions (disorder)' },
  'go home':           { out: 'home',     val: 4,    then: 'it returns toward its harmonic',        means: 'movement: the particle heads back to its own harmonic (the tone becomes harmonic again; use with slow down for calm)' },
  'turn to centre':    { out: 'centre',   val: 6,    then: 'it turns back toward the centre',       means: 'movement: the particle is steered toward the middle of the stereo field' },
  'charge away':       { out: 'charge',   val: 1.5,  then: 'its charge moves away from the cloud',  means: 'hidden state: the particles split into two groups, left and right' },
  'charge toward':     { out: 'charge',   val: -1.5, then: 'its charge moves toward the cloud',     means: 'hidden state: the particles gather into one group, in the centre' }
};
// { for: word, if: [condition, condition?], then: effect } -> a rule the engine runs, or null if any choice is not in the menus
function fpMakeRule(c, id) {
  if (!c || !(FP_WORDS.includes(c.for) || c.for === 'shape') || !(c.then in FP_EFFECTS)) return null;
  const ante = []; for (const k of (Array.isArray(c.if) ? c.if : [c.if])) if (k in FP_CONDS && !ante.includes(k)) ante.push(k);
  if (!ante.length || ante.length > 3) return null;
  const e = FP_EFFECTS[c.then];
  return { id, word: c.for, ante, out: e.out, val: e.val, then: e.then, effect: c.then };
}

// Stages (2 Dec 2026). A plan divides the duration of a sound into 1 to 5 stages: [{ name, share, arrive }], shares
// adding up to 1. Each stage is a fuzzy set over time (0 to 1). Two neighbouring sets cross at the boundary between
// their stages; the width of the crossing is the transition: wide when the later stage is reached gradually, narrow
// when abruptly. The sets add up to 1 at every moment. Returns [{ a, b, ha, hb }]: boundaries and half-widths.
function fpStageSets(stages) {
  if (!stages || !stages.length) return null;
  const n = Math.min(5, stages.length); let tot = 0; for (let k = 0; k < n; k++) tot += Math.max(0.01, +stages[k].share || 0);
  const sets = []; let acc = 0;
  for (let k = 0; k < n; k++) { const sh = Math.max(0.01, +stages[k].share || 0) / tot; sets.push({ a: acc, b: acc + sh, ha: 0, hb: 0, share: sh }); acc += sh; }
  sets[n - 1].b = 1;
  for (let k = 1; k < n; k++) { const h = stages[k].arrive === 'abrupt' ? 0.01 : 0.35 * Math.min(sets[k - 1].share, sets[k].share); sets[k - 1].hb = h; sets[k].ha = h; }
  return sets;
}
function fpStageMu(s, t) {
  const up = s.ha > 0 ? fpClamp((t - (s.a - s.ha)) / (2 * s.ha), 0, 1) : 1, down = s.hb > 0 ? fpClamp(((s.b + s.hb) - t) / (2 * s.hb), 0, 1) : 1;
  return Math.min(up, down);
}
// A flock needs seconds to form. Before a sound is measured, the rule base runs this long without sound when any
// rule in force reads the neighbours or moves the particles (20 s), and not at all otherwise.
function fpPreroll(cfg) {
  const rules = cfg.rules && cfg.rules.length ? cfg.rules : FP_RULES, W = cfg.words || {};
  if (cfg.mode === 'finite' && !(cfg.timeHold >= 0)) return 0;
  return rules.some(r => W[r.word] > 0 && !(cfg.ruleOn && cfg.ruleOn[r.id] === false) && (FP_FLOCK_OUTS.includes(r.out) || r.ante.some(k => k in FP_COND_TEXT))) ? 20 : 0;
}
const FP_VOICES = 4;
class WordParticles {
  constructor(sr, seed) {
    this.sr = sr; this.seed = seed || 1;
    this.p = { pitch: 110, particles: 24, level: 0.5, pulseRate: 3, vibRate: 5.5, tick: 64, timeSpan: 4, timeHold: -1, mode: 'loop', engine: 'additive', grainMs: 40, grainRate: 25, cruise: 0.06, radius: 0.25, stages: null };
    this.rules = FP_RULES; this._prep();
    this.words = {}; for (const w of FP_WORDS) this.words[w] = 0;
    this.ruleOn = {}; this.gain = {};
    for (const r of this.rules) { this.ruleOn[r.id] = true; this.gain[r.id] = 1; }
    this.fire = new Float32Array(this.rules.length);
    this._g = new Float64Array(this.rules.length);
    this.t = 0; this.left = 0; this.ticks = 0; this.rec = null;
    this.formants = [1000, 2500];
    this.init();
  }
  init() {
    const N = this.p.particles | 0, rnd = fpRng(this.seed);
    this.N = N;
    const mk = () => new Float64Array(N);
    this.charge = mk(); this.ph = mk(); this.inc = mk(); this.dinc = mk(); this.amp = mk(); this.damp = mk();
    this.lev = mk(); this.str = mk(); this.ownRate = mk(); this.ownPh = mk(); this.fastRate = mk(); this.fastPh = mk();
    this.bw = mk(); this.nz = mk(); this.dch = mk(); this.infl = mk(); this.dom = new Int16Array(N).fill(-1);      // dom: the rule that fires most strongly on each particle (for the picture only)
    this.ns = new Int32Array(N);
    // flock state: displacement from the home slot along the register axis, velocity in the plane, a first heading
    this.u = mk(); this.vx = mk(); this.vy = mk(); this.nvx = mk(); this.nvy = mk(); this.px = mk(); this.head = mk(); this.moving = false;
    this.frnd = fpRng(this.seed + 555);
    for (let i = 0; i < N; i++) this.head[i] = 2 * Math.PI * this.frnd();
    this.freq = new Float32Array(N); this.aNow = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      this.charge[i] = rnd() * 2 - 1; this.ph[i] = rnd();
      this.ownRate[i] = 0.3 + 1.7 * rnd(); this.ownPh[i] = rnd();
      this.fastRate[i] = 6 + 8 * rnd(); this.fastPh[i] = rnd();
      this.inc[i] = this.p.pitch * (i + 1) / this.sr;
    }
    const nr = fpRng(this.seed + 4242);          // one noise generator per particle, so that rendering in blocks changes nothing
    for (let i = 0; i < N; i++) this.ns[i] = (Math.floor(nr() * 2147483646) + 1) | 0;
    this.jit = fpRng(this.seed + 77);
    this.left = 0; this.nk = 0.01; this.nnorm = 1; this.tw = 0; this.tm = 0; this.endG = 1; this.ended = false;
    // grain streams: up to FP_VOICES overlapping grains per particle
    const K = FP_VOICES;
    this.vRem = new Int32Array(N * K); this.vLen = new Int32Array(N * K); this.vOff = new Float64Array(N * K); this.vDet = new Float64Array(N * K);
    this.gNext = mk(); this.gLenS = mk(); this.gPerS = mk(); this.gO = mk(); this.dO = mk(); this.jS = mk(); this.sS = mk();
    const gr = fpRng(this.seed + 909);
    for (let i = 0; i < N; i++) { this.gNext[i] = gr() * this.sr / Math.max(1, this.p.grainRate); this.gLenS[i] = 0.04 * this.sr; this.gPerS[i] = this.sr / 25; }
    this.gstat = { n: 0, absCents: 0, dropped: 0 };
    if (this.p.mode === 'finite') this.lev.fill(-70);      // a finite sound starts from silence; how it comes in is up to the rules
  }
  set(key, v) {
    if (key === 'particles') { this.p.particles = fpClamp(v | 0, 1, 96); this.init(); return; }
    if (key === 'engine') { this.p.engine = v === 'granular' ? 'granular' : 'additive'; this.init(); return; }
    if (key === 'mode') { this.p.mode = v === 'finite' ? 'finite' : 'loop'; this.init(); return; }
    if (key === 'stages') { this.p.stages = v && v.length ? v : null; this._sets = fpStageSets(this.p.stages); return; }
    if (key in this.p) this.p[key] = v;
  }
  setRules(list) {                // another rule base, in the same form as FP_RULES (see fpMakeRule); strengths and switches start afresh
    this.rules = list && list.length ? list : FP_RULES;
    this.ruleOn = {}; this.gain = {};
    for (const r of this.rules) { this.ruleOn[r.id] = true; this.gain[r.id] = 1; }
    this.fire = new Float32Array(this.rules.length); this._g = new Float64Array(this.rules.length); this._prep();
  }
  _prep() { this.isFlock = this.rules.map(r => FP_FLOCK_OUTS.includes(r.out) || r.ante.some(k => k in FP_COND_TEXT)); }
  order() {                       // polarization: 1 when all particles move in one direction, near 0 when directions are random
    let sx = 0, sy = 0, sn = 0; for (let i = 0; i < this.N; i++) { sx += this.vx[i]; sy += this.vy[i]; sn += Math.hypot(this.vx[i], this.vy[i]); }
    return sn > 1e-12 ? Math.hypot(sx, sy) / sn : 0;
  }
  setGain(id, v) { if (id in this.gain) this.gain[id] = fpClamp(+v || 1, FP_GAIN_MIN, FP_GAIN_MAX); }
  startTrace(every, perParticle) {             // keep the mean firing of every rule and the state of every particle, every `every` rule steps
    this.gstat = { n: 0, absCents: 0, dropped: 0 };
    this.rec = { every: every || 8, rate: this.sr / (this.p.tick * (every || 8)), t: [], fire: [], f: [], a: [], c: [], band: [], grain: this.gstat, vx: [], vy: [], x: [], psi: [], pf: perParticle ? [] : null, cruise: this.p.cruise, radius: this.p.radius };
    return this.rec;
  }
  tick(n) {                       // one step of the rule base, for every particle
    const p = this.p, N = this.N, sr = this.sr, dt = n / sr, W = this.words, on = this.ruleOn, G = this._g;
    this.t += dt;
    for (let r = 0; r < this.rules.length; r++) { const id = this.rules[r].id; G[r] = on[id] ? fpClamp(this.gain[id], FP_GAIN_MIN, FP_GAIN_MAX) : 0; }
    const sh = 0.5 + 0.5 * Math.sin(2 * Math.PI * p.vibRate * this.t);
    const pu = 0.5 + 0.5 * Math.sin(2 * Math.PI * p.pulseRate * this.t);
    const qmax = Math.max(1e-9, Math.log2(N));
    const kLev = 1 - Math.exp(-dt / 0.015), kStr = 1 - Math.exp(-dt / 0.02);
    const fire = this.fire; fire.fill(0);
    const m = this._m || (this._m = {});
    // time, as in the rule bases of 2006: it runs once from 0 to 1 over the time span and stays there (or is held)
    // Two kinds of sound. 'loop': endless, time goes round from 0 to 1 every timeSpan seconds. 'finite': one sound of
    // timeSpan seconds; time goes once from 0 to 1 and then the sound is over. With timeHold time stands still (measuring).
    const span = Math.max(0.05, p.timeSpan), finite = p.mode === 'finite', held = p.timeHold >= 0;
    const tm = held ? p.timeHold : finite ? Math.min(1, this.tw / span) : (this.tw % span) / span;
    this.ended = finite && !held && this.tw >= span;
    if (this.ended) this.endG *= Math.exp(-dt / 0.01);
    this.tw += dt; this.tm = tm;
    const shapeDeg = finite && !held ? 1 : 0;            // the shape rules act on finite sounds only, and not while measuring
    m['time.early'] = fpTri(tm, -0.5, 0, 0.5); m['time.middle'] = fpTri(tm, 0, 0.5, 1); m['time.late'] = fpTri(tm, 0.5, 1, 1.5);
    const granular = p.engine === 'granular'; m['any'] = 1;
    if (p.stages) { const S = this._sets && this._setsFor === p.stages ? this._sets : (this._setsFor = p.stages, this._sets = fpStageSets(p.stages)); for (let k = 0; k < 5; k++) m['stage.' + (k + 1)] = k < S.length ? fpStageMu(S[k], tm) : 0; }
    else for (let k = 1; k <= 5; k++) m['stage.' + k] = 0;
    m['time.start'] = fpClamp(1 - tm / 0.08, 0, 1); m['time.end'] = fpClamp((tm - 0.8) / 0.2, 0, 1);
    let H = 0; for (let i = 0; i < N; i++) H += 1 / (i + 1);
    // the cloud, as it stood after the previous step: where its weight sits in register, and its mean charge
    let aw = 0, qc = 0, cav = 0;
    for (let i = 0; i < N; i++) {
      const a = this.aNow[i], f = this.freq[i] > 0 ? this.freq[i] : p.pitch * (i + 1);
      aw += a; qc += a * Math.log2(f / p.pitch) / qmax; cav += this.charge[i];
    }
    cav /= N;
    if (aw > 1e-12) qc /= aw; else { qc = 0; for (let i = 0; i < N; i++) qc += Math.log2(i + 1) / qmax; qc /= N; }
    // noise band: low-passed noise that multiplies the sine. Half the pitch on each side, so that at full
    // band neighbouring particles meet and the spectrum between the harmonics fills.
    const nb = fpClamp(0.5 * p.pitch, 10, 0.2 * sr);
    this.nk = 1 - Math.exp(-2 * Math.PI * nb / sr);
    this.nnorm = Math.sqrt(3 * (2 - this.nk) / this.nk);
    // flock: is any rule that reads the neighbours or moves the particle in force?
    let flockOn = false; const isF = this.isFlock;
    for (let r = 0; r < this.rules.length; r++) if (isF[r] && G[r] > 0 && (this.rules[r].word === 'shape' ? shapeDeg : W[this.rules[r].word]) > 0) { flockOn = true; break; }
    const fric = 1 - Math.exp(-dt / FP_FRICTION), LX = 1 + 2 * FP_MARGIN, rad = Math.max(1e-3, p.radius), cru = Math.max(1e-4, p.cruise), sq = Math.sqrt(dt);
    if (flockOn || this.moving) for (let i = 0; i < N; i++) this.px[i] = Math.log2(i + 1) / qmax + this.u[i];
    const pfr = this.rec && this.rec.pf && this.ticks % this.rec.every === 0 ? new Float32Array(N * this.rules.length) : null;
    for (let i = 0; i < N; i++) {
      const slot = i + 1, base = p.pitch * slot;
      this.ownPh[i] += this.ownRate[i] * dt; this.fastPh[i] += this.fastRate[i] * dt;
      const own = 0.5 + 0.5 * Math.sin(2 * Math.PI * this.ownPh[i]);
      const fast = 0.5 + 0.5 * Math.sin(2 * Math.PI * this.fastPh[i]);
      const reg = Math.log2(slot) / qmax;
      let near = 0;
      for (const fc of this.formants) near = Math.max(near, fpClamp(1 - Math.abs(Math.log2(base / fc)) / 0.3, 0, 1));
      const fNow = this.freq[i] > 0 ? this.freq[i] : base;
      const ei = fpClamp(1 - (Math.abs(Math.log2(fNow / p.pitch) / qmax - qc) + Math.abs(this.charge[i] - cav)), 0, 1);
      this.infl[i] = ei;
      m['slot.even'] = slot % 2 === 0 ? 1 : 0; m['slot.odd'] = 1 - m['slot.even'];
      m['register.low'] = fpTri(reg, -0.5, 0, 0.5); m['register.middle'] = fpTri(reg, 0, 0.5, 1); m['register.high'] = fpTri(reg, 0.5, 1, 1.5);
      m['formant.near'] = near; m['formant.far'] = 1 - near;
      m['charge.negative'] = (1 - this.charge[i]) / 2; m['charge.positive'] = (1 + this.charge[i]) / 2;
      m['influence.high'] = ei; m['influence.low'] = 1 - ei;
      m['shared clock.high'] = sh; m['shared clock.low'] = 1 - sh;
      m['pulse clock.high'] = pu; m['pulse clock.low'] = 1 - pu;
      m['own clock.high'] = own; m['own clock.low'] = 1 - own;
      m['own fast clock.high'] = fast; m['own fast clock.low'] = 1 - fast;
      // what the particle reads of its neighbours (membership: 1 at distance 0, 0 at the radius)
      let nS = 0, nVx = 0, nVy = 0, nLv = 0, cS = 0, rx = 0, ry = 0, gS = 0, gx = 0, gy = 0, dmin = 1e9, mx = 0, my = 0;
      const vxi = this.vx[i], vyi = this.vy[i], spd = Math.hypot(vxi, vyi);
      if (flockOn) {
        const xi = this.px[i], yi = 0.5 + 0.5 * this.charge[i];
        for (let j = 0; j < N; j++) {
          if (j === i) continue;
          let dx = this.px[j] - xi; dx -= LX * Math.round(dx / LX);
          const dy = 0.5 + 0.5 * this.charge[j] - yi, d = Math.hypot(dx, dy);
          if (d < dmin) { dmin = d; mx = dx; my = dy; }
          if (d >= 3 * rad) continue;
          const wg = 1 - d / (3 * rad); gS += wg; gx += wg * dx; gy += wg * dy;
          if (d >= rad) continue;
          const wn = 1 - d / rad; nS += wn; nVx += wn * this.vx[j]; nVy += wn * this.vy[j]; nLv += wn * this.lev[j];
          if (d < rad / 3) { const wc = 1 - 3 * d / rad, q = d > 1e-9 ? 1 / d : 0; cS += wc; rx -= wc * dx * q; ry -= wc * dy * q; }
        }
        if (nS > 0) { nVx /= nS; nVy /= nS; nLv /= nS; }
        const near = fpClamp(nS, 0, 1);
        m['neighbour.near'] = near; m['neighbour.absent'] = 1 - near; m['neighbour.very close'] = fpClamp(cS, 0, 1);
        m['neighbours.rising'] = near * fpClamp(nVx / cru, 0, 1); m['neighbours.falling'] = near * fpClamp(-nVx / cru, 0, 1);
        m['neighbours.still'] = near * fpClamp(1 - Math.abs(nVx) / cru, 0, 1);
        m['neighbours.louder'] = near * fpClamp((nLv - this.lev[i]) / 12, 0, 1); m['neighbours.softer'] = near * fpClamp((this.lev[i] - nLv) / 12, 0, 1);
        m['speed.slow'] = fpClamp(1 - spd / cru, 0, 1); m['speed.fast'] = fpClamp(spd / cru - 1, 0, 1);
        m['charge.extreme'] = fpClamp((Math.abs(this.charge[i]) - 0.6) / 0.4, 0, 1);
        m['speed.moving'] = fpClamp(spd / cru, 0, 1); m['home.far'] = fpClamp(Math.abs(this.u[i]) / 0.08, 0, 1);
      }
      let thrust = 0, align = 0, approach = 0, avoid = 0, kick = 0, centre = 0, home = 0;
      let level = 0, stretch = 0, bend = 0, restless = 0, band = 0, dcharge = 0, grain = 0, density = 0, jitter = 0, scatter = 0, bs = 0, bi = -1;
      for (let r = 0; r < this.rules.length; r++) {
        const R = this.rules[r]; if (G[r] <= 0) continue;
        let s = R.word === 'shape' ? shapeDeg : W[R.word]; if (!(s > 0)) continue;
        if (R.deg !== undefined) s *= R.deg;
        for (let k = 0; k < R.ante.length; k++) s *= m[R.ante[k]];
        if (isF[r] && !flockOn) continue;
        fire[r] += s; if (s > bs) { bs = s; bi = r; } if (pfr) pfr[i * this.rules.length + r] = s;
        const v = s * R.val * G[r];
        if (R.out === 'level') level += v; else if (R.out === 'stretch') stretch += v; else if (R.out === 'bend') bend += v;
        else if (R.out === 'band') band += v; else if (R.out === 'charge') dcharge += v; else if (R.out === 'grain') grain += v; else if (R.out === 'density') density += v;
        else if (R.out === 'jitter') jitter += v; else if (R.out === 'scatter') scatter += v;
        else if (R.out === 'thrust') thrust += v; else if (R.out === 'align') align += v; else if (R.out === 'approach') approach += v;
        else if (R.out === 'avoid') avoid += v; else if (R.out === 'kick') kick += v; else if (R.out === 'centre') centre += v; else if (R.out === 'home') home += v; else restless += v;
      }
      this.dom[i] = bi;
      level = fpClamp(level, -70, 18); restless = fpClamp(restless, 0, 1); band = fpClamp(band, 0, 1);
      this.lev[i] += (level - this.lev[i]) * kLev;
      this.str[i] += (stretch * 150 - this.str[i]) * kStr;
      this.bw[i] += (band - this.bw[i]) * kLev;
      if (granular) {               // what the rules ask of this particle's grain stream, relative to the engine's own grain length and rate
        this.gO[i] += (fpClamp(grain, -4, 2) - this.gO[i]) * kLev; this.dO[i] += (fpClamp(density, -4, 2) - this.dO[i]) * kLev;
        this.jS[i] += (fpClamp(jitter, 0, 1) - this.jS[i]) * kLev; this.sS[i] += (fpClamp(scatter, 0, 1.5) - this.sS[i]) * kLev;
        this.gLenS[i] = fpClamp(p.grainMs * 0.001 * Math.pow(2, this.gO[i]), 0.002, 0.5) * sr;
        this.gPerS[i] = sr / fpClamp(p.grainRate * Math.pow(2, this.dO[i]), 0.5, 400);
      }
      // away from the mean charge of the cloud, or toward it; a particle exactly at the mean leaves by its slot's parity
      const side = this.charge[i] > cav ? 1 : this.charge[i] < cav ? -1 : (slot % 2 ? 1 : -1);
      let dc = fpClamp(dcharge, -6, 6) * dt;
      if (dc < 0) dc = -Math.min(-dc, Math.abs(this.charge[i] - cav));      // moving toward the mean never overshoots it
      this.dch[i] = dc * side;
      const jf = restless > 0 ? (this.jit() * 2 - 1) * restless * 400 : 0;
      const ja = restless > 0 ? 1 - 0.6 * restless * this.jit() : 1;
      // the flock rules change the velocity; the velocity moves the particle (after this loop, all together)
      if (flockOn) {
        let ax = -vxi * fric, ay = -vyi * fric, hx, hy;
        if (spd > 1e-9) { hx = vxi / spd; hy = vyi / spd; } else { hx = Math.cos(this.head[i]); hy = Math.sin(this.head[i]); }
        if (thrust !== 0) { let ds = thrust * cru * dt; if (ds < 0) ds = -Math.min(-ds, spd); ax += ds * hx; ay += ds * hy; }
        if (align > 0 && nS > 0) { const k = Math.min(1, align * dt); ax += k * (nVx - vxi); ay += k * (nVy - vyi); }
        if (approach > 0) { let tx = gS > 0 ? gx : mx, ty = gS > 0 ? gy : my; const q = Math.hypot(tx, ty); if (q > 1e-9) { ax += approach * cru * dt * tx / q; ay += approach * cru * dt * ty / q; } }
        if (avoid > 0 && cS > 0) { const q = Math.hypot(rx, ry); if (q > 1e-9) { ax += avoid * cru * dt * rx / q; ay += avoid * cru * dt * ry / q; } }
        if (kick > 0) { ax += kick * cru * sq * (2 * this.frnd() - 1); ay += kick * cru * sq * (2 * this.frnd() - 1); }
        if (centre > 0) ay -= (this.charge[i] > 0 ? 1 : -1) * centre * cru * dt;
        if (home > 0 && this.u[i] !== 0) ax -= (this.u[i] > 0 ? 1 : -1) * home * cru * dt;
        let nx = vxi + ax, ny = vyi + ay; const ns = Math.hypot(nx, ny);
        if (ns > 3 * cru) { nx *= 3 * cru / ns; ny *= 3 * cru / ns; }
        this.nvx[i] = nx; this.nvy[i] = ny;
      }
      const ui = this.u[i];
      let f = base * Math.pow(2, (this.str[i] + bend * 30 + jf) / 1200);
      let a = (1 / slot) * Math.pow(10, this.lev[i] / 20) * ja * p.level / H * this.endG;
      if (ui !== 0) {               // a displaced particle sounds where it is, under the same spectral slope, and fades in the margins
        const x = this.px[i], k = Math.pow(2, ui * qmax);
        f *= k; a *= (1 / k) * (x < 0 ? fpClamp((x + FP_MARGIN) / FP_MARGIN, 0, 1) : x > 1 ? fpClamp((1 + FP_MARGIN - x) / FP_MARGIN, 0, 1) : 1);
      }
      if (f > 0.45 * sr || f < 15) a = 0;
      this.freq[i] = f; this.aNow[i] = a;
      this.dinc[i] = (f / sr - this.inc[i]) / n;
      this.damp[i] = (a - this.amp[i]) / n;
    }
    for (let i = 0; i < N; i++) this.charge[i] = fpClamp(this.charge[i] + this.dch[i], -1, 1);   // all charges change together
    if (flockOn) {                  // all velocities change together, then all particles move
      let any = false;
      for (let i = 0; i < N; i++) {
        const vx = this.vx[i] = this.nvx[i]; let vy = this.nvy[i];
        let x = Math.log2(i + 1) / qmax + this.u[i] + vx * dt;
        if (x >= 1 + FP_MARGIN) x -= LX; else if (x < -FP_MARGIN) x += LX;         // the register axis closes on itself
        this.u[i] = x - Math.log2(i + 1) / qmax;
        let c = this.charge[i] + 2 * vy * dt;
        if (c > 1) { c = 2 - c; vy = -vy; } else if (c < -1) { c = -2 - c; vy = -vy; }   // the charge axis has walls
        this.charge[i] = fpClamp(c, -1, 1); this.vy[i] = vy;
        if (vx !== 0 || vy !== 0 || this.u[i] !== 0) any = true;
      }
      this.moving = any;
    } else if (this.moving) {       // no flock rule in force: the particles come to rest and go home
      const k = Math.exp(-dt / 0.4); let any = false;
      for (let i = 0; i < N; i++) {
        this.vx[i] *= k; this.vy[i] *= k; this.u[i] *= k;
        if (Math.abs(this.u[i]) < 1e-5) { this.u[i] = 0; this.vx[i] = 0; this.vy[i] = 0; } else any = true;
      }
      this.moving = any;
    }
    for (let r = 0; r < fire.length; r++) fire[r] /= N;
    const rec = this.rec;
    if (rec && this.ticks % rec.every === 0) {
      rec.t.push(this.t); rec.fire.push(Float32Array.from(fire)); rec.f.push(Float32Array.from(this.freq));
      rec.a.push(Float32Array.from(this.aNow)); rec.c.push(Float32Array.from(this.charge)); rec.band.push(Float32Array.from(this.bw));
      rec.vx.push(Float32Array.from(this.vx)); rec.vy.push(Float32Array.from(this.vy)); rec.x.push(Float32Array.from(this.u, (u, i) => Math.log2(i + 1) / qmax + u)); rec.psi.push(this.order()); if (rec.pf) rec.pf.push(pfr || new Float32Array(N * this.rules.length));
    }
    this.ticks++;
  }
  render(L, R) {
    const len = L.length, N = this.N, TWO_PI = 2 * Math.PI;
    let pos = 0;
    while (pos < len) {
      if (this.left <= 0) { this.left = this.p.tick; this.tick(this.left); }
      const n = Math.min(this.left, len - pos), nk = this.nk, nnorm = this.nnorm;
      for (let k = pos; k < pos + n; k++) { L[k] = 0; R[k] = 0; }
      for (let i = 0; i < N; i++) {
        let ph = this.ph[i], inc = this.inc[i], amp = this.amp[i];
        const dinc = this.dinc[i], damp = this.damp[i], bw = this.bw[i];
        const pan = 0.5 + 0.3 * this.charge[i], gl = Math.cos(pan * Math.PI / 2), gr = Math.sin(pan * Math.PI / 2);
        if (this.p.engine === 'granular') {     // the particle is a stream of grains: Hann windows over its own sine
          const K = FP_VOICES, b = i * K, vRem = this.vRem, vLen = this.vLen, vOff = this.vOff, vDet = this.vDet, G = this.gstat;
          const c1 = Math.sqrt(1 - bw), c2 = Math.sqrt(bw) * nnorm, noisy = bw > 1e-4, jit = this.jS[i], sc = this.sS[i] * 200;
          let st = this.ns[i], nz = this.nz[i], next = this.gNext[i];
          for (let k = pos; k < pos + n; k++) {
            inc += dinc; amp += damp; ph += inc; if (ph >= 1) ph -= 1;
            if (--next <= 0) {          // a grain is born
              let v = -1; for (let q = 0; q < K; q++) if (vRem[b + q] <= 0) { v = b + q; break; }
              st ^= st << 13; st ^= st >>> 17; st ^= st << 5; const u1 = st / 2147483648;
              st ^= st << 13; st ^= st >>> 17; st ^= st << 5; const u2 = st / 2147483648;
              if (v >= 0) { const cents = sc * u1; vLen[v] = vRem[v] = Math.max(8, Math.round(this.gLenS[i])); vOff[v] = 0; vDet[v] = Math.pow(2, cents / 1200) - 1; G.n++; G.absCents += Math.abs(cents); }
              else G.dropped++;
              next += Math.max(1, this.gPerS[i] * (1 + jit * u2));
            }
            let s = 0;
            for (let q = b; q < b + K; q++) if (vRem[q] > 0) { vOff[q] += inc * vDet[q]; s += (0.5 - 0.5 * Math.cos(TWO_PI * (1 - vRem[q] / vLen[q]))) * Math.sin(TWO_PI * (ph + vOff[q])); vRem[q]--; }
            if (noisy) { st ^= st << 13; st ^= st >>> 17; st ^= st << 5; nz += nk * (st / 2147483648 - nz); s *= (c1 + c2 * nz); }
            s *= amp; L[k] += s * gl; R[k] += s * gr;
          }
          this.ns[i] = st; this.nz[i] = nz; this.gNext[i] = next;
        } else if (bw > 1e-4) {       // part sine, part band of noise, same total power
          const c1 = Math.sqrt(1 - bw), c2 = Math.sqrt(bw) * nnorm;
          let st = this.ns[i], nz = this.nz[i];
          for (let k = pos; k < pos + n; k++) {
            inc += dinc; amp += damp; ph += inc; if (ph >= 1) ph -= 1;
            st ^= st << 13; st ^= st >>> 17; st ^= st << 5;
            nz += nk * (st / 2147483648 - nz);
            const s = Math.sin(TWO_PI * ph) * amp * (c1 + c2 * nz);
            L[k] += s * gl; R[k] += s * gr;
          }
          this.ns[i] = st; this.nz[i] = nz;
        } else {
          for (let k = pos; k < pos + n; k++) {
            inc += dinc; amp += damp; ph += inc; if (ph >= 1) ph -= 1;
            const s = Math.sin(TWO_PI * ph) * amp;
            L[k] += s * gl; R[k] += s * gr;
          }
        }
        this.ph[i] = ph; this.inc[i] = inc; this.amp[i] = amp;
      }
      for (let k = pos; k < pos + n; k++) { L[k] = Math.tanh(1.4 * L[k]); R[k] = Math.tanh(1.4 * R[k]); }
      pos += n; this.left -= n;
    }
  }
  snapshot() {
    return { mode: 'words', f: Array.from(this.freq), a: Array.from(this.aNow), g: Array.from(this.charge, c => c < 0 ? 0 : 1), fire: Array.from(this.fire), time: this.t, tm: this.tm, ended: this.ended, engine: this.p.engine, dom: Array.from(this.dom), band: Array.from(this.bw), c: Array.from(this.charge), vx: Array.from(this.vx), vy: Array.from(this.vy), psi: this.order(), moving: this.moving };
  }
}

// A sound of fixed settings rendered at once, with its trace. Used by the tuning, by the experiments and
// by "save with trace" in the page. cfg: { sr, seed, pitch, particles, level, pulseRate, vibRate,
// words: {word: degree}, ruleOn: {id: bool}, gain: {id: strength} }.
function fpRenderOffline(cfg, seconds, opts) {
  opts = opts || {};
  const sr = cfg.sr || 48000, e = new WordParticles(sr, cfg.seed || 1);
  for (const k of ['pitch', 'level', 'pulseRate', 'vibRate', 'timeSpan', 'timeHold', 'mode', 'engine', 'grainMs', 'grainRate', 'cruise', 'radius', 'stages']) if (cfg[k] !== undefined) e.p[k] = cfg[k];
  if (cfg.rules) e.setRules(cfg.rules);
  if (cfg.particles !== undefined) e.set('particles', cfg.particles); else e.init();
  for (const w in (cfg.words || {})) if (w in e.words) e.words[w] = cfg.words[w];
  for (const id in (cfg.ruleOn || {})) if (id in e.ruleOn) e.ruleOn[id] = !!cfg.ruleOn[id];
  for (const id in (cfg.gain || {})) e.setGain(id, cfg.gain[id]);
  const B = 128, bl = new Float32Array(B), br = new Float32Array(B);
  const settle = Math.round((opts.settle === undefined ? 0.5 : opts.settle) * sr / B);
  for (let i = 0; i < settle; i++) e.render(bl, br);
  if (opts.preroll) { const np = Math.round(opts.preroll * sr / e.p.tick); for (let i = 0; i < np; i++) e.tick(e.p.tick); }     // let the rule base run without sound first (a flock needs seconds to form)
  if (opts.stateOnly) {           // the rule base alone, without sound: for long runs of the dynamics
    const tr = e.startTrace(opts.traceEvery || 8, opts.perParticle), nt = Math.round(seconds * sr / e.p.tick);
    for (let i = 0; i < nt; i++) e.tick(e.p.tick);
    return { sr, trace: tr, pitch: e.p.pitch, particles: e.N, rules: e.rules.map(r => r.id), engine: e };
  }
  const trace = opts.trace === false ? null : e.startTrace(opts.traceEvery || 8, opts.perParticle);
  const nb = Math.round(seconds * sr / B), L = new Float32Array(nb * B), R = new Float32Array(nb * B);
  for (let i = 0; i < nb; i++) { e.render(bl, br); L.set(bl, i * B); R.set(br, i * B); }
  return { sr, L, R, trace, pitch: e.p.pitch, particles: e.N, rules: e.rules.map(r => r.id) };
}

// ---------------------------------------------------------------- port of the 2006 Pd system
const FP_RANGES_2006 = [[200, 1000], [800, 1000], [20, 200], [400, 700], [150, 300]];
class Particles2006 {
  constructor(sr, seed) {
    this.sr = sr; this.seed = seed || 1;
    // period 1 s and ramp 100 ms are the values of the patch (metro 1000, line~ ... 100);
    // maxdf 0.001 is the value the patch loads; timeSteps 100: time goes from 0 to 1 in 100 steps.
    this.p = { period: 1.0, level: 0.5, maxdf: 0.001, timeSteps: 100, loopTime: 1 };
    this.fis = null; this.fire = new Float32Array(0);
    this.N = FP_RANGES_2006.length; this.step = 0; this.left = 0;
    const mk = () => new Float64Array(this.N);
    this.f = mk(); this.i = mk(); this.c = mk(); this.x = mk(); this.y = mk(); this.z = mk();
    this.ph = mk(); this.inc = mk(); this.dinc = mk(); this.amp = mk(); this.damp = mk(); this.pan = mk(); this.dpan = mk();
    this.tf = mk(); this.ta = mk(); this.tp = mk(); this.rampLeft = 0;
    this.init();
  }
  init() {                        // as the [init] bang of particle.pd
    const rnd = fpRng(this.seed++);
    for (let k = 0; k < this.N; k++) {
      this.f[k] = Math.floor(rnd() * 10) * 0.1; this.i[k] = Math.floor(rnd() * 10) * 0.1;
      this.c[k] = Math.floor(rnd() * 20) * 0.1 - 1; this.x[k] = Math.floor(rnd() * 20) * 0.1 - 1;
      this.y[k] = Math.floor(rnd() * 20) * 0.1 - 1; this.z[k] = Math.floor(rnd() * 20) * 0.1 - 1;
    }
    this.step = 0; this.left = 0;
  }
  setFis(text) { this.fis = new FisSystem(text); this.fire = new Float32Array(this.fis.sys.rules.length); }
  set(key, v) { if (key in this.p) this.p[key] = v; }
  hz(k) { const r = FP_RANGES_2006[k]; return r[0] + (r[1] - r[0]) * this.f[k]; }
  tick() {
    const N = this.N, p = this.p;
    if (this.fis) {
      const sys = this.fis.sys;
      let fav = 0, cav = 0;
      for (let k = 0; k < N; k++) { fav += this.hz(k); cav += this.c[k]; }
      fav /= N; cav /= N;
      const time = p.loopTime ? (this.step % p.timeSteps) / p.timeSteps : Math.min(1, this.step / p.timeSteps);
      const next = []; this.fire.fill(0);
      for (let k = 0; k < N; k++) {
        const ei = fpClamp(1 - (Math.abs(this.hz(k) - fav) * p.maxdf + Math.abs(this.c[k] - cav)), 0, 1);
        const st = { Frequency: this.f[k], Intensity: this.i[k], Charge: this.c[k], X: this.x[k], Y: this.y[k], Z: this.z[k], EI: ei, Time: time };
        const out = this.fis.eval(sys.inputs.map(v => st[v.name] === undefined ? 0 : st[v.name]));
        const nx = {}; sys.outputs.forEach((o, j) => { nx[o.name] = out[j]; });
        next.push(nx);
        for (let r = 0; r < this.fire.length; r++) this.fire[r] += this.fis.dof[r] / N;
      }
      const keep = (v, old, lo, hi) => (v === undefined || isNaN(v)) ? old : fpClamp(v, lo, hi);
      for (let k = 0; k < N; k++) {   // all particles change together, as with clock1 and clock2
        const nx = next[k];
        this.f[k] = keep(nx.Frequency, this.f[k], 0, 1); this.i[k] = keep(nx.Intensity, this.i[k], 0, 1);
        this.c[k] = keep(nx.Charge, this.c[k], -1, 1); this.x[k] = keep(nx.X, this.x[k], -1, 1);
        this.y[k] = keep(nx.Y, this.y[k], -1, 1); this.z[k] = keep(nx.Z, this.z[k], -1, 1);
      }
      this.time = time;
    }
    this.step++;
    const ramp = Math.max(1, Math.round(Math.min(0.1, p.period) * this.sr));
    for (let k = 0; k < N; k++) {
      this.tf[k] = this.hz(k) / this.sr; this.ta[k] = this.i[k] * p.level * 0.4; this.tp[k] = 0.125 * this.x[k] + 0.125;
      this.dinc[k] = (this.tf[k] - this.inc[k]) / ramp; this.damp[k] = (this.ta[k] - this.amp[k]) / ramp; this.dpan[k] = (this.tp[k] - this.pan[k]) / ramp;
    }
    this.rampLeft = ramp;
  }
  render(L, R) {
    const len = L.length, N = this.N, TWO_PI = 2 * Math.PI;
    for (let s = 0; s < len; s++) {
      if (this.left <= 0) { this.left = Math.max(1, Math.round(this.p.period * this.sr)); this.tick(); }
      const ramping = this.rampLeft > 0;
      let l = 0, r = 0;
      for (let k = 0; k < N; k++) {
        if (ramping) { this.inc[k] += this.dinc[k]; this.amp[k] += this.damp[k]; this.pan[k] += this.dpan[k]; }
        let ph = this.ph[k] + this.inc[k]; if (ph >= 1) ph -= 1; this.ph[k] = ph;
        const v = Math.sin(TWO_PI * ph) * this.amp[k], a = TWO_PI * this.pan[k];
        l += v * Math.cos(a); r += v * Math.sin(a);
      }
      if (ramping) this.rampLeft--;
      L[s] = Math.tanh(l); R[s] = Math.tanh(r); this.left--;
    }
  }
  snapshot() {
    const f = [], a = [], g = [];
    for (let k = 0; k < this.N; k++) { f.push(this.inc[k] * this.sr); a.push(this.amp[k]); g.push(k); }
    return { mode: '2006', f, a, g, fire: Array.from(this.fire), time: this.time || 0, state: { f: Array.from(this.f), i: Array.from(this.i), c: Array.from(this.c), x: Array.from(this.x) } };
  }
}

// ---------------------------------------------------------------- one engine for the page
class FpEngine {
  constructor(sr) { this.sr = sr; this.words = new WordParticles(sr, 1); this.old = new Particles2006(sr, 1); this.mode = 'words'; }
  cur() { return this.mode === 'words' ? this.words : this.old; }
  msg(m) {
    if (m.type === 'mode') this.mode = m.value;
    else if (m.type === 'set') (m.target === '2006' ? this.old : this.words).set(m.key, m.value);
    else if (m.type === 'word') this.words.words[m.name] = m.value;
    else if (m.type === 'rule') this.words.ruleOn[m.id] = m.on;
    else if (m.type === 'gain') this.words.setGain(m.id, m.value);
    else if (m.type === 'rules') this.words.setRules(m.rules);
    else if (m.type === 'restart') { if (this.words.p.mode === 'finite') this.words.init(); else this.words.tw = 0; }     // play again
    else if (m.type === 'fis') this.old.setFis(m.text);
    else if (m.type === 'init') this.cur().init();
  }
  render(L, R) { this.cur().render(L, R); }
  snapshot() { return this.cur().snapshot(); }
}

if (typeof module !== 'undefined') module.exports = { parseFis, FisSystem, fisRuleText, WordParticles, Particles2006, FpEngine, FP_RULES, FP_WORDS, FP_PHASE4_RULES, FP_GAIN_MIN, FP_GAIN_MAX, fpRuleText, fpRenderOffline, fpRng, fpClamp, FP_CONDS, FP_EFFECTS, fpMakeRule, FP_GRAIN_WORDS, FP_GRAIN_OUTS, FP_FLOCK_WORDS, FP_FLOCK_OUTS, FP_FLOCK_RULES, FP_MARGIN, FP_COND_TEXT, fpPreroll, fpStageSets, fpStageMu };
