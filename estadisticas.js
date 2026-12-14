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

  // Puntuación A (elegida por Santi, 14-12-2026), de 0 a 100 por mano y calculada siempre desde lo guardado:
  //   hasta 70 por los pasos del plan acertados («También vale» cuenta), 20 si ganáis la mano, 10 si la juegas el día que sale.
  function puntos(fecha, m) {
    if (!m) return null;
    const plan = m.pasos ? Math.round(70 * (m.aciertos || 0) / m.pasos) : (m.teorica ? 70 : 0);
    const gana = m.gana ? 20 : 0, dia = m.dia === fecha ? 10 : 0;
    return { total: plan + gana + dia, plan, gana, dia };
  }

  // publicadas: fechas de las manos que ya se pueden ver (de /content/hands/lista.json). Sin lista, las que has jugado.
  function resumen(publicadas) {
    const manos = leer().manos, hoy = hoyMadrid();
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
    const ganadas = fechas.filter(f => manos[f].gana).length;
    const media = jugadas ? Math.round(fechas.reduce((a, f) => a + puntos(f, manos[f]).total, 0) / jugadas) : 0;
    return { jugadas, teoricas, ganadas, media, racha, mejor: Math.max(mejor, racha), hoy, jugadaHoy: !!manos[hoy] };
  }

  window.MusStats = { hoyMadrid, intento, guardar, resumen, puntos, todas: () => leer().manos };
})();
