// Concatenates apexrun-src/*.js and inlines the result into index.html (between the APEX RUN markers). Usage: node build-run.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'apexrun-src');
const src = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const a = html.indexOf('/* APEX RUN (inline copy'); const b = html.lastIndexOf('</script>');
if (a < 0) throw new Error('inline marker not found');
html = html.slice(0, a) + '/* APEX RUN (inline copy of apexrun-src, so it works without loading an extra file) */\n' + src + '\n' + html.slice(b);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('game', src.length, 'bytes inlined into index.html');
