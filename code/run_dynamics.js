// Dynamics of the 2006 rule bases as iterated maps (WP-F, first pass). node run_dynamics.js -> results/dynamics.json and dynamics.md
// State: frequency, intensity, charge, X, Y, Z of five particles. One step = one evaluation of the rule base for every particle.
// part.fis has no Time input: the map is autonomous and we look for a cycle of the state. The two bases with Time are
// driven by a clock of 100 steps: we look at the state once per turn of the clock (same Time), where a cycle can exist.
// Sensitivity: two runs that differ by 0.01 in one charge; their distance over the steps.
const fs = require('fs'), C = require('./core.js'), OUT = __dirname + '/results/';
const bases = ['part', 'parttime2', 'fuzzyparticle'], SEEDS = 12;
const stateOf = e => [...e.f, ...e.i, ...e.c, ...e.x, ...e.y, ...e.z];
const key = s => s.map(v => v.toFixed(5)).join(',');
const dist = (a, b) => Math.sqrt(a.reduce((s, v, k) => s + (v - b[k]) * (v - b[k]), 0));
const out = {};
for (const name of bases) {
  const txt = fs.readFileSync(__dirname + '/fis/' + name + '.fis', 'utf8'), hasTime = /Name='Time'/.test(txt), strobe = hasTime ? 100 : 1, STEPS = hasTime ? 4000 : 600, rows = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const e = new C.Particles2006(48000, seed); e.setFis(txt);
    const p = new C.Particles2006(48000, seed); p.setFis(txt); p.c[0] = Math.max(-1, Math.min(1, p.c[0] + 0.01));
    const seen = new Map(); let period = 0, transient = -1, d0 = dist(stateOf(e), stateOf(p)), dmax = d0, dend = 0; const dser = [], traj = [];
    for (let k = 0; k < STEPS; k++) {
      if (k % strobe === 0 && !period) { const s = key(stateOf(e)); if (seen.has(s)) { period = k - seen.get(s); transient = seen.get(s); } else seen.set(s, k); }
      if (seed === 1 && k < 300) traj.push(Array.from(e.f, v => +v.toFixed(4)));
      e.tick(); p.tick(); const d = dist(stateOf(e), stateOf(p)); if (d > dmax) dmax = d; if (k < 300 && k % 5 === 0) dser.push(+d.toFixed(5)); dend = d;
    }
    rows.push({ seed, period, transient, d0, dmax, dend, dser, traj: seed === 1 ? traj : undefined });
  }
  out[name] = { hasTime, steps: STEPS, strobe, rows };
  console.log(name, 'periods', rows.map(r => r.period || '-').join(' '), '| transients', rows.map(r => r.transient).join(' '), '| final distance of the perturbed run', rows.map(r => r.dend.toFixed(3)).join(' '));
}
fs.writeFileSync(OUT + 'dynamics.json', JSON.stringify(out));
let md = '# Dynamics of the 2006 rule bases (first pass)\n\nWritten by `web/run_dynamics.js` on ' + new Date().toISOString().slice(0, 10) + '. Port of the Pd system, five particles, ' + SEEDS + ' initial states. Assumptions of the port apply (Time in 100 steps, an output no rule fires keeps its value, max-df 0.001). **Measurements of the port, not of the original patches, and not a judgement of the sound.**\n\n| Rule base | Time input | Steps | Runs that fall into a cycle | Cycle lengths (steps) | Steps before the cycle, median | Perturbed run (one charge moved by 0.01): returns to the same state | Largest distance reached, median |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
for (const name of bases) { const o = out[name], cyc = o.rows.filter(r => r.period), med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
  md += `| ${name}.fis | ${o.hasTime ? 'yes' : 'no'} | ${o.steps} | ${cyc.length} of ${o.rows.length} | ${[...new Set(cyc.map(r => r.period))].sort((a, b) => a - b).join(', ') || 'none found'} | ${cyc.length ? med(cyc.map(r => r.transient)) : 'n/a'} | ${o.rows.filter(r => r.dend < 1e-4).length} of ${o.rows.length} | ${med(o.rows.map(r => r.dmax)).toFixed(3)} |\n`; }
md += '\nFor the bases with Time a cycle is looked for once per turn of the clock, so its length is a multiple of 100 steps.\n';
fs.writeFileSync(OUT + 'dynamics.md', md); console.log(md);
