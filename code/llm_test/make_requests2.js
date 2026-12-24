// Request files for the second sentence set (sentences2.js), same three conditions and settings as make_requests.js.
const fs = require('fs'), L = require('../llm.js'), P = require('./plan_prompt.js'), { FB2_SENTENCES } = require('./sentences2.js');
const dir = __dirname + '/requests2/'; fs.mkdirSync(dir, { recursive: true });
const opts = { temperature: 0, seed: 1, num_ctx: 8192, num_predict: 1500 };
for (const s of FB2_SENTENCES) { const w = (c, messages, format) => fs.writeFileSync(dir + c + '_' + s.id + '.json', JSON.stringify({ model: '__MODEL__', stream: false, options: opts, format, messages }));
  w('A', L.flMessages(s.say), L.flSchema()); w('B', P.ppMessages(s.say, true), P.ppSchema()); w('C', P.ppMessages(s.say, false), P.ppSchema()); }
console.log(fs.readdirSync(dir).length, 'request files');
