#!/usr/bin/env node
// Banco de pruebas del cerebro: juega manos aleatorias (siempre las mismas: semilla fija) contra varios estilos de
// jugador, también algunos que el rival no tiene en su modelo, y mide cuánta probabilidad de ganar la PARTIDA gana o
// pierde el rival en cada mano (un órdago no se puede medir en piedras).
//   node scripts/cerebro/validar.js [--manos 600] [--estilos honesto,ordago] [--rivales "guion fijo,cerebro prudente"] [--md informe.md]
'use strict';
const fs = require('fs');
const M = require('./mus.js');
const { jugarMano } = require('./motor.js');
const { partida } = require('./cerebro.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const N = +(arg('manos') || 600);

// Generador pseudoaleatorio con semilla (mulberry32): mismas manos en cada ejecución
const rngDe = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BARAJA = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n; k++) BARAJA.push(i); });
function repartir(rng) {
  const b = BARAJA.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return [0, 1, 2, 3].map(s => { const c = Array(8).fill(0); b.slice(s * 4, s * 4 + 4).forEach(r => c[r]++); return c; });
}
const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;

// Estilos de jugador (también juegan por la compañera). Un humano solo ve sus cartas, salvo «porcomp».
function estilo(tipo, rng) {
  if (typeof tipo === 'object') return simple(tipo, rng);
  return sit => {
    let n = nivel(sit.lance, sit.cartas);
    const ap = sit.apuesta, tarde = Math.max(sit.ctx.marcador.nosotros, sit.ctx.marcador.ellos) >= 30;
    if (tipo === 'porcomp') n = Math.max(n, nivel(sit.lance, sit.ctx.manos[(sit.seat + 2) % 4])); // sabe las de su compañera (señas)
    if (tipo === 'ordago') return !ap ? 'Órdago' : 'Quiero';
    if (!ap) {
      if (tipo === 'todo') return 'Envido';
      if (n === 3 && tarde && tipo !== 'miedoso') return 'Órdago';
      if (tipo === 'pegon') return n >= 1 ? 'Envido' : 'Paso';
      if (tipo === 'miedoso') return n >= 3 ? 'Envido' : 'Paso';
      if (n >= 2) return 'Envido';
      if (tipo === 'farolero' && rng() < 0.35) return 'Envido';
      return 'Paso';
    }
    if (ap.ordago) return n >= (tipo === 'pegon' ? 2 : 3) ? 'Quiero' : 'No quiero';
    if (tipo === 'pegon' || tipo === 'todo') return n >= 1 || ap.n <= 2 ? 'Quiero' : 'No quiero';
    if (tipo === 'miedoso') return n >= 2 ? 'Quiero' : 'No quiero';
    return n >= (ap.n > 2 ? 2 : 1) ? 'Quiero' : 'No quiero';
  };
}
// Estrategia sencilla con parámetros (para buscar la que más le saca a cada rival):
// e = nivel desde el que envida (4 = nunca), q = nivel desde el que quiere, o = nivel desde el que echa órdago
// (4 = nunca), oq = nivel desde el que ve órdagos, f = probabilidad de farol
function simple({ e, q, o, oq, f }, rng) {
  return sit => {
    const n = nivel(sit.lance, sit.cartas), ap = sit.apuesta;
    if (!ap) return n >= o ? 'Órdago' : n >= e || rng() < f ? 'Envido' : 'Paso';
    if (ap.ordago) return n >= oq ? 'Quiero' : 'No quiero';
    return n >= q ? 'Quiero' : 'No quiero';
  };
}
const ESTILOS = {
  honesto: 'Juega limpio: envida con mano fuerte, quiere con mano decente',
  farolero: 'Como el honesto, pero envida sin mano un 35 % de las veces',
  pegon: 'Envida y quiere con cualquier cosa',
  miedoso: 'Solo envida con mano muy fuerte',
  todo: 'Envida todos los lances, tenga lo que tenga (historia incoherente)',
  ordago: 'Fuera del modelo: echa órdago en todos los lances y lo quiere todo',
  porcomp: 'Fuera del modelo: juega con las cartas de los dos (envida y quiere por su compañera)',
};

// Rival de comparación: guion fijo por sus propias cartas, sin leer nada
const guion = (ctx, seat, lance, apuesta) => {
  const n = nivel(lance, ctx.manos[seat]);
  if (!apuesta) return { accion: n >= 2 ? 'envido' : 'paso', n: 2, razon: 'guion' };
  if (apuesta.ordago) return { accion: n >= 3 ? 'quiero' : 'noquiero', razon: 'guion' };
  return { accion: n >= 1 ? 'quiero' : 'noquiero', razon: 'guion' };
};
const RIVALES = {
  'guion fijo': { decideRival: guion },
  'cerebro prudente': { pers: 'prudente' },
  'cerebro farolero': { pers: 'farolero' },
  'cerebro pegón': { pers: 'pegon' },
};

function medir(nombreRival, tipoEstilo, n = N, semilla = 12345) {
  const R = typeof nombreRival === 'string' ? RIVALES[nombreRival] : nombreRival, rng = rngDe(semilla), rngEstilo = rngDe(999);
  const m = { manos: 0, dif: 0, dW: 0, resp: { farol: [0, 0], real: [0, 0] }, cazados: [0, 0], rivFaroles: 0, ordagos: [0, 0], ordRival: [0, 0] };
  for (let i = 0; i < n; i++) {
    const manos = repartir(rng), mano = Math.floor(rng() * 4), jugador = Math.floor(rng() * 4);
    const base = [0, 10, 20, 25, 30, 34].at(Math.floor(rng() * 6)), score = { nosotros: base + Math.floor(rng() * 5), ellos: base + Math.floor(rng() * 5) };
    const equipos = [0, 1, 2, 3].map(s => s % 2 === jugador % 2 ? 'nosotros' : 'ellos');
    const personalidad = {}, ajustes = {}; [0, 1, 2, 3].filter(s => equipos[s] === 'ellos').forEach(s => { personalidad[s] = R.pers || 'prudente'; if (R.aj) ajustes[s] = R.aj; });
    const pol = estilo(tipoEstilo, rngEstilo);
    const h = jugarMano({ manos, mano, jugador, equipos, score, objetivo: 40, personalidad, ajustes, opciones: R.opciones, decideRival: R.decideRival, politica: pol, politicaComp: pol });
    m.manos++; m.dif += h.dif;
    // Probabilidad de ganar la partida de los rivales antes y después de la mano
    const antes = partida(score.ellos, score.nosotros, equipos[mano] === 'ellos', 40);
    const despues = partida(h.marcador.ellos, h.marcador.nosotros, equipos[(mano + 1) % 4] === 'ellos', 40);
    m.dW += despues - antes;
    const ganaRival = l => h.ganadores[l] != null && equipos[h.ganadores[l]] === 'ellos';
    let apuestaMia = null;
    for (const e of h.todo) {
      if (e.mio) apuestaMia = e;
      else if (e.responde && apuestaMia && apuestaMia.lance === e.lance && equipos[e.seat] === 'ellos') {
        const ve = e.razon.accion !== 'noquiero', bien = ve === ganaRival(e.lance);
        const k = apuestaMia.farol ? 'farol' : 'real'; m.resp[k][0] += bien ? 1 : 0; m.resp[k][1]++;
        if (apuestaMia.farol) { m.cazados[0] += ve ? 1 : 0; m.cazados[1]++; }
        if (e.aOrdago) { m.ordagos[0] += ve ? 1 : 0; m.ordagos[1]++; }
        apuestaMia = null;
      }
      if (e.razon && e.razon.farol) m.rivFaroles++;
      if (e.razon && e.razon.accion === 'ordago') m.ordRival[0]++;
    }
  }
  return m;
}

module.exports = { medir, ESTILOS, RIVALES, estilo, repartir, rngDe, nivel };
if (require.main !== module) return;
const pct = (a, b) => b ? `${Math.round(100 * a / b)} %` : '—';
const lineas = [];
const out = s => { lineas.push(s); console.log(s); };
const estilos = arg('estilos') ? arg('estilos').split(',') : Object.keys(ESTILOS);
const rivales = arg('rivales') ? arg('rivales').split(',') : Object.keys(RIVALES);
if (!arg('estilos')) out(`# Banco de pruebas del cerebro de rivales\n\n${N} manos aleatorias por combinación (semilla fija), con marcadores de 0 a 38. «Partida» = puntos de probabilidad de ganar la partida que gana el rival por mano (más es mejor para él).\n`);
for (const tipo of estilos) {
  out(`## Jugador ${tipo}: ${ESTILOS[tipo]}\n`);
  out('| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |');
  out('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rivales) {
    const m = medir(r, tipo);
    out(`| ${r} | ${(100 * m.dW / m.manos).toFixed(2)} | ${(-m.dif / m.manos).toFixed(2)} | ${pct(...m.resp.farol)} | ${pct(...m.resp.real)} | ${pct(...m.cazados)} | ${pct(...m.ordagos)} | ${m.rivFaroles} | ${m.ordRival[0]} |`);
  }
  out('');
}
if (arg('md')) fs.writeFileSync(arg('md'), lineas.join('\n') + '\n');
