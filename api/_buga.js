// Datos y utilidades compartidas de Buga (no es un endpoint: los archivos con _ no se publican como ruta).
import { put, list, del } from '@vercel/blob';

export const OPCIONES = { mural: 'Mural', huerto: 'Huerto para polinizadores' };

export async function votar(opcion, origen) {
  if (!OPCIONES[opcion]) throw new Error('opcion');
  await put(`buga/votos/${opcion}/${Date.now()}.json`, JSON.stringify({ opcion, origen, fecha: new Date().toISOString() }), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json'
  });
}

async function contarPrefijo(prefix) {
  let n = 0, cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    n += r.blobs.length; cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return n;
}

export async function conteo() {
  const [mural, huerto] = await Promise.all([contarPrefijo('buga/votos/mural/'), contarPrefijo('buga/votos/huerto/')]);
  return { mural, huerto, total: mural + huerto };
}

export async function guardarAporte(a) {
  const limpio = {
    fecha: new Date().toISOString(),
    tipo: String(a.tipo || 'idea').slice(0, 30),
    resumen: String(a.resumen || '').slice(0, 400),
    calle: a.calle ? String(a.calle).slice(0, 60) : null,
    negocio: a.negocio ? String(a.negocio).slice(0, 80) : null
  };
  if (!limpio.resumen) return;
  await put(`buga/aportes/${Date.now()}.json`, JSON.stringify(limpio), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json'
  });
}

export async function aportes(max = 300) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix: 'buga/aportes/', cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < 2000);
  out.sort((a, b) => b.pathname.localeCompare(a.pathname));
  const sel = out.slice(0, max);
  const datos = await Promise.all(sel.map(async b => {
    try { const j = await (await fetch(b.url, { cache: 'no-store' })).json(); return { ...j, url: b.url }; }
    catch { return null; }
  }));
  return datos.filter(Boolean);
}

export async function borrar(url) {
  if (!/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/buga\//.test(url)) throw new Error('url');
  await del(url);
}

export function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function leerCuerpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = '';
  for await (const c of req) { s += c; if (s.length > 40000) break; }
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
