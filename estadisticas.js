// Estadísticas personales, guardadas solo en este navegador (localStorage, clave "musdiario.v1").
// De cada mano se guarda únicamente el PRIMER intento: lo que elegiste, cómo acabó y si seguiste la teórica.
// La racha cuenta las manos publicadas seguidas que tienes jugadas (decisión de Santi: se recupera si vuelves
// y juegas las que te faltaron, aunque sea otro día). Los días sin mano no la rompen y la de hoy, mientras
// no la juegues, tampoco.
// Lo usan play/plantilla.html (guardar y enseñar el primer intento) y panel-manos.js (✓ y racha).
(function () {
  const CLAVE = 'musdiario.v1';
  const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  function leer() {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE));
      if (d && typeof d === 'object' && d.manos && typeof d.manos === 'object') return d;
    } catch (e) {}
    return { v: 1, manos: {} };
  }
  function escribir(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; } catch (e) { return false; } }

  // Primer intento de una mano (o null si no la has jugado en este navegador)
  const intento = fecha => leer().manos[fecha] || null;

  // Guarda el intento solo si es el primero. Devuelve el primer intento que queda guardado.
  function guardar(fecha, datos) {
    const d = leer();
    if (d.manos[fecha]) return d.manos[fecha];
    d.manos[fecha] = { dia: hoyMadrid(), cuando: new Date().toISOString(), ...datos };
    escribir(d);
    return d.manos[fecha];
  }

  // Vuelve a contar un intento ya guardado (mismo intento, otra forma de contar). No cambia lo que hiciste.
  function recontar(fecha, cambios) {
    const d = leer();
    if (!d.manos[fecha]) return null;
    d.manos[fecha] = { ...d.manos[fecha], ...cambios };
    escribir(d);
    return d.manos[fecha];
  }

  // Puntuación por objetivo (Santi, 17-12-2026), de 0 a 100 por mano y calculada siempre desde lo guardado:
  //   80 por conseguir el objetivo de la mano (campo "objetivo" del JSON; si tiene varias partes, se reparten: 40 + 40),
  //   10 por sacar al menos las piedras que pide la mano (por defecto, más que el rival) y 10 por jugarla el día que sale.
  //   Seguir la jugada teórica entera no suma: es una insignia (✓ dorado).
  //   obj: {ok, de} partes conseguidas · pz: piedras conseguidas. Los intentos sin contar aún así (cuenta < 3) se
  //   aproximan con los lances del plan hasta que la web los vuelve a contar.
  function puntos(fecha, m) {
    if (!m) return null;
    const o = m.obj && m.obj.de ? m.obj : m.pasos ? { ok: m.aciertos || 0, de: m.pasos } : { ok: m.teorica ? 1 : 0, de: 1 };
    const objetivo = Math.round(80 * Math.min(o.ok, o.de) / o.de);
    const piedras = (m.pz != null ? m.pz : m.desde && m.us != null ? (m.us - m.desde.us) > (m.them - m.desde.them) : !!m.gana) ? 10 : 0;
    const dia = m.dia === fecha ? 10 : 0;
    return { total: objetivo + piedras + dia, objetivo, piedras, dia, conseguido: o.ok >= o.de, partes: o, teorica: !!m.teorica };
  }

  // publicadas: fechas de las manos que ya se pueden ver (de /content/hands/lista.json). Sin lista, las que has jugado.
  // manos (opcional): las de otro jugador (grupos); por defecto, las tuyas
  function resumen(publicadas, otras) {
    const manos = otras || leer().manos, hoy = hoyMadrid();
    const fechas = Object.keys(manos);
    const pub = [...new Set((publicadas && publicadas.length ? publicadas : fechas))].filter(f => f <= hoy).sort();
    const jugada = f => !!manos[f];   // jugada, el día que sea (también si la recuperas después)
    // Racha actual: desde la última mano publicada hacia atrás (la de hoy sin jugar no corta)
    let racha = 0, i = pub.length - 1;
    if (i >= 0 && pub[i] === hoy && !jugada(hoy)) i--;
    for (; i >= 0 && jugada(pub[i]); i--) racha++;
    // Mejor racha
    let mejor = 0, run = 0;
    pub.forEach(f => { run = jugada(f) ? run + 1 : 0; mejor = Math.max(mejor, run); });
    const jugadas = fechas.length;
    const teoricas = fechas.filter(f => manos[f].teorica).length;
    const objetivos = fechas.filter(f => puntos(f, manos[f]).conseguido).length;
    const ganadas = fechas.filter(f => manos[f].gana).length;
    const media = jugadas ? Math.round(fechas.reduce((a, f) => a + puntos(f, manos[f]).total, 0) / jugadas) : 0;
    return { jugadas, teoricas, objetivos, ganadas, media, racha, mejor: Math.max(mejor, racha), hoy, jugadaHoy: !!manos[hoy] };
  }

  // Grupos de amigos (src/grupos.js). Tu id y token aleatorios se crean la primera vez que creas o te unes a un grupo.
  const CLAVE_YO = 'musdiario.yo';
  const aleatorio = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
  function yo(crear) {
    try {
      const y = JSON.parse(localStorage.getItem(CLAVE_YO));
      if (y && y.id && y.token) return y;
    } catch (e) {}
    if (!crear) return null;
    const y = { id: aleatorio(24), token: aleatorio(40) };
    try { localStorage.setItem(CLAVE_YO, JSON.stringify(y)); } catch (e) {}
    return y;
  }
  const apodo = a => { try { if (a != null) localStorage.setItem('musdiario.apodo', a); return localStorage.getItem('musdiario.apodo') || ''; } catch (e) { return a || ''; } };
  async function api(accion, datos, crear) {
    const y = yo(crear);
    if (!y) throw new Error('Sin grupo');
    const r = await fetch('/api/grupos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...datos, accion, id: y.id, token: y.token }) });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error((j && j.error) || 'No se ha podido conectar');
    return j;
  }

  window.MusStats = { yo, api, apodo, hoyMadrid, intento, guardar, recontar, resumen, puntos, todas: () => leer().manos };
})();
