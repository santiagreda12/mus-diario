#!/usr/bin/env node
// Comprobaciones del cerebro en situaciones concretas: node scripts/cerebro/pruebas.js
'use strict';
const M = require('./mus.js');
const { decidir, lectura } = require('./cerebro.js');
const PERS = require('./personalidades.json');
let fallos = 0;
const ok = (cond, texto, detalle) => { console.log(`${cond ? '✓' : '✗'} ${texto}${detalle ? `  (${detalle})` : ''}`); if (!cond) fallos++; };
// Mesa: asiento 0 = tú (mano), 1 y 3 rivales, 2 tu compañera
const ctxDe = (cartas, log, personalidad = 'prudente', marcador = { nosotros: 20, ellos: 20 }) => ({
  manos: cartas.map(M.deCartas), orden: [0, 1, 2, 3], log, senas: false, jugador: 0, equipo: s => s % 2 ? 'ellos' : 'nosotros',
  personalidad: { 1: personalidad, 3: personalidad }, ajustes: {}, marcador, objetivo: 40, opciones: {}, conocidas: q => [q] });
const fuerzaGrande = (ctx, quien) => lectura(ctx, quien, PERS.prudente.tipos).listas[1].reduce((a, h) => a + (h.c[7] >= 2 ? h.w : 0), 0);
const envGrande = [{ seat: 0, lance: 'grande', tipo: 'envido' }];

// 1. Bloqueo: con tres reyes en la mano, tu envite a grande es menos creíble
{
  const conReyes = ctxDe([['Ao', '4o', '5o', '6o'], ['Rc', 'Rb', '3e', 'Ab'], ['7c', '7b', 'Sc', 'Cb'], ['4c', '5c', '6c', '7o']], envGrande);
  const sinReyes = ctxDe([['Ao', '4o', '5o', '6o'], ['4b', '5b', '6b', '7e'], ['7c', '7b', 'Sc', 'Cb'], ['Rc', 'Rb', '3e', 'Ab']], envGrande);
  const a = fuerzaGrande(conReyes, 1), b = fuerzaGrande(sinReyes, 1);
  ok(a < b, 'Bloqueo: el rival con R R R te cree menos el envite a grande que el rival sin reyes', `te ve 2+ reyes: ${a.toFixed(2)} frente a ${b.toFixed(2)}`);
}
// 2. Estilo: quien envida todo pasa a leerse como farolero o loco; quien envida una vez sigue siendo honesto
{
  const cartas = [['Ao', '4o', '5o', '6o'], ['4b', '5b', '6b', '7e'], ['7c', '7b', 'Sc', 'Cb'], ['Rc', 'Rb', '3e', 'Ab']];
  const uno = lectura(ctxDe(cartas, envGrande), 1, PERS.prudente.tipos).tipos;
  const todo = lectura(ctxDe(cartas, [...envGrande, { seat: 0, lance: 'chica', tipo: 'envido' }, { seat: 0, lance: 'pares', tipo: 'declara', si: false },
    { seat: 2, lance: 'pares', tipo: 'declara', si: true }, { seat: 0, lance: 'punto', tipo: 'envido' }, { seat: 2, lance: 'punto', tipo: 'envido' }]), 1, PERS.prudente.tipos).tipos;
  ok(uno.honesto > Math.max(uno.farolero, uno.loco, uno.miedoso), 'Un envite a grande no te convierte en farolero: honesto sigue siendo lo más creíble', `honesto ${(uno.honesto * 100).toFixed(0)} %`);
  ok(todo.honesto < uno.honesto && todo.loco + todo.farolero > 0.5, 'Envidar grande, chica y punto seguidos te hace sospechoso', `farolero + loco ${((todo.loco + todo.farolero) * 100).toFixed(0)} %`);
}
// 3. Un farol a grande cuando los rivales han pasado: con 7 6 5 A al prudente le cuela; con S C 7 5 lo quiere (defensa mínima)
{
  const cartas = [['4o', '5o', '6o', '7o'], ['Rc', 'Cb', '6b', '4e'], ['Ac', 'Ab', '5c', '4c'], ['7e', '6c', '5b', 'Ao']];
  const cartas2 = [['4o', '5o', '6o', '7o'], ['Rc', 'Cb', '6b', '4e'], ['Ac', 'Ab', '5c', '4c'], ['Sc', 'Co', '7e', '5b']];
  // Hablan tú (paso), el rival 1 (paso) y tu compañera, que farolea sin reyes
  const logF = [{ seat: 0, lance: 'grande', tipo: 'paso' }, { seat: 1, lance: 'grande', tipo: 'paso' }, { seat: 2, lance: 'grande', tipo: 'envido' }];
  const pru = decidir(ctxDe(cartas, logF, 'prudente'), 3, 'grande', { n: 2, previa: 1 });
  const def = decidir(ctxDe(cartas2, logF, 'prudente'), 3, 'grande', { n: 2, previa: 1 });
  ok(pru.accion === 'noquiero', 'Farol de tu compañera a grande: el prudente con 7 6 5 A no lo quiere', `P ${pru.P}`);
  ok(def.accion !== 'noquiero', 'El mismo farol: con S C 7 5 lo quiere para que el farol no salga gratis', def.razon);
}
// 4. Determinismo: misma situación, misma respuesta
{
  const cartas = [['Rc', '3b', 'Cc', 'Co'], ['Re', 'Rb', '3e', 'Ab'], ['Ao', '2c', '4e', '5b'], ['So', 'Sb', '7c', '6o']];
  const a = JSON.stringify(decidir(ctxDe(cartas, envGrande, 'farolero'), 1, 'grande', { n: 2, previa: 1 }));
  const b = JSON.stringify(decidir(ctxDe(cartas, envGrande, 'farolero'), 1, 'grande', { n: 2, previa: 1 }));
  ok(a === b, 'Determinista: la misma situación da la misma decisión');
}
// 5. Marcador: si no querer le da la partida al otro, quiere
{
  const cartas = [['Rc', '3b', 'Cc', 'Co'], ['4e', '5b', '6c', '7b'], ['Ao', '2c', '4c', '5c'], ['So', 'Sb', '7c', '6o']];
  const d = decidir(ctxDe(cartas, envGrande, 'prudente', { nosotros: 39, ellos: 20 }), 1, 'grande', { n: 2, previa: 1 });
  ok(d.accion === 'quiero', 'A 39 tuyos, no querer te da la partida: el rival quiere aunque vaya mal', d.razon);
}
// 6. Órdago a 0-0: no querer apenas cuesta una piedra, pero la partida está entera; con R R ve el órdago, sin reyes no
{
  const ordG = [{ seat: 0, lance: 'grande', tipo: 'ordago' }];
  const conRR = ctxDe([['Ao', '4o', '5o', '6o'], ['Rc', 'Rb', '6b', '4e'], ['7c', '7b', 'Sc', 'Cb'], ['4c', '5c', '6c', '7o']], ordG, 'prudente', { nosotros: 0, ellos: 0 });
  const sinR = ctxDe([['Ao', '4o', '5o', '6o'], ['Sb', 'Cc', '6b', '4e'], ['7c', '7b', 'Sc', 'Cb'], ['4c', '5c', '6c', '7o']], ordG, 'prudente', { nosotros: 0, ellos: 0 });
  const a = decidir(conRR, 1, 'grande', { n: 2, previa: 1, ordago: true }), b = decidir(sinR, 1, 'grande', { n: 2, previa: 1, ordago: true });
  ok(a.accion === 'quiero', 'Órdago a grande a 0-0: el prudente con R R 6 4 lo ve', a.razon);
  ok(b.accion === 'noquiero', 'El mismo órdago con S C 6 4: no lo ve', b.razon);
}
// 7. Dos órdagos en la misma mano: te lee como loco
{
  const cartas = [['Ao', '4o', '5o', '6o'], ['Rc', 'Rb', '6b', '4e'], ['7c', '7b', 'Sc', 'Cb'], ['4c', '5c', '6c', '7o']];
  const dos = lectura(ctxDe(cartas, [{ seat: 0, lance: 'grande', tipo: 'ordago' }, { seat: 0, lance: 'chica', tipo: 'ordago' }]), 1, PERS.prudente.tipos).tipos;
  ok(dos.loco > 0.4, 'Dos órdagos en una mano: el rival te lee como loco', `loco ${Math.round(dos.loco * 100)} %`);
}
// 8. Coherencia entre cantidades: si no quiere N, tampoco quiere más (en muchas situaciones distintas)
{
  const BAR = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n; k++) BAR.push(i); });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let malas = 0, total = 0;
  for (let t = 0; t < 40; t++) {
    const b = BAR.slice(); for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [b[k], b[j]] = [b[j], b[k]]; }
    const manos = [0, 1, 2, 3].map(s => { const c = Array(8).fill(0); b.slice(s * 4, s * 4 + 4).forEach(r => c[r]++); return c; });
    const lance = ['grande', 'chica'][t % 2], pers = ['prudente', 'farolero', 'pegon'][t % 3];
    const ctx = { ...ctxDe([[], [], [], []], [{ seat: 0, lance, tipo: 'envido' }], pers, { nosotros: 10, ellos: 10 }), manos };
    const quiere = [2, 5, 10].map(n => decidir({ ...ctx, log: [{ seat: 0, lance, tipo: 'envido', n }] }, 1, lance, { n, previa: 1 }).accion !== 'noquiero');
    total++; if ((!quiere[0] && (quiere[1] || quiere[2])) || (!quiere[1] && quiere[2])) malas++;
  }
  ok(malas <= 2, 'Quiere 2, no quiere 5 y quiere 10: casi nunca', `${malas} de ${total} situaciones incoherentes`);
}
// 9. Seña pillada: si el rival te ha pillado «duples», tu envite a pares no lo engaña
{
  const cartas = [['Rc', 'Rb', 'Cc', 'Co'], ['Sc', 'Sb', '7e', '6o'], ['Ao', '2c', '4e', '5b'], ['Re', '3e', '3o', 'Ab']];
  const sin = lectura(ctxDe(cartas, []), 1, PERS.prudente.tipos).listas[1];
  const con = lectura(ctxDe(cartas, [{ seat: 0, tipo: 'sena', sena: 'duples', lance: 'mus' }]), 1, PERS.prudente.tipos).listas[1];
  const pd = l => l.reduce((a, h) => a + (M.valor('pares', h.c) >= 300 ? h.w : 0), 0);
  ok(pd(con) > 0.999 && pd(sin) < 0.2, 'Seña pillada «duples»: el rival sabe que llevas duples', `antes ${Math.round(pd(sin) * 100)} %, después ${Math.round(pd(con) * 100)} %`);
}
if (fallos) { console.error(`\n${fallos} comprobación(es) fallan`); process.exit(1); }
console.log('\nTodo bien.');
