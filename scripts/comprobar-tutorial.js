#!/usr/bin/env node
// Comprueba el tutorial de /aprender/: cartas que existen y no se repiten, respuestas correctas y piedras.
//   node scripts/comprobar-tutorial.js
// Compara además aprender/reglas.js con las reglas del cerebro (scripts/cerebro/mus.js), para que no se separen.
'use strict';
const R = require('../aprender/reglas.js'), L = require('../aprender/lecciones.js'), M = require('./cerebro/mus.js');
const CARTA = /^[A234567SCR][oceb]$/;
let fallos = 0;
const mal = (d, t) => { fallos++; console.log(`✗ ${d}: ${t}`); };
const cartas = (d, cs) => { cs.forEach(c => CARTA.test(c) || mal(d, `carta ${c}`)); if (new Set(cs).size !== cs.length) mal(d, `cartas repetidas en ${cs.join(' ')}`); };

// 1. Las dos implementaciones de las reglas dicen lo mismo en 20.000 repartos
const MAZO = []; for (const r of 'A234567SCR') for (const p of 'oceb') MAZO.push(r + p);
let semilla = 7; const azar = n => (semilla = (semilla * 1103515245 + 12345) & 0x7fffffff) % n;
for (let k = 0; k < 20000; k++) {
  const m = MAZO.slice(); for (let i = 39; i > 0; i--) { const j = azar(i + 1); [m[i], m[j]] = [m[j], m[i]]; }
  const manos = {}; R.ASIENTOS.forEach((s, i) => { manos[s] = m.slice(i * 4, i * 4 + 4); });
  const mano = R.ASIENTOS[k % 4];
  for (const l of ['grande', 'chica', 'pares', 'juego', 'punto']) {
    let g = null, b = -1;
    R.ordenDesde(mano).forEach(s => { const c = M.deCartas(manos[s]); if (!M.tiene(l, c)) return; const v = M.valor(l, c); if (v > b) { b = v; g = s; } });
    if (g !== R.ganador(l, manos, mano)) { mal(`reparto ${k}`, `${l}: ${g} / ${R.ganador(l, manos, mano)}`); break; }
  }
  R.ASIENTOS.forEach(s => {
    const c = M.deCartas(manos[s]), p = R.pares(manos[s]), j = R.juego(manos[s]);
    if ((p ? p.piedras : 0) !== M.piedrasPares(c) || (j ? j.piedras : 0) !== M.piedrasJuego(c)) mal(`reparto ${k}`, 'piedras de pares o juego');
  });
}

// 2. Cada paso de cada lección
const di = (l, manos, mano, r) => { if (r.estado === 'ordago') return `órdago → ${R.ganador(l, manos, mano)}`; const c = R.cobro(l, manos, mano, r); return `${c.eq} +${c.total} (${c.partes.map(p => p.join(' ')).join(', ')})`; };
for (const lec of L) lec.pasos.forEach((p, i) => {
  const d = `${lec.id}/${i + 1}`;
  if (!p.manos || Array.isArray(p.manos)) (p.manos || p.jugadas || p.lances || []).forEach(x => x.c && cartas(d, x.c));
  else {
    cartas(d, R.ASIENTOS.flatMap(s => p.manos[s])); R.ASIENTOS.forEach(s => p.manos[s].length === 4 || mal(d, `${s} no tiene 4 cartas`));
    if (p.dichos && p.lance === 'punto' && R.ganador('juego', p.manos, p.mano)) mal(d, 'hay juego y se juega al punto');
  }
  ['cartas', 'a', 'b', 'mazo'].forEach(k => p[k] && cartas(d, k === 'mazo' ? p.mazo.concat(p.mano) : p[k]));
  if (p.tipo === 'duelo') cartas(d, p.a.concat(p.b));
  if (p.tipo === 'ganador') {
    const g = R.ganador(p.lance, p.manos, p.mano); console.log(`  ${d} ${p.lance}: gana ${g}`);
    if (p.mal[g]) mal(d, `gana ${g} pero su respuesta está marcada como mala`);
    R.ASIENTOS.forEach(s => s === g || p.mal[s] || mal(d, `falta la pista de ${s}`));
  }
  if (p.tipo === 'jugar') p.opciones.forEach(o => console.log(`  ${d} ${p.lance} · ${o.b}: ${di(p.lance, p.manos, p.mano, o.r)}`));
  if (p.tipo === 'recuento') p.lances.forEach(x => { const c = R.cobro(x.l, p.manos, p.mano, x.r); console.log(`  ${d} ${x.l}: ${di(x.l, p.manos, p.mano, x.r)}`); if (!x.ops.includes(c.total)) mal(d, `${x.l}: la respuesta ${c.total} no está entre las opciones`); });
  if (p.tipo === 'partida') p.lances.forEach(x => x.ops.forEach(o => (o.luego || [o]).forEach(f => console.log(`  ${d} ${x.l} · ${o.b}${f === o ? '' : ' → ' + f.b}: ${di(x.l, p.manos, p.mano, f.r)}`))));
});
console.log(fallos ? `\n${fallos} fallos` : '\nTutorial correcto');
process.exit(fallos ? 1 : 0);
