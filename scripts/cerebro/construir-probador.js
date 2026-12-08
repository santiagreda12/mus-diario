#!/usr/bin/env node
// Construye la página de pruebas del cerebro (un solo HTML con el código del cerebro, las cartas y las manos).
// Es para probar en privado: no forma parte de la web.
//   node scripts/cerebro/construir-probador.js /tmp/probador.html
'use strict';
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..', '..'), dir = __dirname;
const salida = process.argv[2] || path.join(require('os').tmpdir(), 'probador.html');
const modulo = (nombre, codigo) => `__mods[${JSON.stringify(nombre)}] = function (module, exports, require) {\n${codigo}\n};`;
const modulos = [
  'const __mods = {}, __cache = {};',
  'function req(n) { if (__cache[n]) return __cache[n].exports; const m = { exports: {} }; __cache[n] = m; __mods[n](m, m.exports, req); return m.exports; }',
  ...['personalidades.json', 'partida.json'].map(f => modulo('./' + f, 'module.exports = ' + fs.readFileSync(path.join(dir, f), 'utf8') + ';')),
  ...['mus.js', 'cerebro.js', 'motor.js'].map(f => modulo('./' + f, fs.readFileSync(path.join(dir, f), 'utf8'))),
].join('\n');
const img = {};
for (const f of fs.readdirSync(path.join(raiz, 'cartas')).filter(f => f.endsWith('.png'))) img[f.replace('.png', '')] = 'data:image/png;base64,' + fs.readFileSync(path.join(raiz, 'cartas', f)).toString('base64');
const manos = fs.readdirSync(path.join(raiz, 'content', 'hands')).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().map(f => {
  const h = JSON.parse(fs.readFileSync(path.join(raiz, 'content', 'hands', f), 'utf8'));
  return { titulo: `${h.date.slice(8, 10)}-${h.date.slice(5, 7)} ${h.title || ''}`, cartas: h.seats.map(s => s.cards), mano: (h.seats.find(s => s.role === 'mano') || { seat: 0 }).seat, jugador: h.player, score: { nosotros: h.score.nosotros, ellos: h.score.ellos } };
});
let html = fs.readFileSync(path.join(dir, 'probador-plantilla.html'), 'utf8');
html = html.replace('/*MODULOS*/', () => modulos).replace('/*DATOS*/', () => JSON.stringify({ img, manos }));
fs.writeFileSync(salida, html);
console.log(`Página de pruebas: ${salida} (${Math.round(html.length / 1024)} KB, ${manos.length} manos)`);
