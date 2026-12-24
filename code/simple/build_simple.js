// node build_simple.js : writes index.html from template_simple.html and the shared files of ../
const fs = require('fs'), D = __dirname + '/', U = D + '../';
const strip = s => s.split('\n').filter(l => !/^\s*\/\//.test(l)).map(l => l.replace(/\s\/\/ .*$/, m => /['"`]/.test(m) ? m : '')).join('\n');
let t = fs.readFileSync(D + 'template_simple.html', 'utf8');
for (const [k, n] of [['CORE', 'core.js'], ['MEASURES', 'measures.js'], ['TUNE', 'tune.js'], ['LLM', 'llm.js']]) t = t.replace('/*__' + k + '__*/', () => { const s = strip(fs.readFileSync(U + n, 'utf8')); if (s.includes('</script')) throw new Error(n); return s; });
// The graph needs the birth of every grain; the engine only counts them. Added here, so core.js stays as it is. The sound does not change.
for (const [a, c] of [['dropped: 0 };\n    this.rec', 'dropped: 0, log: [] };\n    this.rec'], ['G.n++; G.absCents', 'G.n++; G.log && G.log.push(this.t, i, cents, vLen[v]); G.absCents']]) { if (t.split(a).length !== 2) throw new Error('hook: ' + a); t = t.replace(a, () => c); }
fs.writeFileSync(D + 'index.html', t); console.log(t.length, 'bytes');
