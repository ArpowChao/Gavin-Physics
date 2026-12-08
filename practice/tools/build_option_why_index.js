// 產生 electromag/data/option-why-index.js：各節觀念題（節 → 概念 → 第幾題）對應的題庫題號，
// 讓電磁學網站可以直接取用 option-why.js 的「每個選項為什麼對／錯」。
// 題目或題幹改動後重跑：node practice/tools/build_option_why_index.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const { itemKey } = require('../item-key.js');
const reg = require('./id-registry.json');
const run = f => new Function('window', 'EM', fs.readFileSync(path.join(ROOT, 'electromag/data', f), 'utf8') + '\n;return window.EM || EM;');
const win = {}; let EM = run('course.js')(win, undefined); EM = run('concept-practice.js')(win, EM) || EM;
const out = {}; let n = 0;
Object.keys(EM.conceptPractice).forEach(sid => {
  out[sid] = EM.conceptPractice[sid].map(topic => topic.map(q => { const id = reg.ids[itemKey('em', sid, q.stem)] || 0; if (id) n++; return id; }));
});
fs.writeFileSync(path.join(ROOT, 'electromag/data/option-why-index.js'),
  '// 自動產生（practice/tools/build_option_why_index.js）：節 → 概念 → 題 的題庫題號\n' +
  '(function (root) { root.EM = root.EM || {}; root.EM.optionWhyIndex = ' + JSON.stringify(out) + '; })(typeof window !== "undefined" ? window : globalThis);\n');
console.log('對應到題號', n, '題');
