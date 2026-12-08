#!/usr/bin/env node
// ¿Quiere lo bastante? Un farol puro en grande o chica sale rentable si el rival rechaza más de (N − 1)/(N + 1)
// de los envites. Aquí el jugador envida N a grande con cualquier mano (y a chica si la grande no se envidó) y se
// cuenta cuántas veces lo quiere el rival, sumando todas sus manos. Órdago: a 0-0.
//   node scripts/cerebro/mdf.js [--manos 400]
'use strict';
const { jugarMano } = require('./motor.js');
const { repartir, rngDe } = require('./validar.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const N = +(arg('manos') || 400);
const PRUEBAS = [{ n: 2, minimo: 1 / 3 }, { n: 5, minimo: 2 / 3 }, { n: 10, minimo: 9 / 11 }, { n: "órdago", minimo: 0.9 }]; // minimo = lo más que puede rechazar
const pers = (arg('rivales') || 'prudente,farolero,pegon').split(',');
const pct = x => `${Math.round(x * 100)} %`;
console.log(`| Apuesta del jugador | Debe querer al menos | ${pers.join(' | ')} |`);
console.log(`| --- | --- | ${pers.map(() => '---').join(' | ')} |`);
for (const { n, minimo } of PRUEBAS) {
  const fila = pers.map(p => {
    const rng = rngDe(777); let vistos = 0, total = 0;
    for (let i = 0; i < N; i++) {
      const manos = repartir(rng), mano = Math.floor(rng() * 4), jugador = Math.floor(rng() * 4);
      const equipos = [0, 1, 2, 3].map(s => s % 2 === jugador % 2 ? 'nosotros' : 'ellos');
      const base = n === 'órdago' ? 0 : Math.floor(rng() * 11), score = { nosotros: base, ellos: base };
      const personalidad = {}; [0, 1, 2, 3].filter(s => equipos[s] === 'ellos').forEach(s => personalidad[s] = p);
      let hecho = false;
      const politica = sit => {
        if (!sit.apuesta) {
          if (hecho || !['grande', 'chica'].includes(sit.lance)) return 'Paso';
          hecho = true; return n === 'órdago' ? 'Órdago' : n === 2 ? 'Envido' : `Envido ${n}`;
        }
        return 'No quiero';
      };
      const h = jugarMano({ manos, mano, jugador, equipos, score, objetivo: 40, personalidad, envites: [5, 10], politica, politicaComp: sit => sit.apuesta ? 'No quiero' : 'Paso' });
      const mio = h.todo.findIndex(e => e.mio);
      if (mio < 0) continue;
      const r = h.todo.slice(mio + 1).find(e => e.responde);
      if (!r) continue;
      total++; if (r.razon.accion !== 'noquiero') vistos++;
    }
    return { v: vistos / total, ok: vistos / total >= (1 - minimo) - 1e-9 };
  });
  console.log(`| ${n === 'órdago' ? 'Órdago a 0-0' : `Envite de ${n}`} | ${pct(1 - minimo)} | ${fila.map(f => `${pct(f.v)} ${f.ok ? '✓' : '✗'}`).join(' | ')} |`);
}
