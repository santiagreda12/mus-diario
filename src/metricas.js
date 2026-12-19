// Seguimiento de la web (Santi, 19-12-2026): cuánta gente entra, cuánta juega y cómo le va.
// Sin cookies y sin guardar IPs: cada día se crea una «sal» aleatoria y cada visitante es un resumen
// (hash) de sal + IP + navegador. La sal se borra al día siguiente, así que nadie puede saber quién era
// y una misma persona que vuelve otro día cuenta como visitante nuevo de ese día (como Plausible).
// Lo que se apunta llega de /medir.js (POST /api/evento); el panel lo pinta src/panel.js en /panel.
import { DurableObject } from 'cloudflare:workers';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const TIPOS = ['visita', 'jugar', 'fin', 'teorica', 'rejugar', 'compartir'];
const MAX_POR_DIA = 400;          // eventos por visitante y día (más es un bot o un fallo)
const GUARDAR_DIAS = 400;         // los eventos más viejos se borran

const n = (x, min, max) => Number.isFinite(+x) ? Math.max(min, Math.min(max, Math.round(+x))) : null;
const restarDias = (fecha, d) => { const t = new Date(fecha + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - d); return t.toISOString().slice(0, 10); };

async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}

// Solo se guarda lo que sale en el panel
function datosValidos(tipo, d) {
  d = d && typeof d === 'object' ? d : {};
  const r = {};
  if ('previas' in d) r.previas = n(d.previas, 0, 999);       // manos que ya tenía jugadas en ese navegador (nuevo / recurrente)
  if ('primera' in d) r.primera = !!d.primera;                 // primer intento de esa mano en ese navegador
  if (tipo === 'fin') {
    r.gana = !!d.gana; r.teorica = !!d.teorica; r.objetivo = !!d.objetivo;
    r.puntos = n(d.puntos, 0, 100);
  }
  return r;
}

export class Metricas extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS eventos (id INTEGER PRIMARY KEY, dia TEXT, hora INTEGER, tipo TEXT, mano TEXT,
        visitante TEXT, movil INTEGER, origen TEXT, datos TEXT);
      CREATE INDEX IF NOT EXISTS eventos_dia ON eventos (dia, tipo);
      CREATE INDEX IF NOT EXISTS eventos_visitante ON eventos (dia, visitante);
      CREATE TABLE IF NOT EXISTS sales (dia TEXT PRIMARY KEY, sal TEXT);`);
  }

  uno(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  todos(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  // La sal del día. Al crear la de un día nuevo se borran las viejas y los eventos caducados.
  sal(hoy) {
    const s = this.uno('SELECT sal FROM sales WHERE dia = ?', hoy);
    if (s) return s.sal;
    const nueva = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    this.sql.exec('INSERT INTO sales (dia, sal) VALUES (?, ?)', hoy, nueva);
    this.sql.exec('DELETE FROM sales WHERE dia < ?', hoy);
    this.sql.exec('DELETE FROM eventos WHERE dia < ?', restarDias(hoy, GUARDAR_DIAS));
    return nueva;
  }

  async fetch(request) {
    const b = await request.json().catch(() => null);
    if (!b) return Response.json({ error: 'Petición no válida' }, { status: 400 });
    if (new URL(request.url).pathname === '/panel') return Response.json(this.panel(b));
    return Response.json(await this.apuntar(b));
  }

  // b: lo que manda el navegador (tipo, mano, origen, datos) + lo que pone el Worker (_hoy, _hora, _ip, _ua, _movil)
  async apuntar(b) {
    if (!TIPOS.includes(b.tipo) || !FECHA.test(b._hoy || '')) return { ok: false };
    const visitante = await sha256(this.sal(b._hoy) + '|' + (b._ip || '') + '|' + (b._ua || ''));
    if (this.uno('SELECT COUNT(*) AS n FROM eventos WHERE dia = ? AND visitante = ?', b._hoy, visitante).n >= MAX_POR_DIA) return { ok: false };
    const mano = FECHA.test(b.mano || '') ? b.mano : null;
    const origen = String(b.origen || '').toLowerCase().replace(/[^a-z0-9.\-]/g, '').slice(0, 60) || null;
    this.sql.exec('INSERT INTO eventos (dia, hora, tipo, mano, visitante, movil, origen, datos) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      b._hoy, n(b._hora, 0, 23), b.tipo, mano, visitante, b._movil ? 1 : 0, b.tipo === 'visita' ? origen : null,
      JSON.stringify(datosValidos(b.tipo, b.datos)));
    return { ok: true };
  }

  // Todo lo que enseña el panel, de los últimos `dias` días (hasta hoy incluido)
  panel(b) {
    const hoy = b._hoy, dias = n(b.dias, 1, GUARDAR_DIAS) || 30, desde = restarDias(hoy, dias - 1);
    const q = (sql, ...a) => this.todos(sql, desde, ...a);
    // Visitantes únicos de cada día que hicieron algo de cada tipo
    const porDia = q(`SELECT dia,
        COUNT(DISTINCT visitante) AS visitantes,
        SUM(tipo = 'visita') AS paginas,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN visitante END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN visitante END) AS terminan,
        COUNT(DISTINCT CASE WHEN tipo = 'visita' AND json_extract(datos, '$.previas') = 0 THEN visitante END) AS nuevos
      FROM eventos WHERE dia >= ? GROUP BY dia ORDER BY dia`);
    // Por mano. «Personas» = visitante y día; se suman los días.
    const porMano = q(`SELECT mano,
        COUNT(DISTINCT CASE WHEN tipo = 'visita' THEN dia || visitante END) AS visitantes,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN dia || visitante END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN dia || visitante END) AS terminan,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1) AS primeras,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.objetivo') = 1) AS objetivo,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.gana') = 1) AS ganan,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.teorica') = 1) AS teorica,
        ROUND(AVG(CASE WHEN tipo = 'fin' AND json_extract(datos, '$.primera') = 1 THEN json_extract(datos, '$.puntos') END)) AS puntos,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 0) AS rejuegos,
        COUNT(DISTINCT CASE WHEN tipo = 'teorica' THEN dia || visitante END) AS ven_teorica,
        COUNT(DISTINCT CASE WHEN tipo = 'compartir' THEN dia || visitante END) AS comparten
      FROM eventos WHERE dia >= ? AND mano IS NOT NULL GROUP BY mano ORDER BY mano DESC`);
    // Embudo del periodo: de cada visitante-día, hasta dónde llegó
    const embudo = this.uno(`SELECT
        COUNT(DISTINCT dia || visitante) AS visitan,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN dia || visitante END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN dia || visitante END) AS terminan,
        COUNT(DISTINCT CASE WHEN tipo = 'teorica' THEN dia || visitante END) AS teorica,
        COUNT(DISTINCT CASE WHEN tipo = 'compartir' THEN dia || visitante END) AS comparten
      FROM eventos WHERE dia >= ?`, desde);
    const dispositivos = q(`SELECT movil, COUNT(DISTINCT dia || visitante) AS n FROM eventos WHERE dia >= ? GROUP BY movil`);
    const origenes = q(`SELECT COALESCE(origen, 'directo') AS origen, COUNT(DISTINCT dia || visitante) AS n
      FROM eventos WHERE dia >= ? AND tipo = 'visita' GROUP BY 1 ORDER BY n DESC LIMIT 12`);
    const horas = q(`SELECT hora, COUNT(DISTINCT dia || visitante) AS n FROM eventos WHERE dia >= ? AND tipo = 'visita' GROUP BY hora`);
    // Manos que ya llevaba jugadas cada visitante-día (lo que tenía al entrar: el menor del día)
    const veteranos = q(`SELECT CASE WHEN p IS NULL OR p = 0 THEN '0' WHEN p < 3 THEN '1-2' WHEN p < 7 THEN '3-6' ELSE '7+' END AS grupo, COUNT(*) AS n
      FROM (SELECT MIN(json_extract(datos, '$.previas')) AS p FROM eventos WHERE dia >= ? GROUP BY dia, visitante) GROUP BY 1`);
    return { hoy, desde, dias, porDia, porMano, embudo, dispositivos, origenes, horas, veteranos };
  }
}
