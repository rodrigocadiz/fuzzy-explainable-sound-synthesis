// LaTeX rows for the paper from the saved answers. node tables.js
const fs = require('fs'), B = require('../bench.js'), L = require('../llm.js'), C = require('../core.js'), P = require('./plan_prompt.js'), S2 = require('./sentences2.js').FB2_SENTENCES;
const MODELS = [['qwen2.5_1.5b', 'Qwen2.5', '1.5'], ['qwen2.5_7b', 'Qwen2.5', '7.6'], ['qwen2.5_14b', 'Qwen2.5', '14.8'], ['qwen2.5_32b', 'Qwen2.5', '32.8'], ['phi4_14b', 'Phi-4', '14.7'], ['mistral-small_24b', 'Mistral Small', '23.6']];
function stat(SENT, dir, get) { let n = 0, found = 0, added = 0, exact = 0, st = 0, ord = 0; const t = [];
  for (const s of SENT) { const r = get(s); if (!r || !r.ok) continue; n++; if (r.sec) t.push(r.sec); let f = 0, a = 0; for (const w of C.FP_WORDS) { if (s.words[w] > 0 && r.words[w] > 0) f++; if (!(s.words[w] > 0) && r.words[w] > 0) a++; }
    found += f; added += a; if (f === Object.keys(s.words).length && !a) exact++;
    if (s.course && r.plan) { st++; const A = r.plan.stages[0].words, Z = r.plan.stages.filter(x => x.loud !== 'silent').pop().words; for (const w in s.course) if (Math.sign((Z[w] || 0) - (A[w] || 0)) === s.course[w]) ord++; } }
  t.sort((x, y) => x - y); return { n, found, added, exact, st, ord, sec: t.length ? t[Math.floor(t.length / 2)] : NaN }; }
const model = (dir, m, c) => s => { let o; try { o = JSON.parse(fs.readFileSync(__dirname + '/' + dir + '/' + m + '/' + c + '_' + s.id + '.json', 'utf8')); } catch (e) { return null; } const text = o.message.content, sec = o.total_duration / 1e9;
  if (c === 'A') { const p = L.flParse(text); return p.ok ? { ok: true, words: p.words, plan: p.plan, sec } : { ok: false }; } const p = P.ppParse(text); return p.ok ? { ok: true, words: p.union, plan: p.nStages > 1 ? p.plan : null, sec } : { ok: false }; };
const list = s => { const w = L.flWordsOnly(s.say); return { ok: true, words: w, plan: L.flPlanRead(s.say) }; };
const out = { list: [stat(B.FB_SENTENCES, 0, list), stat(S2, 0, list)], models: {} };
for (const [m] of MODELS) { out.models[m] = {}; for (const c of ['A', 'B', 'C']) out.models[m][c] = [stat(B.FB_SENTENCES, 'results', model('results', m, c)), stat(S2, 'results2', model('results2', m, c))]; }
fs.writeFileSync(__dirname + '/reading_all.json', JSON.stringify(out, null, 1));
let main = `Fixed word list & -- & ${out.list[0].exact} & ${out.list[0].found} & ${out.list[0].added} & ${out.list[0].ord} & ${out.list[1].exact} & ${out.list[1].found} & ${out.list[1].added} & ${out.list[1].ord} & -- \\\\\n\\midrule\n`;
for (const [m, name, par] of MODELS) { const a = out.models[m].B[0], b = out.models[m].B[1]; main += `${name} & ${par} & ${a.exact} & ${a.found} & ${a.added} & ${a.ord} & ${b.exact} & ${b.found} & ${b.added} & ${b.ord} & ${((a.sec * 20 + b.sec * 24) / 44).toFixed(1)} \\\\\n`; }
let sup = ''; for (const [m, name, par] of MODELS) for (const c of ['A', 'B', 'C']) { const a = out.models[m][c][0], b = out.models[m][c][1]; sup += `${c === 'A' ? name + ' ' + par + 'B' : ''} & ${{ A: 'rule form', B: 'plan form', C: 'plan form, no examples' }[c]} & ${a.exact} & ${a.found} & ${a.added} & ${a.st} & ${a.ord} & ${b.exact} & ${b.found} & ${b.added} & ${b.st} & ${b.ord} \\\\\n`; }
const ann = s => Object.keys(s.words).map(w => w + ' ' + s.words[w]).join(', ') + (s.course ? ' (' + Object.keys(s.course).map(w => w + (s.course[w] > 0 ? ' rises' : ' falls')).join(', ') + ')' : '');
let s4 = ''; for (const s of S2) s4 += `${s.id.replace('t', 'T')} & ${s.say.replace(/'ee'/g, "`ee'").replace(/&/g, '\\&')} & ${ann(s)} \\\\\n`;
fs.writeFileSync(__dirname + '/tab_main.tex', main); fs.writeFileSync(__dirname + '/tab_sup.tex', sup); fs.writeFileSync(__dirname + '/tab_s4.tex', s4); console.log(main); console.log(sup);
