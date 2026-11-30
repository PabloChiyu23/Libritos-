// Votación mural / huerto. GET: conteo público. POST {opcion}: registra un voto desde los botones.
import { votar, conteo, json, leerCuerpo } from './_buga.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const { opcion } = await leerCuerpo(req);
      await votar(opcion, 'botón');
    } else if (req.method !== 'GET') return json(res, 405, { error: 'Método no permitido' });
    return json(res, 200, await conteo());
  } catch (e) {
    console.error('buga-votos', e);
    return json(res, 400, { error: 'No se pudo' });
  }
}
