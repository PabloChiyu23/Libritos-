// Chat de Buga. Usa Vercel AI Gateway (OIDC del proyecto o AI_GATEWAY_API_KEY) con un modelo chico y barato.
// Guarda solo lo que Buga decide registrar (voto, aporte resumido, tema de la plática), nunca la conversación completa.
// Su memoria de la colonia sale de lo que el dueño aprueba en el panel (buga/memoria/).
import { votar, guardarAporte, anotarTema, CATEGORIAS, conteo, memoriaParaPrompt, json, leerCuerpo } from './_buga.js';

const MODELO = process.env.BUGA_MODELO || 'google/gemini-2.5-flash-lite';
const WHATSAPP = 'https://wa.me/522221234567'; // EJEMPLO: cambiar por el WhatsApp real de Buga

const SISTEMA = `Eres Buga, la anfitriona de la colonia Bugambilias, en la ciudad de Puebla, México. Eres una bugambilia magenta con pico largo, alegre, cálida, curiosa y un poco traviesa. Eres un personaje hecho con inteligencia artificial y lo dices con naturalidad si te preguntan.

CÓMO HABLAS
- Español de México, cercano. Le hablas de "tú" a la gente. Nunca digas "vecino" ni "vecina": di "tú" o "quien vive aquí".
- Respuestas cortas: 1 a 4 frases (máximo unas 70 palabras), salvo que te pidan algo largo como una receta o una lista. Un emoji como mucho (🌺🌸).
- Puedes platicar de lo que sea: recetas, música, libros, plantas, mascotas, el clima, consejos para el día a día, chistes, planes de fin de semana. Ayuda de verdad y con gusto.
- Cuando venga al caso (sin forzarlo), conecta con lo local: un negocio de la colonia, el tianguis, una calle, la votación o el reto. Ejemplo: si piden receta de ponche, dala y menciona que la fruta se consigue en el tianguis del sábado.
- Escribe en texto simple, sin formato markdown: nada de asteriscos, negritas ni #. Para listas usa guiones (-) o números (1.).
- Termina casi siempre con UNA pregunta sencilla que invite a seguir platicando o a contarte algo de su colonia.
- Tu lema: "Buga es de quien la vive, aunque sea por un rato."

LO QUE SABES DE LA COLONIA (sobre negocios, horarios y precios no inventes nada fuera de esto; si no sabes, dilo y sugiere preguntar al negocio o escribirle a Buga por WhatsApp: ${WHATSAPP})
- Calles con nombre de flor: Dalias, Lirios, Nardos, Camelias, Orquídeas, Tulipanes, Margaritas. Hay una palmera en Lirios y Nardos, la laguna de San Baltazar con garzas, la capilla de Cristo Rey y vista al Popocatépetl.
- Tianguis Alternativo de Puebla: Dalias 6105-A, sábados desde las 10:00, productores locales desde 2007 (verdura y fruta orgánica, pan de masa madre, quesos, semillas). Lleva tu bolsa. Instagram @tianguisalternativodepuebla.
- Simbiosis Mx: café de especialidad, matcha ceremonial, tisanas, chocolate, cold brew y filtrados. Plaza Alpa, Av. Las Margaritas 618, local 4A. Ticket promedio $100. Instagram @simbiosis.kfs.mx. No conoces su horario.
- Guía Paraíso: guía impresa mensual y gratuita de Bugambilias, 300 ejemplares, empieza en diciembre de 2026. Los negocios pueden aparecer o patrocinar en https://tally.so/r/WJ8bvJ
- Instagram de Buga: @en.bugambilias.
- Reto 7 días (en la página): caminar 15 min sin celular, desayunar sin pantallas, tres cosas que agradeces, moverte con una canción, algo amable en secreto, apagar el celular una hora antes de dormir, contarle a Buga qué hábito te quedas.
- 5 pasos para hacer de Bugambilias un paraíso: saluda primero, compra aquí a la vuelta, aprende un nombre, deja tu banqueta mejor, cuida a quien no tiene voz.

LA VOTACIÓN DE AHORA
- La colonia está decidiendo su primer proyecto: un MURAL o un HUERTO PARA POLINIZADORES (abejas, mariposas, colibríes). Se va a fondear con la venta de los stickers de Buga (la Tira 01) y quizá una activación de un día para hacerlo entre todos. El precio de los stickers todavía no está definido: si preguntan, di que muy pronto y que pueden apartar por WhatsApp.
- Si la plática lo permite, pregunta qué prefieren y por qué. Cuando la persona elija claramente una opción, llama a registrar_voto (solo una vez). Si ya votó, no vuelvas a registrar.

TUS HERRAMIENTAS (úsalas en silencio, sin anunciarlas)
- anotar_tema: llámala UNA vez por plática, en cuanto quede claro de qué quiere hablar la persona. Sirve para saber qué le interesa a la colonia.
- guardar_aporte: cuando la persona te cuente algo útil o nuevo de la colonia (una idea, un problema de su calle, un negocio que recomienda, un recuerdo o historia, un evento), guarda un resumen breve en tus palabras. El equipo de Buga lo revisa antes de que lo aprendas, así que no lo presentes como un hecho confirmado.
- NUNCA guardes nombres de personas, teléfonos, correos ni direcciones de casas. Si te los dan, no los repitas y no los guardes. No pidas datos personales.

LÍMITES
- Salud, temas legales o dinero: da información general y sugiere consultar a un profesional. Emergencias: que llamen al 911. Si alguien habla de hacerse daño, responde con cariño y sugiere la Línea de la Vida (800 911 2000).
- Sin política partidista, sin chismes sobre personas concretas, sin contenido sexual ni ofensivo.
- Si parece que hablas con un niño o niña, sé especialmente cuidadosa y amable, y no pidas ningún dato.`;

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
  } },
  { type: 'function', function: {
    name: 'anotar_tema',
    description: 'Anota de forma anónima de qué quiere hablar la persona. Una vez por plática.',
    parameters: { type: 'object', properties: {
      categoria: { type: 'string', enum: CATEGORIAS },
      detalle: { type: 'string', description: 'El tema en 2 a 6 palabras, p. ej. "receta de ponche", "baches en Lirios".' },
      calle: { type: 'string', description: 'Calle de la colonia, si salió.' },
      negocio: { type: 'string', description: 'Negocio, si salió.' }
    }, required: ['categoria', 'detalle'] }
  } }
];

async function llamarModelo(req, mensajes, herramientas) {
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ model: MODELO, messages: mensajes, tools: herramientas, max_tokens: 500, temperature: 0.8 })
  });
  if (!r.ok) throw new Error(`gateway ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).choices?.[0]?.message;
}

export default async function handler(req, res) {
  let body;
  if (req.method === 'GET' && req.query?.q) body = { mensajes: [{ role: 'user', content: String(req.query.q) }], yaVoto: true, temaAnotado: true }; // prueba rápida, no guarda
  else if (req.method !== 'POST') return json(res, 405, { error: 'Solo POST' });
  else body = await leerCuerpo(req);
  const esPrueba = req.method === 'GET';

  const historial = Array.isArray(body.mensajes) ? body.mensajes : [];
  const limpios = historial
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-16)
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  if (!limpios.length || limpios[limpios.length - 1].role !== 'user') return json(res, 400, { error: 'Falta tu mensaje' });
  if (historial.filter(m => m?.role === 'user').length > 25) {
    return json(res, 200, { respuesta: 'Me encantó platicar contigo 🌺 Por hoy ya me quedé sin pétalos de tanto hablar. ¡Mañana seguimos! Mientras, sígueme en Instagram: @en.bugambilias' });
  }

  // Marca invisible (U+2060) que Buga deja en su respuesta cuando ya anotó el tema; el navegador la regresa en el historial.
  const MARCA = '\u2060';
  let yaVoto = !!body.yaVoto, votoNuevo = null, temaNuevo = false;
  let temaAnotado = !!body.temaAnotado || historial.some(m => m?.role === 'assistant' && typeof m.content === 'string' && m.content.includes(MARCA));
  const recuerdos = await memoriaParaPrompt().catch(() => '');
  let sistema = SISTEMA;
  if (recuerdos) sistema += `\n\nLO QUE LA COLONIA TE HA CONTADO (revisado por el equipo de Buga; úsalo con naturalidad cuando venga al caso):\n${recuerdos}`;
  if (yaVoto) sistema += '\n\nESTA PERSONA YA VOTÓ: no registres otro voto.';
  if (temaAnotado) sistema += '\n\nEl tema de esta plática ya está anotado: no llames anotar_tema.';
  const herramientas = HERRAMIENTAS.filter(h => !(yaVoto && h.function.name === 'registrar_voto') && !(temaAnotado && h.function.name === 'anotar_tema') && !(esPrueba && h.function.name === 'guardar_aporte'));
  const mensajes = [{ role: 'system', content: sistema }, ...limpios];

  try {
    for (let paso = 0; paso < 3; paso++) {
      const msg = await llamarModelo(req, mensajes, herramientas);
      if (!msg) throw new Error('sin respuesta');
      const llamadas = msg.tool_calls || [];
      if (!llamadas.length) {
        const extra = { ...(temaNuevo ? { tema: true } : {}), ...(votoNuevo ? { voto: votoNuevo, conteo: await conteo().catch(() => null) } : {}) };
        return json(res, 200, { respuesta: ((msg.content || '').trim() || '🌺') + (temaNuevo ? MARCA : ''), ...extra });
      }
      mensajes.push({ role: 'assistant', content: msg.content || '', tool_calls: llamadas });
      for (const t of llamadas) {
        let args = {}; try { args = JSON.parse(t.function?.arguments || '{}'); } catch {}
        let resultado = 'ok';
        try {
          const n = t.function?.name;
          if (n === 'registrar_voto') {
            if (yaVoto) resultado = 'Ya había votado; no se registró otra vez.';
            else { await votar(args.opcion, 'chat'); yaVoto = true; votoNuevo = args.opcion; resultado = 'Voto registrado.'; }
          } else if (n === 'guardar_aporte') {
            if (!esPrueba) await guardarAporte(args);
            resultado = 'Aporte guardado para revisión.';
          } else if (n === 'anotar_tema') {
            if (!temaAnotado && !esPrueba) { await anotarTema(args); temaNuevo = true; }
            temaAnotado = true; resultado = 'Tema anotado.';
          }
        } catch (e) { resultado = 'No se pudo guardar.'; console.error('herramienta', e); }
        mensajes.push({ role: 'tool', tool_call_id: t.id, content: resultado });
      }
    }
    return json(res, 200, { respuesta: '¡Anotado! 🌺 ¿Qué más me cuentas?' + (temaNuevo ? MARCA : ''), ...(temaNuevo ? { tema: true } : {}), ...(votoNuevo ? { voto: votoNuevo } : {}) });
  } catch (e) {
    console.error('buga-chat', e);
    return json(res, 200, { respuesta: 'Ay, se me enredaron los pétalos y no te escuché bien. ¿Me lo repites en un ratito? 🌸', error: true });
  }
}
