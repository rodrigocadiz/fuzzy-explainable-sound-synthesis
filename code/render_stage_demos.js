// Fuzzy Particles: sounds to listen to for "a course in time asked with a sentence".
//   node render_stage_demos.js     writes ../audio/stages/*.wav and ../audio/stages/index.html
// Needs results/stages_<id>.json (node run_stages.js run <i>) for the tuned strengths. Seed 11, not the tuning seed.
// The one question for the ear: is what the sentence says heard? The pictures only say what was measured.
const C = require('./core.js'), M = require('./measures.js'), T = require('./tune.js'), L = require('./llm.js'), fs = require('fs'), R = __dirname + '/results/', OUT = __dirname + '/../audio/stages/';
fs.mkdirSync(OUT, { recursive: true });
function wav(name, o) { const Lc = o.L, Rc = o.R, SR = o.sr; let pk = 1e-9; for (let i = 0; i < Lc.length; i++) pk = Math.max(pk, Math.abs(Lc[i]), Math.abs(Rc[i])); const g = 0.89 / pk, n = Lc.length, b = Buffer.alloc(44 + 4 * n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 4 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(4 * n, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(32767 * g * Lc[i]), 44 + 4 * i); b.writeInt16LE(Math.round(32767 * g * Rc[i]), 46 + 4 * i); } fs.writeFileSync(OUT + name, b); }
const COL = ['#5aa9e6', '#f2a65a', '#6fcf97', '#e07a7a', '#c9a0f5', '#e8c07a'];
const IDS = ['r1', 'r2', 's16', 's17', 'r3', 's07', 's08', 'r4'];
let html = `<!doctype html><meta charset="utf-8"><title>Fuzzy Particles: a course in time asked with a sentence</title><style>body{background:#0b0f12;color:#dfe7ea;font:15px/1.5 system-ui,sans-serif;max-width:960px;margin:24px auto;padding:0 16px}h1{font-size:22px}h2{font-size:17px;margin:38px 0 6px}audio{width:100%;margin:8px 0}svg{width:100%;height:auto;border-radius:6px}li{margin:3px 0;color:#b9c6cc}p,td,th{color:#b9c6cc}table{border-collapse:collapse;margin:6px 0}td,th{border:1px solid #2a343b;padding:3px 9px;text-align:left;font-size:14px}code{color:#e8c07a}.w{color:#e07a7a}</style>
<h1>A course in time asked with a sentence</h1>
<p>One question for the ear: <b>is what the sentence says heard?</b> Not whether it is liked.</p>
<p>For each sound: the sentence; the plan read from it (no language model was used: the plan is cut at words such as "then", "becomes", "después"); the sound; what was measured. In the picture, a dashed line is what the plan asks of a word and the solid line of the same colour is what was measured, both as a share of the word's range; the grey line at the bottom is the level. Vertical lines are the boundaries between stages. Under it, the rules that were firing most in each stage, as sentences.</p>`;
for (const id of IDS) {
  if (!fs.existsSync(R + 'stages_' + id + '.json')) continue;
  const o = JSON.parse(fs.readFileSync(R + 'stages_' + id + '.json', 'utf8')); if (!o.plan) continue;
  const plan = o.plan, P = L.flPlanRules(plan), gain = {}; for (const r of P.rules) if (r.stage && r.word !== 'shape') gain[r.id] = o.tune.strengths[r.word + '@' + r.stage] || 1;
  const res = T.ftStages({ seed: 11, rules: P.rules, words: P.words, gain }, plan, { keep: true }), snd = res.sound, tr = snd.trace, Td = plan.duration, sets = C.fpStageSets(P.stages);
  wav(id + '.wav', snd);
  const used = Object.keys(res.stages[0].words), W = 900, H = 250, x = t => 50 + (W - 60) * t / Td, y = v => H - 34 - (H - 60) * Math.max(-0.15, Math.min(1.25, v));
  let s = `<svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="asked against measured"><rect width="${W}" height="${H + 20}" fill="#11161a"/>`;
  for (const v of [0, 1]) s += `<line x1="50" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#2a343b"/><text x="6" y="${y(v) + 4}" fill="#9fb0ba" font-size="11">${v ? 'full' : 'none'}</text>`;
  sets.forEach((q, k) => { if (k) s += `<line x1="${x(q.a * Td)}" x2="${x(q.a * Td)}" y1="14" y2="${H - 8}" stroke="#3a474f" stroke-dasharray="2 4"/>`; s += `<text x="${x(0.5 * (q.a + q.b) * Td)}" y="12" fill="#dfe7ea" font-size="11" text-anchor="middle">${k + 1}. ${plan.stages[k].name}</text>`; });
  const nW = 28, win = Math.max(1, Td / 16);
  used.forEach((w, wi) => { const Wd = M.FM_WORDS[w], flock = C.FP_FLOCK_WORDS.includes(w), zero = flock && w !== 'gathered' ? 0 : res.plain[w], range = res.stages[0].words[w].range, col = COL[wi % COL.length];
    let pa = '', pm = '';
    for (let k = 0; k <= 100; k++) { const t = k / 100; let v = 0; sets.forEach((q, i) => { v += C.fpStageMu(q, t) * (res.stages[i].words[w].target - zero) / range; }); pa += (k ? 'L' : 'M') + x(t * Td).toFixed(1) + ' ' + y(v).toFixed(1); }
    for (let k = 0; k < nW; k++) { const tc = (k + 0.5) * Td / nW, t0 = Math.max(0, tc - win / 2), t1 = Math.min(Td, tc + win / 2), a = Math.floor(t0 * snd.sr), b = Math.floor(t1 * snd.sr), idx = []; for (let i = 0; i < tr.t.length; i++) if (tr.t[i] >= t0 && tr.t[i] < t1) idx.push(i);
      const pick = arr => idx.map(i => arr[i]), sub = { t: pick(tr.t), f: pick(tr.f), a: pick(tr.a), c: pick(tr.c), fire: pick(tr.fire), band: pick(tr.band), grain: null, vx: pick(tr.vx), vy: pick(tr.vy), x: pick(tr.x), psi: pick(tr.psi), cruise: tr.cruise, radius: tr.radius, rate: tr.rate };
      const g = M.FM[Wd.tune](M.fmAnalyse({ L: snd.L.subarray(a, b), R: snd.R.subarray(a, b), sr: snd.sr, pitch: snd.pitch, trace: sub })); if (!Number.isFinite(g)) continue; pm += (pm ? 'L' : 'M') + x(tc).toFixed(1) + ' ' + y((g - zero) / range).toFixed(1); }
    s += `<path d="${pa}" fill="none" stroke="${col}" stroke-width="1.3" stroke-dasharray="6 4" opacity="0.9"/><path d="${pm}" fill="none" stroke="${col}" stroke-width="2"/><text x="${60 + wi * 110}" y="${H + 14}" fill="${col}" font-size="12">${w}</text>`; });
  let pl = ''; const hop = Math.floor(snd.sr / 10); for (let k = 0; (k + 1) * hop <= snd.L.length; k++) { let e = 0; for (let i = k * hop; i < (k + 1) * hop; i++) e += snd.L[i] * snd.L[i] + snd.R[i] * snd.R[i]; const db = 10 * Math.log10(e / (2 * hop) + 1e-12); pl += (k ? 'L' : 'M') + x((k + 0.5) / 10).toFixed(1) + ' ' + (H - 8 - 24 * Math.max(0, Math.min(1, (db + 70) / 60))).toFixed(1); }
  s += `<path d="${pl}" fill="none" stroke="#8a9390" stroke-width="1.2"/><text x="6" y="${H - 12}" fill="#8a9390" font-size="11">level</text>`;
  for (let t = 0; t <= Td; t += Td > 20 ? 8 : 2) s += `<text x="${x(t)}" y="${H + 14}" fill="#9fb0ba" font-size="11" text-anchor="middle" dx="${W - 250 > 0 ? 0 : 0}">${t ? '' : ''}</text>`;
  s += `<text x="${W - 12}" y="${H + 14}" fill="#9fb0ba" font-size="11" text-anchor="end">${Td} s</text></svg>`;
  // the trace in sentences
  let li = ''; res.stages.forEach((st, k) => { const m = new Float64Array(P.rules.length); let c = 0; for (let i = 0; i < tr.t.length; i++) if (tr.t[i] >= st.t0 && tr.t[i] < st.t1) { for (let j = 0; j < m.length; j++) m[j] += tr.fire[i][j]; c++; }
    const top = Array.from(m, (v, j) => ({ v: v / Math.max(1, c), j })).filter(q => q.v > 0.02).sort((a, b) => b.v - a.v).slice(0, 3).map(q => '<code>' + P.rules[q.j].id + '</code> ' + C.fpRuleText(P.rules[q.j], P.names) + ' (firing ' + q.v.toFixed(2) + ')');
    li += `<li><b>Stage ${k + 1}, ${st.name}</b> (${st.t0.toFixed(1)} to ${st.t1.toFixed(1)} s): ${Object.keys(st.words).map(w => w + ' asked ' + st.words[w].asked + ', measured ' + (+st.words[w].got).toFixed(2) + ' against a target of ' + st.words[w].target.toFixed(2)).join('; ')}.${top.length ? '<br>' + top.join('<br>') : ' No rule is firing.'}</li>`; });
  html += `<h2>${id}: "${o.say}"</h2><table><tr><th>Stage</th><th>Share</th><th>Words</th><th>Level</th><th>Reached</th></tr>${plan.stages.map((st, k) => `<tr><td>${k + 1}. ${st.name}</td><td>${Math.round(100 * st.share)} % (${(st.share * Td).toFixed(1)} s)</td><td>${Object.keys(st.words).map(w => w + ' ' + st.words[w]).join(', ') || 'none'}</td><td>${st.loud}</td><td>${k ? st.arrive + 'ly'.replace('gradually', '') : 'from the start'}</td></tr>`).join('')}</table>
<p>${plan.engine}, ${Td} s. Measured on this sound: error ${(100 * res.err).toFixed(0)} % of the words' ranges; changes between stages in the asked direction ${res.order.ok} of ${res.order.n}; on the check measure ${res.check.ok} of ${res.check.n}${res.level.n ? '; silent stage ' + res.level.list.map(q => q.under.toFixed(0) + ' dB under the loudest').join(', ') : ''}.</p>${o.warnings.map(w => '<p class="w">The system warns: ' + w + '</p>').join('')}<audio controls preload="none" src="${id}.wav"></audio>${s}<ul>${li}</ul>`;
  console.log(id, 'err', res.err.toFixed(2), 'order', res.order.ok + '/' + res.order.n);
}
fs.writeFileSync(OUT + 'index.html', html.replace(/abruptly|gradually/g, m => m)); console.log('written');
