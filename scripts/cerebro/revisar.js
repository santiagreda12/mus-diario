#!/usr/bin/env node
// Herramienta interna: juega una mano con el cerebro de los rivales y enseña, camino a camino,
// qué responde cada rival y por qué. No genera manos para la web ni se publica.
//   node scripts/cerebro/revisar.js content/hands/2026-12-04.json [--rivales 1=prudente,3=pegon] [--senas] [--html informe.html]
//   node scripts/cerebro/revisar.js content/hands/2026-12-04.json --comparar --html informe.html   (las 3 personalidades)
//   --completo: al responder a un envite también puedes resubir o echar órdago (el árbol crece mucho)
'use strict';
const fs = require('fs');
const M = require('./mus.js');
const { decidir, PERSONALIDADES } = require('./cerebro.js');

const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const flag = k => process.argv.includes('--' + k);
const archivo = process.argv[2];
if (!archivo || archivo.startsWith('--')) { console.log('Uso: node scripts/cerebro/revisar.js <mano.json> [--rivales 1=prudente,3=pegon] [--senas] [--comparar] [--completo] [--html salida.html]'); process.exit(1); }
const H = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const CFG = H.cerebro || {};
const { jugarMano } = require('./motor.js');

function jugar(personalidad) {
  const manos = H.seats.map(s => M.deCartas(s.cards));
  const mano = (H.seats.find(s => s.role === 'mano') || { seat: 0 }).seat;
  const orden = [0, 1, 2, 3].map(i => (mano + i) % 4);
  const jugador = H.player, comp = (jugador + 2) % 4;
  const nombre = s => s === jugador ? 'Tú' : s === comp ? 'Compañera' : `Rival ${s} (${personalidad[s]})`;
  const senas = flag('senas') || !!CFG.senasRivales;
  const arbol = jugarMano({ manos, mano, jugador, equipos: H.seats.map(s => s.team), score: H.score, objetivo: H.score.objetivo || 40,
    personalidad, senas, explorar: true, completo: flag('completo'), nombre });
  return { arbol, manos, nombre, orden, jugador, senas };
}

// ---------- salida ----------
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const hojas = (n, out = []) => { if (n.fin) out.push(n); else n.opciones.forEach(o => hojas(o.hijo, out)); return out; };
function evHtml(ev) {
  return ev.map(e => `<div class="ev"><b>${esc(e.quien)}:</b> ${esc(e.texto)}${e.razon ? typeof e.razon === 'string' ? ` <span class="r">${esc(e.razon)}</span>`
    : ` <span class="r">P ${e.razon.P} · te lee fuerte ${e.razon.fuerza} · te ve: ${esc(e.razon.estilo)} · ${esc(e.razon.razon)}${e.razon.farol ? ' · <b>FAROL</b>' : ''}</span>` : ''}</div>`).join('');
}
function arbolHtml(n) {
  if (n.fin) return `${evHtml(n.ev)}<div class="fin ${n.dif >= 0 ? 'bien' : 'mal'}">Fin (${esc(n.motivo)}): ${n.marcador.nosotros}-${n.marcador.ellos} · diferencia ${n.dif >= 0 ? '+' : ''}${n.dif}<ul>${n.detalle.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>`;
  return `${evHtml(n.ev)}<div class="q">${esc(n.pregunta)}</div>${n.opciones.map(o => `<details><summary>${esc(o.label)} <small>${resumen(o.hijo)}</small></summary>${arbolHtml(o.hijo)}</details>`).join('')}`;
}
function resumen(n) { const h = hojas(n).map(x => x.dif); return `(${h.length} final${h.length > 1 ? 'es' : ''}, de ${Math.min(...h)} a +${Math.max(...h)})`.replace('+-', '-'); }
function persDe(lista) { const p = {}; H.seats.forEach(s => { if (s.team === 'ellos') p[s.seat] = 'prudente'; }); Object.assign(p, (CFG.rivales ? Object.fromEntries(Object.entries(CFG.rivales).map(([k, v]) => [k, v.personalidad])) : {})); if (lista) lista.split(',').forEach(x => { const [s, n] = x.split('='); p[s] = n; }); return p; }

const juegos = flag('comparar')
  ? Object.keys(PERSONALIDADES).map(n => { const p = persDe(); Object.keys(p).forEach(k => p[k] = n); return { titulo: `Rivales ${n}`, p }; })
  : [{ titulo: 'Rivales: ' + Object.entries(persDe(arg('rivales'))).map(([s, n]) => `${s}=${n}`).join(', '), p: persDe(arg('rivales')) }];
const resultados = juegos.map(j => ({ ...j, r: jugar(j.p) }));
const base = resultados[0].r;
const cab = `${H.date} «${H.title || ''}» · marcador ${H.score.nosotros}-${H.score.ellos} · ${base.senas ? 'rivales con señas' : 'rivales sin señas'}`;
const cartas = base.orden.map(s => `${base.nombre(s).replace(/ \(.*\)/, '')} (asiento ${s}${s === base.orden[0] ? ', mano' : ''}): ${M.texto(base.manos[s])}`);

// Texto por consola: cada final con su camino
console.log(cab); cartas.forEach(c => console.log('  ' + c));
for (const { titulo, r } of resultados) {
  console.log(`\n== ${titulo}`);
  for (const h of hojas(r.arbol)) console.log(`  ${h.dif >= 0 ? '+' : ''}${h.dif}\t${h.marcador.nosotros}-${h.marcador.ellos}\t${h.camino}`);
}
if (arg('html')) {
  // Tabla comparada: mismo camino del jugador, resultado con cada personalidad
  const mapas = resultados.map(x => new Map(hojas(x.r.arbol).map(h => [h.camino, h])));
  const caminos = [...new Set(mapas.flatMap(m => [...m.keys()]))].filter(c => mapas.length === 1 || new Set(mapas.map(m => m.get(c) ? m.get(c).dif : null)).size > 1);
  const tabla = `<table><tr><th>Tu camino</th>${resultados.map(x => `<th>${esc(x.titulo)}</th>`).join('')}</tr>${caminos.map(c => `<tr><td>${esc(c)}</td>${mapas.map(m => { const h = m.get(c); return `<td class="${h ? h.dif >= 0 ? 'bien' : 'mal' : ''}">${h ? `${h.dif >= 0 ? '+' : ''}${h.dif} (${h.marcador.nosotros}-${h.marcador.ellos})` : '—'}</td>`; }).join('')}</tr>`).join('')}</table>`;
  const html = `<!doctype html><meta charset="utf-8"><title>Cerebro: ${esc(H.date)}</title><style>
body{font:15px/1.45 system-ui,sans-serif;max-width:1100px;margin:24px auto;padding:0 16px;color:#222}h1{font-size:22px}h2{font-size:18px;margin-top:32px}
details{margin:4px 0 4px 18px;border-left:2px solid #d6d2c4;padding-left:10px}summary{cursor:pointer;font-weight:600}summary small{font-weight:400;color:#777}
.ev{margin:2px 0}.r{color:#666;font-size:13px}.q{margin:6px 0;color:#1f5f3a;font-weight:600}.fin{margin:6px 0;padding:6px 10px;border-radius:6px}.fin ul{margin:4px 0}
.bien{background:#e6f3ea}.mal{background:#f8e5e3}table{border-collapse:collapse;font-size:13px}td,th{border:1px solid #ddd;padding:3px 8px;text-align:left}</style>
<h1>Cerebro de rivales · ${esc(cab)}</h1><p>Herramienta interna: no se publica. Cartas: ${cartas.map(esc).join(' · ')}</p>
<p>Al lado de cada decisión del rival: <b>P</b> = probabilidad que calcula de ganar el lance con su pareja, <b>te lee fuerte</b> = parte de tu lista que te da mano fuerte en ese lance.</p>
<h2>${resultados.length > 1 ? `Caminos en los que el resultado cambia según el rival (${caminos.length})` : 'Resultado de cada camino'}</h2>${tabla}
${resultados.map(x => `<h2>${esc(x.titulo)}: árbol completo</h2>${arbolHtml(x.r.arbol)}`).join('')}`;
  fs.writeFileSync(arg('html'), html);
  console.log(`\nInforme: ${arg('html')}`);
}
