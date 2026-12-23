#!/usr/bin/env node
// Jugada teórica «con todo lo que se ve en la mesa»: probabilidad de ganar la PARTIDA con cada opción, desde la silla del
// jugador y contra rivales normales.
//
// Usa: tus cartas, el marcador, lo ya cobrado y lo pendiente (en el orden del recuento), y lo que sugieren los pases,
// envites, cortes y señas que ha visto toda la mesa. No usa: las cartas ocultas ni el guion o la personalidad de la mano.
// Cómo: reparte miles de veces las cartas que no ves, da más peso a los repartos que cuadran con lo que ha pasado, y juega
// el resto con rivales normales (las TABLAS del cerebro). Lo que te queda por decidir lo juegas tú de la mejor forma fija que
// encuentra: se elige con la mitad de los repartos y se mide con la otra mitad, para no premiar la suerte.
// Límites: envites de 2 o 5; los rivales ajustan al marcador solo cuando se les echa órdago o un «no quiero» les pierde la partida.
'use strict';
const M = require('./mus.js');
const { prob, partida, TABLAS, nivel } = require('./cerebro.js');

const OBJ = 40;
// Tres mesas razonables: una jugada solo es error si lo es en las tres
const MESAS = {
  normal: { honesto: 0.6, farolero: 0.25, miedoso: 0.15 },
  prudente: { honesto: 0.5, miedoso: 0.5 },
  alegre: { honesto: 0.3, farolero: 0.5, loco: 0.2 },
};
function azar(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const elige = (fila, u) => { for (let i = 0; i < fila.length - 1; i++) { u -= fila[i]; if (u < 0) return i; } return fila.length - 1; };

// Estrategias fijas para un lance: qué haces si hablas tú o ella sin envite, qué contestas a un envite y a un órdago
const ESTR = [];
for (const yo of ['paso', 'envido', 'envido5', 'ordago']) for (const ella of ['paso', 'envido', 'ordago'])
  for (const resp of ['noquiero', 'quiero', 'resubo', 'ordago']) for (const ord of ['noquiero', 'quiero']) ESTR.push({ yo, ella, resp, ord });

// sit: { jugador, mano, cartas (las tuyas), marcador {nosotros, ellos}, log (lo público), lance (el actual),
//        turno (asiento que habla), apuesta (null o {n, previa, ordago, nivel, by}), hechos {lance: {estado, n, gana}},
//        filtro (reparto → bool: señas o cartas vistas), porElla (contestas por ella) }
function analiza(sit, mesa = 'normal', { N = 20000, seed = 7 } = {}) {
  const J = sit.jugador, C = (J + 2) % 4, orden = [0, 1, 2, 3].map(i => (sit.mano + i) % 4), nos = s => s === J || s === C;
  const yo = M.deCartas(sit.cartas), otros = [0, 1, 2, 3].filter(s => s !== J), rnd = azar(seed);
  const mazo = []; M.MAZO.forEach((n, i) => { for (let k = 0; k < n - yo[i]; k++) mazo.push(i); });
  const estilos = Object.entries(MESAS[mesa]);
  // 1. Repartos posibles, con su peso según lo visto
  const props = [], pesos = []; let W = 0;
  for (let t = 0; t < N * 60 && props.length < N * 8; t++) {
    for (let i = 0; i < 12; i++) { const j = i + Math.floor(rnd() * (mazo.length - i)); [mazo[i], mazo[j]] = [mazo[j], mazo[i]]; }
    const h = [null, null, null, null]; h[J] = yo;
    otros.forEach((s, k) => { const c = [0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 4; i++) c[mazo[k * 4 + i]]++; h[s] = c; });
    if (sit.filtro && !sit.filtro(h)) continue;
    const est = estilos[elige(estilos.map(e => e[1]), rnd())][0];
    let w = 1;
    for (const e of sit.log) if (e.seat !== J && !(e.seat === C && e.porTi)) { w *= prob(nos(e.seat) ? 'honesto' : est, e, h[e.seat]); if (!w) break; }
    if (w) { props.push({ h, est }); pesos.push(w); W += w; }
  }
  if (!props.length) throw new Error('ningún reparto cuadra');
  const D = []; { let i = 0, ac = pesos[0]; const u0 = rnd(); for (let k = 0; k < N; k++) { const u = (k + u0) / N * W; while (ac < u && i < props.length - 1) ac += pesos[++i]; D.push(props[i]); } }
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [D[i], D[j]] = [D[j], D[i]]; }
  const ess = W * W / pesos.reduce((a, x) => a + x * x, 0);
  // 2. Jugar un lance en un reparto. Resultado: [ya nuestras, ya suyas, al recuento nuestras, al recuento suyas, órdago (1/-1/0)]
  const eqE = partida(sit.marcador.ellos, sit.marcador.nosotros, !nos(orden[1]), OBJ);
  const aOrdago = p => { const x = Math.log(p / (1 - p)) + 4 * (0.5 - eqE); return 1 / (1 + Math.exp(-x)); }; // yendo muy por delante se ve menos
  const lanceReal = (l, d) => l !== 'juego' && l !== 'punto' ? l : orden.some(s => M.tiene('juego', d.h[s])) ? 'juego' : 'punto';
  const jugada = (l, c) => l === 'pares' ? M.piedrasPares(c) : l === 'juego' ? M.piedrasJuego(c) : 0;
  function cuenta(l, d, est) { // lo que se cobra al recuento
    let g = null, bk = -1;
    for (const s of orden) if (M.tiene(l, d.h[s])) { const k = M.valor(l, d.h[s]); if (k > bk) { bk = k; g = s; } }
    if (g == null) return [0, 0, 0, 0, 0];
    const conJ = l === 'pares' || l === 'juego' || l === 'punto', nq = est.estado === 'noquiero';
    const eq = nq && conJ ? est.gana === 'nosotros' : nos(g);
    let v = est.estado === 'quiero' ? est.n : est.estado === 'paso' && !conJ ? 1 : 0;
    if (l === 'punto') v++;
    if (conJ) for (const s of orden) if (nos(s) === eq) v += jugada(l, d.h[s]);
    if (nq && !conJ) v = 0;
    return [0, 0, eq ? v : 0, eq ? 0 : v, 0];
  }
  function juega(l0, d, E, r, ini) {
    const l = lanceReal(l0, d), parts = orden.filter(s => M.tiene(l, d.h[s]));
    if (!parts.some(nos) || parts.every(nos)) return cuenta(l, d, { estado: 'sin' });
    const yoJuego = parts.includes(J), tab = TABLAS;
    const fin = (estado, x, aN = 0, aE = 0) => { const c = cuenta(l, d, { estado, ...x }); c[0] = aN; c[1] = aE; return c; };
    const visto = () => { const c = cuenta(l, d, { estado: 'quiero', n: 1 }); return [0, 0, 0, 0, c[2] ? 1 : -1]; };
    const ella = { paso: 'paso', envido: 'envido', ordago: 'ordago' };
    let forz = ini && ini.accion, ap = ini ? ini.apuesta : null, idx = ini ? parts.indexOf(ini.turno) : 0;
    const di = k => { if (forz) { const f = forz; forz = null; return f; } return k(); };
    const n5 = a => a === 'envido5' ? 5 : 2;
    while (!ap) { // sin envite encima
      if (idx >= parts.length) return fin('paso', {});
      const s = parts[idx]; let a;
      if (nos(s)) a = di(() => yoJuego ? (s === J ? E.yo : ella[E.ella]) : ['paso', 'envido', 'envido5', 'ordago'][elige(tab.inicio.honesto[nivel(l, d.h[s])], r())]);
      else a = ['paso', 'envido', 'envido5', 'ordago'][elige(tab.inicio[d.est][nivel(l, d.h[s])], r())];
      if (a === 'paso') { idx++; continue; }
      ap = { by: s, n: n5(a), previa: 1, ordago: a === 'ordago', nivel: 0 };
    }
    for (;;) {
      const suya = !nos(ap.by); let a, by;
      if (suya) {
        const k = parts.indexOf(ap.by), q = [...parts.slice(k + 1), ...parts.slice(0, k)].filter(nos);
        if (ap.ordago) { // el órdago lo decides siempre tú
          by = q.includes(J) ? J : q[0]; a = di(() => yoJuego ? E.ord : ['noquiero', 'quiero'][elige(tab.ordago.honesto[nivel(l, d.h[by])], r())]);
        } else { // un envite: contesta uno y, si no quiere, el otro; ella con sus cartas y sin órdago. A una resubida, primero quien envidó
          let xs = ap.de === J ? [J] : ap.de === C ? [C, ...q.filter(s => s === J)] : q;
          if (forz) xs = xs.slice(Math.max(0, xs.indexOf(ini.turno)));
          let quiere = false; // si ella lo quiere y tú también juegas el lance, tú decides solo si se sube
          for (const s of xs) { by = s;
            a = di(() => s === J ? (quiere && E.resp === 'noquiero' ? 'quiero' : E.resp) : ['noquiero', 'quiero', 'resubo', 'quiero'][elige(tab[ap.n >= 5 ? 'respuestaGrande' : 'respuesta'].honesto[nivel(l, d.h[s])], r())]);
            if (s === C && a !== 'noquiero' && xs.indexOf(J) > xs.indexOf(C)) { quiere = true; continue; }
            if (a !== 'noquiero') break; }
        }
      } else {
        const k = parts.indexOf(ap.by), q = [...parts.slice(k + 1), ...parts.slice(0, k)].filter(s => !nos(s));
        a = 'noquiero';
        for (const s of q) { // contesta uno y, si no quiere, el otro
          const v = nivel(l, d.h[s]);
          a = ap.ordago ? (r() < aOrdago(tab.ordago[d.est][v][1]) ? 'quiero' : 'noquiero')
            : ['noquiero', 'quiero', 'resubo', 'ordago'][elige(tab[ap.n >= 5 ? 'respuestaGrande' : 'respuesta'][d.est][v], r())];
          by = s; if (a !== 'noquiero') break;
        }
        if (a === 'noquiero' && sit.marcador.nosotros + ap.previa >= OBJ) a = 'quiero'; // no querer sería perder
      }
      if (a === 'resubo' && ap.nivel >= 2) a = 'quiero';
      if (a === 'quiero') return ap.ordago ? visto() : fin('quiero', { n: ap.n });
      if (a === 'noquiero') return suya ? fin('noquiero', { gana: 'ellos' }, 0, ap.previa) : fin('noquiero', { gana: 'nosotros' }, ap.previa, 0);
      ap = a === 'ordago' ? { de: ap.by, by, n: ap.n, previa: ap.n, ordago: true, nivel: ap.nivel + 1 } : { de: ap.by, by, n: ap.n + 2, previa: ap.n, ordago: false, nivel: ap.nivel + 1 };
    }
  }
  // 3. Lances ya jugados (fijos), el actual y los que quedan
  const LS = ['grande', 'chica', 'pares', 'juego'], iA = LS.indexOf(sit.lance === 'punto' ? 'juego' : sit.lance), manoSig = nos(orden[1]);
  const antes = LS.slice(0, iA).map(l => D.map(d => cuenta(l, d, sit.hechos[l] || { estado: 'sin' })));
  const quedan = LS.slice(iA + 1);
  const semilla = (i, k) => azar(i * 7919 + k * 104729 + 13);
  const fut = quedan.map((l, k) => ESTR.map(E => D.map((d, i) => juega(l, d, E, semilla(i, k + 1)))));
  const valor = (i, act, sel) => { // probabilidad de partida en el reparto i
    let a = sit.marcador.nosotros + act[i][0], b = sit.marcador.ellos + act[i][1];
    if (act[i][4]) return act[i][4] > 0 ? 1 : 0;
    if (a >= OBJ) return 1; if (b >= OBJ) return 0;
    const rs = sel.map((e, k) => fut[k][e][i]);
    for (const x of rs) { if (x[4]) return x[4] > 0 ? 1 : 0; a += x[0]; b += x[1]; if (a >= OBJ) return 1; if (b >= OBJ) return 0; }
    const rec = [...antes.map(x => x[i]), act[i], ...rs]; // recuento en orden
    for (const x of rec) { a += x[2]; b += x[3]; if (a >= OBJ) return 1; if (b >= OBJ) return 0; }
    return partida(a, b, manoSig, OBJ);
  };
  const media = (I, act, sel) => { let s = 0; for (const i of I) s += valor(i, act, sel); return s / (I.length || 1); };
  function mejorFuturo(I, act, sel0) { // mejora un lance cada vez
    let sel = sel0.slice(), v = media(I, act, sel);
    for (let vuelta = 0; vuelta < 2; vuelta++) for (let k = sel.length - 1; k >= 0; k--) for (let e = 0; e < ESTR.length; e++) {
      if (e === sel[k]) continue; const s2 = sel.slice(); s2[k] = e; const x = media(I, act, s2); if (x > v + 1e-9) { v = x; sel = s2; }
    }
    return sel;
  }
  const ini0 = ESTR.findIndex(e => e.yo === 'paso' && e.ella === 'paso' && e.resp === 'quiero' && e.ord === 'noquiero');
  const mitades = [0, 1].map(m => D.map((_, i) => i).filter(i => i % 2 === m));
  const muestra = I => I.slice(0, 2500);
  const acciones = !sit.apuesta ? ['paso', 'envido', 'envido5', 'ordago'] : sit.apuesta.ordago ? ['quiero', 'noquiero'] : ['quiero', 'noquiero', ...(sit.apuesta.nivel < 2 ? ['resubo'] : []), 'ordago'];
  const out = {}, sigue = {};
  for (const accion of acciones) {
    // continuaciones distintas dentro del lance
    const vistas = new Map();
    ESTR.forEach((E, e) => { if (sit.apuesta && (E.yo !== 'paso' || E.ella !== 'paso')) return;
      const act = D.map((d, i) => juega(sit.lance, d, E, semilla(i, 0), { accion, apuesta: sit.apuesta, turno: sit.turno }));
      const k = act.slice(0, 1500).map(x => x.join()).join('|'); if (!vistas.has(k)) vistas.set(k, { act, E }); });
    let tot = 0;
    for (const m of [0, 1]) {
      const I = muestra(mitades[m]), T = mitades[1 - m];
      let base = quedan.map(() => ini0), mejor = null;
      const primero = [...vistas.values()][0]; base = mejorFuturo(I, primero.act, base);
      for (const c of vistas.values()) { const v = media(mitades[m], c.act, base); if (!mejor || v > mejor.v) mejor = { v, c }; }
      base = mejorFuturo(I, mejor.c.act, base);
      const act = mejor.c.act, grupos = {}; // cómo ha acabado el lance es público: el resto se juega sabiéndolo
      const clave = i => [act[i][0], act[i][1]].join();
      mitades[m].forEach(i => { (grupos[clave(i)] = grupos[clave(i)] || []).push(i); });
      const sel = {}; for (const k in grupos) sel[k] = grupos[k].length >= 600 ? mejorFuturo(muestra(grupos[k]), act, base) : base;
      tot += T.reduce((s, i) => s + valor(i, act, sel[clave(i)] || base), 0) / T.length / 2;
      sigue[accion] = mejor.c.E;
    }
    out[accion] = tot;
  }
  let g = 0; { const l0 = sit.lance; for (const d of D) { const l = lanceReal(l0, d), c = cuenta(l, d, { estado: 'quiero', n: 1 }); if (c[2]) g++; } }
  return { valores: out, ganaLance: g / N, sigue, ess: Math.round(ess) };
}

// Buena / también vale / error claro.
// Buena: te quedas a 3 puntos de partida o menos de la mejor. Error claro: pierdes 8 o más y además te quedas más cerca de lo
// peor que podías hacer que de lo mejor (o pierdes 20 o más), en las tres mesas: así no depende de cómo jueguen ellos.
// Floja (sin marca en la web): no llega a error, pero tira la cuarta parte o más de lo que te queda (cuenta cuando vais muy atrás).
// Todo lo de en medio también vale: ahí está la jugada prudente (verlo en vez de echar órdago).
// Los rivales de las TABLAS ven los órdagos con demasiada alegría, y eso infla echarlos (y pasar para echarlos luego). Por eso
// nada es error solo por no buscar el órdago: también tiene que perder 8 frente a la mejor jugada sin órdago, y envidar un
// lance que ganas el 60 % o más nunca es error.
const CORTES = { buena: 0.03, error: 0.08, siempre: 0.20, mitad: 0.5, floja: 0.25 };
const perdona = (a, mesas, gana) => (/^envido/.test(a) && gana >= 0.6)
  || (a !== 'ordago' && mesas.some(v => Math.max(...Object.keys(v).filter(k => k !== 'ordago').map(k => v[k])) - v[a] < CORTES.error));
function clasifica(sit, op = {}) {
  const ms = Object.keys(MESAS), r = Object.fromEntries(ms.map(m => [m, analiza(sit, m, op)])), cl = {};
  const mira = (m, a) => { const v = r[m].valores, t = Object.values(v), mx = Math.max(...t), mn = Math.min(...t), p = mx - v[a];
    return { p, error: p >= CORTES.siempre || (p >= CORTES.error && p > CORTES.mitad * (mx - mn)) }; };
  for (const a of Object.keys(r.normal.valores)) {
    const x = ms.map(m => mira(m, a));
    const error = x.every(y => y.error) && !perdona(a, ms.map(m => r[m].valores), r.normal.ganaLance);
    cl[a] = { nota: x[0].p <= CORTES.buena ? 'buena' : error ? 'error' : x.every((y, i) => y.p >= CORTES.floja * Math.max(...Object.values(r[ms[i]].valores))) ? 'floja' : 'vale', partida: ms.map(m => r[m].valores[a]), pierde: x.map(y => y.p) };
  }
  return { cl, ganaLance: ms.map(m => r[m].ganaLance), ess: r.normal.ess, sigue: r.normal.sigue };
}
module.exports = { analiza, clasifica, perdona, MESAS, CORTES };
