// Amigos: pestaña «Amigos» del menú ☰ (menu.js) con tus grupos, quién ha jugado ya la mano del día y la invitación. También atiende el enlace de
// invitación /play/AAAA-MM-DD/?grupo=MUS-XXXXX. La mesa (play/plantilla.html) usa window.MusAmigos para
// la presentación y el final de la mano. Necesita estadisticas.js (MusStats). Datos: src/grupos.js.
// Sin spoilers: los puntos de los demás solo salen si tú ya has jugado esa mano.
// Clasificación (Santi, 24-12: más visual y competitiva): podio con tres vistas, «Esta mano», «Semana» (de lunes a domingo,
// se empieza de cero cada lunes) y «Siempre». Se pinta igual en el menú y bajo la jugada teórica con MusAmigos.liga().
(function () {
  const ST = window.MusStats, M = window.MusMenu;
  if (!ST || !M) return;
  const css = `
.am-panel{display:flex;flex-direction:column;gap:12px;padding:8px 18px 16px}
.am-panel p{margin:0;line-height:1.4;opacity:.9}
.am-panel small{opacity:.7}
.am-tabs{display:flex;gap:6px;flex-wrap:wrap}
.am-tabs button{font:inherit;font-size:13px;padding:4px 10px;border-radius:999px;border:1px solid rgba(246,239,223,.35);background:transparent;color:#f6efdf;cursor:pointer}
.am-tabs button[aria-pressed="true"]{background:#f6efdf;color:#24170f}
.am-cod{padding:10px 12px;border:1px dashed rgba(217,166,64,.6);border-radius:10px;line-height:1.5}
.am-cod b{color:#d9a640;letter-spacing:.08em;white-space:nowrap}
.am-b{font:inherit;font-weight:700;font-size:15px;padding:10px 16px;border-radius:10px;border:2px solid #d9a640;background:transparent;color:#d9a640;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.am-b.lleno{background:#d9a640;color:#1b140e}
.am-b svg{width:20px;height:20px;flex:none}
.am-fila{display:flex;gap:8px;flex-wrap:wrap} .am-fila .am-b{flex:1 1 auto}
.am-form{display:grid;gap:8px}
.am-form input{font:inherit;font-size:16px;padding:9px 11px;border-radius:8px;border:1px solid rgba(246,239,223,.35);background:rgba(255,255,255,.06);color:#f6efdf;min-width:0}
.am-err{color:#ff8f7a;font-size:14px}
.am-mas>summary{cursor:pointer;font-size:14px;opacity:.8;padding:4px 0} .am-mas>.am-fila{padding-top:6px}
.lg{--tinta:#f6efdf;--caja:rgba(255,255,255,.07);--tono:#d9a640;--bien:#8fd99c;--mal:#f08a7a;color:var(--tinta);display:flex;flex-direction:column;gap:12px;min-width:0}
.lg.claro{--tinta:#24170f;--caja:#fffaf0;--tono:#8a5f0c;--bien:#2f6b2b;--mal:#a62c25}
.lg p{margin:0;max-width:none}
.lg-seg{display:flex;gap:4px;padding:4px;border-radius:999px;background:var(--caja)}
.lg-seg button{flex:1;margin:0;min-height:36px;padding:4px;border:0;border-radius:999px;background:transparent;color:inherit;font:700 14px "Alegreya Sans","Segoe UI",system-ui,sans-serif;cursor:pointer}
.lg-seg button[aria-pressed="true"]{background:#d9a640;color:#24170f}
.lg-seg button:focus-visible{outline:2px solid var(--tono);outline-offset:1px}
.lg-voy{text-align:center;line-height:1.3} .lg-voy b{display:block;font-size:21px} .lg-voy span{font-size:15px;opacity:.85}
.lg-podio{display:flex;align-items:flex-end;justify-content:center;gap:6px}
.lg-podio>div{flex:1 1 0;min-width:0;max-width:130px;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}
.lg-podio .lg-nom{max-width:100%;font-weight:700;font-size:15px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-esc{width:100%;margin-top:3px;border-radius:10px 10px 0 0;color:#24170f;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;transform-origin:bottom;animation:lg-sube .55s cubic-bezier(.2,.8,.2,1) both}
.lg-esc b{font-size:25px;font-variant-numeric:tabular-nums} .lg-esc small{font-size:12px}
.p1 .lg-esc{height:98px;background:linear-gradient(#f6da83,#c9962b);animation-delay:.24s} .p1 .lg-esc b{font-size:31px}
.p2 .lg-esc{height:74px;background:linear-gradient(#e6e6e2,#a9aba8);animation-delay:.12s}
.p3 .lg-esc{height:58px;background:linear-gradient(#e0a878,#b0713f)}
.lg-podio .yo .lg-av{box-shadow:0 0 0 3px var(--tono)}
.lg-corona{width:30px;height:22px;color:#e0ab35;margin-bottom:-2px;animation:lg-cae .4s .7s cubic-bezier(.3,1.5,.6,1) both}
.lg-av{flex:none;width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;font-style:normal;font-weight:800;font-size:14px;line-height:1;color:#1b140e}
.lg-podio .lg-av{width:42px;height:42px;font-size:19px} .lg-podio .p1 .lg-av{width:52px;height:52px;font-size:23px}
.lg-mov{font-style:normal;font-size:12px;font-weight:800;white-space:nowrap} .lg-mov.sube{color:var(--bien)} .lg-mov.baja{color:var(--mal)}
.lg-filas{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.lg-filas li{display:grid;grid-template-columns:22px 28px 1fr auto;align-items:center;gap:4px 8px;padding:7px 10px;border-radius:10px;background:var(--caja)}
.lg-filas li.yo{box-shadow:inset 0 0 0 2px var(--tono)}
.lg-filas .lg-nom{min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-filas b{font-variant-numeric:tabular-nums}
.lg-barra{grid-column:3/5;height:6px;border-radius:3px;background:rgba(128,110,80,.28);overflow:hidden} .lg-barra i{display:block;height:100%;border-radius:3px;transform-origin:left;animation:lg-crece .7s cubic-bezier(.2,.8,.2,1) both}
.lg-tira{display:flex;flex-direction:column;gap:6px} .lg-tira>span{font-size:14px;opacity:.85}
.lg-dias{display:flex;justify-content:space-between;gap:2px} .lg-dias div{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13px}
.lg-dias .vacio{border:2px dashed rgba(150,130,95,.6);color:inherit}
.lg-cuenta{display:flex;flex-wrap:wrap;gap:6px 14px} .lg-cuenta div{display:flex;align-items:center;gap:6px}
.lg-nota{font-size:14px;line-height:1.4;opacity:.85}
.lg-que{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.lg-que>li{padding:9px 10px 10px;border-radius:12px;background:var(--caja)} .lg-que>li.yo{box-shadow:inset 0 0 0 2px var(--tono)}
.lg-quien{display:flex;align-items:center;gap:8px;margin-bottom:7px} .lg-quien .lg-nom{min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-quien .lg-res{margin-left:auto;font-size:14px;text-align:right;line-height:1.25}
.lg-lances{display:grid;grid-template-columns:repeat(auto-fit,minmax(66px,1fr));gap:5px}
.lg-lances div{min-width:0;padding:4px 6px 5px;border-radius:7px;font-size:13px;line-height:1.2;background:rgba(150,130,95,.16)}
.lg-lances span{display:block;font-size:12px;opacity:.8}
.lg-lances .si{background:rgba(92,168,86,.26)} .lg-lances .no{background:rgba(205,72,58,.24)}
@keyframes lg-sube{from{transform:scaleY(0)}} @keyframes lg-crece{from{transform:scaleX(0)}} @keyframes lg-cae{from{transform:translateY(-14px);opacity:0}}
@media (prefers-reduced-motion:reduce){.lg *{animation:none!important}}
`;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/></svg>';
  const FECHA = (location.pathname.match(/\d{4}-\d{2}-\d{2}/) || [ST.hoyMadrid()])[0];
  const params = new URLSearchParams(location.search);
  let invita = (params.get('grupo') || '').toUpperCase().trim() || null;
  let invitaInfo = null;   // {nombre, miembros} del grupo al que te invitan
  let estado = null;      // {grupos, v} del grupo elegido
  let elegido = null;     // código del grupo que se ve
  let fechas = null;      // manos publicadas, para la racha
  let fallo = null;       // por qué no se han podido cargar los grupos
  let turno = 0;          // si cambias de grupo mientras carga otro, solo cuenta el último
  const oyentes = [];

  // Enlace de invitación: lleva a la mano del día que se ve y une al grupo al poner el apodo
  const enlace = codigo => `${location.origin}/play/${FECHA}/?grupo=${encodeURIComponent(codigo)}`;
  const textoInvitacion = (codigo, nombre) => `Únete a mi grupo de Mus Diario «${nombre}» y comparamos cada mano: ${enlace(codigo)}`;
  async function copiarInvitacion(codigo, nombre, boton) {
    const t = textoInvitacion(codigo, nombre);
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text: t }); return; }
      await navigator.clipboard.writeText(t); if (boton) boton.textContent = 'Invitación copiada';
    } catch (e) { if (boton && e && e.name !== 'AbortError') boton.textContent = codigo; }
  }

  // Carga tus grupos y el elegido (con lo que se ha jugado en FECHA). null si no tienes grupos.
  async function cargar() {
    const mio = ++turno;
    let e;
    if (!ST.yo()) e = { grupos: [], v: null };
    else {
      const [{ grupos }, l] = await Promise.all([ST.api('mis', {}), Promise.resolve(window.LISTA_MANOS).catch(() => null)]);
      if (mio !== turno) return estado;
      if (Array.isArray(l)) fechas = l.map(m => m.fecha);
      if (grupos.length && !grupos.some(g => g.codigo === elegido)) elegido = grupos[0].codigo;
      e = { grupos, v: grupos.length ? await ST.api('ver', { codigo: elegido, fecha: FECHA, intentos: ST.todas() }) : null };
    }
    if (mio !== turno) return estado;
    estado = e; fallo = null;
    avisar();
    return estado;
  }
  const refrescar = () => cargar().catch(e => { fallo = e.message || 'No se han podido cargar los grupos.'; avisar(); });
  function elegir(codigo) { elegido = codigo; estado = null; fallo = null; avisar(); return refrescar(); }
  function avisar() { pintarTab(); if (abierto()) pintarPanel(); oyentes.forEach(f => { try { f(estado); } catch (e) { console.error(e); } }); }

  // Quién ha jugado ya la mano de FECHA (sin contarte a ti)
  function hoy(v) {
    if (!v) return { jugaron: [], todos: [] };
    const otros = v.miembros.filter(m => !m.yo);
    return { jugaron: otros.filter(m => m.intentos[FECHA]), todos: otros };
  }

  // ——— Clasificación ———
  const COLORES = ['#e9b949', '#8fc1a9', '#e59a8c', '#9fb6d6', '#c9a6e0', '#f0c08a', '#b9cf7a', '#7fc4d1'];
  const CORONA = '<svg class="lg-corona" viewBox="0 0 30 22" aria-hidden="true"><path fill="currentColor" d="M3 19 1 5l7.5 5.5L15 1l6.5 9.5L29 5l-2 14z"/></svg>';
  const avatar = (v, m) => `<i class="lg-av" style="background:${COLORES[Math.max(0, v.miembros.indexOf(m)) % COLORES.length]}" aria-hidden="true">${esc(([...m.apodo][0] || '?').toUpperCase())}</i>`;
  const nombre = m => m.yo ? 'Tú' : esc(m.apodo);
  const lista = xs => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${/^h?[ií](?![aeou])/i.test(xs[xs.length - 1]) ? 'e' : 'y'} ${xs[xs.length - 1]}` : xs[0] || '';
  const pts = n => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
  const mas = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const lunesDe = f => mas(f, -((new Date(f + 'T00:00:00Z').getUTCDay() + 6) % 7));
  // La mano de hoy no suma para nadie hasta que la juegues tú: si no, se sabría cómo les ha ido
  const tapada = f => f === ST.hoyMadrid() && !ST.intento(f);
  // Puntos de un miembro en una mano (null si no la ha jugado). En la de la página, los intentos contados
  // antes de que hubiera objetivos se vuelven a contar con la mano delante (play/plantilla.html).
  function puntosEn(m, f) {
    const it = m.intentos[f]; if (!it) return null;
    const nuevo = f === FECHA && m.mano && window.MusRecuenta ? window.MusRecuenta(m.mano) : null;
    return ST.puntos(f, nuevo || it).total;
  }
  // Una semana va de lunes a domingo y solo cuenta lo jugado dentro de ella: recuperar una mano vieja no cambia quién la ganó
  const enSemana = lunes => { const domingo = mas(lunes, 6); return (f, it) => f >= lunes && f <= domingo && (it.dia || f) <= domingo; };
  // Orden por suma de puntos en las manos que pasan el filtro. Empatados comparten puesto.
  function ordena(v, vale) {
    const xs = v.miembros.map(m => {
      const fs = Object.keys(m.intentos).filter(f => vale(f, m.intentos[f]));
      return { m, n: fs.length, pts: fs.reduce((a, f) => a + puntosEn(m, f), 0) };
    }).sort((a, b) => b.pts - a.pts || b.n - a.n || !!b.m.yo - !!a.m.yo);
    xs.forEach(x => { x.puesto = 1 + xs.filter(y => y.pts > x.pts).length; });
    return xs;
  }
  function clasifica(v, modo) {
    const hoy = ST.hoyMadrid();
    if (modo === 'mano') return ordena(v, f => f === FECHA);
    if (modo === 'siempre') return ordena(v, f => !tapada(f));
    const dentro = enSemana(lunesDe(hoy)), xs = ordena(v, (f, it) => dentro(f, it) && f <= hoy && !tapada(f));
    // Flechas: puestos ganados o perdidos con la mano de hoy
    const antes = ordena(v, (f, it) => dentro(f, it) && f < hoy);
    if (!tapada(hoy) && antes.some(x => x.n)) xs.forEach(x => { x.mov = antes.find(y => y.m === x.m).puesto - x.puesto; });
    return xs;
  }
  // Quién ganó cada semana ya cerrada (con al menos dos jugando): [{lunes, ganan:[miembro]}], la última primero
  function semanas(v) {
    const esta = lunesDe(ST.hoyMadrid());
    const ls = [...new Set(v.miembros.flatMap(m => Object.keys(m.intentos)).map(lunesDe))].filter(l => l < esta).sort().reverse();
    return ls.map(lunes => { const xs = ordena(v, enSemana(lunes)).filter(x => x.n); return { lunes, ganan: xs.length > 1 ? xs.filter(x => x.puesto === 1).map(x => x.m) : [] }; }).filter(s => s.ganan.length);
  }
  // Cómo vas, en dos líneas: tu puesto y a quién tienes delante (o detrás, si vas en cabeza)
  function comoVas(xs, modo) {
    const con = xs.filter(x => x.n), yo = con.find(x => x.m.yo), otros = con.filter(x => !x.m.yo);
    if (!yo) return !otros.length ? { t: modo === 'semana' ? 'Semana nueva, todos a cero' : 'Aún no hay puntos', s: 'Quien juegue primero se pone en cabeza.' }
      : { t: `${esc(con[0].m.apodo)} va en cabeza`, s: `Tiene ${pts(con[0].pts)} y tú todavía ninguno.` };
    if (!otros.length) return { t: `Llevas ${pts(yo.pts)}`, s: 'Nadie más de tu grupo ha puntuado todavía.' };
    const igual = otros.filter(x => x.pts === yo.pts), delante = otros.filter(x => x.pts > yo.pts).pop(), detras = otros.find(x => x.pts < yo.pts);
    const empate = igual.length ? `Empate con ${lista(igual.map(x => esc(x.m.apodo)))}. ` : '';
    const fin = modo === 'mano';
    if (!delante) return { t: igual.length ? 'Empate en cabeza' : fin ? 'Vas en cabeza en esta mano' : '¡Vas en cabeza!', s: empate || `${esc(detras.m.apodo)} está a ${pts(yo.pts - detras.pts)}.` };
    return { t: `Vas ${yo.puesto}º de ${con.length}`, s: `${empate}${esc(delante.m.apodo)} te saca ${pts(delante.pts - yo.pts)}.` };
  }
  const flecha = x => !x.mov ? '' : `<i class="lg-mov ${x.mov > 0 ? 'sube' : 'baja'}" title="Con la mano de hoy">${x.mov > 0 ? '▲' : '▼'}${Math.abs(x.mov)}</i>`;
  function podio(v, xs, detalle) {
    const tres = xs.slice(0, 3), orden = [tres[1], tres[0], tres[2]].filter(Boolean);
    return `<div class="lg-podio">${orden.map(x => `<div class="p${x.puesto}${x.m.yo ? ' yo' : ''}">${x.puesto === 1 ? CORONA : ''}${avatar(v, x.m)}<span class="lg-nom">${nombre(x.m)}</span>${flecha(x)}<div class="lg-esc"><b>${x.pts}</b><small>${detalle(x)}</small></div></div>`).join('')}</div>`;
  }
  function filas(v, xs) {
    const max = Math.max(1, xs[0] ? xs[0].pts : 1), resto = xs.slice(3);
    return resto.length ? `<ol class="lg-filas">${resto.map(x => `<li class="${x.m.yo ? 'yo' : ''}"><span>${x.puesto}º</span>${avatar(v, x.m)}<span class="lg-nom">${nombre(x.m)} ${flecha(x)}</span><b>${x.pts}</b><span class="lg-barra"><i style="width:${Math.round(100 * x.pts / max)}%;background:#d9a640"></i></span></li>`).join('')}</ol>` : '';
  }
  // Quién ganó cada día de esta semana. Los días que tú no has jugado salen con «?»
  function dias(v) {
    const hoy = ST.hoyMadrid(), lunes = lunesDe(hoy), dentro = enSemana(lunes);
    return `<div class="lg-tira"><span>Quién ganó cada día</span><div class="lg-dias">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => {
      const f = mas(lunes, i), xs = f > hoy ? [] : ordena(v, (g, it) => g === f && dentro(g, it)).filter(x => x.n), g = xs.filter(x => x.puesto === 1);
      const c = !xs.length ? '<i class="lg-av vacio"></i>' : !ST.intento(f) ? '<i class="lg-av vacio" title="Juégala para verlo">?</i>' : g.length > 1 ? `<i class="lg-av vacio" title="Empate: ${lista(g.map(x => nombre(x.m)))}">=</i>` : `<span title="${nombre(g[0].m)}: ${pts(g[0].pts)}">${avatar(v, g[0].m)}</span>`;
      return `<div>${c}${f === hoy ? `<b>${d}</b>` : d}</div>`; }).join('')}</div></div>`;
  }
  const cuenta = (v, titulo, xs) => xs.length ? `<div class="lg-tira"><span>${titulo}</span><div class="lg-cuenta">${xs.slice(0, 5).map(x => `<div>${avatar(v, x.m)}<b>${x.n}</b> ${nombre(x.m)}</div>`).join('')}</div></div>` : '';
  // Qué hizo cada uno en esta mano, lance a lance. Lo cuenta la mesa (window.MusQueHizo); en el menú no sale.
  function queHicieron(v, xs) {
    if (!window.MusQueHizo) return '';
    return `<ol class="lg-que">${xs.map(x => { const q = x.m.mano && window.MusQueHizo(x.m.mano); return q ? `<li class="${x.m.yo ? 'yo' : ''}"><div class="lg-quien"><span>${x.puesto}º</span>${avatar(v, x.m)}<span class="lg-nom">${nombre(x.m)}</span><b>${x.pts}</b><span class="lg-res">${q.res}</span></div><div class="lg-lances">${q.lances.map(l => `<div class="${l.ok === true ? 'si' : l.ok === false ? 'no' : ''}"><span>${esc(l.lance)}${l.ok === true ? ' ✓' : l.ok === false ? ' ✗' : ''}</span>${esc(l.texto)}</div>`).join('')}</div></li>` : ''; }).join('')}</ol>`;
  }
  async function picar(v, modo, xs, boton) {
    const con = xs.filter(x => x.n), med = ['🥇', '🥈', '🥉'], yo = con.find(x => x.m.yo);
    const cab = modo === 'mano' ? `mano del ${+FECHA.slice(8)}/${+FECHA.slice(5, 7)}` : modo === 'semana' ? 'esta semana' : 'clasificación total';
    const reto = !yo ? '¡A por la mano de hoy!' : yo.puesto === 1 ? '¿Quién me quita el primer puesto?' : `${con[0].m.apodo}, voy a por ti.`;
    const t = `Mus Diario · ${v.nombre} (${cab})\n${con.slice(0, 5).map(x => `${med[x.puesto - 1] || x.puesto + 'º'} ${x.m.apodo}: ${x.pts}`).join('\n')}\n${reto}\n${location.origin}/play/${FECHA}/`;
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text: t }); return; }
      await navigator.clipboard.writeText(t); boton.textContent = 'Copiado: pégalo en vuestro chat';
    } catch (e) { if (e && e.name !== 'AbortError') boton.textContent = 'No se ha podido copiar'; }
  }
  // Pinta la clasificación en un elemento. op: {claro: sobre fondo crema, detalle: con qué hizo cada uno}
  const vistas = new WeakMap();
  function liga(el, op = {}) {
    const v = estado && estado.v; if (!v) return;
    const tu = !!ST.intento(FECHA), modo = vistas.get(el) || (tu ? 'mano' : 'semana');
    const xs = clasifica(v, modo), con = xs.filter(x => x.n), sin = xs.filter(x => !x.n).map(x => nombre(x.m));
    const cerrada = modo === 'mano' && !tu, { jugaron } = hoy(v);
    let c;
    if (v.miembros.length < 2) c = '<p class="lg-voy"><b>Falta tu primer rival</b><span>Pasa la invitación y aquí veréis quién va ganando.</span></p>';
    else if (cerrada) c = `<p class="lg-voy"><b>Juega la mano para ver el podio</b><span>${jugaron.length ? `${lista(jugaron.map(nombre))} ya la ${jugaron.length > 1 ? 'han' : 'ha'} jugado.` : 'Nadie de tu grupo la ha jugado todavía.'}</span></p>`;
    else {
      const q = comoVas(xs, modo), oculta = modo !== 'mano' && tapada(ST.hoyMadrid());
      const detalle = x => modo === 'mano' ? 'puntos' : modo === 'semana' ? `${x.n} ${x.n === 1 ? 'mano' : 'manos'}` : `media ${Math.round(x.pts / x.n)}`;
      c = `<p class="lg-voy"><b>${q.t}</b><span>${q.s}</span></p>${con.length ? podio(v, con, detalle) + (modo === 'mano' && op.detalle ? '' : filas(v, con)) : ''}`;
      if (modo === 'mano') c += op.detalle ? queHicieron(v, con) : '';
      if (modo === 'semana') {
        const ant = semanas(v)[0], quedan = 7 - (new Date(ST.hoyMadrid() + 'T00:00:00Z').getUTCDay() || 7);
        c += dias(v) + `<p class="lg-nota">${quedan ? `La semana se cierra el domingo: ${quedan === 1 ? 'queda 1 día' : `quedan ${quedan} días`}.` : 'La semana se cierra hoy.'}${ant && ant.lunes === mas(lunesDe(ST.hoyMadrid()), -7) ? ` La pasada la ganó ${lista(ant.ganan.map(m => m.yo ? 'tú' : esc(m.apodo)))}.` : ''}</p>`;
      }
      if (modo === 'siempre') {
        const ss = semanas(v), orden = a => a.filter(x => x.n).sort((p, q2) => q2.n - p.n);
        c += cuenta(v, 'Semanas ganadas', orden(v.miembros.map(m => ({ m, n: ss.filter(s => s.ganan.includes(m)).length }))));
        if (fechas) c += cuenta(v, 'Días de racha', orden(v.miembros.map(m => ({ m, n: ST.resumen(fechas, m.intentos).racha }))));
      }
      if (sin.length && con.length) c += `<p class="lg-nota">${modo === 'mano' ? 'Aún no la han jugado' : 'Aún sin puntos'}: ${lista(sin)}.</p>`;
      if (oculta) c += `<p class="lg-nota">La mano de hoy no suma aquí hasta que la juegues${jugaron.length && FECHA === ST.hoyMadrid() ? `. ${lista(jugaron.map(nombre))} ya la ${jugaron.length > 1 ? 'han' : 'ha'} jugado` : ''}.</p>`;
      if (con.length > 1) c += `<button class="am-b lg-picar">Picar al grupo</button>`;
    }
    el.innerHTML = `<div class="lg${op.claro ? ' claro' : ''}"><div class="lg-seg">${[['mano', 'Esta mano'], ['semana', 'Semana'], ['siempre', 'Siempre']].map(([id, t]) => `<button type="button" data-m="${id}" aria-pressed="${id === modo}">${t}</button>`).join('')}</div>${c}</div>`;
    el.querySelectorAll('.lg-seg button').forEach(b => b.onclick = () => { vistas.set(el, b.dataset.m); liga(el, op); const n = el.querySelector('.lg-seg [aria-pressed="true"]'); if (n) n.focus({ preventScroll: true }); });
    const p = el.querySelector('.lg-picar'); if (p) p.onclick = () => picar(v, modo, xs, p);
  }

  let panel;
  const abierto = () => M.abierta('amigos');
  function montar() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    panel = M.seccion('amigos'); panel.classList.add('am-panel');
    pintarPanel();
    M.alMostrar('amigos', () => { pintarPanel(); marcarVistos(); pintarTab(); if (!estado) refrescar(); });
  }
  // Globo con cuántos de tu grupo han jugado ya la mano, en el botón ☰ y en la pestaña Amigos
  // Solo cuenta a los que no has visto aún: al abrir la pestaña Amigos se marcan como vistos (Santi, 19-12)
  const CLAVE_VISTOS = 'musdiario.amigosVistos';
  const leerVistos = () => { try { return JSON.parse(localStorage.getItem(CLAVE_VISTOS)) || {}; } catch (e) { return {}; } };
  const claveVistos = () => `${FECHA}|${estado.v.codigo}`;
  function marcarVistos() {
    if (!estado || !estado.v) return;
    const d = leerVistos(); d[claveVistos()] = hoy(estado.v).jugaron.map(m => m.apodo);
    for (const k of Object.keys(d)) if (k.slice(0, 10) < FECHA && Object.keys(d).length > 50) delete d[k];
    try { localStorage.setItem(CLAVE_VISTOS, JSON.stringify(d)); } catch (e) {}
  }
  function pintarTab() {
    if (abierto()) marcarVistos();
    let n = 0;
    if (estado && estado.v) { const vistos = leerVistos()[claveVistos()] || []; n = hoy(estado.v).jugaron.filter(m => !vistos.includes(m.apodo)).length; }
    M.aviso('amigos', n);
  }
  function abrir(modo) {
    M.abrir('amigos');
    if (modo) pintarPanel(modo);
  }
  function cerrar() { M.cerrar(); }

  function formulario(tipo, error) {
    const unir = tipo === 'unirme';
    return `<div class="am-form">
      ${unir ? `<input id="am-cod" placeholder="Código (MUS-…)" autocomplete="off" autocapitalize="characters" maxlength="12" value="${esc(invita || '')}">` : '<input id="am-nom" placeholder="Nombre del grupo (opcional)" maxlength="40">'}
      <input id="am-apo" placeholder="Tu apodo" maxlength="24" value="${esc(ST.apodo())}">
      <button class="am-b lleno" id="am-ok">${unir ? 'Unirme' : 'Crear grupo'}</button>
      ${error ? `<span class="am-err">${esc(error)}</span>` : ''}</div>`;
  }
  function pintarPanel(modo, error) {
    if (!panel) return;
    let cuerpo;
    if (invita && modo !== 'crear') {
      const quien = invitaInfo ? `«${esc(invitaInfo.nombre)}» (${invitaInfo.miembros} ${invitaInfo.miembros === 1 ? 'persona' : 'personas'})` : esc(invita);
      cuerpo = `<p>Te han invitado al grupo <b>${quien}</b>. Pon tu apodo y comparad cada mano.</p>${formulario('unirme', error)}`;
      modo = 'unirme';
    } else if (modo === 'crear' || modo === 'unirme') {
      cuerpo = `<p>${modo === 'crear' ? 'Crea un grupo y pasa la invitación a quien quieras.' : 'Escribe el código que te han pasado.'}</p>${formulario(modo, error)}<button class="am-b" id="am-volver">Volver</button>`;
    } else if (!estado) {
      cuerpo = error || fallo ? `<p class="am-err">${esc(error || fallo)}</p>` : '<p><small>Cargando…</small></p>';
    } else if (!estado.v) {
      cuerpo = `<p>Crea un grupo y pasa la invitación a quien quieras: veréis qué hizo cada uno en cada mano y quién va mejor. Lo de los demás solo lo ves cuando ya has jugado tú la mano.</p>
        <div class="am-fila"><button class="am-b lleno" id="am-crear">${ICONO} Crear grupo</button><button class="am-b" id="am-unir">Unirme con código</button></div>`;
    } else {
      const { grupos, v } = estado, tu = !!ST.intento(FECHA);
      cuerpo = `${grupos.length > 1 ? `<div class="am-tabs">${grupos.map(g => `<button data-c="${esc(g.codigo)}" aria-pressed="${g.codigo === elegido}">${esc(g.nombre)}</button>`).join('')}</div>` : `<b>${esc(v.nombre)}</b>`}
        <div id="am-liga"></div>
        ${tu && window.MusVerAmigos && hoy(v).jugaron.length ? '<button class="am-b lleno" id="am-ver-mano">Ver qué hicieron</button>' : ''}
        <button class="am-b${v.miembros.length < 2 ? ' lleno' : ''}" id="am-inv">${ICONO} Invitar amigos</button>
        <div class="am-cod"><small>Código del grupo</small> <b>${esc(v.codigo)}</b></div>
        <details class="am-mas"><summary>Otros grupos</summary><div class="am-fila"><button class="am-b" id="am-crear">Crear otro</button><button class="am-b" id="am-unir">Unirme a otro</button></div></details>`;
    }
    panel.innerHTML = cuerpo;
    const $ = id => panel.querySelector('#' + id);
    if ($('am-liga')) liga($('am-liga'));
    if ($('am-ver-mano')) $('am-ver-mano').onclick = () => { cerrar(); window.MusVerAmigos(); };
    if ($('am-crear')) $('am-crear').onclick = () => pintarPanel('crear');
    if ($('am-unir')) $('am-unir').onclick = () => pintarPanel('unirme');
    if ($('am-volver')) $('am-volver').onclick = () => pintarPanel();
    if ($('am-inv')) $('am-inv').onclick = e => copiarInvitacion(estado.v.codigo, estado.v.nombre, e.currentTarget);
    panel.querySelectorAll('.am-tabs button').forEach(b => b.onclick = () => elegir(b.dataset.c));
    if ($('am-ok')) {
      const primero = $('am-cod') || $('am-nom');
      if (primero && !primero.value) primero.focus({ preventScroll: true }); else $('am-apo').focus({ preventScroll: true });
      $('am-ok').onclick = async () => {
        const apodo = $('am-apo').value.trim(); ST.apodo(apodo);
        const datos = { apodo, intentos: ST.todas() };
        if (modo === 'unirme') datos.codigo = $('am-cod').value; else datos.nombre = $('am-nom').value;
        $('am-ok').disabled = true;
        try {
          const r = await ST.api(modo, datos, true);
          elegido = r.codigo; invita = null;
          if (params.has('grupo')) { params.delete('grupo'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); }
          estado = null; pintarPanel(); await cargar();
        } catch (e) { pintarPanel(modo, e.message); }
      };
    }
  }

  window.MusAmigos = {
    ICONO, FECHA,
    estado: () => estado,
    alCambiar: f => { oyentes.push(f); if (estado) f(estado); },
    refrescar, elegir, liga, clasifica, comoVas, avatar, CORONA,
    fallo: () => fallo,
    salir: async () => { await ST.api('salir', { codigo: elegido }); elegido = null; return refrescar(); },
    abrir: modo => abrir(modo),
    invitar: boton => estado && estado.v ? copiarInvitacion(estado.v.codigo, estado.v.nombre, boton) : abrir('crear'),
    hoy,
  };

  const empezar = () => {
    montar();
    if (invita) {
      abrir('unirme');
      ST.api('info', { codigo: invita }, true).then(i => { invitaInfo = i; if (abierto() && invita) pintarPanel('unirme'); })
        .catch(e => { if (abierto() && invita) pintarPanel('unirme', e.message); });
    }
    refrescar();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
})();
