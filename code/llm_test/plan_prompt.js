// Short request: the language model writes ONLY the plan of stages (24 Dec 2026). The tested hand-written rules play it.
// The instructions and the worked examples below WERE DRAFTED BY CLAUDE, NOT BY RODRIGO: he is to replace or correct them.
// No worked example has the same set of words as a benchmark sentence (make_requests.js checks it).
const L = require('../llm.js'), C = require('../core.js');
const PP_DEGREES = [0.25, 0.5, 0.75, 1];
function ppSchema() {
  const words = {}; for (const w of C.FP_WORDS) words[w] = { type: 'number', enum: PP_DEGREES };
  return { type: 'object', additionalProperties: false, required: ['engine', 'duration', 'stages'], properties: {
    engine: { type: 'string', enum: ['additive', 'granular'] },
    duration: { type: 'number', enum: L.FL_DURATIONS },
    stages: { type: 'array', minItems: 1, maxItems: 5, items: { type: 'object', additionalProperties: false, required: ['name', 'share', 'words', 'arrive', 'loud'], properties: {
      name: { type: 'string' }, share: { type: 'number', enum: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
      words: { type: 'object', additionalProperties: false, properties: words },
      arrive: { type: 'string', enum: ['gradual', 'abrupt'] }, loud: { type: 'string', enum: ['full', 'soft', 'silent'] } } } } } };
}
function ppSystemText() {
  let t = 'You read a description of a sound and write a plan for a synthesizer. The sound is a group of particles; each particle is one partial (a sine wave) or one stream of short grains. ' +
    'You do not write rules or code: fixed rules will play your plan. Answer with JSON only, in this form:\n' +
    '{"engine": ENGINE, "duration": SECONDS, "stages": [{"name": TEXT, "share": NUMBER, "words": {WORD: DEGREE}, "arrive": "gradual" or "abrupt", "loud": "full", "soft" or "silent"}]}\n\n' +
    'ENGINE: "granular" when the description speaks of grains, or asks for grainy, sparse or scattered; otherwise "additive".\n' +
    'DURATION in seconds: 0 for a sound that does not change (it goes on without end). For a sound that changes over time use 16, or 32 if any stage asks for aligned or gathered (order among particles takes about 10 seconds to form).\n' +
    'STAGES: a sound that does not change has ONE stage. Write several stages (at most 5), in order, only when the description says that the sound changes over time. ' +
    '"name": two or three words taken from the description. "share": the part of the duration the stage takes (one stage: 1). ' +
    '"arrive": "abrupt" only if the description says the change is sudden. "loud": "silent" for a stage in which the sound dies away, otherwise "full".\n' +
    'WORDS: in each stage, only the words that the description asks for in that stage, each with a degree: 0.25 slightly, 0.5 somewhat, 0.75 clearly (use this when no degree is said), 1 very. ' +
    'Most descriptions ask for one to three words. Descriptions often do not use these words: choose by meaning. A quality that is denied ("not", "without", "no") is left out. These are the only words:\n';
  for (const w of C.FP_WORDS) t += '- ' + w + ': ' + L.FL_WORD_MEANS[w] + '\n';
  return t.trim();
}
const one = (name, words) => [{ name, share: 1, words, arrive: 'gradual', loud: 'full' }];
const PP_EXAMPLES = [
  { say: 'a drone with a strong vowel colour and a little breath', engine: 'additive', duration: 0, stages: one('vowel drone', { nasal: 1, airy: 0.25 }) },
  { say: 'like a stopped organ pipe, with a slow tremolo', engine: 'additive', duration: 0, stages: one('organ pipe tremolo', { hollow: 0.75, pulsing: 0.5 }) },
  { say: 'a struck metal bar whose upper partials glitter', engine: 'additive', duration: 0, stages: one('metal bar', { metallic: 0.75, shimmering: 0.75 }) },
  { say: 'no vibrato and nothing inharmonic: just an extremely nasal tone', engine: 'additive', duration: 0, stages: one('nasal tone', { nasal: 1 }) },
  { say: 'a dense rattle of very short grains, as regular as a motor', engine: 'granular', duration: 0, stages: one('dense rattle', { grainy: 1 }) },
  { say: 'the lines march in step like a formation, with some breath in the sound', engine: 'additive', duration: 0, stages: one('lines in step', { aligned: 1, airy: 0.5 }) },
  { say: 'a jostled, restless hum whose even harmonics are rather weak', engine: 'additive', duration: 0, stages: one('restless hum', { agitated: 0.75, hollow: 0.5 }) },
  { say: 'a single voice with vibrato; all at once it shatters into independent lines; finally it fades to nothing', engine: 'additive', duration: 16,
    stages: [{ name: 'single voice', share: 0.4, words: { fused: 0.75 }, arrive: 'gradual', loud: 'full' }, { name: 'independent lines', share: 0.4, words: { swarming: 1 }, arrive: 'abrupt', loud: 'full' }, { name: 'fades to nothing', share: 0.2, words: { swarming: 1 }, arrive: 'gradual', loud: 'silent' }] },
  { say: 'wandering lines that are slowly drawn into tight packs, and then everything freezes into a plain tone', engine: 'additive', duration: 32,
    stages: [{ name: 'wandering lines', share: 0.3, words: { drifting: 0.75 }, arrive: 'gradual', loud: 'full' }, { name: 'tight packs', share: 0.4, words: { gathered: 0.75 }, arrive: 'gradual', loud: 'full' }, { name: 'plain tone', share: 0.3, words: { calm: 1 }, arrive: 'gradual', loud: 'full' }] },
  { say: 'isolated grains with long silences between them, which multiply into an irregular swarm of grains', engine: 'granular', duration: 16,
    stages: [{ name: 'isolated grains', share: 0.5, words: { sparse: 1 }, arrive: 'gradual', loud: 'full' }, { name: 'irregular swarm', share: 0.5, words: { scattered: 0.75 }, arrive: 'gradual', loud: 'full' }] }
];
const ppAnswer = ex => JSON.stringify({ engine: ex.engine, duration: ex.duration, stages: ex.stages });
function ppMessages(sentence, withExamples) {
  const m = [{ role: 'system', content: ppSystemText() }];
  if (withExamples !== false) for (const ex of PP_EXAMPLES) { m.push({ role: 'user', content: ex.say }); m.push({ role: 'assistant', content: ppAnswer(ex) }); }
  m.push({ role: 'user', content: String(sentence).trim() }); return m;
}
// Read an answer: { ok, plan, union } where union holds, for each word, the largest degree any stage asks for.
function ppParse(text) {
  let o = null; try { const s = String(text), a = s.indexOf('{'), b = s.lastIndexOf('}'); o = JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s); } catch (e) { return { ok: false, note: 'not JSON' }; }
  if (!o || !Array.isArray(o.stages) || !o.stages.length) return { ok: false, note: 'no stages' };
  const pc = L.flPlanCheck({ engine: o.engine, duration: o.duration > 0 ? o.duration : 8, stages: o.stages }); if (!pc.plan) return { ok: false, note: 'no plan' };
  const union = {}; for (const w of C.FP_WORDS) union[w] = 0; for (const st of pc.plan.stages) for (const w in st.words) union[w] = Math.max(union[w], st.words[w]);
  return { ok: true, plan: pc.plan, union, engine: pc.plan.engine, durationSaid: o.duration, nStages: pc.plan.stages.length };
}
module.exports = { ppSchema, ppSystemText, ppMessages, ppParse, ppAnswer, PP_EXAMPLES };
