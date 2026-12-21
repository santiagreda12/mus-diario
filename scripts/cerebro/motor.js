// Motor de una mano: grande, chica, pares y juego (o punto) con el cerebro en los rivales.
// Dos modos: «explorar» (árbol con todas tus opciones, para revisar.js) o con una política
// que elige por ti (para validar.js, que juega miles de manos).
'use strict';
const M = require('./mus.js');
const { decidir } = require('./cerebro.js');

const LANCE = { grande: 'Grande', chica: 'Chica', pares: 'Pares', juego: 'Juego', punto: 'Punto' };
const DICE = { paso: 'Paso', envido: 'Envido', quiero: 'Quiero', noquiero: 'No quiero', ordago: '¡Órdago!', resubo: '2 más' };

// La compañera en el árbol de revisión: juega limpio (envida con mano fuerte)
const reglaCompanera = sit => sit.apuesta ? (M.decente(sit.lance, sit.cartas) ? 'Quiero' : 'No quiero') : (M.fuerte(sit.lance, sit.cartas) ? 'Envido' : 'Paso');

function jugarMano(cfg) {
  const { manos, jugador } = cfg;
  const comp = (jugador + 2) % 4, obj = cfg.objetivo || 40;
  const orden = [0, 1, 2, 3].map(i => (cfg.mano + i) % 4);
  const equipo = s => cfg.equipos[s], nuestro = s => equipo(s) === 'nosotros';
  const nombre = cfg.nombre || (s => s === jugador ? 'Tú' : s === comp ? 'Compañera' : `Rival ${s} (${cfg.personalidad[s]})`);
  const ctxDe = st => ({ manos, orden, log: st.log, senas: !!cfg.senas, jugador, equipo, personalidad: cfg.personalidad, ajustes: cfg.ajustes || {},
    marcador: st.marcador, objetivo: obj, opciones: cfg.opciones || {}, lances: st.lances, lancesMano: LANCES, conocidas: q => cfg.senas ? [q, (q + 2) % 4] : [q] });
  const decideRival = cfg.decideRival || decidir;
  const hayJuego = manos.some(c => M.valor('juego', c) > 0);
  const LANCES = ['grande', 'chica', 'pares', hayJuego ? 'juego' : 'punto'];
  const ganador = l => { let b = null, bk = -1; for (const s of orden) { if (!M.tiene(l, manos[s])) continue; const k = M.valor(l, manos[s]); if (k > bk) { bk = k; b = s; } } return b; };
  const copia = st => ({ _l: st._l, log: st.log.slice(), marcador: { ...st.marcador }, lances: { ...st.lances }, ev: st.ev.slice(), camino: st.camino.slice(), todo: st.todo });
  const anota = (st, s, l, tipo, extra) => st.log.push({ seat: s, lance: l, tipo, ...(extra || {}) });
  const di = (st, s, texto, razon, extra) => { const e = { seat: s, quien: nombre(s), texto, razon, lance: st._l, ...(extra || {}) }; st.ev.push(e); if (st.todo) st.todo.push(e); };

  function fin(st, motivo, ordagoLance) {
    const m = { ...st.marcador }, det = [];
    if (ordagoLance) {
      const g = ganador(ordagoLance), eq = equipo(g); m[eq] = obj;
      det.push(`Órdago a ${LANCE[ordagoLance]}: lo gana ${nombre(g)} con ${M.describe(ordagoLance, manos[g])}`);
    } else {
      for (const l of LANCES) {
        const r = st.lances[l]; if (!r) continue; const g = ganador(l); if (g == null) continue;
        const eq = (l === 'pares' || l === 'juego' || l === 'punto') && r.gana ? r.gana : equipo(g); let p = 0; // no querido: cobra quien envidó
        if (r.estado === 'quiero') p += r.n;
        if (r.estado === 'paso' && (l === 'grande' || l === 'chica')) p += 1; // en paso: grande y chica 1 (pares y juego solo sus jugadas)
        if (l === 'punto') p += 1; // el punto vale 1 siempre (no querido: «punto y miedo»)
        if (l === 'pares') p += orden.filter(s => equipo(s) === eq).reduce((a, s) => a + M.piedrasPares(manos[s]), 0);
        if (l === 'juego') p += orden.filter(s => equipo(s) === eq).reduce((a, s) => a + M.piedrasJuego(manos[s]), 0);
        if (p) { m[eq] = Math.min(obj, m[eq] + p); det.push(`${LANCE[l]}: ${p} para ${eq} (${nombre(g)}, ${M.describe(l, manos[g])})`); }
      }
    }
    const dif = (m.nosotros - cfg.score.nosotros) - (m.ellos - cfg.score.ellos);
    return { fin: true, ev: st.ev, motivo, detalle: det, marcador: m, dif, camino: st.camino.join(' · '), todo: st.todo, ganadores: Object.fromEntries(LANCES.map(l => [l, ganador(l)])) };
  }
  function siguiente(st, i) {
    if (i >= LANCES.length) return fin(st, 'recuento');
    const l = LANCES[i]; st._l = l;
    let parts = orden;
    if (l === 'pares' || l === 'juego') {
      for (const s of orden) { const si = M.tiene(l, manos[s]); anota(st, s, l, 'declara', { si }); di(st, s, `${LANCE[l]} ${si ? 'sí' : 'no'}`); }
      parts = orden.filter(s => M.tiene(l, manos[s]));
      if (!parts.some(nuestro) || parts.every(nuestro)) { st.lances[l] = { estado: 'sin' }; return siguiente(st, i + 1); }
    }
    return hablar(st, l, parts, 0, s2 => siguiente(s2, i + 1));
  }
  // Una decisión de nuestra pareja: en el árbol se abren todas; con política se sigue solo la elegida
  function nodo(st, l, seat, pregunta, opciones, apuesta) {
    const sit = { seat, lance: l, pregunta, cartas: manos[seat], apuesta, opciones: opciones.map(o => o[0]), st, ctx: ctxDe(st), parts: st._parts, hablados: st._hablados };
    if (!cfg.explorar || seat !== jugador) {
      const pol = seat === jugador ? cfg.politica : (cfg.politicaComp || reglaCompanera);
      const label = pol(sit); const o = opciones.find(x => x[0] === label) || opciones[0];
      return o[1](st);
    }
    return { lance: l, ev: st.ev, pregunta, opciones: opciones.map(([label, f]) => { const s2 = copia(st); s2.ev = []; s2.camino.push(`${LANCE[l]}: ${label}`); return { label, hijo: f(s2) }; }) };
  }
  function hablar(st, l, parts, idx, cont) {
    st._l = l;
    if (idx >= parts.length) { st.lances[l] = { estado: 'paso' }; return cont(st); }
    const s = parts[idx], eq = equipo(s);
    const apuesta = (n, ordago) => ({ eq, n, previa: 1, ordago, by: s, nivel: 0 });
    const ultimoDeSuPareja = !parts.slice(idx + 1).some(x => equipo(x) === eq);
    if (nuestro(s)) {
      st._parts = parts; st._hablados = idx;
      return nodo(st, l, s, `${LANCE[l]}. Hablas ${s === jugador ? 'tú' : 'por tu compañera'}.`, [
        ['Paso', s2 => { anota(s2, s, l, 'paso', { ultimo: ultimoDeSuPareja }); di(s2, s, 'Paso'); return hablar(s2, l, parts, idx + 1, cont); }],
        ['Envido', s2 => { anota(s2, s, l, 'envido', { n: 2 }); di(s2, s, 'Envido', null, { mio: true, farol: !M.fuerte(l, manos[s]) }); return responder(s2, l, parts, apuesta(2, false), cont); }],
        ['Órdago', s2 => { anota(s2, s, l, 'ordago'); di(s2, s, '¡Órdago!', null, { mio: true, farol: !M.fuerte(l, manos[s]) }); return responder(s2, l, parts, apuesta(2, true), cont); }],
        // Envites de otra cantidad (solo si se piden: cfg.envites = [5, 10])
        ...(cfg.envites || []).map(n => [`Envido ${n}`, s2 => { anota(s2, s, l, 'envido', { n }); di(s2, s, `Envido ${n}`, null, { mio: true, n, farol: !M.fuerte(l, manos[s]) }); return responder(s2, l, parts, apuesta(n, false), cont); }]),
      ]);
    }
    const d = decideRival(ctxDe(st), s, l, null);
    anota(st, s, l, d.accion, { ultimo: ultimoDeSuPareja, n: d.n || 2 }); di(st, s, d.accion === 'envido' && d.n > 2 ? `Envido ${d.n}` : DICE[d.accion], d);
    if (d.accion === 'paso') return hablar(st, l, parts, idx + 1, cont);
    return responder(st, l, parts, apuesta(d.n || 2, d.accion === 'ordago'), cont);
  }
  function responder(st, l, parts, ap, cont) {
    st._l = l;
    const k = parts.indexOf(ap.by), resp = [...parts.slice(k + 1), ...parts.slice(0, k)].filter(s => equipo(s) !== ap.eq);
    const sitio = resp[0], s = equipo(sitio) === 'nosotros' ? jugador : sitio, eqR = equipo(s); // por tu pareja respondes tú
    const quiero = s2 => { if (ap.ordago) return fin(s2, 'órdago visto', l); s2.lances[l] = { estado: 'quiero', n: ap.n }; return cont(s2); };
    const noquiero = s2 => { s2.marcador[ap.eq] = Math.min(obj, s2.marcador[ap.eq] + ap.previa); s2.lances[l] = { estado: 'noquiero', gana: ap.eq };
      if (s2.marcador[ap.eq] >= obj) return fin(s2, 'no querido'); return cont(s2); };
    const sube = (s2, n, ordago, by = sitio) => responder(s2, l, parts, { eq: eqR, n: ap.n + n, previa: ap.n, ordago, by, nivel: ap.nivel + 1 }, cont);
    if (nuestro(s)) {
      const ops = [
        ['Quiero', s2 => { anota(s2, s, l, 'quiero', { ordago: ap.ordago, resp: true, n: ap.n }); di(s2, s, ap.ordago ? 'Lo veo' : 'Quiero'); return quiero(s2); }],
        ['No quiero', s2 => { anota(s2, s, l, 'noquiero', { ordago: ap.ordago, resp: true, n: ap.n }); di(s2, s, 'No quiero'); return noquiero(s2); }],
      ];
      if ((cfg.completo || !cfg.explorar) && !ap.ordago && ap.nivel < 2) ops.push(['Resubo 2', s2 => { anota(s2, s, l, 'resubo', { resp: true, n: ap.n + 2 }); di(s2, s, '2 más', null, { mio: true, farol: !M.fuerte(l, manos[s]) }); return sube(s2, 2, false); }]);
      if ((cfg.completo || !cfg.explorar) && !ap.ordago) ops.push(['Órdago', s2 => { anota(s2, s, l, 'ordago', { resp: true, n: ap.n }); di(s2, s, '¡Órdago!', null, { mio: true, farol: !M.fuerte(l, manos[s]) }); return sube(s2, 0, true); }]);
      return nodo(st, l, s, `${LANCE[l]}. ${nombre(ap.by)} ${ap.ordago ? 'echa órdago' : `envida (van ${ap.n})`}. Respondes por tu pareja.`, ops, ap);
    }
    // Puede contestar cualquiera de los dos rivales: si el primero no lo quiere, contesta su compañero (si juega el lance).
    // Si ninguno lo quiere, dicen «No quiero» los dos; si uno lo quiere, resube o echa órdago, contesta solo ese.
    const decide = q => decideRival(ctxDe(st), q, l, { n: ap.n, previa: ap.previa, ordago: ap.ordago, tope: ap.nivel >= 2 });
    let quien = s, d = decide(s);
    const otro = resp.find(x => x !== s);
    if (d.accion === 'noquiero' && otro != null) {
      anota(st, s, l, 'noquiero', { ordago: ap.ordago, resp: true, n: ap.n });
      const d2 = decide(otro);
      if (d2.accion === 'noquiero') di(st, s, DICE.noquiero, d, { responde: true, aOrdago: ap.ordago });
      quien = otro; d = d2;
    }
    anota(st, quien, l, d.accion, { ordago: ap.ordago, resp: true, n: d.accion === 'resubo' ? ap.n + (d.n || 2) : ap.n });
    di(st, quien, d.accion === 'quiero' && ap.ordago ? 'Lo veo' : d.accion === 'resubo' ? `${d.n || 2} más` : DICE[d.accion], d, { responde: true, aOrdago: ap.ordago });
    if (d.accion === 'quiero') return quiero(st);
    if (d.accion === 'noquiero') return noquiero(st);
    return sube(st, d.accion === 'resubo' ? (d.n || 2) : 0, d.accion === 'ordago', quien);
  }
  // Señas tuyas o de tu compañera que han pillado los rivales: [{ seat, sena, quien? }] (quien = qué rival la pilló; sin él, los dos)
  const st0 = { log: (cfg.pilladas || []).map(p => ({ seat: p.seat, tipo: 'sena', sena: p.sena, quien: p.quien, lance: 'mus' })), marcador: { nosotros: cfg.score.nosotros, ellos: cfg.score.ellos }, lances: {}, ev: [], camino: [], todo: cfg.explorar ? null : [] };
  return siguiente(st0, 0);
}

module.exports = { jugarMano, LANCE, reglaCompanera };
