#!/usr/bin/env node
// Mano 12-12 «¿Vemos o esperamos?»: cifras exactas (enumerando todas las manos que no ves).
// Eres mano con A 4 7 S a 39-33 y tu compañera dice en voz alta que no tiene ni par ni juego.
// Te echan órdago a la grande. ¿Lo ves o esperas a la chica? Un «no quiero» se apunta al momento y
// al recuento gana quien llegue antes a 40 (grande, chica, pares, juego o punto).
//   node scripts/sim-vemos-o-esperamos.js
'use strict';
const M = require('./cerebro/mus.js');
const me = M.deCartas(['Ae', '4e', '7c', 'So']);
const rest = M.MAZO.map((n, i) => n - me[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const ord = [0, 1, 2, 3];
const mejor = (l, h) => { let b = -1, s = -1; for (const x of ord) { if (!M.tiene(l, h[x])) continue; const v = M.valor(l, h[x]); if (v > b) { b = v; s = x; } } return s; };
const dice = c => !M.tiene('pares', c) && !M.tiene('juego', c); // lo que dice tu compañera
// No ves la grande ni la chica (35 para ellos): ¿les bastan sus pares y su juego para llegar a 40 en esta mano?
const llegan = h => 35 + [1, 3].reduce((a, s) => a + M.piedrasPares(h[s]) + M.piedrasJuego(h[s]), 0) >= 40;
let T = 0, G = 0, C = 0, NQ = 0;
for (const P of M.manos(rest)) { if (!dice(P.c)) continue; const r1 = sub(rest, P.c);
  for (const A of M.manos(r1)) { const r2 = sub(r1, A.c);
    for (const B of M.manos(r2)) {
      const w = A.w * P.w * B.w, h = [me, A.c, P.c, B.c];
      T += w;
      if (mejor('grande', h) % 2 === 0) G += w;
      if (mejor('chica', h) % 2 === 0) C += w;
      if (llegan(h)) NQ += w;
    } } }
const p = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
console.log(`Sabiendo que tu compañera no tiene ni par ni juego: grande ${p(G / T)}, chica ${p(C / T)}.`);
console.log(`En la grande: ver el órdago gana ${p(G / T)}; no verlo y ver el órdago a la chica gana ${p(C / T)}.`);
console.log(`Si tampoco ves la chica (35 para ellos), sus pares y su juego les dan la partida en esta mano un ${p(NQ / T)}.`);
