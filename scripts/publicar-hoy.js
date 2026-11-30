#!/usr/bin/env node
// Publica la mano de hoy (o la de la fecha que digas) y solo esa.
//
//   node scripts/publicar-hoy.js              -> la mano de hoy (hora de Madrid)
//   node scripts/publicar-hoy.js 2026-12-01   -> la mano de esa fecha (no futura)
//   node scripts/publicar-hoy.js --sin-push   -> lo prepara todo y hace commit, pero no sube
//
// Las manos preparadas viven en manos/AAAA-MM-DD.json. Esa carpeta está en .gitignore:
// nunca se sube a GitHub, así que las manos futuras no se pueden ver en la web.
// El script copia la de hoy a content/hands/, crea play/AAAA-MM-DD/index.html desde
// play/plantilla.html, actualiza content/hands/index.json, hace commit y push.
// La portada (index.html) lleva sola a play/<hoy>/; si ese día no hay mano, Cloudflare sirve 404.html.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const sinPush = args.includes('--sin-push');
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fecha = args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)) || hoy;

function fallo(msg) { console.error(`\n✗ ${msg}\n`); process.exit(1); }
function git(...a) { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }

if (fecha > hoy) fallo(`${fecha} es una fecha futura (hoy es ${hoy}). Solo se publica la mano de hoy o una pasada.`);

// 1. Busca la mano: primero en manos/ (borradores locales), si no, en content/hands/ (ya publicada)
const enManos = path.join(ROOT, 'manos', `${fecha}.json`);
const publicada = path.join(ROOT, 'content', 'hands', `${fecha}.json`);
const origen = fs.existsSync(enManos) ? enManos : fs.existsSync(publicada) ? publicada : null;
if (!origen) {
  const hay = fs.existsSync(path.join(ROOT, 'manos')) ? fs.readdirSync(path.join(ROOT, 'manos')).filter(f => f.endsWith('.json')) : [];
  fallo(`No hay mano para ${fecha}. Guárdala en manos/${fecha}.json.` + (hay.length ? `\n  Preparadas: ${hay.join(', ')}` : ''));
}

// 2. Comprueba la mano
let mano;
try { mano = JSON.parse(fs.readFileSync(origen, 'utf8')); } catch (e) { fallo(`${path.relative(ROOT, origen)} no es un JSON válido: ${e.message}`); }
const errores = [];
if (mano.date !== fecha) errores.push(`"date" es ${mano.date} y el archivo es de ${fecha}`);
if (mano.draft !== false) errores.push('sigue en borrador: pon "draft": false cuando la des por buena');
const CARTA = /^[A234567SCR][oceb]$/;
const cartas = (mano.seats || []).flatMap(s => s.cards || []);
if ((mano.seats || []).length !== 4 || cartas.length !== 16) errores.push('hacen falta 4 asientos con 4 cartas cada uno');
cartas.filter(c => !CARTA.test(c)).forEach(c => errores.push(`carta no válida: ${c}`));
cartas.filter((c, i) => cartas.indexOf(c) !== i).forEach(c => errores.push(`carta repetida: ${c}`));
const nodos = mano.nodes || {};
if (!nodos[mano.root]) errores.push(`"root" apunta a un nodo que no existe: ${mano.root}`);
for (const [id, n] of Object.entries(nodos)) {
  if (n.type === 'decision') (n.options || []).forEach(o => { if (!nodos[o.next]) errores.push(`${id} → "${o.label}" lleva a ${o.next}, que no existe`); });
  else if (n.type === 'end') { if (!n.outcome || !n.outcome.score) errores.push(`${id} no tiene marcador final`); }
  else errores.push(`${id} tiene un tipo desconocido: ${n.type}`);
}
if (errores.length) fallo(`La mano de ${fecha} tiene problemas:\n  - ${errores.join('\n  - ')}`);

// 3. Copia la mano, crea su página y actualiza la lista de manos
fs.mkdirSync(path.dirname(publicada), { recursive: true });
if (origen !== publicada) fs.copyFileSync(origen, publicada);
const plantilla = fs.readFileSync(path.join(ROOT, 'play', 'plantilla.html'), 'utf8');
fs.mkdirSync(path.join(ROOT, 'play', fecha), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'play', fecha, 'index.html'), plantilla.split('__FECHA__').join(fecha));

const fechas = fs.readdirSync(path.dirname(publicada)).map(f => (f.match(/^(\d{4}-\d{2}-\d{2})\.json$/) || [])[1]).filter(f => f && f <= hoy).sort();
const ultima = fechas[fechas.length - 1];
fs.writeFileSync(path.join(ROOT, 'content', 'hands', 'index.json'), JSON.stringify({ hoy: ultima, manos: fechas }, null, 2) + '\n');

// 4. Commit y push (solo lo publicado; manos/ está en .gitignore)
const rutas = [`content/hands/${fecha}.json`, 'content/hands/index.json', `play/${fecha}/index.html`];
git('add', ...rutas);
const cambios = git('diff', '--cached', '--name-only');
if (!cambios) {
  console.log(`✓ La mano de ${fecha} ya estaba publicada y no ha cambiado.`);
} else {
  git('commit', '-m', `Mano del ${fecha}`);
  console.log(`✓ Commit: Mano del ${fecha}\n  ${cambios.split('\n').join('\n  ')}`);
}
if (sinPush) { console.log('  (sin push: súbelo con git push cuando quieras)'); process.exit(0); }
try {
  git('pull', '--rebase', '--autostash');
  git('push');
} catch (e) { fallo(`No he podido subirlo: ${(e.stderr || e.message).trim()}`); }
console.log(`✓ Subido. En un minuto estará en https://mus-diario.pages.dev/play/${fecha}/`);
