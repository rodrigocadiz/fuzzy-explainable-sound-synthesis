const fs = require('fs'), B = require('../bench.js'), S2 = require('./sentences2.js').FB2_SENTENCES;
const mean = a => { a = a.filter(Number.isFinite); return a.reduce((x, y) => x + y, 0) / a.length; }, p = v => (100 * v).toFixed(0);
const row = (label, dir, m, c, SENT, field) => { const r = JSON.parse(fs.readFileSync(__dirname + '/' + dir + '/sound_' + m + '.json')), k = s => (r[c + '_' + s.id] || {})[field], co = SENT.filter(s => s.course), have = SENT.filter(k);
  const plan = s => (r[c + '_' + s.id] || {}).plan, cs = field === 'own' ? co.reduce((a, s) => a + k(s).course.ok, 0) : co.reduce((a, s) => a + (plan(s) ? plan(s).course.ok : k(s).course.ok), 0);
  const o = { label, n: have.length, at1: p(mean(have.map(s => k(s).untuned.err))), tuned: p(mean(have.map(s => k(s).tuned.err))), side1: p(mean(have.map(s => k(s).untuned.spill))), sideT: p(mean(have.map(s => k(s).tuned.spill))), noeff: have.reduce((a, s) => a + k(s).ownNoEffect, 0) + ' of ' + have.reduce((a, s) => a + k(s).ownAsked, 0), course: cs + ' of ' + co.reduce((a, s) => a + Object.keys(s.course).length, 0), plans: co.filter(plan).length,
    named: SENT.length === 20 ? p(mean(SENT.slice(0, 12).filter(k).map(s => k(s).tuned.err))) : '', unnamed: SENT.length === 20 ? p(mean(SENT.slice(12).filter(k).map(s => k(s).tuned.err))) : '' }; console.log(JSON.stringify(o)); return o; };
const out = [];
for (const [SENT, dir] of [[B.FB_SENTENCES, 'results'], [S2, 'results2']]) { console.log(dir);
  out.push(row('hand', dir, 'hand', 'B', SENT, 'words'), row('lexicon', dir, 'lexicon', 'B', SENT, 'words'), row('q32 plan', dir, 'qwen2.5_32b', 'B', SENT, 'words'), row('phi4 plan', dir, 'phi4_14b', 'B', SENT, 'words'));
  if (dir === 'results') out.push(row('q32 own rules', dir, 'qwen2.5_32b', 'A', SENT, 'own'), row('q32 A words+hand rules', dir, 'qwen2.5_32b', 'A', SENT, 'words'), row('q14 plan', dir, 'qwen2.5_14b', 'B', SENT, 'words'), row('mistral plan', dir, 'mistral-small_24b', 'B', SENT, 'words')); }
fs.writeFileSync(__dirname + '/sound_summary.json', JSON.stringify(out, null, 1));
