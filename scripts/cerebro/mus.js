// Valoración de manos de mus de 8 reyes (2 = As, 3 = Rey). Una mano son 8 contadores, uno por figura:
// índice 0=A 1=4 2=5 3=6 4=7 5=S 6=C 7=R. Sacado de scripts/calc.js y los sim-*.js.
'use strict';
const NOMBRES = ['A', '4', '5', '6', '7', 'S', 'C', 'R'];
const VALOR = [1, 4, 5, 6, 7, 10, 10, 10];
const MAZO = [8, 4, 4, 4, 4, 4, 4, 8];
const JUEGO = { 31: 8, 32: 7, 40: 6, 37: 5, 36: 4, 35: 3, 34: 2, 33: 1 };

function deCartas(cartas) { // ["Rc","3b",...] → contadores
  const c = Array(8).fill(0);
  for (const code of cartas) { let ch = code[0]; if (ch === '2') ch = 'A'; if (ch === '3') ch = 'R'; c[NOMBRES.indexOf(ch)]++; }
  return c;
}
const texto = c => { const r = []; for (let i = 7; i >= 0; i--) for (let j = 0; j < c[i]; j++) r.push(NOMBRES[i]); return r.join(' '); };
function comb(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }
// Todas las manos de 4 cartas posibles con las cartas que quedan; w = cuántas combinaciones de cartas dan esa mano
const MANOS = new Map();
function manos(quedan) {
  const k = quedan.join(); if (MANOS.has(k)) return MANOS.get(k);
  const r = manosSinCache(quedan); MANOS.set(k, r); return r;
}
function manosSinCache(quedan) {
  const out = [], cur = Array(8).fill(0);
  (function rec(i, faltan, w) {
    if (i === 8) { if (!faltan) out.push({ c: cur.slice(), w }); return; }
    for (let k = 0; k <= Math.min(faltan, quedan[i]); k++) { cur[i] = k; rec(i + 1, faltan - k, w * comb(quedan[i], k)); }
    cur[i] = 0;
  })(0, 4, 1);
  return out;
}
const puntos = c => c.reduce((s, n, i) => s + n * VALOR[i], 0);
function grande(c) { let k = 0; for (let r = 7; r >= 0; r--) for (let j = 0; j < c[r]; j++) k = k * 8 + r; return k; }
function chica(c) { let k = 0; for (let r = 0; r < 8; r++) for (let j = 0; j < c[r]; j++) k = k * 8 + (7 - r); return k; }
function pares(c) { // 0 = no tiene; 1xx pareja, 2xx medias, 3xx duples
  const ps = []; let trio = -1, cuatro = -1;
  for (let r = 7; r >= 0; r--) { if (c[r] === 4) cuatro = r; else if (c[r] === 3) trio = r; else if (c[r] === 2) ps.push(r); }
  if (cuatro >= 0) return 300 + cuatro * 11; if (ps.length === 2) return 300 + ps[0] * 10 + ps[1];
  if (trio >= 0) return 200 + trio * 10; if (ps.length === 1) return 100 + ps[0] * 10; return 0;
}
// 31 real (solo en las manos con "reglas": { "real31": true }): tres sietes y una figura ganan a cualquier otra 31
let REAL31 = false;
const real31 = v => { REAL31 = !!v; };
const es31real = c => c[4] === 3 && c[5] + c[6] + c[7] === 1;
const juego = c => { const p = puntos(c); return p >= 31 ? 100 + (REAL31 && es31real(c) ? 9 : JUEGO[p]) : 0; };
const valor = (lance, c) => lance === 'grande' ? grande(c) : lance === 'chica' ? chica(c) : lance === 'pares' ? pares(c) : lance === 'juego' ? juego(c) : puntos(c);
const tiene = (lance, c) => lance === 'pares' ? pares(c) > 0 : lance === 'juego' ? juego(c) > 0 : true;

// Niveles de fuerza por lance, los que usa la lectura: decente < fuerte < muy fuerte
const reyes = c => c[7], ases = c => c[0], figuras = c => c[5] + c[6] + c[7];
const NIVEL = {
  grande: [c => reyes(c) >= 1, c => reyes(c) >= 2, c => reyes(c) >= 3],
  chica: [c => ases(c) >= 1, c => ases(c) >= 2, c => ases(c) >= 3],
  pares: [c => pares(c) > 0, c => pares(c) >= 200, c => pares(c) >= 300],
  juego: [c => juego(c) > 0, c => puntos(c) === 31, c => puntos(c) === 31],
  punto: [c => puntos(c) >= 27, c => puntos(c) >= 29, c => puntos(c) === 30],
};
const decente = (l, c) => NIVEL[l][0](c), fuerte = (l, c) => NIVEL[l][1](c), muyFuerte = (l, c) => NIVEL[l][2](c);
const piedrasPares = c => { const p = pares(c); return p >= 300 ? 3 : p >= 200 ? 2 : p >= 100 ? 1 : 0; };
const piedrasJuego = c => { const p = puntos(c); return p === 31 ? 3 : p >= 31 ? 2 : 0; };
const describe = (lance, c) => {
  if (lance === 'pares') { const p = pares(c); return p >= 300 ? 'duples' : p >= 200 ? 'medias' : p >= 100 ? 'pareja' : 'sin pares'; }
  if (lance === 'juego' || lance === 'punto') return `${puntos(c)}`;
  return texto(c);
};
module.exports = { NOMBRES, MAZO, deCartas, texto, manos, puntos, valor, tiene, decente, fuerte, muyFuerte, piedrasPares, piedrasJuego, describe, figuras, real31 };
