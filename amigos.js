// Amigos: pestaña fija en el borde derecho (recuadro dorado y letras blancas, como pidió Santi)
// con tus grupos, quién ha jugado ya la mano del día y la invitación. También atiende el enlace de
// invitación /play/AAAA-MM-DD/?grupo=MUS-XXXXX. La mesa (play/plantilla.html) usa window.MusAmigos para
// la presentación y el final de la mano. Necesita estadisticas.js (MusStats). Datos: src/grupos.js.
// Sin spoilers: los puntos de los demás solo salen si tú ya has jugado esa mano.
(function () {
  const ST = window.MusStats;
  if (!ST) return;
  const css = `
.am-tab{margin:0;font:inherit;min-height:0;position:fixed;z-index:40;right:0;top:calc(50% - 80px);width:30px;height:160px;padding:0;border:2px solid #d9a640;border-right:0;border-radius:12px 0 0 12px;
  background:linear-gradient(270deg,rgba(20,13,9,.92),rgba(40,28,18,.92));color:#f6efdf;cursor:pointer;box-shadow:0 0 12px rgba(217,166,64,.4),-3px 0 14px rgba(0,0,0,.45);
  display:flex;align-items:center;justify-content:center;transition:background .2s,color .2s}
.am-tab:hover,.am-tab:focus-visible{background:#d9a640;color:#24170f;box-shadow:0 0 18px rgba(217,166,64,.6)}
.am-tab span{writing-mode:vertical-rl;font-family:"Alegreya SC",Georgia,serif;font-weight:700;font-size:14px;letter-spacing:.14em;white-space:nowrap}
.am-tab .am-n{position:absolute;top:-10px;left:-10px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#c0392b;color:#fff;font:800 12px/22px "Alegreya Sans",system-ui,sans-serif;text-align:center;writing-mode:horizontal-tb}
@media (max-width:700px){.am-tab{top:calc(42% - 55px);width:20px;height:110px;border-radius:9px 0 0 9px}.am-tab span{font-size:10px;letter-spacing:.1em}}
.am-velo{position:fixed;inset:0;z-index:41;background:rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .25s}
.am-panel{position:fixed;z-index:42;top:0;right:0;bottom:0;width:min(340px,88vw);transform:translateX(102%);transition:transform .3s cubic-bezier(.2,.8,.2,1);
  background:linear-gradient(160deg,rgba(34,24,17,.97),rgba(16,11,8,.98));border-left:1px solid rgba(246,239,223,.25);box-shadow:-8px 0 40px rgba(0,0,0,.5);color:#f6efdf;text-align:left;
  display:flex;flex-direction:column;gap:12px;overflow-y:auto;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:15px;
  padding:max(18px,env(safe-area-inset-top,0px)) 18px max(14px,env(safe-area-inset-bottom,0px))}
.am-abierto .am-panel{transform:none} .am-abierto .am-velo{opacity:1;pointer-events:auto} .am-abierto .am-tab{opacity:0;pointer-events:none}
.am-cab{display:flex;align-items:center;justify-content:space-between}
.am-cab h2{margin:0;font-family:"Alegreya SC",Georgia,serif;font-weight:700;font-size:22px;color:#f6efdf}
.am-cerrar{flex:none;padding:0;margin:0;display:grid;place-items:center;font-family:inherit;width:30px;height:30px;border-radius:50%;border:1px solid rgba(246,239,223,.4);background:transparent;color:#f6efdf;font-size:18px;cursor:pointer}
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
@media (prefers-reduced-motion:reduce){.am-panel,.am-velo,.am-tab{transition:none}}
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

  let raiz, tab, panel;
  const abierto = () => raiz && raiz.classList.contains('am-abierto');
  function montar() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    raiz = document.createElement('div'); raiz.className = 'am';
    raiz.innerHTML = `<button class="am-tab" type="button" aria-controls="am-panel" aria-expanded="false" title="Amigos"><span>Amigos</span></button>
<div class="am-velo"></div><aside class="am-panel" id="am-panel" aria-label="Amigos" inert></aside>`;
    document.body.appendChild(raiz);
    tab = raiz.querySelector('.am-tab'); panel = raiz.querySelector('.am-panel');
    tab.onclick = () => abrir();
    raiz.querySelector('.am-velo').onclick = () => cerrar();
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) cerrar(); });
  }
  function pintarTab() {
    if (!tab) return;
    const n = estado && estado.v ? hoy(estado.v).jugaron.length : 0;
    tab.querySelector('.am-n') && tab.querySelector('.am-n').remove();
    if (n) tab.insertAdjacentHTML('beforeend', `<b class="am-n" aria-label="${n} ya han jugado">${n}</b>`);
  }
  function abrir(modo) {
    raiz.classList.add('am-abierto'); tab.setAttribute('aria-expanded', 'true'); panel.removeAttribute('inert');
    pintarPanel(modo);
    if (!estado) cargar().catch(e => pintarPanel(null, e.message));
  }
  function cerrar() { raiz.classList.remove('am-abierto'); tab.setAttribute('aria-expanded', 'false'); panel.setAttribute('inert', ''); tab.focus({ preventScroll: true }); }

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
    const cab = '<div class="am-cab"><h2>Amigos</h2><button class="am-cerrar" type="button" aria-label="Cerrar">×</button></div>';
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
    panel.innerHTML = cab + cuerpo;
    panel.querySelector('.am-cerrar').onclick = cerrar;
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
