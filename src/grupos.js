// Grupos de amigos por código (decisión de Santi, 14-12-2026): sin cuentas.
// Cada navegador tiene un id y un token aleatorios (estadisticas.js). Con ellos crea o se une a grupos
// («MUS-XXXXX») y sube su PRIMER intento de cada mano. Todo vive en un único Durable Object con SQLite.
// Sin spoilers: lo que hicieron los demás en una mano solo se devuelve si tú ya la has jugado.
import { DurableObject } from 'cloudflare:workers';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9-]{16,64}$/;
const TOKEN = /^[A-Za-z0-9_-]{20,100}$/;
const CODIGO = /^MUS-[2-9A-HJ-NP-Z]{5}$/;
const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'.replace('L', '');   // sin 0/O ni 1/I/L
const MAX_GRUPOS = 20, MAX_MIEMBROS = 50;

class Fallo extends Error { constructor(estado, msg) { super(msg); this.estado = estado; } }
const limpio = (t, max) => String(t || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);

async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Solo guardamos lo que la web necesita para comparar y puntuar
const cuentaDe = d => (d.cuenta === 'lance' ? 1 : Math.max(0, Math.min(9, Math.round(+d.cuenta) || 0)));

function intentoValido(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.path) || d.path.length > 40) return null;
  if (!d.path.every(p => typeof p === 'string' && p.length <= 120)) return null;
  const n = (x, max) => Number.isFinite(+x) ? Math.max(0, Math.min(max, Math.round(+x))) : 0;
  return {
    path: d.path, gana: !!d.gana, teorica: !!d.teorica, aciertos: n(d.aciertos, 20), pasos: n(d.pasos, 20),
    us: n(d.us, 99), them: n(d.them, 99), desde: d.desde ? { us: n(d.desde.us, 99), them: n(d.desde.them, 99) } : null,
    dia: FECHA.test(d.dia) ? d.dia : null,
    norma: typeof d.norma === 'string' ? limpio(d.norma, 40) || null : null,   // en las manos con dos normas, la que eligió
    cuenta: cuentaDe(d),   // cómo se contaron aciertos/pasos: 0 por paso · 1 por lance (14-12) · 2 por lance y como pareja (15-12) · 3 con objetivo · 4 resubir no abre el lance (17-12)
    // Objetivo de la mano (Santi, 17-12): partes conseguidas de las que tiene, y si sacaste las piedras que pedía
    obj: d.obj && typeof d.obj === 'object' ? { ok: n(d.obj.ok, 9), de: Math.max(1, n(d.obj.de, 9)) } : null,
    pz: d.pz == null ? null : !!d.pz,
  };
}

export class Grupos extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS jugadores (id TEXT PRIMARY KEY, token TEXT NOT NULL, creado INTEGER);
      CREATE TABLE IF NOT EXISTS grupos (codigo TEXT PRIMARY KEY, nombre TEXT, creador TEXT, creado INTEGER);
      CREATE TABLE IF NOT EXISTS miembros (codigo TEXT, jugador TEXT, apodo TEXT, desde INTEGER, PRIMARY KEY (codigo, jugador));
      CREATE TABLE IF NOT EXISTS intentos (jugador TEXT, fecha TEXT, datos TEXT, PRIMARY KEY (jugador, fecha));
      CREATE INDEX IF NOT EXISTS miembros_jugador ON miembros (jugador);`);
  }

  async fetch(request) {
    // Totales para el panel de seguimiento (src/panel.js). Solo lo pide el Worker: el navegador siempre va a «/»
    if (new URL(request.url).pathname === '/resumen') return Response.json({
      grupos: this.uno('SELECT COUNT(*) AS n FROM grupos').n,
      enGrupo: this.uno('SELECT COUNT(DISTINCT jugador) AS n FROM miembros').n,
      conIntentos: this.uno('SELECT COUNT(DISTINCT jugador) AS n FROM intentos').n,
      intentos: this.uno('SELECT COUNT(*) AS n FROM intentos').n,
      tamanos: this.todos('SELECT g.nombre, (SELECT COUNT(*) FROM miembros m WHERE m.codigo = g.codigo) AS miembros FROM grupos g ORDER BY miembros DESC LIMIT 10'),
    });
    let b;
    try { b = await request.json(); } catch { return Response.json({ error: 'Petición no válida' }, { status: 400 }); }
    try { return Response.json(await this.atender(b)); }
    catch (e) {
      if (e instanceof Fallo) return Response.json({ error: e.message }, { status: e.estado });
      console.error(e); return Response.json({ error: 'Algo ha fallado' }, { status: 500 });
    }
  }

  uno(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  todos(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  async quien(b) {
    if (!ID.test(b.id || '') || !TOKEN.test(b.token || '')) throw new Fallo(400, 'Identificador no válido');
    const h = await sha256(b.token), j = this.uno('SELECT token FROM jugadores WHERE id = ?', b.id);
    if (!j) this.sql.exec('INSERT INTO jugadores (id, token, creado) VALUES (?, ?, ?)', b.id, h, Date.now());
    else if (j.token !== h) throw new Fallo(403, 'Identificador no válido');
    return b.id;
  }

  miembro(codigo, yo) {
    if (!CODIGO.test(codigo || '')) throw new Fallo(400, 'Código no válido');
    if (!this.uno('SELECT 1 AS x FROM miembros WHERE codigo = ? AND jugador = ?', codigo, yo)) throw new Fallo(403, 'No estás en este grupo');
  }

  apodo(b) {
    const a = limpio(b.apodo, 24);
    if (!a) throw new Fallo(400, 'Escribe un apodo');
    return a;
  }

  cuantosGrupos(yo) { return this.uno('SELECT COUNT(*) AS n FROM miembros WHERE jugador = ?', yo).n; }

  mis(yo) {
    return this.todos(`SELECT g.codigo, g.nombre, m.apodo, (SELECT COUNT(*) FROM miembros x WHERE x.codigo = g.codigo) AS miembros
      FROM miembros m JOIN grupos g ON g.codigo = m.codigo WHERE m.jugador = ? ORDER BY m.desde`, yo);
  }

  subir(yo, intentos, hoy, prueba) {
    let n = 0;
    for (const [fecha, d] of Object.entries(intentos || {}).slice(0, 400)) {
      if (!FECHA.test(fecha) || (!prueba && fecha > hoy)) continue;
      const v = intentoValido(d); if (!v) continue;
      // Solo cuenta el primer intento: si ya está, no se toca
      this.sql.exec('INSERT OR IGNORE INTO intentos (jugador, fecha, datos) VALUES (?, ?, ?)', yo, fecha, JSON.stringify(v));
      // Intentos contados de una forma más antigua (Santi, 14 y 15-12): el mismo intento (mismo camino) se vuelve a contar, nada más
      if (v.cuenta) {
        const f = this.uno('SELECT datos FROM intentos WHERE jugador = ? AND fecha = ?', yo, fecha), viejo = f && JSON.parse(f.datos);
        if (viejo && cuentaDe(viejo) < v.cuenta && JSON.stringify(viejo.path) === JSON.stringify(v.path))
          this.sql.exec('UPDATE intentos SET datos = ? WHERE jugador = ? AND fecha = ?', JSON.stringify({ ...viejo, teorica: v.teorica, aciertos: v.aciertos, pasos: v.pasos, obj: v.obj, pz: v.pz, cuenta: v.cuenta }), yo, fecha);
      }
      n++;
    }
    return n;
  }

  async atender(b) {
    const yo = await this.quien(b);
    const hoy = b._hoy, prueba = !!b._prueba;
    switch (b.accion) {
      case 'mis': return { grupos: this.mis(yo) };
      // Para el enlace de invitación: nombre del grupo y cuántos sois (nada más)
      case 'info': {
        const codigo = String(b.codigo || '').toUpperCase().replace(/\s/g, '').replace(/^MUS-?/, 'MUS-');
        const g = CODIGO.test(codigo) && this.uno('SELECT nombre FROM grupos WHERE codigo = ?', codigo);
        if (!g) throw new Fallo(404, 'No existe ningún grupo con ese código');
        return { codigo, nombre: g.nombre, miembros: this.uno('SELECT COUNT(*) AS n FROM miembros WHERE codigo = ?', codigo).n };
      }
      case 'subir': return { subidos: this.subir(yo, b.intentos, hoy, prueba) };
      case 'crear': {
        const apodo = this.apodo(b);
        if (this.cuantosGrupos(yo) >= MAX_GRUPOS) throw new Fallo(400, `Como mucho ${MAX_GRUPOS} grupos`);
        let codigo;
        do { codigo = 'MUS-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), x => LETRAS[x % LETRAS.length]).join(''); }
        while (this.uno('SELECT 1 AS x FROM grupos WHERE codigo = ?', codigo));
        const nombre = limpio(b.nombre, 40) || `Grupo de ${apodo}`;
        this.sql.exec('INSERT INTO grupos (codigo, nombre, creador, creado) VALUES (?, ?, ?, ?)', codigo, nombre, yo, Date.now());
        this.sql.exec('INSERT INTO miembros (codigo, jugador, apodo, desde) VALUES (?, ?, ?, ?)', codigo, yo, apodo, Date.now());
        this.subir(yo, b.intentos, hoy, prueba);
        return { codigo, grupos: this.mis(yo) };
      }
      case 'unirme': {
        const apodo = this.apodo(b), codigo = String(b.codigo || '').toUpperCase().replace(/\s/g, '').replace(/^MUS-?/, 'MUS-');
        if (!CODIGO.test(codigo) || !this.uno('SELECT 1 AS x FROM grupos WHERE codigo = ?', codigo)) throw new Fallo(404, 'No existe ningún grupo con ese código');
        const ya = this.uno('SELECT 1 AS x FROM miembros WHERE codigo = ? AND jugador = ?', codigo, yo);
        if (!ya) {
          if (this.cuantosGrupos(yo) >= MAX_GRUPOS) throw new Fallo(400, `Como mucho ${MAX_GRUPOS} grupos`);
          if (this.uno('SELECT COUNT(*) AS n FROM miembros WHERE codigo = ?', codigo).n >= MAX_MIEMBROS) throw new Fallo(400, 'Ese grupo está lleno');
        }
        this.sql.exec('INSERT OR REPLACE INTO miembros (codigo, jugador, apodo, desde) VALUES (?, ?, ?, COALESCE((SELECT desde FROM miembros WHERE codigo = ? AND jugador = ?), ?))', codigo, yo, apodo, codigo, yo, Date.now());
        this.subir(yo, b.intentos, hoy, prueba);
        return { codigo, grupos: this.mis(yo) };
      }
      case 'salir': {
        this.miembro(b.codigo, yo);
        this.sql.exec('DELETE FROM miembros WHERE codigo = ? AND jugador = ?', b.codigo, yo);
        if (!this.uno('SELECT 1 AS x FROM miembros WHERE codigo = ?', b.codigo)) this.sql.exec('DELETE FROM grupos WHERE codigo = ?', b.codigo);
        return { grupos: this.mis(yo) };
      }
      case 'ver': {
        this.miembro(b.codigo, yo);
        if (b.intentos) this.subir(yo, b.intentos, hoy, prueba);
        const fecha = FECHA.test(b.fecha || '') ? b.fecha : null;
        const g = this.uno('SELECT codigo, nombre FROM grupos WHERE codigo = ?', b.codigo);
        const gente = this.todos('SELECT jugador, apodo FROM miembros WHERE codigo = ? ORDER BY desde', b.codigo);
        const filas = this.todos(`SELECT i.jugador, i.fecha, i.datos FROM intentos i JOIN miembros m ON m.jugador = i.jugador
          WHERE m.codigo = ? AND (? = 1 OR i.fecha <= ?)`, b.codigo, prueba ? 1 : 0, hoy);
        const jugadaTu = !!fecha && filas.some(f => f.jugador === yo && f.fecha === fecha);
        const miembros = gente.map(p => {
          const intentos = {}; let mano = null;
          filas.filter(f => f.jugador === p.jugador).forEach(f => {
            const d = JSON.parse(f.datos);
            intentos[f.fecha] = { dia: d.dia, gana: d.gana, teorica: d.teorica, aciertos: d.aciertos, pasos: d.pasos, obj: d.obj, pz: d.pz };
            if (jugadaTu && f.fecha === fecha) mano = d;   // sin spoilers: solo si tú ya la has jugado
          });
          return { yo: p.jugador === yo, apodo: p.apodo, intentos, mano };
        });
        return { codigo: g.codigo, nombre: g.nombre, fecha, jugadaTu, miembros };
      }
      default: throw new Fallo(400, 'Acción no válida');
    }
  }
}
