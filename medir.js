// Seguimiento de la web (Santi, 19-12-2026): apunta visitas y partidas para el panel /panel.
// Sin cookies. Para contar personas distintas (Santi, 19-12) cada navegador guarda un número aleatorio
// en localStorage ("musdiario.anon"). No es el de los grupos ni lleva nada tuyo: solo dice «es el mismo
// navegador que ayer». También se lee cuántas manos llevas jugadas y, si este navegador es el de Santi
// (abrió el panel), no se apunta nada.
// Uso: MusMedir.evento('fin', { gana: true, ... }, '2026-12-19')
(function () {
  let apagado = false;
  try { apagado = localStorage.getItem('musdiario.noContar') === '1'; } catch (e) {}

  // Identificador anónimo del navegador (32 cifras hexadecimales al azar). Sin localStorage, ninguno.
  function anon() {
    try {
      let a = localStorage.getItem('musdiario.anon');
      if (!/^[0-9a-f]{32}$/.test(a || '')) { a = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem('musdiario.anon', a); }
      return a;
    } catch (e) { return ''; }
  }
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
    const cuerpo = JSON.stringify({ tipo, anon: anon(), mano: mano || manoDeLaUrl(), origen: tipo === 'visita' ? origen() : '', datos: { previas: previas(), ...(datos || {}) } });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/evento', new Blob([cuerpo], { type: 'application/json' }))) return;
    } catch (e) {}
    fetch('/api/evento', { method: 'POST', body: cuerpo, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
  }

  window.MusMedir = { evento };
  evento('visita');
})();
