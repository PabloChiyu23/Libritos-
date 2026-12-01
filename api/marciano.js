// Seguimiento de prospectos de Marciano mx. Requiere la clave MARCIANO_PIN en el encabezado x-pin.
// GET: estado más reciente de cada demo. POST {slug, estado}: guarda un cambio de estado.
// Cada cambio se guarda como un archivo nuevo (marciano/estado/<slug>/<fecha>-<estado>.json) para no depender del caché.
import { put, list } from '@vercel/blob';
import { json, leerCuerpo } from './_buga.js';

const ESTADOS = ['enviado', 'seguimiento', 'respondio', 'cliente', 'no', 'sin-whatsapp', 'pendiente'];

export default async function handler(req, res) {
  const pin = process.env.MARCIANO_PIN;
  if (!pin || req.headers['x-pin'] !== pin) {
    await new Promise(r => setTimeout(r, 800));
    return json(res, 401, { error: 'Clave incorrecta' });
  }
  try {
    if (req.method === 'POST') {
      const { slug, estado } = await leerCuerpo(req);
      if (!/^[a-z0-9-]{1,60}$/.test(slug || '') || !ESTADOS.includes(estado)) return json(res, 400, { error: 'Datos inválidos' });
      const ahora = new Date().toISOString();
      await put(`marciano/estado/${slug}/${ahora.replace(/[:.]/g, '-')}-${estado}.json`, JSON.stringify({ slug, estado, fecha: ahora }), {
        access: 'public', addRandomSuffix: false, contentType: 'application/json'
      });
    }
    const estados = {}; let cursor;
    do {
      const r = await list({ prefix: 'marciano/estado/', cursor, limit: 1000 });
      for (const b of r.blobs) {
        const m = b.pathname.match(/^marciano\/estado\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-\d+Z-([a-z-]+)\.json$/);
        if (!m || !ESTADOS.includes(m[6])) continue;
        const [, slug, dia, hh, mm, ss, estado] = m;
        const fecha = `${dia}T${hh}:${mm}:${ss}Z`;
        const e = estados[slug] || (estados[slug] = { historial: [] });
        e.historial.push({ estado, fecha });
      }
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    for (const e of Object.values(estados)) {
      e.historial.sort((a, b) => a.fecha.localeCompare(b.fecha));
      const ult = e.historial.at(-1);
      e.estado = ult.estado; e.fecha = ult.fecha;
      // "pendiente" deshace un envío marcado por error: solo cuentan los envíos posteriores.
      const desde = e.historial.map(h => h.estado).lastIndexOf('pendiente') + 1;
      e.enviado = e.historial.slice(desde).find(h => h.estado === 'enviado')?.fecha || null;
    }
    return json(res, 200, { estados });
  } catch (e) {
    console.error('marciano', e);
    return json(res, 500, { error: 'Error' });
  }
}
