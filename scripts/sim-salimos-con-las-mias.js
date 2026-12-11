#!/usr/bin/env node
// Mano 11-12 «Nos salimos con las mías»: cifras exactas de los planes (enumerando todas las manos que no ves).
// Eres mano con R C C A a 36-35 y te echan órdago a la grande, a la chica y a los pares.
// Un envite de pares no querido lo gana quien envidó y cobra sus jugadas. Al recuento gana quien llegue antes a 40.
//   node scripts/sim-salimos-con-las-mias.js
'use strict';
const M = require('./cerebro/mus.js');
const me = M.deCartas(['Ro', 'Co', 'Cc', 'Ae']);
const rest = M.MAZO.map((n, i) => n - me[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const ord = [0, 1, 2, 3];
const mejor = (l, h) => { let b = 0, s = -1; for (const x of ord) { const v = M.valor(l, h[x]); if (v > b) { b = v; s = x; } } return s; };
const jug = (h, eq) => ord.filter(s => s % 2 === eq).reduce((a, s) => a + M.piedrasPares(h[s]), 0);
let T = 0, verGrande = 0; const pat = {}; // por lo que se canta en pares: [total, gana viéndolo, gana sin quererlo]
for (const A of M.manos(rest)) { const r1 = sub(rest, A.c);
  for (const P of M.manos(r1)) { const r2 = sub(r1, P.c);
    for (const B of M.manos(r2)) {
      const w = A.w * P.w * B.w, h = [me, A.c, P.c, B.c];
      T += w; if (mejor('grande', h) % 2 === 0) verGrande += w;
      const k = [1, 2, 3].map(s => M.tiene('pares', h[s]) ? 'sí' : 'no').join(',');
      const t = pat[k] || (pat[k] = [0, 0, 0]); t[0] += w;
      if (k.split(',')[0] === 'no' && k.split(',')[2] === 'no') { t[1] += w; t[2] += w; continue; } // sin envite a pares: no hay órdago
      // Ven los pares: gana si los vuestros son mejores
      if (mejor('pares', h) % 2 === 0) t[1] += w;
      // No los quieren: ellos 38 + sus jugadas; tú 36 + 1 del órdago al juego (si ellos tienen juego) + juego
      const ellos = 38 + jug(h, 1);
      const tu = 36 + (M.tiene('juego', A.c) || M.tiene('juego', B.c) ? 1 : 0) + M.piedrasJuego(me) + M.piedrasJuego(P.c);
      if (ellos < 40 && tu >= 40) t[2] += w;
    } } }
const p = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
let plan = 0;
for (const [k, [t, v, n]] of Object.entries(pat)) { plan += Math.max(v, n); console.log(`Pares (derecha, compañera, izquierda) ${k}: verlos ${p(v / t)}, no quererlos ${p(n / t)}`); }
console.log(`En la grande: ver el órdago gana ${p(verGrande / T)}; no verlo (y luego lo mejor en chica y pares) gana ${p(plan / T)}.`);
