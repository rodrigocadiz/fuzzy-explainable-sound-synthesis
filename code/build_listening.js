// node build_listening.js   writes listening_test.html (one file, no server): the paired-comparison listening test
const fs = require('fs'), L = require('./llm.js');
let core = fs.readFileSync(__dirname + '/core.js', 'utf8'); if (core.includes('</script')) throw new Error('script close in core');
const gloss = {}; for (const w in L.FL_WORD_MEANS) gloss[w] = L.FL_WORD_MEANS[w].replace(/^granular engine only: /, '');
let t = fs.readFileSync(__dirname + '/listening_template.html', 'utf8');
t = t.replace('/*__CORE__*/', () => '\n' + core).replace('/*__GLOSS__*/', () => JSON.stringify(gloss));
fs.writeFileSync(__dirname + '/listening_test.html', t); console.log(t.length, 'bytes', (t.match(/—/g) || []).length, 'em dashes');
