// node build_demo.js : writes index.html, one self-contained page, from template_demo.html and the shared files of ../
const fs = require('fs'), D = __dirname + '/', U = D + '../';
const strip = s => s.split('\n').filter(l => !/^\s*\/\//.test(l)).map(l => l.replace(/\s\/\/ .*$/, m => /['"`]/.test(m) ? m : '')).join('\n');   // working notes stay out of the public page
const part = n => { const s = strip(fs.readFileSync(U + n, 'utf8')); if (s.includes('</script')) throw new Error('script close in ' + n); return '\n' + s; };
const fis = {}; for (const k of ['parttime2', 'fuzzyparticle', 'part']) fis[k] = fs.readFileSync(U + 'fis/' + k + '.fis', 'utf8');
let t = fs.readFileSync(D + 'template_demo.html', 'utf8');
for (const [k, n] of [['CORE', 'core.js'], ['MEASURES', 'measures.js'], ['TUNE', 'tune.js'], ['LLM', 'llm.js'], ['BENCH', 'bench.js']]) t = t.replace('/*__' + k + '__*/', () => part(n));
t = t.replace('/*__FIS__*/', () => JSON.stringify(fis).replace(/</g, '\\u003c'));
fs.writeFileSync(D + 'index.html', t); console.log(t.length, 'bytes', (t.match(/\u2014/g) || []).length, 'em dashes', (t.match(/rodrigo |implementing agent/gi) || []).length, 'working notes left');
