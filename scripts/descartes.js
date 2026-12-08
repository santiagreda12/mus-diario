#!/usr/bin/env node
// Probabilidades exactas de cada descarte tras un mus (mus de 8 reyes).
//   node scripts/descartes.js RC7A RC R RC7 RCA RA
// Primer argumento: tu mano por rangos (A 2 3 4 5 6 7 S C R; el 2 cuenta como As y el 3 como Rey).
// Los demás: con qué te quedas en cada opción. Robas de las 36 cartas que no ves (no cuenta lo que
// tienen o tiran los demás, que no sabes) y se enumeran todas las combinaciones de robo.
'use strict';
const NAMES = ['A', '4', '5', '6', '7', 'S', 'C', 'R'], VAL = [1, 4, 5, 6, 7, 10, 10, 10], FULL = [8, 4, 4, 4, 4, 4, 4, 8];
const parse = s => { const c = Array(8).fill(0); for (let ch of s.toUpperCase()) { if (ch === '2') ch = 'A'; if (ch === '3') ch = 'R'; const i = NAMES.indexOf(ch); if (i < 0) throw new Error('Carta no válida: ' + ch); c[i]++; } return c; };
const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
function robos(av, n) { const out = [], cur = Array(8).fill(0); (function rec(i, l, w) { if (i === 8) { if (!l) out.push({ c: cur.slice(), w }); return; } for (let k = 0; k <= Math.min(l, av[i]); k++) { cur[i] = k; rec(i + 1, l - k, w * C(av[i], k)); } cur[i] = 0; })(0, n, 1); return out; }
const [mano, ...opciones] = process.argv.slice(2);
if (!mano || !opciones.length) { console.log('Uso: node scripts/descartes.js RC7A RC R RC7 RCA RA'); process.exit(1); }
const h = parse(mano), av = FULL.map((x, i) => x - h[i]);
if (h.reduce((a, b) => a + b) !== 4) throw new Error('La mano debe tener 4 cartas');
const pct = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
console.log(`Mano ${mano}: probabilidad de ligar cada jugada según con qué te quedes\n`);
console.log('Te quedas  Pides  Pares     Duples    Juego     La 31     Pares y juego');
for (const q of opciones) {
  const k = parse(q); if (k.some((x, i) => x > h[i])) throw new Error(`${q} no está en tu mano`);
  let T = 0, P = 0, D = 0, J = 0, J31 = 0, PJ = 0;
  for (const d of robos(av, 4 - q.length)) {
    const c = k.map((x, i) => x + d.c[i]), p = c.reduce((s, n, r) => s + n * VAL[r], 0);
    const par = c.some(x => x >= 2), dup = c.filter(x => x >= 2).length >= 2 || c.includes(4);
    T += d.w; if (par) P += d.w; if (dup) D += d.w; if (p >= 31) J += d.w; if (p === 31) J31 += d.w; if (par && p >= 31) PJ += d.w;
  }
  console.log(`${q.padEnd(10)} ${String(4 - q.length).padEnd(6)} ${[P, D, J, J31, PJ].map(x => pct(x / T).padEnd(9)).join(' ')}`);
}
