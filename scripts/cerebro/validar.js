#!/usr/bin/env node
// Banco de pruebas del cerebro: juega miles de manos aleatorias (siempre las mismas: semilla fija)
// contra varios estilos de jugador y mide si los rivales leen bien y responden mejor que un guion fijo.
//   node scripts/cerebro/validar.js [--manos 3000] [--md informe.md]
'use strict';
const fs = require('fs');
const M = require('./mus.js');
const { jugarMano } = require('./motor.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const N = +(arg('manos') || 3000);

// Generador pseudoaleatorio con semilla (mulberry32): mismas manos en cada ejecución
const rngDe = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BARAJA = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n; k++) BARAJA.push(i); });
function repartir(rng) {
  const b = BARAJA.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return [0, 1, 2, 3].map(s => { const c = Array(8).fill(0); b.slice(s * 4, s * 4 + 4).forEach(r => c[r]++); return c; });
}
const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;

// Estilos de jugador (también juegan por la compañera). Un humano solo ve sus cartas.
function estilo(tipo, rng) {
  return sit => {
    const n = nivel(sit.lance, sit.cartas), ap = sit.apuesta, tarde = Math.max(sit.ctx.marcador.nosotros, sit.ctx.marcador.ellos) >= 30;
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
const ESTILOS = { honesto: 'Juega limpio: envida con mano fuerte, quiere con mano decente', farolero: 'Como el honesto, pero envida sin mano un 35 % de las veces', pegon: 'Envida y quiere con cualquier cosa', miedoso: 'Solo envida con mano muy fuerte', todo: 'Envida todos los lances, tenga lo que tenga (historia incoherente)' };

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
  'prudente sin lectura': { pers: 'prudente', opciones: { sinLectura: true } },
  'prudente sin bloqueo': { pers: 'prudente', opciones: { sinBloqueo: true } },
};

function medir(nombreRival, tipoEstilo) {
  const R = typeof nombreRival === 'string' ? RIVALES[nombreRival] : nombreRival, rng = rngDe(12345), rngEstilo = rngDe(999);
  const m = { manos: 0, dif: 0, brier: 0, nP: 0, resp: { farol: [0, 0], real: [0, 0] }, cazados: [0, 0], rivFaroles: [0, 0] };
  for (let i = 0; i < N; i++) {
    const manos = repartir(rng), mano = Math.floor(rng() * 4), jugador = Math.floor(rng() * 4);
    const base = [10, 20, 25, 30, 34].at(Math.floor(rng() * 5)), score = { nosotros: base + Math.floor(rng() * 5), ellos: base + Math.floor(rng() * 5) };
    const equipos = [0, 1, 2, 3].map(s => s % 2 === jugador % 2 ? 'nosotros' : 'ellos');
    const personalidad = {}, ajustes = {}; [0, 1, 2, 3].filter(s => equipos[s] === 'ellos').forEach(s => { personalidad[s] = R.pers || 'prudente'; if (R.aj) ajustes[s] = R.aj; });
    const pol = estilo(tipoEstilo, rngEstilo);
    const h = jugarMano({ manos, mano, jugador, equipos, score, objetivo: 40, personalidad, ajustes, opciones: R.opciones, decideRival: R.decideRival, politica: pol, politicaComp: pol });
    m.manos++; m.dif += h.dif;
    const ganaRival = l => h.ganadores[l] != null && equipos[h.ganadores[l]] === 'ellos';
    let apuestaMia = null;
    for (const e of h.todo) {
      if (e.razon && typeof e.razon.P === 'number' && h.ganadores[e.lance] != null) { m.brier += (e.razon.P - (ganaRival(e.lance) ? 1 : 0)) ** 2; m.nP++; }
      if (e.mio) apuestaMia = e;
      else if (e.responde && apuestaMia && apuestaMia.lance === e.lance && equipos[e.seat] === 'ellos') {
        const ve = e.razon.accion !== 'noquiero', bien = ve === ganaRival(e.lance);
        const k = apuestaMia.farol ? 'farol' : 'real'; m.resp[k][0] += bien ? 1 : 0; m.resp[k][1]++;
        if (apuestaMia.farol) { m.cazados[0] += ve ? 1 : 0; m.cazados[1]++; }
        apuestaMia = null;
      }
      if (e.razon && e.razon.farol) { m.rivFaroles[1]++; }
    }
  }
  return m;
}

if (require.main !== module) { module.exports = { medir, ESTILOS }; return; }
const pct = (a, b) => b ? `${Math.round(100 * a / b)} %` : '—';
const lineas = [];
const out = s => { lineas.push(s); console.log(s); };
out(`# Banco de pruebas del cerebro de rivales\n\n${N} manos aleatorias por combinación (semilla fija). Cada mano se juega de grande a juego; piedras por mano a favor de los rivales (más es mejor para ellos).\n`);
for (const tipo of Object.keys(ESTILOS)) {
  out(`## Jugador ${tipo}: ${ESTILOS[tipo]}\n`);
  out('| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |');
  out('| --- | --- | --- | --- | --- | --- | --- |');
  for (const r of Object.keys(RIVALES)) {
    const m = medir(r, tipo);
    out(`| ${r} | ${(-m.dif / m.manos).toFixed(2)} | ${pct(...m.resp.farol)} | ${pct(...m.resp.real)} | ${pct(...m.cazados)} | ${m.nP ? (m.brier / m.nP).toFixed(3) : '—'} | ${m.rivFaroles[1]} |`);
  }
  out('');
}
if (arg('md')) fs.writeFileSync(arg('md'), lineas.join('\n') + '\n');
