#!/usr/bin/env node
// Mano 11-12 «Nos salimos con las mías»: cifras exactas (enumerando todas las manos que no ves).
// Eres mano con R C C A a 36-35 y tu compañera dice en voz alta que tiene par (una pareja) y no tiene juego.
// Te echan órdago a la grande, a la chica y a los pares. Un envite de pares no querido lo gana quien envidó
// y cobra sus jugadas. Al recuento gana quien llegue antes a 40.
//   node scripts/sim-salimos-con-las-mias.js
'use strict';
const M = require('./cerebro/mus.js');
const me = M.deCartas(['Ro', 'Co', 'Cc', 'Ae']);
const rest = M.MAZO.map((n, i) => n - me[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const ord = [0, 1, 2, 3];
const mejor = (l, h) => { let b = -1, s = -1; for (const x of ord) { if (!M.tiene(l, h[x])) continue; const v = M.valor(l, h[x]); if (v > b) { b = v; s = x; } } return s; };
const jug = (h, eq) => ord.filter(s => s % 2 === eq).reduce((a, s) => a + M.piedrasPares(h[s]), 0);
const dice = c => M.piedrasPares(c) === 1 && !M.tiene('juego', c); // lo que dice tu compañera
let T = 0, G = 0, C = 0, Pt = 0, Pg = 0, J = 0, Jt = 0; const pat = {};
for (const P of M.manos(rest)) { if (!dice(P.c)) continue; const r1 = sub(rest, P.c);
  for (const A of M.manos(r1)) { const r2 = sub(r1, A.c);
    for (const B of M.manos(r2)) {
      const w = A.w * P.w * B.w, h = [me, A.c, P.c, B.c];
      T += w; if (mejor('grande', h) % 2 === 0) G += w; if (mejor('chica', h) % 2 === 0) C += w;
      if (M.tiene('pares', A.c) && M.tiene('pares', B.c)) { Pt += w; if (mejor('pares', h) % 2 === 0) Pg += w; }
      const k = [1, 3].map(s => M.tiene('pares', h[s]) ? 'sí' : 'no').join(',');
      const t = pat[k] || (pat[k] = [0, 0, 0]); t[0] += w;
      if (k === 'no,no') { t[1] += w; t[2] += w; continue; } // sin envite a pares; tus pares y tu 31 te dan la vaca
      if (mejor('pares', h) % 2 === 0) t[1] += w; // lo ves: gana si los vuestros son mejores
      const ellos = 38 + jug(h, 1); // no lo quieres: ellos cobran sus jugadas antes que tu juego
      const tu = 36 + (M.tiene('juego', A.c) || M.tiene('juego', B.c) ? 1 : 0) + M.piedrasJuego(me);
      if (ellos < 40 && tu >= 40) t[2] += w;
    } } }
const p = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
console.log(`Sabiendo que tu compañera tiene par sin juego: grande ${p(G / T)}, chica ${p(C / T)}, pares (los dos rivales sí) ${p(Pg / Pt)}, juego 100 %.`);
let plan = 0;
for (const [k, [t, v, n]] of Object.entries(pat)) { plan += Math.max(v, n); console.log(`Pares de los rivales (derecha, izquierda) ${k}: verlos ${p(v / t)}, no quererlos ${p(n / t)}`); }
console.log(`En la grande: ver el órdago gana ${p(G / T)}; no verlo (y luego lo mejor en chica y pares) gana ${p(plan / T)}.`);
