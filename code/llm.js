// Fuzzy Particles, a language model that writes rules (phase 4, WP-E). This file holds everything that does
// not need the model itself: the menus as a JSON schema, the prompt, the reading of the answer, the feedback
// for a revision, a no-model fallback and a random rule writer for comparison. It runs in Node and in the page.
// The model is not trained and never touches sound. It fills in a form: word degrees, and a list of rules,
// each one three choices from fixed menus (the word it serves, one or two conditions, one effect).

var _flC = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./core.js') : null;
function flDeps() { return _flC ? _flC : { FP_WORDS, FP_CONDS, FP_EFFECTS, fpMakeRule, fpRuleText, FP_RULES, FP_GRAIN_WORDS, FP_FLOCK_WORDS, FP_GRAIN_OUTS }; }
const FL_DEGREES = [0, 0.25, 0.5, 0.75, 1];
const FL_MAX_RULES = 12;
const FL_DURATIONS = [0, 0.5, 1, 2, 4, 8, 16, 32, 60];       // seconds; 0 means an endless sound
const FL_WORD_MEANS = {
  hollow: 'the even harmonics are weak, like a clarinet',
  nasal: 'energy gathers around vowel formants',
  metallic: 'partials leave the harmonic positions, like a bell',
  fused: 'all partials move together, one single source with a common vibrato',
  swarming: 'every partial moves on its own, a crowd, unstable',
  pulsing: 'the whole sound gets louder and softer together, a tremolo',
  shimmering: 'each partial flickers on its own, glitter',
  airy: 'breath and noise around the partials',
  grainy: 'granular engine only: very short grains, a buzz or a rattle',
  sparse: 'granular engine only: few grains, with silence between them',
  scattered: 'granular engine only: grains at irregular times and scattered in pitch, a cloud',
  drifting: 'collective: every particle travels on its own through pitch and stereo space, each in its own direction, an endless slow wandering',
  aligned: 'collective: the particles take the direction of their neighbours until the whole cloud glides as one body (order, a flock)',
  gathered: 'collective: the particles come together into a few tight groups (clusters, bunches, knots)',
  agitated: 'collective: the particles are pushed around at random (disorder, turbulence); it breaks the order that aligned builds',
  calm: 'collective: the particles stop moving and go back to their harmonics; the plain steady tone returns'
};

// The form, as a JSON schema. With it the software only lets the model write entries that are in the menus.
function flSchema() {
  const D = flDeps(), words = {};
  for (const w of D.FP_WORDS) words[w] = { type: 'number', enum: FL_DEGREES };
  return {
    type: 'object', additionalProperties: false, required: ['engine', 'duration', 'words', 'rules'],
    properties: {
      engine: { type: 'string', enum: ['additive', 'granular'] },
      duration: { type: 'number', enum: FL_DURATIONS },
      words: { type: 'object', additionalProperties: false, required: D.FP_WORDS.slice(), properties: words },
      rules: { type: 'array', minItems: 1, maxItems: FL_MAX_RULES, items: {
        type: 'object', additionalProperties: false, required: ['for', 'if', 'then'],
        properties: {
          for: { type: 'string', enum: D.FP_WORDS.concat(['shape']) },
          if: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string', enum: Object.keys(D.FP_CONDS) } },
          then: { type: 'string', enum: Object.keys(D.FP_EFFECTS) }
        } } },
      // optional: the plan of stages, for a sound that changes over its duration
      stages: { type: 'array', minItems: 1, maxItems: 5, items: {
        type: 'object', additionalProperties: false, required: ['name', 'share', 'words', 'arrive', 'loud'],
        properties: { name: { type: 'string' }, share: { type: 'number', enum: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }, words: { type: 'object', additionalProperties: false, properties: words }, arrive: { type: 'string', enum: ['gradual', 'abrupt'] }, loud: { type: 'string', enum: ['full', 'soft', 'silent'] } } } }
    }
  };
}

// Worked examples. WRITTEN BY THE IMPLEMENTING AGENT ON 30 NOV 2026, NOT BY RODRIGO: he is to replace or correct them.
const FL_EXAMPLES = [
  { say: 'very hollow', engine: 'additive', duration: 0,
    words: { hollow: 1 },
    rules: [['hollow', ['slot.even'], 'fade away'], ['hollow', ['slot.odd'], 'grow a little']] },
  { say: 'a hollow tone that slowly turns metallic and unstable', engine: 'additive', duration: 16,
    words: { hollow: 0.75, metallic: 0.75, swarming: 0.5 },
    rules: [['hollow', ['slot.even'], 'fade away'], ['metallic', ['time.late', 'register.high'], 'far above'], ['metallic', ['time.late', 'register.middle'], 'slightly above'],
      ['metallic', ['time.late', 'charge.negative'], 'pulled below'], ['swarming', ['time.late', 'own clock.high'], 'bend up'], ['swarming', ['time.late', 'own clock.low'], 'bend down'], ['shape', ['time.start'], 'fade away'], ['shape', ['time.end'], 'fade away']] },
  { say: 'airy, and the top glitters', engine: 'additive', duration: 0,
    words: { airy: 0.75, shimmering: 0.75 },
    rules: [['airy', ['register.high'], 'noise band'], ['airy', ['register.middle'], 'some noise'], ['shimmering', ['register.high', 'own fast clock.low'], 'fade away']] },
  { say: 'nasal and pulsing as one voice, then it comes apart into a crowd', engine: 'additive', duration: 8,
    words: { nasal: 0.75, pulsing: 0.75, fused: 0.5, swarming: 0.75 },
    rules: [['nasal', ['formant.near'], 'grow'], ['nasal', ['formant.far'], 'fade'], ['pulsing', ['pulse clock.low'], 'fade away'],
      ['fused', ['time.early', 'shared clock.high'], 'bend up'], ['fused', ['time.early', 'shared clock.low'], 'bend down'],
      ['swarming', ['time.late', 'own clock.high'], 'bend up'], ['swarming', ['time.late', 'own clock.low'], 'bend down'], ['swarming', ['time.late', 'influence.high'], 'charge away'],
      ['shape', ['time.start'], 'fade away'], ['shape', ['time.end'], 'fade away']] },
  { say: 'a sparse cloud of tiny grains, scattered, a little metallic', engine: 'granular', duration: 0,
    words: { grainy: 0.75, sparse: 0.75, scattered: 0.75, metallic: 0.25 },
    rules: [['grainy', ['any'], 'short grains'], ['sparse', ['any'], 'fewer grains'], ['scattered', ['any'], 'irregular grains'], ['scattered', ['register.high'], 'scatter pitch'], ['metallic', ['register.high'], 'slightly above']] },
  { say: 'a flock: the partials glide together as one body', engine: 'additive', duration: 0,
    words: { aligned: 1 },
    rules: [['aligned', ['speed.slow'], 'speed up'], ['aligned', ['neighbour.near'], 'align'], ['aligned', ['charge.extreme'], 'turn to centre']] },
  { say: 'it begins as an ordered flock and slowly falls apart into disorder', engine: 'additive', duration: 32,
    words: { aligned: 1, agitated: 0.75 },
    rules: [['aligned', ['speed.slow'], 'speed up'], ['aligned', ['time.early', 'neighbour.near'], 'align'], ['aligned', ['charge.extreme'], 'turn to centre'], ['agitated', ['time.late'], 'random push'], ['shape', ['time.start'], 'fade away'], ['shape', ['time.end'], 'fade away']] },
  { say: 'a hollow tone; then, suddenly, a restless disordered cloud; at the end it dies away', engine: 'additive', duration: 16,
    words: { hollow: 0.75, agitated: 1 },
    stages: [{ name: 'hollow tone', share: 0.4, words: { hollow: 0.75 }, arrive: 'gradual', loud: 'full' }, { name: 'disordered cloud', share: 0.4, words: { agitated: 1 }, arrive: 'abrupt', loud: 'full' }, { name: 'dies away', share: 0.2, words: { agitated: 1 }, arrive: 'gradual', loud: 'silent' }],
    rules: [['hollow', ['stage.1', 'slot.even'], 'fade away'], ['hollow', ['stage.1', 'slot.odd'], 'grow a little'], ['agitated', ['stage.2'], 'random push'], ['agitated', ['stage.3'], 'random push'], ['shape', ['stage.3'], 'fade away']] },
  { say: 'a short struck bell', engine: 'additive', duration: 2,
    words: { metallic: 1 },
    rules: [['metallic', ['register.high'], 'far above'], ['metallic', ['register.middle'], 'slightly above'], ['metallic', ['charge.negative'], 'pulled below'],
      ['shape', ['time.middle', 'register.high'], 'fade'], ['shape', ['time.late'], 'fade'], ['shape', ['time.end'], 'fade away']] }
];
function flExampleAnswer(ex) {
  const D = flDeps(), words = {}; for (const w of D.FP_WORDS) words[w] = ex.words[w] || 0;
  const o = { engine: ex.engine, duration: ex.duration, words, rules: ex.rules.map(r => ({ for: r[0], if: r[1], then: r[2] })) }; if (ex.stages) o.stages = ex.stages;
  return JSON.stringify(o);
}
function flSystemText() {
  const D = flDeps();
  let t = 'You write the rule base of a sound synthesizer. The sound is a cloud of particles; each particle is one partial (one sine wave) of a tone. ' +
    'Fuzzy rules decide what every particle does. You receive a description of a sound and you answer with JSON only: an engine, a duration, the degree of each timbre word, and a short list of rules.\n\n' +
    'ENGINE: "additive" (each particle is a continuous sine: tones, voices, bells) or "granular" (each particle is a stream of short grains: clouds, textures, rattles, anything described with grains). Use "additive" unless grains, clouds or textures are asked for.\n\n' +
    'DURATION in seconds: one of ' + FL_DURATIONS.join(', ') + '. Use 0 for an endless sound (a texture, a drone, or when nothing is said about time). Use a number for one sound that begins and ends (a note, a hit, a gesture, anything that "turns into" something).\n\n' +
    'WORDS (give each a degree: 0 not asked, 0.25 slightly, 0.5 somewhat, 0.75 clearly, 1 very):\n';
  for (const w of D.FP_WORDS) t += '- ' + w + ': ' + FL_WORD_MEANS[w] + '\n';
  t += '\nA RULE is: {"for": WORD, "if": [one or two CONDITIONS], "then": EFFECT}. It reads: IF the user wants WORD AND the conditions hold for a particle THEN the effect happens to that particle. ' +
    'A rule only acts if its word has a degree above 0. Every word with a degree above 0 needs at least one rule. Use between 1 and ' + FL_MAX_RULES + ' rules.\n\nCONDITIONS:\n';
  for (const k in D.FP_CONDS) t += '- "' + k + '": ' + D.FP_CONDS[k] + '\n';
  t += '\nEFFECTS:\n';
  for (const k in D.FP_EFFECTS) t += '- "' + k + '": ' + D.FP_EFFECTS[k].means + '\n';
  t += '\nThe special word "shape" can be used in "for". It has no degree. Its rules say how a sound with a duration begins, evolves and ends, whatever its timbre: for example {"for":"shape","if":["time.end"],"then":"fade away"} makes the sound die away. Without shape rules a sound with a duration starts and stops abruptly. Shape rules do nothing when the duration is 0.\n';
  t += '\nSTAGES (optional). When the description says that the sound changes over time ("first ... then ... at the end"), write a plan before the rules: "stages", a list of 1 to 5 stages in order. Each stage has a short "name" taken from the description, its "share" of the duration (the shares are rescaled to add up to 1), the "words" asked in that stage with their degrees, "arrive" ("gradual" or "abrupt": how the sound gets there from the stage before) and "loud" ("full", "soft" or "silent"). Then write the rules of each stage with the condition "stage.1", "stage.2", ... first in "if". The plan is what the sound will be measured against. Order among particles (aligned, gathered) needs about 10 seconds to form: give such a stage that long.\n';
  t += '\nUse only these exact names. If the description says something happens slowly, later or at the end, put "time.late" in the conditions of those rules; if it says first or at the beginning, use "time.early".';
  return t;
}
// The whole context goes with every request: the model keeps nothing between requests.
function flMessages(sentence) {
  const m = [{ role: 'system', content: flSystemText() }];
  for (const ex of FL_EXAMPLES) { m.push({ role: 'user', content: ex.say }); m.push({ role: 'assistant', content: flExampleAnswer(ex) }); }
  m.push({ role: 'user', content: String(sentence).trim() });
  return m;
}

// Read an answer. Nothing outside the menus survives; what was dropped or repaired is listed in `notes`.
function flParse(text) {
  const D = flDeps(), notes = [], words = {}; for (const w of D.FP_WORDS) words[w] = 0;
  let o = null;
  try { const s = String(text), a = s.indexOf('{'), b = s.lastIndexOf('}'); o = JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s); }
  catch (e) { return { ok: false, words, rules: [], notes: ['The answer was not JSON: ' + e.message] }; }
  for (const w of D.FP_WORDS) { const v = Number(o && o.words && o.words[w]); if (Number.isFinite(v)) words[w] = Math.max(0, Math.min(1, v)); }
  const engine = o && (o.engine === 'additive' || o.engine === 'granular') ? o.engine : null;
  if (!engine) notes.push('No usable engine in the answer: the present one is kept.');
  const dur = Number(o && o.duration), duration = FL_DURATIONS.includes(dur) ? dur : null;
  if (duration === null) notes.push('No usable duration in the answer: the present one is kept.');
  const rules = [], seen = new Set();
  for (const c of (Array.isArray(o && o.rules) ? o.rules : [])) {
    if (rules.length >= FL_MAX_RULES) { notes.push('More than ' + FL_MAX_RULES + ' rules: the rest was dropped.'); break; }
    const r = D.fpMakeRule(c, 'L' + (rules.length + 1));
    if (!r) { notes.push('Dropped a rule that is not in the menus: ' + JSON.stringify(c).slice(0, 120)); continue; }
    const key = r.word + '|' + r.ante.slice().sort().join('&') + '|' + r.effect;
    if (seen.has(key)) { notes.push('Dropped a repeated rule: ' + D.fpRuleText(r)); continue; }
    seen.add(key); rules.push(r);
  }
  for (const w of D.FP_WORDS) {
    const has = rules.some(r => r.word === w);
    if (words[w] > 0 && !has) notes.push('"' + w + '" is asked at ' + words[w] + ' but no rule serves it: it will do nothing.');
    if (words[w] === 0 && has) { words[w] = 0.5; notes.push('Rules were written for "' + w + '" but its degree was 0: set to 0.5 so that they act.'); }
  }
  if (duration > 0 && !rules.some(r => r.word === 'shape')) notes.push('The sound has a duration but no shape rule: it will start and stop abruptly.');
  if (engine === 'additive' && rules.some(r => ['grain', 'density', 'jitter', 'scatter'].includes(r.out))) notes.push('Some rules act on grains but the engine is additive: they will do nothing until the particles are grain streams.');
  // a plan of stages: it decides the degrees. A rule that reads a stage takes the degree its word has in that stage;
  // if no rule reads a stage, the rule base is compiled from the plan and the hand-written rules instead.
  let plan = null, stages = null, names = null;
  if (o && Array.isArray(o.stages) && o.stages.length > 1) {
    const pc = flPlanCheck({ engine: engine || 'additive', duration: duration || 8, stages: o.stages }); plan = pc.plan; for (const n of pc.notes) notes.push(n);
    const reads = rules.filter(r => r.ante.some(k => k.slice(0, 6) === 'stage.'));
    if (!reads.length) { const P = flPlanRules(plan); notes.push('The answer has stages but no rule reads them: the rules were compiled from the plan and the hand-written rules.'); return { ok: true, engine: plan.engine, duration: plan.duration, words: P.words, rules: P.rules, notes, plan, stages: P.stages, names: P.names }; }
    for (const r of reads) { const k = +r.ante.find(a => a.slice(0, 6) === 'stage.').slice(6), st = plan.stages[k - 1]; if (!st) continue; r.stage = k; if (r.word !== 'shape') { if (st.words[r.word] > 0) r.deg = st.words[r.word]; else notes.push('Rule ' + r.id + ' serves "' + r.word + '" in stage ' + k + ', where the plan does not ask for it: it acts at the degree of the word.'); } }
    for (const st of plan.stages) for (const w in st.words) if (words[w] === 0) words[w] = 1;
    for (const w of D.FP_WORDS) if (plan.stages.some(st => st.words[w] > 0) && rules.some(r => r.word === w && r.deg !== undefined)) words[w] = 1;
    stages = plan.stages.map(x => ({ name: x.name, share: x.share, arrive: x.arrive })); names = plan.stages.map(x => x.name);
  }
  return { ok: rules.length > 0, engine, duration: plan ? plan.duration : duration, words, rules, notes, plan, stages, names };
}

// Feedback for a revision: what the rules did, by measurement. `plain`, `got` are ftMeasure results; targets as in the tuning.
function flReached(words, plain, got, FMW) {
  const out = {};
  for (const w in words) if (words[w] > 0) { const tgt = plain[w] + words[w] * (FMW[w].full - plain[w]), d = tgt - plain[w]; out[w] = Math.abs(d) > 1e-12 ? (got[w] - plain[w]) / d : NaN; }
  return out;
}
function flFeedback(reached) {
  const lines = [];
  for (const w in reached) {
    const r = reached[w];
    lines.push('- ' + w + ': ' + (!Number.isFinite(r) ? 'could not be measured' : r < 0.1 ? 'no effect at all. The rules for it do not work; write different ones.' : r < 0.7 ? 'too weak (' + Math.round(100 * r) + ' % of what was asked). Add a rule for it or use a stronger effect.' : r > 1.4 ? 'too strong (' + Math.round(100 * r) + ' % of what was asked). Use a milder effect or fewer rules.' : 'about right (' + Math.round(100 * r) + ' %). Keep its rules.'));
  }
  return 'I rendered your rules and measured the sound. Result for each word that was asked:\n' + lines.join('\n') + '\nWrite the complete answer again, same format, changing only what is needed.';
}

// No model: the sentence only sets the word degrees, from the words it contains and the hedges before them.
const FL_SYNONYMS = { hollow: ['hollow', 'clarinet'], nasal: ['nasal', 'vowel'], metallic: ['metallic', 'metal', 'bell', 'inharmonic'], fused: ['fused', 'vibrato', 'together', 'one voice'],
  swarming: ['swarming', 'swarm', 'crowd', 'chorus', 'unstable', 'erratic'], pulsing: ['pulsing', 'pulse', 'tremolo', 'throbbing'], shimmering: ['shimmering', 'shimmer', 'glitter', 'flicker'], airy: ['airy', 'breathy', 'breath', 'noisy', 'air'],
  grainy: ['grainy', 'grain', 'granular', 'rattle', 'buzz'], sparse: ['sparse', 'thin', 'few'], scattered: ['scattered', 'scatter', 'irregular', 'cloud'],
  drifting: ['drifting', 'drift', 'wander', 'gliding'], aligned: ['aligned', 'order', 'flock', 'as one body', 'agree', 'together', 'ordenad'], gathered: ['gathered', 'cluster', 'bunch', 'knot', 'agrupad'], agitated: ['agitated', 'disorder', 'turbulent', 'chaotic', 'chaos', 'restless', 'disturbed', 'falls apart', 'caotic', 'caos', 'agitad', 'desorden'], calm: ['calm', 'still', 'settle', 'quiet', 'tranquil', 'at rest', 'comes to rest', 'quiet'] };
// After listening (2 Dec 2026): what was asked as chaotic did not sound chaotic enough. "Chaos" now asks for more than
// the random push: every particle also bends on its own and flickers, and the word counts as strong (degree 1).
for (const k of ['chaotic', 'chaos', 'caotic', 'caos']) { FL_SYNONYMS.swarming.push(k); FL_SYNONYMS.shimmering.push(k); }
const FL_STRONG = ['chaotic', 'chaos', 'caotic', 'caos'];
function flWordsOnly(sentence) {
  const D = flDeps(), s = ' ' + String(sentence).toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ') + ' ', words = {};
  for (const w of D.FP_WORDS) {
    words[w] = 0;
    for (const syn of FL_SYNONYMS[w]) {
      const i = s.indexOf(' ' + syn); if (i < 0) continue;
      const before = s.slice(Math.max(0, i - 24), i + 1).split(' ').filter(Boolean).slice(-2).join(' ');
      let d = FL_STRONG.includes(syn) ? 1 : 0.75;
      if (/\b(not|no|without|never)\b/.test(before)) d = 0;
      else if (/\b(very|extremely|fully|strongly)\b/.test(before)) d = 1;
      else if (/\b(somewhat|slightly|bit|little|faintly|mildly)\b/.test(before)) d = 0.4;
      words[w] = Math.max(words[w], d); break;
    }
  }
  return words;
}

// For the comparison "random rules, then tuned": the same form filled in by chance, with the same word degrees.
function flRandomRules(words, n, rnd) {
  const D = flDeps(), asked = D.FP_WORDS.filter(w => words[w] > 0), conds = Object.keys(D.FP_CONDS), effs = Object.keys(D.FP_EFFECTS), rules = [];
  const pick = a => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < n && asked.length; i++) {
    const c = { for: asked[i % asked.length], if: rnd() < 0.5 ? [pick(conds)] : [pick(conds), pick(conds)], then: pick(effs) };
    const r = D.fpMakeRule(c, 'R' + (rules.length + 1)); if (r) rules.push(r);
  }
  return rules;
}


// ---------------------------------------------------------------- the plan of stages (2 Dec 2026)
// A plan says, before any rule is written, what the sentence asks for in each part of the sound:
//   { engine, duration, stages: [{ name, share, words: { word: degree }, arrive: 'gradual' | 'abrupt', loud: 'full' | 'soft' | 'silent' }] }
// It is short, it can be read and edited, and it is what the result is measured against. A language model can write
// it (the form has a "stages" entry); flPlanRead writes one with no model, from the connectives of the sentence.
const FL_MAX_STAGES = 5;
const FL_SPLIT = /\s*(?:;|\.|,? and then |,? then |,? after that |,? afterwards |,? later |,? finally |,? and finally |,? until |,? and ends | that (?:slowly |gradually |suddenly )?(?:becomes|turns into|turns|scatters|thins out|falls apart) |,? (?:slowly |gradually |suddenly )?(?:becomes|becoming|turning into|turns into) |,? (?:and |y )?(?:slowly |gradually |suddenly |then )?(?:falls apart|comes apart|dissolves|breaks up) |,? (?:and |y )?despues |,? (?:y )?luego |,? (?:y )?al final |,? (?:y )?finalmente |,? hasta )\s*/;
const FL_SILENT = /(disappear|vanish|dies? away|dies? out|fades? out|fades? away|fades? to nothing|silence|silent|desapare|se apaga|silencio|se desvanec)/;
const FL_ABRUPT = /(suddenly|abruptly|at once|all at once|de golpe|de repente|subitamente|bruscamente)/;
function flPlanRead(sentence) {
  const D = flDeps(), raw = String(sentence).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), s = ' ' + raw.replace(/\s+/g, ' ').trim() + ' ';
  // keep what the connective itself says: a clause cut off by "falls apart", "scatters" or "thins out" is about that
  const parts = [], re = new RegExp(FL_SPLIT.source, 'g'); let last = 0, m, carry = '';
  while ((m = re.exec(s))) { if (m.index === re.lastIndex) { re.lastIndex++; continue; } parts.push({ text: carry + s.slice(last, m.index), abrupt: false }); carry = /(scatters|thins out|falls apart|comes apart|dissolves|breaks up|suddenly|gradually|slowly)/.test(m[0]) ? m[0] + ' ' : ''; last = re.lastIndex; }
  parts.push({ text: carry + s.slice(last) });
  const stages = [];
  for (const p of parts) {
    const t = p.text.trim(); if (!t) continue;
    const w = flWordsOnly(t.replace(/thins out/, 'sparse').replace(/scatters/, 'disorder')), words = {}; for (const k in w) if (w[k] > 0) words[k] = w[k];
    const silent = FL_SILENT.test(t), prev = stages[stages.length - 1];
    if (!Object.keys(words).length && !silent) continue;            // a clause with nothing the vocabulary knows says nothing about the sound
    const name = t.replace(/\b(a|an|the|it|that|of|and|is|as|into|at|first|then|un|una|el|la|que|se|y|quiero|sonido|sound|tone|i|want|starts?|begins?|comience|comienza|empieza|simply|simplemente|slowly|gradually|little|by|when|near|end|down|out|on|its?)\b/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ') || 'stage ' + (stages.length + 1);
    stages.push({ name, share: silent ? 0.2 : 1, words: silent && !Object.keys(words).length && prev ? Object.assign({}, prev.words) : words, arrive: FL_ABRUPT.test(t) ? 'abrupt' : 'gradual', loud: silent ? 'silent' : 'full' });
  }
  if (stages.length < 2) return null;                                // no course in time was found: the sentence is handled as before
  const st = stages.slice(0, FL_MAX_STAGES), body = st.filter(x => x.loud !== 'silent').length || 1, quiet = st.filter(x => x.loud === 'silent').length;
  for (const x of st) x.share = x.loud === 'silent' ? 0.2 : +((1 - 0.2 * quiet) / body).toFixed(3);
  const all = {}; for (const x of st) for (const k in x.words) all[k] = 1;
  const collective = D.FP_FLOCK_WORDS.some(k => all[k]), granular = D.FP_GRAIN_WORDS.some(k => all[k]) || / grain/.test(s);
  const duration = / (short|brief|corto|breve) /.test(s) ? 4 : / (long|largo) /.test(s) ? 60 : collective ? 32 : 8;
  return flPlanCheck({ engine: granular ? 'granular' : 'additive', duration, stages: st }).plan;
}
// Nothing outside the menus survives. Returns { ok, plan, notes }.
function flPlanCheck(p) {
  const D = flDeps(), notes = []; if (!p || !Array.isArray(p.stages) || !p.stages.length) return { ok: false, plan: null, notes: ['No stages.'] };
  if (p.stages.length > FL_MAX_STAGES) notes.push('More than ' + FL_MAX_STAGES + ' stages: the rest was dropped.');
  const stages = p.stages.slice(0, FL_MAX_STAGES).map((x, k) => { const words = {}; for (const w of D.FP_WORDS) { const v = Number(x && x.words && x.words[w]); if (v > 0) words[w] = Math.min(1, v); }
    return { name: String((x && x.name) || 'stage ' + (k + 1)).replace(/[^\w \-']/g, ' ').trim().slice(0, 32) || 'stage ' + (k + 1), share: Math.max(0.01, Number(x && x.share) || 1), words, arrive: x && x.arrive === 'abrupt' ? 'abrupt' : 'gradual', loud: x && (x.loud === 'silent' || x.loud === 'soft') ? x.loud : 'full' }; });
  let tot = 0; for (const x of stages) tot += x.share; for (const x of stages) x.share = +(x.share / tot).toFixed(4);
  const dur = Number(p.duration), duration = FL_DURATIONS.includes(dur) && dur > 0 ? dur : 8; if (duration !== dur) notes.push('A plan needs a duration: set to ' + duration + ' s.');
  const plan = { engine: p.engine === 'granular' ? 'granular' : 'additive', duration, stages };
  for (const n of flPlanWarnings(plan)) notes.push(n);
  return { ok: true, plan, notes };
}
// What the dynamics allow. Order among neighbours takes seconds to form (3 to 10 s at the default radius, measured), so
// a stage that asks for it and lasts less cannot be reached. Said in words, not hidden.
const FL_ORDER_SECONDS = 10;
function flPlanWarnings(plan) {
  const out = [];
  plan.stages.forEach((x, k) => { const sec = x.share * plan.duration;
    if (x.loud !== 'silent' && (x.words.aligned >= 0.5 || x.words.gathered >= 0.5) && sec < FL_ORDER_SECONDS) out.push('Stage ' + (k + 1) + ' (' + x.name + ') asks for order among the particles and lasts ' + sec.toFixed(1) + ' s. Order takes up to ' + FL_ORDER_SECONDS + ' s to form: make the sound longer or give this stage a larger share.');
    if (x.loud === 'silent' && !Object.keys(x.words).length && k === 0) out.push('Stage 1 is silent.'); });
  return out;
}
function flPlanText(plan) {
  return plan.stages.map((x, k) => (k + 1) + '. ' + x.name + ': ' + Math.round(100 * x.share) + ' % (' + (x.share * plan.duration).toFixed(1) + ' s), ' + (Object.keys(x.words).map(w => w + ' ' + x.words[w]).join(', ') || 'no word') + (x.loud !== 'full' ? ', ' + x.loud : '') + (k ? ', reached ' + (x.arrive === 'abrupt' ? 'abruptly' : 'gradually') : '')).join('\n');
}
// From a plan to a rule base, with no model: every hand-written rule of every word a stage asks for, with the stage as
// one more condition and the stage's degree for that word. A rule reads, for example,
// "IF you want aligned (0.75) AND the sound is in stage 2 (calm) AND a neighbour is near THEN it takes the direction of its neighbours".
function flPlanRules(plan, base) {
  const D = flDeps(), rules = [], words = {}; for (const w of D.FP_WORDS) words[w] = 0;
  plan.stages.forEach((x, k) => {
    for (const w in x.words) { if (!(x.words[w] > 0)) continue; words[w] = 1;
      for (const r of (base || D.FP_RULES)) if (r.word === w) { if (plan.engine !== 'granular' && D.FP_GRAIN_OUTS.includes(r.out)) continue;
        rules.push({ id: r.id + '@' + (k + 1), word: w, ante: ['stage.' + (k + 1)].concat(r.ante.filter(a => a !== 'any')), out: r.out, val: r.val, then: r.then, deg: x.words[w], stage: k + 1, from: r.id }); } }
    if (x.loud === 'silent') rules.push({ id: 'V@' + (k + 1), word: 'shape', ante: ['stage.' + (k + 1)], out: 'level', val: -60, then: 'it falls silent', stage: k + 1 });
    else if (x.loud === 'soft') rules.push({ id: 'V@' + (k + 1), word: 'shape', ante: ['stage.' + (k + 1)], out: 'level', val: -14, then: 'it gets softer', stage: k + 1 });
  });
  return { rules, words, stages: plan.stages.map(x => ({ name: x.name, share: x.share, arrive: x.arrive })), names: plan.stages.map(x => x.name) };
}
if (typeof module !== 'undefined') Object.assign(module.exports = {}, { FL_MAX_STAGES, flPlanRead, flPlanCheck, flPlanWarnings, flPlanText, flPlanRules });
if (typeof module !== 'undefined') Object.assign(module.exports, { flSchema, flMessages, flSystemText, flParse, flReached, flFeedback, flWordsOnly, flRandomRules, FL_EXAMPLES, flExampleAnswer, FL_DEGREES, FL_MAX_RULES, FL_DURATIONS, FL_WORD_MEANS });
