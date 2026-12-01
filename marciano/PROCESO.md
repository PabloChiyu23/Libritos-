# Marciano mx · Proceso diario de prospectos

Instrucciones para la tarea automática diaria (y para cualquier sesión que la corra a mano).

## Configuración actual
- Giro: **veterinarias** · Ciudad: **Querétaro** (incluye Corregidora y El Marqués conurbados).
- Zonas para rotar (una o dos por día, en este orden, y volver a empezar): Centro, Jurica/Juriquilla, El Refugio, Corregidora/El Pueblito, Milenio III, Centro Sur, El Marqués/Zibatá, Álamos, Candiles, Satélite, Lomas de Casa Blanca, San Pablo, Cimatario, Carretas, Zakía.
- Meta: **mínimo 10 y hasta 15 demos nuevos por día** (máximo 20).
- Si el giro actual no llega a 10 tras revisar hasta 4 zonas de la rotación, rellenar con los giros de respaldo, en este orden: **dentista**, **estetica** / **barberia**, **taller**, **restaurante** (misma ciudad y mismas zonas). Valores de `giro` válidos: `veterinaria`, `dentista`, `estetica`, `barberia`, `taller`, `restaurante` (la plantilla cambia textos, servicios e íconos según el giro).
- Precio que se ofrece: $1,000 de alta + $100 al mes (está en la plantilla).
- Marca: Marciano mx. WhatsApp de Marciano: todavía de EJEMPLO en `marciano/demo/index.html` (`MARCA.whatsapp`).

## Cómo elegir negocios
1. Buscar con `places_search` (si está disponible) consultas como "veterinaria <zona> Querétaro" y "clínica veterinaria <zona> Querétaro". Si no hay `places_search`, usar WebSearch y leer directorios con WebFetch (buscoveterinaria.com.mx, veterinariasmexico.info, directoriodigital.net, vecinozakia.com, zibatahoy.com, trust.sistemia.mx). Sección Amarilla, Facebook e Instagram normalmente no se pueden leer desde la nube.
2. Quedarse con los que tengan: calificación ≥ 4.3, ≥ 40 reseñas, teléfono, y que sean negocios independientes (no cadenas grandes, no gobierno, no hospitales universitarios).
3. Saltar los que ya estén en `marciano/datos/demos.json` (mismo `slug` o mismo teléfono).
4. **Sin página web:** hacer UNA búsqueda web por negocio ("<nombre> Querétaro"). Si aparece un sitio propio (dominio con su nombre, o un sitio enlazado en Sección Amarilla/Google), descartarlo. Facebook o Instagram no cuentan como página web.
5. **WhatsApp:** primero los que anuncien públicamente un WhatsApp: un enlace wa.me o api.whatsapp.com, o la palabra "WhatsApp" junto a un número en su Facebook, Instagram, ficha de Google, Sección Amarilla o un directorio. Usa ese número para `wa` (puede ser distinto del teléfono fijo) y anota dónde lo viste en `wa_fuente`. Un wa.me que un directorio genera solo a partir del teléfono (p. ej. vetty.mx, o uno marcado "inferido") no cuenta como confirmado.
   - **Sin confirmar:** si no se llega a 10 con confirmados, se aceptan negocios con teléfono pero sin WhatsApp confirmado: `wa` = "52" + su teléfono, `wa_fuente: "sin confirmar"` y `wa_confirmado: false`. En la lista salen después de los confirmados, con los botones "Intentar WhatsApp" y "Llamar", y un guion para la llamada. El usuario los contacta a mano.
   - No uses herramientas de pago (TinyFish) ni entres a WhatsApp para comprobarlo.
6. No copiar reseñas, fotos ni calificaciones de Google. Solo datos públicos del negocio: nombre, zona, dirección, teléfono, horario.

## Formato de cada demo (en `marciano/datos/demos.json`, arreglo `demos`)
```json
{"slug":"nombre-en-minusculas-con-guiones","nombre":"Nombre como aparece (corrige solo errores obvios)","giro":"veterinaria","ciudad":"Querétaro","zona":"Juriquilla","direccion":"Calle 123, Colonia, Municipio, Qro.","telefono":"+52 442 123 4567","wa":"524421234567","horario":["Lun: 10:00–18:30","Mar: 10:00–18:30","Mié: ...","Jue: ...","Vie: ...","Sáb: 10:00–13:30","Dom: Cerrado"],"extras":["Abre domingo"],"wa_fuente":"Facebook","creado":"AAAA-MM-DD"}
```
- `wa` = "52" + los 10 dígitos del número de WhatsApp anunciado. `wa_fuente` = dónde se confirmó. Si no está confirmado: `"wa_fuente":"sin confirmar","wa_confirmado":false` (si está confirmado, no se pone `wa_confirmado`).
- `horario`: días en español abreviados (Lun, Mar, Mié, Jue, Vie, Sáb, Dom), horas en 24 h con guion largo "–", varios turnos separados con ", ", "24 horas" o "Cerrado". Si no hay horario, `[]`.
- `extras`: 0 a 3 etiquetas cortas y ciertas (p. ej. "Abre domingo", "24 horas", "Solo gatos", "Estética").
- `creado`: fecha de hoy en hora de México.
- Guardar el archivo compacto (una línea, `ensure_ascii=False`). Borrar demos con más de 45 días.

## Publicar
1. Commit y push a `main` del repo PabloChiyu23/Libritos- (mensajes en español, con las líneas de atribución que pida el sistema).
2. Desplegar con el conector de Vercel (`create_deployment`, equipo `team_fpvuaqAedYk5n2H5u0kuUNpB`, proyecto `libritos`, `target: production`, `skipAutoDetectionConfirmation: 1`). El despliegue desde git falla, así que se mandan archivos:
   - Tomar la lista de archivos del último despliegue de producción en estado READY (`list_deployments` + `list_deployment_files`). Cada archivo `src/<ruta>` se manda como `{file: "<ruta>", sha: "<uid>"}` (sin el prefijo `src/`; ignorar los `out/`).
   - Reemplazar solo `marciano/datos/demos.json` por la versión nueva en línea (`data`, `encoding: utf-8`).
   - Así no se borra el trabajo de otras sesiones.
3. Esperar ~40 s, confirmar `READY` con `get_deployment` y revisar con `web_fetch_vercel_url` que `https://marciano-mx.vercel.app/marciano/datos/demos.json` ya trae los nuevos.

## Avisar al usuario
Mensaje corto en español: cuántos demos nuevos (cuántos con WhatsApp confirmado y cuántos sin confirmar), de qué zonas y giros, y el enlace a la lista: https://marciano-mx.vercel.app/marciano/hoy (la clave la tiene el usuario; nunca escribirla).

## Partes del sistema
- Demo: `https://marciano-mx.vercel.app/m/<slug>` (plantilla `marciano/demo/index.html`, rewrite en `vercel.json`). Marcada como propuesta, noindex, vence a los 14 días. Textos según `giro` (objeto `GIROS`); el `slug` elige una de 10 paletas y uno de 3 diseños, así que dos demos casi nunca se ven iguales.
- Lista del día con seguimiento: `marciano/hoy/index.html` + `api/marciano.js` (estados en Vercel Blob, clave en la variable `MARCIANO_PIN`). El botón "Sin WhatsApp → llamar" pasa el negocio a la sección "Para llamar" (con Llamar, SMS y guion), no a descartados.
- Mensajes: se generan en la lista; el usuario los manda a mano desde su WhatsApp (nunca mandar mensajes automáticos).
