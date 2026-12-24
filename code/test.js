const C=require('./core.js'), fs=require('fs');
const sr=48000;
function run(eng,sec){const n=128,L=new Float32Array(n),R=new Float32Array(n),out=[];for(let i=0;i<sec*sr/n;i++){eng.render(L,R);for(let k=0;k<n;k++)out.push(L[k]+R[k]);}return out;}
function stats(x){let mx=0,bad=0,e=0;for(const v of x){if(!isFinite(v))bad++;mx=Math.max(mx,Math.abs(v));e+=v*v;}return {peak:+mx.toFixed(3),rms:+Math.sqrt(e/x.length).toFixed(4),bad};}
function harm(x,f0,h){let re=0,im=0;const N=sr; for(let n=0;n<N;n++){const a=2*Math.PI*f0*h*n/sr;re+=x[x.length-N+n]*Math.cos(a);im+=x[x.length-N+n]*Math.sin(a);}return Math.hypot(re,im)/N;}
function oe(x,f0){let o=0,e=0;for(let h=2;h<=12;h++){const v=harm(x,f0,h)**2;if(h%2)o+=v;else e+=v;}return 10*Math.log10(o/e);}
function env(x){const w=480,v=[];for(let i=sr;i+w<x.length;i+=w){let e=0;for(let k=0;k<w;k++)e+=x[i+k]**2;v.push(Math.sqrt(e/w));}const m=v.reduce((a,b)=>a+b)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length)/m;}
for(const [w,val] of [['(none)',0],['hollow',1],['nasal',1],['metallic',1],['fused',1],['swarming',1],['pulsing',1],['shimmering',1],['airy',1]]){
  const e=new C.WordParticles(sr,1); if(w!=='(none)')e.words[w]=val; const x=run(e,3);
  console.log(w.padEnd(11),JSON.stringify(stats(x)),'odd/even dB',oe(x,110).toFixed(1),'env mod',env(x).toFixed(3),'h9 level',(20*Math.log10(harm(x,110,9)+1e-9)).toFixed(1));
}
// block invariance
{const a=new C.WordParticles(sr,1),b=new C.WordParticles(sr,1);a.words.metallic=1;b.words.metallic=1;const L1=new Float32Array(512),R1=new Float32Array(512);a.render(L1,R1);let d=0;for(let i=0;i<4;i++){const L=new Float32Array(128),R=new Float32Array(128);b.render(L,R);for(let k=0;k<128;k++)d=Math.max(d,Math.abs(L[k]-L1[i*128+k]));}console.log('block invariance max diff',d);}
for(const name of ['parttime2','part','fuzzyparticle']){
  const txt=fs.readFileSync(`${__dirname}/fis/${name}.fis`,'utf8');
  const e=new C.Particles2006(sr,1); e.setFis(txt); e.p.period=0.01; const x=run(e,3);
  const s=e.fis.sys; console.log(name,'in',s.inputs.length,'out',s.outputs.length,'rules',s.rules.length,JSON.stringify(stats(x)),'f',Array.from(e.f,v=>v.toFixed(2)).join(' '),'i',Array.from(e.i,v=>v.toFixed(2)).join(' '));
  console.log('   ',C.fisRuleText(s,0));
  // trajectory variety: distinct freq states over 300 steps
  const e2=new C.Particles2006(sr,1); e2.setFis(txt); const seen=new Set(); for(let k=0;k<300;k++){e2.tick(); seen.add(Array.from(e2.f,v=>v.toFixed(3)).join(','));} console.log('    distinct states in 300 steps:',seen.size);
}
