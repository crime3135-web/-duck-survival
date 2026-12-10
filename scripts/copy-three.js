// Копирует Three.js из node_modules в www/js/lib/three (нужно перед запуском и сборкой)
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'node_modules', 'three', 'build');
const dst = path.join(__dirname, '..', 'www', 'js', 'lib', 'three');
if (!fs.existsSync(src)) { console.error('Нет node_modules/three. Сначала выполните: npm install'); process.exit(1); }
fs.mkdirSync(dst, { recursive: true });
for (const f of fs.readdirSync(src)) if (/^three.*\.js$/.test(f) && !f.endsWith('.min.js') && !f.includes('cjs')) fs.copyFileSync(path.join(src, f), path.join(dst, f));
console.log('Three.js скопирован в', dst);
