#!/usr/bin/env node
// ¿Cuánto le saca a cada rival el mejor truco sencillo? Prueba una rejilla de estrategias simples (desde qué
// mano envida, quiere, echa y ve órdagos, y cuánto farolea) y se queda con la que más probabilidad de partida gana.
//   node scripts/cerebro/busqueda.js --rival "cerebro prudente" [--manos 100] [--final 600]
'use strict';
const { medir } = require('./validar.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const rival = arg('rival') || 'cerebro prudente', n = +(arg('manos') || 100), nf = +(arg('final') || 600);
const rejilla = [];
for (const e of [1, 2, 3, 4]) for (const q of [0, 1, 2, 3]) for (const o of [3, 4]) for (const oq of [2, 3]) for (const f of [0, 0.3]) rejilla.push({ e, q, o, oq, f });
const txt = s => `envida desde ${s.e > 3 ? 'nunca' : s.e}, quiere desde ${s.q}, órdago ${s.o > 3 ? 'nunca' : 'con ' + s.o}, ve órdagos desde ${s.oq}, farol ${s.f * 100} %`;
const res = rejilla.map(s => { const m = medir(rival, s, n, 5151); return { s, v: -m.dW / m.manos }; }).sort((a, b) => b.v - a.v);
const top = res.slice(0, 3).map(({ s }) => { const m = medir(rival, s, nf, 8080); return { s, v: -m.dW / m.manos, p: m.dif / m.manos }; }).sort((a, b) => b.v - a.v);
console.log(JSON.stringify({ rival, mejor: top.map(t => ({ estrategia: txt(t.s), partida: +(100 * t.v).toFixed(2), piedras: +t.p.toFixed(2) })) }));
