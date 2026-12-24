// node analyse_listening.js results/listening_*.json   -> results/listening.md
// For every word: how often listeners chose the sound with the higher degree of the word, against chance (exact binomial
// test, two-sided, "no difference" answers left out and reported).
const fs = require('fs'), files = process.argv.slice(2);
if (!files.length) { console.log('usage: node analyse_listening.js results/listening_*.json'); process.exit(0); }
const docs = files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
function binomP(k, n) { if (!n) return NaN; const lc = (a, b) => { let s = 0; for (let i = 1; i <= b; i++) s += Math.log((a - b + i) / i); return s; }, pr = i => Math.exp(lc(n, i) + n * Math.log(0.5)), pk = pr(k); let p = 0; for (let i = 0; i <= n; i++) if (pr(i) <= pk * (1 + 1e-9)) p += pr(i); return Math.min(1, p); }
const tally = () => ({ high: 0, low: 0, none: 0 }), add = (t, tr) => { if (tr.answer === 'N') t.none++; else if (tr.choseHigh) t.high++; else t.low++; };
const byWord = {}, byPair = {}, all = tally(); let same = 0, pairs = 0;
for (const d of docs) { const first = {};
  for (const tr of d.trials) { if (!tr.answer) continue;
    if (!tr.repeat) { add(byWord[tr.word] = byWord[tr.word] || tally(), tr); add(byPair[tr.lo + ' against ' + tr.hi] = byPair[tr.lo + ' against ' + tr.hi] || tally(), tr); add(all, tr); if (tr.lo === 0 && tr.hi === 1) first[tr.word] = tr; }
    else if (first[tr.word]) { pairs++; if (first[tr.word].choseHigh === tr.choseHigh) same++; } } }
const line = (name, t) => { const n = t.high + t.low; return `| ${name} | ${n + t.none} | ${t.high} | ${t.low} | ${t.none} | ${n ? (100 * t.high / n).toFixed(0) + ' %' : 'n/a'} | ${n ? binomP(t.high, n).toPrecision(2) : 'n/a'} |\n`; };
let md = '# Listening test: do the words match what people hear?\n\n' + docs.length + ' listeners (' + docs.filter(d => d.headphones).length + ' with headphones; years of training: ' + docs.map(d => d.years).join(', ') + '). Paired comparisons: two sounds that differ only in the degree of one word; the listener chooses the one that is more that word.\n\n';
const head = '| | Answers | Chose the higher degree | Chose the lower | No difference | Higher, of those who chose | p against chance |\n| --- | --- | --- | --- | --- | --- | --- |\n';
md += '## By word\n\n' + head; for (const w in byWord) md += line(w, byWord[w]);
md += line('**all words**', all) + '\n## By pair of degrees\n\n' + head; for (const k in byPair) md += line(k, byPair[k]);
md += `\n## Consistency\n\nRepeated pairs (same sounds, order swapped) answered the same way: ${same} of ${pairs}.\n\nWith ${Object.keys(byWord).length} words tested, a p value is to be read against a corrected threshold (0.05 divided by the number of words).\n`;
fs.writeFileSync(__dirname + '/results/listening.md', md); console.log(md);
