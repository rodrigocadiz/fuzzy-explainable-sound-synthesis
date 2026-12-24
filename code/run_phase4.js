// Phase 4 experiments (WP-D and WP-G). Run in parts, each writes results/phase4_<part>.json:
//   node run_phase4.js intervention | scale | transfer | band | phrases      then      node run_phase4.js report
// Everything is rendered offline at 48 kHz from core.js; nothing here listens to anything.
const fs = require('fs'), C = require('./core.js'), M = require('./measures.js'), T = require('./tune.js');
const OUT = __dirname + '/results/', part = process.argv[2] || 'report';
const GW = C.FP_GRAIN_WORDS, WORDS = C.FP_WORDS.filter(w => !GW.includes(w) && !C.FP_FLOCK_WORDS.includes(w)),      // the collective words have their own experiments (run_flock.js)
   RULES = C.FP_RULES.filter(r => WORDS.includes(r.word)), SEC = 3;     // the shape rules (finite sounds) have no word measure and are not tested here
const save = (name, o) => fs.writeFileSync(OUT + 'phase4_' + name + '.json', JSON.stringify(o));
const load = name => JSON.parse(fs.readFileSync(OUT + 'phase4_' + name + '.json', 'utf8'));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function measures(cfg, keys) { const A = M.fmAnalyse(C.fpRenderOffline(cfg, SEC)); const o = {}; for (const k of keys) o[k] = M.FM[k](A); return o; }
// What each sentence claims, as a measure and a direction. First pair: the measure the tuning may see. Second: the check.
const CLAIM = {};
for (const r of RULES) { const W = M.FM_WORDS[r.word]; CLAIM[r.id] = { m: W.tune, dir: 1, c: W.check, cdir: W.checkDir }; }
CLAIM.F3 = { m: 'chargeSpread', dir: -1, c: 'stereoWidth', cdir: -1 };
CLAIM.S3 = { m: 'chargeSpread', dir: 1, c: 'stereoWidth', cdir: 1 };
const only = ids => { const o = {}; for (const r of RULES) o[r.id] = ids.includes(r.id); return o; };

if (part === 'intervention') {
  const seeds = [1, 2, 3], rows = [];
  const tuned = {};                       // strengths tuned for each word asked alone at 0.5 (seed 1)
  for (const w of WORDS) tuned[w] = T.ftTune({ words: { [w]: 0.5 }, seed: 1 }).gain;
  for (const r of RULES) {
    const cl = CLAIM[r.id], keys = [cl.m, cl.c], sib = RULES.filter(x => x.word === r.word).map(x => x.id);
    const row = { id: r.id, text: C.fpRuleText(r), claim: cl, alone: [], knock: [], tunedAlone: [], strength: tuned[r.word][r.id] };
    for (const seed of seeds) {
      const plain = measures({ seed, words: {} }, keys);
      const alone = measures({ seed, words: { [r.word]: 1 }, ruleOn: only([r.id]) }, keys);
      const full = measures({ seed, words: { [r.word]: 1 }, ruleOn: only(sib) }, keys);
      const without = measures({ seed, words: { [r.word]: 1 }, ruleOn: only(sib.filter(x => x !== r.id)) }, keys);
      const ta = measures({ seed: seed + 20, words: { [r.word]: 0.5 }, ruleOn: only([r.id]), gain: tuned[r.word] }, keys);
      const tp = measures({ seed: seed + 20, words: {} }, keys);
      row.alone.push([alone[cl.m] - plain[cl.m], alone[cl.c] - plain[cl.c]]);
      row.knock.push([full[cl.m] - without[cl.m], full[cl.c] - without[cl.c]]);
      row.tunedAlone.push([ta[cl.m] - tp[cl.m], ta[cl.c] - tp[cl.c]]);
    }
    rows.push(row); console.log(r.id, JSON.stringify(row.alone.map(a => a.map(v => +v.toPrecision(3)))));
  }
  save('intervention', { seeds, rows });
}

if (part === 'scale') {                   // one word at a time, four degrees: tune on seed 1, test on seeds 11..13
  const degrees = [0.25, 0.5, 0.75, 1], seeds = [11, 12, 13], out = { degrees, seeds, words: {}, sens: {} };
  for (const w of WORDS) {
    const W = M.FM_WORDS[w], keys = [W.tune, W.check], rows = [];
    const plain = seeds.map(seed => measures({ seed, words: {} }, keys));
    for (const d of degrees) {
      const rep = T.ftTune({ words: { [w]: d }, seed: 1 });
      if (d === 0.5) out.sens[w] = { sens: rep.sens, scale: rep.scale[w] };
      const un = seeds.map(seed => measures({ seed, words: { [w]: d } }, keys));
      const tu = seeds.map(seed => measures({ seed, words: { [w]: d }, gain: rep.gain }, keys));
      const err = (ms) => mean(ms.map((m, i) => { const full = W.full, p = plain[i][W.tune], tgt = p + d * (full - p); return Math.abs(m[W.tune] - tgt) / Math.abs(full - p); }));
      rows.push({ d, gain: rep.free.map(id => [id, rep.gain[id]]), evals: rep.evals, ms: rep.ms, errUntuned: err(un), errTuned: err(tu), tuneUntuned: mean(un.map(m => m[W.tune])), tuneTuned: mean(tu.map(m => m[W.tune])), checkUntuned: mean(un.map(m => m[W.check])), checkTuned: mean(tu.map(m => m[W.check])), notReached: rep.notReached, atBound: rep.atBound });
      console.log(w, d, 'err', rows[rows.length - 1].errUntuned.toFixed(3), '->', rows[rows.length - 1].errTuned.toFixed(3), 'evals', rep.evals);
    }
    out.words[w] = { plainTune: mean(plain.map(m => m[W.tune])), plainCheck: mean(plain.map(m => m[W.check])), rows };
  }
  save('scale', out);
}

if (part === 'transfer') {                // other pitches and particle counts, word at 0.5, new seed
  const conds = [[220, 24], [440, 24], [110, 8], [110, 64]], d = 0.5, seed = 11, out = { conds, d, seed, words: {} };
  const sel = process.argv[3] ? process.argv[3].split(',') : WORDS;
  for (const w of sel) {
    const W = M.FM_WORDS[w], keys = [W.tune, W.check], base = T.ftTune({ words: { [w]: d }, seed: 1 }).gain, rows = [];
    for (const [pitch, particles] of conds) {
      const here = T.ftTune({ words: { [w]: d }, seed: 1, pitch, particles }, { maxEvals: 60 });
      const plain = measures({ seed, pitch, particles, words: {} }, keys), tgt = plain[W.tune] + d * (W.full - plain[W.tune]), sc = Math.abs(W.full - plain[W.tune]);
      const run = gain => measures({ seed, pitch, particles, words: { [w]: d }, gain }, keys);
      const a = run({}), b = run(base), c = run(here.gain);
      rows.push({ pitch, particles, errUntuned: Math.abs(a[W.tune] - tgt) / sc, errCarried: Math.abs(b[W.tune] - tgt) / sc, errRetuned: Math.abs(c[W.tune] - tgt) / sc, checkPlain: plain[W.check], checkRetuned: c[W.check], checkOk: Math.sign(c[W.check] - plain[W.check]) === W.checkDir, notReached: here.notReached, evals: here.evals, ms: here.ms });
      console.log(w, pitch, particles, rows[rows.length - 1].errUntuned.toFixed(3), rows[rows.length - 1].errCarried.toFixed(3), rows[rows.length - 1].errRetuned.toFixed(3));
    }
    out.words[w] = rows;
  }
  let prev = {}; try { prev = load('transfer').words; } catch (e) {}
  out.words = Object.assign(prev, out.words); save('transfer', out);
}

if (part === 'band') {                    // the "narrow sound" question: how far does airy get with and without the noise band
  const rows = [], keys = ['flatnessDb', 'noiseShare', 'hnrDb'];
  for (const pitch of [110, 440]) for (const [name, ids] of [['no airy rule (plain)', []], ['restless only (A1, A2), as on 27 Nov', ['A1', 'A2']], ['band only (A3, A4)', ['A3', 'A4']], ['all four', ['A1', 'A2', 'A3', 'A4']]])
    for (const g of (ids.length ? [1, 4] : [1])) { const gain = {}; for (const id of ids) gain[id] = g; const m = measures({ seed: 11, pitch, words: { airy: ids.length ? 1 : 0 }, ruleOn: only(ids), gain }, keys); rows.push({ pitch, name, g, m }); console.log(pitch, name, g, JSON.stringify(m)); }
  save('band', { rows });
}

if (part === 'phrases') {                 // several words at once: where the strengths can and cannot settle the conflict
  const phrases = [{ hollow: 0.9, pulsing: 0.8 }, { metallic: 0.8, swarming: 0.7 }, { nasal: 0.9, fused: 0.6 }, { airy: 0.7, shimmering: 0.6 }, { hollow: 0.5, metallic: 0.5, swarming: 1 }], rows = [];
  for (const words of phrases) {
    const rep = T.ftTune({ words, seed: 1 }, { maxEvals: 120 }), asked = rep.asked, test = {};
    for (const [k, gain] of [['untuned', {}], ['tuned', rep.gain]]) { const ms = [11, 12, 13].map(seed => T.ftMeasure({ seed, words, gain })); test[k] = {}; for (const w of asked) test[k][w] = mean(ms.map(m => m[w])); }
    rows.push({ words, asked, target: rep.target, scale: rep.scale, test, gain: rep.free.map(id => [id, rep.gain[id]]), evals: rep.evals, ms: rep.ms, notReached: rep.notReached, loss0: rep.loss0, loss1: rep.loss1 });
    console.log(JSON.stringify(words), rep.loss0.toFixed(3), '->', rep.loss1.toFixed(3), rep.notReached.join(','));
  }
  save('phrases', { rows });
}

if (part === 'metallic') {                // why metallic does not carry to new seeds: rule M3 reads the charges, which differ per seed
  const rows = [];
  for (const off of [[], ['M3']]) { const ruleOn = {}; for (const id of off) ruleOn[id] = false;
    for (const d of [0.5, 1]) { const rep = T.ftTune({ words: { metallic: d }, seed: 1, ruleOn });
      for (const seed of [1, 11, 12, 13]) { const p = T.ftMeasure({ seed, words: {}, ruleOn }).metallic; rows.push({ m3: !off.length, d, seed, target: p + d * (M.FM_WORDS.metallic.full - p), untuned: T.ftMeasure({ seed, words: { metallic: d }, ruleOn }).metallic, tuned: T.ftMeasure({ seed, words: { metallic: d }, gain: rep.gain, ruleOn }).metallic }); } } }
  save('metallic', { rows }); console.log(rows.length, 'rows');
}

if (part === 'granular') {                // the same particles as grain streams: do the old sentences still hold, and do the three granular words work
  const seeds = [1, 2, 3], base = { engine: 'granular' }, rows = [], f = v => Number.isFinite(v) ? (Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(3)) : 'n/a', pct = v => (100 * v).toFixed(0) + ' %';
  for (const r of C.FP_RULES.filter(x => x.word !== 'shape')) {
    const W = M.FM_WORDS[r.word], cl = CLAIM[r.id] || { m: W.tune, dir: 1, c: W.check, cdir: W.checkDir }, keys = [cl.m, cl.c], d = [];
    for (const seed of seeds) { const plain = measures(Object.assign({ seed, words: {} }, base), keys), alone = measures(Object.assign({ seed, words: { [r.word]: 1 }, ruleOn: only([r.id]) }, base), keys); d.push([alone[cl.m] - plain[cl.m], alone[cl.c] - plain[cl.c]]); }
    rows.push({ id: r.id, text: C.fpRuleText(r), cl, ok: d.every(x => Math.sign(x[0]) === cl.dir), okc: d.every(x => Math.sign(x[1]) === cl.cdir), mu: mean(d.map(x => x[0])), muc: mean(d.map(x => x[1])) });
    console.log(r.id, rows[rows.length - 1].ok, rows[rows.length - 1].okc);
  }
  const scale = [];
  for (const w of C.FP_WORDS.filter(w => !C.FP_FLOCK_WORDS.includes(w))) for (const dg of [0.5, 1]) {
    const W = M.FM_WORDS[w], rep = T.ftTune(Object.assign({ words: { [w]: dg }, seed: 1 }, base), { maxEvals: 60 }), errs = [[], []], chk = [];
    for (const seed of [11, 12, 13]) { const p = T.ftMeasure(Object.assign({ seed, words: {} }, base))[w], sc = Math.abs(W.full - p) || 1, tgt = p + dg * (W.full - p);
      errs[0].push(Math.abs(T.ftMeasure(Object.assign({ seed, words: { [w]: dg } }, base))[w] - tgt) / sc); errs[1].push(Math.abs(T.ftMeasure(Object.assign({ seed, words: { [w]: dg }, gain: rep.gain }, base))[w] - tgt) / sc); }
    scale.push({ w, dg, un: mean(errs[0]), tu: mean(errs[1]), evals: rep.evals, ms: rep.ms, gain: rep.free.map(id => id + ' x' + rep.gain[id].toFixed(2)).join(', '), nr: rep.notReached.length > 0 });
    console.log(w, dg, scale[scale.length - 1].un.toFixed(3), '->', scale[scale.length - 1].tu.toFixed(3));
  }
  let md = '# Granular engine: the same particles as grain streams\n\nWritten by `web/run_phase4.js granular` on ' + new Date().toISOString().slice(0, 10) + '. Offline, 48 kHz, 110 Hz, 24 particles, grain length 40 ms, 25 grains per second per particle. **Measurements only; nobody has listened to this.**\n\n';
  md += '## 1. Every rule alone, particles as grain streams\n\nSame test as section 2 of `phase4.md`: only that rule on, its word at 1, against the plain grain texture, three seeds.\n\n| Rule | Sentence | Claimed | Tuning measure | Check measure |\n| --- | --- | --- | --- | --- |\n';
  for (const r of rows) md += `| ${r.id} | ${r.text} | ${r.cl.m} ${r.cl.dir > 0 ? 'rises' : 'falls'} | ${r.ok ? 'pass' : '**FAIL**'} (${f(r.mu)}) | ${r.cl.c} ${r.cl.cdir > 0 ? 'rises' : 'falls'}: ${r.okc ? 'pass' : '**FAIL**'} (${f(r.muc)}) |\n`;
  md += `\nPassed, out of ${rows.length}: tuning measure ${rows.filter(r => r.ok).length}, check measure ${rows.filter(r => r.okc).length}.\n`;
  md += '\n## 2. Tuning, one word at a time, tested on seeds 11 to 13\n\n| Word | Degree | Error untuned | Error tuned | Strengths | Renders | Seconds | Note |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
  for (const s of scale) md += `| ${s.w} | ${s.dg} | ${pct(s.un)} | ${pct(s.tu)} | ${s.gain} | ${s.evals} | ${(s.ms / 1000).toFixed(1)} | ${s.nr ? 'target not reached' : ''} |\n`;
  md += '\n## 3. Reading these numbers\n\n- The meaning of each word at degree 1 was defined on the additive engine. A plain grain texture already has more energy between the harmonics than a fully airy additive sound, and more distance to the harmonics than a fully metallic one. For those two words the scale has no meaning here and the errors above only show that. They need their own definition for grain streams, or a definition relative to the plain sound.\n- Hollow is limited: 40 ms grains widen every partial, so the even harmonics cannot fall as far as with sines.\n- Grainy and sparse are tuned on one seed and tested on others, and the onset times of the grains differ per seed; the strengths do not carry.\n';
  fs.writeFileSync(OUT + 'phase4_granular.md', md); console.log('wrote results/phase4_granular.md');
}

if (part === 'report') {
  const f = (v, n) => Number.isFinite(v) ? (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(n === undefined ? 2 : n)) : 'n/a';
  const pct = v => Number.isFinite(v) ? (100 * v).toFixed(0) + ' %' : 'n/a';
  let md = '# Phase 4 results: strengths tuned on the fly, and the tests of the expected criticisms\n\n';
  md += 'Written by `web/run_phase4.js` on ' + new Date().toISOString().slice(0, 10) + '. Rendered offline in Node at 48 kHz, 3 seconds per sound after 0.5 seconds of settling, pitch 110 Hz and 24 particles unless stated.\n\n';
  md += '**These are measurements, not a judgement of the sound. Nobody has listened to any of this.** The measures and the meaning of each word at degree 1 are our definitions (`web/measures.js`), not a listener\'s. Fused and swarming are tuned on the state of the particles, not on the sound.\n\n';
  md += '## 1. Measures\n\n| Word | Tuning measure | Word at degree 1 means | Check measure (never seen by the tuning) | Check must |\n| --- | --- | --- | --- | --- |\n';
  for (const w of WORDS) { const W = M.FM_WORDS[w]; md += `| ${w} | ${W.tune} (${W.unit}) | ${W.full} | ${W.check} | ${W.checkDir > 0 ? 'rise' : 'fall'} |\n`; }
  try {
    const I = load('intervention'); let pa = 0, pk = 0, pt = 0, pc = 0, n = 0;
    md += '\n## 2. Intervention test: does each sentence do what it says?\n\nFor every rule, three seeds. **Alone**: only that rule switched on, its word at 1, against the plain tone. **Knock-out**: all the rules of its word on, against the same with that rule switched off. **Alone, tuned**: the rule alone with the strengths tuned for its word at 0.5, on three other seeds. A cell passes when the measure moves in the direction the sentence claims on all three seeds; the number is the mean change. The check column is the alone test read on the check measure.\n\n';
    md += '| Rule | Sentence | Claimed | Alone | Knock-out | Alone, tuned (strength) | Check measure, alone |\n| --- | --- | --- | --- | --- | --- | --- |\n';
    for (const r of I.rows) {
      const ok = (arr, j, dir) => arr.every(a => Math.sign(a[j]) === dir), mu = (arr, j) => mean(arr.map(a => a[j]));
      const a = ok(r.alone, 0, r.claim.dir), k = ok(r.knock, 0, r.claim.dir), t = ok(r.tunedAlone, 0, r.claim.dir), c = ok(r.alone, 1, r.claim.cdir);
      n++; pa += a; pk += k; pt += t; pc += c;
      md += `| ${r.id} | ${r.text} | ${r.claim.m} ${r.claim.dir > 0 ? 'rises' : 'falls'} | ${a ? 'pass' : '**FAIL**'} (${f(mu(r.alone, 0))}) | ${k ? 'pass' : '**FAIL**'} (${f(mu(r.knock, 0))}) | ${t ? 'pass' : '**FAIL**'} (${f(mu(r.tunedAlone, 0))}; x${f(r.strength)}) | ${r.claim.c} ${r.claim.cdir > 0 ? 'rises' : 'falls'}: ${c ? 'pass' : '**FAIL**'} (${f(mu(r.alone, 1), 3)}) |\n`;
    }
    md += `\nPassed, out of ${n} rules: alone ${pa}, knock-out ${pk}, alone after tuning ${pt}, check measure ${pc}.\n`;
  } catch (e) { md += '\n(intervention part not run)\n'; }
  try {
    const S = load('scale');
    md += '\n## 3. Circularity: tuned on one measure and one seed, tested on another measure and new seeds\n\nOne word at a time. Strengths tuned on seed 1; everything below is measured on seeds ' + S.seeds.join(', ') + '. Error = distance of the tuning measure from its target, as a share of the word\'s range (plain to degree 1). The check measure is reported as it came; "ordered" says whether it moves in the required direction at every step from plain to degree 1.\n\n';
    md += '| Word | Degree | Error untuned | Error tuned | Check, plain | Check, tuned | Strengths | Renders | Seconds | Note |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
    const summary = [];
    for (const w of WORDS) {
      const o = S.words[w], W = M.FM_WORDS[w]; let prev = o.plainCheck, ordered = true;
      for (const r of o.rows) { if (!(Math.sign(r.checkTuned - prev) === W.checkDir)) ordered = false; prev = r.checkTuned;
        md += `| ${w} | ${r.d} | ${pct(r.errUntuned)} | ${pct(r.errTuned)} | ${f(o.plainCheck, 3)} | ${f(r.checkTuned, 3)} | ${r.gain.map(g => g[0] + ' x' + f(g[1])).join(', ')} | ${r.evals} | ${(r.ms / 1000).toFixed(1)} | ${r.notReached.length ? 'target not reached' : ''}${r.atBound.length ? ' at bound: ' + r.atBound.join(' ') : ''} |\n`; }
      summary.push([w, mean(o.rows.map(r => r.errUntuned)), mean(o.rows.map(r => r.errTuned)), ordered, Math.sign(o.rows[o.rows.length - 1].checkTuned - o.plainCheck) === W.checkDir]);
    }
    md += '\n| Word | Mean error untuned | Mean error tuned | Check measure ordered at every step | Check moves the right way, plain to degree 1 |\n| --- | --- | --- | --- | --- |\n';
    for (const s of summary) md += `| ${s[0]} | ${pct(s[1])} | ${pct(s[2])} | ${s[3] ? 'yes' : '**no**'} | ${s[4] ? 'yes' : '**no**'} |\n`;
    md += '\n## 4. By-product of the tuning: what each rule does to each measure\n\nFrom the nudges made while tuning each word at 0.5: change of every word\'s tuning measure per doubling of the rule\'s strength, as a share of that word\'s range. Only the rules of the word being tuned are nudged. Empty = under 1 %.\n\n';
    md += '| Rule | ' + WORDS.join(' | ') + ' |\n| --- |' + WORDS.map(() => ' --- |').join('') + '\n';
    const sc = {}; for (const w of WORDS) sc[w] = Math.abs(M.FM_WORDS[w].full - S.words[w].plainTune) || 1;
    for (const w of WORDS) for (const id of Object.keys(S.sens[w].sens)) md += `| ${id} | ` + WORDS.map(v => { const x = S.sens[w].sens[id][v] / sc[v]; return Number.isFinite(x) && Math.abs(x) >= 0.01 ? (x > 0 ? '+' : '') + (100 * x).toFixed(0) + ' %' : ''; }).join(' | ') + ' |\n';
  } catch (e) { md += '\n(scale part not run)\n'; }
  try {
    const Z = load('metallic');
    md += '\n## 4a. Why metallic does not carry to new seeds\n\nMetallic is the word whose tuning does not carry to new seeds. Cause, tested: rule M3 reads the charge of each particle, and the charges are drawn from the seed, so each seed is a different instrument for that rule. Rule M3 was removed from the hand-written base on 2 December 2026 for this reason; the test below was run before the removal. With M3 switched off the same test passes. Inharmonicity in cents; strengths tuned on seed 1 only.\n\n| M3 | Degree | Seed | Target | Untuned | Tuned on seed 1 |\n| --- | --- | --- | --- | --- | --- |\n';
    for (const r of Z.rows) md += `| ${r.m3 ? 'on' : 'off'} | ${r.d} | ${r.seed}${r.seed === 1 ? ' (tuning seed)' : ''} | ${f(r.target)} | ${f(r.untuned)} | ${f(r.tuned)} |\n`;
  } catch (e) {}
  try {
    const X = load('transfer');
    md += '\n## 5. Other pitches and particle counts (word at 0.5, new seed)\n\n"Carried": the strengths tuned at 110 Hz with 24 particles, used unchanged. "Retuned": tuned again at the new pitch or count, on seed 1, tested on seed ' + X.seed + '.\n\n| Word | Pitch | Particles | Error untuned | Error carried | Error retuned | Check moves the right way | Note |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
    for (const w of WORDS) if (X.words[w]) for (const r of X.words[w]) md += `| ${w} | ${r.pitch} | ${r.particles} | ${pct(r.errUntuned)} | ${pct(r.errCarried)} | ${pct(r.errRetuned)} | ${r.checkOk ? 'yes' : '**no**'} | ${r.notReached.length ? 'target not reached' : ''} |\n`;
  } catch (e) { md += '\n(transfer part not run)\n'; }
  try {
    const P = load('phrases');
    md += '\n## 6. Several words at once\n\nTuned on seed 1 (at most 120 renders), measured on seeds 11 to 13. Error as a share of each word\'s range.\n\n| Phrase | Word | Target | Untuned | Tuned | Error untuned | Error tuned | Renders | Seconds |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
    for (const r of P.rows) for (const w of r.asked) md += `| ${Object.entries(r.words).map(e => e[0] + ' ' + e[1]).join(', ')} | ${w} | ${f(r.target[w])} | ${f(r.test.untuned[w])} | ${f(r.test.tuned[w])} | ${pct(Math.abs(r.test.untuned[w] - r.target[w]) / r.scale[w])} | ${pct(Math.abs(r.test.tuned[w] - r.target[w]) / r.scale[w])} | ${r.evals} | ${(r.ms / 1000).toFixed(1)} |\n`;
    md += '\nStrengths found:\n\n'; for (const r of P.rows) md += '- ' + Object.entries(r.words).map(e => e[0] + ' ' + e[1]).join(', ') + ': ' + r.gain.map(g => g[0] + ' x' + f(g[1])).join(', ') + (r.notReached.length ? '. Not reached: ' + r.notReached.join(', ') : '') + '\n';
  } catch (e) { md += '\n(phrases part not run)\n'; }
  try {
    const B = load('band');
    md += '\n## 7. Noise band per particle ("narrow sound")\n\nAiry at 1, seed 11. Strength 1 and strength 4 (the upper bound).\n\n| Pitch | Rules on | Strength | Flatness (dB) | Energy between the harmonics | Harmonic to noise (dB) |\n| --- | --- | --- | --- | --- | --- |\n';
    for (const r of B.rows) md += `| ${r.pitch} | ${r.name} | ${r.g} | ${f(r.m.flatnessDb)} | ${pct(r.m.noiseShare)} | ${f(r.m.hnrDb)} |\n`;
  } catch (e) { md += '\n(band part not run)\n'; }
  fs.writeFileSync(OUT + 'phase4.md', md); console.log('wrote results/phase4.md', md.length, 'chars', (md.match(/—/g) || []).length, 'em dashes');
}
