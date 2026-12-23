// Puts the page together: src/ + data/ + the font become one file, build/assets/index.html.
const fs = require('fs'), path = require('path');
const at = (...p) => path.join(__dirname, ...p), read = (f) => fs.readFileSync(at(f), 'utf8');

const core = read('src/core.js'), ui = read('src/ui.js');
new Function(core + ui); // stops the build on a broken script

const font = fs.readFileSync(at('font/inter-latin-opsz-normal.woff2')).toString('base64');
const parts = {
  '/*FONT*/': "@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64," + font + ") format('woff2')}",
  '/*CSS*/': read('src/style.css'),
  '/*DATA*/': JSON.stringify(JSON.parse(read('data/data.json'))),
  '/*CORE*/': core,
  '/*UI*/': ui,
};
let html = read('src/index.html');
for (const [mark, text] of Object.entries(parts)) {
  if (!html.includes(mark)) throw new Error('src/index.html has no ' + mark);
  html = html.split(mark).join(text);
}
fs.mkdirSync(at('build/assets'), { recursive: true });
fs.writeFileSync(at('build/assets/index.html'), html);
console.log('page: build/assets/index.html, ' + Math.round(html.length / 1024) + ' KB');
