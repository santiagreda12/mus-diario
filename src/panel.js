// Panel de seguimiento (/panel): página sencilla, pintada en el Worker con lo que devuelve src/metricas.js.
// Sin librerías: barras en SVG con una etiqueta al pasar el ratón (o tocar en el móvil) y tablas con los números.

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = f => { const [, m, d] = f.split('-').map(Number); return `${d} ${MESES[m - 1]}`; };
const sumar = (l, k) => l.reduce((s, x) => s + (+x[k] || 0), 0);
const restarDias = (fecha, d) => { const t = new Date(fecha + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - d); return t.toISOString().slice(0, 10); };

const CSS = `
:root{color-scheme:light;--s1:#ffffff;--s0:#f4f1ea;--t1:#191919;--t2:#666666;--grid:#e4e0d6;--serie1:#257de0;--serie2:#f47230;--oro:#b8861f}
*{box-sizing:border-box}
body{margin:0;background:var(--s0);color:var(--t1);font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1060px;margin:0 auto;padding:20px 16px 60px}
h1{font:700 24px Georgia,serif;margin:0}
h2{font:700 17px Georgia,serif;margin:0 0 10px}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px}
.periodo{display:flex;gap:6px}
.periodo a{padding:6px 12px;border-radius:8px;background:var(--s1);color:var(--t1);text-decoration:none;border:1px solid var(--grid);font-size:14px}
.periodo a.si{background:var(--t1);color:#fff;border-color:var(--t1)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.kpi{background:var(--s1);border-radius:12px;padding:12px 14px}
.kpi b{display:block;font-size:28px;line-height:1.1;font-variant-numeric:tabular-nums}
.kpi span{color:var(--t2);font-size:13px}
.caja{background:var(--s1);border-radius:12px;padding:16px;margin-bottom:14px;overflow-x:auto}
.dos{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
.dos .caja{margin-bottom:0}
.leyenda{display:flex;gap:16px;color:var(--t2);font-size:13px;margin-bottom:6px}
.leyenda i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
svg{display:block;width:100%;height:auto;overflow:visible}
svg text{fill:var(--t2);font-size:11px}
.hit{fill:transparent}
.hit:hover{fill:rgba(0,0,0,.05)}
table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:6px 8px;text-align:right;border-bottom:1px solid var(--grid);white-space:nowrap}
th:first-child,td:first-child{text-align:left}
th{color:var(--t2);font-weight:600;font-size:12px}
td.titulo{text-align:left;white-space:normal;color:var(--t2)}
.fila{display:grid;grid-template-columns:140px 1fr 90px;gap:10px;align-items:center;margin:6px 0;font-size:14px}
.fila .barra{height:14px;border-radius:0 4px 4px 0;background:var(--serie1);min-width:2px}
.fila em{font-style:normal;color:var(--t2);text-align:right;font-variant-numeric:tabular-nums}
.nota{color:var(--t2);font-size:13px;margin:6px 0 0}
details summary{cursor:pointer;color:var(--t2);font-size:13px;margin-top:8px}
#tip{position:fixed;pointer-events:none;background:var(--t1);color:#fff;font-size:13px;padding:6px 9px;border-radius:8px;display:none;white-space:nowrap;z-index:9}
.aviso{background:#fff7e0;border-radius:12px;padding:12px 16px;margin-bottom:14px}
@media (max-width:560px){.fila{grid-template-columns:96px 1fr 70px}}`;

// Columnas agrupadas por día (dos series en el mismo eje: son la misma unidad, personas)
function columnasPorDia(filas, series) {
  const W = 1000, H = 220, iz = 34, ab = 22, ar = 8, max = Math.max(1, ...filas.flatMap(f => series.map(s => +f[s.k] || 0)));
  const paso = Math.ceil(max / 4) || 1, tope = paso * 4, alto = H - ab - ar;
  const y = v => ar + alto - alto * v / tope, ancho = (W - iz) / filas.length;
  const bw = Math.max(2, Math.min(18, (ancho - 6) / series.length - 2));
  let g = '';
  for (let v = 0; v <= tope; v += paso) g += `<line x1="${iz}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${iz - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const cadaN = Math.ceil(filas.length / 12);
  filas.forEach((f, i) => {
    const x0 = iz + i * ancho + (ancho - series.length * (bw + 2)) / 2;
    series.forEach((s, j) => {
      const v = +f[s.k] || 0, x = x0 + j * (bw + 2);
      if (v) g += `<path d="M${x},${y(0)} V${y(v) + 3} q0,-3 3,-3 h${bw - 6} q3,0 3,3 V${y(0)} Z" fill="var(--serie${j + 1})"/>`;
    });
    if (i % cadaN === 0) g += `<text x="${iz + i * ancho + ancho / 2}" y="${H - 6}" text-anchor="middle">${corta(f.dia)}</text>`;
    g += `<rect class="hit" x="${iz + i * ancho}" y="${ar}" width="${ancho}" height="${alto}" data-tip="${esc(corta(f.dia) + ' · ' + series.map(s => `${s.nombre}: ${+f[s.k] || 0}`).join(' · '))}"/>`;
  });
  return `<div class="leyenda">${series.map((s, j) => `<span><i style="background:var(--serie${j + 1})"></i>${s.nombre}</span>`).join('')}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Por día: ${series.map(s => s.nombre).join(' y ')}">${g}</svg>`;
}

// Barras horizontales con su número y porcentaje (una sola serie)
function barras(lista, total) {
  const max = Math.max(1, ...lista.map(x => x.n));
  return lista.map(x => `<div class="fila"><span>${esc(x.nombre)}</span><div class="barra" style="width:${100 * x.n / max}%"></div><em>${x.n}${total ? ' · ' + pct(x.n, total) : ''}</em></div>`).join('');
}

function horasSvg(horas) {
  const v = Array.from({ length: 24 }, (_, h) => (horas.find(x => x.hora === h) || {}).n || 0), max = Math.max(1, ...v);
  const W = 340, H = 110, ab = 18, alto = H - ab - 4, ancho = W / 24, bw = ancho - 4;
  let g = `<line x1="0" x2="${W}" y1="${H - ab}" y2="${H - ab}" stroke="var(--grid)"/>`;
  v.forEach((n, h) => {
    const x = h * ancho + 2, alt = alto * n / max;
    if (n) g += `<path d="M${x},${H - ab} V${H - ab - alt + 3} q0,-3 3,-3 h${bw - 6} q3,0 3,3 V${H - ab} Z" fill="var(--serie1)"/>`;
    if (h % 3 === 0) g += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${h}h</text>`;
    g += `<rect class="hit" x="${h * ancho}" y="0" width="${ancho}" height="${H - ab}" data-tip="${h}:00 a ${h}:59 · ${n} visitantes"/>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitantes por hora del día">${g}</svg>`;
}

export function pintarPanel(d, mensaje) {
  const pagina = cuerpo => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Mus Diario · Seguimiento</title><style>${CSS}</style><main>${cuerpo}</main><div id="tip"></div>
<script>
// Este navegador es el de Santi: sus visitas a la web no se cuentan (medir.js)
try{ localStorage.setItem('musdiario.noContar','1'); }catch(e){}
const tip=document.getElementById('tip');
function ver(e){ const t=e.target.closest('[data-tip]'); if(!t){ tip.style.display='none'; return; } tip.textContent=t.dataset.tip; tip.style.display='block';
  const x=(e.touches?e.touches[0]:e).clientX, y=(e.touches?e.touches[0]:e).clientY; tip.style.left=Math.min(x+12, innerWidth-tip.offsetWidth-8)+'px'; tip.style.top=(y-36)+'px'; }
document.addEventListener('mousemove',ver); document.addEventListener('touchstart',ver,{passive:true});
</script></html>`;
  if (!d) return pagina(`<h1>Mus Diario · Seguimiento</h1><p class="nota" style="font-size:16px">${esc(mensaje)}</p>`);

  // Todos los días del periodo, también los que no tuvieron a nadie
  const dias = [];
  for (let i = d.dias - 1; i >= 0; i--) { const f = restarDias(d.hoy, i); dias.push(d.porDia.find(x => x.dia === f) || { dia: f, visitantes: 0, paginas: 0, juegan: 0, terminan: 0, nuevos: 0 }); }
  const hoy = dias[dias.length - 1], ayer = dias[dias.length - 2] || {};
  const e = d.embudo || {}, titulos = Object.fromEntries((d.manos || []).map(m => [m.fecha, m.titulo]));
  const primeras = sumar(d.porMano, 'primeras'), objetivo = sumar(d.porMano, 'objetivo');
  const dev = { movil: 0, escritorio: 0 }; (d.dispositivos || []).forEach(x => { dev[x.movil ? 'movil' : 'escritorio'] += x.n; });
  const vet = Object.fromEntries((d.veteranos || []).map(x => [x.grupo, x.n])), totVet = sumar(d.veteranos || [], 'n');
  const totOrigen = sumar(d.origenes || [], 'n');
  const NOMBRE_ORIGEN = { directo: 'Directo o enlace compartido', invitacion: 'Invitación a un grupo' };
  const gr = d.grupos, pe = d.personas || {};
  const rep = Object.fromEntries((d.repiten || []).map(x => [x.grupo, x.n])), vuelven = (rep['2-3'] || 0) + (rep['4-7'] || 0) + (rep['8+'] || 0);
  const periodo = [7, 30, 90, 365].map(n => `<a href="?dias=${n}" class="${n === d.dias ? 'si' : ''}">${n === 365 ? '1 año' : n + ' días'}</a>`).join('');

  const tablaMano = d.porMano.length ? `<table><thead><tr><th>Mano</th><th></th><th>Entran</th><th>Juegan</th><th>Acaban</th><th>Objetivo</th><th>Ganan</th><th>Teórica</th><th>Puntos</th><th>Rejuegos</th><th>Ven teórica</th><th>Comparten</th></tr></thead><tbody>
    ${d.porMano.map(m => `<tr><td>${corta(m.mano)}</td><td class="titulo">${esc(titulos[m.mano] || '')}</td><td>${m.visitantes}</td><td>${m.juegan}</td><td>${m.terminan} <small>${pct(m.terminan, m.juegan)}</small></td>
      <td>${pct(m.objetivo, m.primeras)}</td><td>${pct(m.ganan, m.primeras)}</td><td>${pct(m.teorica, m.primeras)}</td><td>${m.puntos ?? '—'}</td><td>${m.rejuegos}</td><td>${m.ven_teorica}</td><td>${m.comparten}</td></tr>`).join('')}
    </tbody></table><p class="nota">«Objetivo», «Ganan», «Teórica» (clavar la jugada teórica) y «Puntos» (media de 0 a 100) cuentan solo el primer intento de cada persona. «Rejuegos» son las veces que alguien la volvió a jugar.</p>`
    : '<p class="nota">Aún no hay partidas en este periodo.</p>';

  return pagina(`
<header><h1>Mus Diario · Seguimiento</h1><nav class="periodo">${periodo}</nav></header>
${d.prueba ? '<div class="aviso">Esto es una vista previa de prueba: sus datos son solo de esta vista previa, no de la web pública.</div>' : ''}
<section class="kpis">
  <div class="kpi"><b>${hoy.visitantes}</b><span>visitantes hoy · ayer ${ayer.visitantes ?? 0}</span></div>
  <div class="kpi"><b>${hoy.juegan}</b><span>juegan hoy · ${hoy.terminan} la acaban</span></div>
  <div class="kpi"><b>${pe.total ?? 0}</b><span>personas distintas en ${d.dias === 365 ? '1 año' : d.dias + ' días'} · ${pe.nuevas ?? 0} nuevas</span></div>
  <div class="kpi"><b>${pct(vuelven, pe.total)}</b><span>vuelven otro día (${vuelven} de ${pe.total ?? 0})</span></div>
  <div class="kpi"><b>${pct(objetivo, primeras)}</b><span>consiguen el objetivo (${primeras} primeros intentos)</span></div>
  <div class="kpi"><b>${gr ? gr.grupos : '—'}</b><span>grupos de amigos · ${gr ? gr.enGrupo : '—'} personas en grupos</span></div>
</section>
<section class="caja"><h2>Cada día</h2>${columnasPorDia(dias, [{ k: 'visitantes', nombre: 'Visitantes' }, { k: 'terminan', nombre: 'Acaban una mano' }])}
  <details><summary>Ver los números</summary><table><thead><tr><th>Día</th><th>Visitantes</th><th>Vuelven</th><th>Nuevos</th><th>Páginas</th><th>Juegan</th><th>Acaban</th></tr></thead><tbody>
  ${dias.slice().reverse().map(x => `<tr><td>${corta(x.dia)}</td><td>${x.visitantes}</td><td>${x.vuelven || 0}</td><td>${x.nuevos}</td><td>${x.paginas}</td><td>${x.juegan}</td><td>${x.terminan}</td></tr>`).join('')}</tbody></table></details></section>
<section class="caja"><h2>Hasta dónde llegan</h2>
  ${barras([{ nombre: 'Entran', n: e.visitan || 0 }, { nombre: 'Pulsan «Jugar»', n: e.juegan || 0 }, { nombre: 'Acaban la mano', n: e.terminan || 0 }, { nombre: 'Miran la teórica', n: e.teorica || 0 }, { nombre: 'Copian el resultado', n: e.comparten || 0 }], e.visitan)}
  <p class="nota">Cada persona cuenta una vez por día.</p></section>
<section class="caja"><h2>¿Cuántos días vuelven?</h2><p class="nota" style="margin:0 0 6px">Días distintos que entró cada persona en este periodo</p>
  ${barras([{ nombre: 'Solo 1 día', n: rep['1'] || 0 }, { nombre: '2 o 3 días', n: rep['2-3'] || 0 }, { nombre: 'De 4 a 7 días', n: rep['4-7'] || 0 }, { nombre: '8 días o más', n: rep['8+'] || 0 }], pe.total)}</section>
<section class="caja"><h2>Por mano</h2>${tablaMano}</section>
<div class="dos">
  <section class="caja"><h2>¿Nuevos o habituales?</h2><p class="nota" style="margin:0 0 6px">Manos que ya llevaban jugadas en su navegador</p>
    ${barras([{ nombre: 'Ninguna (nuevos)', n: vet['0'] || 0 }, { nombre: '1 o 2', n: vet['1-2'] || 0 }, { nombre: 'De 3 a 6', n: vet['3-6'] || 0 }, { nombre: '7 o más', n: vet['7+'] || 0 }], totVet)}</section>
  <section class="caja"><h2>Dispositivo</h2>${barras([{ nombre: 'Móvil o tablet', n: dev.movil }, { nombre: 'Ordenador', n: dev.escritorio }], dev.movil + dev.escritorio)}</section>
  <section class="caja"><h2>De dónde vienen</h2>${(d.origenes || []).length ? barras(d.origenes.map(o => ({ nombre: NOMBRE_ORIGEN[o.origen] || o.origen, n: o.n })), totOrigen) : '<p class="nota">Sin datos.</p>'}</section>
  <section class="caja"><h2>A qué hora entran</h2>${horasSvg(d.horas || [])}<p class="nota">Hora de Madrid.</p></section>
</div>
${gr ? `<section class="caja" style="margin-top:14px"><h2>Grupos de amigos</h2><p>${gr.grupos} grupos · ${gr.enGrupo} personas en algún grupo · ${gr.intentos} partidas subidas a los grupos</p>
  ${gr.tamanos.length ? barras(gr.tamanos.map(t => ({ nombre: t.nombre || 'Sin nombre', n: t.miembros }))) : ''}<p class="nota">Desde que existen los grupos, no solo este periodo.</p></section>` : ''}
<p class="nota">Cómo se cuenta: sin cookies y sin guardar IPs. Cada navegador guarda un número al azar (sin nada de la persona) para saber si es el mismo que vino otro día. Si alguien juega desde el móvil y el ordenador, o borra los datos del navegador, cuenta como dos personas. «Visitantes» por día y el embudo cuentan a cada persona una vez por día. Tus visitas desde este navegador no cuentan (se apagan al abrir este panel). Los datos empiezan el día que se puso el panel.</p>`);
}
