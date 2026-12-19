// Seguimiento de la web (Santi, 19-12-2026): apunta visitas y partidas para el panel /panel.
// Sin cookies ni identificadores en el navegador: el Worker (src/metricas.js) solo guarda un resumen
// que cambia cada día. Lo único que se lee de aquí es cuántas manos llevas jugadas (para saber si
// eres nuevo) y, si este navegador es el de Santi (abrió el panel), no se apunta nada.
// Uso: MusMedir.evento('fin', { gana: true, ... }, '2026-12-19')
(function () {
  let apagado = false;
  try { apagado = localStorage.getItem('musdiario.noContar') === '1'; } catch (e) {}

  const manoDeLaUrl = () => (location.pathname.match(/\/play\/(\d{4}-\d{2}-\d{2})/) || [])[1] || null;
  function previas() {
    try { const d = JSON.parse(localStorage.getItem('musdiario.v1')); return d && d.manos ? Object.keys(d.manos).length : 0; } catch (e) { return 0; }
  }
  // De dónde viene: otra web (solo su dominio) o un enlace de invitación a un grupo
  function origen() {
    if (/[?&]grupo=/.test(location.search)) return 'invitacion';
    try { const h = document.referrer && new URL(document.referrer).hostname; return h && h !== location.hostname ? h.replace(/^www\./, '') : ''; } catch (e) { return ''; }
  }

  function evento(tipo, datos, mano) {
    if (apagado) return;
    const cuerpo = JSON.stringify({ tipo, mano: mano || manoDeLaUrl(), origen: tipo === 'visita' ? origen() : '', datos: { previas: previas(), ...(datos || {}) } });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/evento', new Blob([cuerpo], { type: 'application/json' }))) return;
    } catch (e) {}
    fetch('/api/evento', { method: 'POST', body: cuerpo, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
  }

  window.MusMedir = { evento };
  evento('visita');
})();
