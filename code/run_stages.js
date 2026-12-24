// Fuzzy Particles: a course in time asked with a sentence (2 Dec 2026).
//   node run_stages.js run <i>     sentence i: plan (read with no model), rules compiled from the plan, measured against the plan
//   node run_stages.js report      results/stages.md
// What is tested is the SOUND against the PLAN. Whether the plan says what the sentence says is read by a person:
// the report prints every plan. Tuned on seed 1; measured on seeds 11, 12, 13.
const C = require('./core.js'), T = require('./tune.js'), L = require('./llm.js'), B = require('./bench.js'), fs = require('fs'), R = __dirname + '/results/';
const SENT = B.FB_SENTENCES.filter(s => s.course).map(s => ({ id: s.id, say: s.say })).concat([
  { id: 'r1', say: 'I want a sound that starts chaotic, then calms down and then simply disappears' },
  { id: 'r2', say: 'quiero un sonido que comience caótico, después se calme y después simplemente desaparezca' },
  { id: 'r3', say: 'a calm flock that suddenly becomes chaotic' },
  { id: 'r4', say: 'hollow at first, then metallic, then a turbulent cloud, then the partials settle into a flock, and finally it fades out' }
]);
const mean = a => { const b = a.filter(Number.isFinite); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : NaN; };
const slim = r => ({ err: r.err, order: { ok: r.order.ok, n: r.order.n, list: r.order.list }, check: { ok: r.check.ok, n: r.check.n }, level: r.level, stages: r.stages.map(s => ({ name: s.name, t0: s.t0, t1: s.t1, levelDb: s.levelDb, loud: s.loud, words: s.words })) });
if (process.argv[2] === 'run') {
  const s = SENT[+process.argv[3]], plan = L.flPlanRead(s.say), out = { id: s.id, say: s.say, plan };
  if (plan) {
    const P = L.flPlanRules(plan), cfg = seed => ({ seed, rules: P.rules, words: P.words });
    out.planText = L.flPlanText(plan); out.warnings = L.flPlanWarnings(plan); out.rules = P.rules.map(r => r.id + ' ' + C.fpRuleText(r, P.names));
    // the same words with the hand-written rules and no plan: nothing reads the stages, so nothing can change
    const flatW = {}; for (const x of plan.stages) for (const w in x.words) flatW[w] = Math.max(flatW[w] || 0, x.words[w]);
    const t0 = Date.now(), tune = T.ftTuneStages(cfg(1), plan, { maxEvals: 30 });
    out.tune = { evals: tune.evals, seconds: (Date.now() - t0) / 1000, strengths: tune.strengths, before: tune.before.err, after: tune.after.err };
    out.seeds = [11, 12, 13].map(seed => ({ seed, flat: slim(T.ftStages({ seed, words: flatW }, plan)), untuned: slim(T.ftStages(cfg(seed), plan)), tuned: slim(T.ftStages(Object.assign(cfg(seed), { gain: tune.gain }), plan)) }));
    const q = k => out.seeds.map(x => x[k]); console.log(s.id, 'stages', plan.stages.length, 'err flat', mean(q('flat').map(r => r.err)).toFixed(2), 'plan', mean(q('untuned').map(r => r.err)).toFixed(2), 'tuned', mean(q('tuned').map(r => r.err)).toFixed(2), 'order', q('flat').reduce((a, r) => a + r.order.ok, 0) + ' / ' + q('untuned').reduce((a, r) => a + r.order.ok, 0) + ' / ' + q('tuned').reduce((a, r) => a + r.order.ok, 0), 'of', q('tuned').reduce((a, r) => a + r.order.n, 0), 'evals', tune.evals, out.tune.seconds.toFixed(0) + ' s');
  } else console.log(s.id, 'no plan');
  fs.writeFileSync(R + 'stages_' + s.id + '.json', JSON.stringify(out));
} else {
  const pct = v => Number.isFinite(v) ? (100 * v).toFixed(0) + ' %' : 'n/a', all = SENT.map(s => fs.existsSync(R + 'stages_' + s.id + '.json') ? JSON.parse(fs.readFileSync(R + 'stages_' + s.id + '.json', 'utf8')) : null).filter(Boolean), ok = all.filter(o => o.plan);
  const sum = (o, k, f) => o.seeds.reduce((a, x) => a + f(x[k]), 0);
  let md = '# A course in time asked with a sentence: results\n\nWritten by `node run_stages.js report`. ' + all.length + ' sentences. The plan is read from the sentence with no language model (`flPlanRead`), the rules are the hand-written rules of each word with the stage as one more condition (`flPlanRules`), and the sound is measured against the plan (`ftStages`). Strengths tuned on seed 1; everything below is on seeds 11, 12 and 13.\n\n**These are measurements of the sound against the plan. Whether each plan says what its sentence says is for a person to read; the plans are printed below. Nobody has listened. The sentences were written by the implementing agent, except r1 and r2, which are Rodrigo\'s.**\n\n';
  md += '- **Flat**: the same words with the hand-written rules and no plan (what the system did before).\n- **Error**: distance of each word from what the plan asks in each stage, as a share of the word\'s range, mean over stages and words.\n- **Order**: where the plan changes a word by a quarter or more from one stage to the next, the tuning measure moves the same way by a tenth of the range or more.\n- **Check**: the same direction on the check measure, which the tuning never sees.\n- **Level**: silent stages at least 30 dB under the loudest stage.\n\n';
  md += '| Sentence | Stages | Error flat | Error plan | Error plan, tuned | Order flat | Order plan | Order tuned | Check tuned | Level tuned |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
  const tot = { n: 0, f: 0, u: 0, t: 0, c: 0, cn: 0 };
  for (const o of all) { if (!o.plan) { md += '| ' + o.id + ' "' + o.say + '" | no plan read | | | | | | | | |\n'; continue; }
    const n = sum(o, 'tuned', r => r.order.n), f = sum(o, 'flat', r => r.order.ok), u = sum(o, 'untuned', r => r.order.ok), t = sum(o, 'tuned', r => r.order.ok), c = sum(o, 'tuned', r => r.check.ok), cn = sum(o, 'tuned', r => r.check.n); tot.n += n; tot.f += f; tot.u += u; tot.t += t; tot.c += c; tot.cn += cn;
    md += '| ' + o.id + ' "' + o.say + '" | ' + o.plan.stages.length + ' | ' + pct(mean(o.seeds.map(x => x.flat.err))) + ' | ' + pct(mean(o.seeds.map(x => x.untuned.err))) + ' | ' + pct(mean(o.seeds.map(x => x.tuned.err))) + ' | ' + f + ' of ' + n + ' | ' + u + ' of ' + n + ' | ' + t + ' of ' + n + ' | ' + c + ' of ' + cn + ' | ' + (sum(o, 'tuned', r => r.level.n) ? sum(o, 'tuned', r => r.level.ok) + ' of ' + sum(o, 'tuned', r => r.level.n) : 'none asked') + ' |\n'; }
  md += '| **all** | | ' + pct(mean(ok.map(o => mean(o.seeds.map(x => x.flat.err))))) + ' | ' + pct(mean(ok.map(o => mean(o.seeds.map(x => x.untuned.err))))) + ' | ' + pct(mean(ok.map(o => mean(o.seeds.map(x => x.tuned.err))))) + ' | ' + tot.f + ' of ' + tot.n + ' | ' + tot.u + ' of ' + tot.n + ' | ' + tot.t + ' of ' + tot.n + ' | ' + tot.c + ' of ' + tot.cn + ' | |\n';
  md += '\n## The plans, and where the sound missed them\n';
  for (const o of ok) { md += '\n### ' + o.id + ': "' + o.say + '"\n\n' + o.plan.engine + ', ' + o.plan.duration + ' s. Tuning: ' + o.tune.evals + ' renders, ' + o.tune.seconds.toFixed(0) + ' s; strengths ' + Object.entries(o.tune.strengths).map(e => e[0] + ' x' + e[1].toFixed(2)).join(', ') + '.\n\n```\n' + o.planText + '\n```\n' + (o.warnings.length ? '\nWarnings given by the system: ' + o.warnings.join(' ') + '\n' : '');
    md += '\n| Stage | Word | Asked | Target | Measured (seeds 11, 12, 13), tuned | Error |\n| --- | --- | --- | --- | --- | --- |\n';
    o.seeds[0].tuned.stages.forEach((st, k) => { for (const w in st.words) md += '| ' + (k + 1) + ' ' + st.name + (st.loud === 'silent' ? ' (silent, ' + o.seeds.map(x => (Math.max(...x.tuned.stages.map(q => q.levelDb)) - x.tuned.stages[k].levelDb).toFixed(0)).join(', ') + ' dB under)' : '') + ' | ' + w + ' | ' + st.words[w].asked + ' | ' + st.words[w].target.toFixed(2) + ' | ' + o.seeds.map(x => (+x.tuned.stages[k].words[w].got).toFixed(2)).join(', ') + ' | ' + (st.loud === 'silent' ? 'not counted' : pct(mean(o.seeds.map(x => x.tuned.stages[k].words[w].err)))) + ' |\n'; });
    const bad = []; for (const x of o.seeds) for (const q of x.tuned.order.list) if (!q.ok) bad.push('seed ' + x.seed + ': ' + q.word + ' from stage ' + q.from + ' to ' + q.to + ' was asked to ' + (q.asked > 0 ? 'rise' : 'fall') + ' and moved ' + (100 * q.moved).toFixed(0) + ' % of its range');
    if (bad.length) md += '\nOrder not met: ' + bad.join('; ') + '.\n'; }
  fs.writeFileSync(R + 'stages.md', md); console.log(md.split('\n## The plans')[0]);
}
