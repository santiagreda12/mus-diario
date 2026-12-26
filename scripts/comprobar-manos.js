#!/usr/bin/env node
// Comprueba todas las manos de content/hands/ y enseña el calendario de publicación.
//   node scripts/comprobar-manos.js
// Cloudflare lo ejecuta antes de cada despliegue (wrangler.jsonc → build): si una mano
// tiene errores, el despliegue se para y la web sigue como estaba.
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'content', 'hands');
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const CARTA = /^[A234567SCR][oceb]$/;
let fallos = 0;
const calendario = []; // fechas de todas las manos, para que el Worker no tenga que buscarlas día a día

const archivos = fs.readdirSync(DIR).filter(f => f.endsWith('.json') && f !== 'calendario.json').sort();
for (const f of archivos) {
  const fecha = f.replace(/\.json$/, '');
  const errores = [], fuera = errores;
  let mano;
  try { mano = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); }
  catch (e) { errores.push(`no es un JSON válido: ${e.message}`); }
  if (mano) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) errores.push('el nombre debe ser AAAA-MM-DD.json');
    if (mano.date !== fecha) errores.push(`"date" es ${mano.date} y el archivo es ${f}`);
    // campos que la mesa necesita para pintarse
    const num = v => typeof v === 'number' && isFinite(v);
    if (!mano.score || !num(mano.score.nosotros) || !num(mano.score.ellos)) errores.push('falta "score" con nosotros y ellos (números)');
    if (![0, 1, 2, 3].includes(mano.player)) errores.push('"player" debe ser un asiento del 0 al 3');
    if (!mano.piedras || !Array.isArray(mano.piedras.valen5) || !Array.isArray(mano.piedras.valen1) || mano.piedras.valen5.length !== 2 || mano.piedras.valen1.length !== 2) errores.push('"piedras" necesita valen5 y valen1 con dos asientos cada uno');
    else if ([...mano.piedras.valen5, ...mano.piedras.valen1].sort().join() !== '0,1,2,3') errores.push('"piedras" debe repartir los asientos 0, 1, 2 y 3');
    (mano.seats || []).forEach((st, i) => {
      if (st.seat !== i) errores.push(`seats[${i}] tiene "seat": ${st.seat}`);
      if (!['nosotros', 'ellos'].includes(st.team)) errores.push(`seats[${i}] necesita "team": "nosotros" o "ellos"`);
    });
    if (mano.seats && mano.seats.length === 4 && [0, 1, 2, 3].includes(mano.player)) {
      const t = mano.seats.map(x => x.team), p = mano.player;
      if (t[p] !== 'nosotros' || t[(p + 2) % 4] !== 'nosotros' || t[(p + 1) % 4] !== 'ellos' || t[(p + 3) % 4] !== 'ellos') errores.push('los equipos no cuadran: tú y tu compañera (enfrente) sois "nosotros"');
    }
    if (typeof mano.intro !== 'string' || !mano.intro) errores.push('falta "intro"');
    // "reglas": variantes que solo valen en esta mano, p. ej. {"real31": true} (tres sietes y una figura ganan a cualquier 31)
    if (mano.reglas != null) {
      if (typeof mano.reglas !== 'object' || Array.isArray(mano.reglas)) errores.push('"reglas" debe ser un objeto, p. ej. {"real31": true}');
      else Object.keys(mano.reglas).filter(k => !['real31'].includes(k)).forEach(k => errores.push(`regla desconocida en "reglas": ${k}`));
    }
    // "aviso": la mano enseña algo que el reglamento no permite (mano 29-12); la web lo avisa antes de jugar, al acabar y en la explicación
    if (mano.aviso != null) {
      const A = mano.aviso, T = A.tabla;
      if (!A.titulo || !A.texto || !A.porque) errores.push('"aviso" necesita "titulo", "texto" y "porque"');
      if (T != null && (!Array.isArray(T.columnas) || !Array.isArray(T.filas) || T.filas.some(f => !Array.isArray(f) || f.length !== T.columnas.length))) errores.push('"aviso.tabla" necesita "columnas" y "filas" con las mismas casillas');
    }
    if (!mano.learn || !mano.learn.title || !mano.learn.body) errores.push('falta "learn" con title y body');
    for (const [id, n] of Object.entries(mano.nodes || {})) {
      if (n.type === 'decision') {
        if (!Array.isArray(n.options) || !n.options.length) errores.push(`${id} no tiene opciones`);
        if (!n.prompt) errores.push(`${id} no tiene "prompt"`);
        (n.events || []).forEach((e, k) => { if (![0, 1, 2, 3].includes(e.seat) || typeof e.say !== 'string') errores.push(`${id}.events[${k}] necesita seat (0-3) y say`); });
        // "habla": asiento que decide en este nodo (el jugador o su compañera)
        if (n.habla != null && (![0, 1, 2, 3].includes(n.habla) || (mano.seats && mano.seats[n.habla] && mano.seats[mano.player] && mano.seats[n.habla].team !== mano.seats[mano.player].team))) errores.push(`${id}: "habla" debe ser tu asiento o el de tu compañera`);
      }
      if (n.type === 'end') {
        if (n.outcome && !['nosotros', 'ellos', 'auto'].includes(n.outcome.winner)) errores.push(`${id}: outcome.winner debe ser "nosotros", "ellos" o "auto"`);
        (n.highlight || []).forEach(h => { if (!Array.isArray(h) || ![0, 1, 2, 3].includes(h[0]) || !Array.isArray(h[1]) || h[1].some(x => ![0, 1, 2, 3].includes(x))) errores.push(`${id}: highlight mal formado`); });
      }
    }
    // "jugado": lances que se juegan solos antes de tu primera decisión (mano 26-12)
    if (mano.jugado != null) {
      const ev = ((mano.nodes || {})[mano.root] || {}).events || [];
      if (!Array.isArray(mano.jugado)) errores.push('"jugado" debe ser una lista');
      else mano.jugado.forEach((j, k) => {
        if (!['grande', 'chica', 'pares', 'juego', 'punto'].includes(j.lance) || !['paso', 'noquiero', 'visto'].includes(j.estado) || (Number.isInteger(j.nosotros) === Number.isInteger(j.ellos))) errores.push(`jugado[${k}] necesita "lance", "estado" (paso, noquiero o visto) y las piedras de una sola pareja`);
        if (!ev.some(e => e.cierra === j.lance)) errores.push(`jugado[${k}]: ningún bocadillo del primer nodo lleva "cierra": "${j.lance}"`);
      });
    }
    // "corrido" (mano 28-12): primera mano de la vaca. La baraja corre ("mazo" en un bocadillo) y quien corta es mano ("mano" en el nodo)
    const conMano = Object.entries(mano.nodes || {}).filter(([, n]) => n.mano != null), asiento = x => [0, 1, 2, 3].includes(x);
    if (mano.corrido != null) {
      if (!asiento(mano.corrido.empieza)) errores.push('"corrido" necesita "empieza": asiento donde empieza la baraja');
      if (!conMano.length) errores.push('con "corrido", el primer nodo tras cada corte necesita "mano": asiento de quien corta');
      Object.entries(mano.nodes || {}).filter(([, n]) => n.lance === 'mus').forEach(([id, n]) => (n.options || []).forEach(o => { const s = mano.nodes[o.next]; if (s && s.lance !== 'mus' && s.mano == null) errores.push(`${id}: tras «${o.label}» no se sabe quién es mano (falta "mano" en ${o.next})`); }));
    } else if (conMano.length) errores.push('"mano" en un nodo solo vale con "corrido"');
    conMano.filter(([, n]) => !asiento(n.mano)).forEach(([id]) => errores.push(`${id}: "mano" debe ser un asiento (0-3)`));
    Object.entries(mano.nodes || {}).forEach(([id, n]) => (n.events || []).forEach(e => { if (e.mazo != null && !(mano.corrido && asiento(e.mazo))) errores.push(`${id}: "mazo" es un asiento y solo vale con "corrido"`); }));
    // "normas" (mano 22-12 «Perete»): la mano se juega con una norma u otra, que eliges al empezar. Cada norma tiene su
    // árbol (su "root"), su teórica, su objetivo y su "best"; todo se comprueba norma a norma.
    const CAMPOS_NORMA = ['root', 'startAt', 'best', 'teorica', 'objetivo', 'descartes', 'learn'];
    if (mano.normas != null && (!Array.isArray(mano.normas) || mano.normas.length < 2)) errores.push('"normas" debe ser una lista de al menos dos normas');
    const variantes = Array.isArray(mano.normas) ? mano.normas.map((nm, k) => {
      if (!nm || !nm.id || !nm.boton || !nm.root) errores.push(`normas[${k}] necesita "id", "boton" y "root"`);
      const v = { ...mano }; for (const c of CAMPOS_NORMA) if (nm && nm[c] !== undefined) v[c] = nm[c];
      return [`norma «${nm && nm.id}»: `, v];
    }) : [['', mano]];
    // "tapadas": la norma se elige sin ver las cartas; el primer nodo de cada norma trae los cuatro repartos
    if (mano.tapadas != null) {
      if (mano.tapadas !== true || !Array.isArray(mano.normas)) errores.push('"tapadas" solo puede ser true y necesita "normas"');
      else mano.normas.forEach(nm => { const n = nm && (mano.nodes || {})[nm.root]; if (!n || !n.cartas || Object.keys(n.cartas).length !== 4) errores.push(`norma «${nm && nm.id}»: con "tapadas", su primer nodo necesita "cartas" para los cuatro asientos`); });
    }
    if (Array.isArray(mano.normas) && new Set(mano.normas.map(nm => nm && nm.id)).size !== mano.normas.length) errores.push('dos normas con el mismo "id"');
    // ramas sin final o que se repiten en bucle
    const visto = new Set();
    for (const [pre, mano] of variantes) {
    (function recorrer(id, camino) {
      const n = (mano.nodes || {})[id]; if (!n) return;
      if (camino.includes(id)) { errores.push(`hay un bucle: ${[...camino, id].join(' → ')}`); return; }
      visto.add(id);
      if (n.type === 'decision') (n.options || []).forEach(o => [o.next, ...(o.rangos || []).map(r => r.next)].forEach(x => recorrer(x, [...camino, id])));
    })(mano.root, []);
    }
    Object.keys(mano.nodes || {}).filter(id => !visto.has(id)).forEach(id => errores.push(`el nodo ${id} no se alcanza desde "root"`));
    for (const [pre, mano] of variantes) {
    const errores = { push: e => fuera.push(pre + e) };
    // "teorica": plan por lance (qué hacer y qué hacer según respondan)
    if (mano.teorica != null) {
      const LANCES = ['mus', 'grande', 'chica', 'pares', 'juego', 'punto'];
      // "tras" (mano 28-12): otro plan si elegiste una opción (p. ej. pasas la baraja y quedas de postre): [{nodo, opcion, resumen, pasos}]
      const planes = [['teorica', mano.teorica]];
      if (mano.teorica.tras != null && !Array.isArray(mano.teorica.tras)) errores.push('"teorica.tras" es una lista de planes');
      else (mano.teorica.tras || []).forEach((x, j) => {
        planes.push([`teorica.tras[${j}]`, x]);
        const n = (mano.nodes || {})[x.nodo];
        if (!n || !(n.options || []).some(o => o.label === x.opcion)) errores.push(`teorica.tras[${j}]: no existe la opción «${x.opcion}» en el nodo ${x.nodo}`);
      });
      for (const [pre, plan] of planes)
      if (!Array.isArray(plan.pasos) || !plan.pasos.length) errores.push(`"${pre}" necesita "pasos"`);
      else plan.pasos.forEach((p, k) => {
        if (!LANCES.includes(p.lance) || !p.jugada) errores.push(`${pre}.pasos[${k}] necesita "lance" y "jugada"`);
        if (p.seat != null && ![0, 1, 2, 3].includes(p.seat)) errores.push(`${pre}.pasos[${k}]: "seat" debe ser 0-3`);
        (p.si || []).forEach((x, j) => { if (!x.cuando || !x.haces) errores.push(`${pre}.pasos[${k}].si[${j}] necesita "cuando" y "haces"`); });
        // Teórica laxa: listas de acciones de la web, sin repetir ninguna ni la del plan
        const listas = ['tambien', 'vale', 'error'].filter(c => p[c] != null);
        if (listas.some(c => !Array.isArray(p[c]))) errores.push(`${pre}.pasos[${k}]: "tambien", "vale" y "error" son listas de acciones`);
        else if (p.accion && !p.opcion) { const todas = [p.accion, ...listas.flatMap(c => p[c])]; if (new Set(todas).size < todas.length) errores.push(`${pre}.pasos[${k}]: una acción sale dos veces entre "accion", "tambien", "vale" y "error"`); }
        if (p.ante != null && !['envite', 'ordago'].includes(p.ante)) errores.push(`${pre}.pasos[${k}]: "ante" es "envite" u "ordago"`);
        if (p.opcion != null && !Object.values(mano.nodes || {}).some(n => n.lance === p.lance && (n.options || []).some(o => o.label === p.opcion))) errores.push(`${pre}.pasos[${k}]: no hay ninguna opción «${p.opcion}» en ${p.lance}`);
      });
    }
    // "objetivo" (Santi, 17-12): lo que hay que conseguir en la mano; da 80 de los 100 puntos. Se enseña solo al final.
    //   {texto, pasos:[…como los de la teórica…]} · {texto, tipo:"piedras"} · {texto, tipo:"ganar"} · "piedras": N opcional
    if (mano.objetivo != null) {
      const O = mano.objetivo, LANCES = ['mus', 'grande', 'chica', 'pares', 'juego', 'punto'];
      if (!O.texto) errores.push('"objetivo" necesita "texto"');
      if (O.piedras != null && !(Number.isInteger(O.piedras) && O.piedras > 0)) errores.push('"objetivo.piedras" debe ser un número de piedras');
      if (O.ventaja != null && !(O.tipo === 'piedras' && Number.isInteger(O.ventaja) && O.ventaja !== 0)) errores.push('"objetivo.ventaja" va con "tipo": "piedras" y es un número de piedras (negativo = perder como mucho por esas piedras)');
      if (O.tipo != null && !['piedras', 'ganar'].includes(O.tipo)) errores.push('"objetivo.tipo" debe ser "piedras" o "ganar"');
      if (O.tipo == null) {
        if (!Array.isArray(O.pasos) || !O.pasos.length) errores.push('"objetivo" necesita "pasos" (o "tipo")');
        else O.pasos.forEach((p, k) => {
          if (!LANCES.includes(p.lance) || !(p.accion || p.opcion)) errores.push(`objetivo.pasos[${k}] necesita "lance" y "accion" u "opcion"`);
          if (p.accion && !Object.values(mano.nodes || {}).some(n => n.lance === p.lance && (p.seat == null || n.habla === p.seat || (n.habla == null && p.seat === mano.player)) && (n.options || []).some(o => o.action === p.accion))) errores.push(`objetivo.pasos[${k}]: nadie puede «${p.accion}» en ${p.lance}`);
          if (p.opcion != null && !Object.values(mano.nodes || {}).some(n => n.lance === p.lance && (n.options || []).some(o => o.label === p.opcion))) errores.push(`objetivo.pasos[${k}]: no hay ninguna opción «${p.opcion}» en ${p.lance}`);
        });
      }
    }
    (mano.best || []).forEach(b => { const [id, label] = String(b).split(':'); const n = (mano.nodes || {})[id]; if (!n || !(n.options || []).some(o => o.label === label)) errores.push(`"best" menciona ${b}, que no existe`); });
    }
    const cartas = (mano.seats || []).flatMap(s => s.cards || []);
    if ((mano.seats || []).length !== 4 || cartas.length !== 16) errores.push('hacen falta 4 asientos con 4 cartas cada uno');
    cartas.filter(c => !CARTA.test(c)).forEach(c => errores.push(`carta no válida: ${c}`));
    cartas.filter((c, i) => cartas.indexOf(c) !== i).forEach(c => errores.push(`carta repetida: ${c}`));
    const nodos = mano.nodes || {};
    // "cartas": un nodo cambia las cartas de uno o más asientos (p. ej. tras el descarte). En cada camino no puede haber cartas repetidas
    for (const [id, n] of Object.entries(nodos)) {
      if (n.cartas == null) continue;
      if (typeof n.cartas !== 'object') { errores.push(`${id}: "cartas" debe ser {"asiento": [4 cartas]}`); continue; }
      for (const [st, cs] of Object.entries(n.cartas)) {
        if (!['0', '1', '2', '3'].includes(st) || !Array.isArray(cs) || cs.length !== 4) errores.push(`${id}: "cartas" necesita asientos 0-3 con 4 cartas`);
        else cs.filter(c => !CARTA.test(c)).forEach(c => errores.push(`${id}: carta no válida: ${c}`));
      }
    }
    for (const [pre, mano] of variantes) {
    const errores = { push: e => fuera.push(pre + e) };
    if ((mano.seats || []).length === 4) (function mesa(id, manos, camino) {
      const n = nodos[id]; if (!n || camino.includes(id)) return;
      if (n.cartas && typeof n.cartas === 'object') { manos = manos.slice(); for (const [st, cs] of Object.entries(n.cartas)) if (Array.isArray(cs)) manos[+st] = cs; }
      if (n.cartas) { const t = manos.flat(); t.filter((c, i) => t.indexOf(c) !== i).forEach(c => errores.push(`${id}: carta repetida en la mesa tras cambiar las cartas: ${c}`)); }
      if (n.type === 'decision') (n.options || []).forEach(o => [o.next, ...(o.rangos || []).map(r => r.next)].forEach(x => mesa(x, manos, [...camino, id])));
    })(mano.root, mano.seats.map(s => s.cards || []), []);
    if (!nodos[mano.root]) errores.push(`"root" apunta a un nodo que no existe: ${mano.root}`);
    }
    for (const [id, n] of Object.entries(nodos)) {
      if (n.type === 'decision') (n.options || []).forEach(o => { if (!nodos[o.next]) errores.push(`${id} → "${o.label}" lleva a ${o.next}, que no existe`); (o.rangos || []).forEach(r => { if (!nodos[r.next]) errores.push(`${id} → "${o.label}" (hasta ${r.hasta ?? 'el final'}) lleva a ${r.next}, que no existe`); }); });
      else if (n.type === 'end') { if (!n.outcome || !(n.outcome.score || n.outcome.recuento)) errores.push(`${id} no tiene marcador final (score) ni recuento`); }
      else errores.push(`${id} tiene un tipo desconocido: ${n.type}`);
    }
  }
  const estado = errores.length ? '✗ ERROR' : mano.draft !== false ? '· borrador (no se publica)' : fecha > hoy ? '○ se publica el ' + fecha + ' a las 00:00' : '✓ publicada';
  console.log(`${fecha}  ${estado}`);
  errores.forEach(e => console.log(`    - ${e}`));
  fallos += errores.length ? 1 : 0;
  if (mano && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) calendario.push({ fecha, draft: mano.draft !== false, titulo: typeof mano.title === 'string' ? mano.title : '' });
}
// El Worker lo lee para las flechas entre días y el panel de manos (no se sirve al público; incluye las manos futuras)
fs.writeFileSync(path.join(DIR, 'calendario.json'), JSON.stringify(calendario) + '\n');
if (fallos) { console.error(`\n${fallos} mano(s) con errores. Corrígelas antes de subirlas.`); process.exit(1); }
console.log(`\nTodo bien (${archivos.length} manos). Hoy en Madrid es ${hoy}.`);
