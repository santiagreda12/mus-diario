// Menú ☰ (Santi, 19-12): un solo botón redondo arriba a la izquierda que abre un panel lateral con
// tres pestañas: Manos (panel-manos.js), Amigos (amigos.js) y Estadísticas (panel-manos.js).
// Sustituye a las pestañas fijas de los bordes. Cada script pide su hueco con MusMenu.seccion(id).
// Al pie, el tutorial (/aprender/) y la política de privacidad.
// Se usa en play/plantilla.html, en aprender/ y en 404.html; tiene que cargarse antes que amigos.js y panel-manos.js.
(function () {
  const css = `
.mm-boton{flex:none;margin:0;padding:0;min-height:0;width:48px;height:48px;align-self:center;border-radius:50%;border:1px solid rgba(217,166,64,.5);background:rgba(10,6,4,.45);color:#d9a640;
  display:grid;place-items:center;cursor:pointer;position:relative;transition:background .2s,color .2s;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.mm-boton:hover,.mm-boton:focus-visible{background:#d9a640;color:#24170f}
.mm-boton:focus-visible{outline:2px solid #d9a640;outline-offset:2px}
.mm-boton svg{width:24px;height:24px}
.mm-boton.suelto{position:fixed;z-index:40;top:max(14px,env(safe-area-inset-top,0px));left:max(14px,env(safe-area-inset-left,0px))}
.mm-n{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#c0392b;color:#fff;font:800 11px/18px "Alegreya Sans",system-ui,sans-serif;text-align:center}
@media (max-width:700px){.mm-boton{width:40px;height:40px}.mm-boton svg{width:20px;height:20px}}
.mm-velo{position:fixed;inset:0;z-index:41;background:rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .25s}
.mm-panel{position:fixed;z-index:42;top:0;left:0;bottom:0;width:min(340px,88vw);transform:translateX(-102%);transition:transform .3s cubic-bezier(.2,.8,.2,1);
  background:linear-gradient(160deg,rgba(34,24,17,.96),rgba(16,11,8,.98));-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
  border-right:1px solid rgba(217,166,64,.3);box-shadow:8px 0 40px rgba(0,0,0,.5);color:#f6efdf;text-align:left;display:flex;flex-direction:column;
  font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:15px;
  padding:max(18px,env(safe-area-inset-top,0px)) 0 max(14px,env(safe-area-inset-bottom,0px)) env(safe-area-inset-left,0px)}
.mm-abierto .mm-panel{transform:none}
.mm-abierto .mm-velo{opacity:1;pointer-events:auto}
.mm-cab{display:flex;align-items:center;justify-content:space-between;padding:0 16px 0 20px}
.mm-cab h2{margin:0;font-family:"Alegreya SC",Georgia,serif;font-weight:700;font-size:21px;color:#fff;letter-spacing:.03em}
.mm-cerrar{flex:none;padding:0;margin:0;min-height:0;display:grid;place-items:center;font-family:inherit;font-weight:400;width:30px;height:30px;border-radius:50%;border:1px solid rgba(217,166,64,.4);background:transparent;color:#d9a640;font-size:18px;line-height:1;cursor:pointer}
.mm-cerrar:hover{background:#d9a640;color:#24170f}
.mm-seg{display:flex;gap:4px;margin:14px 16px 6px;padding:4px;border-radius:999px;background:rgba(255,255,255,.06)}
.mm-seg button{flex:1;margin:0;min-height:0;padding:7px 4px;border:0;border-radius:999px;background:transparent;color:#c9bfa9;font:700 14px "Alegreya Sans","Segoe UI",system-ui,sans-serif;cursor:pointer;position:relative}
.mm-seg button[aria-pressed="true"]{background:#d9a640;color:#24170f}
.mm-seg button:focus-visible{outline:2px solid #d9a640;outline-offset:1px}
.mm-seg .mm-n{top:-4px;right:2px}
.mm-sec{position:relative;flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(217,166,64,.35) transparent}
.mm-sec[hidden]{display:none}
.mm-pie{flex:none;padding:10px 20px 0;font-size:13px}
.mm-pie a{color:#c9bfa9}
.mm-pie .mm-aprende{display:block;margin:0 0 12px;padding:10px 14px;border-radius:10px;border:1px solid rgba(217,166,64,.55);color:#d9a640;font-size:16px;font-weight:700;text-align:center;text-decoration:none}
.mm-pie .mm-aprende:hover{background:#d9a640;color:#24170f}
.mm-pie a:hover{color:#d9a640}
@media (prefers-reduced-motion:reduce){.mm-panel,.mm-velo{transition:none}}
`;
  const SECCIONES = [['manos', 'Manos'], ['amigos', 'Amigos'], ['stats', 'Estadísticas']];
  const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = 'mm-boton'; boton.innerHTML = ICONO;
  boton.setAttribute('aria-label', 'Menú: más manos, amigos y estadísticas'); boton.title = 'Más manos, amigos y estadísticas';
  boton.setAttribute('aria-controls', 'mm-panel'); boton.setAttribute('aria-expanded', 'false');
  const cab = document.querySelector('header.top');
  if (cab) cab.prepend(boton); else { boton.classList.add('suelto'); document.body.appendChild(boton); }

  const raiz = document.createElement('div'); raiz.className = 'mm';
  raiz.innerHTML = `<div class="mm-velo"></div>
<nav class="mm-panel" id="mm-panel" aria-label="Menú" inert>
  <div class="mm-cab"><h2>Mus Diario</h2><button class="mm-cerrar" type="button" aria-label="Cerrar">×</button></div>
  <div class="mm-seg">${SECCIONES.map(([id, t]) => `<button type="button" data-s="${id}" aria-pressed="false">${t}</button>`).join('')}</div>
  ${SECCIONES.map(([id, t]) => `<section class="mm-sec" data-s="${id}" aria-label="${t}" hidden></section>`).join('')}
  <div class="mm-pie"><a class="mm-aprende" href="/aprender/">Aprende a jugar al mus</a><a href="/privacidad/">Política de privacidad</a></div>
</nav>`;
  document.body.appendChild(raiz);
  const panel = raiz.querySelector('.mm-panel');
  const oyentes = {};
  let actual = 'manos';

  function mostrar(id) {
    actual = id;
    raiz.querySelectorAll('.mm-seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === id));
    raiz.querySelectorAll('.mm-sec').forEach(s => { s.hidden = s.dataset.s !== id; });
    (oyentes[id] || []).forEach(f => { try { f(); } catch (e) { console.error(e); } });
  }
  function abrir(id) {
    mostrar(id || actual);
    raiz.classList.add('mm-abierto'); boton.setAttribute('aria-expanded', 'true'); panel.removeAttribute('inert');
    const b = raiz.querySelector(`.mm-seg button[data-s="${actual}"]`); if (b) b.focus({ preventScroll: true });
  }
  function cerrar() {
    if (!abierta()) return;
    raiz.classList.remove('mm-abierto'); boton.setAttribute('aria-expanded', 'false'); panel.setAttribute('inert', '');
    boton.focus({ preventScroll: true });
  }
  const abierta = id => raiz.classList.contains('mm-abierto') && (!id || id === actual);

  boton.onclick = () => abrir('manos');
  raiz.querySelector('.mm-cerrar').onclick = cerrar;
  raiz.querySelector('.mm-velo').onclick = cerrar;
  raiz.querySelectorAll('.mm-seg button').forEach(b => b.onclick = () => mostrar(b.dataset.s));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });

  // Globo rojo con un número en el botón ☰ y en la pestaña (amigos que ya han jugado hoy)
  function aviso(id, n) {
    const b = raiz.querySelector(`.mm-seg button[data-s="${id}"]`);
    [b, boton].forEach(el => { const v = el.querySelector('.mm-n'); if (v) v.remove(); });
    if (n) {
      b.insertAdjacentHTML('beforeend', `<b class="mm-n">${n}</b>`);
      boton.insertAdjacentHTML('beforeend', `<b class="mm-n" aria-label="${n} ${n === 1 ? 'amigo ha' : 'amigos han'} jugado hoy">${n}</b>`);
    }
  }

  window.MusMenu = {
    seccion: id => raiz.querySelector(`.mm-sec[data-s="${id}"]`),
    alMostrar: (id, f) => { (oyentes[id] = oyentes[id] || []).push(f); },
    abrir, cerrar, abierta, aviso,
  };
})();
