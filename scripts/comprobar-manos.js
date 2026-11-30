#!/usr/bin/env node
// Comprueba todas las manos de content/hands/ y enseña el calendario de publicación.
//   node scripts/comprobar-manos.js
// Cloudflare lo ejecuta antes de cada despliegue (wrangler.jsonc → build): si una mano
// tiene errores, el despliegue se para y la web sigue como estaba.
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'content', 'hands');
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const CARTA = /^[A234567SCR][oceb]$/;
let fallos = 0;

const archivos = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort();
for (const f of archivos) {
  const fecha = f.replace(/\.json$/, '');
  const errores = [];
  let mano;
  try { mano = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); }
  catch (e) { errores.push(`no es un JSON válido: ${e.message}`); }
  if (mano) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) errores.push('el nombre debe ser AAAA-MM-DD.json');
    if (mano.date !== fecha) errores.push(`"date" es ${mano.date} y el archivo es ${f}`);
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
  }
  const estado = errores.length ? '✗ ERROR' : mano.draft !== false ? '· borrador (no se publica)' : fecha > hoy ? '○ se publica el ' + fecha + ' a las 00:00' : '✓ publicada';
  console.log(`${fecha}  ${estado}`);
  errores.forEach(e => console.log(`    - ${e}`));
  fallos += errores.length ? 1 : 0;
}
if (fallos) { console.error(`\n${fallos} mano(s) con errores. Corrígelas antes de subirlas.`); process.exit(1); }
console.log(`\nTodo bien (${archivos.length} manos). Hoy en Madrid es ${hoy}.`);
