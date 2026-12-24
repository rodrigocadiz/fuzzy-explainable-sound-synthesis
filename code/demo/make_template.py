# Derives demo/template_demo.html from ../template.html: interface only; the engine, measures, tuning and planner files are shared.
import re,os
d=os.path.dirname(os.path.abspath(__file__)); t=open(d+'/../template.html',encoding='utf8').read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
def cut(a,b,new):           # replace from a up to and including b
    global t
    i=t.index(a); j=t.index(b,i)+len(b); t=t[:i]+new+t[j:]
# --- head
cut('<link rel="preconnect"','rel="stylesheet">','<meta name="description" content="Sound synthesis from a verbal description by means of fuzzy rules, without recordings or training.">')
rep('<title>Fuzzy Particles</title>','<title>Fuzzy, Explainable and Training-Free Sound Synthesis from Verbal Descriptions</title>')
# --- header
cut('  <div class="brand">','  </div>\n  <div id="prompt"','''  <div class="brand"><h1>Fuzzy, Explainable and Training-Free Sound Synthesis from Verbal Descriptions</h1><button id="tabWords" class="only06">Back to the main instrument</button></div>
  <div id="prompt"''')
rep('<textarea id="sentence" rows="1" aria-label="Describe the sound" placeholder="a hollow tone that slowly turns metallic and unstable"></textarea>','<textarea id="sentence" rows="1" aria-label="Describe the sound and how it changes" placeholder="a hollow tone that slowly turns metallic and unstable"></textarea>')
rep('<button id="writeRules" title="A language model writes the rules for this sentence. Load one in the Model tab first.">Write rules</button>','<button id="writeRules" title="Turn the sentence into a plan and rules, and play them">Make this sound</button>')
# --- the bar becomes a group on the left; intro and examples take its place
i=t.index('<div id="bar2" class="wonly">'); j=t.index('<p id="llmStatus"')
t=t[:i]+'''<div id="intro" class="wonly">
  <p>This system synthesizes sound from a verbal description. The description is divided into stages, each associated with one or more timbre words, and each stage is converted into a set of fuzzy rules. The rules control the frequency, level and stereo position of 24 particles, which are either sinusoidal partials or streams of grains. The system uses no recordings and requires no training. The rules active at each moment are displayed while the sound plays.</p>
  <div class="row" id="examples" aria-label="Example sentences"><span class="lab">Try one</span></div>
  <details id="vocab"><summary>Which words does it know?</summary><div id="vocabList"></div></details>
</div>
'''+t[j:]
rep('Type a sentence above, or turn the word knobs. Rules, time, tuning and the language model are in the panel at the bottom.','Press an example, type your own sentence, or turn the knobs.')
rep('''<p id="llmStatus" class="wonly">''','''<p id="llmStatus" class="wonly" role="status" aria-live="polite">''')
rep('      <h2>What you ask for</h2>\n','      <h2>The words</h2>\n      <p class="hint" id="knobHint" style="margin:0 0 8px"></p>\n')
rep('''      <div class="row" id="presets" aria-label="Phrases" style="margin-top:10px"></div>''','''      <details style="margin-top:8px"><summary>Ready-made combinations</summary><div class="row" id="presets" aria-label="Combinations of words"></div></details>''')
rep('''<output id="levelO"></output></div>
      </div>
''','''<output id="levelO"></output></div>
      </div>
      <div class="group">
        <h2>Kind of sound</h2>
        <div class="kv"><span>particles are</span><span class="seg" role="radiogroup" aria-label="What a particle is"><label><input type="radio" name="eng" id="engAdd" checked>partials</label><label><input type="radio" name="eng" id="engGran">grains</label></span></div>
        <div class="kv"><span>time</span><span class="seg" role="radiogroup" aria-label="Endless or finite"><label><input type="radio" name="smode" id="modeLoop" checked>endless</label><label><input type="radio" name="smode" id="modeFinite">one sound</label></span></div>
        <div class="ctl"><label for="wTimeSpan" id="spanLabel">loop length</label><input id="wTimeSpan" type="range" min="0" max="1" step="0.001" value="0.525"><output id="wTimeSpanO"></output></div>
      </div>
''')
rep('''      <span id="clock"></span></div>''','''      <span id="clock"></span><button id="restartTime" class="wonly" title="Play from the start">&#9654; From the start</button></div>''')
rep('''    <div id="state"></div>
  </section>''','''    <div id="state"></div>
    <div id="why" class="wonly">
      <div id="planCol">
        <h2>The plan</h2>
        <div id="cards"></div>
        <div class="row" id="planBtns"><button id="planMeasure" disabled title="Renders the sound, measures it and compares it with the plan">Check the sound against the plan</button><button id="planTune" disabled title="Adjusts only how strongly each rule acts, never what it says">Tune to the plan</button></div>
        <div id="planOut" aria-live="polite"></div>
      </div>
      <div id="nowCol">
        <h2>Why it sounds like this now</h2>
        <ul id="now"></ul>
        <button id="allRules" class="linky">See and switch every rule</button>
      </div>
    </div>
  </section>''')
# --- bottom panel
rep('<button role="tab" data-tab="model" class="wonly" aria-selected="false">Model</button>\n','')
rep('<button role="tab" data-tab="rules" aria-selected="true">Rules</button>','<button role="tab" data-tab="rules" aria-selected="false">All rules</button>')
rep('<button role="tab" data-tab="research" class="wonly" aria-selected="false">Research</button>','<button role="tab" data-tab="model" class="wonly" aria-selected="false">Language model (optional)</button>\n    <button role="tab" data-tab="research" class="wonly" aria-selected="false">Advanced</button>')
rep('<button id="fold" aria-expanded="true" title="Fold or unfold this panel">Fold</button>','<button id="fold" aria-expanded="false" title="Fold or unfold this panel">Unfold</button>')
rep('<section id="panel" aria-label="Details">','<section id="panel" class="folded" aria-label="Details">')
rep('<div class="row"><button id="revise" disabled>Revise from measurements</button><button id="wordsOnly">Words only, no model</button></div>','''<div class="row" role="radiogroup" aria-label="Who reads the sentence"><span class="lab">The sentence is read by</span><label><input type="radio" name="reader" id="readList" checked> the word list (no download)</label><label><input type="radio" name="reader" id="readModel" disabled> the language model</label><button id="revise" disabled>Revise from measurements</button></div>''')
cut('    <div class="row"><button id="planMeasure" disabled>Measure against the plan','<pre id="planBox" class="hint" style="white-space:pre-wrap;margin:6px 0">No plan: the sentence did not describe a change in time.</pre>','')
cut('<p class="hint">A small language model that runs inside this page','needs no model.</p>','<p class="hint">Not needed for anything on this page. A small language model can run inside the browser and write the plan and the rules itself, choosing from the same menus you see in the rules. It is not trained on this instrument and never touches the sound. The first load downloads several hundred megabytes and needs WebGPU (Chrome or Edge).</p>')
rep('<div class="row"><button id="saveTrace">','<div class="row"><button id="tab2006">Open the 2006 system (port of the Pd patches)</button><button id="saveTrace">')
rep('"Run benchmark" needs a loaded model and takes several minutes; its messages appear in the line under the top bar.','"Run benchmark" loads the language model if needed and takes 10 to 20 minutes.')
rep('The switch and the duration are in the bar at the top.','The switch and the duration are at the left, under "Kind of sound".')
# --- foot
rep('<script id="core">','''<footer><a href="https://rodrigocadiz.com">Rodrigo F. C&aacute;diz</a>, Pontificia Universidad Cat&oacute;lica de Chile. The measures shown here are our definitions of the words, not a listener's judgement.</footer>
<script id="core">''')
# --- styles
rep("note: 'Fuzzy Particles: rendered","note: 'Rendered")
rep('@media (prefers-reduced-motion','''/* ---- demo additions */
.sr { width: 1px !important; right: 0; }
#wordSliders .knob { position: relative; }
body:not(.mode2006) .only06 { display: none; }
.brand { min-width: 0; } h1 { text-transform: none; letter-spacing: 0; font-size: 18px; line-height: 1.25; }
header { grid-template-columns: minmax(0, 1fr) auto; } .brand { grid-column: 1 / -1; }
#intro { padding: 10px 16px 8px; border-bottom: 1px solid var(--line); background: var(--panel); }
#intro p { margin: 0 0 6px; max-width: 105ch; font-size: 14px; }
#examples button { border-radius: 14px; font-size: 12.5px; padding: 4px 12px; text-align: left; } #examples button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-soft); }
summary { cursor: pointer; color: var(--muted); font-size: 12.5px; } summary:hover { color: var(--ink); }
#vocabList { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 3px 18px; padding: 8px 0 4px; font-size: 12.5px; color: var(--muted); }
#vocabList b { color: var(--wc); font-weight: 600; }
.mirror { margin: 0 0 10px; padding: 8px 12px; background: var(--accent-soft); border-radius: 6px; font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; } .mirror:empty { display: none; }
#llmStatus { font-size: 13px; color: var(--ink); } #llmStatus.warn { color: var(--warm); } #llmStatus button { padding: 1px 8px; font-size: 12px; border-radius: 12px; margin: 3px 4px 0 0; }
.kv { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: 8px; align-items: center; margin: 5px 0; font-weight: 500; } .kv .seg { justify-self: start; }
#stage canvas { height: clamp(230px, 34vh, 420px); }
#why { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--line); flex: 1; }
#planCol, #nowCol { padding: 12px; min-width: 0; } #nowCol { border-left: 1px solid var(--line); }
#cards { display: flex; flex-direction: column; gap: 6px; }
.card { position: relative; overflow: hidden; border: 1px solid var(--line); border-radius: 7px; padding: 6px 10px; background: var(--raised); }
.card.on { border-color: var(--accent); box-shadow: inset 3px 0 0 var(--accent); }
.card .prog { position: absolute; left: 0; bottom: 0; height: 2px; width: 0; background: var(--accent); }
.card .t { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; } .card .t span:last-child { font-family: var(--mono); font-weight: 400; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
.card .w { font-size: 12.5px; color: var(--muted); } .card .w b { color: var(--wc); font-weight: 600; }
#planOut { font-size: 12.5px; } #planOut table { border-collapse: collapse; width: 100%; margin-top: 4px; } #planOut th, #planOut td { text-align: left; padding: 2px 8px 2px 0; border-bottom: 1px solid var(--line); font-weight: 400; } #planOut th { color: var(--muted); }
#now { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-direction: column; gap: 5px; min-height: 150px; }
#now li { position: relative; overflow: hidden; border: 1px solid var(--line); border-left: 3px solid var(--wc, var(--muted)); border-radius: 6px; background: var(--raised); padding: 5px 9px; font-size: 12.5px; }
#now li i { position: absolute; inset: 0 auto 0 0; background: var(--wc, var(--muted)); opacity: 0.2; transition: width 0.25s linear; } #now li span { position: relative; }
.linky { background: none; border: 0; padding: 0; color: var(--accent); text-decoration: underline; font-size: 12.5px; }
.tabpanel .row label { display: inline-flex; gap: 5px; align-items: center; }
footer { padding: 0 16px 20px; color: var(--muted); font-size: 12px; max-width: 110ch; } footer a { color: var(--accent); }
@media (max-width: 1100px) { #why { grid-template-columns: minmax(0, 1fr); } #nowCol { border-left: 0; border-top: 1px solid var(--line); } }
@media (max-width: 860px) { header { grid-template-columns: minmax(0, 1fr); } #stage { order: -1; } .right { justify-content: flex-start; } #stage .bar { flex-wrap: wrap; } #prompt { grid-template-columns: minmax(0, 1fr); } textarea { height: 54px; } main, #intro, header { padding-left: 10px; padding-right: 10px; } #panel { margin-left: 10px; margin-right: 10px; } }
@media (prefers-reduced-motion''')
rep('minmax(360px, 1fr)','minmax(min(360px, 100%), 1fr)')
# --- behaviour
# messages also beside the buttons that cause them; the benchmark loads the model by itself
rep('<div class="tabpanel hidden wonly" data-panel="model">','<div class="tabpanel hidden wonly" data-panel="model">\n    <p class="mirror" role="status"></p>')
rep('<div class="tabpanel hidden wonly" data-panel="research">','<div class="tabpanel hidden wonly" data-panel="research">\n    <p class="mirror" role="status"></p>')
rep("""$('loadModel').addEventListener('click', async () => {
  if (busy) return; busy = true;""","""async function loadModel() {
  if (busy) return; busy = true;""")
rep("""  busy = false; $('loadModel').disabled = false;
});""","""  busy = false; $('loadModel').disabled = false;
}
$('loadModel').addEventListener('click', loadModel);""")
rep("""  } catch (err) { say('The language model was not loaded: '""","""  } catch (err) { console.error(err); llm = null; let gpu = ''; try { const ad = navigator.gpu && await navigator.gpu.requestAdapter(); gpu = ad ? ' [graphics: ' + ((ad.info && (ad.info.vendor + ' ' + ad.info.architecture)) || 'yes') + ', f16 ' + ad.features.has('shader-f16') + ']' : ' [no graphics adapter]'; } catch (e) {} say('The language model was not loaded: ' + (err && err.name ? err.name + ', ' : '')""")
rep("""  if (!llm && !window.__llmMock) { say('Load a language model first.""","""  if (!llm && !window.__llmMock) { await loadModel(); if (!llm) return; }
  if (!llm && !window.__llmMock) { say('Load a language model first.""")
rep("""say(p.text || ('Loading ' + id + '...')) });""","""say(p.text || ('Loading ' + id + '...')) }, /* the request is about 4,300 tokens; the default window is 4,096 */ { context_window_size: 8192 });""")
rep("""      rows.push(row);
""","""      rows.push(row);
      if (rows.length === 2 && rows.every(q => q.schema.error && q.free.error)) throw new Error('the model gives no answers: ' + row.schema.error);
""")
rep("const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = 'new'; tg.title = 'Rule added on 30 November'; li.querySelector('.txt').appendChild(tg);",'')
rep("view: 'cloud', tab: 'rules'","view: 'cloud', tab: ''")
rep("""const say = s => { $('llmStatus').textContent = s; };""","""const say = (s, warn) => { $('llmStatus').textContent = s; $('llmStatus').classList.toggle('warn', !!warn); for (const m of document.querySelectorAll('.mirror')) m.textContent = s; };""")
# knobs follow the plan; turning one leaves it
rep("""function drawKnob(w) {
  const v = state.words[w] || 0,""","""const planStage = () => { if (!state.plan) return null; const tm = lastSnap && lastSnap.tm || 0; let a = 0; for (let k = 0; k < state.plan.stages.length; k++) { a += state.plan.stages[k].share; if (tm < a - 1e-9 || k === state.plan.stages.length - 1) return { k, st: state.plan.stages[k], from: a - state.plan.stages[k].share, tm }; } };
const shownDegree = w => { const p = planStage(); return p ? (p.st.words[w] || 0) : (state.words[w] || 0); };      // with a plan, the degree the present stage asks for
function drawKnob(w) {
  const v = shownDegree(w),""")
rep("""$('ks_' + w).setAttribute('aria-valuenow', v.toFixed(2));""","""$('ks_' + w).setAttribute('aria-valuenow', v.toFixed(2)); $('w_' + w + 'O').textContent = v.toFixed(2);""")
rep("""addEventListener('input', e => setWord(w, +e.target.value));""","""addEventListener('input', e => turn(w, +e.target.value));""")
rep("""() => state.words[w], v => { if (!$('w_' + w).disabled) setWord(w, c01(v)); },""","""() => shownDegree(w), v => turn(w, c01(v)),""")
rep("""// tabs of the bottom panel, folding""","""function byHand(words) {                    // leave the sentence and its plan: the hand-written rules, endless, with these degrees
  if (state.plan || state.base === 'sentence') { setPlan(null); setBase('hand'); setSoundMode('loop'); markExample(null); }
  if (FP_GRAIN_WORDS.some(w => words[w] > 0)) setEngine('granular');
  for (const w of FP_WORDS) setWord(w, words[w] || 0); drawPlan();
}
function turn(w, v) {
  if (state.plan || state.base === 'sentence') { const p = planStage(), now = Object.assign({}, p ? p.st.words : state.words); now[w] = v; byHand(now); say('You turned a knob, so the plan was left: the sound now stays as the knobs say. Press "Make this sound" to return to the sentence.'); return; }
  if (v > 0 && FP_GRAIN_WORDS.includes(w) && state.engine !== 'granular') { setEngine('granular'); say('"' + w + '" only means something for grains, so the particles are now grain streams.'); }
  setWord(w, v); drawPlan();
}
// tabs of the bottom panel, folding""")
rep("""b.addEventListener('click', () => { if (FP_GRAIN_WORDS.some(w => set[w] > 0)) setEngine('granular'); for (const w of FP_WORDS) setWord(w, set[w] || 0); });""","""b.addEventListener('click', () => { if (!FP_GRAIN_WORDS.some(w => set[w] > 0)) setEngine('additive'); byHand(set); say('The knobs were set to: ' + name + '.'); play(); });""")
rep("""el.disabled = !gr; el.closest('.knob').style.opacity = gr ? 1 : 0.35;""","""el.closest('.knob').style.opacity = gr ? 1 : 0.45; el.closest('.knob').title = gr ? '' : 'For grain streams: turning this knob switches to them';""")
rep("""  $('planBox').textContent = plan ? flPlanText(plan) : 'No plan: the sentence did not describe a change in time.'; $('planMeasure').disabled = $('planTune').disabled = !plan;
}""","""  $('planMeasure').disabled = $('planTune').disabled = !plan; $('planOut').textContent = ''; drawPlan();
}
const degreeWord = v => v >= 0.9 ? 'very ' : v >= 0.6 ? '' : 'somewhat ';
function drawPlan() {                 // the plan as cards; without a plan, what the knobs ask for
  const box = $('cards'), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); let h = '', at = 0;
  const wordsOf = o => FP_WORDS.filter(w => o[w] > 0).map(w => degreeWord(o[w]) + '<b style="--wc:' + WORD_COL[w] + '">' + w + '</b>').join(', ');
  $('planBtns').classList.toggle('hidden', !state.plan);
  if (state.plan) for (const [k, x] of state.plan.stages.entries()) { const a = at * state.plan.duration; at += x.share; const w = wordsOf(x.words);
    h += '<div class="card"><div class="prog"></div><div class="t"><span>' + (k + 1) + '. ' + esc(x.name) + '</span><span>' + a.toFixed(0) + ' to ' + (at * state.plan.duration).toFixed(0) + ' s</span></div><div class="w">' + (k ? (x.arrive === 'abrupt' ? 'suddenly ' : 'gradually ') : '') + (x.loud === 'silent' ? 'falls silent' + (w ? ', still ' + w : '') : (w || 'plain') + (x.loud === 'soft' ? ', soft' : '')) + '</div></div>'; }
  else { const w = wordsOf(state.words); h = '<div class="card on"><div class="t"><span>One state, no change in time</span></div><div class="w">' + (w || 'a plain harmonic tone') + '</div></div><p class="hint">Say "then", "slowly becomes" or "finally" in the sentence to get a plan with several stages.</p>'; }
  box.innerHTML = h; stageShown = -1;
  $('knobHint').textContent = state.plan ? 'The knobs follow the plan. Turn one to continue by hand.' : 'Drag a knob up or down.';
}
let stageShown = -1, nowAt = 0, nowAvg = [];
function followPlan(s, t) {           // called at every frame: the stage we are in, and the rules acting most
  const p = planStage(), cards = $('cards').children;
  if (p) { if (p.k !== stageShown) { stageShown = p.k; for (let k = 0; k < cards.length; k++) cards[k].classList.toggle('on', k === p.k); for (const w of FP_WORDS) drawKnob(w); }
    for (let k = 0; k < cards.length; k++) { const b = cards[k].querySelector('.prog'); if (b) b.style.width = (k < p.k ? 100 : k > p.k ? 0 : Math.min(100, 100 * (p.tm - p.from) / p.st.share)).toFixed(1) + '%'; } }
  const rules = activeRules(); if (nowAvg.length !== rules.length) nowAvg = rules.map(() => 0);
  for (let r = 0; r < rules.length; r++) nowAvg[r] += 0.06 * ((s.fire[r] || 0) - nowAvg[r]);
  if (t - nowAt < 400) return; nowAt = t;
  const top = rules.map((r, i) => [i, nowAvg[i]]).filter(x => x[1] > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 5).sort((a, b) => a[0] - b[0]), ul = $('now');
  const names = state.plan ? state.plan.stages.map(x => x.name) : null, key = top.map(x => rules[x[0]].id).join();
  if (ul.dataset.key !== key || ul.dataset.base !== state.base + (names || '')) { ul.dataset.key = key; ul.dataset.base = state.base + (names || ''); ul.textContent = '';
    for (const [i] of top) { const li = document.createElement('li'), f = document.createElement('i'), sp = document.createElement('span'); li.style.setProperty('--wc', WORD_COL[rules[i].word] || ''); sp.textContent = fpRuleText(rules[i], names); li.append(f, sp); ul.appendChild(li); }
    if (!top.length) { const li = document.createElement('li'); li.textContent = 'No rule is acting: this is the plain harmonic tone.'; ul.appendChild(li); } }
  else top.forEach((x, k) => { ul.children[k].firstChild.style.width = Math.round(100 * Math.min(1, x[1])) + '%'; });
}""")
# one button for the sentence, whoever reads it
i=t.index("$('writeRules').addEventListener"); j=t.index("function planReport(r)")
t=t[:i]+"""// Sentences of the paper (r1, s07, s16, s08, s10)
const EXAMPLES = ['I want a sound that starts chaotic, then calms down and then simply disappears', 'a hollow tone that slowly becomes metallic', 'it starts as an ordered flock and gradually falls apart into disorder', 'it begins pulsing and ends airy', 'a cloud of tiny grains, sparse and scattered'];
function markExample(s) { for (const b of document.querySelectorAll('#examples button')) b.setAttribute('aria-pressed', String(b.textContent === s)); }
for (const s of EXAMPLES) { const b = document.createElement('button'); b.textContent = s; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { $('sentence').value = s; makeSound(); }); $('examples').appendChild(b); }
for (const w of FP_WORDS) { const d = document.createElement('div'); d.style.setProperty('--wc', WORD_COL[w]); const b = document.createElement('b'); b.textContent = w; d.append(b, ': ' + FL_WORD_MEANS[w].replace(/^collective: /, '').replace(/^granular engine only: /, '(grains) ')); $('vocabList').appendChild(d); }
async function play() { if (!running) await power(); }
function readByList(s) {
  const words = flWordsOnly(s), plan = flPlanRead(s), got = FP_WORDS.filter(w => words[w] > 0);
  if (plan) {                     // a course in time: a plan of stages, and the hand-written rules stage by stage
    const P = flPlanRules(plan); applyAnswer({ plan, words: P.words, engine: plan.engine, duration: plan.duration, rules: P.rules });
    say('Read as ' + plan.stages.length + ' stages over ' + plan.duration + ' s. Is the plan below what the sentence says? Only the words the page knows were used.' + flPlanWarnings(plan).map(w => '\\nWarning: ' + w).join('')); return true;
  }
  if (!got.length) {              // nothing understood: say so, change nothing, and offer the words
    say('None of the words this page knows is in that sentence, so nothing was changed. It knows these (press one to hear it):\\n', true);
    for (const w of FP_WORDS) { const b = document.createElement('button'); b.textContent = w; b.addEventListener('click', () => { $('sentence').value = 'a very ' + w + ' sound'; makeSound(); }); $('llmStatus').appendChild(b); }
    return false;
  }
  setPlan(null); setEngine(FP_GRAIN_WORDS.some(w => words[w] > 0) ? 'granular' : 'additive'); setSoundMode('loop'); setBase('hand'); for (const w of FP_WORDS) setWord(w, words[w]); drawPlan();
  say('Read as: ' + got.map(w => degreeWord(words[w]) + w).join(', ') + '. The sentence describes one state, so the sound is endless. Only the words the page knows were used.'); return true;
}
async function makeSound() {
  if (busy) return; const s = $('sentence').value.trim() || $('sentence').placeholder; busy = true; $('sentence').value = s; markExample(s); let ok = false;
  try {
    if ($('readModel').checked && (llm || window.__llmMock)) { say('The language model is writing the plan and the rules...'); const before = lastTalk; await talk(flMessages(s), ''); ok = lastTalk !== before; }
    else ok = readByList(s);
  } catch (err) { say('No rules were written: ' + (err && err.message || err), true); }
  busy = false; if (ok) { await play(); send({ type: 'restart' }); }
}
$('writeRules').addEventListener('click', makeSound);
$('sentence').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); makeSound(); } });
$('allRules').addEventListener('click', () => { $('onlyAsked').checked = true; showTab('rules'); applyFilter(); $('panel').scrollIntoView({ block: 'start' }); });
function planTable(r) {            // what the sound did in each stage, against what the plan asks there
  const box = $('planOut'); box.textContent = ''; const p = document.createElement('div');
  p.textContent = 'Average error ' + Math.round(100 * r.err) + ' % of the words\\' ranges. ' + r.order.ok + ' of ' + r.order.n + ' changes between stages go the way the plan asks.' + (r.level.n ? ' Silent stage: ' + r.level.list.map(q => q.under.toFixed(0) + ' dB under the loudest').join(', ') + '.' : ''); box.appendChild(p);
  const tb = document.createElement('table'), hr = tb.insertRow(); for (const h of ['stage', 'word', 'target', 'measured']) { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); }
  r.stages.forEach((st, k) => { for (const w in st.words) { const q = tb.insertRow(); for (const c of [(k + 1) + '. ' + st.name, w + (st.words[w].asked > 0 ? '' : ' (not asked)'), st.words[w].target.toFixed(2), (+st.words[w].got).toFixed(2)]) q.insertCell().textContent = c; } }); box.appendChild(tb);
  const n = document.createElement('p'); n.className = 'hint'; n.textContent = 'Each word has its own measure and its own units.'; box.appendChild(n);
}
"""+t[j:]
t=re.sub(r"function planReport\(r\).*?\n\}\n","",t,count=1,flags=re.S)
i=t.index("$('planMeasure').addEventListener"); j=t.index("function measuredNow()")
t=t[:i]+"""const planCfg = () => { const c = currentCfg(false); return { seed: c.seed, pitch: c.pitch, particles: c.particles, rules: c.rules, words: c.words, gain: c.gain, ruleOn: c.ruleOn }; };
$('planMeasure').addEventListener('click', () => { if (!state.plan) return; $('planOut').textContent = 'Rendering the whole sound and measuring it: a few seconds...'; setTimeout(() => planTable(ftStages(planCfg(), state.plan)), 30); });
$('planTune').addEventListener('click', () => { if (!state.plan) return; $('planOut').textContent = 'Tuning: up to 30 renders. The page will not respond until it ends...'; setTimeout(() => { const c = planCfg(); delete c.gain; const t = ftTuneStages(c, state.plan, { maxEvals: 30 }); for (const id in t.gain) setGain(id, t.gain[id]); planTable(t.after); const p = document.createElement('div'); p.textContent = 'Tuned in ' + t.evals + ' renders: error ' + Math.round(100 * t.before.err) + ' % before, ' + Math.round(100 * t.after.err) + ' % after. Only strengths changed; no rule says anything different.'; $('planOut').prepend(p); }, 30); });
"""+t[j:]
rep("""'this browser has no WebGPU, so no language model can run here. "Words only, no model" still works. Chrome, Edge and recent Safari have WebGPU.'""","""'this browser has no WebGPU, so no language model can run here. Everything else on the page works without it.'""")
rep("""say('Loaded ' + id + '. Write a sentence and press "Write rules". The licence of each model is on its model card; read it before using results in the paper.');""","""$('readModel').disabled = false; $('readModel').checked = true; say('Loaded ' + id + '. From now on it reads the sentence. You can go back to the word list in the Language model tab.');""")
rep("""open http://localhost:8000/fuzzy_particles.html.'""","""open http://localhost:8000/.'""")
rep("""throw new Error('load a language model first (Load), or use "Words only, no model".')""","""throw new Error('load a language model first.')""")
rep("""\\nNothing was changed. "Words only, no model" still works.'""","""\\nNothing was changed. The word list still works: choose it in the Language model tab.'""")
rep("""Read them on the right; every choice can be changed there.'""","""Read them under "All rules".'""")
rep("""whose whole program is the list of rules on the right.""","""whose whole program is this list of rules.""")
rep("""$('power').addEventListener('click', async () => {""","""async function power() {""")
rep("""b.textContent = running ? 'Stop sound' : 'Start sound';
});""","""b.textContent = running ? 'Stop sound' : 'Start sound';
}
$('power').addEventListener('click', power);""")
rep("""if (m === '2006') showTab('rules'); setView""","""if (m === '2006') showTab('rules'); $('tab2006').removeAttribute('role'); setView""")
rep("""$('tabWords').setAttribute('aria-selected', m === 'words'); $('tab2006').setAttribute('aria-selected', m === '2006');""","")
rep("$('tab2006').removeAttribute('role'); ","")
# order label sized to its text
rep("""g.fillRect(W - 150, 6, 144, 18); g.fillStyle = inkCol; g.fillText('order ' + (s.psi || 0).toFixed(2) + ' (1 = one flock)', W - 146, 19);""","""const lb = 'order ' + (s.psi || 0).toFixed(2) + ' (1 = one flock)', lw = g.measureText(lb).width; g.fillRect(W - lw - 14, 6, lw + 8, 18); g.fillStyle = inkCol; g.fillText(lb, W - lw - 10, 19);""")
rep("""let lvl = 0; for (const a of s.a) lvl += a;""","""let lvl = 0; if (running) for (const a of s.a) lvl += a;""")
rep("""      $('clock').textContent = s.f.length + ' particles, time ' + (s.tm || 0).toFixed(2) + (s.ended ? ', the sound is over: Play from the start' : '');""","""      const dur = spanS(+$('wTimeSpan').value); followPlan(s, performance.now());
      $('clock').textContent = s.ended ? 'the sound is over' : state.smode === 'finite' ? ((s.tm || 0) * dur).toFixed(0) + ' of ' + dur.toFixed(0) + ' s' : s.f.length + ' particles';""")
rep("""      const act = FP_WORDS.filter(w => state.words[w] > 0).map(w => (state.words[w] >= 0.85 ? 'very ' : state.words[w] <= 0.5 ? 'somewhat ' : '') + w);""","""      const act = FP_WORDS.filter(w => shownDegree(w) > 0).map(w => degreeWord(shownDegree(w)) + w);""")
rep("""'asking for: ' + act.join(', ')""","""'now asking for: ' + act.join(', ')""")
rep("""for (const w of FP_WORDS) drawKnob(w); resize();""","""for (const w of FP_WORDS) drawKnob(w); drawPlan(); resize();""")
open(d+'/template_demo.html','w',encoding='utf8').write(t); print(len(t))
