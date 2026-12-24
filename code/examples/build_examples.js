// Builds index.html and audio/*.mp3: listening examples. Each description was read by a language model (Qwen2.5, 32.8 billion
// parameters, answers saved in ../llm_test/results2), its plan was compiled into the hand-written rules, and the sound was
// rendered with the same engine and settings as the interactive page (seed 1, 110 Hz, 24 particles, strengths at 1, no tuning).
const fs = require('fs'), cp = require('child_process'), C = require('../core.js'), L = require('../llm.js'), P = require('../llm_test/plan_prompt.js'), S2 = require('../llm_test/sentences2.js').FB2_SENTENCES;
const IDS = ['t01', 't03', 't05', 't08', 't12', 't15', 't19', 't23', 't21', 't20', 't22', 't18'], MODEL = 'qwen2.5_32b';
const PLAIN = { hollow: 'the even harmonics are attenuated and the odd ones are kept', nasal: 'partials near a vowel formant are raised and the others are attenuated', metallic: 'the middle and high partials move above their harmonic frequencies', fused: 'all partials follow the same vibrato', swarming: 'each partial moves up and down in frequency on its own', pulsing: 'all partials get louder and softer together', shimmering: 'each partial gets louder and softer on its own', airy: 'the middle and high partials spread into noise', grainy: 'the grains become very short', sparse: 'fewer grains are produced', scattered: 'the grains start at irregular times and spread in frequency', drifting: 'each particle travels on its own through frequency and stereo position', aligned: 'each particle takes the direction of its neighbours', gathered: 'the particles move toward one another and form groups', agitated: 'each particle is pushed at random', calm: 'the particles slow down and return to their harmonic frequencies' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wav(file, L_, R_) { let peak = 0; for (let i = 0; i < L_.length; i++) peak = Math.max(peak, Math.abs(L_[i]), Math.abs(R_[i])); const g = peak > 0 ? 0.89 / peak : 1, n = L_.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L_[i] * g)) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R_[i] * g)) * 32767), 46 + i * 4); }
  fs.writeFileSync(file + '.wav', b); cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file + '.wav', '-codec:a', 'libmp3lame', '-b:a', '160k', file + '.mp3']); fs.unlinkSync(file + '.wav'); return peak; }
function render(plan) { const Pr = L.flPlanRules(plan); let rules = Pr.rules; if (plan.stages.length === 1) rules = rules.concat(C.FP_RULES.filter(r => r.word === 'shape'));
  const cfg = { seed: 1, pitch: 110, particles: 24, level: 0.5, rules, words: Pr.words, engine: plan.engine, mode: 'finite', timeSpan: plan.duration, stages: plan.stages.map(x => ({ name: x.name, share: x.share, arrive: x.arrive })) };
  const o = C.fpRenderOffline(cfg, plan.duration, { settle: 0, trace: false }); return { o, rules, names: plan.stages.map(x => x.name) }; }
const items = [];
{ const plan = { engine: 'additive', duration: 6, stages: [{ name: 'plain', share: 1, words: {}, arrive: 'gradual', loud: 'full' }] }; const r = render(plan); wav(__dirname + '/audio/plain', r.o.L, r.o.R); }
for (const id of IDS) { const s = S2.find(x => x.id === id), p = P.ppParse(JSON.parse(fs.readFileSync(__dirname + '/../llm_test/results2/' + MODEL + '/B_' + id + '.json', 'utf8')).message.content), plan = p.plan;
  if (!(p.durationSaid > 0)) plan.duration = plan.stages.some(x => C.FP_FLOCK_WORDS.some(w => x.words[w] > 0)) ? 16 : 8;
  const r = render(plan), peak = wav(__dirname + '/audio/' + id, r.o.L, r.o.R), lw = L.flWordsOnly(s.say), list = Object.keys(lw).filter(k => lw[k] > 0);
  const exact = C.FP_WORDS.every(k => (s.words[k] > 0) === (p.union[k] > 0));
  items.push({ id, say: s.say, plan, rules: r.rules.filter(x => x.word !== 'shape').map(x => C.fpRuleText(x, plan.stages.length > 1 ? r.names : null)), list, exact, want: s.words }); console.log(id, plan.duration + ' s', plan.engine, 'peak', peak.toFixed(3), exact ? '' : 'NOT as annotated'); }
const deg = d => d >= 1 ? 'very ' : d >= 0.75 ? '' : d >= 0.5 ? 'somewhat ' : 'slightly ';
let cards = '';
items.forEach((it, i) => { const T = it.plan.duration, many = it.plan.stages.length > 1;
  const stages = it.plan.stages.map((st, k) => { const ws = Object.keys(st.words); return `<div class="stage" style="flex:${st.share}"><span class="when">${many ? 'Stage ' + (k + 1) + ', ' + Math.round(st.share * T) + ' s' + (st.arrive === 'abrupt' ? ', reached abruptly' : '') + (st.loud !== 'full' ? ', ' + st.loud : '') : 'One stage, ' + T + ' s'}</span><b>${ws.length ? ws.map(w => deg(st.words[w]) + w).join(', ') : 'no word'}</b>${ws.map(w => `<span class="means">${w}: ${PLAIN[w]}</span>`).join('')}</div>`; }).join('');
  cards += `<article><h3>${i + 1}. &ldquo;${esc(it.say)}&rdquo;</h3>
<p class="lab">Plan written by the language model${it.exact ? '' : ' <span class="warn">(not the reading that was expected: see the note)</span>'}</p><div class="plan">${stages}</div>
<audio controls preload="none" src="audio/${it.id}.mp3"></audio>
<details><summary>The ${it.rules.length} fuzzy rules that this plan selects</summary><ul>${it.rules.map(r => '<li>' + esc(r) + '</li>').join('')}</ul></details>
<p class="note">Fixed word list, for comparison: ${it.list.length ? 'finds ' + it.list.join(', ') + '.' : 'finds no word in this description, so it gives the plain sound.'}${it.exact ? '' : ' Expected reading: ' + Object.keys(it.want).join(', then ') + '. The model added a stage (<i>calm</i>) for &ldquo;loses its detuning&rdquo;. The error is visible in the plan, before any sound is made.'}</p></article>\n`; });
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fuzzy, Explainable and Training-Free Sound Synthesis from Verbal Descriptions: listening examples</title>
<style>
:root { --ink: #1c2422; --muted: #5f6a66; --line: #d3d8d4; --accent: #0d6b6e; --soft: #eef3f2; --warn: #a3470f; color-scheme: light; }
* { box-sizing: border-box; } body { margin: 0 auto; max-width: 860px; padding: 28px 20px 48px; background: #fff; color: var(--ink); font: 16px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; }
h1 { font-size: 24px; line-height: 1.25; margin: 0 0 10px; font-weight: 600; } h2 { font-size: 18px; margin: 30px 0 8px; font-weight: 600; } h3 { font-size: 17px; margin: 0 0 10px; font-weight: 600; line-height: 1.35; }
p { margin: 0 0 12px; } .note { color: var(--muted); font-size: 14px; margin: 8px 0 0; } .lab { font-size: 14px; color: var(--muted); margin: 0 0 4px; } .warn { color: var(--warn); }
ol.steps { margin: 0 0 12px; padding-left: 22px; } ol.steps li { margin-bottom: 4px; }
article { border-top: 1px solid var(--line); padding: 20px 0 18px; }
.plan { display: flex; gap: 4px; margin-bottom: 10px; } .stage { background: var(--soft); border-left: 3px solid var(--accent); padding: 8px 10px; min-width: 0; }
.stage b { display: block; font-weight: 600; } .when { display: block; font-size: 13px; color: var(--muted); } .means { display: block; font-size: 13px; color: var(--muted); margin-top: 3px; }
audio { display: block; width: 100%; margin: 6px 0; } details { font-size: 14px; margin-top: 6px; } summary { cursor: pointer; color: var(--accent); } details ul { margin: 6px 0 0; padding-left: 22px; color: var(--muted); }
footer { margin-top: 26px; border-top: 1px solid var(--line); padding-top: 14px; color: var(--muted); font-size: 14px; } a { color: var(--accent); }
@media (max-width: 560px) { body { padding: 18px 12px 36px; } h1 { font-size: 21px; } .plan { flex-direction: column; } }
</style></head><body>
<h1>Fuzzy, Explainable and Training-Free Sound Synthesis from Verbal Descriptions</h1>
<p>Listening examples for the article by Rodrigo F. C&aacute;diz. Each example shows the three steps of the method:</p>
<ol class="steps"><li>A verbal description of a sound. None of these descriptions uses a word of the system's vocabulary.</li>
<li>The plan of stages that a general-purpose language model wrote for it, in the sixteen words of the vocabulary. The model was not trained for this task.</li>
<li>The sound, produced by hand-written fuzzy rules that the plan selects. The rules control the frequency, level and stereo position of 24 particles, which are sinusoidal partials or streams of grains. No recordings are used.</li></ol>
<p>The sound of the system when no word is asked is a plain harmonic tone. It is the reference against which every example can be compared:</p>
<audio controls preload="none" src="audio/plain.mp3"></audio>
<p class="note">Headphones or loudspeakers are recommended: several examples use the stereo field and low levels. The examples that change over time last 16 seconds.</p>
<h2>Examples</h2>
${cards}
<footer><p>Language model: Qwen2.5 with 32.8 billion parameters, as published, temperature 0. The plans are shown exactly as the model wrote them. Sounds rendered at 110 Hz with 24 particles and rule strengths at 1, without tuning. ${items.filter(x => !x.exact).length ? 'One example is included in which the model did not read the description as expected.' : ''}</p>
<p><a href="../simple/index.html">Interactive version</a>: write a description, see the stages and the active rules, and change them.</p></footer>
</body></html>`;
fs.writeFileSync(__dirname + '/index.html', html); console.log('index.html', html.length, 'characters');
