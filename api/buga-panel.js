// Panel privado: requiere la clave BUGA_PANEL_PIN en el encabezado x-pin.
// GET: votos, aportes por revisar, memoria de Buga y temas.
// POST: {borrar: url} | {aprobar: {url, texto}} | {recordar: texto} | {olvidar: url}
import { conteo, aportes, memoria, recordar, resumenTemas, borrar, json, leerCuerpo } from './_buga.js';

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
      if (b.aprobar?.texto) { await recordar(b.aprobar.texto, 'aporte'); if (b.aprobar.url) await borrar(b.aprobar.url); }
      if (b.recordar) await recordar(b.recordar, 'panel');
      if (b.olvidar) await borrar(b.olvidar);
    }
    const [c, a, m, t] = await Promise.all([conteo(), aportes(), memoria(300), resumenTemas()]);
    return json(res, 200, { conteo: c, aportes: a, memoria: m, temas: t });
  } catch (e) {
    console.error('buga-panel', e);
    return json(res, 500, { error: 'Error del panel' });
  }
}
