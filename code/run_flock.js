// Fuzzy Particles, the collective rules (2 Dec 2026). Does collective order come out of rules that only read neighbours?
//   node run_flock.js transition <N> <seed>   order against agitation, aligned at 1
//   node run_flock.js radius | ablation | symmetry | sensitivity | explain | balance | words
//   node run_flock.js report                  results/flock.md from the json files
// Every run here is the rule base alone (no sound), except `words`, which also measures the sound.
const C = require('./core.js'), M = require('./measures.js'), fs = require('fs'), R = __dirname + '/results/';
const part = process.argv[2] || 'report';
const save = (n, o) => fs.writeFileSync(R + n, JSON.stringify(o));
const load = n => fs.existsSync(R + n) ? JSON.parse(fs.readFileSync(R + n, 'utf8')) : null;
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) * (x - m)))); };
function run(cfg, T, opts) { return C.fpRenderOffline(cfg, T, Object.assign({ stateOnly: true, settle: 0, traceEvery: 16 }, opts || {})); }
function tail(tr, from) { const k0 = Math.floor(from * tr.rate); return tr.psi.slice(k0); }
function groups(X, Cc, r) {      // single linkage: two particles belong together when they are nearer than r
  const N = X.length, lab = new Int32Array(N).fill(-1); let g = 0;
  for (let i = 0; i < N; i++) { if (lab[i] >= 0) continue; const st = [i]; lab[i] = g;
    while (st.length) { const a = st.pop(); for (let j = 0; j < N; j++) { if (lab[j] >= 0) continue; let dx = X[j] - X[a]; dx -= 1.3 * Math.round(dx / 1.3); if (Math.hypot(dx, 0.5 * (Cc[j] - Cc[a])) < r) { lab[j] = g; st.push(j); } } } g++; }
  return { n: g, lab };
}
const SEEDS = [1, 2, 3, 4, 5];

if (part === 'transition') {
  const N = +process.argv[3] || 24, seeds = process.argv[4] ? [+process.argv[4]] : SEEDS, T = N > 48 ? 30 : 60, one = process.argv[4] ? '_s' + process.argv[4] : '', out = { N, T, rows: {} };
  for (const seed of seeds) { out.rows[seed] = []; for (let a = 0; a <= 1.0001; a += 0.1) { const tr = run({ words: { aligned: 1, agitated: a }, particles: N, seed }, T).trace, ps = tail(tr, T / 2);
      const noL1 = N > 48 ? NaN : mean(tail(run({ words: { aligned: 1, agitated: a }, particles: N, seed, ruleOn: { L1: false } }, T).trace, T / 2)); out.rows[seed].push({ a: +a.toFixed(1), psi: mean(ps), sd: sd(ps), noL1 }); } console.log('seed', seed, out.rows[seed].map(r => r.psi.toFixed(2)).join(' ')); }
  save('flock_transition_' + N + one + '.json', out);
} else if (part === 'radius') {
  const out = [];
  for (const r of [0.05, 0.08, 0.12, 0.18, 0.25, 0.35, 0.5]) { const ps = [], tt = [];
    for (const seed of SEEDS) { ps.push(mean(tail(run({ words: { aligned: 1, agitated: 0.3 }, radius: r, seed }, 60).trace, 30)));
      const tr = run({ words: { aligned: 1 }, radius: r, seed }, 90).trace; let t = NaN; for (let k = 0; k < tr.psi.length; k++) if (tr.psi[k] > 0.9) { t = k / tr.rate; break; } tt.push(t); }
    out.push({ r, psi: mean(ps), psiSd: sd(ps), timeToOrder: tt }); console.log(r, mean(ps).toFixed(2), tt.map(x => Number.isFinite(x) ? x.toFixed(0) : 'never').join(' ')); }
  save('flock_radius.json', out);
} else if (part === 'ablation') {
  const words = { aligned: 1, gathered: 0.3, agitated: 0.2 }, out = [];
  for (const off of ['none', 'L1', 'L2', 'L3', 'C1', 'C2', 'T1']) { const ps = [], sp = [], gr = [];
    for (const seed of SEEDS) { const o = run({ words, seed, ruleOn: off === 'none' ? {} : { [off]: false } }, 60), tr = o.trace, A = { trace: tr, memo: (k, f) => f() };
      ps.push(mean(tail(tr, 30))); sp.push(M.FM.speedState(A)); const k = tr.x.length - 1; gr.push(groups(tr.x[k], tr.c[k], tr.radius / 2).n); }
    out.push({ off, psi: mean(ps), psiSd: sd(ps), speed: mean(sp), groups: mean(gr) }); console.log(off, mean(ps).toFixed(2), mean(sp).toFixed(2), mean(gr).toFixed(1)); }
  save('flock_ablation.json', out);
} else if (part === 'symmetry') {
  const out = [];
  for (let seed = 1; seed <= 24; seed++) { const e = run({ words: { aligned: 1 }, seed }, 60).engine; let sx = 0, sy = 0; for (let i = 0; i < e.N; i++) { sx += e.vx[i]; sy += e.vy[i]; }
    out.push({ seed, psi: e.order(), angle: Math.atan2(sy, sx) * 180 / Math.PI, up: sx > 0 }); }
  console.log('up', out.filter(o => o.up).length, 'down', out.filter(o => !o.up).length, 'ordered', out.filter(o => o.psi > 0.9).length); save('flock_symmetry.json', out);
} else if (part === 'sensitivity') {
  // two runs that differ by one part in a million in the first heading of one particle
  const out = [];
  for (const [name, words] of [['aligned', { aligned: 1 }], ['aligned, a little agitated', { aligned: 1, agitated: 0.2 }], ['drifting', { drifting: 1 }], ['aligned and gathered', { aligned: 1, gathered: 0.5 }]]) {
    const dist = [];
    for (const seed of SEEDS) { const mk = d => { const e = new C.WordParticles(48000, seed); e.init(); Object.assign(e.words, words); e.head[3] += d; return e; }, a = mk(0), b = mk(1e-6), row = [];
      for (let k = 0; k < 60 * 750; k++) { a.tick(64); b.tick(64); if (k % 3750 === 3749) { let s = 0; for (let i = 0; i < a.N; i++) { let dx = a.u[i] - b.u[i]; dx -= 1.3 * Math.round(dx / 1.3); s += dx * dx + 0.25 * (a.charge[i] - b.charge[i]) ** 2; } row.push(Math.sqrt(s / a.N)); } }
      dist.push(row); }
    const m = dist[0].map((_, k) => mean(dist.map(r => r[k]))); out.push({ name, words, t: m.map((_, k) => 5 * (k + 1)), dist: m, perSeedEnd: dist.map(r => r[r.length - 1]) }); console.log(name, m.map(x => x.toExponential(1)).join(' ')); }
  save('flock_sensitivity.json', out);
} else if (part === 'explain') {
  // why did each particle take the common direction? read it from the firing of the rules on that particle
  const out = { runs: [] };
  for (const seed of SEEDS) { const o = run({ words: { aligned: 1 }, seed }, 60, { perParticle: true, traceEvery: 8 }), tr = o.trace, e = o.engine, T = tr.vx.length, N = e.N, nr = e.rules.length, ids = e.rules.map(r => r.id);
    let sx = 0, sy = 0; for (let i = 0; i < N; i++) { sx += e.vx[i]; sy += e.vy[i]; } const fin = Math.atan2(sy, sx), joins = [];
    for (let i = 0; i < N; i++) { let k = T - 1; const ok = t => { let d = Math.atan2(tr.vy[t][i], tr.vx[t][i]) - fin; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return d < Math.PI / 6; };
      if (!ok(k)) { joins.push({ i, joined: false }); continue; } while (k > 0 && ok(k - 1)) k--;
      const w = Math.round(tr.rate), k0 = Math.max(0, k - w), f = {}; for (const id of C.FP_FLOCK_RULES) f[id] = 0;
      for (let t = k0; t <= k; t++) for (const id of C.FP_FLOCK_RULES) f[id] += tr.pf[t][i * nr + ids.indexOf(id)] / (k - k0 + 1);
      // which particles were its near neighbours at that moment
      const nb = []; for (let j = 0; j < N; j++) { if (j === i) continue; let dx = tr.x[k][j] - tr.x[k][i]; dx -= 1.3 * Math.round(dx / 1.3); if (Math.hypot(dx, 0.5 * (tr.c[k][j] - tr.c[k][i])) < tr.radius) nb.push(j + 1); }
      const top = Object.keys(f).sort((a, b) => f[b] - f[a])[0]; joins.push({ i: i + 1, joined: true, t: k / tr.rate, fire: f, top, neighbours: nb }); }
    const gt = [1, 5, 10, 20, 40, 59].map(t => ({ t, groups: groups(tr.x[Math.floor(t * tr.rate)], tr.c[Math.floor(t * tr.rate)], tr.radius / 2).n, psi: tr.psi[Math.floor(t * tr.rate)] }));
    out.runs.push({ seed, finalAngle: fin * 180 / Math.PI, joins, groupsOverTime: gt }); const J = joins.filter(j => j.joined && j.t > 0.5);
    console.log('seed', seed, 'joined', joins.filter(j => j.joined).length, 'of', N, '; late joins', J.length, 'with L1 firing and a neighbour:', J.filter(j => j.fire.L1 > 0.05 && j.neighbours.length).length, 'groups', gt.map(g => g.groups).join(' ')); }
  save('flock_explain.json', out);
} else if (part === 'balance') {
  // for these rules the degree of a word is a rate; what is reached depends on the balance between words
  const out = { order: [], gather: [] }, D = [0, 0.25, 0.5, 0.75, 1];
  for (const al of D.slice(1)) for (const ag of D) { const v = SEEDS.slice(0, 3).map(seed => mean(tail(run({ words: { aligned: al, agitated: ag }, seed }, 50).trace, 25))); out.order.push({ aligned: al, agitated: ag, psi: mean(v) }); }
  for (const ga of D.slice(1)) for (const ag of D) { const v = SEEDS.slice(0, 3).map(seed => { const tr = run({ words: { gathered: ga, agitated: ag }, seed }, 40).trace; tr.x = tr.x.slice(tr.x.length >> 1); tr.c = tr.c.slice(tr.c.length >> 1); return M.FM.gatherState({ trace: tr }); }); out.gather.push({ gathered: ga, agitated: ag, near: mean(v) }); }
  for (const al of D.slice(1)) console.log('aligned', al, out.order.filter(o => o.aligned === al).map(o => o.psi.toFixed(2)).join(' '));
  for (const ga of D.slice(1)) console.log('gathered', ga, out.gather.filter(o => o.gathered === ga).map(o => o.near.toFixed(1)).join(' '));
  save('flock_balance.json', out);
} else if (part === 'words') {
  // each collective word at four degrees, on both engines: tuning measure (state) and check measure (sound), three seeds
  const out = [];
  for (const engine of ['additive', 'granular']) for (const w of C.FP_FLOCK_WORDS) { const W = M.FM_WORDS[w], rows = [];
    for (const d of [0, 0.33, 0.66, 1]) { const tu = [], ch = []; for (const seed of [1, 2, 3]) { const A = M.fmAnalyse(C.fpRenderOffline({ words: { [w]: d }, seed, engine }, 4, { settle: 0, preroll: 25 })); tu.push(M.FM[W.tune](A)); ch.push(M.FM[W.check](A)); } rows.push({ d, tune: mean(tu), check: mean(ch) }); }
    const mono = k => rows.every((r, i) => i === 0 || r[k] >= rows[i - 1][k] - 0.01 * Math.abs(rows[3][k] - rows[0][k])); out.push({ engine, word: w, tune: W.tune, check: W.check, rows, tuneOrdered: mono('tune'), checkOrdered: W.checkDir > 0 ? mono('check') : rows.every((r, i) => i === 0 || r.check <= rows[i - 1].check + 1e-9), checkEnds: (rows[3].check - rows[0].check) * W.checkDir > 0 });
    console.log(engine, w, rows.map(r => r.tune.toFixed(2) + '/' + r.check.toFixed(3)).join('  ')); }
  save('flock_words.json', out);
} else if (part === 'report') {
  const L = ['# Collective rules: results', '', 'Written by `node run_flock.js report` from the json files in this folder. The numbers describe the state of the particles and, where said, measures of the sound. None of them says how anything sounds.', ''];
  const f2 = x => Number.isFinite(x) ? x.toFixed(2) : 'n/a';
  const loadT = N => { const o = load('flock_transition_' + N + '.json') || { N, rows: {} }; for (const s of SEEDS) { const p = load('flock_transition_' + N + '_s' + s + '.json'); if (p) Object.assign(o.rows, p.rows); } return Object.keys(o.rows).length ? o : null; };
  const TR = [24, 48, 96].map(loadT).filter(Boolean);
  L.push('## Order against agitation (aligned at 1)', '', 'Mean polarization over the second half of each run (60 s; 30 s for 96 particles). Last column: the same runs with rule L1 switched off.', '', '| agitated | ' + TR.map(t => t.N + ' particles').join(' | ') + ' | 24 particles, L1 off |', '|---|' + TR.map(() => '---|').join('') + '---|');
  if (TR.length) for (let k = 0; k < 11; k++) L.push('| ' + (k / 10).toFixed(1) + ' | ' + TR.map(t => { const v = Object.values(t.rows).map(r => r[k].psi); return f2(mean(v)) + ' (' + v.length + ' seeds)'; }).join(' | ') + ' | ' + f2(mean(Object.values(TR[0].rows).map(r => r[k].noL1))) + ' |');
  const rad = load('flock_radius.json'); if (rad) { L.push('', '## Radius of the neighbourhood', '', '| radius | polarization at agitated 0.3 | seconds until polarization passes 0.9, no agitation (five seeds) |', '|---|---|---|'); for (const r of rad) L.push('| ' + r.r + ' | ' + f2(r.psi) + ' | ' + r.timeToOrder.map(x => Number.isFinite(x) && x !== null ? x.toFixed(0) : 'never').join(', ') + ' |'); }
  const ab = load('flock_ablation.json'); if (ab) { L.push('', '## Switching one rule off', '', 'Words: aligned 1, gathered 0.3, agitated 0.2. Five seeds, 60 s.', '', '| rule off | polarization | speed (cruise speeds) | groups at the end |', '|---|---|---|---|'); for (const a of ab) L.push('| ' + a.off + ' | ' + f2(a.psi) + ' | ' + f2(a.speed) + ' | ' + a.groups.toFixed(1) + ' |'); }
  const sy = load('flock_symmetry.json'); if (sy) L.push('', '## Which way the flock goes', '', 'Aligned at 1, no agitation, 24 seeds, 60 s. Ordered (polarization above 0.9): ' + sy.filter(o => o.psi > 0.9).length + ' of 24. Moving up in pitch: ' + sy.filter(o => o.up).length + '; moving down: ' + sy.filter(o => !o.up).length + '. No rule names a direction.');
  const se = load('flock_sensitivity.json'); if (se) { L.push('', '## Two runs that start one part in a million apart', '', 'Distance between the two clouds (plane units, root mean square over particles), mean of five seeds.', '', '| words | ' + se[0].t.filter((_, k) => k % 2 === 1).map(t => t + ' s').join(' | ') + ' |', '|---|' + se[0].t.filter((_, k) => k % 2 === 1).map(() => '---|').join('')); for (const s of se) L.push('| ' + s.name + ' | ' + s.dist.filter((_, k) => k % 2 === 1).map(x => x.toExponential(1)).join(' | ') + ' |'); }
  const ex = load('flock_explain.json'); if (ex) { let J = 0, ok = 0, all = 0, never = 0; for (const r of ex.runs) for (const j of r.joins) { all++; if (!j.joined) { never++; continue; } if (j.t > 0.5) { J++; if (j.fire.L1 > 0.05 && j.neighbours.length) ok++; } }
    L.push('', '## Can the trace say why a particle joined?', '', 'Aligned at 1, five seeds, ' + all + ' particles in all. ' + never + ' had not taken the common direction at 60 s. Of the ' + J + ' that took it after the first half second, ' + ok + ' had rule L1 firing on them during the second before, with at least one near neighbour at that moment.', '', 'Groups (particles nearer than half a radius) and polarization over time, seed 1: ' + ex.runs[0].groupsOverTime.map(g => g.t + ' s: ' + g.groups + ' groups, ' + f2(g.psi)).join('; ') + '.');
    const j = ex.runs[0].joins.filter(j => j.joined && j.t > 2).sort((a, b) => b.t - a.t)[0]; if (j) L.push('', 'Example (seed 1): particle ' + j.i + ' took the common direction at ' + j.t.toFixed(1) + ' s. In the second before, L1 ("' + C.fpRuleText(C.FP_RULES.find(r => r.id === 'L1')) + '") fired on it at ' + f2(j.fire.L1) + ' and L2 at ' + f2(j.fire.L2) + '; its near neighbours were particles ' + j.neighbours.join(', ') + '.'); }
  const ba = load('flock_balance.json'); if (ba) { const D = [0, 0.25, 0.5, 0.75, 1]; L.push('', '## Degree is a rate: what is reached depends on the balance', '', 'Polarization, rows aligned, columns agitated ' + D.join(', ') + '.', '', '| aligned | ' + D.join(' | ') + ' |', '|---|---|---|---|---|---|'); for (const al of D.slice(1)) L.push('| ' + al + ' | ' + ba.order.filter(o => o.aligned === al).map(o => f2(o.psi)).join(' | ') + ' |');
    L.push('', 'Near neighbours per particle, rows gathered, columns agitated ' + D.join(', ') + '.', '', '| gathered | ' + D.join(' | ') + ' |', '|---|---|---|---|---|---|'); for (const ga of D.slice(1)) L.push('| ' + ga + ' | ' + ba.gather.filter(o => o.gathered === ga).map(o => o.near.toFixed(1)).join(' | ') + ' |'); }
  const wo = load('flock_words.json'); if (wo) { L.push('', '## The collective words one at a time', '', 'Degrees 0, 0.33, 0.66, 1; mean of three seeds; 25 s for the flock to form before 4 s are measured.', '', '| engine | word | tuning measure (state) | values | ordered | check measure (sound) | values | ordered | right direction end to end |', '|---|---|---|---|---|---|---|---|---|'); for (const w of wo) L.push('| ' + [w.engine, w.word, w.tune, w.rows.map(r => f2(r.tune)).join(', '), w.tuneOrdered ? 'yes' : 'no', w.check, w.rows.map(r => r.check.toFixed(3)).join(', '), w.checkOrdered ? 'yes' : 'no', w.checkEnds ? 'yes' : 'no'].join(' | ') + ' |'); }
  fs.writeFileSync(R + 'flock.md', L.join('\n') + '\n'); console.log(L.join('\n'));
}
