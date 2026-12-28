// Genera el contenido de FUENTES.md por la salida estándar a partir de datos/cultura.js.
import { FICHAS, FUENTES } from '../datos/cultura.js';
import { LOCALIDADES } from '../datos/geografia.js';
const t = Object.entries(FICHAS).flatMap(([l, fs]) => fs.map((f) => [LOCALIDADES[l].n, ...f])), pend = t.filter((f) => !f[4]);
console.log(`# Fuentes culturales\n\nGenerado con \`node herramientas/fuentes.mjs\`. ${t.length} fichas ampliadas: ${t.length - pend.length} con fuente y ${pend.length} pendientes.\n\nLas fuentes se consultaron el 27 y 28 de diciembre de 2026 mediante búsqueda web, leyendo los extractos devueltos y no los documentos completos. Algunas son prensa o enciclopedias, no instituciones. Las fichas básicas de provincias y regiones son conocimiento general y también deben revisarse.\n\n## Pendientes de contrastar con una fuente institucional\n`);
for (const f of pend) console.log(`- ${f[0]}: ${f[2]}. ${f[3]}`);
console.log('\n## Fichas con fuente\n'); for (const f of t.filter((x) => x[4])) console.log(`- ${f[0]}: ${f[2]}. [${FUENTES[f[4]][0]}](${FUENTES[f[4]][1]})`);
