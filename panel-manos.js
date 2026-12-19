// Pestañas «Manos» y «Estadísticas» del menú ☰ (menu.js): la lista de manos ya publicadas
// (fecha y título) y tu racha. La lista la da src/worker.js en /content/hands/lista.json, que nunca
// incluye manos futuras ni borradores. Se usa en play/plantilla.html y en 404.html.
(function () {
  const M = window.MusMenu;
  if (!M) return;
  const css = `
.pm-lista{list-style:none;margin:0;padding:6px 10px}
.pm-lista a{display:block;padding:10px 12px;border-radius:10px;text-decoration:none;color:inherit;border:1px solid transparent;transition:background .15s,border-color .15s}
.pm-lista a:hover,.pm-lista a:focus-visible{background:rgba(217,166,64,.1);border-color:rgba(217,166,64,.25);outline:none}
.pm-lista a[aria-current="page"]{background:rgba(217,166,64,.16);border-color:rgba(217,166,64,.55)}
.pm-f{display:block;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#c9bfa9}
.pm-t{display:block;font-family:"Alegreya SC",Georgia,serif;font-size:17px;line-height:1.2;color:#f6efdf;margin-top:2px}
.pm-lista a[aria-current="page"] .pm-t{color:#d9a640}
.pm-t .pm-ok.libro{background:linear-gradient(145deg,#f3d57a,#c9962b);color:#3a2a06;box-shadow:0 0 0 1px #f3d57a55}
.pm-t .pm-ok{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:8px;border-radius:50%;background:#3f8f4e;color:#fff;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif;font-size:11px;font-weight:800;vertical-align:2px}
.pm-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 16px}
.pm-stats div{padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06)}
.pm-stats div.racha{grid-column:1/-1;background:rgba(217,166,64,.16)}
.pm-stats b{display:block;font-family:"Alegreya SC",Georgia,serif;font-size:26px;line-height:1.1;color:#d9a640}
.pm-stats span{font-size:13px;color:#c9bfa9}
.pm-nota{padding:4px 20px 12px;font-size:13px;line-height:1.45;color:#c9bfa9}
.pm-vacio{padding:16px 20px;color:#c9bfa9;font-size:15px}
`;
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaBonita = f => { const [y, m, d] = f.split('-').map(Number); const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); return `${DIAS[w]} ${d} ${MESES[m - 1]} ${y}`; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const aqui = (location.pathname.match(/\d{4}-\d{2}-\d{2}/) || [''])[0];

  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function montar(manos) {
    const lista = M.seccion('manos'), stats = M.seccion('stats');
    if (!manos.length) { lista.innerHTML = stats.innerHTML = '<p class="pm-vacio">Todavía no hay manos publicadas.</p>'; return; }
    // Manos que ya has jugado en este navegador (estadisticas.js), con ✓ (dorado si fue de libro)
    const S = window.MusStats, mias = S ? S.todas() : {};
    lista.innerHTML = `<ul class="pm-lista">${manos.map(m => `<li><a href="/play/${m.fecha}/"${m.fecha === aqui ? ' aria-current="page"' : ''}><span class="pm-f">${fechaBonita(m.fecha)}</span><span class="pm-t">${esc(m.titulo || 'Mano del día')}${mias[m.fecha] ? (q => `<span class="pm-ok${q.teorica ? ' libro' : ''}" title="Ya la has jugado: ${q.total} puntos${q.teorica ? ' · jugada de libro' : ''}" aria-label="${q.teorica ? 'jugada de libro' : 'jugada'}">✓</span>`)(S.puntos(m.fecha, mias[m.fecha])) : ''}</span></a></li>`).join('')}</ul>`;
    // Al abrir, la mano que estás viendo queda centrada en la lista
    M.alMostrar('manos', () => {
      const a = lista.querySelector('[aria-current]');
      if (a) lista.scrollTop = a.offsetTop - lista.clientHeight / 2 + a.offsetHeight / 2;
    });
    if (M.abierta('manos')) M.abrir('manos');
    // Estadísticas: se calculan al abrir la pestaña, por si acabas de jugar la mano
    M.alMostrar('stats', () => {
      if (!S) { stats.innerHTML = '<p class="pm-vacio">No hay estadísticas en este navegador.</p>'; return; }
      const r = S.resumen(manos.map(m => m.fecha)), pc = r.jugadas ? Math.round(100 * r.teoricas / r.jugadas) : 0;
      stats.innerHTML = r.jugadas ? `<div class="pm-stats">
        <div class="racha"><b>${r.racha}</b><span>${r.racha === 1 ? 'día' : 'días'} de racha</span></div>
        <div><b>${r.mejor}</b><span>Mejor racha</span></div>
        <div><b>${r.jugadas}</b><span>${r.jugadas === 1 ? 'Mano jugada' : 'Manos jugadas'}</span></div>
        <div><b>${r.objetivos}</b><span>Objetivos conseguidos</span></div>
        <div><b>${r.teoricas}</b><span>De libro (${pc} %)</span></div>
        <div class="racha"><b>${r.media}</b><span>Puntos de media</span></div>
      </div><p class="pm-nota">Solo cuenta tu primer intento de cada mano. Se guarda en este navegador.</p>`
        : '<p class="pm-vacio">Cuando juegues tu primera mano verás aquí tu racha y tus puntos.</p>';
    });
  }

  fetch('/content/hands/lista.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(l => montar(Array.isArray(l) ? l : [])).catch(() => {});
})();
