// Seguimiento de la web (Santi, 19-12-2026): cuánta gente entra, cuánta juega y cómo le va.
// Sin cookies y sin guardar IPs: cada día se crea una «sal» aleatoria y cada visitante es un resumen
// (hash) de sal + IP + navegador. La sal se borra al día siguiente, así que nadie puede saber quién era
// y una misma persona que vuelve otro día cuenta como visitante nuevo de ese día (como Plausible).
// Desde el 19-12 (Santi) además cada navegador manda un número aleatorio propio (medir.js, "musdiario.anon")
// que se guarda en «persona»: así se cuentan personas distintas y cuántas vuelven. Los eventos viejos sin
// persona cuentan como una persona por día.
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
    if (!this.todos('PRAGMA table_info(eventos)').some(c => c.name === 'persona')) {
      this.sql.exec('ALTER TABLE eventos ADD COLUMN persona TEXT');
      this.sql.exec('CREATE INDEX IF NOT EXISTS eventos_persona ON eventos (persona, dia)');
    }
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
    const persona = /^[0-9a-f]{32}$/.test(b.anon || '') ? b.anon : null;
    this.sql.exec('INSERT INTO eventos (dia, hora, tipo, mano, visitante, movil, origen, datos, persona) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      b._hoy, n(b._hora, 0, 23), b.tipo, mano, visitante, b._movil ? 1 : 0, b.tipo === 'visita' ? origen : null,
      JSON.stringify(datosValidos(b.tipo, b.datos)), persona);
    return { ok: true };
  }

  // Todo lo que enseña el panel, de los últimos `dias` días (hasta hoy incluido)
  panel(b) {
    const hoy = b._hoy, dias = n(b.dias, 1, GUARDAR_DIAS) || 30, desde = restarDias(hoy, dias - 1);
    const q = (sql, ...a) => this.todos(sql, desde, ...a);
    // Visitantes únicos de cada día que hicieron algo de cada tipo
    const porDia = q(`SELECT dia,
        COUNT(DISTINCT COALESCE(persona, visitante)) AS visitantes,
        SUM(tipo = 'visita') AS paginas,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN COALESCE(persona, visitante) END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN COALESCE(persona, visitante) END) AS terminan,
        COUNT(DISTINCT CASE WHEN tipo = 'visita' AND json_extract(datos, '$.previas') = 0 THEN COALESCE(persona, visitante) END) AS nuevos
      FROM eventos WHERE dia >= ? GROUP BY dia ORDER BY dia`);
    // Por mano. «Personas» = visitante y día; se suman los días.
    const porMano = q(`SELECT mano,
        COUNT(DISTINCT CASE WHEN tipo = 'visita' THEN dia || COALESCE(persona, visitante) END) AS visitantes,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN dia || COALESCE(persona, visitante) END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN dia || COALESCE(persona, visitante) END) AS terminan,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1) AS primeras,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.objetivo') = 1) AS objetivo,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.gana') = 1) AS ganan,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 1 AND json_extract(datos, '$.teorica') = 1) AS teorica,
        ROUND(AVG(CASE WHEN tipo = 'fin' AND json_extract(datos, '$.primera') = 1 THEN json_extract(datos, '$.puntos') END)) AS puntos,
        SUM(tipo = 'fin' AND json_extract(datos, '$.primera') = 0) AS rejuegos,
        COUNT(DISTINCT CASE WHEN tipo = 'teorica' THEN dia || COALESCE(persona, visitante) END) AS ven_teorica,
        COUNT(DISTINCT CASE WHEN tipo = 'compartir' THEN dia || COALESCE(persona, visitante) END) AS comparten
      FROM eventos WHERE dia >= ? AND mano IS NOT NULL GROUP BY mano ORDER BY mano DESC`);
    // Embudo del periodo: de cada visitante-día, hasta dónde llegó
    const embudo = this.uno(`SELECT
        COUNT(DISTINCT dia || COALESCE(persona, visitante)) AS visitan,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN dia || COALESCE(persona, visitante) END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN dia || COALESCE(persona, visitante) END) AS terminan,
        COUNT(DISTINCT CASE WHEN tipo = 'teorica' THEN dia || COALESCE(persona, visitante) END) AS teorica,
        COUNT(DISTINCT CASE WHEN tipo = 'compartir' THEN dia || COALESCE(persona, visitante) END) AS comparten
      FROM eventos WHERE dia >= ?`, desde);
    const dispositivos = q(`SELECT movil, COUNT(DISTINCT dia || COALESCE(persona, visitante)) AS n FROM eventos WHERE dia >= ? GROUP BY movil`);
    const origenes = q(`SELECT COALESCE(origen, 'directo') AS origen, COUNT(DISTINCT dia || COALESCE(persona, visitante)) AS n
      FROM eventos WHERE dia >= ? AND tipo = 'visita' GROUP BY 1 ORDER BY n DESC LIMIT 12`);
    const horas = q(`SELECT hora, COUNT(DISTINCT dia || COALESCE(persona, visitante)) AS n FROM eventos WHERE dia >= ? AND tipo = 'visita' GROUP BY hora`);
    // Manos que ya llevaba jugadas cada visitante-día (lo que tenía al entrar: el menor del día)
    const veteranos = q(`SELECT CASE WHEN p IS NULL OR p = 0 THEN '0' WHEN p < 3 THEN '1-2' WHEN p < 7 THEN '3-6' ELSE '7+' END AS grupo, COUNT(*) AS n
      FROM (SELECT MIN(json_extract(datos, '$.previas')) AS p FROM eventos WHERE dia >= ? GROUP BY dia, COALESCE(persona, visitante)) GROUP BY 1`);
    // Personas distintas (con el número del navegador; sin él, una por día)
    const QUIEN = `COALESCE(persona, dia || visitante)`;
    const personas = this.uno(`SELECT COUNT(DISTINCT ${QUIEN}) AS total,
        COUNT(DISTINCT CASE WHEN tipo = 'jugar' THEN ${QUIEN} END) AS juegan,
        COUNT(DISTINCT CASE WHEN tipo = 'fin' THEN ${QUIEN} END) AS terminan
      FROM eventos WHERE dia >= ?`, desde);
    // Cuántos días distintos vino cada persona en el periodo
    const repiten = q(`SELECT CASE WHEN d = 1 THEN '1' WHEN d <= 3 THEN '2-3' WHEN d <= 7 THEN '4-7' ELSE '8+' END AS grupo, COUNT(*) AS n
      FROM (SELECT ${QUIEN} AS p, COUNT(DISTINCT dia) AS d FROM eventos WHERE dia >= ? GROUP BY p) GROUP BY 1`);
    // Nuevas: su primer día de todos cae en el periodo (solo las que tienen número)
    personas.nuevas = this.uno(`SELECT COUNT(*) AS n FROM (SELECT MIN(dia) AS d FROM eventos WHERE persona IS NOT NULL GROUP BY persona) WHERE d >= ?`, desde).n;
    // Por día: personas que ya habían venido algún día antes
    const vuelven = q(`SELECT e.dia, COUNT(DISTINCT e.persona) AS n FROM eventos e
      WHERE e.dia >= ? AND e.persona IS NOT NULL AND EXISTS (SELECT 1 FROM eventos x WHERE x.persona = e.persona AND x.dia < e.dia) GROUP BY e.dia`);
    porDia.forEach(f => { f.vuelven = (vuelven.find(v => v.dia === f.dia) || {}).n || 0; });
    return { hoy, desde, dias, personas, repiten, porDia, porMano, embudo, dispositivos, origenes, horas, veteranos };
  }
}
