#!/usr/bin/env node
// Mano 13-12 «¿Cuántos me quitas?»: cifras exactas de la grande (enumerando todas las manos que no ves).
// Eres mano con R R R 4 y te echan órdago a la grande. Le preguntas a tu compañera cuántos reyes lleva y dice «Dos».
//   node scripts/sim-cuantos-me-quitas.js
'use strict';
const M = require('./cerebro/mus.js');
const me = M.deCartas(['Ro', 'Rc', '3e', '4b']);
const rest = M.MAZO.map((n, i) => n - me[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mejor = h => { let b = -1, s = -1; for (const x of [0, 1, 2, 3]) { const v = M.valor('grande', h[x]); if (v > b) { b = v; s = x; } } return s; };
let T = 0, G = 0, T2 = 0, G2 = 0, R3 = 0;
for (const P of M.manos(rest)) { const r1 = sub(rest, P.c);
  for (const A of M.manos(r1)) { const r2 = sub(r1, A.c);
    for (const B of M.manos(r2)) {
      const w = A.w * P.w * B.w, h = [me, A.c, P.c, B.c], gana = mejor(h) % 2 === 0;
      T += w; if (gana) G += w;
      if (P.c[7] === 2) { T2 += w; if (gana) G2 += w; if (A.c[7] === 3 || B.c[7] === 3) R3 += w; }
    } } }
const p = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
console.log(`Solo con tu mano: la grande es vuestra un ${p(G / T)}.`);
console.log(`Sabiendo que tu compañera lleva dos reyes: ${p(G2 / T2)}. Un rival tiene los tres reyes que quedan: ${p(R3 / T2)}.`);
