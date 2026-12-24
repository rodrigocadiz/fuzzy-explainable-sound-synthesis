// Head-to-head of controllers (see bench.js).
//   node run_bench.js run 0 4        sentences 0..3 with the controllers that need no model -> results/bench_nomodel.json (merged)
//   node run_bench.js report [bench_<model>.json ...]     -> results/bench.md   (model files are exported by the page)
const fs = require('fs'), B = require('./bench.js'), OUT = __dirname + '/results/';
const mean = a => { const b = a.filter(Number.isFinite); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : NaN; };
const pct = v => Number.isFinite(v) ? (100 * v).toFixed(0) + ' %' : 'n/a';
if (process.argv[2] === 'run') {
  const a = +(process.argv[3] || 0), b = +(process.argv[4] || B.FB_SENTENCES.length), DRAWS = 2;
  const FILE = OUT + 'bench_nomodel' + (process.argv[5] || '') + '.json'; let all = {}; try { all = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
  for (const s of B.FB_SENTENCES.slice(a, b)) {
    const row = {};
    for (let d = 0; d < DRAWS; d++) {
      const cs = B.fbControllers(s, 100 + d);
      for (const name of Object.keys(cs)) { if (d > 0 && !name.startsWith('random')) continue; (row[name] = row[name] || []).push(Object.assign({ answer: { engine: cs[name].engine, words: cs[name].words, nRules: cs[name].rules ? cs[name].rules.length : 0, from: cs[name].from } }, B.fbEvaluate(s, cs[name]))); }
    }
    all[s.id] = row; console.log(s.id, Object.keys(row).map(k => k + ' ' + pct(mean(row[k].map(r => r.untuned.err))) + '>' + pct(mean(row[k].map(r => r.tuned.err)))).join('  '));
    fs.writeFileSync(FILE, JSON.stringify(all));
  }
}
if (process.argv[2] === 'report') {
  const all = JSON.parse(fs.readFileSync(OUT + 'bench_nomodel.json', 'utf8')), models = [];
  for (const f of process.argv.slice(3)) { const m = JSON.parse(fs.readFileSync(f, 'utf8')); models.push(m); for (const r of m.rows) if (r.eval) (all[r.id] = all[r.id] || {})['model: ' + m.model] = [r.eval]; }
  const names = []; for (const id in all) for (const k in all[id]) if (!names.includes(k)) names.push(k);
  let md = '# Head-to-head of controllers on one engine\n\nWritten by `web/run_bench.js report` on ' + new Date().toISOString().slice(0, 10) + '. ' + B.FB_SENTENCES.length + ' sentences; every answer rendered offline and measured on seed 11 against the word degrees annotated for the sentence. Error = distance of each asked word\'s tuning measure from its target, as a share of the word\'s range, capped at 200 %. Side effect = the same distance for the words that were NOT asked. Random controllers: mean of 2 draws.\n\n';
  md += '**Measurements, not a judgement of the sound. The sentences and their annotations were written by the implementing agent and are to be replaced by Rodrigo\'s.**' + (models.length ? '' : ' **No language model has been run yet: its rows are missing.**') + '\n\n';
  md += '| Controller | Error, untuned | Error, tuned | Side effect, untuned | Side effect, tuned | Asked words with no measurable effect | Course in time as the sentence says |\n| --- | --- | --- | --- | --- | --- | --- |\n';
  for (const k of names) { const rs = []; for (const id in all) if (all[id][k]) rs.push(...all[id][k]); const co = rs.filter(r => r.course);
    md += `| ${k} | ${pct(mean(rs.map(r => r.untuned.err)))} | ${pct(mean(rs.map(r => r.tuned.err)))} | ${pct(mean(rs.map(r => r.untuned.spill)))} | ${pct(mean(rs.map(r => r.tuned.spill)))} | ${rs.reduce((a, r) => a + r.ownNoEffect, 0)} of ${rs.reduce((a, r) => a + r.ownAsked, 0)} | ${co.length ? co.reduce((a, r) => a + r.course.ok, 0) + ' of ' + co.reduce((a, r) => a + r.course.n, 0) : 'n/a'} |\n`; }
  md += '\n## Per sentence: error untuned, then tuned\n\n| Sentence | ' + names.join(' | ') + ' |\n| --- |' + names.map(() => ' --- |').join('') + '\n';
  for (const s of B.FB_SENTENCES) if (all[s.id]) md += `| ${s.id} "${s.say}" (${s.engine}) | ` + names.map(k => all[s.id][k] ? pct(mean(all[s.id][k].map(r => r.untuned.err))) + ', ' + pct(mean(all[s.id][k].map(r => r.tuned.err))) : '') .join(' | ') + ' |\n';
  md += '\n## Retrieval: which worked example answered\n\n'; for (const s of B.FB_SENTENCES) if (all[s.id] && all[s.id].retrieval) md += `- ${s.id} "${s.say}": "${all[s.id].retrieval[0].answer.from}"\n`;
  if (models.length) { md += '\n## Reliability of the language model\n\n| Model | Mode | Answers | Valid JSON | Usable (at least one rule in the menus) | Rules written | Rules dropped by the reader | Seconds per answer, median |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
    for (const m of models) for (const mode of ['schema', 'free']) { const xs = m.rows.map(r => r[mode]).filter(Boolean); if (!xs.length) continue; const t = xs.map(x => x.ms / 1000).sort((a, b) => a - b);
      md += `| ${m.model} | ${mode === 'schema' ? 'with the schema' : 'without the schema'} | ${xs.length} | ${xs.filter(x => x.json).length} | ${xs.filter(x => x.ok).length} | ${xs.reduce((a, x) => a + x.written, 0)} | ${xs.reduce((a, x) => a + x.dropped, 0)} | ${t[Math.floor(t.length / 2)].toFixed(1)} |\n`; } }
  fs.writeFileSync(OUT + 'bench.md', md); console.log('wrote results/bench.md');
}
