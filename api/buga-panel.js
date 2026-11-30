// Panel privado: requiere la clave BUGA_PANEL_PIN en el encabezado x-pin.
// GET: conteo + aportes. POST {borrar: url}: borra un aporte.
import { conteo, aportes, borrar, json, leerCuerpo } from './_buga.js';

export default async function handler(req, res) {
  const pin = process.env.BUGA_PANEL_PIN;
  if (!pin || req.headers['x-pin'] !== pin) {
    await new Promise(r => setTimeout(r, 800));
    return json(res, 401, { error: 'Clave incorrecta' });
  }
  try {
    if (req.method === 'POST') {
      const b = await leerCuerpo(req);
      if (b.borrar) await borrar(b.borrar);
    }
    const [c, a] = await Promise.all([conteo(), aportes()]);
    return json(res, 200, { conteo: c, aportes: a });
  } catch (e) {
    console.error('buga-panel', e);
    return json(res, 500, { error: 'Error del panel' });
  }
}
