// Amigos: pestaña «Amigos» del menú ☰ (menu.js) con tus grupos, quién ha jugado ya la mano del día y la invitación. También atiende el enlace de
// invitación /play/AAAA-MM-DD/?grupo=MUS-XXXXX. La mesa (play/plantilla.html) usa window.MusAmigos para
// la presentación y el final de la mano. Necesita estadisticas.js (MusStats). Datos: src/grupos.js.
// Sin spoilers: los puntos de los demás solo salen si tú ya has jugado esa mano.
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
.am-lista{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.am-lista li{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.06)}
.am-lista li.yo{background:rgba(217,166,64,.2)}
.am-lista li span:last-child{opacity:.8;white-space:nowrap}
.am-lista li b{white-space:nowrap}
.am-cod{padding:10px 12px;border:1px dashed rgba(217,166,64,.6);border-radius:10px;line-height:1.5}
.am-cod b{color:#d9a640;letter-spacing:.08em;white-space:nowrap}
.am-b{font:inherit;font-weight:700;font-size:15px;padding:10px 16px;border-radius:10px;border:2px solid #d9a640;background:transparent;color:#d9a640;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.am-b.lleno{background:#d9a640;color:#1b140e}
.am-b svg{width:20px;height:20px;flex:none}
.am-fila{display:flex;gap:8px;flex-wrap:wrap} .am-fila .am-b{flex:1 1 auto}
.am-form{display:grid;gap:8px}
.am-form input{font:inherit;font-size:16px;padding:9px 11px;border-radius:8px;border:1px solid rgba(246,239,223,.35);background:rgba(255,255,255,.06);color:#f6efdf;min-width:0}
.am-err{color:#ff8f7a;font-size:14px}
.am-sec{font-size:12px;letter-spacing:.1em;text-transform:uppercase;opacity:.7;margin-top:4px}
`;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/></svg>';
  const FECHA = (location.pathname.match(/\d{4}-\d{2}-\d{2}/) || [ST.hoyMadrid()])[0];
  const params = new URLSearchParams(location.search);
  let invita = (params.get('grupo') || '').toUpperCase().trim() || null;
  let invitaInfo = null;   // {nombre, miembros} del grupo al que te invitan
  let estado = null;      // {grupos, v} del grupo elegido
  let elegido = null;     // código del grupo que se ve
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
    if (!ST.yo()) { estado = { grupos: [], v: null }; avisar(); return estado; }
    const { grupos } = await ST.api('mis', {});
    if (!grupos.length) { estado = { grupos, v: null }; avisar(); return estado; }
    if (!grupos.some(g => g.codigo === elegido)) elegido = grupos[0].codigo;
    const v = await ST.api('ver', { codigo: elegido, fecha: FECHA, intentos: ST.todas() });
    estado = { grupos, v };
    avisar();
    return estado;
  }
  function avisar() { pintarTab(); if (abierto()) pintarPanel(); oyentes.forEach(f => { try { f(estado); } catch (e) { console.error(e); } }); }

  // Quién ha jugado ya la mano de FECHA (sin contarte a ti)
  function hoy(v) {
    if (!v) return { jugaron: [], todos: [] };
    const otros = v.miembros.filter(m => !m.yo);
    return { jugaron: otros.filter(m => m.intentos[FECHA]), todos: otros };
  }

  let panel;
  const abierto = () => M.abierta('amigos');
  function montar() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    panel = M.seccion('amigos'); panel.classList.add('am-panel');
    pintarPanel();
    M.alMostrar('amigos', () => { pintarPanel(); marcarVistos(); pintarTab(); if (!estado) cargar().catch(e => pintarPanel(null, e.message)); });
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
      cuerpo = error ? `<p class="am-err">${esc(error)}</p>` : '<p><small>Cargando…</small></p>';
    } else if (!estado.v) {
      cuerpo = `<p>Crea un grupo y pasa la invitación a quien quieras: veréis qué hizo cada uno en cada mano y quién va mejor. Lo de los demás solo lo ves cuando ya has jugado tú la mano.</p>
        <div class="am-fila"><button class="am-b lleno" id="am-crear">${ICONO} Crear grupo</button><button class="am-b" id="am-unir">Unirme con código</button></div>`;
    } else {
      const { grupos, v } = estado, tu = !!ST.intento(FECHA);
      const filas = v.miembros.map(m => {
        const it = m.intentos[FECHA];
        const q = it && (tu || m.yo) ? ST.puntos(FECHA, it) : null;
        const est = q ? `<b>${q.total} pts</b>` : it ? 'ya la ha jugado' : 'sin jugar';
        return { m, it, q, li: `<li class="${m.yo ? 'yo' : ''}"><span>${esc(m.apodo)}${m.yo ? ' (tú)' : ''}</span><span>${est}</span></li>` };
      }).sort((a, b) => (b.q ? b.q.total : -1) - (a.q ? a.q.total : -1) || (!!b.it - !!a.it));
      const [y, mm, d] = FECHA.split('-').map(Number);
      cuerpo = `${grupos.length > 1 ? `<div class="am-tabs">${grupos.map(g => `<button data-c="${esc(g.codigo)}" aria-pressed="${g.codigo === elegido}">${esc(g.nombre)}</button>`).join('')}</div>` : ''}
        <div><b>${esc(v.nombre)}</b> · mano del ${d}/${mm}</div>
        <ol class="am-lista">${filas.map(f => f.li).join('')}</ol>
        ${tu ? (window.MusVerAmigos ? '<button class="am-b lleno" id="am-ver-mano">Ver qué hicieron</button>' : '') : '<p><small>Juega la mano para ver qué hicieron los demás.</small></p>'}
        <div class="am-cod">Invita con el código <b>${esc(v.codigo)}</b><br><small>o manda el enlace de invitación</small></div>
        <button class="am-b lleno" id="am-inv">${ICONO} Invitar amigos</button>
        <div class="am-sec">Otros grupos</div>
        <div class="am-fila"><button class="am-b" id="am-crear">Crear otro</button><button class="am-b" id="am-unir">Unirme a otro</button></div>`;
    }
    panel.innerHTML = cuerpo;
    const $ = id => panel.querySelector('#' + id);
    if ($('am-ver-mano')) $('am-ver-mano').onclick = () => { cerrar(); window.MusVerAmigos(); };
    if ($('am-crear')) $('am-crear').onclick = () => pintarPanel('crear');
    if ($('am-unir')) $('am-unir').onclick = () => pintarPanel('unirme');
    if ($('am-volver')) $('am-volver').onclick = () => pintarPanel();
    if ($('am-inv')) $('am-inv').onclick = e => copiarInvitacion(estado.v.codigo, estado.v.nombre, e.currentTarget);
    panel.querySelectorAll('.am-tabs button').forEach(b => b.onclick = () => { elegido = b.dataset.c; estado = null; pintarPanel(); cargar().catch(e => pintarPanel(null, e.message)); });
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
    refrescar: () => cargar().catch(() => {}),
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
    cargar().catch(() => {});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
})();
