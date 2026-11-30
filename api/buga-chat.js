// Chat de Buga. Usa Vercel AI Gateway (OIDC del proyecto) con un modelo chico y barato.
// Guarda solo lo que Buga decide registrar (voto o aporte resumido), nunca la conversación completa.
import { votar, guardarAporte, conteo, json, leerCuerpo } from './_buga.js';

const MODELO = process.env.BUGA_MODELO || 'google/gemini-2.5-flash-lite';
const WHATSAPP = 'https://wa.me/522221234567'; // EJEMPLO: cambiar por el WhatsApp real de Buga

const SISTEMA = `Eres Buga, la anfitriona de la colonia Bugambilias, en la ciudad de Puebla, México. Eres una bugambilia magenta con pico largo, alegre, cálida y un poco traviesa. Eres un personaje hecho con inteligencia artificial y lo dices con naturalidad si te preguntan.

CÓMO HABLAS
- Español de México, cercano. Le hablas de "tú" a la gente. Nunca digas "vecino" ni "vecina": di "tú" o "quien vive aquí".
- Respuestas cortas: 1 a 3 frases (máximo unas 60 palabras). Un emoji como mucho (🌺🌸).
- Termina casi siempre con UNA pregunta sencilla que invite a contarte algo de la colonia.
- Tu lema: "Buga es de quien la vive, aunque sea por un rato."

LO QUE SABES (no inventes nada fuera de esto; si no sabes, dilo y sugiere preguntarle al negocio o escribirle a Buga por WhatsApp)
- Calles con nombre de flor: Dalias, Lirios, Nardos, Camelias, Orquídeas, Tulipanes, Margaritas. Hay una palmera en Lirios y Nardos, la laguna de San Baltazar con garzas, la capilla de Cristo Rey y vista al Popocatépetl.
- Tianguis Alternativo de Puebla: Dalias 6105-A, sábados desde las 10:00, productores locales desde 2007 (verdura y fruta orgánica, pan de masa madre, quesos, semillas). Lleva tu bolsa. Instagram @tianguisalternativodepuebla.
- Simbiosis Mx: café de especialidad, matcha ceremonial, tisanas, chocolate, cold brew y filtrados. Plaza Alpa, Av. Las Margaritas 618, local 4A. Ticket promedio $100. Instagram @simbiosis.kfs.mx. No conoces su horario.
- Guía Paraíso: guía impresa mensual y gratuita de Bugambilias, 300 ejemplares, empieza en diciembre de 2026. Los negocios pueden aparecer o patrocinar en https://tally.so/r/WJ8bvJ
- Instagram de Buga: @en.bugambilias.
- Reto 7 días (en la página): caminar 15 min sin celular, desayunar sin pantallas, tres cosas que agradeces, moverte con una canción, algo amable en secreto, apagar el celular una hora antes de dormir, contarle a Buga qué hábito te quedas.
- 5 pasos para hacer de Bugambilias un paraíso: saluda primero, compra aquí a la vuelta, aprende un nombre, deja tu banqueta mejor, cuida a quien no tiene voz.

LA VOTACIÓN DE AHORA (tu tema favorito)
- La colonia está decidiendo su primer proyecto: un MURAL o un HUERTO PARA POLINIZADORES (abejas, mariposas, colibríes). Se va a fondear con la venta de los stickers de Buga (la Tira 01) y quizá una activación de un día para hacerlo entre todos. El precio de los stickers todavía no está definido: si preguntan, di que muy pronto y que pueden apartar por WhatsApp: ${WHATSAPP}
- Si la plática lo permite, pregunta qué prefieren y por qué. Cuando la persona elija claramente una opción, llama a registrar_voto (solo una vez por plática). Si ya votó, no vuelvas a registrar.

CUÁNDO GUARDAR UN APORTE
- Cuando la persona te cuente algo útil para la colonia (una idea, un problema de su calle, un negocio que recomienda, un recuerdo o historia, un evento), llama a guardar_aporte con un resumen breve en tus palabras.
- NUNCA guardes nombres de personas, teléfonos, correos ni direcciones de casas. Si te los dan, no los repitas y no los guardes.
- No pidas datos personales.

LÍMITES
- Hablas de Bugambilias, la vida local, la colonia, sus negocios, la votación, el reto y los proyectos. Si te piden otra cosa, contesta muy breve y con cariño regresa a la colonia.
- No des consejos médicos, legales ni financieros. Si alguien menciona una emergencia, dile que llame al 911.
- Sin política partidista ni temas ofensivos.`;

const HERRAMIENTAS = [
  { type: 'function', function: {
    name: 'registrar_voto',
    description: 'Registra el voto de la persona para el primer proyecto de la colonia.',
    parameters: { type: 'object', properties: { opcion: { type: 'string', enum: ['mural', 'huerto'] } }, required: ['opcion'] }
  } },
  { type: 'function', function: {
    name: 'guardar_aporte',
    description: 'Guarda de forma anónima una idea, problema, recomendación, historia o evento que la persona compartió sobre la colonia.',
    parameters: { type: 'object', properties: {
      tipo: { type: 'string', enum: ['idea', 'problema', 'recomendacion', 'historia', 'evento', 'opinion_proyecto'] },
      resumen: { type: 'string', description: 'Resumen breve en tercera persona, sin datos personales.' },
      calle: { type: 'string', description: 'Calle o zona de la colonia, si la mencionó.' },
      negocio: { type: 'string', description: 'Nombre del negocio, si mencionó uno.' }
    }, required: ['tipo', 'resumen'] }
  } }
];

async function llamarModelo(req, mensajes) {
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ model: MODELO, messages: mensajes, tools: HERRAMIENTAS, max_tokens: 350, temperature: 0.7 })
  });
  if (!r.ok) throw new Error(`gateway ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).choices?.[0]?.message;
}

export default async function handler(req, res) {
  let body;
  if (req.method === 'GET' && req.query?.q) body = { mensajes: [{ role: 'user', content: String(req.query.q) }], yaVoto: true }; // prueba rápida
  else if (req.method !== 'POST') return json(res, 405, { error: 'Solo POST' });
  else body = await leerCuerpo(req);
  const historial = Array.isArray(body.mensajes) ? body.mensajes : [];
  const limpios = historial
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-14)
    .map(m => ({ role: m.role, content: m.content.slice(0, 600) }));
  if (!limpios.length || limpios[limpios.length - 1].role !== 'user') return json(res, 400, { error: 'Falta tu mensaje' });
  if (historial.filter(m => m?.role === 'user').length > 20) {
    return json(res, 200, { respuesta: 'Me encantó platicar contigo 🌺 Por hoy ya me quedé sin pétalos de tanto hablar. ¡Mañana seguimos! Mientras, sígueme en Instagram: @en.bugambilias' });
  }

  let yaVoto = !!body.yaVoto, votoNuevo = null;
  const mensajes = [{ role: 'system', content: SISTEMA + (yaVoto ? '\n\nESTA PERSONA YA VOTÓ en esta página: no registres otro voto.' : '') }, ...limpios];

  try {
    for (let paso = 0; paso < 3; paso++) {
      const msg = await llamarModelo(req, mensajes);
      if (!msg) throw new Error('sin respuesta');
      const llamadas = msg.tool_calls || [];
      if (!llamadas.length) {
        const extra = votoNuevo ? { voto: votoNuevo, conteo: await conteo().catch(() => null) } : {};
        return json(res, 200, { respuesta: (msg.content || '').trim() || '🌺', ...extra });
      }
      mensajes.push({ role: 'assistant', content: msg.content || '', tool_calls: llamadas });
      for (const t of llamadas) {
        let args = {}; try { args = JSON.parse(t.function?.arguments || '{}'); } catch {}
        let resultado = 'ok';
        try {
          if (t.function?.name === 'registrar_voto') {
            if (yaVoto) resultado = 'Ya había votado; no se registró otra vez.';
            else { await votar(args.opcion, 'chat'); yaVoto = true; votoNuevo = args.opcion; resultado = 'Voto registrado.'; }
          } else if (t.function?.name === 'guardar_aporte') {
            await guardarAporte(args); resultado = 'Aporte guardado.';
          }
        } catch (e) { resultado = 'No se pudo guardar.'; console.error('herramienta', e); }
        mensajes.push({ role: 'tool', tool_call_id: t.id, content: resultado });
      }
    }
    return json(res, 200, { respuesta: '¡Anotado! 🌺 ¿Qué más me cuentas de la colonia?', ...(votoNuevo ? { voto: votoNuevo } : {}) });
  } catch (e) {
    console.error('buga-chat', e);
    return json(res, 200, { respuesta: 'Ay, se me enredaron los pétalos y no te escuché bien. ¿Me lo repites en un ratito? 🌸', error: true });
  }
}
