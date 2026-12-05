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
const fuerzaGrande = (ctx, quien) => lectura(ctx, quien, [0], PERS.prudente.tipos).listas[0].reduce((a, h) => a + (h.c[7] >= 2 ? h.w : 0), 0);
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
  const uno = lectura(ctxDe(cartas, envGrande), 1, [0, 2], PERS.prudente.tipos).tipos;
  const todo = lectura(ctxDe(cartas, [...envGrande, { seat: 0, lance: 'chica', tipo: 'envido' }, { seat: 0, lance: 'pares', tipo: 'declara', si: false },
    { seat: 2, lance: 'pares', tipo: 'declara', si: true }, { seat: 0, lance: 'punto', tipo: 'envido' }, { seat: 2, lance: 'punto', tipo: 'envido' }]), 1, [0, 2], PERS.prudente.tipos).tipos;
  ok(uno.honesto > 0.5, 'Un envite a grande no te convierte en farolero', `honesto ${(uno.honesto * 100).toFixed(0)} %`);
  ok(todo.honesto < uno.honesto && todo.loco + todo.farolero > 0.5, 'Envidar grande, chica y punto seguidos te hace sospechoso', `farolero + loco ${((todo.loco + todo.farolero) * 100).toFixed(0)} %`);
}
// 3. Un farol a grande cuando los rivales han pasado: al prudente le cuela, el pegón lo caza
{
  const cartas = [['4o', '5o', '6o', '7o'], ['Rc', 'Cb', '6b', '4e'], ['Ac', 'Ab', '5c', '4c'], ['Sc', 'Co', '7e', '5b']];
  // Hablan tú (paso), el rival 1 (paso) y tu compañera, que farolea sin reyes
  const logF = [{ seat: 0, lance: 'grande', tipo: 'paso' }, { seat: 1, lance: 'grande', tipo: 'paso' }, { seat: 2, lance: 'grande', tipo: 'envido' }];
  const pru = decidir(ctxDe(cartas, logF, 'prudente'), 3, 'grande', { n: 2, previa: 1 });
  const peg = decidir(ctxDe(cartas, logF, 'pegon'), 3, 'grande', { n: 2, previa: 1 });
  ok(pru.accion === 'noquiero', 'Farol de tu compañera a grande: el prudente con S C 7 5 no lo quiere', `P ${pru.P}`);
  ok(peg.accion !== 'noquiero', 'El mismo farol: el pegón lo quiere', `P ${peg.P}, ${peg.accion}`);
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
if (fallos) { console.error(`\n${fallos} comprobación(es) fallan`); process.exit(1); }
console.log('\nTodo bien.');
