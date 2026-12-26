#!/usr/bin/env node
// Genera el árbol de una mano para la web con el cerebro en los rivales.
// Lee una mano (cartas, marcador, asientos, intro…), recorre todas tus decisiones y las de tu compañera, pregunta al
// cerebro qué hace cada rival y escribe los nodos en el formato de siempre (events, options, rangos, alFinal…).
// Las lecciones salen en borrador (lo que se ve en la mesa); la jugada teórica, «learn» e «intro» se copian de la mano.
//   node scripts/cerebro/generar-mano.js content/hands/2026-12-04.json [--salida otra.json] [--stats stats.json]
//
// Bloque opcional en la mano:
//   "cerebro": { "rivales": { "1": { "personalidad": "prudente" }, "3": { "personalidad": "pegon" } },
//                "pilladas": [ { "seat": 2, "sena": "duples", "quien": 1 } ] }
// Los rivales no se hacen señas entre ellos. Una seña pillada (tuya o de tu compañera) siempre es verdad.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const M = require('./mus.js');
const { decidir } = require('./cerebro.js');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };

const NOMBRE_L = { grande: 'Grande', chica: 'Chica', pares: 'Pares', juego: 'Juego', punto: 'Punto' };
const DEL = { grande: 'la grande', chica: 'la chica', pares: 'los pares', juego: 'el juego', punto: 'el punto' };
const BASE = { grande: 1, chica: 1, punto: 0, pares: 0, juego: 0 }; // el punto cobra su 1 como jugada en el recuento
const ACCION = { envido: 'envido', paso: 'paso', ordago: 'ordago', quiero: 'quiero', noquiero: 'no_quiero', resubo: 'resubo' };
const ETIQ = {
  yo: { paso: 'Paso', envido: 'Envido', ordago: 'Órdago', quiero: 'Lo veo', noquiero: 'No quiero', resubo: 'Resubo' },
  comp: { paso: 'Pasa', envido: 'Envida', ordago: 'Tiramos el órdago', quiero: 'Velo', noquiero: 'No lo veas', resubo: 'Resube' },
};
const DICE = { paso: 'Paso', envido: 'Envido', ordago: '¡Órdago!', quiero: 'Quiero', noquiero: 'No quiero', resubo: 'Resubo' };

function generar(mano, opts = {}) {
  const obj = (mano.score && mano.score.objetivo) || 40;
  const manos = (opts.cartas || mano.seats.map(s => s.cards)).map(M.deCartas);
  M.real31(!!(mano.reglas && mano.reglas.real31));
  const pre = opts.prefijo || '';
  const jugador = mano.player, comp = (jugador + 2) % 4;
  const manoSeat = opts.mano != null ? opts.mano : (mano.seats.find(s => s.role === 'mano') || { seat: 0 }).seat;
  const orden = [0, 1, 2, 3].map(i => (manoSeat + i) % 4);
  const equipo = s => mano.seats[s].team, nuestro = s => equipo(s) === 'nosotros';
  const cb = mano.cerebro || {};
  const personalidad = {}, ajustes = {};
  for (const s of [0, 1, 2, 3].filter(x => !nuestro(x))) {
    const r = (cb.rivales || {})[s] || {};
    personalidad[s] = r.personalidad || 'prudente';
    if (r.ajustes) ajustes[s] = r.ajustes;
  }
  const hayJuego = manos.some(c => M.valor('juego', c) > 0);
  const LANCES = ['grande', 'chica', 'pares', hayJuego ? 'juego' : 'punto'];
  const ganador = l => { let b = null, bk = -1; for (const s of orden) { if (!M.tiene(l, manos[s])) continue; const k = M.valor(l, manos[s]); if (k > bk) { bk = k; b = s; } } return b; };
  const eqGana = l => { const g = ganador(l); return g == null ? null : equipo(g); };
  const quien = s => s === jugador ? 'tú' : s === comp ? 'tu compañera' : s === (jugador + 1) % 4 ? 'el rival de tu derecha' : 'el rival de tu izquierda';
  const Quien = s => quien(s)[0].toUpperCase() + quien(s).slice(1);
  const cartasDe = s => M.texto(manos[s]);
  const jugadas = (l, eq) => orden.filter(s => equipo(s) === eq).reduce((a, s) => a + (l === 'pares' ? M.piedrasPares(manos[s]) : l === 'juego' ? M.piedrasJuego(manos[s]) : 0), 0) + (l === 'punto' ? 1 : 0);
  const nodes = {}, cuenta = {};
  const nuevoId = b => { const base = pre + b; cuenta[base] = (cuenta[base] || 0) + 1; return cuenta[base] === 1 ? base : `${base}_${cuenta[base]}`; };
  // Premisa de la mano: lo que ya han hecho los rivales antes de tu primera decisión (fijo, no lo decide el cerebro)
  // inicio: [{ seat, accion: 'paso'|'envido'|'ordago', n?, say? }, { seat: compañera, accion: 'palabra' }]
  const inicio = (opts.inicio || cb.inicio || []).slice();
  // Una jugada con «lance» (p. ej. { seat: 3, lance: 'chica', accion: 'ordago' }) se aplica cuando ese rival habla en ese
  // lance, sin envite encima, sea cual sea el camino; las demás, en orden en el primer lance.
  const fijo = (st, s, l) => {
    if (!st.inicio || !st.inicio.length) return null;
    let k = st.inicio.findIndex(x => x.lance && x.lance === l && x.seat === s);
    if (k < 0) { k = st.inicio.findIndex(x => !x.lance); if (k < 0 || l !== LANCES[0] || st.inicio[k].seat !== s) return null; }
    const x = st.inicio[k]; st.inicio = st.inicio.filter((_, i) => i !== k); return x;
  };
  // Guion de un lance (excepcional, lo pide la mano): lo que hacen los rivales en ese lance no lo decide el cerebro.
  //   "guion": { "grande": { "habla": { "1": "paso", "3": "ordago" }, "aEnvite": "ordago", "aOrdago": "noquiero" } }
  //   aEnvite también por cantidad: [{ "hasta": 2, "accion": "noquiero" }, { "accion": "quiero" }]
  //   habla = qué hace cada rival cuando le toca sin envite encima; aEnvite = qué contesta a nuestro envite (ordago, quiero,
  //   noquiero); aOrdago = qué contesta a nuestro órdago (quiero o noquiero).
  // "companera": "pasa" (excepcional, mano 17-12): tu compañera pasa siempre sola y no decides por ella;
  // ante un envite te pasa la palabra si hablas en ese lance, y si no, no lo quiere.
  const compPasa = cb.companera === 'pasa';
  // Norma general (Santi, 23-12): decides por tu compañera solo cuando abre un lance (habla sin envite encima). En cuanto hay un
  // envite contesta ella con sus cartas (el cerebro, como prudente), y nunca echa ni ve un órdago por su cuenta: eso lo decides
  // siempre tú, también por ella si es la única de los dos que juega el lance.
  // "companera": "sola" (Santi, 20-12): además, en un lance en el que tú no hablas (pares o juego que no llevas) también abre
  // ella sola. Sin ese campo lo abres tú (p. ej. si te ha hecho la seña y sabes lo que lleva).
  const compSola = cb.companera === 'sola';
  const sola = (s, parts) => compSola && s === comp && !parts.includes(jugador);
  const guion = (l, k) => cb.guion && cb.guion[l] ? cb.guion[l][k] : undefined;
  // A falta de una para las dos parejas, cualquier envite es un órdago
  const soloOrdago = st => obj - st.marcador.nosotros <= 1 && obj - st.marcador.ellos <= 1;
  const alCerebro = []; // lo que habría hecho el cerebro donde la mano fija la jugada
  const ctxDe = st => ({ manos, orden, log: st.log, senas: false, jugador, equipo, personalidad, ajustes, marcador: st.marcador, objetivo: obj,
    opciones: {}, lances: st.lances, lancesMano: LANCES, conocidas: q => [q], sinOrdago: comp });
  const copia = st => ({ log: st.log.slice(), marcador: { ...st.marcador }, lances: { ...st.lances }, ev: st.ev.slice(), auto: st.auto, oye: st.oye, vistas: JSON.parse(JSON.stringify(st.vistas)), sinks: st.sinks, ultimas: st.ultimas, rec: JSON.parse(JSON.stringify(st.rec)), ruta: st.ruta, inicio: st.inicio });
  const anota = (st, s, l, tipo, x) => st.log.push({ seat: s, lance: l, tipo, ...(x || {}) });
  const habla = (st, s, say, x) => st.ev.push({ seat: s, say, ...(x || {}) });
  // Lo que el lance deja para el recuento: en la última opción nuestra del lance (o en el recuento del final)
  const alFinal = (st, l, eq, v) => {
    if (st.sinks && st.sinks.length) for (const o of st.sinks) { o.alFinal = o.alFinal || {}; o.alFinal[eq] = v; }
    else { st.rec[l] = st.rec[l] || {}; st.rec[l][eq] = (st.rec[l][eq] || 0) + (+v || 0); }
  };
  const ya = (st, eq, v, num = v) => { // num: lo mismo en número (para la menor cantidad de su tramo) cuando v es «envite» // puntos que se apuntan ya (un «no quiero»)
    if (st.sinks) for (const o of st.sinks) { o.scoreDelta = o.scoreDelta || {}; o.scoreDelta[eq] = v; }
    if (typeof num === 'number') st.marcador[eq] = Math.min(obj, st.marcador[eq] + num);
  };

  // ---------- finales ----------
  function finOrdago(st, l) {
    const g = ganador(l), eq = equipo(g), id = nuevoId(`fin_${l}_ordago`);
    nodes[id] = { type: 'end', reveal: true, lance: l, outcome: { winner: eq, score: { [eq]: obj } }, highlight: [[g, [0, 1, 2, 3]]],
      text: `${g === jugador ? 'Ganas' : Quien(g) + ' gana'} ${DEL[l]} con ${cartasDe(g)}${l === 'juego' || l === 'punto' ? ` (${M.puntos(manos[g])})` : ''}: el órdago ${eq === 'nosotros' ? 'es vuestro' : 'es suyo'} y la partida también.` };
    if (st.oye) nodes[id].events = st.ev;
    return id;
  }
  function finRecuento(st, motivo) {
    const rec = JSON.parse(JSON.stringify(st.rec));
    for (const l in st.vistas) for (const eq in st.vistas[l]) { rec[l] = rec[l] || {}; rec[l][eq] = (rec[l][eq] || 0) + st.vistas[l][eq]; }
    const frases = [], hl = [];
    for (const l of ['pares', 'juego', 'punto']) {
      if (!LANCES.includes(l)) continue;
      // El punto vale 1 para quien lo gana (en paso, visto o no querido: «punto y miedo», 1 del no quiero y 1 del punto)
      // Un envite de pares, juego o punto no querido lo gana quien envidó: cobra sus jugadas aunque las del otro fueran mejores
      const nq = st.lances[l] && st.lances[l].gana;
      const eq = nq || eqGana(l); if (!eq) continue;
      const v = jugadas(l, eq); if (!v) continue;
      rec[l] = rec[l] || {}; rec[l][eq] = (rec[l][eq] || 0) + v;
      const conJugada = orden.filter(s => equipo(s) === eq && M.tiene(l, manos[s])).sort((a, b) => M.valor(l, manos[b]) - M.valor(l, manos[a]));
      const g = nq ? conJugada[0] : ganador(l);
      for (const x of nq ? conJugada : [g]) hl.push([x, [0, 1, 2, 3]]);
      const suyo = eq === 'nosotros' ? (l === 'pares' ? 'son vuestros' : 'es vuestro') : (l === 'pares' ? 'son suyos' : 'es suyo');
      const quien_ = nq ? (eq === 'nosotros' ? ' por no quererlos ellos' : ' por no quererlos vosotros') : '';
      frases.push(`${DEL[l]} ${suyo}${nq ? (l === 'pares' ? quien_ : quien_.replace('quererlos', 'quererlo')) : ''} (${cartasDe(g)}${l === 'juego' || l === 'punto' ? `, ${M.puntos(manos[g])}` : ''})`);
    }
    for (const l of ['chica', 'grande']) { if (!LANCES.includes(l) || !st.lances[l] || !/paso|quiero/.test(st.lances[l].estado) || st.lances[l].estado === 'noquiero') continue;
      const g = ganador(l), suya = l === 'punto' ? (equipo(g) === 'nosotros' ? 'vuestro' : 'suyo') : (equipo(g) === 'nosotros' ? 'vuestra' : 'suya');
      frases.unshift(`${DEL[l]} es ${suya} (${cartasDe(g)}${l === 'punto' ? `, ${M.puntos(manos[g])}` : ''})`); }
    if (!frases.length) frases.push('no queda nada por contar');
    const id = nuevoId(motivo === 'no_quiero' ? 'fin_noquiero' : 'fin');
    nodes[id] = { type: 'end', reveal: true, lance: LANCES[LANCES.length - 1], outcome: { winner: 'auto', recuento: rec, ...(Object.keys(st.vistas).length ? { vistas: st.vistas } : {}) }, highlight: hl,
      // Los puntos los desglosa la web debajo de este texto (recuentoHTML en play/plantilla.html)
      text: `Al recuento: ${frases.join('; ')}.`
        .replace(/\(los /g, '(').replace(/^Al recuento: La/, 'Al recuento: la') };
    // Con «companera: pasa» un lance puede jugarse entero sin decisión tuya (p. ej. el juego, si no llevas): la web reproduce lo que se dijo
    if ((compPasa || st.oye) && st.ev.some(e => !nuestro(e.seat) || e.seat === comp)) nodes[id].events = st.ev;
    return id;
  }
  function finNoQuiero(st) {
    const eq = st.marcador.nosotros >= obj ? 'nosotros' : 'ellos', id = nuevoId('fin_noquiero');
    nodes[id] = { type: 'end', reveal: true, lance: st.l, outcome: { winner: eq, score: { [eq]: obj } }, highlight: [],
      text: `Con ese «no quiero» ${eq === 'nosotros' ? 'llegáis' : 'llegan'} a ${obj}: la partida es ${eq === 'nosotros' ? 'vuestra' : 'suya'}.` };
    if (st.oye) nodes[id].events = st.ev;
    return id;
  }

  // ---------- recorrido ----------
  function siguiente(st, i) {
    st.sinks = null; st.auto = false;
    if (i >= LANCES.length) return finRecuento(st);
    const l = LANCES[i]; st.l = l;
    let parts = orden;
    if (l === 'pares' || l === 'juego') {
      orden.forEach((s, k) => { const si = M.tiene(l, manos[s]); anota(st, s, l, 'declara', { si }); habla(st, s, k === 0 ? `${NOMBRE_L[l]} ${si ? 'sí' : 'no'}` : si ? 'Sí' : 'No', k === 0 ? { clear: true } : {}); });
      parts = orden.filter(s => M.tiene(l, manos[s]));
      if (!parts.some(nuestro) || parts.every(nuestro)) { st.lances[l] = { estado: 'sin' }; return siguiente(st, i + 1); }
    }
    if (l === 'punto') orden.forEach((s, k) => habla(st, s, k === 0 ? 'Juego no' : 'No', k === 0 ? { clear: true } : {}));
    return turno(st, l, parts, 0, s2 => siguiente(s2, i + 1));
  }
  // Habla alguien sin envite encima
  function turno(st, l, parts, idx, cont) {
    if (idx >= parts.length) { // lance en paso
      st.lances[l] = { estado: 'paso' };
      if (BASE[l]) alFinal(st, l, eqGana(l), BASE[l]);
      return cont(st);
    }
    const s = parts[idx];
    if (s === comp && compPasa) { anota(st, s, l, 'paso'); habla(st, s, 'Paso'); return turno(st, l, parts, idx + 1, cont); }
    if (sola(s, parts)) {
      st.auto = st.oye = true;
      let d = decidir(ctxDe(st), s, l, null);
      // Un envite que llega a lo que os falta es un órdago: ese no lo echa ella
      if (d.accion === 'envido' && (soloOrdago(st) || (d.n || 2) >= obj - st.marcador.nosotros)) d = { accion: 'paso' };
      if (d.accion === 'paso') { anota(st, s, l, 'paso'); habla(st, s, 'Paso'); return turno(st, l, parts, idx + 1, cont); }
      return envidaSola(st, l, parts, s, { n: 0, previa: 1, nivel: 0 }, d.n || 2, cont);
    }
    if (nuestro(s)) {
      return decision(st, l, s, null, [
        ['paso', s2 => { anota(s2, s, l, 'paso'); return turno(s2, l, parts, idx + 1, cont); }],
        ...(soloOrdago(st) ? [] : [['envido', (s2, o) => apuestaNuestra(s2, l, parts, s, { n: 0, previa: 1, nivel: 0, expr: null }, o, cont)]]),
        ['ordago', s2 => { anota(s2, s, l, 'ordago'); return respondeRival(s2, l, parts, s, { ordago: true, n: 2, previa: 1, nivel: 0 }, cont); }],
      ], parts);
    }
    const f = fijo(st, s, l);
    let d = decidir(ctxDe(st), s, l, null);
    const g = (guion(l, 'habla') || {})[s];
    if (g && !f) { alCerebro.push({ seat: s, lance: l, premisa: 'guion ' + g, cerebro: d.accion + (d.n ? ' ' + d.n : '') }); d = { accion: g, n: 2 }; }
    if (f) { alCerebro.push({ seat: s, lance: l, premisa: f.accion + (f.n ? ' ' + f.n : ''), cerebro: d.accion + (d.n ? ' ' + d.n : '') }); d = { accion: f.accion, n: f.n || 2, say: f.say, x: f.clear ? { clear: true } : {} }; }
    if (d.accion === 'envido' && soloOrdago(st)) d = { accion: 'ordago' };
    anota(st, s, l, d.accion, { n: d.n || 2 });
    if (d.accion === 'paso') { habla(st, s, d.say || 'Paso', d.x); return turno(st, l, parts, idx + 1, cont); }
    if (d.accion === 'ordago') { habla(st, s, d.say || '¡Órdago!', { style: 'ordago', ...d.x }); return respondemos(st, l, parts, s, { ordago: true, n: 2, previa: 1, nivel: 0 }, cont); }
    habla(st, s, d.say || (d.n > 2 ? `Envido ${d.n}` : 'Envido'), d.x);
    return respondemos(st, l, parts, s, { n: d.n || 2, previa: 1, nivel: 0 }, cont);
  }
  // Primer asiento de una pareja que contesta a quien ha envidado
  const contesta = (parts, by, eq) => { const k = parts.indexOf(by); return [...parts.slice(k + 1), ...parts.slice(0, k)].find(s => equipo(s) === eq); };
  // Contestan los rivales a un envite o un órdago nuestro (Santi, 20-12): puede contestar cualquiera de los dos.
  // Habla primero el que va detrás de quien envidó; si no lo quiere, contesta su compañero (si juega el lance).
  // Si ninguno lo quiere, dicen «No quiero» los dos; si uno lo quiere, resube o echa órdago, contesta solo ese.
  // decide(log, asiento) → decisión del cerebro con ese registro. Devuelve { rival, d, antes: [quien ya dijo «No quiero»], calla }
  function contestanRivales(log, l, parts, by, decide) {
    const r1 = contesta(parts, by, 'ellos'), r2 = parts.find(x => !nuestro(x) && x !== r1);
    const d1 = decide(log, r1);
    if (d1.accion !== 'noquiero' || r2 == null) return { rival: r1, d: d1, antes: [] };
    const d2 = decide([...log, { seat: r1, lance: l, tipo: 'noquiero', resp: true }], r2);
    return d2.accion === 'noquiero' ? { rival: r2, d: d2, antes: [r1] } : { rival: r2, d: d2, antes: [], calla: r1 };
  }
  // Lo que dice el primer rival antes que su compañero: «No quiero» si los dos lo rechazan; si su compañero lo quiere, nada
  function primeroRival(st, l, c, ordago) {
    for (const s of c.antes) { anota(st, s, l, 'noquiero', { resp: true, ...(ordago ? { ordago: true } : {}) }); habla(st, s, 'No quiero'); }
    if (c.calla != null) anota(st, c.calla, l, 'noquiero', { resp: true, ...(ordago ? { ordago: true } : {}) });
  }

  // Envidamos (o resubimos) nosotros: el rival contesta según la cantidad → rangos
  // ap = lo que había antes: { n: total envidado por ellos (0 si nada), previa, nivel, expr }
  function apuestaNuestra(st, l, parts, s, ap, o, cont) {
    const resubo = ap.n > 0, falta = obj - st.marcador.nosotros, max = Math.max(2, falta - 1 - ap.n);
    const gE = guion(l, 'aEnvite');
    const resp = N => contestanRivales([...st.log, { seat: s, lance: l, tipo: resubo ? 'resubo' : 'envido', n: ap.n + N, resp: resubo }], l, parts, s,
      (log, rival) => gE ? { accion: porCantidad(gE, ap.n + N) } : decidir(ctxDe({ ...st, log }), rival, l, { n: ap.n + N, previa: resubo ? ap.n : 1, ordago: false, tope: ap.nivel + 1 >= 2 }));
    const grupos = [];
    // Si el rival resube y contesta tu compañera, lo que diga ella también puede cambiar con la cantidad
    const suya = (c, N) => {
      if (c.d.accion !== 'resubo') return '';
      const s3 = copia(st), n = ap.n + N, r = c.d.n || 2;
      anota(s3, s, l, resubo ? 'resubo' : 'envido', { n, resp: resubo }); primeroRival(s3, l, c); anota(s3, c.rival, l, 'resubo', { resp: true, n: n + r });
      if (contestan(l, parts, c.rival, { de: s })[0] !== comp) return '';
      return decideComp(s3, l, { n: n + r, previa: n, nivel: ap.nivel + 1, expr: true }).accion;
    };
    for (let N = 2; N <= max; N++) { const c = resp(N), k = [c.rival, c.antes, c.calla, c.d.accion, c.d.n || '', suya(c, N)].join(':'); const g = grupos[grupos.length - 1]; if (g && g.k === k) g.hasta = N; else grupos.push({ k, desde: N, hasta: N, c }); }
    if (resubo) o.apuesta = ap.n;
    const rangos = [];
    grupos.forEach((g, gi) => {
      const r = gi === grupos.length - 1 ? {} : { hasta: g.hasta };
      const sinks = g.desde === 2 ? [o, r] : [r];
      const s2 = copia(st); s2.sinks = sinks; s2.ultimas = sinks;
      const N = g.desde;
      anota(s2, s, l, resubo ? 'resubo' : 'envido', { n: ap.n + N, resp: resubo });
      r.next = sigueRival(s2, l, parts, s, g.c, { n: ap.n + N, previa: resubo ? ap.n : 1, nivel: ap.nivel + 1, mio: N, resubo }, cont);
      if (g.desde === 2) o.next = r.next;
      rangos.push(r);
    });
    if (grupos.length > 1) o.rangos = rangos;
    return o.next;
  }
  // aEnvite del guion: una acción, o por cantidad [{ "hasta": 2, "accion": "noquiero" }, { "accion": "quiero" }]
  // (el primero cuyo «hasta» cubra lo envidado en total; sin «hasta» cubre el resto)
  function porCantidad(g, total) { return Array.isArray(g) ? (g.find(r => r.hasta == null || total <= r.hasta) || g[g.length - 1]).accion : g; }
  // Tu compañera envida (o resube) sola: el rival contesta a esa cantidad
  function envidaSola(st, l, parts, s, ap, N, cont) {
    const resubo = ap.n > 0, gE = guion(l, 'aEnvite');
    anota(st, s, l, resubo ? 'resubo' : 'envido', { n: ap.n + N, resp: resubo });
    habla(st, s, resubo ? `${N} más` : N > 2 ? `Envido ${N}` : 'Envido');
    const c = contestanRivales(st.log, l, parts, s, (log, rival) => gE ? { accion: porCantidad(gE, ap.n + N) }
      : decidir(ctxDe({ ...st, log }), rival, l, { n: ap.n + N, previa: resubo ? ap.n : 1, ordago: false, tope: ap.nivel + 1 >= 2 }));
    return sigueRival(st, l, parts, s, c, { n: ap.n + N, previa: resubo ? ap.n : 1, nivel: ap.nivel + 1, mio: N, resubo }, cont);
  }
  // Lo que se cobra en algo que ha decidido ella sola: lo apunta la web al pasar por tu última opción («aparte»), en su lance.
  // visto = se cobra en el recuento; si no, es un «no quiero» y se apunta ya. Sin decisión tuya antes, va en el recuento del final.
  const aparte = (st, l, eq, v, visto, num = v) => {
    if (st.ultimas) for (const o of st.ultimas) o.aparte = [...(o.aparte || []), { lance: l, [eq]: v, ...(visto ? { visto: true } : {}) }];
    else { const x = visto ? st.vistas : st.rec; x[l] = x[l] || {}; x[l][eq] = (x[l][eq] || 0) + num; }
    if (!visto && st.ultimas) st.marcador[eq] = Math.min(obj, st.marcador[eq] + num);
  };
  // El rival ya ha decidido qué contesta a nuestra apuesta
  function sigueRival(st, l, parts, s, c, ap, cont) {
    const { rival, d } = c;
    primeroRival(st, l, c);
    anota(st, rival, l, d.accion, { resp: true, n: d.accion === 'resubo' ? ap.n + (d.n || 2) : ap.n });
    const cant = ap.resubo ? `cantidad+${ap.previa}` : 'cantidad';
    if (d.accion === 'quiero') { habla(st, rival, 'Quiero'); st.lances[l] = { estado: 'quiero', n: ap.n }; if (st.auto) aparte(st, l, eqGana(l), ap.n, true); else alFinal(st, l, eqGana(l), cant); return cont(st); }
    if (d.accion === 'noquiero' && st.auto) { habla(st, rival, 'No quiero'); aparte(st, l, 'nosotros', ap.previa); st.lances[l] = { estado: 'noquiero', gana: 'nosotros' }; return st.marcador.nosotros >= obj ? finNoQuiero(st) : cont(st); }
    if (d.accion === 'noquiero') { habla(st, rival, 'No quiero'); ya(st, 'nosotros', ap.previa); st.lances[l] = { estado: 'noquiero', gana: 'nosotros' }; return st.marcador.nosotros >= obj ? finNoQuiero(st) : cont(st); }
    if (d.accion === 'ordago') { habla(st, rival, '¡Órdago!', { style: 'ordago' }); return respondemos(st, l, parts, rival, { ordago: true, de: s, n: ap.n, previa: ap.n, nivel: ap.nivel, ...(st.auto ? {} : { expr: 'envite', exprPrevia: 'envite' }) }, cont); }
    const r = d.n || 2; habla(st, rival, `${r} más`);
    if (st.auto) return respondemos(st, l, parts, rival, { de: s, sola: true, n: ap.n + r, previa: ap.n, nivel: ap.nivel }, cont);
    return respondemos(st, l, parts, rival, { de: s, n: ap.n + r, previa: ap.n, nivel: ap.nivel, expr: `envite+${r}`, exprPrevia: 'envite', exprYa: `cantidad+${r + (ap.resubo ? ap.previa : 0)}`, exprPreviaYa: cant }, cont);
  }
  // Echamos órdago (de entrada o sobre un envite suyo): el rival lo ve o no
  function respondeRival(st, l, parts, s, ap, cont) {
    const gO = guion(l, 'aOrdago');
    const c = contestanRivales(st.log, l, parts, s, (log, r) => {
      const a = gO || decidir(ctxDe({ ...st, log }), r, l, { n: ap.n, previa: ap.previa, ordago: true, tope: true }).accion;
      return { accion: a === 'quiero' ? 'quiero' : 'noquiero' };
    });
    const { rival, d } = c;
    primeroRival(st, l, c, true);
    anota(st, rival, l, d.accion === 'quiero' ? 'quiero' : 'noquiero', { resp: true, ordago: true });
    if (d.accion === 'quiero') { habla(st, rival, 'Quiero'); return finOrdago(st, l); }
    habla(st, rival, 'No quiero'); (st.auto ? aparte : ya)(st, ...(st.auto ? [l] : []), 'nosotros', ap.exprPrevia || ap.previa); st.lances[l] = { estado: 'noquiero', gana: 'nosotros' };
    return st.marcador.nosotros >= obj ? finNoQuiero(st) : cont(st);
  }
  // Quién contesta de los nuestros, en orden: primero el que va detrás de quien envidó y, si no lo quiere, el otro (como los
  // rivales). A una resubida contesta primero quien envidó; si el envite era tuyo (o «envida por mí»), solo tú.
  function contestan(l, parts, by, ap) {
    const k = parts.indexOf(by), xs = [...parts.slice(k + 1), ...parts.slice(0, k)].filter(nuestro);
    if (ap.de == null) return xs;
    if (ap.de === jugador || (!ap.sola && xs.includes(jugador) && M.valor(l, manos[jugador]) > M.valor(l, manos[comp]))) return [jugador];
    return [comp, ...xs.filter(x => x !== comp)];
  }
  // Lo que contesta tu compañera a un envite, con sus cartas: quiero, noquiero o resubo (nunca órdago)
  function decideComp(st, l, ap) {
    const d = decidir(ctxDe(st), comp, l, { n: ap.n, previa: ap.previa, ordago: false, tope: !!ap.expr || ap.nivel >= 2 });
    // Resubir hasta lo que os falta sería un órdago
    return d.accion === 'resubo' && ap.n + (d.n || 2) >= obj - st.marcador.nosotros ? { accion: 'quiero' } : d;
  }
  // Solo una pareja, y de pitos o de cuatros
  const parBajo = c => M.piedrasPares(c) === 1 && M.valor('pares', c) <= M.valor('pares', M.deCartas(['4o', '4c', '7e', 'Re']));
  function contestaSola(st, l, parts, ap, cont, ultima) {
    st.oye = true;
    const s = comp, d = decideComp(st, l, ap);
    // Con cartas flojas (cree que lo ganáis menos de la mitad de las veces) no te obliga a verlo aunque la cuenta le salga por poco:
    // te pasa la palabra y decides tú. Con una pareja de pitos o de cuatros, siempre (Santi, 26-12: «el peor par de todos»).
    // Lo mismo si tú ya has dicho «No quiero»: no lo quiere ella por su cuenta.
    // Si también juegas tú el lance, ella dice lo que hace con sus cartas y sigues tú: si no lo quiere, contestas tú; si lo quiere,
    // el envite queda visto y solo decides si subís (resubir y el órdago son cosa tuya).
    if (parts.includes(jugador) && d.accion !== 'noquiero' && (!(d.P >= 0.5) || (l === 'pares' && parBajo(manos[comp])))) d.accion = 'noquiero';
    if (!ultima) { habla(st, s, { quiero: 'Yo lo quiero', resubo: 'Yo subiría' }[d.accion] || 'Paso la palabra'); return { quiere: d.accion !== 'noquiero' }; }
    if (d.accion === 'quiero') {
      habla(st, s, 'Quiero'); anota(st, s, l, 'quiero', { resp: true, n: ap.n }); st.lances[l] = { estado: 'quiero', n: ap.n };
      if (ap.exprYa) alFinal(st, l, eqGana(l), ap.exprYa); else aparte(st, l, eqGana(l), ap.n, true);
      return cont(st);
    }
    if (d.accion === 'resubo') { st.auto = true; return envidaSola(st, l, parts, s, { n: ap.n, previa: ap.n, nivel: ap.nivel + 1 }, d.n || 2, cont); }
    habla(st, s, 'No quiero'); anota(st, s, l, 'noquiero', { resp: true, n: ap.n }); aparte(st, l, 'ellos', ap.exprPreviaYa || ap.previa, false, ap.previa);
    st.lances[l] = { estado: 'noquiero', gana: 'ellos' };
    return st.marcador.ellos >= obj ? finNoQuiero(st) : cont(st);
  }
  // Nos han envidado (o echado órdago)
  function respondemos(st, l, parts, by, ap, cont) {
    let s = contesta(parts, by, 'nosotros');
    const f = s === comp && fijo(st, s, l);
    if (f && f.accion === 'palabra') { habla(st, s, f.say || 'Paso la palabra'); s = jugador; }
    if (s === comp && compPasa) {   // tu compañera no decide: si hablas tú en este lance te pasa la palabra; si no, no lo quiere
      if (parts.includes(jugador)) { habla(st, s, 'Paso la palabra'); s = jugador; }
      else { habla(st, s, 'No quiero'); anota(st, s, l, 'noquiero', { resp: true, ordago: ap.ordago, n: ap.n });
        // Lo apunta la web al pasar por tu última opción, pero en este lance («aparte»), no en el de la opción
        const v = ap.exprPrevia || ap.previa;
        if (st.ultimas) for (const o of st.ultimas) o.aparte = [...(o.aparte || []), { lance: l, ellos: v }];
        if (typeof v === 'number') st.marcador.ellos = Math.min(obj, st.marcador.ellos + v);
        st.lances[l] = { estado: 'noquiero', gana: 'ellos' }; return st.marcador.ellos >= obj ? finNoQuiero(st) : cont(st); }
    }
    let quiere = false; // ella ya lo ha querido con sus cartas
    let tras = false; // si no lo quieres tú, ¿puede quererlo ella?
    if (ap.ordago) { // el órdago lo decides siempre tú
      if (s === comp && parts.includes(jugador)) { habla(st, s, 'Paso la palabra'); s = jugador; }
    } else if (!compPasa && !(f && f.accion === 'palabra')) {
      const xs = contestan(l, parts, by, ap); s = xs[0];
      if (s === comp) {
        const r = contestaSola(st, l, parts, ap, cont, xs.length === 1);
        if (xs.length === 1) return r;
        s = jugador; quiere = r.quiere;
      } else tras = xs[1] === comp;
    }
    const total = ap.expr || ap.n, previa = ap.exprPrevia || ap.previa;
    const ops = [
      ['quiero', s2 => { anota(s2, s, l, 'quiero', { resp: true, ordago: ap.ordago, n: ap.n }); if (ap.ordago) return finOrdago(s2, l);
        s2.lances[l] = { estado: 'quiero', n: ap.n }; alFinal(s2, l, eqGana(l), total); return cont(s2); }],
      ['noquiero', s2 => { anota(s2, s, l, 'noquiero', { resp: true, ordago: ap.ordago, n: ap.n });
        if (tras) return contestaSola(s2, l, parts, ap, cont, true);
        ya(s2, 'ellos', previa, ap.previa); s2.lances[l] = { estado: 'noquiero', gana: 'ellos' };
        return s2.marcador.ellos >= obj ? finNoQuiero(s2) : cont(s2); }],
    ];
    if (!ap.ordago && ap.nivel < 2 && !ap.expr) ops.push(['resubo', (s2, o) => apuestaNuestra(s2, l, parts, s, { n: ap.n, previa: ap.n, nivel: ap.nivel + 1 }, o, cont)]);
    if (!ap.ordago) ops.push(['ordago', s2 => { anota(s2, s, l, 'ordago', { resp: true, n: ap.n }); return respondeRival(s2, l, parts, s, { ordago: true, n: ap.n, previa: ap.n, exprPrevia: ap.expr || null, nivel: ap.nivel + 1 }, cont); }]);
    return decision(st, l, s, quiere ? { ...ap, quiere } : ap, quiere ? ops.filter(o => o[0] !== 'noquiero') : ops, parts);
  }
  // Un nodo de decisión nuestro (tuyo o de tu compañera)
  function decision(st, l, s, ap, ops, parts) {
    const esComp = s === comp, et = esComp ? ETIQ.comp : ETIQ.yo;
    const id = nuevoId(`${l}${esComp ? 'c' : ''}`);
    const node = { type: 'decision', lance: l, ...(esComp ? { habla: comp } : {}), events: st.ev, prompt: '', hint: '', options: [] };
    nodes[id] = node;
    node.prompt = pregunta(st, l, s, ap, esComp);
    node.hint = pista(l, s, ap);
    if (opts.stats && opts.stats[l]) node.stats = { lance: opts.stats[l] };
    // Turno de la compañera: el botón es lo que le dices tú y su bocadillo, lo que dice ella.
    // «Envida por mí» si el lance lo llevas mejor tú; si no, «Envida 2» (con sus cartas).
    const porMi = esComp && M.valor(l, manos[jugador]) > M.valor(l, manos[comp]);
    const etiqueta = a => esComp && a === 'envido' ? (porMi ? 'Envida por mí' : 'Envida 2') : et[a];
    const dice = a => esComp && a === 'envido' ? (porMi ? '{n} con las de mi compañero' : 'Vamos con {n}') : DICE[a];
    for (const [accion, f] of ops) {
      const o = { label: ap && ap.quiere && accion === 'quiero' ? 'Lo vemos' : etiqueta(accion), action: ACCION[accion], ...(esComp && accion === 'quiero' ? { dice: 'Quiero' } : {}) };
      node.options.push(o);
      const s2 = copia(st); s2.ev = [{ seat: s, say: dice(accion), clear: true, ...(accion === 'ordago' ? { style: 'ordago' } : {}) }]; s2.sinks = [o]; s2.ultimas = [o]; s2.auto = s2.oye = false;
      const r = f(s2, o);
      if (!o.next) o.next = r;
      o.lesson = leccion(l, s, accion, o);
    }
    return id;
  }
  const pregunta = (st, l, s, ap, esComp) => {
    const who = esComp ? 'Le toca a tu compañera. ¿Qué le dices?' : ap && ap.quiere ? 'Tu compañera lo quiere. ¿Lo dejáis así o subes?' : '¿Qué haces?';
    if (!ap) return `${NOMBRE_L[l]}. ${esComp ? '' : s === orden[0] ? 'Eres mano y hablas el primero. ' : ''}${who}`.replace('. Le', '. Le');
    if (ap.ordago) return `${NOMBRE_L[l]}: os echan órdago. ${who}`;
    if (ap.expr) return `${NOMBRE_L[l]}: os resuben ${ap.expr.split('+')[1]} más. ${who}`;
    return `${NOMBRE_L[l]}: van ${ap.n} envidados. ${who}`;
  };
  const pista = (l, s, ap) => {
    const c = manos[jugador];
    const tuyo = l === 'pares' ? (M.valor('pares', c) ? `Llevas ${M.describe('pares', c)}.` : 'No llevas pares.')
      : l === 'juego' || l === 'punto' ? `Llevas ${M.puntos(c)}.` : `Llevas ${M.texto(c)}.`;
    return s === comp ? `${tuyo} No ves sus cartas.` : tuyo;
  };
  // Lección en borrador: lo que pasa en la mesa al elegir esa opción (Santi la reescribe)
  function leccion(l, s, accion, o) {
    const t = leccion0(l, s, accion, o).replace(/ de el /g, ' del ').replace(/ a el /g, ' al ').replace(/ con tú /g, ' contigo ').replace(/ de tú /g, ' tuya ')
      .replace(/(los pares) es /gi, '$1 son ').replace(/(los pares) era /gi, '$1 eran ').replace(/(el juego|el punto) es tuya/gi, '$1 es tuyo').replace(/(los pares) son tuya/gi, '$1 son tuyos').replace(/(el juego|el punto) era tuya/gi, '$1 era tuyo').replace(/(los pares) eran tuya/gi, '$1 eran tuyos');
    if (s !== comp) return t;
    return t.replace(/^Pasas/, 'Pasa').replace(/^Lo ves/, 'Lo ve').replace(/^No lo quieres/, 'No lo ve');
  }
  function leccion0(l, s, accion, o) {
    const g = ganador(l), eqG = g == null ? null : equipo(g), suyo = eqG === 'ellos', de = g == null ? '' : `${quien(g)} (${cartasDe(g)})`;
    const sd = o.scoreDelta && (o.scoreDelta.nosotros || o.scoreDelta.ellos);
    const ev = nodes[o.next] && nodes[o.next].events ? nodes[o.next].events.find(e => !nuestro(e.seat)) : null;
    const ord = nodes[o.next] && nodes[o.next].type === 'end' && /ordago/.test(o.next);
    if (accion === 'paso' || (accion === 'quiero' && !ord)) return `${accion === 'paso' ? 'Pasas' : 'Lo ves'}: ${DEL[l]} ${suyo ? 'es suya' : 'es vuestra'}, con ${de}.`.replace('los pares es', 'los pares son').replace('el juego es suya', 'el juego es suyo').replace('el juego es vuestra', 'el juego es vuestro').replace('el punto es suya', 'el punto es suyo').replace('el punto es vuestra', 'el punto es vuestro').replace('pares son suya', 'pares son suyos').replace('pares son vuestra', 'pares son vuestros');
    // No lo quieres tú, pero contesta ella con sus cartas
    if (accion === 'noquiero' && !o.scoreDelta) { const e = ((nodes[o.next] || {}).events || [])[1] || {};
      return `No lo quieres y contesta tu compañera, que lleva ${cartasDe(comp)}: «${e.say || 'No quiero'}». ${DEL[l][0].toUpperCase() + DEL[l].slice(1)} ${suyo ? 'era' : 'es'} de ${de}.`; }
    if (accion === 'noquiero') return `No lo ${s === comp ? 've' : 'quieres'}: ${typeof o.scoreDelta.ellos === 'number' ? o.scoreDelta.ellos : 'lo envidado'} para ellos ya. ${DEL[l][0].toUpperCase() + DEL[l].slice(1)} era de ${de}.`;
    if (ord) return `Lo ven y se acaba la partida: ${DEL[l]} es de ${de}.`;
    if (sd && o.scoreDelta.nosotros) return `No lo quieren: ${typeof o.scoreDelta.nosotros === 'number' ? o.scoreDelta.nosotros : 'lo envidado'} para vosotros ya. ${DEL[l][0].toUpperCase() + DEL[l].slice(1)} era de ${de}.`;
    if (ev && /más|Órdago/.test(ev.say)) return `Te ${/Órdago/.test(ev.say) ? 'echan órdago' : 'resuben'}: ${quien(ev.seat)} lleva ${cartasDe(ev.seat)}.`;
    if (o.alFinal) return `Te lo quieren: ${DEL[l]} es de ${de} y se cobra al recuento.`;
    return `${DEL[l][0].toUpperCase() + DEL[l].slice(1)} es de ${de}.`;
  }

  const st0 = { log: (cb.pilladas || []).map(p => ({ seat: p.seat, tipo: 'sena', sena: p.sena, quien: p.quien, lance: 'mus' })),
    marcador: { nosotros: mano.score.nosotros, ellos: mano.score.ellos }, lances: {}, ev: (opts.previos || cb.previos || []).map(e => ({ ...e })), sinks: null, rec: {}, vistas: {}, inicio };
  const root = siguiente(st0, 0);
  const r = juntar(root, nodes);
  r.alCerebro = alCerebro.filter((x, i, a) => a.findIndex(y => JSON.stringify(y) === JSON.stringify(x)) === i);
  return r;
}

// Junta los nodos iguales (mismo contenido y mismos hijos): el árbol pasa a ser un grafo mucho más pequeño
function juntar(root, nodes) {
  const canon = {}, memo = {};
  const clave = id => {
    if (memo[id]) return memo[id];
    const c = JSON.parse(JSON.stringify(nodes[id]));
    for (const o of c.options || []) { o.next = clave(o.next); (o.rangos || []).forEach(r => { r.next = clave(r.next); }); }
    const k = JSON.stringify(c);
    if (!canon[k]) canon[k] = { id, n: c };
    return (memo[id] = canon[k].id);
  };
  const r = clave(root), out = {};
  for (const { id, n } of Object.values(canon)) out[id] = n;
  return { root: r, nodes: out };
}

// Probabilidades de ganar cada lance (scripts/calc.js): solo con tu mano y con la de tu compañera
function statsDe(mano, cartas, manoSeat) {
  cartas = cartas || mano.seats.map(s => s.cards);
  // calc.js cuenta los asientos desde la mano
  const m0 = manoSeat != null ? manoSeat : (mano.seats.find(s => s.role === 'mano') || { seat: 0 }).seat;
  cartas = [0, 1, 2, 3].map(i => cartas[(m0 + i) % 4]);
  const r = c => M.texto(M.deCartas(c)).replace(/ /g, '');
  const p = (mano.player - m0 + 4) % 4, out = execFileSync('node', [path.join(__dirname, '..', 'calc.js'), '--seat', String(p), '--me', r(cartas[p]), '--partner', r(cartas[(p + 2) % 4]),
    '--real', cartas.map(r).join(','), ...(mano.reglas && mano.reglas.real31 ? ['--31real'] : [])], { encoding: 'utf8' });
  const [solo, senas] = out.split('== Con señas');
  const num = (t, re) => { const m = t.match(re); return m ? Math.round(parseFloat(m[1]) * 10) / 10 : null; };
  const f = t => ({ grande: num(t, /Grande gana: ([\d.]+)/), chica: num(t, /Chica gana: ([\d.]+)/), pares: num(t, /dicen pares sí\): ([\d.]+)/), juego: num(t, /ganamos juego\|ambos juego\): ([\d.]+)/), punto: num(t, /ganar punto\|punto\): ([\d.]+)/) });
  const a = f(solo), b = f(senas), st = {};
  for (const l of Object.keys(a)) if (a[l] != null) st[l] = { solo_tu_mano: a[l], con_senas: b[l] };
  return st;
}

// La mano entera. Si empieza en el mus, se quedan los nodos de mus y descarte tal cual (con su «cartas») y se
// regenera con el cerebro cada rama que sale de ellos, con las cartas que hay en esa rama. Los avisos del principio de
// la rama (cuántas piden, «Corto») se conservan; las jugadas de los rivales en los lances las decide el cerebro.
// Las cifras por lance que ya tenía la mano (a veces calculadas con más contexto, como la seña): mandan sobre las de calc.js
function statsPrevias(nodes, desde) {
  const out = {}, vistos = new Set();
  (function rec(id) {
    const n = nodes && nodes[id]; if (!n || vistos.has(id) || n.lance === 'mus') return; vistos.add(id);
    if (n.stats && n.stats.lance && !out[n.lance]) out[n.lance] = n.stats.lance;
    (n.options || []).forEach(o => rec(o.next));
  })(desde);
  return out;
}
function generarMano(mano, opts = {}) {
  if (mano.startAt !== 'mus') {
    const stats = opts.stats || { ...statsDe(mano), ...statsPrevias(mano.nodes, mano.root) };
    return generar(mano, { stats });
  }
  const viejos = mano.nodes, nodes = {}, alCerebro = [], ramas = [];
  const esMus = id => viejos[id] && viejos[id].lance === 'mus';
  (function rec(id, cartas) {
    const n = JSON.parse(JSON.stringify(viejos[id]));
    nodes[id] = n;
    if (n.cartas) for (const k in n.cartas) cartas = cartas.map((c, i) => i === +k ? n.cartas[k] : c);
    for (const o of n.options) {
      if (esMus(o.next)) { rec(o.next, cartas); continue; }
      const sub = viejos[o.next], c2 = cartas.map((c, i) => sub.cartas && sub.cartas[i] ? sub.cartas[i] : c);
      const k = sub.events.map(e => e.say).lastIndexOf('Corto');
      const previos = sub.events.slice(0, k + 1);
      const prefijo = o.next.replace(/grande$|_?[a-z]+$/, '') || o.next + '_';
      const stats = { ...statsDe(mano, c2, sub.mano), ...statsPrevias(viejos, o.next) };
      const g = generar(mano, { cartas: c2, previos, prefijo: prefijo.endsWith('_') ? prefijo : prefijo + '_', stats, mano: sub.mano });
      if (sub.mano != null) g.nodes[g.root].mano = sub.mano; // mus corrido: en esta rama la mano es quien ha cortado
      Object.assign(nodes, g.nodes);
      if (sub.cartas) g.nodes[g.root].cartas = sub.cartas;
      o.next = g.root; alCerebro.push(...g.alCerebro);
      ramas.push({ opcion: o.label, root: g.root, cartas: c2 });
    }
  })(mano.root, mano.seats.map(s => s.cards));
  return { root: mano.root, nodes, alCerebro, ramas };
}

module.exports = { generar, generarMano, statsDe };
if (require.main === module) {
  const f = process.argv[2];
  if (!f) { console.error('Uso: node scripts/cerebro/generar-mano.js content/hands/AAAA-MM-DD.json [--salida x.json] [--stats stats.json]'); process.exit(1); }
  const mano = JSON.parse(fs.readFileSync(f, 'utf8'));
  // Mano que se mira y se decide al final (campo "jugado"): su árbol lo escribe su builder, regenerarla lo borraría
  if (mano.jugado) { console.error('Esta mano tiene lances ya jugados («jugado»): no se genera con el cerebro.'); process.exit(1); }
  const stats = arg('stats') ? JSON.parse(fs.readFileSync(arg('stats'), 'utf8')) : null;
  const t0 = Date.now(), { root, nodes, alCerebro } = generarMano(mano, { stats: arg('stats') ? stats : null });
  const salida = { ...mano, root, nodes };
  fs.writeFileSync(arg('salida') || f, JSON.stringify(salida, null, 1) + '\n');
  console.log(`${Object.keys(nodes).length} nodos en ${((Date.now() - t0) / 1000).toFixed(1)} s → ${arg('salida') || f}`);
  for (const x of alCerebro) console.log(`Premisa: asiento ${x.seat} en ${x.lance} hace «${x.premisa}»; el cerebro habría hecho «${x.cerebro}».`);
}
