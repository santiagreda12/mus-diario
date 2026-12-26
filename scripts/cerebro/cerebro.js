// Cerebro de los rivales: lee lo que ha hecho la otra pareja y decide según sus cartas, el marcador y su personalidad.
// Sin azar: la misma situación da siempre la misma respuesta. Ver el documento técnico «Cerebro de rivales».
//
// Lectura: el rival estima a la vez tu estilo (honesto, farolero, loco o miedoso) y las manos de tu pareja (Bayes).
// Lleva las dos manos juntas (330 × 330 manos posibles, sin cartas repetidas) y sabe que quien responde lo hace por
// la pareja: tu «quiero» puede venir de las cartas de tu compañera.
// Decisión: todo se mide en probabilidad de ganar la PARTIDA (tabla partida.json), no en piedras de la mano. Para
// cada acción calcula cómo queda la partida si gana o pierde el lance, con lo que espera del resto de la mano y lo
// que cree que vas a responder tú (el mismo modelo de jugador que usa para leerte).
'use strict';
const M = require('./mus.js');
const TODAS = require('./personalidades.json');
const PARTIDA = require('./partida.json').E;
const SESGOS = TODAS._sesgos || {};
const PERSONALIDADES = Object.fromEntries(Object.entries(TODAS).filter(([k]) => !k.startsWith('_')));
const ESTILOS = ['honesto', 'farolero', 'loco', 'miedoso'];

const nivel = (l, c) => M.muyFuerte(l, c) ? 3 : M.fuerte(l, c) ? 2 : M.decente(l, c) ? 1 : 0;
// Probabilidad de cada acción según el estilo y el nivel de la mano (0 nada, 1 decente, 2 fuerte, 3 muy fuerte)
const TABLAS = {
  // hablar sin envite: paso, envido (2 a 4), envido grande (5 o más), órdago
  inicio: {
    honesto: [[.90, .08, .01, .01], [.78, .19, .02, .01], [.30, .55, .12, .03], [.12, .45, .28, .15]],
    farolero: [[.58, .33, .06, .03], [.50, .40, .07, .03], [.28, .50, .15, .07], [.18, .42, .22, .18]],
    loco: [[.20, .45, .20, .15], [.15, .48, .22, .15], [.10, .45, .25, .20], [.08, .37, .25, .30]],
    miedoso: [[.96, .035, .004, .001], [.92, .07, .008, .002], [.65, .32, .025, .005], [.35, .50, .10, .05]],
  },
  // responder a un envite de 2 a 4: no quiero, quiero, resubo, órdago
  respuesta: {
    honesto: [[.85, .12, .02, .01], [.45, .50, .04, .01], [.15, .60, .20, .05], [.05, .45, .35, .15]],
    farolero: [[.70, .20, .07, .03], [.35, .50, .10, .05], [.10, .55, .25, .10], [.05, .35, .35, .25]],
    loco: [[.30, .50, .10, .10], [.20, .55, .15, .10], [.10, .50, .20, .20], [.05, .40, .25, .30]],
    miedoso: [[.95, .045, .004, .001], [.75, .24, .008, .002], [.35, .60, .04, .01], [.10, .70, .15, .05]],
  },
  // responder a un envite de 5 o más: lo mismo, pero hace falta más mano
  respuestaGrande: {
    honesto: [[.95, .04, .005, .005], [.75, .23, .01, .01], [.30, .60, .06, .04], [.08, .55, .17, .20]],
    farolero: [[.80, .15, .03, .02], [.55, .38, .04, .03], [.20, .60, .10, .10], [.06, .45, .24, .25]],
    loco: [[.40, .45, .07, .08], [.30, .52, .08, .10], [.15, .55, .12, .18], [.05, .45, .20, .30]],
    miedoso: [[.99, .008, .001, .001], [.88, .115, .003, .002], [.50, .47, .02, .01], [.15, .72, .08, .05]],
  },
  // responder a un órdago: no quiero, quiero (al principio de la partida se ve con algo menos de la mitad de opciones)
  ordago: {
    honesto: [[.95, .05], [.70, .30], [.20, .80], [.03, .97]],
    farolero: [[.85, .15], [.60, .40], [.20, .80], [.03, .97]],
    loco: [[.50, .50], [.40, .60], [.20, .80], [.05, .95]],
    miedoso: [[.99, .01], [.92, .08], [.60, .40], [.15, .85]],
  },
};
// Señas que un rival puede haber pillado (a ti o a tu compañera). Una seña pillada nunca miente: es un filtro.
const SENAS = {
  duples: c => M.valor('pares', c) >= 300, medias: c => M.valor('pares', c) >= 200 && M.valor('pares', c) < 300,
  pares: c => M.valor('pares', c) > 0, pareja: c => M.valor('pares', c) > 0 && M.valor('pares', c) < 200, 'sin pares': c => !M.valor('pares', c),
  31: c => M.puntos(c) === 31, juego: c => M.valor('juego', c) > 0, 'sin juego': c => !M.valor('juego', c),
  reyes: c => c[7] >= 2, ases: c => c[0] >= 2, ciego: c => !M.valor('pares', c) && !M.valor('juego', c),
  // Seña de «dos reyes» leída con el reglamento: no hay señas parciales, así que es un par de reyes y nada más (con duples, medias,
  // juego, 30 o 29 habría otra seña). Es la única que puede engañar: mano 29-12, en la que la pasas llevando R R A A.
  'dos reyes': c => c[7] === 2 && M.valor('pares', c) < 200 && M.puntos(c) < 29,
};
const situacion = ev => !ev.resp ? 'inicio' : ev.ordago ? 'ordago' : (ev.n || 2) >= 5 ? 'respuestaGrande' : 'respuesta';
const columna = ev => {
  if (!ev.resp) return ev.tipo === 'paso' ? 0 : ev.tipo === 'ordago' ? 3 : ev.tipo === 'envido' ? ((ev.n || 2) >= 5 ? 2 : 1) : null;
  if (ev.ordago) return ev.tipo === 'noquiero' ? 0 : ev.tipo === 'quiero' ? 1 : null;
  return { noquiero: 0, quiero: 1, resubo: 2, ordago: 3 }[ev.tipo];
};
function prob(tipo, ev, c) {
  if (ev.tipo === 'declara') return M.tiene(ev.lance, c) === ev.si ? 1 : 0; // hecho público: filtro
  if (ev.tipo === 'sena') return SENAS[ev.sena] ? (SENAS[ev.sena](c) ? 1 : 0) : 1; // seña pillada: siempre es verdad, filtra
  if (ev.tipo === 'mus') return M.valor('pares', c) || M.valor('juego', c) ? 0.4 : 1;
  if (ev.tipo === 'corto') return M.valor('pares', c) || M.valor('juego', c) || c[7] >= 2 ? 1 : 0.3;
  const i = columna(ev);
  return i == null ? 1 : TABLAS[situacion(ev)][tipo][nivel(ev.lance, c)][i];
}

// Parejas de manos posibles para los dos rivales de «quien», sin cartas repetidas: 330 × 330 como mucho
const PAREJAS = new Map();
function parejas(quedan) {
  const k = quedan.join(); if (PAREJAS.has(k)) return PAREJAS.get(k);
  const H = M.manos(quedan), I = [], J = [], B = [];
  const comb = (n, r) => { let x = 1; for (let i = 0; i < r; i++) x = x * (n - i) / (i + 1); return x; };
  const T = quedan.map(q => [0, 1, 2, 3, 4].map(a => [0, 1, 2, 3, 4].map(b => a + b > q ? 0 : comb(q - a, b))));
  for (let i = 0; i < H.length; i++) { const ci = H[i].c; for (let j = 0; j < H.length; j++) {
    const cj = H[j].c; let w = H[i].w;
    for (let r = 0; r < 8 && w; r++) w *= T[r][ci[r]][cj[r]];
    if (w) { I.push(i); J.push(j); B.push(w); }
  } }
  const r = { H, I: Uint16Array.from(I), J: Uint16Array.from(J), B: Float64Array.from(B), Z0: B.reduce((a, x) => a + x, 0) };
  PAREJAS.set(k, r); return r;
}

// Lectura de la otra pareja vista por «quien»: estilo más creíble y reparto de las dos manos.
// extra = acciones supuestas (para preguntarse «¿y si me quiere?»)
const CACHE = new Map();
function lectura(ctx, quien, tipos, extra = [], porCompanera = 0.3) {
  const op = ctx.opciones || {};
  const rivales = [(quien + 1) % 4, (quien + 3) % 4];
  const log = ctx.log.concat(extra);
  const evs = rivales.map(s => log.filter(e => e.seat === s && (e.tipo !== 'sena' || e.quien == null || e.quien === quien) && (!op.sinLectura || e.tipo === 'declara' || e.tipo === 'sena')));
  const quedan = M.MAZO.slice();
  // Bloqueo: las cartas que ve el rival (las suyas y, con señas, las de su compañero) no pueden estar en vuestras manos
  if (!op.sinBloqueo) for (const s of ctx.conocidas(quien)) ctx.manos[s].forEach((n, i) => quedan[i] -= n);
  const clave = JSON.stringify([quedan, rivales, tipos, porCompanera, evs]);
  if (CACHE.has(clave)) return CACHE.get(clave);
  if (CACHE.size > 40) CACHE.clear();
  const { H, I, J, B, Z0 } = parejas(quedan), nP = B.length, nH = H.length;
  const nombres = ESTILOS.filter(t => tipos[t] > 0), jn = {}, post = {};
  for (const t of nombres) {
    // Producto de verosimilitudes; una respuesta puede ser por las cartas de quien habla o de su compañero,
    // y eso abre dos sumandos (cada uno sigue siendo f(mano 1) · g(mano 2))
    let terms = [{ k: 1, f: new Float64Array(nH).fill(1), g: new Float64Array(nH).fill(1) }], mezclas = 0;
    evs.forEach((es, lado) => es.forEach(e => {
      const v = Float64Array.from(H, h => prob(t, e, h.c));
      const mezcla = e.resp && porCompanera > 0 && mezclas < 4;
      if (mezcla) mezclas++;
      const por = (T, k, l2) => ({ k, f: l2 === 0 ? T.f.map((x, i) => x * v[i]) : T.f, g: l2 === 1 ? T.g.map((x, i) => x * v[i]) : T.g });
      terms = terms.flatMap(T => mezcla ? [por(T, T.k * (1 - porCompanera), lado), por(T, T.k * porCompanera, 1 - lado)] : [por(T, T.k, lado)]);
    }));
    const w = new Float64Array(nP); let z = 0;
    for (const { k, f, g } of terms) for (let p = 0; p < nP; p++) w[p] += k * B[p] * f[I[p]] * g[J[p]];
    for (let p = 0; p < nP; p++) z += w[p];
    if (z > 0) for (let p = 0; p < nP; p++) w[p] /= z;
    jn[t] = w; post[t] = tipos[t] * z / Z0;
  }
  const tot = nombres.reduce((a, t) => a + post[t], 0) || 1;
  const w = new Float64Array(nP), margT = {};
  for (const t of nombres) {
    post[t] /= tot; const m0 = new Float64Array(nH), m1 = new Float64Array(nH), x = jn[t], pt = post[t];
    for (let p = 0; p < nP; p++) { const y = x[p]; w[p] += pt * y; m0[I[p]] += y; m1[J[p]] += y; }
    margT[t] = [m0, m1];
  }
  const listas = [0, 1].map(k => H.map((h, i) => ({ c: h.c, w: nombres.reduce((a, t) => a + post[t] * margT[t][k][i], 0) })));
  const r = { H, I, J, w, jn, tipos: post, margT, rivales, listas, porCompanera };
  CACHE.set(clave, r);
  return r;
}

// Lectura de su propio compañero (sin señas): como jugador honesto, con lo que ha hecho
function lecturaCompanero(ctx, quien) {
  const comp = (quien + 2) % 4, quedan = M.MAZO.slice();
  for (const s of ctx.conocidas(quien)) ctx.manos[s].forEach((n, i) => quedan[i] -= n);
  const es = ctx.log.filter(e => e.seat === comp);
  return M.manos(quedan).map(h => ({ c: h.c, w: es.reduce((a, e) => a * prob('honesto', e, h.c), h.w) }));
}

const jugadas = (l, c) => l === 'pares' ? M.piedrasPares(c) : l === 'juego' ? M.piedrasJuego(c) : 0;
// Probabilidad de que la pareja de «quien» gane el lance, fuerza que ve en la otra pareja y sus jugadas esperadas
function probGanar(ctx, quien, lance, pers, extra = []) {
  const orden = ctx.orden, pos = s => orden.indexOf(s), clave = (s, c) => M.tiene(lance, c) ? M.valor(lance, c) * 4 + (3 - pos(s)) : -1;
  const companero = (quien + 2) % 4;
  // Una acción supuesta («¿y si me quiere?») no rehace la lectura: repesa la que ya tiene
  const hipo = extra.length === 1 && !(ctx.opciones || {}).sinLectura ? extra[0] : null;
  const lec = lectura(ctx, quien, pers.tipos, hipo ? [] : extra, pers.porCompanera ?? 0.3);
  // Lo de su pareja: su mano y la de su compañero (sabida con señas, leída si no)
  const kq = clave(quien, ctx.manos[quien]);
  const comp = ctx.senas ? [{ c: ctx.manos[companero], w: 1 }] : lecturaCompanero(ctx, quien);
  const zc = comp.reduce((a, h) => a + h.w, 0) || 1;
  const kc = comp.map(h => [clave(companero, h.c), h.w / zc]).sort((a, b) => a[0] - b[0]);
  const acc = []; let t = 0; for (const [, w] of kc) { t += w; acc.push(t); }
  const Fc = k => { let lo = 0, hi = kc.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (kc[m][0] <= k) { r = m; lo = m + 1; } else hi = m - 1; } return r < 0 ? 0 : acc[r]; };
  const gana = k => 1 - (kq <= k ? Fc(k) : 0); // P(lo mejor de su pareja supera a k)
  const { H, I, J, rivales } = lec;
  let { w, tipos } = lec;
  // gana() baja con k, así que gana(máx(a, b)) = mín(gana(a), gana(b))
  const G = rivales.map(s => Float64Array.from(H, h => gana(clave(s, h.c))));
  const fz = Uint8Array.from(H, h => M.fuerte(lance, h.c) ? 1 : 0), jg = Float64Array.from(H, h => jugadas(lance, h.c));
  const G0 = G[0], G1 = G[1], nP = I.length;
  if (hipo) { // solo hace falta P: una pasada por estilo
    const k = rivales.indexOf(hipo.seat), pc = hipo.resp ? lec.porCompanera : 0, post = {};
    let Z = 0, S = 0;
    for (const [t, pt] of Object.entries(lec.tipos)) {
      if (pt < 0.005) continue;
      const v = Float64Array.from(H, h => prob(t, hipo, h.c)), x = lec.jn[t];
      // L ∝ v(quien responde) + pc/(1 − pc) · v(su compañero)
      const r = pc / Math.max(1e-9, 1 - pc), vr = v.map(y => y * r), A = k === 0 ? v : vr, Bv = k === 0 ? vr : v;
      let z = 0, s = 0;
      for (let p = 0; p < nP; p++) {
        const y = x[p]; if (!y) continue;
        const i = I[p], j = J[p], L = A[i] + Bv[j], a = G0[i], b = G1[j];
        z += y * L; s += y * L * (a < b ? a : b);
      }
      post[t] = pt * z; Z += pt * z; S += pt * s;
    }
    for (const t in post) post[t] /= Z || 1;
    return { P: Z ? S / Z : 0, tipos: post };
  }
  let P = 0, fuerza = 0, Vp = 0;
  for (let p = 0; p < nP; p++) {
    const x = w[p]; if (!x) continue;
    const i = I[p], j = J[p], a = G0[i], b = G1[j];
    P += x * (a < b ? a : b);
    if (fz[i] || fz[j]) fuerza += x;
    Vp += x * (jg[i] + jg[j]);
  }
  let Vr = jugadas(lance, ctx.manos[quien]) + comp.reduce((a, h) => a + h.w / zc * jugadas(lance, h.c), 0);
  // El punto vale 1 para la pareja que lo gana (en paso, visto o no querido: «punto y miedo»)
  if (lance === 'punto') { Vr = 1; Vp = 1; }
  return { P, fuerza, tipos, Vp, Vr, lec };
}

// Qué cree que vas a hacer (mezcla de estilos con su lectura). Quien responde puede hacerlo por su compañero.
function prevision(lec, seat, sit, lance, pc) {
  const k = lec.rivales.indexOf(seat < 0 ? lec.rivales[0] : seat), out = [];
  for (const [t, pt] of Object.entries(lec.tipos)) {
    if (!pt) continue;
    const tabla = TABLAS[sit][t];
    lec.H.forEach((h, i) => {
      const fila = tabla[nivel(lance, h.c)], peso = pt * ((1 - pc) * lec.margT[t][k][i] + pc * lec.margT[t][1 - k][i]);
      fila.forEach((x, j) => out[j] = (out[j] || 0) + peso * x);
    });
  }
  const z = out.reduce((a, x) => a + x, 0) || 1;
  return out.map(x => x / z);
}

// Probabilidad de ganar la partida con a piedras contra b (tabla precalculada a 40; interpolada)
function partida(a, b, mano, obj) {
  const s = 40 / obj; a *= s; b *= s;
  if (a >= 40 && b >= 40) return 0.5;
  if (a >= 40) return 1; if (b >= 40) return 0;
  const a0 = Math.floor(a), b0 = Math.floor(b), da = a - a0, db = b - b0, m = mano ? 1 : 0;
  const e = (x, y) => x >= 40 ? (y >= 40 ? 0.5 : 1) : y >= 40 ? 0 : PARTIDA[x][y][m];
  return (1 - da) * ((1 - db) * e(a0, b0) + db * e(a0, b0 + 1)) + da * ((1 - db) * e(a0 + 1, b0) + db * e(a0 + 1, b0 + 1));
}

// Número entre 0 y 1 fijo para cada situación: sustituye al azar sin romper el determinismo
function semilla(...x) { let h = 2166136261; for (const ch of JSON.stringify(x)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

const r2 = x => Math.round(x * 100) / 100;
const pc = x => `${Math.round(x * 100)} %`;
const verTipos = t => Object.entries(t).filter(([, v]) => v >= 0.005).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ');
// Percentil de una mano en un lance contra todas las manos posibles (0 la peor, 1 la mejor)
const PCT = {};
function percentil(lance, c) {
  if (!PCT[lance]) { const H = M.manos(M.MAZO), z = H.reduce((a, h) => a + h.w, 0); PCT[lance] = H.map(h => ({ v: M.valor(lance, h.c), w: h.w / z })); }
  const v = M.valor(lance, c); return PCT[lance].reduce((a, h) => a + (h.v < v ? h.w : h.v === v ? h.w / 2 : 0), 0);
}
const BASE = { grande: 1, chica: 1, punto: 0, pares: 0, juego: 0 }; // lo que vale el lance en paso (el punto cobra su 1 como jugada)
const NOMBRE = { paso: 'pasar', envido: 'envidar', quiero: 'querer', noquiero: 'no querer', resubo: 'resubir', ordago: 'órdago' };

// Decisión de un rival. apuesta = null (habla sin envite) o {n, previa, ordago, tope} (le han envidado)
// Rasgos de carácter (personalidades.json):
//   tipos: qué estilo de jugador te supone al empezar (su sesgo inicial); se puede cambiar por mano con "cree"
//   margenQuerer: cuánto más necesita para querer (en partes de lo que se juega; +0,08 en un órdago = 8 puntos más de P)
//   reparoOrdago: cuánta probabilidad de partida de más pide para echar órdago (no para verlo)
//   agresividad: premio que da a envidar, resubir y órdago (en partes de lo que vale un envite de 2)
//   envidoFuerte: cuánto envida cuando va muy bien; farol: cuántas veces se atreve a envidar sin mano cuando la cuenta
//   le dice que compensa; contrafarol: lo mismo para resubir sin mano; esconde: con mano muy buena pasa para que envidéis
//   porCompanera: cuánto cree que respondes por las cartas de tu compañera
function decidir(ctx, seat, lance, apuesta) {
  const nombre = ctx.personalidad[seat] || 'prudente';
  const aj = ctx.ajustes[seat] || {};
  const pers = { ...PERSONALIDADES[nombre], ...aj };
  if (aj.cree && SESGOS[aj.cree]) pers.tipos = SESGOS[aj.cree];
  const pcomp = pers.porCompanera ?? 0.3;
  const eq = ctx.equipo(seat), suyos = ctx.marcador[eq], otros = ctx.marcador[eq === 'nosotros' ? 'ellos' : 'nosotros'], obj = ctx.objetivo;
  const manoSig = ctx.equipo(ctx.orden[1]) === eq;
  const PG = extra => probGanar(ctx, seat, lance, pers, extra);
  const g0 = PG([]), { P, fuerza, tipos, Vp, Vr, lec } = g0;
  // Lo que espera del resto de la mano (los otros lances, con lo que ya se ha jugado en ellos)
  // El resto de la mano como escenarios (gana o pierde cada lance que queda), no como una media:
  // cerca del final de la partida la media engaña
  // Cada escenario guarda lo que cobra cada pareja en cada lance, en el orden del recuento (grande, chica, pares, juego):
  // al final gana quien llega antes a 40, no quien suma más.
  const LM = ctx.lancesMano || [], iL = LM.indexOf(lance), nL = LM.length;
  let esc = [{ p: 1, r: Array(nL).fill(0), q: Array(nL).fill(0) }];
  const suma = (v, k, x) => { if (!x) return v; const c = v.slice(); c[k] += x; return c; };
  LM.forEach((l, k) => {
    if (l === lance) return;
    const e = (ctx.lances || {})[l], g = probGanar(ctx, seat, l, pers, []);
    const b = !e ? BASE[l] : e.estado === 'quiero' ? e.n : e.estado === 'paso' ? BASE[l] : 0;
    if (!b && !g.Vr && !g.Vp) return;
    // Pares o juego no queridos: el lance es de quien envidó y cobra sus jugadas, sean o no las mejores
    if (e && e.estado === 'noquiero' && e.gana && (l === 'pares' || l === 'juego')) {
      esc = esc.map(x => e.gana === eq ? { ...x, r: suma(x.r, k, g.Vr) } : { ...x, q: suma(x.q, k, g.Vp) });
      return;
    }
    esc = esc.flatMap(x => [{ p: x.p * g.P, r: suma(x.r, k, b + g.Vr), q: x.q }, { p: x.p * (1 - g.P), r: x.r, q: suma(x.q, k, b + g.Vp) }]).filter(x => x.p > 1e-4);
  });
  // aR, aP: lo que se apunta ya (un «no quiero»); bR, bP: lo que da este lance en el recuento
  const W = (aR, aP, bR = 0, bP = 0) => esc.reduce((acc, e) => {
    let a = suyos + aR, b = otros + aP;
    if (a >= obj || b >= obj) return acc + e.p * partida(a, b, manoSig, obj);
    for (let k = 0; k < nL; k++) {
      a += e.r[k] + (k === iL ? bR : 0); b += e.q[k] + (k === iL ? bP : 0);
      if (a >= obj || b >= obj) return acc + e.p * (a >= obj && b >= obj ? 0.5 : a >= obj ? 1 : 0);
    }
    if (iL < 0) { a += bR; b += bP; }
    return acc + e.p * partida(a, b, manoSig, obj);
  }, 0);
  // El lance acaba con «aR» piedras ya cobradas para él, «aP» para vosotros y un bote para quien lo gane
  // Un lance que acaba en «no quiero» (bote 0 y algo cobrado ya): en pares y juego, quien envidó cobra además sus jugadas
  const jugadasLance = lance === 'pares' || lance === 'juego' || lance === 'punto';
  const lanceVal = (p, aR, aP, bote) => suyos + aR >= obj && aR && !aP ? 1
    : !bote && jugadasLance && (aR || aP) ? (aR ? W(aR, aP, Vr, 0) : W(aR, aP, 0, Vp))
    : p * W(aR, aP, bote + Vr, 0) + (1 - p) * W(aR, aP, 0, bote + Vp);
  const Sref = Math.max(0.002, W(0, 0, 2, 0) - W(0, 0, 0, 2)); // lo que vale un envite de 2 a este marcador
  const azar = semilla(ctx.manos, seat, lance, ctx.log.length);
  const azarMezcla = semilla('mezcla', ctx.manos, seat, lance, ctx.log.length);
  const contrarios = lec.rivales, responde = contrarios.includes(ctx.jugador) ? ctx.jugador : contrarios[0];
  const hip = (tipo, x) => ({ seat: responde, lance, tipo, resp: true, ...x });
  const vals = {}, extras = {}, porQue = {};
  const bluff = P < 0.45;

  if (!apuesta) {
    // Pasar: si aún hablas tú después, puede que envides
    const parts = ctx.orden.slice(ctx.orden.indexOf(seat) + 1).filter(s => ctx.equipo(s) !== eq &&
      (lance !== 'pares' && lance !== 'juego' || ctx.log.some(e => e.seat === s && e.lance === lance && e.tipo === 'declara' && e.si)));
    const sig = parts[0];
    let qe = 0, vEnv = 0;
    if (sig != null) {
      qe = 1 - prevision(lec, sig, 'inicio', lance, 0)[0];
      const Pe = PG([{ seat: sig, lance, tipo: 'envido', n: 2 }]).P;
      vEnv = Math.max(lanceVal(Pe, 0, 1, 0), lanceVal(Pe, 0, 0, 2));
    }
    vals.paso = (1 - qe) * lanceVal(P, 0, 0, BASE[lance]) + qe * vEnv;
    porQue.paso = sig != null ? `cree que envidaréis un ${pc(qe)} si pasa` : '';
    const Pq = PG([hip('quiero', { n: 2 })]).P, Pr = PG([hip('resubo', { n: 2 })]).P, Po = PG([hip('quiero', { ordago: true })]).P;
    for (const n of [...new Set([2, pers.envidoFuerte || 2])]) {
      const q = prevision(lec, responde, n >= 5 ? 'respuestaGrande' : 'respuesta', lance, pcomp);
      const Pqn = n === 2 ? Pq : PG([hip('quiero', { n })]).P;
      const v = q[0] * lanceVal(P, 1, 0, 0) + q[1] * lanceVal(Pqn, 0, 0, n)
        + q[2] * Math.max(lanceVal(Pr, 0, n, 0), lanceVal(Pr, 0, 0, n + 2)) + q[3] * Math.max(lanceVal(Pr, 0, n, 0), Pr);
      const k = n === 2 ? 'envido' : 'envido' + n;
      vals[k] = v; extras[k] = { n }; porQue[k] = `cree que no lo querréis un ${pc(q[0])}`;
    }
    const qo = prevision(lec, responde, 'ordago', lance, pcomp);
    vals.ordago = qo[0] * lanceVal(P, 1, 0, 0) + qo[1] * Po;
    porQue.ordago = `cree que lo veréis un ${pc(qo[1])} y entonces ganaría ${pc(Po)}`;
  } else {
    const N = apuesta.n, prev = apuesta.previa;
    vals.noquiero = otros + prev >= obj ? 0 : lanceVal(P, 0, prev, 0); // el «no quiero» se cobra al momento
    vals.quiero = apuesta.ordago ? P : lanceVal(P, 0, 0, N);
    if (!apuesta.ordago && !apuesta.tope) {
      const r = P >= 0.8 ? (pers.envidoFuerte || 2) : 2, N2 = N + r;
      const q = prevision(lec, responde, N2 >= 5 ? 'respuestaGrande' : 'respuesta', lance, pcomp);
      const Pq = PG([hip('quiero', { n: N2 })]).P, Pr = PG([hip('resubo', { n: N2 })]).P;
      vals.resubo = q[0] * lanceVal(P, N, 0, 0) + (q[1] + q[2]) * lanceVal(Pq, 0, 0, N2) + q[3] * Math.max(lanceVal(Pr, 0, N2, 0), Pr);
      extras.resubo = { n: r }; porQue.resubo = `cree que no querréis ${N2} un ${pc(q[0])}`;
      const qo = prevision(lec, responde, 'ordago', lance, pcomp), Po = PG([hip('quiero', { ordago: true })]).P;
      vals.ordago = qo[0] * lanceVal(P, N, 0, 0) + qo[1] * Po;
      porQue.ordago = `cree que lo veréis un ${pc(qo[1])} y entonces ganaría ${pc(Po)}`;
    }
  }
  // Tu compañera nunca echa un órdago por su cuenta: eso lo decides tú (Santi, 23-12)
  if (ctx.sinOrdago === seat) delete vals.ordago;
  // Carácter: margen para querer (sobre lo que se juega) y premio a la iniciativa
  const Sq = apuesta ? (apuesta.ordago ? 1 : Math.max(0.002, W(0, 0, apuesta.n + Vr, 0) - W(0, 0, 0, apuesta.n + Vp))) : Sref;
  const adj = {};
  for (const [a, v] of Object.entries(vals)) {
    const base = a.replace(/\d+$/, '');
    adj[a] = v + (base === 'quiero' ? -(pers.margenQuerer || 0) * Sq : base === 'envido' || base === 'resubo' || base === 'ordago' ? (pers.agresividad || 0) * Sref : 0)
      - (base === 'ordago' ? pers.reparoOrdago || 0 : 0); // echar órdago le cuesta: pide esa ventaja de partida
  }
  // Sin mano, envidar o resubir solo si su carácter se atreve (la semilla fija cuándo)
  const atrevido = apuesta ? azar < (pers.contrafarol || 0) : azar < (pers.farol || 0);
  // …salvo a la desesperada: si lo tranquilo (pasar, querer, no querer) le deja la partida casi perdida y atacar le da
  // mucho más, ataca aunque no lleve mano (p. ej. a 39-34, pasar la chica es perderla en el recuento)
  const ataque = Object.keys(vals).filter(a => /envido|resubo|ordago/.test(a)), calma = Object.keys(vals).filter(a => !ataque.includes(a));
  const calmaMax = calma.length ? Math.max(...calma.map(a => vals[a])) : 1;
  const desesperado = bluff && ataque.length && calmaMax <= (pers.casiPerdida ?? 0.35)
    && Math.max(...ataque.map(a => vals[a])) - calmaMax >= (pers.desesperado ?? 0.25);
  const vetadas = Object.keys(adj).filter(a => /envido|resubo|ordago/.test(a) && bluff && !atrevido && !desesperado);
  const posibles = Object.keys(adj).filter(a => !vetadas.includes(a)).sort((a, b) => adj[b] - adj[a]);
  let elegida = posibles[0], nota = '';
  // Cerca del empate entre las dos mejores, mezcla con la semilla: no hay una raya exacta que aprenderse
  const S = apuesta ? Sq : Sref, d = adj[posibles[0]] - adj[posibles[1]];
  if (posibles[1] && vals[posibles[1]] > 0.002 && d < 0.05 * S && azarMezcla < 0.5 * (1 - d / (0.05 * S))) { elegida = posibles[1]; nota = '; estaba muy igualado y esta vez elige la otra'; }
  // Se esconde: con mano muy buena pasa para que envidéis y resubir
  if (!apuesta && /envido|ordago/.test(elegida) && P >= 0.8 && azar < (pers.esconde || 0) && lance !== 'pares' && lance !== 'juego') {
    elegida = 'paso'; nota = `; se esconde: cree que gana ${pc(P)} y pasa para que envidéis`;
  }
  // Defensa mínima: ante un envite a grande, chica o punto quiere siempre con el mejor 2/(N+1) de las manos
  // (más un poco, según su carácter). Si no, un farol con cualquier cosa le sacaría piedras siempre.
  if (apuesta && !apuesta.ordago && elegida === 'noquiero' && BASE[lance] && pers.defensa) {
    const q = Math.min(1, 2 / (apuesta.n + 1) + pers.defensa), pr = percentil(lance, ctx.manos[seat]);
    if (pr >= 1 - q) { elegida = 'quiero'; nota = `; defensa: su mano está entre el mejor ${pc(q)} y no se deja farolear`; }
  }
  const accion = elegida.replace(/\d+$/, '');
  const esFarol = (accion === 'envido' || accion === 'resubo' || (accion === 'ordago')) && bluff;
  const partidaPc = Object.fromEntries(Object.entries(vals).map(([a, v]) => [a, r2(v)]));
  const otras = posibles.filter(a => a !== elegida).slice(0, 2).map(a => `${NOMBRE[a.replace(/\d+$/, '')] || a}${extras[a] && extras[a].n > 2 ? ' ' + extras[a].n : ''} ${pc(vals[a])}`).join(', ');
  const razon = `cree que gana el lance ${pc(P)}; ${NOMBRE[accion]}${extras[elegida] && extras[elegida].n > 2 ? ' ' + extras[elegida].n : ''} le deja la partida en ${pc(vals[elegida])}`
    + (otras ? ` (${otras})` : '') + (porQue[elegida] ? `; ${porQue[elegida]}` : '') + (esFarol ? (desesperado && !atrevido ? '; va de farol a la desesperada' : '; va de farol') : '') + nota;
  return { accion, ...(extras[elegida] || {}), ...(accion === 'envido' && !extras[elegida] ? { n: 2 } : {}), ...(esFarol ? { farol: true } : {}),
    ...(nota.includes('esconde') ? { esconde: true } : {}), personalidad: nombre, P: r2(P), fuerza: r2(fuerza), estilo: verTipos(tipos), partida: partidaPc, razon };
}

module.exports = { SENAS, decidir, probGanar, lectura, prob, prevision, partida, TABLAS, PERSONALIDADES, SESGOS, ESTILOS, nivel };
