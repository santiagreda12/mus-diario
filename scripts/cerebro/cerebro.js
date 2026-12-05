// Cerebro de los rivales: lee lo que ha hecho la otra pareja y decide según sus cartas, el marcador y su personalidad.
// Sin azar: la misma situación da siempre la misma respuesta. Ver el documento técnico «Cerebro de rivales».
//
// Lectura: el rival no solo estima tus cartas, también tu estilo. Tiene tres modelos de jugador (honesto,
// farolero y loco) con la probabilidad de cada acción según la fuerza de la mano. Con todo lo que ha hecho tu
// pareja calcula a la vez qué estilo es más creíble y qué manos llevas (Bayes). Así, quien envida todo acaba
// leído como «loco» y sus envites dejan de asustar, y el envite de alguien que juega limpio sigue pesando.
'use strict';
const M = require('./mus.js');
const TODAS = require('./personalidades.json');
const SESGOS = TODAS._sesgos || {};
const PERSONALIDADES = Object.fromEntries(Object.entries(TODAS).filter(([k]) => !k.startsWith('_')));

const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;
// Probabilidad de cada acción según el estilo y el nivel de la mano (0 nada, 1 decente, 2 fuerte, 3 muy fuerte)
const TABLAS = {
  // hablar sin envite: paso, envido, órdago
  inicio: {
    honesto: [[.90, .08, .02], [.80, .18, .02], [.30, .65, .05], [.15, .60, .25]],
    farolero: [[.60, .35, .05], [.50, .45, .05], [.30, .60, .10], [.20, .50, .30]],
    loco: [[.20, .65, .15], [.15, .70, .15], [.10, .70, .20], [.10, .60, .30]],
  },
  // responder a un envite: no quiero, quiero, resubo, órdago
  respuesta: {
    honesto: [[.85, .12, .02, .01], [.45, .50, .04, .01], [.15, .60, .20, .05], [.05, .40, .35, .20]],
    farolero: [[.70, .20, .07, .03], [.35, .50, .10, .05], [.10, .55, .25, .10], [.05, .35, .35, .25]],
    loco: [[.30, .50, .10, .10], [.20, .55, .15, .10], [.10, .50, .20, .20], [.05, .40, .25, .30]],
  },
  // responder a un órdago: no quiero, quiero
  ordago: {
    honesto: [[.97, .03], [.90, .10], [.60, .40], [.15, .85]],
    farolero: [[.90, .10], [.80, .20], [.50, .50], [.10, .90]],
    loco: [[.60, .40], [.50, .50], [.30, .70], [.10, .90]],
  },
};
const IDX = { inicio: { paso: 0, envido: 1, ordago: 2 }, respuesta: { noquiero: 0, quiero: 1, resubo: 2, ordago: 3 }, ordago: { noquiero: 0, quiero: 1 } };
function prob(tipo, ev, c) {
  if (ev.tipo === 'declara') return M.tiene(ev.lance, c) === ev.si ? 1 : 0; // hecho público: filtro
  if (ev.tipo === 'mus') return M.valor('pares', c) || M.valor('juego', c) ? 0.4 : 1;
  if (ev.tipo === 'corto') return M.valor('pares', c) || M.valor('juego', c) || c[7] >= 2 ? 1 : 0.3;
  const sit = !ev.resp ? 'inicio' : ev.ordago ? 'ordago' : 'respuesta', i = IDX[sit][ev.tipo];
  return i == null ? 1 : TABLAS[sit][tipo][nivel(ev.lance, c)][i];
}

// Lectura de una pareja (o de un solo asiento) vista por «quien»: estilo más creíble y manos posibles de cada asiento
const CACHE = new Map();
function lectura(ctx, quien, asientos, tipos) {
  const op = ctx.opciones || {};
  const evs = asientos.map(s => ctx.log.filter(e => e.seat === s && (!op.sinLectura || e.tipo === 'declara')));
  const clave = JSON.stringify([ctx.manos, quien, asientos, tipos, op, ctx.senas, evs]);
  if (CACHE.has(clave)) return CACHE.get(clave);
  if (CACHE.size > 20000) CACHE.clear();
  const quedan = M.MAZO.slice();
  // Bloqueo: las cartas que ve el rival (las suyas y, con señas, las de su compañero) no pueden estar en tu mano
  if (!op.sinBloqueo) for (const s of ctx.conocidas(quien)) ctx.manos[s].forEach((n, i) => quedan[i] -= n);
  const base = M.manos(quedan), Z0 = base.reduce((a, h) => a + h.w, 0);
  const nombres = Object.keys(tipos).filter(t => tipos[t] > 0);
  const porTipo = {}, post = {};
  for (const t of nombres) {
    porTipo[t] = evs.map(es => { const w = base.map(h => es.reduce((a, e) => a * prob(t, e, h.c), h.w)); return { w, Z: w.reduce((a, x) => a + x, 0) }; });
    post[t] = tipos[t] * porTipo[t].reduce((a, x) => a * (x.Z / Z0), 1);
  }
  const tot = Object.values(post).reduce((a, x) => a + x, 0) || 1;
  for (const t of nombres) post[t] /= tot;
  const listas = asientos.map((s, k) => base.map((h, i) => ({ c: h.c, w: nombres.reduce((a, t) => a + (porTipo[t][k].Z ? post[t] * porTipo[t][k].w[i] / porTipo[t][k].Z : 0), 0) })));
  const r = { listas, tipos: post };
  CACHE.set(clave, r);
  return r;
}

// Probabilidad de que la pareja de «quien» gane el lance contra la otra, con su lectura
function probGanar(ctx, quien, lance, pers) {
  const orden = ctx.orden, pos = s => orden.indexOf(s), clave = (s, c) => M.tiene(lance, c) ? M.valor(lance, c) * 4 + (3 - pos(s)) : -1;
  const companero = (quien + 2) % 4, rivales = [(quien + 1) % 4, (quien + 3) % 4];
  const dist = (s, lista) => { const d = new Map(); for (const h of lista) { const k = clave(s, h.c); d.set(k, (d.get(k) || 0) + h.w); } return d; };
  const propia = new Map([[clave(quien, ctx.manos[quien]), 1]]);
  // Su compañero: con señas lo sabe; si no, lo lee como jugador honesto (es de su pareja)
  const comp = ctx.senas ? new Map([[clave(companero, ctx.manos[companero]), 1]]) : dist(companero, lectura(ctx, quien, [companero], { honesto: 1 }).listas[0]);
  const lec = lectura(ctx, quien, rivales, pers.tipos);
  const otros = rivales.map((s, i) => dist(s, lec.listas[i]));
  // Funciones de distribución acumulada con búsqueda binaria; P(max ≤ k) = producto
  const cdf = d => { const ks = [...d.keys()].sort((a, b) => a - b), acc = []; let t = 0; for (const k of ks) { t += d.get(k); acc.push(t); }
    return k => { let lo = 0, hi = ks.length - 1, r = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (ks[mid] <= k) { r = mid; lo = mid + 1; } else hi = mid - 1; } return r < 0 ? 0 : acc[r]; }; };
  const F = [cdf(propia), cdf(comp)], G = otros.map(cdf);
  const claves = [...new Set([...propia.keys(), ...comp.keys(), ...otros.flatMap(d => [...d.keys()])])].sort((a, b) => a - b);
  let P = 0, prevF = 0;
  for (const k of claves) { const f = F[0](k) * F[1](k); const pk = f - prevF; prevF = f; if (pk > 0 && k >= 0) P += pk * G[0](k - 1) * G[1](k - 1); }
  // Fuerza que ve en la otra pareja: probabilidad de que alguno lleve mano fuerte en el lance
  const fz = lec.listas.map(l => l.reduce((a, h) => a + (M.fuerte(lance, h.c) ? h.w : 0), 0));
  return { P, fuerza: 1 - (1 - fz[0]) * (1 - fz[1]), tipos: lec.tipos };
}

// Número entre 0 y 1 fijo para cada situación: sustituye al azar sin romper el determinismo
function semilla(...x) { let h = 2166136261; for (const ch of JSON.stringify(x)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

const r2 = x => Math.round(x * 100) / 100;
const verTipos = t => Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ');
// Decisión de un rival. apuesta = null (habla sin envite) o {n, previa, ordago, tope} (le han envidado)
// Rasgos de carácter (personalidades.json):
//   tipos: qué estilo de jugador te supone al empezar (su sesgo inicial); se puede cambiar por mano con "cree"
//   margenQuerer / margenResubo / umbralEnvite / umbralOrdago: cuánto necesita para querer, resubir, envidar u órdago
//   envidoFuerte: cuánto envida cuando va muy bien (umbral 0,75); farol: ganas de farolear; contrafarol: resubir de farol
//   esconde: con mano muy buena pasa para que envidéis y luego resubir; picado: con cada «no quiero» suyo de esta mano
//   quiere más; ordagoTemprano: echa órdagos aunque no sea el final de la partida
function decidir(ctx, seat, lance, apuesta) {
  const nombre = ctx.personalidad[seat] || 'prudente';
  const aj = ctx.ajustes[seat] || {};
  const pers = { ...PERSONALIDADES[nombre], ...aj };
  if (aj.cree && SESGOS[aj.cree]) pers.tipos = SESGOS[aj.cree];
  const { P, fuerza, tipos } = probGanar(ctx, seat, lance, pers);
  const eq = ctx.equipo(seat), suyos = ctx.marcador[eq], otros = ctx.marcador[eq === 'nosotros' ? 'ellos' : 'nosotros'], obj = ctx.objetivo;
  const apuro = Math.max(0, (otros - suyos) / obj) * pers.pesoMarcador * 0.3; // si va detrás, arriesga más
  const base = { personalidad: nombre, P: r2(P), fuerza: r2(fuerza), estilo: verTipos(tipos) };
  const res = (accion, extra, razon) => ({ accion, ...extra, ...base, razon });
  const azar = semilla(ctx.manos, seat, lance, ctx.log.length);
  // Picado: cada vez que su pareja ha tenido que decir «no quiero» en esta mano, quiere con menos
  const noQuiso = ctx.log.filter(e => ctx.equipo(e.seat) === eq && e.tipo === 'noquiero').length;
  const picado = noQuiso * (pers.picado || 0);
  // El órdago solo sale al final de la partida o cuando va claramente detrás (el pegón no espera tanto)
  const finalReal = Math.max(suyos, otros) >= obj - 10 || apuro >= 0.05, cerca = finalReal || (pers.ordagoTemprano && P >= 0.92);
  const porQueAhora = finalReal ? 'la partida está cerca del final o va detrás' : 'es pegón: no espera al final de la partida';
  const uo = pers.umbralOrdago - apuro;
  const pendientes = ctx.orden.slice(ctx.orden.indexOf(seat) + 1).some(s => ctx.equipo(s) !== eq) && !ctx.log.some(e => e.lance === lance && e.tipo === 'envido');
  if (!apuesta) {
    if (P >= uo && cerca) return res('ordago', {}, `cree que gana ${pc(P)} (pide ${pc(uo)} para el órdago) y ${porQueAhora}`);
    if (P >= 0.85 && pendientes && azar < (pers.esconde || 0)) return res('paso', { esconde: true }, `se esconde: cree que gana ${pc(P)}, pasa para que envidéis y resubir`);
    if (P >= pers.umbralEnvite) {
      const n = P >= 0.75 ? (pers.envidoFuerte || 2) : 2;
      return res('envido', { n }, `cree que gana ${pc(P)} (envida desde ${pc(pers.umbralEnvite)})${n > 2 ? `; va sobrado y envida ${n}` : ''}`);
    }
    // Farol: solo si os lee flojos en el lance, y no siempre (la semilla fija cuándo, igual en cada partida)
    const otrosPasaron = ctx.log.some(e => e.lance === lance && ctx.equipo(e.seat) !== eq && e.tipo === 'paso');
    const ganas = pers.farol * (1 - fuerza) * (otrosPasaron ? 1 : 0.5);
    if (P < 0.4 && otros + 2 < obj && azar < ganas)
      return res('envido', { n: 2, farol: true }, `farol: cree que gana solo ${pc(P)}, pero os ve flojos (mano fuerte ${pc(fuerza)}${otrosPasaron ? ', habéis pasado' : ''})`);
    return res('paso', {}, `cree que gana ${pc(P)}: no llega a ${pc(pers.umbralEnvite)} para envidar`);
  }
  const pierde = apuesta.previa; // lo que se lleva el otro si no quiero
  if (otros + pierde >= obj) return res('quiero', {}, `no querer os da la partida (${otros}+${pierde})`);
  if (apuesta.ordago) return P >= uo - picado ? res('quiero', {}, `ve el órdago: cree que gana ${pc(P)} (pide ${pc(uo - picado)})`) : res('noquiero', {}, `no ve el órdago: cree que gana ${pc(P)} (pide ${pc(uo - picado)})`);
  const N = apuesta.n, equilibrio = (N - pierde) / (2 * N), umbral = equilibrio + pers.margenQuerer - picado;
  const tPicado = picado ? ` (picado: ${noQuiso} «no quiero» antes)` : '';
  if (P >= uo && cerca && !apuesta.tope) return res('ordago', {}, `cree que gana ${pc(P)}: lo echa al órdago (${porQueAhora})`);
  if (P >= Math.max(umbral, pers.umbralEnvite) + pers.margenResubo && !apuesta.tope) return res('resubo', { n: P >= 0.85 ? (pers.envidoFuerte || 2) : 2 }, `cree que gana ${pc(P)}, muy por encima de lo que necesita para querer (${pc(umbral)}): resube`);
  if (P >= umbral) return res('quiero', {}, `cree que gana ${pc(P)}; para querer le basta ${pc(umbral)}${tPicado}`);
  // Contrafarol: resube sin cartas cuando os ve flojos y vuestro envite huele a farol
  if (!apuesta.tope && fuerza < 0.35 && azar < (pers.contrafarol || 0) * (1 - fuerza) && otros + N + 2 < obj)
    return res('resubo', { n: 2, farol: true }, `contrafarol: cree que gana ${pc(P)}, pero cree que vais de farol (mano fuerte ${pc(fuerza)})`);
  return res('noquiero', {}, `cree que gana ${pc(P)}; para querer necesitaría ${pc(umbral)}${tPicado}`);
}
const pc = x => `${Math.round(x * 100)} %`;

module.exports = { decidir, probGanar, lectura, prob, TABLAS, PERSONALIDADES, SESGOS, nivel };
