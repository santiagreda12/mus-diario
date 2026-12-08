#!/usr/bin/env node
// Tabla de probabilidad de ganar la partida (a 40) según el marcador y quién es mano en la mano siguiente.
// 1) Juega muchas manos aleatorias con jugadores sencillos y sin órdagos para sacar cuántas piedras se lleva
//    cada pareja en una mano (la pareja mano y la otra). 2) Con esa distribución calcula, para cada marcador,
//    la probabilidad de llegar antes a 40 (la mano pasa a la otra pareja en cada mano). Escribe partida.json.
//   node scripts/cerebro/tabla-partida.js [--manos 20000]
'use strict';
const fs = require('fs'), path = require('path');
const M = require('./mus.js');
const { jugarMano } = require('./motor.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const N = +(arg('manos') || 20000), OBJ = 40;
const rngDe = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BARAJA = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n; k++) BARAJA.push(i); });
const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;
// Todos juegan limpio y sin órdago: envidan con mano fuerte, quieren con decente
const limpio = sit => { const n = nivel(sit.lance, sit.cartas); if (!sit.apuesta) return n >= 2 ? 'Envido' : 'Paso'; return n >= 1 ? 'Quiero' : 'No quiero'; };
const guion = (ctx, seat, lance, ap) => { const n = nivel(lance, ctx.manos[seat]); if (!ap) return { accion: n >= 2 ? 'envido' : 'paso', n: 2 }; if (ap.ordago) return { accion: 'noquiero' }; return { accion: n >= 1 ? 'quiero' : 'noquiero' }; };
const rng = rngDe(2026), D = new Map(); // "x,y" (mano, otra) -> veces
for (let i = 0; i < N; i++) {
  const b = BARAJA.slice(); for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [b[k], b[j]] = [b[j], b[k]]; }
  const manos = [0, 1, 2, 3].map(s => { const c = Array(8).fill(0); b.slice(s * 4, s * 4 + 4).forEach(r => c[r]++); return c; });
  const h = jugarMano({ manos, mano: 0, jugador: 0, equipos: ['nosotros', 'ellos', 'nosotros', 'ellos'], score: { nosotros: 0, ellos: 0 }, objetivo: 99,
    personalidad: { 1: 'prudente', 3: 'prudente' }, decideRival: guion, politica: limpio, politicaComp: limpio });
  const k = `${h.marcador.nosotros},${h.marcador.ellos}`; D.set(k, (D.get(k) || 0) + 1);
}
const dist = [...D].map(([k, v]) => { const [x, y] = k.split(',').map(Number); return { x, y, p: v / N }; });
// E[a][b][m]: probabilidad de que gane la pareja con «a» piedras (contra «b»), m = 1 si esa pareja es mano en la mano que empieza
const E = [...Array(OBJ)].map(() => [...Array(OBJ)].map(() => [0, 0]));
const valor = (a, b, m) => a >= OBJ && b >= OBJ ? 0.5 : a >= OBJ ? 1 : b >= OBJ ? 0 : E[a][b][m];
for (let s = 2 * OBJ - 2; s >= 0; s--) for (let a = Math.min(OBJ - 1, s); a >= 0 && s - a < OBJ; a--) {
  const b = s - a;
  for (const m of [0, 1]) {
    let v = 0;
    for (const { x, y, p } of dist) { const [ga, gb] = m ? [x, y] : [y, x]; v += p * valor(a + ga, b + gb, 1 - m); }
    E[a][b][m] = v;
  }
}
const r3 = x => Math.round(x * 1000) / 1000;
const media = dist.reduce((s, d) => s + d.p * (d.x + d.y), 0), manoMedia = dist.reduce((s, d) => s + d.p * (d.x - d.y), 0);
fs.writeFileSync(path.join(__dirname, 'partida.json'), JSON.stringify({ nota: `E[a][b][m]: prob. de ganar con a piedras contra b; m=1 si eres mano en la mano que empieza. ${N} manos simuladas.`, E: E.map(f => f.map(c => c.map(r3))) }) + '\n');
console.log(`Piedras por mano: ${media.toFixed(2)} en total, ventaja de la pareja mano ${manoMedia.toFixed(2)}.`);
console.log(`0-0 siendo mano: ${r3(E[0][0][1])} · 0-0 sin ser mano: ${r3(E[0][0][0])} · 20-20 mano: ${r3(E[20][20][1])} · 35-20: ${r3(E[35][20][0])} · 20-35: ${r3(E[20][35][0])} · 38-38 mano: ${r3(E[38][38][1])}`);
