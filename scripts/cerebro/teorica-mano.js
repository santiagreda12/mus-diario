#!/usr/bin/env node
// Qué vale y qué es error claro en cada paso de la teórica de una mano, con teorica.js.
//   node scripts/cerebro/teorica-mano.js content/hands/AAAA-MM-DD.json [--norma perete] [--pasos 0,2] [--repartos 5000] [--ver] [--escribe] [--tras 0]
// --tras N mira el plan N de "teorica.tras" (mano 28-12): el árbol se sigue desde la opción que lo activa.
// Busca en el árbol la situación de cada paso (siguiendo la propia teórica), la reconstruye con lo que ha visto toda la mesa y
// clasifica las opciones que da la web. --ver solo enseña las situaciones, sin calcular. Con --escribe
// deja en cada paso los campos de la web: tambien (tan buena como la del plan), vale (también vale), error (error claro) y ante.
// Lo que te dice tu compañera (o una carta vista) va en SABES: es lo único que se sabe de las cartas tapadas.
'use strict';
const fs = require('fs'), path = require('path');
const M = require('./mus.js'), { clasifica } = require('./teorica.js');
const SABES = {
  '2026-12-01': (h, c) => M.tiene('pares', h[c]) && M.tiene('juego', h[c]),
  '2026-12-02': (h, c) => M.tiene('pares', h[c]) && M.tiene('juego', h[c]),
  '2026-12-09': (h, c) => M.puntos(h[c]) === 31,
  '2026-12-11': (h, c) => M.piedrasPares(h[c]) === 1 && !M.tiene('juego', h[c]),
  '2026-12-12': (h, c) => !M.tiene('pares', h[c]) && !M.tiene('juego', h[c]),
  '2026-12-17': (h, c) => h[c][7] === 3,
  '2026-12-19': h => h[2][7] >= 1,
  '2026-12-23': (h, c) => M.puntos(h[c]) === 31,
  '2026-12-25': h => h[2][0] >= 2 && h[2][5] + h[2][6] + h[2][7] <= 1, // «Te gano la chica»
  '2026-12-28': (h, c) => h[c][0] === 2,
  '2026-12-22:perete': (h, c) => h[c][0] === 2,
  '2026-12-22:normal': (h, c) => h[c][0] === 2,
};
const TIPO = { no_quiero: 'noquiero' }, tipoDe = a => TIPO[a] || a;
const LANCES = ['grande', 'chica', 'pares', 'juego'];

function situaciones(mano, norma, tras) {
  const n0 = norma && (mano.normas || []).find(n => n.id === norma), H0 = n0 ? { ...mano, ...n0 } : mano;
  const plan = tras != null && H0.teorica.tras[tras], sig = plan && H0.nodes[plan.nodo].options.find(o => o.label === plan.opcion).next;
  const H = plan ? { ...H0, teorica: plan, root: sig } : H0;
  const J = H.player, C = (J + 2) % 4, nos = s => s === J || s === C, eq = s => nos(s) ? 'nosotros' : 'ellos';
  const m0 = plan && H.nodes[sig].mano != null ? H.nodes[sig].mano : (H.seats.find(s => s.role === 'mano') || { seat: 0 }).seat, orden = [0, 1, 2, 3].map(i => (m0 + i) % 4);
  const pasos = H.teorica.pasos, quien = p => p.seat != null ? p.seat : J;
  const avisos = [];
  const st0 = { cartas: H.seats.map(s => s.cards), marcador: { nosotros: H.score.nosotros, ellos: H.score.ellos }, log: [], hechos: {}, i: 0, parts: orden, hablan: 0, ap: null, noq: 0, decl: [] };
  const copia = s => JSON.parse(JSON.stringify(s));
  function cierra(st, h) { st.hechos[LANCES[st.i]] = h; st.i++; st.ap = null; st.hablan = 0; st.noq = 0; st.decl = []; st.parts = st.i >= 2 ? null : orden; }
  function dice(st, seat, tipo, n, porTi, sigue) { // una acción en la mesa
    const l = st.punto && st.i === 3 ? 'punto' : LANCES[st.i], x = st.ap ? { resp: true, ordago: !!st.ap.ordago, n: tipo === 'resubo' ? st.ap.n + n : st.ap.n } : { n: n || 2 };
    if (!st.parts) { avisos.push(`${tipo} sin declarar ${l}`); return; }
    st.log.push({ seat, lance: l, tipo, ...x, ...(porTi ? { porTi: 1 } : {}) });
    if (tipo === 'paso') { if (++st.hablan >= st.parts.length) cierra(st, { estado: 'paso' }); return; }
    if (tipo === 'envido') { st.ap = { by: seat, n: n || 2, previa: 1, ordago: false, nivel: 0 }; return; }
    if (tipo === 'resubo') { st.ap = { by: seat, n: st.ap.n + (n || 2), previa: st.ap.n, ordago: false, nivel: st.ap.nivel + 1 }; st.noq = 0; return; }
    if (tipo === 'ordago') { st.ap = st.ap ? { by: seat, n: st.ap.n, previa: st.ap.n, ordago: true, nivel: st.ap.nivel + 1 } : { by: seat, n: 1, previa: 1, ordago: true, nivel: 0 }; st.noq = 0; return; }
    if (tipo === 'quiero') { cierra(st, { estado: 'quiero', n: st.ap.n }); return; }
    if (tipo === 'noquiero') {
      if (sigue) return; // no lo quieres tú, pero contesta tu compañera
      if (!nos(seat) && ++st.noq < st.parts.filter(s => !nos(s)).length) return;
      const g = eq(st.ap.by); st.marcador[g] += st.ap.previa; cierra(st, { estado: 'noquiero', gana: g });
    }
  }
  function declara(st, seat, si) {
    const l = LANCES[st.i]; st.decl.push([seat, si]); st.log.push({ seat, lance: l, tipo: 'declara', si });
    if (st.decl.length < 4) return;
    const ps = orden.filter(s => st.decl.find(d => d[0] === s)[1]);
    if (l === 'juego' && !ps.length) { st.punto = true; st.parts = orden; return; }
    if (!ps.some(nos) || ps.every(nos)) cierra(st, { estado: 'sin' }); else st.parts = ps;
  }
  function entra(st, node, eco) { // lo que se oye al llegar a un nodo
    if (node.cartas) for (const k in node.cartas) st.cartas[k] = node.cartas[k];
    (node.events || []).forEach((e, k) => {
      if (k === 0 && eco != null && e.seat === eco) return;
      const t = (e.say || '').trim();
      if (/corto?a?$/i.test(t) || t === 'Servido' && e.seat !== J) { if (e.seat !== J) st.log.push({ seat: e.seat, lance: 'mus', tipo: 'corto' }); return; }
      if (t === 'Mus' || t === 'Paso la baraja') { if (e.seat !== J) st.log.push({ seat: e.seat, lance: 'mus', tipo: 'mus' }); return; }
      let r;
      if ((r = t.match(/^(Pares|Juego) (sí|no)$/i))) return declara(st, e.seat, /s/i.test(r[2][0]));
      if (/^(Sí|No)$/.test(t)) return declara(st, e.seat, t === 'Sí');
      if (/^Paso$/.test(t)) return dice(st, e.seat, 'paso');
      if (/rdago/.test(t)) return dice(st, e.seat, 'ordago');
      if ((r = t.match(/^Envido(?: (\d+))?/))) return dice(st, e.seat, 'envido', +(r[1] || 2));
      if ((r = t.match(/^(\d+) más/))) return dice(st, e.seat, 'resubo', +r[1]);
      if (/^(Quiero|Lo veo)$/.test(t)) return dice(st, e.seat, 'quiero');
      if (/^No quiero$/.test(t)) { // si después tampoco lo quiere el otro de los nuestros, el lance lo cierra él
        const s = node.events[k + 1]; return dice(st, e.seat, 'noquiero', 0, false, nos(e.seat) && !!s && s.seat !== e.seat && nos(s.seat) && s.say === 'No quiero'); }
      if (/palabra|^Yo /.test(t)) return; // no cierra el lance: contesta el jugador
      avisos.push(`sin entender: ${e.seat}:${t}`);
    });
  }
  // Camino más parecido a la teórica hasta la situación de cada paso
  const out = pasos.map(() => null), cola = [], visto = new Map();
  const s0 = copia(st0); entra(s0, H.nodes[H.root], null); cola.push({ c: 0, id: H.root, st: s0, ruta: [] });
  while (cola.length && out.some((x, i) => !x && pasos[i].accion && pasos[i].lance !== 'mus')) {
    cola.sort((a, b) => a.c - b.c); const { c, id, st, ruta } = cola.shift(), n = H.nodes[id];
    if (!n || !n.options || visto.has(id)) continue; visto.set(id, 1);
    const seat = n.habla != null ? n.habla : J, ps = pasos.map((p, i) => [p, i]).filter(([p]) => p.lance === n.lance && quien(p) === seat);
    const plan = ps.find(([p]) => p.opcion ? n.options.some(o => o.label === p.opcion) : n.options.some(o => o.action === p.accion));
    if (plan && n.lance !== 'mus' && !out[plan[1]]) out[plan[1]] = { id, seat, st: copia(st), opciones: n.options.map(o => o.action), ruta };
    const pref = o => plan ? (plan[0].opcion ? o.label === plan[0].opcion : o.action === plan[0].accion) ? 0 : (plan[0].tambien || []).includes(o.action) ? 1 : 3
      : o.action === 'paso' || (st.ap && !st.ap.ordago && o.action === 'quiero') || (st.ap && st.ap.ordago && o.action === 'no_quiero') ? 0 : 2;
    for (const o of n.options) {
      const s2 = copia(st), nx = (o.rangos && o.rangos[0].next) || o.next;
      const ella = H.nodes[nx] && (H.nodes[nx].events || [])[1];
      if (n.lance !== 'mus') dice(s2, seat, tipoDe(o.action), 2, true, o.action === 'no_quiero' && seat === J && !!ella && ella.seat === C && /^(Quiero|No quiero|\d+ más)$/.test(ella.say));
      if (H.nodes[nx] && H.nodes[nx].options) { entra(s2, H.nodes[nx], n.lance === 'mus' ? null : seat); cola.push({ c: c + pref(o), id: nx, st: s2, ruta: [...ruta, `${n.lance}:${o.label}`] }); }
    }
  }
  return { H, out: out.map((x, i) => x && { ...x, paso: pasos[i], sit: { jugador: J, mano: m0, cartas: x.st.cartas[J], marcador: x.st.marcador, lance: pasos[i].lance, turno: x.seat, apuesta: x.st.ap,
    log: x.st.log, hechos: x.st.hechos, filtro: (f => f && (h => f(h, C)))(SABES[mano.date + (norma ? ':' + norma : '')]) } }), avisos: [...new Set(avisos)] };
}
// Campos de un paso para la web. notas: { accion de la web: 'buena' | 'vale' | 'error' }, gana: probabilidad de ganar el lance.
// Lo que ya decía la teórica no se toca. Una opción que no sale en ningún campo se queda sin marca: arriesgar un lance que casi
// siempre pierdes (menos del 30 %) o echar un órdago con menos del 60 % cuesta poco en la cuenta, pero no se recomienda.
function campos(p, notas, gana, ap) {
  const tambien = [...(p.tambien || [])], vale = [], error = [], discrepa = notas[p.accion] === 'error', defiende = ['paso', 'no_quiero'].includes(p.accion);
  for (const [a, n] of Object.entries(notas)) {
    if (a === p.accion || tambien.includes(a)) continue;
    if (n === 'error') { error.push(a); continue; }
    if (n === 'floja') continue;
    const juega = !['paso', 'no_quiero'].includes(a);
    if (juega && gana < (a === 'ordago' ? 0.6 : 0.3)) continue;
    (n === 'buena' && !discrepa && a !== 'ordago' && !(juega && defiende && gana < 0.5) ? tambien : vale).push(a);
  }
  const r = {}; if (tambien.length) r.tambien = tambien; if (vale.length) r.vale = vale; if (error.length) r.error = error;
  if (ap) r.ante = ap.ordago ? 'ordago' : 'envite';
  return { r, discrepa };
}
module.exports = { situaciones, campos };

if (require.main === module) {
  const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
  const mano = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8')), norma = arg('norma');
  M.real31(!!(mano.reglas && mano.reglas.real31));
  const { H, out, avisos } = situaciones(mano, norma, arg('tras')), solo = arg('pasos') && arg('pasos').split(',').map(Number);
  if (avisos.length) console.log('AVISOS', avisos);
  H.teorica.pasos.forEach((p, i) => {
    if (solo && !solo.includes(i)) return;
    const x = out[i], cab = `${mano.date.slice(5)}${norma ? ' ' + norma : ''} #${i} ${p.lance}${p.seat != null ? ' (ella)' : ''} teórica: ${p.accion || '-'}${p.tambien ? ' / ' + p.tambien : ''}`;
    if (!x) { console.log(cab, '| sin situación'); return; }
    if (process.argv.includes('--ver')) { console.log(cab, '|', x.id, x.sit.marcador.nosotros + '-' + x.sit.marcador.ellos, 'turno', x.sit.turno, 'ap', JSON.stringify(x.sit.apuesta), 'hechos', JSON.stringify(x.sit.hechos), '\n     ', x.sit.log.map(e => `${e.seat}${e.lance[0]}:${e.tipo}${e.tipo === 'declara' ? (e.si ? '+' : '-') : ''}`).join(' ')); return; }
    const r = clasifica(x.sit, { N: +arg('repartos') || 5000 }), dan = a => x.opciones.includes(a === 'noquiero' ? 'no_quiero' : a.replace('5', ''));
    console.log(cab, `| ${x.sit.cartas.join(' ')} ${x.sit.marcador.nosotros}-${x.sit.marcador.ellos} gana ${(r.ganaLance[0] * 100).toFixed(0)} %`, '\n     ', Object.entries(r.cl).filter(([a]) => dan(a)).map(([a, v]) => `${a} ${v.partida.map(z => (z * 100).toFixed(0)).join('/')} ${v.nota.toUpperCase()}`).join(' · '));
    const notas = {}, vale = { error: 0, floja: 1, vale: 2, buena: 3 }; // «envidar» se queda con la mejor de 2 y 5
    for (const [a, v] of Object.entries(r.cl)) { const k = a === 'noquiero' ? 'no_quiero' : a.replace('5', ''); if (dan(a) && !(vale[notas[k]] >= vale[v.nota])) notas[k] = v.nota; }
    const c = campos(p, notas, r.ganaLance[0], x.sit.apuesta);
    console.log('      →', JSON.stringify(c.r), c.discrepa ? 'OJO: el cálculo no está de acuerdo con la jugada del plan' : '');
    if (process.argv.includes('--escribe')) Object.assign(p, c.r);
  });
  if (process.argv.includes('--escribe')) fs.writeFileSync(path.resolve(process.argv[2]), JSON.stringify(mano, null, 1) + '\n');
}
