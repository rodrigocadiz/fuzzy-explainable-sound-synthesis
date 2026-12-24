// Writes one request file per sentence and condition into requests/. The model name is the text __MODEL__, filled in by run.sh.
//   A  the instructions of the page as they are (words + rules + optional stages), 9 worked examples
//   B  short instructions, plan of stages only, 10 new worked examples
//   C  the same short instructions with no worked example
const fs = require('fs'), L = require('../llm.js'), B = require('../bench.js'), P = require('./plan_prompt.js');
const dir = __dirname + '/requests/'; fs.mkdirSync(dir, { recursive: true });
const opts = { temperature: 0, seed: 1, num_ctx: 8192, num_predict: 1500 };
const sets = B.FB_SENTENCES.map(s => Object.keys(s.words).sort().join('+'));
let worst = 0, clash = [];
for (const ex of P.PP_EXAMPLES) { const u = {}; for (const st of ex.stages) for (const w in st.words) u[w] = 1; const k = Object.keys(u).sort().join('+'); if (sets.includes(k)) clash.push(ex.say);
  const e = new Set(B.fbTokens(ex.say)); for (const s of B.FB_SENTENCES) { const q = new Set(B.fbTokens(s.say)); let i = 0; for (const t of q) if (e.has(t)) i++; const j = i / (q.size + e.size - i); if (j > worst) worst = j; } }
let worstOld = 0; for (const ex of L.FL_EXAMPLES) { const e = new Set(B.fbTokens(ex.say)); for (const s of B.FB_SENTENCES) { const q = new Set(B.fbTokens(s.say)); let i = 0; for (const t of q) if (e.has(t)) i++; worstOld = Math.max(worstOld, i / (q.size + e.size - i)); } }
console.log('new examples with the same word set as a test sentence:', clash.length, clash, '| largest word overlap with a test sentence: new', worst.toFixed(2), ', old', worstOld.toFixed(2));
for (const s of B.FB_SENTENCES) {
  const w = (c, messages, format) => fs.writeFileSync(dir + c + '_' + s.id + '.json', JSON.stringify({ model: '__MODEL__', stream: false, options: opts, format, messages }));
  w('A', L.flMessages(s.say), L.flSchema()); w('B', P.ppMessages(s.say, true), P.ppSchema()); w('C', P.ppMessages(s.say, false), P.ppSchema());
}
const len = c => JSON.stringify(JSON.parse(fs.readFileSync(dir + c + '_s01.json')).messages).length;
console.log('characters per request: A', len('A'), 'B', len('B'), 'C', len('C'));
