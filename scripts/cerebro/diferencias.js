#!/usr/bin/env node
// ¿Cuánto se distinguen las personalidades? Juega manos aleatorias con un jugador honesto y, en cada decisión
// de un rival, pregunta a las tres personalidades qué harían en esa misma situación.
//   node scripts/cerebro/diferencias.js [--manos 1000]
'use strict';
const M = require('./mus.js');
const { decidir, PERSONALIDADES } = require('./cerebro.js');
const { jugarMano } = require('./motor.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const N = +(arg('manos') || 1000);
const rngDe = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BARAJA = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n; k++) BARAJA.push(i); });
const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;
const rng = rngDe(4242), rngJ = rngDe(77), nombres = Object.keys(PERSONALIDADES);
const cuenta = { total: 0, distintas: 0, porSit: {}, acciones: Object.fromEntries(nombres.map(n => [n, {}])) };
const politica = sit => { // jugador que juega limpio y a veces farolea
  const n = nivel(sit.lance, sit.cartas);
  if (!sit.apuesta) return n >= 2 || rngJ() < 0.15 ? 'Envido' : 'Paso';
  return n >= (sit.apuesta.ordago ? 3 : 1) ? 'Quiero' : 'No quiero';
};
for (let i = 0; i < N; i++) {
  const b = BARAJA.slice(); for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [b[k], b[j]] = [b[j], b[k]]; }
  const manos = [0, 1, 2, 3].map(s => { const c = Array(8).fill(0); b.slice(s * 4, s * 4 + 4).forEach(r => c[r]++); return c; });
  const score = { nosotros: 15 + Math.floor(rng() * 15), ellos: 15 + Math.floor(rng() * 15) };
  const equipos = ['nosotros', 'ellos', 'nosotros', 'ellos'];
  const espia = (ctx, seat, lance, ap) => {
    const r = nombres.map(n => decidir({ ...ctx, personalidad: { ...ctx.personalidad, [seat]: n } }, seat, lance, ap).accion);
    const sit = ap ? (ap.ordago ? 'ante órdago' : 'ante envite') : 'habla él';
    const s = cuenta.porSit[sit] = cuenta.porSit[sit] || [0, 0];
    s[0]++; cuenta.total++; if (new Set(r).size > 1) { s[1]++; cuenta.distintas++; }
    nombres.forEach((n, k) => { const a = cuenta.acciones[n]; a[sit + ': ' + r[k]] = (a[sit + ': ' + r[k]] || 0) + 1; });
    return decidir(ctx, seat, lance, ap);
  };
  jugarMano({ manos, mano: i % 4, jugador: 0, equipos, score, objetivo: 40, personalidad: { 1: 'prudente', 3: 'prudente' }, decideRival: espia, politica, politicaComp: politica });
}
const pct = (a, b) => `${Math.round(100 * a / b)} %`;
console.log(`Decisiones de rival: ${cuenta.total}. Las tres personalidades no coinciden en ${pct(cuenta.distintas, cuenta.total)}.`);
for (const [s, [n, d]] of Object.entries(cuenta.porSit)) console.log(`  ${s}: no coinciden en ${pct(d, n)} (${n} casos)`);
for (const n of nombres) {
  const a = cuenta.acciones[n], tot = k => Object.entries(a).filter(([x]) => x.startsWith(k)).reduce((s, [, v]) => s + v, 0);
  console.log(`${n}: ` + Object.entries(a).sort().map(([k, v]) => `${k} ${pct(v, tot(k.split(':')[0]))}`).join(' · '));
}
