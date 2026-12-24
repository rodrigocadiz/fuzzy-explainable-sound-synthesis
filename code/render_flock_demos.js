// Fuzzy Particles: sounds to listen to for the collective rules, each with its picture and its trace in words.
//   node render_flock_demos.js      writes ../audio/flock/*.wav and ../audio/flock/index.html
// The pictures and sentences describe the state of the particles. Whether the difference is heard is for the ear.
const C = require('./core.js'), L = require('./llm.js'), fs = require('fs'), OUT = __dirname + '/../audio/flock/';
fs.mkdirSync(OUT, { recursive: true });
const SR = 48000;
function wav(name, Lc, Rc) {
  let pk = 1e-9; for (let i = 0; i < Lc.length; i++) pk = Math.max(pk, Math.abs(Lc[i]), Math.abs(Rc[i]));
  const g = 0.89 / pk, n = Lc.length, b = Buffer.alloc(44 + 4 * n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 4 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(4 * n, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(32767 * g * Lc[i]), 44 + 4 * i); b.writeInt16LE(Math.round(32767 * g * Rc[i]), 46 + 4 * i); }
  fs.writeFileSync(OUT + name, b);
}
// one demo: cfg, seconds, and an optional function of time that sets word degrees while the sound runs
function demo(d) {
  const e = new C.WordParticles(SR, d.seed || 1);
  for (const k in (d.cfg || {})) if (k !== 'rules') e.p[k] = d.cfg[k];
  if (d.cfg && d.cfg.rules) e.setRules(d.cfg.rules);
  e.init(); Object.assign(e.words, d.words || {});
  const tr = e.startTrace(8), B = 128, nb = Math.round(d.seconds * SR / B), Lc = new Float32Array(nb * B), Rc = new Float32Array(nb * B), bl = new Float32Array(B), br = new Float32Array(B), sched = [];
  for (let i = 0; i < nb; i++) { const t = i * B / SR; if (d.at) { const w = d.at(t); Object.assign(e.words, w); if (i % 375 === 0) sched.push({ t, w }); } e.render(bl, br); Lc.set(bl, i * B); Rc.set(br, i * B); }
  wav(d.file, Lc, Rc);
  return { tr, e, sched };
}
function picture(d, r) {          // particles over time (pitch up, colour = left to right), the polarization under it
  const tr = r.tr, T = tr.f.length, W = 900, H = 300, H2 = 70, x = k => 50 + (W - 60) * k / (T - 1), y = f => H - 10 - (H - 20) * Math.log(Math.max(40, Math.min(8000, f)) / 40) / Math.log(200);
  let s = `<svg viewBox="0 0 ${W} ${H + H2 + 24}" role="img" aria-label="particles over time"><rect width="${W}" height="${H + H2 + 24}" fill="#11161a"/>`;
  for (const f of [100, 1000]) s += `<line x1="50" x2="${W - 10}" y1="${y(f)}" y2="${y(f)}" stroke="#2a343b"/><text x="6" y="${y(f) + 4}" fill="#9fb0ba" font-size="11">${f} Hz</text>`;
  const N = tr.f[0].length, step = Math.max(1, Math.floor(T / 450));
  for (let i = 0; i < N; i++) { let p = '', pen = false, last = 0;
    for (let k = 0; k < T; k += step) { const f = tr.f[k][i], a = tr.a[k][i]; if (!(f > 40) || a < 1e-4 || (pen && Math.abs(Math.log2(f / last)) > 0.7)) { pen = false; last = f; continue; } p += (pen ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(f).toFixed(1); pen = true; last = f; }
    const c = tr.c[Math.floor(T / 2)][i], col = c < 0 ? '#5aa9e6' : '#f2a65a'; s += `<path d="${p}" fill="none" stroke="${col}" stroke-width="1" opacity="0.75"/>`; }
  s += `<line x1="50" x2="${W - 10}" y1="${H + H2}" y2="${H + H2}" stroke="#2a343b"/><text x="6" y="${H + 14}" fill="#9fb0ba" font-size="11">order 1</text><text x="6" y="${H + H2}" fill="#9fb0ba" font-size="11">0</text>`;
  let p = ''; for (let k = 0; k < T; k += step) p += (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + (H + H2 - (H2 - 8) * tr.psi[k]).toFixed(1);
  s += `<path d="${p}" fill="none" stroke="#e8c07a" stroke-width="1.6"/>`;
  for (let t = 0; t <= d.seconds; t += d.seconds > 30 ? 10 : 5) s += `<text x="${x(Math.min(T - 1, Math.round(t * tr.rate)))}" y="${H + H2 + 16}" fill="#9fb0ba" font-size="11" text-anchor="middle">${t} s</text>`;
  return s + '</svg>';
}
function sentences(d, r) {        // the trace in words: which rules were firing in each part of the sound, and what the cloud was doing
  const tr = r.tr, T = tr.f.length, parts = 4, out = [];
  for (let q = 0; q < parts; q++) { const k0 = Math.floor(q * T / parts), k1 = Math.floor((q + 1) * T / parts), m = new Float64Array(r.e.rules.length); let ps = 0;
    for (let k = k0; k < k1; k++) { for (let j = 0; j < m.length; j++) m[j] += tr.fire[k][j] / (k1 - k0); ps += tr.psi[k] / (k1 - k0); }
    const top = Array.from(m, (v, j) => ({ v, j })).filter(o => o.v > 0.02).sort((a, b) => b.v - a.v).slice(0, 3).map(o => r.e.rules[o.j].id + ' (' + C.fpRuleText(r.e.rules[o.j]).replace(/^IF you want \w+ AND /, 'IF ').replace(/^IF you want \w+ THEN/, 'ALWAYS:') + ') at ' + o.v.toFixed(2));
    out.push(`<li><b>${(k0 / tr.rate).toFixed(0)} to ${(k1 / tr.rate).toFixed(0)} s.</b> Order ${ps.toFixed(2)}. ${top.length ? 'Firing most: ' + top.join('; ') + '.' : 'No rule is firing.'}</li>`); }
  return '<ul>' + out.join('') + '</ul>';
}
const sent = L.flParse(L.flExampleAnswer(L.FL_EXAMPLES.find(e => /falls apart/.test(e.say))));
const tri = (t, a, b, c) => Math.max(0, Math.min((t - a) / (b - a), (c - t) / (c - b)));
const DEMOS = [
  { file: '01_plain.wav', title: '1. Plain tone, no word', note: 'Reference: the 24 partials at rest.', words: {}, seconds: 8 },
  { file: '02_no_order.wav', title: '2. Drifting: movement without order', note: 'Every particle travels in its own direction. Rule L1 is not in force.', words: { drifting: 1 }, seconds: 30 },
  { file: '03_order_forms.wav', title: '3. Aligned: order forms by itself', note: 'Same start as 2, but each particle also takes the direction of its near neighbours. No rule names a direction or says "move together".', words: { aligned: 1 }, seconds: 45 },
  { file: '04_transition.wav', title: '4. The transition, both ways', note: 'Aligned stays at 1. Agitated rises from 0 to 1 between 20 and 45 s and falls back to 0 between 45 and 70 s.', words: { aligned: 1 }, at: t => ({ agitated: tri(t, 20, 45, 70) }), seconds: 100 },
  { file: '05_clusters.wav', title: '5. Aligned and gathered', note: 'The particles also move toward the particles around them. This combination is the one that is sensitive to its starting state (see results/flock.md).', words: { aligned: 1, gathered: 0.5 }, seconds: 45 },
  { file: '06_transition_granular.wav', title: '6. The transition of 4, with each particle a stream of grains', note: 'Same rules, same schedule; only the way a particle sounds changes.', cfg: { engine: 'granular' }, words: { aligned: 1 }, at: t => ({ agitated: tri(t, 20, 45, 70) }), seconds: 100 },
  { file: '07_sentence.wav', title: '7. A finite sound from written rules: "it begins as an ordered flock and slowly falls apart into disorder"', note: 'The rules are one of the worked examples (written by the implementing agent, not by a language model). 32 s.', cfg: { mode: 'finite', timeSpan: 32, rules: sent.rules }, words: sent.words, seconds: 32.5, rulesText: sent.rules.map(r => C.fpRuleText(r)) }
];
let html = `<!doctype html><meta charset="utf-8"><title>Fuzzy Particles: collective rules, listening</title><style>body{background:#0b0f12;color:#dfe7ea;font:15px/1.5 system-ui,sans-serif;max-width:960px;margin:24px auto;padding:0 16px}h1{font-size:22px}h2{font-size:17px;margin:34px 0 6px}audio{width:100%;margin:8px 0}svg{width:100%;height:auto;border-radius:6px}li{margin:3px 0;color:#b9c6cc}p{color:#b9c6cc}code{color:#e8c07a}</style>
<h1>Collective rules: listen before reading</h1>
<p>Pictures: every line is one particle, pitch upward, time to the right; blue particles sit left of centre in the stereo field and orange ones right of centre. The yellow curve is the polarization (1: all particles move in one direction). The sentences under each picture are read from the firing of the rules. Hand-written rule base: ${C.FP_RULES.filter(r => C.FP_FLOCK_RULES.includes(r.id)).map(r => '<br><code>' + r.id + '</code> ' + C.fpRuleText(r)).join('')}</p>`;
for (const d of DEMOS) { const r = demo(d); console.log(d.file, 'order at end', r.e.order().toFixed(2));
  html += `<h2>${d.title}</h2><p>${d.note} Words: ${Object.keys(d.words).filter(w => d.words[w] > 0).map(w => w + ' ' + d.words[w]).join(', ') || 'none'}.</p>${d.rulesText ? '<p>' + d.rulesText.map(t => '<code>' + t + '</code>').join('<br>') + '</p>' : ''}<audio controls preload="none" src="${d.file}"></audio>${picture(d, r)}${sentences(d, r)}`; }
fs.writeFileSync(OUT + 'index.html', html); console.log('written', OUT);
