// Reglas del mus (8 reyes) para el tutorial de /aprender/. Funciones puras: las usa la página y también
// scripts/comprobar-tutorial.js, que comprueba que lo que dicen las lecciones es verdad.
// Asientos: 'yo' (abajo), 'der' (rival a tu derecha), 'com' (compañera, enfrente), 'izq' (rival a tu izquierda).
// Se habla en ese orden, hacia la derecha, empezando por el que es mano.
(function (raiz) {
  const ASIENTOS = ['yo', 'der', 'com', 'izq'];
  const EQUIPO = { yo: 'nos', com: 'nos', der: 'ellos', izq: 'ellos' };
  const LETRA = { 3: 'R', 2: 'A' };                                   // el 3 es un rey y el 2 es un as
  const FUERZA = { A: 0, 4: 1, 5: 2, 6: 3, 7: 4, S: 5, C: 6, R: 7 };
  const ORDEN_JUEGO = [31, 32, 40, 37, 36, 35, 34, 33];

  const letra = c => LETRA[c[0]] || c[0];
  const fuerza = c => FUERZA[letra(c)];
  const valor = c => ({ A: 1, S: 10, C: 10, R: 10 }[letra(c)] || +letra(c));
  const suma = m => m.reduce((a, c) => a + valor(c), 0);
  const deMayor = m => m.slice().sort((a, b) => fuerza(b) - fuerza(a));
  const deMenor = m => m.slice().sort((a, b) => fuerza(a) - fuerza(b));
  const ordenDesde = mano => { const i = ASIENTOS.indexOf(mano); return ASIENTOS.slice(i).concat(ASIENTOS.slice(0, i)); };

  // Pares: null, o { tipo, piedras, cartas (las que cuentan), clave (para comparar) }
  function pares(m) {
    const g = {};
    m.forEach(c => { (g[letra(c)] = g[letra(c)] || []).push(c); });
    const gs = Object.values(g).filter(x => x.length > 1).sort((a, b) => fuerza(b[0]) - fuerza(a[0]));
    if (!gs.length) return null;
    const f = x => fuerza(x[0]);
    if (gs[0].length === 4) return { tipo: 'Duples', piedras: 3, cartas: m.slice(), clave: [3, f(gs[0]), f(gs[0])] };
    if (gs.length === 2) return { tipo: 'Duples', piedras: 3, cartas: gs[0].concat(gs[1]), clave: [3, f(gs[0]), f(gs[1])] };
    if (gs[0].length === 3) return { tipo: 'Medias', piedras: 2, cartas: gs[0], clave: [2, f(gs[0]), 0] };
    return { tipo: 'Par', piedras: 1, cartas: gs[0], clave: [1, f(gs[0]), 0] };
  }
  // Juego: null si no llega a 31
  function juego(m) { const s = suma(m); return s < 31 ? null : { suma: s, piedras: s === 31 ? 3 : 2 }; }

  // Lista de números: la mayor gana. null = no juega ese lance
  function clave(lance, m) {
    if (lance === 'grande') return deMayor(m).map(fuerza);
    if (lance === 'chica') return deMenor(m).map(c => -fuerza(c));
    if (lance === 'pares') { const p = pares(m); return p && p.clave; }
    if (lance === 'juego') { const j = juego(m); return j && [-ORDEN_JUEGO.indexOf(j.suma)]; }
    return [suma(m)];                                                 // punto
  }
  const compara = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

  // Quién gana un lance (null si nadie lo juega). En caso de empate, el más cercano a la mano.
  function ganador(lance, manos, mano) {
    let quien = null, mejor = null;
    ordenDesde(mano).forEach(s => { const k = clave(lance, manos[s]); if (k && (!mejor || compara(k, mejor) > 0)) { mejor = k; quien = s; } });
    return quien;
  }

  // «de tus medias», «del par de tu compañera», «de los duples del rival»…
  function deQuien(s, que) {
    const plural = que === 'Medias' || que === 'Duples', q = que.toLowerCase();
    if (s === 'yo') return `de ${plural ? 'tus' : 'tu'} ${q}`;
    const art = que === 'Medias' ? 'de las' : que === 'Duples' ? 'de los' : 'del';
    return `${art} ${q} ${s === 'com' ? 'de tu compañera' : 'del rival'}`;
  }

  // Lo que cobra la pareja que se lleva el lance.
  //   r = { estado: 'paso' } | { estado: 'quiero', n } | { estado: 'noquiero', n, by }  (by: pareja que envidó)
  // Devuelve { eq, ya, partes: [[piedras, texto]], total }. «ya» = lo del «no quiero», que se apunta en el momento.
  // En paso, pares y juego dan solo sus jugadas; el punto vale 1 siempre.
  function cobro(lance, manos, mano, r) {
    const g = ganador(lance, manos, mano);
    const eq = r.estado === 'noquiero' ? r.by : EQUIPO[g];
    const partes = [];
    if (r.estado === 'noquiero') partes.push([r.n, 'por el «no quiero»']);
    if (r.estado === 'quiero') partes.push([r.n, 'del envite']);
    if (r.estado === 'paso' && (lance === 'grande' || lance === 'chica')) partes.push([1, 'por ganarla en paso']);
    if (lance === 'punto') partes.push([1, 'del punto']);
    if (lance === 'pares' || lance === 'juego') {
      ASIENTOS.filter(s => EQUIPO[s] === eq).forEach(s => {
        const j = lance === 'pares' ? pares(manos[s]) : juego(manos[s]);
if (j) partes.push([j.piedras, deQuien(s, lance === 'juego' ? 'juego' : j.tipo) + (lance === 'juego' ? ` (${j.suma})` : '')]);
      });
    }
    return { eq, ya: r.estado === 'noquiero' ? r.n : 0, partes, total: partes.reduce((a, p) => a + p[0], 0) };
  }

  const R = { ASIENTOS, EQUIPO, ORDEN_JUEGO, letra, fuerza, valor, suma, deMayor, deMenor, ordenDesde, pares, juego, clave, compara, ganador, cobro };
  if (typeof module !== 'undefined') module.exports = R; else raiz.MusReglas = R;
})(typeof window !== 'undefined' ? window : globalThis);
