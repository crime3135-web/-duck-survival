// Проверка синтаксиса всех JS-модулей и существования импортов
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const root = path.join(__dirname, '..', 'www', 'js');
let bad = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'lib') walk(p); continue; }
    if (!p.endsWith('.js')) continue;
    const src = fs.readFileSync(p, 'utf8');
    const tmp = path.join(os.tmpdir(), 'chk_' + Date.now() + Math.random() + '.mjs');
    fs.writeFileSync(tmp, src);
    try { cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
    catch (err) { bad++; console.error('СИНТАКСИС:', p, String(err.stderr).split('\n').slice(0, 4).join('\n')); }
    fs.unlinkSync(tmp);
    for (const m of src.matchAll(/from\s+'(\.[^']+)'/g)) {
      if (!fs.existsSync(path.resolve(path.dirname(p), m[1]))) { bad++; console.error('ИМПОРТ не найден:', p, '->', m[1]); }
    }
  }
})(root);
console.log(bad ? `Ошибок: ${bad}` : 'OK: синтаксис и импорты в порядке');
process.exit(bad ? 1 : 0);
