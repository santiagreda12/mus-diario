// Motor del tutorial (/aprender/): pinta los pasos de lecciones.js sobre el tapete y el panel.
// Cada paso es #/leccion/n en la URL (el botón «atrás» del navegador funciona). El progreso se guarda
// solo en este navegador (localStorage "musdiario.tutorial").
(function () {
  const R = window.MusReglas, L = window.MusLecciones;
  const app = document.getElementById('app'), nav = document.getElementById('progreso');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CLAVE = 'musdiario.tutorial';
  const RANGO = { A: 'As', 2: 'Dos', 3: 'Tres', 4: 'Cuatro', 5: 'Cinco', 6: 'Seis', 7: 'Siete', S: 'Sota', C: 'Caballo', R: 'Rey' };
  const PALO = { o: 'oros', c: 'copas', e: 'espadas', b: 'bastos' };
  const LANCE = { grande: 'Grande', chica: 'Chica', pares: 'Pares', juego: 'Juego', punto: 'Punto' };
  const NOMBRE = { yo: 'Tú', der: 'Rival', com: 'Compañera', izq: 'Rival' };
  const QUIEN = { yo: 'Tú', der: 'Rival derecha', com: 'Compañera', izq: 'Rival izquierda' };
  const pz = n => `${n} ${n === 1 ? 'piedra' : 'piedras'}`;

  // ---------- progreso ----------
  function leer() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && Array.isArray(d.hechas)) return d; } catch (e) {} return { hechas: [], ir: null }; }
  function guardar(cambios) { const d = { ...leer(), ...cambios }; try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} return d; }

  // ---------- utilidades ----------
  // Cada paso tiene su turno: si cambias de paso a mitad de una animación, lo que quedaba se corta.
  let turno = 0;
  const CORTE = {};
  const espera = (ms, t) => new Promise((ok, no) => setTimeout(() => (t === turno ? ok() : no(CORTE)), RM ? Math.min(ms, 350) : ms));
  const corre = f => (...a) => Promise.resolve(f(...a)).catch(e => { if (e !== CORTE) throw e; });
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  // Una carta. o: { tapada, boton, vale (pone la etiqueta «Rey» o «As» en los treses y los doses), clase }
  function carta(c, o = {}) {
    const tag = o.boton ? 'button type="button"' : 'div';
    const nombre = `${RANGO[c[0]]} de ${PALO[c[1]]}`;
    const e = el(`<${tag} class="carta ${o.tapada ? 'tapada' : ''} ${o.clase || ''}" data-c="${c}"${o.boton ? ` aria-label="${nombre}"` : ''}><div class="giro"><img src="/cartas/${c}.png" alt="${o.boton || o.tapada ? '' : nombre}" draggable="false"><div class="dorso"></div></div></${o.boton ? 'button' : 'div'}>`);
    if (o.vale) vale(e);
    return e;
  }
  function vale(e) { const c = e.dataset.c[0]; if ((c === '3' || c === '2') && !e.querySelector('.vale')) e.appendChild(el(`<span class="vale">${c === '3' ? 'Rey' : 'As'}</span>`)); }
  const mezclaPiedras = n => `<div class="piedras">${'<span class="piedra am">5</span>'.repeat(Math.floor(n / 5))}${'<span class="piedra"></span>'.repeat(n % 5)}</div>`;

  // ---------- armazón de un paso ----------
  let tap, cuerpo, pie, lec, paso, iL, iP;
  function armazon() {
    app.className = 'leccion'; app.innerHTML = `<section class="tapete" aria-label="Tapete"></section>
      <section class="panel"><div class="p-cuerpo"><h1 tabindex="-1">${paso.titulo}</h1><p class="p-txt">${paso.txt}</p><div class="p-extra"></div><div class="p-fb-h" aria-live="polite"></div><div class="p-ops-h"></div></div>
      <div class="p-pie"><button class="b-atras" type="button">Atrás</button></div></section>`;
    tap = app.querySelector('.tapete'); cuerpo = app.querySelector('.p-cuerpo'); pie = app.querySelector('.p-pie');
    pie.firstElementChild.onclick = atras;
    pie.append(el('<button class="b-saltar" type="button">Saltar</button>')); pie.lastElementChild.onclick = siguiente;
  }
  const $p = s => cuerpo.querySelector(s);
  const texto = h => { $p('.p-txt').innerHTML = h; $p('.p-txt').hidden = !h; };
  const extra = h => { $p('.p-extra').innerHTML = h || ''; };
  // Aviso bajo el texto. tipo: 'ok' | 'no' | 'info'
  function aviso(h, tipo = 'info') { const z = $p('.p-fb-h'); z.innerHTML = h ? `<div class="p-fb ${tipo}"><p>${h}</p></div>` : ''; if (h && z.scrollIntoView) z.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); }
  // Botones de respuesta. ops: [{ b, d, clase, f }]
  function botones(ops) {
    const z = $p('.p-ops-h'); z.innerHTML = '';
    if (!ops) return [];
    const g = el(`<div class="p-ops ${ops.length === 4 ? 'n4' : ops.length === 6 ? 'n6' : ''}"></div>`);
    ops.forEach(o => { const b = el(`<button type="button" class="op ${o.clase || ''}">${o.b}${o.d ? `<small>${o.d}</small>` : ''}</button>`); b.onclick = () => o.f(b); g.append(b); });
    z.append(g); return [...g.children];
  }
  // El paso está resuelto: sale «Siguiente». otra: { t, f } = enlace para repetirlo de otra manera
  function listo(otra) {
    pie.querySelectorAll('.b-saltar,.b-sig,.b-otra').forEach(b => b.remove());
    if (otra) { const o = el(`<button class="b-otra" type="button">${otra.t}</button>`); o.onclick = otra.f; pie.append(o); }
    const ultimo = iP === lec.pasos.length - 1, sig = L[iL + 1];
    const b = el(`<button class="b-sig" type="button">${ultimo && sig ? sig.a : 'Siguiente'}</button>`);
    b.onclick = siguiente; pie.append(b); b.focus({ preventScroll: true });
  }

  // ---------- la mesa ----------
  // o: { ver: asientos boca arriba, mano, boton, marcador, fichas (jugadores sin cartas) }
  function mesa(manos, o = {}) {
    const m = el('<div class="mesa"><div class="centro" aria-live="polite"></div></div>');
    ['com', 'izq', 'der', 'yo'].forEach(s => {
      const tag = o.boton ? 'button type="button"' : 'div', postre = o.mano && R.ordenDesde(o.mano)[3];
      const a = el(`<${tag} class="asiento ${s} ${o.boton ? 'elige' : ''}" data-s="${s}"><span class="nom">${NOMBRE[s]}${s === o.mano ? ' · <em>mano</em>' : s === postre && o.postre ? ' · <em>postre</em>' : ''}</span></${o.boton ? 'button' : 'div'}>`);
      if (o.boton) a.setAttribute('aria-label', QUIEN[s]);
      const cs = el('<div class="cs"></div>');
      if (o.fichas) cs.append(el(`<div class="ficha-j" aria-hidden="true">${{ yo: 'Tú', com: 'C', der: 'R', izq: 'R' }[s]}</div>`));
      else manos[s].forEach(c => cs.append(carta(c, { tapada: !(o.ver || []).includes(s) })));
      if (s === 'yo' || s === 'izq' || s === 'der') a.append(cs); else a.prepend(cs);
      m.append(a);
    });
    if (o.marcador) { m.append(el('<div class="marcador"><span>Nos<i>otros</i></span><b class="no"></b><span>Ellos</span><b class="el"></b></div>')); ponMarcador(m, o.marcador, false); }
    tap.innerHTML = ''; tap.append(m); return m;
  }
  function ponMarcador(m, p, anima = true) {
    [['.no', p.nos], ['.el', p.ellos]].forEach(([q, v]) => { const b = m.querySelector('.marcador ' + q); if (!b) return; if (anima && b.textContent !== String(v)) { b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); } b.textContent = v; });
  }
  const asiento = s => tap.querySelector(`.asiento.${s}`);
  function di(s, t, clase = '') { calla(s); const a = asiento(s); if (a) a.append(el(`<span class="globo ${/rdago/.test(t) ? 'ordago' : ''} ${clase}">${t}</span>`)); }
  function calla(s) { tap.querySelectorAll(s ? `.asiento.${s} .globo` : '.globo').forEach(g => g.remove()); }
  async function dialogo(frases, t, ms = 750) { for (const [s, x] of frases || []) { await espera(ms, t); di(s, x); } if (frases && frases.length) await espera(ms, t); }
  function centro(h) { const c = tap.querySelector('.centro'); if (c) c.innerHTML = h; }
  // Los que no llevan pares o juego no hablan en ese lance
  const declara = (lance, m) => lance === 'pares' ? !!R.pares(m) : !!R.juego(m);
  async function dichos(p, t) {
    const l = p.lance === 'punto' ? 'juego' : p.lance;
    for (const s of R.ordenDesde(p.mano)) { const si = declara(l, p.manos[s]); await espera(380, t); di(s, `${LANCE[l]} ${si ? 'sí' : 'no'}`, si ? '' : 'leve'); if (!si && p.lance !== 'punto') asiento(s).classList.add('no-juega'); }
    await espera(1100, t); calla();
  }
  function destapa() { tap.querySelectorAll('.asiento .carta').forEach(c => { c.classList.remove('tapada'); vale(c); }); }
  // Ilumina en la mesa al ganador y las cartas que le dan el lance
  function ilumina(lance, manos, s) {
    tap.querySelectorAll('.asiento').forEach(a => a.classList.toggle('gana', a.dataset.s === s));
    const p = lance === 'pares' && s && R.pares(manos[s]);
    tap.querySelectorAll('.asiento .carta').forEach(c => c.classList.toggle('luz', !!p && p.cartas.includes(c.dataset.c) && c.closest('.asiento').dataset.s === s));
  }

  // Tabla del panel con las cuatro manos ordenadas y la carta que decide
  function compara(lance, manos, mano) {
    const g = R.ganador(lance, manos, mano);
    const orden = m => lance === 'chica' ? R.deMenor(m) : R.deMayor(m);
    const kg = g && R.clave(lance, manos[g]);
    const cartaACarta = lance === 'grande' || lance === 'chica';
    // en la ganadora se ilumina hasta la última carta que hizo falta para ganar a otra
    let hasta = 0; const corte = {};
    if (cartaACarta) R.ASIENTOS.forEach(s => { if (s === g) return; const k = R.clave(lance, manos[s]); let i = 0; while (i < 4 && k[i] === kg[i]) i++; corte[s] = i; hasta = Math.max(hasta, Math.min(i, 3)); });
    return `<div class="compara">${R.ordenDesde(mano).filter(s => R.clave(lance, manos[s])).map(s => {
      const p = R.pares(manos[s]), j = R.juego(manos[s]);
      const fs = orden(manos[s]).map((c, i) => {
        let k = '';
        if (cartaACarta) k = s === g ? (i <= hasta ? 'oro' : 'gris') : i === corte[s] ? 'rojo' : i > corte[s] ? 'gris' : '';
        else if (lance === 'pares') k = !p.cartas.includes(c) ? 'gris' : s === g ? 'oro' : '';
        else k = s === g ? 'oro' : '';
        return `<i class="${k}">${R.letra(c)}</i>`;
      }).join('');
      const der = lance === 'pares' ? p.tipo : lance === 'juego' ? j.suma : lance === 'punto' ? R.suma(manos[s]) : s === g ? 'Gana' : corte[s] === 4 ? 'Empata' : '';
      return `<div class="f ${s === g ? 'g' : ''}"><span class="q">${NOMBRE[s]}${s === mano ? ' (mano)' : ''}</span><span class="fs">${fs}</span><span class="r">${s === g ? `<b>${der}</b>` : der}</span></div>`;
    }).join('')}</div>`;
  }
  function premio(c, ordago) {
    const nos = c.eq === 'nos';
    centro(`<div class="premio ${nos ? '' : 'ellos'}"><b>${ordago ? '¡40!' : '+' + c.total}</b><span>${ordago ? (nos ? 'Partida vuestra' : 'Partida suya') : nos ? 'para vosotros' : 'para ellos'}</span></div>`);
  }
  const desglose = c => `<p class="suma-p"><b>${pz(c.total)} para ${c.eq === 'nos' ? 'vosotros' : 'ellos'}</b>: ${c.partes.map(p => p.join(' ')).join(' + ')}.</p>`;

  // ---------- tipos de paso ----------
  const TIPOS = {
    // Las 40 cartas: hay que cazar los cuatro treses (o doses), que se convierten en reyes (o ases)
    baraja() {
      const t = turno, esR = paso.caza === '3', a = esR ? 'R' : 'A', ya = esR ? [] : ['3'];
      const e = el(`<div class="escena"><div class="mazo"></div><div class="contador"><span>${esR ? 'Reyes' : 'Pitos'} <b>4</b> de 8</span></div></div>`), g = e.firstElementChild; let n = 4;
      'oceb'.split('').forEach(p => 'A234567SCR'.split('').forEach(r => {
        const c = carta(r + p, { boton: true }); if (ya.includes(r)) vale(c); if (r === a) c.classList.add('luz');
        c.onclick = corre(async () => {
          if (c.classList.contains('luz')) return;
          if (r !== paso.caza) { c.classList.remove('falla'); void c.offsetWidth; c.classList.add('falla'); return aviso(`Ese no es un ${esR ? 'tres' : 'dos'}. Busca los cuatro.`, 'no'); }
          c.classList.add('luz'); n++; e.querySelector('.contador b').textContent = n; aviso('');
          const img = c.querySelector('img'), src = img.src; c.classList.add('tapada'); await espera(350, t);
          img.src = `/cartas/${a}${p}.png`; c.classList.remove('tapada'); await espera(1000, t);
          c.classList.add('tapada'); await espera(350, t); img.src = src; c.classList.remove('tapada'); vale(c);
          if (n === 8 && !e.dataset.fin) { e.dataset.fin = 1; aviso(paso.fin, 'ok'); listo(); }
        });
        g.append(c);
      }));
      tap.append(e);
    },

    historia() {
      const e = el(`<div class="escena fin-esc"><div class="abanico"></div><div class="rotulo">${paso.rotulo}<small>${paso.pie}</small></div></div>`);
      paso.cartas.forEach((c, i) => { const x = carta(c); x.style.setProperty('--i', i); e.firstElementChild.append(x); }); tap.append(e); listo();
    },

    // La misma baraja jugada a 8 y a 4 reyes: se iluminan los reyes y los ases de cada forma
    variantes() {
      const e = el('<div class="escena"><div class="mazo"></div><div class="contador"><span>Reyes <b>–</b></span><span>Ases <b>–</b></span></div></div>'), g = e.firstElementChild, v = new Set();
      'oceb'.split('').forEach(p => 'A234567SCR'.split('').forEach(r => g.append(carta(r + p)))); tap.append(e);
      const bs = botones(paso.ops.map(o => ({ b: o.b, f: b => {
        bs.forEach(x => x.classList.remove('bien')); b.classList.add('vista', 'bien'); v.add(o.n); texto(o.d); e.querySelectorAll('.contador b').forEach(x => { x.textContent = o.n; });
        g.querySelectorAll('.carta').forEach(c => { const on = (o.n === 8 ? 'AR23' : 'AR').includes(c.dataset.c[0]); c.classList.toggle('luz', on); c.classList.toggle('apagada', !on); const z = c.querySelector('.vale'); if (z) z.remove(); if (o.n === 8) vale(c); });
        if (v.size === paso.ops.length && !e.dataset.fin) { e.dataset.fin = 1; aviso(paso.fin, 'ok'); listo(); }
      } })));
    },

    tocar() {
      const e = el('<div class="escena"><div class="rejilla"></div></div>'), g = e.firstElementChild; let faltan = paso.cartas.filter(c => R.letra(c) === paso.letra).length;
      paso.cartas.forEach(c => { const x = carta(c, { boton: true, clase: 'entra' }); x.onclick = () => {
        if (x.classList.contains('luz') || !faltan) return;
        const l = R.letra(c);
        if (l !== paso.letra) { x.classList.remove('falla', 'entra'); void x.offsetWidth; x.classList.add('falla'); return aviso(paso.pistas[l] || paso.pistas.x, 'no'); }
        x.classList.add('luz'); vale(x); aviso('');
        if (!--faltan) { g.querySelectorAll('.carta:not(.luz)').forEach(y => y.classList.add('apagada')); aviso(paso.fin, 'ok'); listo(); }
      }; g.append(x); });
      tap.append(e);
    },

    ordenar() {
      const bien = R.deMayor(paso.cartas), e = el(`<div class="escena"><div class="fila seis huecos">${bien.map((_, i) => `<div class="hueco">${i + 1}</div>`).join('')}</div><div class="fila seis de"></div></div>`); let i = 0;
      paso.cartas.forEach(c => { const x = carta(c, { boton: true }); x.onclick = () => {
        if (c !== bien[i]) { x.classList.remove('falla'); void x.offsetWidth; x.classList.add('falla'); return aviso(c[0] === '2' ? 'El 2 es un pito: la más baja de todas.' : 'Queda alguna más alta. Recuerda lo que vale el 3.', 'no'); }
        aviso(''); const h = e.querySelectorAll('.hueco')[i++]; h.textContent = ''; h.append(carta(c, { vale: true, clase: 'entra' })); x.style.visibility = 'hidden'; x.disabled = true;
        if (i === bien.length) { aviso(paso.fin, 'ok'); listo(); }
      }; e.querySelector('.de').append(x); });
      tap.append(e);
    },

    asientos() {
      const t = turno; let i = 0;
      const pon = () => {
        const q = paso.preguntas[i]; mesa(null, { fichas: true, boton: true, mano: q.mano }); texto(i ? q.q : `${paso.txt} ${q.q}`);
        tap.querySelectorAll('.asiento').forEach(b => { b.onclick = corre(async () => {
          if (b.dataset.s !== q.ok) { b.classList.remove('falla'); void b.offsetWidth; b.classList.add('falla'); return aviso(q.mal, 'no'); }
          tap.querySelectorAll('.asiento').forEach(x => { x.disabled = true; }); b.classList.add('gana'); aviso(q.bien, 'ok');
          if (q.postre) b.querySelector('.nom').innerHTML += ' · <em>postre</em>';
          i++;
          if (i < paso.preguntas.length) botones([{ b: 'Seguir', f: () => { botones(); aviso(''); pon(); } }])[0].focus({ preventScroll: true });
          else { listo(); for (const s of R.ordenDesde('yo')) { await espera(450, t); asiento(s).querySelector('.ficha-j').innerHTML = `<span style="animation:pop .3s">${{ yo: 1, der: 2, com: 3, izq: 4 }[s]}.º</span>`; } }
        }); });
      };
      pon();
    },

    descarte() {
      const t = turno, e = el('<div class="escena"><div class="rotulo"></div><div class="fila g"></div></div>'), f = e.lastElementChild, rot = e.firstElementChild;
      const suelta = new Set(); paso.mano.forEach(c => { const x = carta(c, { boton: true }); x.setAttribute('aria-pressed', 'false'); x.onclick = () => { if (x.disabled) return; const on = !suelta.has(x); on ? suelta.add(x) : suelta.delete(x); x.classList.toggle('apagada', on); x.setAttribute('aria-pressed', on); b.disabled = !suelta.size; b.textContent = suelta.size ? `Cambiar ${suelta.size}` : 'Cambiar'; }; f.append(x); });
      rot.innerHTML = 'Mus<small>Elige qué cartas tiras</small>'; texto(paso.txt); aviso(paso.pide);
      const [b] = botones([{ b: 'Cambiar', f: corre(async () => {
        const tiradas = [...suelta].map(x => x.dataset.c); botones(); [...f.children].forEach(x => { x.disabled = true; });
        suelta.forEach(x => x.classList.add('fuera')); await espera(500, t); let k = 0;
        suelta.forEach(x => { const n = carta(paso.mazo[k++], { clase: 'entra' }); n.style.animationDelay = `${k * 120}ms`; x.replaceWith(n); }); await espera(700, t); [...f.children].forEach(vale);
        const bien = tiradas.length === paso.buenas.length && paso.buenas.every(c => tiradas.includes(c));
        rot.innerHTML = 'Tus cartas nuevas<small>Alguien dice «no hay mus» y empieza la mano</small>'; aviso(bien ? paso.bien : paso.regular, bien ? 'ok' : 'info'); listo();
      }) }]);
      b.disabled = true; tap.append(e);
    },

    piedras() {
      const e = el('<div class="escena"><div class="rotulo">0 piedras</div><div class="zona"></div></div>'), z = e.lastElementChild; let n = 0; tap.append(e);
      z.style.minHeight = '40px';
      const [b] = botones([{ b: '+1 piedra', f: () => {
        n++; z.innerHTML = mezclaPiedras(n); e.firstElementChild.textContent = pz(n);
        if (n === 5) aviso('¡Cinco! Se cambian por un <b>amarraco</b>.', 'info');
        if (n === paso.meta) { b.disabled = true; aviso(paso.fin, 'ok'); botones([{ b: 'Seguir', f: pregunta }])[0].focus({ preventScroll: true }); }
      } }]);
      const pregunta = () => {
        const q = paso.pregunta; texto(q.q); aviso(''); z.innerHTML = mezclaPiedras(q.am * 5 + q.pi); e.firstElementChild.textContent = '¿Cuántas?';
        numeros(q.ops, q.ok, { bien: q.bien, mal: q.mal, f: () => { e.firstElementChild.textContent = pz(q.ok); listo(); } });
      };
    },

    lances() {
      const e = el('<div class="escena"><div class="lances4"></div></div>'), g = e.firstElementChild;
      paso.lances.forEach((x, i) => { const b = el(`<button type="button"><b>${i + 1}. ${x.l}</b></button>`); b.onclick = () => { if (b.classList.contains('vista')) return; b.classList.add('vista'); const f = el('<span class="fila"></span>'); x.c.forEach(c => f.append(carta(c, { clase: 'entra' }))); b.append(f, el(`<span class="d">${x.d}</span>`)); if (g.querySelectorAll('.vista').length === 4) { aviso(paso.fin, 'ok'); listo(); } }; g.append(b); });
      tap.append(e);
    },

    // Dos manos ordenadas, carta contra carta
    duelo() {
      const t = turno, ord = paso.lance === 'chica' ? R.deMenor : R.deMayor, a = ord(paso.a), b = ord(paso.b), ka = R.clave(paso.lance, a), kb = R.clave(paso.lance, b);
      const e = el('<div class="escena"><div class="duelo"><span class="rot a">Tú</span><span class="rot b">Rival</span></div></div>'), g = e.firstElementChild, ult = g.lastElementChild; let i = 0;
      const pares = a.map((c, k) => { const p = el('<button type="button" class="par"></button>'); p.setAttribute('aria-label', `Comparar la carta ${k + 1}: ${RANGO[c[0]]} contra ${RANGO[b[k][0]]}`); p.append(carta(c, { vale: true }), carta(b[k], { vale: true })); p.disabled = k > 0; p.onclick = corre(async () => {
        if (k !== i) return; p.disabled = true; p.classList.remove('ahora');
        const d = ka[k] - kb[k];
        if (!d) { p.append(el('<span class="sg">=</span>')); aviso('Son iguales. Se mira la siguiente.'); await espera(350, t); i++; pares[i].disabled = false; pares[i].classList.add('ahora'); return; }
        const [x, y] = p.querySelectorAll('.carta'); (d > 0 ? x : y).classList.add('luz'); (d > 0 ? y : x).classList.add('apagada'); p.append(el(`<span class="sg">${d > 0 ? 'Ganas' : 'Gana'}</span>`));
        pares.slice(k + 1).forEach(q => q.querySelectorAll('.carta').forEach(z => z.classList.add('apagada')));
        aviso(paso.fin, 'ok'); listo();
      }); return p; });
      pares.forEach(p => g.insertBefore(p, ult)); pares[0].classList.add('ahora'); tap.append(e);
    },

    ganador: corre(async () => {
      const t = turno, m = mesa(paso.manos, { ver: R.ASIENTOS, mano: paso.mano, boton: true }), g = R.ganador(paso.lance, paso.manos, paso.mano);
      centro(LANCE[paso.lance]); let ya = false;
      m.querySelectorAll('.asiento').forEach(b => { b.onclick = () => {
        if (ya) return; const s = b.dataset.s;
        if (s !== g) { b.classList.remove('falla'); void b.offsetWidth; b.classList.add('falla'); return aviso(paso.mal[s], 'no'); }
        ya = true; calla(); m.querySelectorAll('.asiento').forEach(x => { x.disabled = true; }); destapa(); ilumina(paso.lance, paso.manos, g);
        texto(''); extra(compara(paso.lance, paso.manos, paso.mano)); aviso(paso.fin, 'ok'); listo();
      }; });
      if (paso.dichos) for (const s of R.ordenDesde(paso.mano)) { await espera(380, t); if (ya) return; const si = declara(paso.lance, paso.manos[s]); di(s, `${LANCE[paso.lance]} ${si ? 'sí' : 'no'}`, si ? '' : 'leve'); }
      if (paso.dichos) { await espera(1300, t); if (!ya) calla(); }
    }),

    // Una mano tapada en la que decides tú; al acabar se destapa y se puede probar la otra opción
    jugar: corre(async () => {
      const t = turno, marc = paso.marcador && { ...paso.marcador };
      mesa(paso.manos, { ver: ['yo'], mano: paso.mano, marcador: marc }); centro(LANCE[paso.lance]); extra(''); aviso(''); texto(paso.txt);
      if (paso.dichos) await dichos(paso, t);
      await dialogo(paso.antes, t);
      botones(paso.opciones.map(o => ({ b: o.b, d: o.d, clase: /rdago/.test(o.b) ? 'ordago' : '', f: corre(async () => {
        botones(); di('yo', o.dices); await dialogo(o.sigue, t); await espera(500, t); calla(); destapa();
        const g = R.ganador(paso.lance, paso.manos, paso.mano), ordago = o.r.estado === 'ordago', c = ordago ? { eq: R.EQUIPO[g], total: 40 } : R.cobro(paso.lance, paso.manos, paso.mano, o.r);
        ilumina(paso.lance, paso.manos, g); await espera(600, t); premio(c, ordago);
        if (marc) { if (ordago) marc[c.eq] = 40; else marc[c.eq] += c.total; ponMarcador(tap, marc); }
        texto(''); extra(compara(paso.lance, paso.manos, paso.mano) + (ordago ? '' : desglose(c))); aviso(o.fin, o.buena ? 'ok' : 'info');
        listo({ t: 'Probar otra cosa', f: () => ir(iL, iP, true) });
      }) })));
    }),

    jugadas() {
      const e = el('<div class="escena"><div class="rotulo"></div><div class="fila g"></div></div>'), v = new Set(); tap.append(e);
      const bs = botones(paso.jugadas.map((j, i) => ({ b: j.n, f: b => {
        bs.forEach(x => x.classList.remove('bien')); b.classList.add('vista', 'bien'); const p = R.pares(j.c);
        e.firstElementChild.innerHTML = `${j.n}<small>${j.d} · ${pz(p.piedras)}</small>`; const f = e.lastElementChild; f.innerHTML = '';
        j.c.forEach(c => f.append(carta(c, { vale: true, clase: p.cartas.includes(c) ? 'entra luz' : 'entra apagada' }))); v.add(i);
        if (v.size === paso.jugadas.length && !e.dataset.fin) { e.dataset.fin = 1; aviso(paso.fin, 'ok'); listo(); }
      } })));
      e.firstElementChild.innerHTML = '<small>Elige una jugada</small>'; ['Ro', 'Ro', 'Ro', 'Ro'].forEach(c => e.lastElementChild.append(carta(c, { tapada: true })));
    },

    clasifica() {
      const e = el('<div class="escena"><div class="rotulo"></div><div class="fila g"></div></div>'); tap.append(e); let i = 0;
      const pon = () => {
        const m = paso.manos[i], p = R.pares(m.c), bien = p ? p.tipo : 'Nada'; e.firstElementChild.innerHTML = `${i + 1} de ${paso.manos.length}`;
        const f = e.lastElementChild; f.innerHTML = ''; m.c.forEach(c => f.append(carta(c, { clase: 'entra' })));
        const bs = botones(['Nada', 'Par', 'Medias', 'Duples'].map(n => ({ b: n, f: b => {
          if (n !== bien) { b.classList.add('mal'); b.disabled = true; return aviso('No. Fíjate en los treses y los doses, y busca cartas iguales.', 'no'); }
          bs.forEach(x => { x.disabled = true; }); b.classList.add('bien'); [...f.children].forEach(x => { vale(x); if (p) x.classList.add(p.cartas.includes(x.dataset.c) ? 'luz' : 'apagada'); });
          e.firstElementChild.innerHTML = bien === 'Nada' ? 'Sin pares' : bien; aviso(m.fin, 'ok'); i++;
          if (i === paso.manos.length) listo(); else { const s = el('<button type="button" class="op">Siguiente mano</button>'); s.onclick = () => { aviso(''); pon(); }; $p('.p-ops-h').append(s); s.focus({ preventScroll: true }); }
        } })));
      };
      pon();
    },

    suma() {
      const e = el('<div class="escena"><div class="total">0</div><div class="fila g"></div></div>'), tot = e.firstElementChild, f = e.lastElementChild; tap.append(e); let i = 0;
      const pon = () => {
        const m = paso.manos[i]; let n = 0, q = 0; tot.textContent = 0; tot.classList.remove('si'); f.innerHTML = ''; botones(); aviso(i ? 'Otra mano. Súmala también.' : '');
        m.c.forEach(c => { const x = carta(c, { boton: true, clase: 'entra' }); x.onclick = () => {
          if (x.classList.contains('luz')) return; x.classList.add('luz'); const v = R.valor(c); x.append(el(`<span class="vale">+${v}</span>`)); n += v; tot.textContent = n;
          if (++q < 4) return;
          const ok = !!R.juego(m.c);
          aviso('¿Tienes juego? Hace falta <b>31 o más</b>.'); const bs = botones([['Sí', true], ['No', false]].map(([b, v2]) => ({ b, f: y => {
            if (v2 !== ok) { y.classList.add('mal'); y.disabled = true; return; }
            bs.forEach(z => { z.disabled = true; }); y.classList.add('bien'); tot.classList.toggle('si', ok); aviso(m.fin, 'ok'); i++;
            if (i === paso.manos.length) listo(); else { const s = el('<button type="button" class="op">Siguiente mano</button>'); s.onclick = pon; $p('.p-ops-h').append(s); s.focus({ preventScroll: true }); }
          } })));
        }; f.append(x); });
      };
      pon();
    },

    versus() {
      const e = el(`<div class="escena"><div class="orden31" hidden>${R.ORDEN_JUEGO.map(n => `<span data-n="${n}">${n}</span>`).join('')}</div><div class="versus"></div></div>`), v = e.lastElementChild, o = e.firstElementChild; tap.append(e); let i = 0;
      const pon = () => {
        const d = paso.duelos[i], g = R.ORDEN_JUEGO.find(n => d.includes(n)); v.innerHTML = ''; o.hidden = true; o.querySelectorAll('span').forEach(s => s.classList.toggle('on', d.includes(+s.dataset.n)));
        const bs = d.map(n => { const b = el(`<button type="button">${n}</button>`); b.onclick = () => {
          const ok = n === g; bs.forEach(x => { x.disabled = true; x.classList.add(+x.textContent === g ? 'bien' : 'mal'); }); o.hidden = false; i++;
          const u = i === paso.duelos.length; aviso(`${ok ? 'Eso es' : 'No'}: el <b>${g}</b> va por delante del ${d.find(x => x !== g)}.${u ? ' ' + paso.fin : ''}`, ok ? 'ok' : 'no');
          if (u) listo(); else botones([{ b: 'Siguiente', f: () => { botones(); aviso(''); pon(); } }])[0].focus({ preventScroll: true });
        }; v.append(b); return b; });
      };
      pon();
    },

    palabras() {
      const v = new Set(); mesa(null, { fichas: true, mano: 'yo' });
      const bs = botones(paso.palabras.map((w, i) => ({ b: w.p, clase: w.ordago ? 'ordago' : '', f: corre(async b => {
        const t = turno, id = (tap.dataset.id = String(Math.random())); bs.forEach(x => x.classList.remove('bien')); b.classList.add('vista', 'bien'); calla(); centro(''); texto(w.d); v.add(i);
        if (v.size === paso.palabras.length && !tap.dataset.fin) { tap.dataset.fin = 1; listo(); }
        for (const [s, x] of w.e) { if (tap.dataset.id !== id) return; di(s, x); await espera(600, t); }
      }) })));
    },

    cuentas() {
      const e = el('<div class="escena"><div class="dichos"></div></div>'), z = e.firstElementChild; tap.append(e); let i = 0;
      const pon = corre(async () => {
        const t = turno, q = paso.preguntas[i]; z.innerHTML = ''; botones(); aviso(''); texto(i ? '' : paso.txt);
        for (const [s, x] of q.e) { z.append(el(`<span class="globo ${s === 'yo' ? '' : 'r'}"><small>${NOMBRE[s]}</small>${x}</span>`)); await espera(650, t); }
        texto(`<b>${q.q}</b>`);
        numeros(q.ops, q.ok, { bien: q.fin, mal: 'No. Piensa qué se había aceptado ya.', f: () => { i++; if (i === paso.preguntas.length) listo(); else { const s = el('<button type="button" class="op">Siguiente</button>'); s.onclick = pon; $p('.p-ops-h').append(s); s.focus({ preventScroll: true }); } } });
      });
      pon();
    },

    tabla() {
      const e = el(`<div class="escena"><div class="filas">${paso.filas.map(f => `<button type="button"><b>${f.l}</b><span>${f.v}</span></button>`).join('')}</div></div>`), bs = [...e.querySelectorAll('button')]; tap.append(e);
      bs.forEach((b, i) => { b.onclick = () => { b.classList.add('vista'); const u = bs.every(x => x.classList.contains('vista')); aviso(`<b>${paso.filas[i].l}.</b> ${paso.filas[i].d}${u ? ' ' + paso.fin : ''}`, u ? 'ok' : 'info'); if (u && !e.dataset.fin) { e.dataset.fin = 1; listo(); } }; });
    },

    recuento() {
      const marc = { nos: 0, ellos: 0 }, m = mesa(paso.manos, { ver: R.ASIENTOS, mano: paso.mano, marcador: marc }); destapa(); let i = 0;
      const pon = () => {
        const x = paso.lances[i], c = R.cobro(x.l, paso.manos, paso.mano, x.r); centro(LANCE[x.l]); ilumina(x.l, paso.manos, R.ganador(x.l, paso.manos, paso.mano));
        texto(`${i ? '' : paso.txt + ' '}<b>${LANCE[x.l]}.</b> ${x.q}`); aviso('');
        numeros(x.ops, c.total, { bien: x.fin, mal: 'No cuadra. Mira la chuleta si la necesitas.', f: () => {
          marc[c.eq] += c.total; ponMarcador(m, marc); premio(c); i++;
          if (i < paso.lances.length) { const s = el(`<button type="button" class="op">Ahora, ${LANCE[paso.lances[i].l].toLowerCase()}</button>`); s.onclick = pon; $p('.p-ops-h').append(s); s.focus({ preventScroll: true }); } else { aviso(`${x.fin} En total, <b>${marc.nos} para vosotros y ${marc.ellos} para ellos</b>.`, 'ok'); listo(); }
        } });
      };
      pon();
    },

    final40: corre(async () => {
      const t = turno, e = el(`<div class="escena"><div class="m40"><div class="n">Nosotros<b>${paso.marcador.nos}</b></div><div class="e">Ellos<b>${paso.marcador.ellos}</b></div></div><div class="pasos40"><span>Grande</span><span>Chica</span><span>Pares</span><span>Juego</span></div></div>`); tap.append(e);
      const bs = botones(paso.ops.map(o => ({ b: o.b, f: corre(async b => {
        if (!o.ok) { b.classList.add('mal'); b.disabled = true; return aviso(paso.mal, 'no'); }
        bs.forEach(x => { x.disabled = true; }); b.classList.add('bien'); const p = e.querySelectorAll('.pasos40 span'); p[0].classList.add('on'); await espera(600, t);
        e.querySelector('.e b').textContent = 40; e.querySelector('.e').classList.add('gana'); await espera(500, t); [1, 2, 3].forEach(k => p[k].classList.add('tacha')); aviso(paso.fin, 'ok'); listo();
      }) })));
    }),

    // Mano completa: los cuatro lances seguidos y el recuento
    partida: corre(async () => {
      const t = turno, marc = { nos: 0, ellos: 0 }, hechos = [];
      const m = mesa(paso.manos, { ver: ['yo'], mano: paso.mano, marcador: marc, postre: true }); m.append(el(`<div class="tira">${paso.lances.map(x => `<span>${LANCE[x.l]}</span>`).join('')}</div>`));
      const tira = m.querySelectorAll('.tira span'); aviso(''); extra('');
      await new Promise(ok => botones([{ b: 'Empezar', f: ok }])); texto('');
      for (let i = 0; i < paso.lances.length; i++) {
        const x = paso.lances[i]; calla(); botones(); aviso(''); tap.querySelectorAll('.no-juega').forEach(a => a.classList.remove('no-juega'));
        tira.forEach((s, k) => { s.className = k === i ? 'on' : k < i ? 'ya' : ''; }); centro(LANCE[x.l]); texto(`<b>${LANCE[x.l]}.</b> ${i ? 'Vuelves a hablar primero.' : 'Hablas primero.'} ¿Qué haces?`);
        if (x.dichos) await dichos({ ...paso, lance: x.l }, t);
        let ops = x.ops, fin = null, camino = [];
        while (!fin) {
          const o = await new Promise(ok => {
            botones(ops.map(o => ({ b: o.b, clase: o.ordago ? 'ordago' : '', f: () => ok(o) })));
            const p = el('<button type="button" class="b-pista">Pista</button>'); p.onclick = () => { aviso(x.pista); p.remove(); }; $p('.p-ops-h').append(p);
          });
          botones(); aviso(''); calla(); camino.push(o.b); di('yo', o.b); await dialogo(o.sigue, t, 700);
          if (o.luego) { ops = o.luego; texto(`<b>${LANCE[x.l]}.</b> ${/más/.test(o.sigue.at(-1)[1]) ? 'Acepta y sube 2 más.' : 'Os envida 2.'} ¿Lo quieres?`); } else fin = o;
        }
        const c = R.cobro(x.l, paso.manos, paso.mano, fin.r);
        if (c.ya) { marc[c.eq] += c.ya; ponMarcador(m, marc); }
        hechos.push({ l: x.l, c, fin, camino }); await espera(c.ya ? 900 : 500, t);
      }
      calla(); destapa(); tap.querySelectorAll('.no-juega').forEach(a => a.classList.remove('no-juega')); texto('Se enseñan las cartas. <b>Recuento.</b>');
      extra('<ul class="lista-r"></ul>'); const ul = $p('.lista-r');
      for (const [i, h] of hechos.entries()) {
        await espera(i ? 1300 : 900, t); const { c } = h; tira.forEach((s, k) => { s.className = k === i ? 'on' : k < i ? 'ya' : ''; });
        ilumina(h.l, paso.manos, R.ganador(h.l, paso.manos, paso.mano)); marc[c.eq] += c.total - c.ya; ponMarcador(m, marc); premio(c);
        ul.append(el(`<li class="${c.eq}"><b>${LANCE[h.l]}</b><span>${c.partes.map(p => p.join(' ')).join(' + ')}</span><span class="n">${c.eq === 'nos' ? '+' : 'Ellos '}${c.total}</span></li>`)); ul.lastElementChild.scrollIntoView({ block: 'nearest' });
      }
      await espera(1300, t); ilumina(null, paso.manos, null); tira.forEach(s => { s.className = 'ya'; });
      [...ul.children].forEach((li, i) => li.children[1].append(el(`<small>${hechos[i].fin.nota}</small>`)));
      const gana = marc.nos > marc.ellos; centro(`<div class="premio ${gana ? '' : 'ellos'}"><b>${marc.nos}–${marc.ellos}</b><span>${gana ? 'Conseguido' : 'Esta vez, ellos'}</span></div>`);
      texto(gana ? `<b>¡Conseguido!</b> Habéis sacado ${marc.nos} y ellos, ${marc.ellos}.` : marc.nos === marc.ellos ? `<b>Empate a ${marc.nos}.</b> Mira qué lance puedes mejorar y prueba otra vez.` : `<b>Ellos sacan ${marc.ellos} y vosotros, ${marc.nos}.</b> Mira qué lance puedes mejorar y prueba otra vez.`);
      cuerpo.scrollTop = 0; listo({ t: 'Repetir la mano', f: () => ir(iL, iP, true) }); cuerpo.scrollTop = 0;
    }),

    fin() {
      const e = el('<div class="escena fin-esc"><div class="abanico"></div></div>'); ['Ro', '3c', 'Ce', 'Ab'].forEach((c, i) => { const x = carta(c); x.style.setProperty('--i', i); e.firstElementChild.append(x); }); tap.append(e);
      extra('<div class="fin-acc"><a class="b-sig" href="/">Jugar la mano de hoy</a><button class="b-otra" type="button">Ver la chuleta</button></div>'); $p('.b-otra').onclick = abreChuleta;
      pie.querySelectorAll('.b-saltar').forEach(b => b.remove()); pie.append(el('<a class="b-otra" style="margin-left:auto" href="#/">Todas las lecciones</a>')); hecha(iL);
    },
  };
  // Respuestas con números: se puede fallar y volver a probar
  function numeros(ops, ok, o) {
    const bs = botones(ops.map(n => ({ b: String(n), f: b => {
      if (n !== ok) { b.classList.add('mal'); b.disabled = true; return aviso(o.mal, 'no'); }
      bs.forEach(x => { x.disabled = true; }); b.classList.add('bien'); aviso(o.bien, 'ok'); o.f();
    } })));
  }

  // ---------- navegación ----------
  function hecha(i) { const d = leer(); if (!d.hechas.includes(L[i].id)) guardar({ hechas: d.hechas.concat(L[i].id) }); }
  const url = (i, j) => `#/${L[i].id}/${j + 1}`;
  function siguiente() {
    if (iP < lec.pasos.length - 1) { location.hash = url(iL, iP + 1); return; }
    hecha(iL); location.hash = iL < L.length - 1 ? url(iL + 1, 0) : '#/';
  }
  function atras() { if (iP) location.hash = url(iL, iP - 1); else if (iL) location.hash = url(iL - 1, L[iL - 1].pasos.length - 1); else location.hash = '#/'; }

  function ir(i, j, repetir) {
    turno++; iL = i; iP = j; lec = L[i]; paso = lec.pasos[j]; guardar({ ir: [lec.id, j] });
    document.body.classList.add('en-leccion'); document.title = `${paso.titulo} · Aprende a jugar al mus`;
    armazon(); barra(); TIPOS[paso.tipo]();
    if (!repetir) cuerpo.querySelector('h1').focus({ preventScroll: true });
    // las cartas del paso siguiente se piden ya, para que no aparezcan a trozos
    const sig = lec.pasos[j + 1] || (L[i + 1] || { pasos: [] }).pasos[0];
    if (sig) [...new Set(JSON.stringify(sig).match(/"[A234567SCR][oceb]"/g) || [])].forEach(c => { new Image().src = `/cartas/${c.slice(1, 3)}.png`; });
  }
  function barra() {
    const d = leer(); nav.hidden = false;
    nav.innerHTML = L.map((x, i) => `<a href="${url(i, 0)}" title="${x.titulo}" aria-label="Lección ${i + 1}: ${x.titulo}"${i === iL ? ' aria-current="step"' : ''}><i style="--v:${i === iL ? Math.round(100 * (iP + 1) / x.pasos.length) : d.hechas.includes(x.id) ? 100 : 0}%"></i></a>`).join('');
    document.querySelector('.brand small').textContent = `${iL + 1}. ${lec.titulo}`;
  }

  function portada() {
    turno++; nav.hidden = true; document.body.classList.remove('en-leccion'); document.title = 'Aprende a jugar al mus · Mus Diario'; document.querySelector('.brand small').textContent = 'Aprende a jugar';
    const d = leer(), k = d.ir ? L.findIndex(x => x.id === d.ir[0]) : -1, todas = d.hechas.length >= L.length;
    const sigue = k >= 0 && !todas && L[k].pasos[d.ir[1]] && (k || d.ir[1]);
    app.className = 'portada'; app.innerHTML = `<div class="hero"><div class="abanico" aria-hidden="true"></div><div><h1>Aprende a jugar al mus</h1><p>Desde cero y tocando las cartas: los cuatro lances, las apuestas y el recuento. Son unos 10 minutos.</p><a class="b-sig" href="${sigue ? url(k, d.ir[1]) : url(0, 0)}">${sigue ? `Seguir por «${L[k].titulo}»` : todas ? 'Repasar desde el principio' : 'Empezar'}</a></div></div>
      <ol class="lecciones">${L.map((x, i) => `<li><a href="${url(i, 0)}" class="${d.hechas.includes(x.id) ? 'hecha' : ''}"><span class="num">${d.hechas.includes(x.id) ? '✓' : i + 1}</span><span><b>${x.titulo}</b><span>${x.sub}</span></span></a></li>`).join('')}</ol>`;
    ['Ro', '3c', 'Ce', 'Ab'].forEach((c, i) => { const x = carta(c); x.style.setProperty('--i', i); app.querySelector('.abanico').append(x); }); scrollTo(0, 0);
  }

  // ---------- chuleta ----------
  const dlg = document.getElementById('chuleta');
  dlg.innerHTML = `<div class="ch-cab"><h2 id="ch-t">Chuleta</h2><button type="button" aria-label="Cerrar">×</button></div><div class="ch-c">
    <div><h3>Las cartas (a 8 reyes)</h3><p>El <b>3 es rey</b> y el <b>2 es as</b> (pito).<br>Orden: R, C, S, 7, 6, 5, 4, A.</p></div>
    <div><h3>Los empates</h3><p>Gana quien esté <b>más cerca de la mano</b>. Se habla hacia la derecha.</p></div>
    <div><h3>Grande</h3><p>Ganan las cartas más altas. En paso, <b>1</b>.</p></div>
    <div><h3>Chica</h3><p>Ganan las cartas más bajas. En paso, <b>1</b>.</p></div>
    <div><h3>Pares</h3><p>Par <b>1</b>, medias (tres iguales) <b>2</b>, duples (dos parejas) <b>3</b>. Se cobran los de los dos compañeros.</p></div>
    <div><h3>Juego</h3><p>Sumar 31 o más. Orden: <b>31, 32, 40, 37, 36, 35, 34, 33</b>. El 31 vale <b>3</b> y el resto, <b>2</b>. También cobran los dos.</p></div>
    <div><h3>Punto</h3><p>Si nadie tiene juego, gana quien más sume, hasta 30. Vale <b>1</b>, más lo apostado. Si envidas y no quieren, cobras <b>2</b>: «punto y miedo».</p></div>
    <div><h3>Apuestas</h3><p>«Envido» son <b>2</b>. Un «no quiero» da <b>1</b>, o lo que ya estuviera aceptado. El órdago se juega la partida.</p></div>
    <div><h3>La partida</h3><p>A <b>40 piedras</b>. Se cuenta en orden: grande, chica, pares y juego.</p></div>
    <div><h3>Valor para el juego</h3><p>R, 3, C y S, <b>10</b>. A y 2, <b>1</b>. El resto, su número.</p></div></div>`;
  function abreChuleta() { dlg.showModal(); dlg.scrollTop = 0; }
  document.getElementById('b-chuleta').onclick = abreChuleta;
  dlg.querySelector('button').onclick = () => dlg.close();
  dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  document.querySelector('.brand').onclick = e => { if (location.pathname.startsWith('/aprender')) { e.preventDefault(); location.hash = '#/'; } };

  function ruta() {
    const m = location.hash.match(/^#\/([a-z]+)\/(\d+)$/), i = m ? L.findIndex(x => x.id === m[1]) : -1;
    if (i >= 0 && L[i].pasos[m[2] - 1]) ir(i, m[2] - 1); else portada();
  }
  addEventListener('hashchange', ruta); ruta();
})();
