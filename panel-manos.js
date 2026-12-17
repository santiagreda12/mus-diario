// Panel de manos: una pestaña discreta en el borde izquierdo que despliega la lista de manos ya
// publicadas (fecha y título). La lista la da src/worker.js en /content/hands/lista.json, que nunca
// incluye manos futuras ni borradores. Se usa en play/plantilla.html y en 404.html.
(function () {
  const css = `
.pm-tab{margin:0;font:inherit;min-height:0;position:fixed;z-index:40;left:0;top:calc(50% - 80px);width:30px;height:160px;padding:0;border:2px solid #d9a640;border-left:0;border-radius:0 12px 12px 0;
  background:linear-gradient(90deg,rgba(20,13,9,.92),rgba(40,28,18,.92));color:#fff;cursor:pointer;box-shadow:0 0 12px rgba(217,166,64,.4),3px 0 14px rgba(0,0,0,.45);
  display:flex;align-items:center;justify-content:center;transition:background .2s,color .2s,box-shadow .2s}
.pm-tab:hover,.pm-tab:focus-visible{background:#d9a640;color:#24170f;box-shadow:0 0 18px rgba(217,166,64,.6)}
.pm-tab span{writing-mode:vertical-rl;transform:rotate(180deg);font-family:"Alegreya SC",Georgia,serif;font-weight:700;font-size:14px;letter-spacing:.14em;white-space:nowrap}
@media (max-width:700px){.pm-tab{top:calc(42% - 55px);width:20px;height:110px;border-radius:0 9px 9px 0}.pm-tab span{font-size:10px;letter-spacing:.1em}}
.pm-tab:focus-visible{outline:2px solid #d9a640;outline-offset:2px}
.pm-velo{position:fixed;inset:0;z-index:41;background:rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .25s}
.pm-panel{position:fixed;z-index:42;top:0;left:0;bottom:0;width:min(320px,86vw);transform:translateX(-102%);transition:transform .3s cubic-bezier(.2,.8,.2,1);
  background:linear-gradient(160deg,rgba(34,24,17,.94),rgba(16,11,8,.96));backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  border-right:1px solid rgba(217,166,64,.3);box-shadow:8px 0 40px rgba(0,0,0,.5);color:#f6efdf;text-align:left;display:flex;flex-direction:column;
  padding:max(18px,env(safe-area-inset-top,0px)) 0 max(14px,env(safe-area-inset-bottom,0px)) env(safe-area-inset-left,0px)}
.pm-abierto .pm-panel{transform:none}
.pm-abierto .pm-velo{opacity:1;pointer-events:auto}
.pm-abierto .pm-tab{opacity:0;pointer-events:none}
.pm-cab{display:flex;align-items:center;justify-content:space-between;padding:0 16px 12px 20px;border-bottom:1px solid rgba(217,166,64,.18)}
.pm-cab h2{margin:0;font-family:"Alegreya SC",Georgia,serif;font-weight:700;font-size:20px;color:#fff;letter-spacing:.03em}
.pm-cerrar{flex:none;padding:0;margin:0;display:grid;place-items:center;font-family:inherit;font-weight:400;width:30px;height:30px;border-radius:50%;border:1px solid rgba(217,166,64,.4);background:transparent;color:#d9a640;font-size:18px;line-height:1;cursor:pointer}
.pm-cerrar:hover{background:#d9a640;color:#24170f}
.pm-lista{position:relative;list-style:none;margin:0;padding:8px 10px;overflow-y:auto;flex:1;scrollbar-width:thin;scrollbar-color:rgba(217,166,64,.35) transparent}
.pm-lista a{display:block;padding:10px 12px;border-radius:10px;text-decoration:none;color:inherit;border:1px solid transparent;transition:background .15s,border-color .15s}
.pm-lista a:hover,.pm-lista a:focus-visible{background:rgba(217,166,64,.1);border-color:rgba(217,166,64,.25);outline:none}
.pm-lista a[aria-current="page"]{background:rgba(217,166,64,.16);border-color:rgba(217,166,64,.55)}
.pm-f{display:block;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#c9bfa9}
.pm-t{display:block;font-family:"Alegreya SC",Georgia,serif;font-size:17px;line-height:1.2;color:#f6efdf;margin-top:2px}
.pm-lista a[aria-current="page"] .pm-t{color:#d9a640}
.pm-t .pm-ok.libro{background:linear-gradient(145deg,#f3d57a,#c9962b);color:#3a2a06;box-shadow:0 0 0 1px #f3d57a55}
.pm-t .pm-ok{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:8px;border-radius:50%;background:#3f8f4e;color:#fff;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:11px;font-weight:800;vertical-align:2px}
.pm-racha{padding:10px 20px;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:14px;color:#c9bfa9;border-bottom:1px solid rgba(217,166,64,.18)}
.pm-racha b{color:#d9a640;font-size:16px}
.pm-vacio{padding:16px 20px;color:#c9bfa9;font-size:15px}
@media (prefers-reduced-motion:reduce){.pm-panel,.pm-velo,.pm-tab{transition:none}}
`;
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaBonita = f => { const [y, m, d] = f.split('-').map(Number); const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); return `${DIAS[w]} ${d} ${MESES[m - 1]} ${y}`; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const aqui = (location.pathname.match(/\d{4}-\d{2}-\d{2}/) || [''])[0];

  function montar(manos) {
    if (!manos.length) return;
    // Manos que ya has jugado en este navegador (estadisticas.js) y tu racha
    const S = window.MusStats, mias = S ? S.todas() : {}, r = S ? S.resumen(manos.map(m => m.fecha)) : null;
    const racha = r && r.jugadas ? `<div class="pm-racha">Racha: <b>${r.racha}</b> ${r.racha === 1 ? 'día' : 'días'} · mejor: ${r.mejor}<br>Jugadas: ${r.jugadas} · objetivos: ${r.objetivos} · de libro: ${r.teoricas} · media: ${r.media} pts</div>` : '';
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const raiz = document.createElement('div'); raiz.className = 'pm';
    raiz.innerHTML = `
<button class="pm-tab" type="button" aria-controls="pm-panel" aria-expanded="false" title="Más manos"><span>Más manos</span></button>
<div class="pm-velo"></div>
<nav class="pm-panel" id="pm-panel" aria-label="Más manos" inert>
  <div class="pm-cab"><h2>Más manos</h2><button class="pm-cerrar" type="button" aria-label="Cerrar">×</button></div>${racha}
  <ul class="pm-lista">${manos.map(m => `<li><a href="/play/${m.fecha}/"${m.fecha === aqui ? ' aria-current="page"' : ''}><span class="pm-f">${fechaBonita(m.fecha)}</span><span class="pm-t">${esc(m.titulo || 'Mano del día')}${mias[m.fecha] ? (q => `<span class="pm-ok${q.teorica ? ' libro' : ''}" title="Ya la has jugado: ${q.total} puntos${q.teorica ? ' · jugada de libro' : ''}" aria-label="${q.teorica ? 'jugada de libro' : 'jugada'}">✓</span>`)(S.puntos(m.fecha, mias[m.fecha])) : ''}</span></a></li>`).join('')}</ul>
</nav>`;
    document.body.appendChild(raiz);
    const tab = raiz.querySelector('.pm-tab'), panel = raiz.querySelector('.pm-panel');
    const abrir = si => {
      raiz.classList.toggle('pm-abierto', si);
      tab.setAttribute('aria-expanded', si);
      panel.toggleAttribute('inert', !si);
      if (si) {
        const a = panel.querySelector('[aria-current]') || panel.querySelector('a'), ul = panel.querySelector('.pm-lista');
        ul.scrollTop = a.offsetTop - ul.clientHeight / 2 + a.offsetHeight / 2;
        a.focus({ preventScroll: true });
      }
      else tab.focus({ preventScroll: true });
    };
    tab.onclick = () => abrir(true);
    raiz.querySelector('.pm-cerrar').onclick = () => abrir(false);
    raiz.querySelector('.pm-velo').onclick = () => abrir(false);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && raiz.classList.contains('pm-abierto')) abrir(false); });
  }

  fetch('/content/hands/lista.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(l => montar(Array.isArray(l) ? l : [])).catch(() => {});
})();
