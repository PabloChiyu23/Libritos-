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


// ---------- Memoria de Buga (solo lo que el usuario aprueba) ----------
export async function recordar(texto, de) {
  const t = String(texto || '').trim().slice(0, 300);
  if (!t) throw new Error('vacío');
  await put(`buga/memoria/${Date.now()}.json`, JSON.stringify({ texto: t, de: de || 'panel', fecha: new Date().toISOString() }), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json'
  });
}

async function leerPrefijo(prefix, max) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < 3000);
  out.sort((a, b) => b.pathname.localeCompare(a.pathname));
  const sel = out.slice(0, max);
  const datos = await Promise.all(sel.map(async b => {
    try { const j = await (await fetch(b.url, { cache: 'no-store' })).json(); return { ...j, url: b.url, ruta: b.pathname }; }
    catch { return null; }
  }));
  return datos.filter(Boolean);
}

export const memoria = (max = 150) => leerPrefijo('buga/memoria/', max);

let cacheMemoria = { t: 0, texto: '' };
export async function memoriaParaPrompt() {
  if (Date.now() - cacheMemoria.t < 120000) return cacheMemoria.texto;
  const m = await memoria(150).catch(() => []);
  const texto = m.reverse().map(x => '- ' + x.texto).join('\n');
  cacheMemoria = { t: Date.now(), texto };
  return texto;
}

// ---------- Temas: de qué quiere hablar la gente (conteo anónimo) ----------
export const CATEGORIAS = ['comida', 'negocios', 'eventos', 'problemas_colonia', 'naturaleza', 'historia', 'cultura_musica', 'bienestar', 'mascotas', 'proyecto_mural_huerto', 'clima', 'familia_escuela', 'otro'];

export async function anotarTema(a) {
  const categoria = CATEGORIAS.includes(a.categoria) ? a.categoria : 'otro';
  const limpio = {
    fecha: new Date().toISOString(), categoria,
    detalle: a.detalle ? String(a.detalle).slice(0, 120) : null,
    calle: a.calle ? String(a.calle).slice(0, 60) : null,
    negocio: a.negocio ? String(a.negocio).slice(0, 80) : null
  };
  await put(`buga/temas/${categoria}/${Date.now()}.json`, JSON.stringify(limpio), {
    access: 'public', addRandomSuffix: true, contentType: 'application/json'
  });
}

export async function resumenTemas() {
  const porCategoria = {};
  await Promise.all(CATEGORIAS.map(async c => { porCategoria[c] = await contarPrefijo(`buga/temas/${c}/`); }));
  const recientes = await leerPrefijo('buga/temas/', 400);
  const cuenta = k => {
    const m = {};
    recientes.forEach(r => { const v = (r[k] || '').trim(); if (v) { const key = v.toLowerCase(); m[key] = m[key] || { nombre: v, n: 0 }; m[key].n++; } });
    return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 10);
  };
  return { porCategoria, calles: cuenta('calle'), negocios: cuenta('negocio'), detalles: recientes.slice(0, 30).map(r => ({ categoria: r.categoria, detalle: r.detalle, fecha: r.fecha })) };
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
