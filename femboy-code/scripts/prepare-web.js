const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const assetsDir = path.join(root, 'assets');
const outDir = path.join(root, 'www');

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }
function copyFile(src, dst) { mkdirp(path.dirname(dst)); fs.copyFileSync(src, dst); }
function copyDir(src, dst) {
  mkdirp(dst);
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else if (ent.isFile()) copyFile(s, d);
  }
}

rmrf(outDir);
mkdirp(outDir);

// Copy web sources
for (const name of ['index.html', 'styles.css', 'app.js', 'platform-web.js']) {
  copyFile(path.join(srcDir, name), path.join(outDir, name));
}

// Copy assets
copyDir(assetsDir, path.join(outDir, 'assets'));

// Rewrite asset paths for web root
const indexPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(/(\.\.\/)+assets\//g, 'assets/');
fs.writeFileSync(indexPath, html, 'utf8');

console.log('Prepared web bundle in', outDir);
