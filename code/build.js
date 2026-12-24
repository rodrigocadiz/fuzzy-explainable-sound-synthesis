const fs=require('fs'); const U=__dirname+'/fis/';
const fis={parttime2:fs.readFileSync(U+'parttime2.fis','utf8'),fuzzyparticle:fs.readFileSync(U+'fuzzyparticle.fis','utf8'),part:fs.readFileSync(U+'part.fis','utf8')};
let core=fs.readFileSync(__dirname+'/core.js','utf8'); if(core.includes('</script')) throw new Error('script close in core');
let t=fs.readFileSync(__dirname+'/template.html','utf8');
const part=n=>{const s=fs.readFileSync(__dirname+'/'+n,'utf8'); if(s.includes('</script')) throw new Error('script close in '+n); return '\n'+s;};
t=t.replace('/*__MEASURES__*/',()=>part('measures.js')).replace('/*__TUNE__*/',()=>part('tune.js')).replace('/*__LLM__*/',()=>part('llm.js')).replace('/*__BENCH__*/',()=>part('bench.js'));
t=t.replace('/*__CORE__*/',()=>'\n'+core).replace('/*__FIS__*/',()=>JSON.stringify(fis).replace(/</g,'\\u003c'));
fs.writeFileSync(__dirname+'/fuzzy_particles.html',t); console.log(t.length,'bytes', (t.match(/—/g)||[]).length,'em dashes');
