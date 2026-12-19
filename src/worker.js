// Mus Diario: sirve la web estática y decide qué manos se ven.
// Todas las manos viven en content/hands/AAAA-MM-DD.json (el repo es privado).
// Una mano solo se sirve cuando su fecha ya ha llegado en Madrid (00:00, hora española)
// y no está marcada como borrador ("draft": true). Así no depende de ningún ordenador encendido.

export { Grupos } from './grupos.js';
export { Metricas } from './metricas.js';
import { pintarPanel } from './panel.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Modo prueba: en cualquier dirección que no sea la web pública (las vistas previas de cada rama
// en Cloudflare, o wrangler dev) se ven todas las manos, también las futuras y los borradores.
const PRODUCCION = ['mus-diario.santiagreda12.workers.dev', 'mus-diario.es', 'www.mus-diario.es'];
const esPrueba = origin => !PRODUCCION.includes(new URL(origin).hostname);

function hoyMadrid() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const horaMadrid = () => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|node-fetch/i;

function restarDias(fecha, n) {
  const d = new Date(fecha + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

const SIN_CACHE = { 'cache-control': 'no-cache, must-revalidate' };

async function leerMano(env, origin, fecha) {
  const r = await env.ASSETS.fetch(new Request(`${origin}/content/hands/${fecha}.json`));
  if (!r.ok) return null;
  try { return { texto: await r.text() }; } catch { return null; }
}

// Devuelve la mano si se puede ver hoy; si no, null
async function manoVisible(env, origin, fecha) {
  const prueba = esPrueba(origin);
  if (!FECHA.test(fecha) || (!prueba && fecha > hoyMadrid())) return null;
  const d = new Date(fecha + 'T12:00:00Z');
  if (isNaN(d) || d.toISOString().slice(0, 10) !== fecha) return null; // 2026-02-30 y similares
  const m = await leerMano(env, origin, fecha);
  if (!m) return null;
  try { if (!prueba && JSON.parse(m.texto).draft !== false) return null; } catch { return null; }
  return m;
}

// Todas las manos que hoy se pueden ver, ordenadas. Sale de content/hands/calendario.json, que
// scripts/comprobar-manos.js genera en cada despliegue: así basta una sola lectura. Antes se buscaba
// día a día (hasta 60 lecturas) y en la primera mano Cloudflare cortaba la petición por pasarse
// del límite de subpeticiones, así que la primera mano se quedaba sin flechas.
// manosVisibles da además el título de cada una (para el panel de manos).
async function manosVisibles(env, origin) {
  const r = await env.ASSETS.fetch(new Request(`${origin}/content/hands/calendario.json`));
  if (r.ok) {
    try {
      const prueba = esPrueba(origin), hoy = hoyMadrid();
      return (await r.json())
        .filter(m => FECHA.test(m.fecha) && (prueba || (!m.draft && m.fecha <= hoy)))
        .map(m => ({ fecha: m.fecha, titulo: m.titulo || '' }))
        .sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    } catch {}
  }
  // Sin calendario (no se ejecutó la comprobación): buscar las últimas 30 manos día a día
  const manos = [];
  for (let i = -(esPrueba(origin) ? 10 : 0); i < 30; i++) {
    const f = restarDias(hoyMadrid(), i), m = await manoVisible(env, origin, f);
    if (m) { let titulo = ''; try { titulo = JSON.parse(m.texto).title || ''; } catch {} manos.unshift({ fecha: f, titulo }); }
  }
  return manos;
}

async function fechasVisibles(env, origin) {
  return (await manosVisibles(env, origin)).map(m => m.fecha);
}

async function noHay(env, origin) {
  const r = await env.ASSETS.fetch(new Request(`${origin}/404`));
  return new Response(r.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', ...SIN_CACHE } });
}

export default {
  async fetch(request, env) {
    try {
      return await atender(request, env);
    } catch (e) {
      console.error(e);
      return new Response('<!doctype html><meta charset="utf-8"><title>Mus Diario</title><p style="font-family:Georgia,serif;text-align:center;margin-top:20vh">Algo ha fallado. Recarga la página en un momento.</p>', { status: 500, headers: { 'content-type': 'text/html; charset=utf-8', ...SIN_CACHE } });
    }
  }
};

async function atender(request, env) {
  {
    const url = new URL(request.url);
    const path = url.pathname;
    const origin = url.origin;

    // Portada: a la mano de hoy (si no hay, la página de «sin mano»)
    if (path === '/' || path === '/index.html') {
      return Response.redirect(`${origin}/play/${hoyMadrid()}/`, 302);
    }

    // Grupos de amigos (src/grupos.js): todo pasa por un único Durable Object.
    // La fecha de hoy y el modo prueba los pone el Worker, nunca el navegador.
    if (path === '/api/grupos') {
      if (request.method !== 'POST') return new Response('', { status: 405 });
      const texto = await request.text();
      if (texto.length > 64000) return Response.json({ error: 'Demasiados datos' }, { status: 413 });
      let b; try { b = JSON.parse(texto); } catch { return Response.json({ error: 'Petición no válida' }, { status: 400 }); }
      if (!b || typeof b !== 'object') return Response.json({ error: 'Petición no válida' }, { status: 400 });
      const stub = env.GRUPOS.get(env.GRUPOS.idFromName('mus-diario'));
      const r = await stub.fetch('https://grupos/', { method: 'POST', body: JSON.stringify({ ...b, _hoy: hoyMadrid(), _prueba: esPrueba(origin) }) });
      return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }

    // Seguimiento (src/metricas.js): lo manda /medir.js. Sin cookies ni IPs guardadas.
    if (path === '/api/evento') {
      if (request.method !== 'POST') return new Response('', { status: 405 });
      const ua = request.headers.get('user-agent') || '';
      if (!esPrueba(origin) && (!ua || BOT.test(ua))) return new Response(null, { status: 204 });
      const texto = await request.text();
      if (texto.length > 2000) return new Response(null, { status: 413 });
      let b; try { b = JSON.parse(texto); } catch { return new Response(null, { status: 400 }); }
      if (!b || typeof b !== 'object') return new Response(null, { status: 400 });
      const stub = env.METRICAS.get(env.METRICAS.idFromName('mus-diario'));
      await stub.fetch('https://metricas/', { method: 'POST', body: JSON.stringify({ tipo: b.tipo, anon: b.anon, mano: b.mano, origen: b.origen, datos: b.datos,
        _hoy: hoyMadrid(), _hora: horaMadrid(), _ip: request.headers.get('cf-connecting-ip') || '', _ua: ua, _movil: /Mobi|Android|iPhone|iPad/i.test(ua) }) });
      return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
    }

    // Panel de seguimiento para Santi (src/panel.js). En la web pública pide la clave PANEL_CLAVE
    // (un «secret» del Worker en Cloudflare). La primera vez se entra con /panel?clave=...; se queda en una cookie.
    if (path === '/panel' || path === '/panel/') {
      const NO = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
      const clave = env.PANEL_CLAVE || '';
      if (!esPrueba(origin)) {
        if (!clave) return new Response(pintarPanel(null, 'Falta poner la clave del panel (PANEL_CLAVE) en Cloudflare.'), { status: 503, headers: NO });
        const deUrl = url.searchParams.get('clave');
        if (deUrl === clave) return new Response(null, { status: 302, headers: { location: '/panel', 'set-cookie': `panel=${encodeURIComponent(clave)}; Path=/panel; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict` } });
        const galleta = (request.headers.get('cookie') || '').match(/(?:^|;\s*)panel=([^;]*)/);
        if (!galleta || decodeURIComponent(galleta[1]) !== clave) return new Response(pintarPanel(null, 'Para entrar, abre /panel?clave=TU_CLAVE.'), { status: 401, headers: NO });
      }
      const dias = [7, 30, 90, 365].includes(+url.searchParams.get('dias')) ? +url.searchParams.get('dias') : 30;
      const m = env.METRICAS.get(env.METRICAS.idFromName('mus-diario'));
      const g = env.GRUPOS.get(env.GRUPOS.idFromName('mus-diario'));
      const [datos, grupos, manos] = await Promise.all([
        m.fetch('https://metricas/panel', { method: 'POST', body: JSON.stringify({ dias, _hoy: hoyMadrid() }) }).then(r => r.json()),
        g.fetch('https://grupos/resumen').then(r => r.json()).catch(() => null),
        manosVisibles(env, origin),
      ]);
      return new Response(pintarPanel({ ...datos, grupos, manos, prueba: esPrueba(origin) }), { headers: NO });
    }

    // Página de juego de un día
    let m = path.match(/^\/play\/(\d{4}-\d{2}-\d{2})(\/|\/index\.html)?$/);
    if (m) {
      if (!m[2]) return Response.redirect(`${origin}/play/${m[1]}/`, 301);
      if (!(await manoVisible(env, origin, m[1]))) return noHay(env, origin);
      const r = await env.ASSETS.fetch(new Request(`${origin}/play/plantilla.html`));
      return new Response(r.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...SIN_CACHE } });
    }

    // El JSON de una mano: solo si ya es su día
    m = path.match(/^\/content\/hands\/(\d{4}-\d{2}-\d{2})\.json$/);
    if (m) {
      const mano = await manoVisible(env, origin, m[1]);
      if (!mano) return new Response('{"error":"no hay mano para este día"}', { status: 404, headers: { 'content-type': 'application/json', ...SIN_CACHE } });
      return new Response(mano.texto, { headers: { 'content-type': 'application/json; charset=utf-8', ...SIN_CACHE } });
    }

    // Las manos publicadas justo antes y después de un día (para las flechas). Nunca da una mano futura.
    if (path === '/content/hands/vecinas.json') {
      // Sin fecha (páginas sin día): como si fuera mañana, para que «anterior» sea la última mano publicada
      const d = url.searchParams.get('d') || restarDias(hoyMadrid(), -1);
      if (!FECHA.test(d) || isNaN(new Date(d + 'T12:00:00Z'))) return Response.json({ anterior: null, siguiente: null }, { headers: SIN_CACHE });
      const fechas = await fechasVisibles(env, origin);
      const anterior = fechas.filter(f => f < d).pop() || null;
      const siguiente = fechas.find(f => f > d) || null;
      return Response.json({ anterior, siguiente }, { headers: SIN_CACHE });
    }

    // Todas las manos ya publicadas, con fecha y título (panel de manos). Nunca incluye una futura ni un borrador.
    if (path === '/content/hands/lista.json') {
      return Response.json((await manosVisibles(env, origin)).reverse(), { headers: SIN_CACHE });
    }

    // La última mano publicada (para el botón de la página de «sin mano»)
    if (path === '/content/hands/index.json') {
      const fechas = await fechasVisibles(env, origin);
      if (fechas.length) return Response.json({ hoy: fechas[fechas.length - 1] }, { headers: SIN_CACHE });
      return Response.json({ hoy: null }, { headers: SIN_CACHE });
    }

    // Nada más bajo content/hands/ ni la plantilla suelta
    if (path.startsWith('/content/hands/') || path.startsWith('/play/plantilla')) return noHay(env, origin);

    const r = await env.ASSETS.fetch(request);
    if (r.status === 404) return noHay(env, origin);
    return r;
  }
}
