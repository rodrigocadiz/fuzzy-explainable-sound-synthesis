// Reads the answers saved by run.sh and measures them with the measures of bench.js.
//   node eval.js read              how each model read the sentences (fast)   -> results/reading.md
//   node eval.js sound [model]     renders and measures every answer (slow)   -> results/sound_<model>.json
const fs = require('fs'), B = require('../bench.js'), L = require('../llm.js'), C = require('../core.js'), P = require('./plan_prompt.js');
const SET2 = process.env.SET === '2', SENT = SET2 ? require('./sentences2.js').FB2_SENTENCES : B.FB_SENTENCES, R = __dirname + (SET2 ? '/results2/' : '/results/'), NW = SENT.reduce((a, s) => a + Object.keys(s.words).length, 0), NC = SENT.filter(s => s.course).length, NCH = SENT.reduce((a, s) => a + (s.course ? Object.keys(s.course).length : 0), 0), models = fs.readdirSync(R).filter(d => fs.statSync(R + d).isDirectory());
const answer = (m, c, id) => { try { const o = JSON.parse(fs.readFileSync(R + m + '/' + c + '_' + id + '.json', 'utf8')); return { text: o.message.content, sec: (o.total_duration || 0) / 1e9 }; } catch (e) { return null; } };
function read(c, text) {            // -> { ok, words (largest degree asked anywhere), engine, plan, parsed }
  if (c === 'A') { const p = L.flParse(text); if (!p.ok) return { ok: false }; return { ok: true, words: p.words, engine: p.engine || 'additive', plan: p.plan, parsed: p }; }
  const p = P.ppParse(text); if (!p.ok) return { ok: false }; return { ok: true, words: p.union, engine: p.engine, plan: p.nStages > 1 ? p.plan : null };
}
const pct = v => Number.isFinite(v) ? (100 * v).toFixed(0) + ' %' : 'n/a', mean = a => { a = a.filter(Number.isFinite); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN; };
function orderOk(s, plan) {         // does the plan put the words in the order the sentence says (first stage vs last stage)
  if (!plan) return 0; const a = plan.stages[0].words, z = plan.stages.filter(x => x.loud !== 'silent').pop().words; let ok = 0;
  for (const w in s.course) if (Math.sign((z[w] || 0) - (a[w] || 0)) === s.course[w]) ok++; return ok;
}
if (process.argv[2] === 'read') {
  let md = '# How each language model read the sentences\n\nWritten by `llm_test/eval.js read` on ' + new Date().toISOString().slice(0, 10) + '. A = the instructions of the page (words, rules, optional stages; 9 worked examples). B = short instructions, plan of stages only, 10 new worked examples. C = B with no worked example. ' + NW + ' words are asked in the ' + SENT.length + ' sentences; ' + NC + ' sentences change over time (' + NCH + ' changes of a word).\n\n| Reader | Condition | Answers read | Asked words found | Words wrongly added | Exactly the right words | Engine as annotated | Changing sentences given 2+ stages | Unchanging sentences given 2+ stages | Changes in the right order | Seconds per answer, median |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
  const row = (name, c, get) => { let n = 0, found = 0, added = 0, exact = 0, eng = 0, st = 0, stWrong = 0, ord = 0; const t = [];
    for (const s of SENT) { const r = get(s); if (!r || !r.ok) continue; n++; if (r.sec) t.push(r.sec); let f = 0, a = 0;
      for (const w of C.FP_WORDS) { if (s.words[w] > 0 && r.words[w] > 0) f++; if (!(s.words[w] > 0) && r.words[w] > 0) a++; }
      found += f; added += a; if (f === Object.keys(s.words).length && !a) exact++; if (r.engine === s.engine) eng++;
      if (s.course) { if (r.plan) st++; ord += orderOk(s, r.plan); } else if (r.plan) stWrong++; }
    t.sort((x, y) => x - y); md += `| ${name} | ${c} | ${n} of ${SENT.length} | ${found} of ${NW} | ${added} | ${exact} of ${SENT.length} | ${eng} of ${SENT.length} | ${st} of ${NC} | ${stWrong} of ${SENT.length - NC} | ${ord} of ${NCH} | ${t.length ? t[Math.floor(t.length / 2)].toFixed(1) : ''} |\n`; };
  row('fixed word list', '', s => { const w = L.flWordsOnly(s.say); return { ok: true, words: w, engine: C.FP_GRAIN_WORDS.some(k => w[k] > 0) ? 'granular' : 'additive', plan: L.flPlanRead(s.say) }; });
  for (const m of models) for (const c of ['A', 'B', 'C']) row(m, c, s => { const a = answer(m, c, s.id); if (!a) return null; return Object.assign(read(c, a.text), { sec: a.sec }); });
  fs.writeFileSync(R + 'reading.md', md); console.log(md);
}
if (process.argv[2] === 'sound') {
  for (const m of models.filter(x => !process.argv[3] || x === process.argv[3])) { const FILE = R + 'sound_' + m + '.json'; let all = {}; try { all = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
    for (const c of (process.env.COND || 'A,B,C').split(',')) for (const s of SENT.slice(+(process.argv[4] || 0), +(process.argv[5] || 99))) { const key = c + '_' + s.id; if (all[key]) continue; const a = answer(m, c, s.id), r = a && read(c, a.text); if (!r || !r.ok) { all[key] = { ok: false }; continue; }
      const out = { ok: true, words: B.fbEvaluate(s, { engine: r.engine, duration: 0, words: r.words, rules: null }) };       // the model's words, played by the tested rules: comparable with "lexicon"
      if (r.plan && s.course) { const PR = L.flPlanRules(r.plan); out.plan = B.fbEvaluate(s, { engine: r.plan.engine, duration: r.plan.duration, words: PR.words, rules: PR.rules, stages: PR.stages }); }
      if (c === 'A') out.own = B.fbEvaluate(s, { engine: r.engine, duration: r.parsed.duration, words: r.parsed.words, rules: r.parsed.rules, stages: r.parsed.stages });   // the model's own rules
      all[key] = out; fs.writeFileSync(FILE, JSON.stringify(all)); console.log(m, key, 'words', pct(out.words.untuned.err), '>', pct(out.words.tuned.err), out.plan ? 'plan course ' + out.plan.course.ok + '/' + out.plan.course.n : ''); } }
}
if (process.argv[2] === 'base') {      // the two readers that need no model, on the same sentences: annotated words ("hand") and the fixed word list ("lexicon")
  const which = process.argv[3], FILE = R + 'sound_' + which + '.json'; let all = {}; try { all = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
  for (const s of SENT) { const key = 'B_' + s.id; if (all[key]) continue; const z = {}; for (const w of C.FP_WORDS) z[w] = 0; const lex = L.flWordsOnly(s.say);
    const c = which === 'hand' ? { engine: s.engine, duration: 0, words: Object.assign(z, s.words), rules: null } : { engine: C.FP_GRAIN_WORDS.some(w => lex[w] > 0) ? 'granular' : 'additive', duration: 0, words: lex, rules: null };
    const out = { ok: true, words: B.fbEvaluate(s, c) }; const plan = which === 'hand' ? null : L.flPlanRead(s.say);
    if (plan && s.course) { const PR = L.flPlanRules(plan); out.plan = B.fbEvaluate(s, { engine: plan.engine, duration: plan.duration, words: PR.words, rules: PR.rules, stages: PR.stages }); }
    all[key] = out; fs.writeFileSync(FILE, JSON.stringify(all)); console.log(which, key, pct(out.words.untuned.err), '>', pct(out.words.tuned.err)); }
}
