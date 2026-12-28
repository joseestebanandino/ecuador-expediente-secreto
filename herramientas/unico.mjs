// Empaqueta el juego en un solo HTML (dist/expediente-secreto.html) para compartirlo sin servidor.
// Uso: npx --yes esbuild --version && node herramientas/unico.mjs [ruta_del_binario_esbuild]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const bin = process.argv[2] || 'npx', pre = process.argv[2] ? [] : ['--yes', 'esbuild'];
const js = execFileSync(bin, [...pre, 'js/main.js', '--bundle', '--minify', '--format=iife', '--target=safari15', '--supported:destructuring=true', '--charset=utf8'], { encoding: 'utf8', maxBuffer: 1e8 });
const b64 = (f) => 'data:font/woff2;base64,' + readFileSync(f).toString('base64');
const css = readFileSync('css/estilo.css', 'utf8').replace('../fuentes/vt323.woff2', b64('fuentes/vt323.woff2')).replace('../fuentes/jersey10.woff2', b64('fuentes/jersey10.woff2'));
const seg = (s) => s.replaceAll('</script', '<\\/script');
const html = readFileSync('index.html', 'utf8').replace(/<link rel="(manifest|icon|apple-touch-icon)".*\n/g, '').replace(', viewport-fit=cover', '').replace('</title>', '</title>\n<meta name="claude:search" content="Videojuego web en español de investigación y viajes por las 24 provincias del Ecuador, con pixel art y música de 8 bits. Se juegan siete casos: interrogar testigos, deducir destinos, identificar sospechosos y capturarlos antes del plazo. Aventura educativa de detectives al estilo de los años ochenta.">').replace(/<link rel="stylesheet".*>/, () => `<style>${css}</style>`)
  .replace(/<script>if \(location\.protocol.*?<\/script>\n/s, '').replace('<script src="vendor/phaser.min.js"></script>', () => `<script>window.SIN_SW=true;for(const T of[Array,String])T.prototype.at||(T.prototype.at=function(i){return this[i<0?this.length+i:i]})</script><script>${seg(readFileSync('vendor/phaser.min.js', 'utf8'))}</script>`)
  .replace('<script type="module" src="js/main.js"></script>', () => `<script>${seg(js)}</script>`);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/expediente-secreto.html', html); console.log((html.length / 1e6).toFixed(2), 'MB');
