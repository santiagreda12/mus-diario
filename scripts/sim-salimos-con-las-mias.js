#!/usr/bin/env node
// Mano 11-12 «Nos salimos con las mías»: cifras exactas del plan (enumerando todas las manos que no ves).
// Eres mano con R C C A a 36-35. Te echan órdago a la grande, a la chica y a los pares.
// Plan «no los ves»: ellos se ponen a 38; en el juego echas órdago con tu 31 de mano (si no lo quieren, +1).
// Al recuento (pares y luego juego) gana quien llegue antes a 40.
//   node scripts/sim-salimos-con-las-mias.js
'use strict';
const M = require('./cerebro/mus.js');
const me = M.deCartas(['Ro', 'Co', 'Cc', 'Ae']);
const rest = M.MAZO.map((n, i) => n - me[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const ord = [0, 1, 2, 3];
const mejor = (l, h) => { let b = 0, s = -1; for (const x of ord) { const v = M.valor(l, h[x]); if (v > b) { b = v; s = x; } } return s; };
const T = { todo: [0, 0, 0, 0], pares: [0, 0, 0, 0] }; // [total, gana plan, pierde plan, gana viendo]
for (const A of M.manos(rest)) { const r1 = sub(rest, A.c);
  for (const P of M.manos(r1)) { const r2 = sub(r1, P.c);
    for (const B of M.manos(r2)) {
      const w = A.w * P.w * B.w, h = [me, A.c, P.c, B.c];
      let us = 36, them = 38, res = 0;
      if (M.tiene('juego', A.c) || M.tiene('juego', B.c)) us += 1; // órdago al juego que no quieren (si lo ven, ganas ya)
      const ps = mejor('pares', h);
      if (ps >= 0) { const jp = ord.filter(s => s % 2 === ps % 2).reduce((a, s) => a + M.piedrasPares(h[s]), 0);
        if (ps % 2) { them += jp; if (them >= 40) res = -1; } else us += jp; }
      if (!res) { us += M.piedrasJuego(me) + M.piedrasJuego(P.c); if (us >= 40) res = 1; }
      const add = (t, verGana) => { t[0] += w; if (res === 1) t[1] += w; if (res === -1) t[2] += w; if (verGana) t[3] += w; };
      add(T.todo, mejor('grande', h) % 2 === 0);
      // Lo que se ha cantado en pares: tu compañera sí, el rival de tu derecha no, el de tu izquierda sí
      if (!M.tiene('pares', A.c) && M.tiene('pares', P.c) && M.tiene('pares', B.c)) add(T.pares, ps % 2 === 0);
    } } }
const p = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
const [t, g, l, v] = T.todo, [tp, gp, lp, vp] = T.pares;
console.log(`En la grande, sin saber nada: no ver los órdagos y órdago al juego gana ${p(g / t)} (pierde ${p(l / t)}, sigue la partida ${p(1 - (g + l) / t)}); ver la grande gana ${p(v / t)}.`);
console.log(`En los pares, tras «sí, no, sí, sí»: no verlo gana ${p(gp / tp)} (pierde ${p(lp / tp)}); verlo gana ${p(vp / tp)}.`);
