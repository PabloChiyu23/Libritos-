# Grupo Bella Vista · DESIGN.md

Salón de eventos, restaurante y hotel en lo alto de Zacatlán de las Manzanas, Puebla.
Sensación: cálida, festiva y orgullosa del lugar, con calidad de hotel boutique, no de cadena.
La idea central: **la vista a cualquier hora**. Todo sale del lugar real: fachadas rosa y coral,
herrería negra, piso de barro, la sierra azul de noche.

Nota: esta dirección no se basó en una biblioteca de sitios de referencia (UXKIN no está conectado);
sale de las fotos del lugar y del giro.

## Color

| Token | Valor | Uso |
| - | - | - |
| `--sierra` | `#1c2740` | Fondo de portada, hotel, barra y pie. Texto oscuro sobre claro. |
| `--sierra-2` | `#26345a` | Superficies sobre `--sierra` (hover de menú, fondos de foto). |
| `--rosa` | `#c92a62` | Color de marca. Fondo del salón y números grandes. |
| `--rosa-2` | `#a81f50` | Superficies y chips sobre `--rosa`. |
| `--coral` | `#ef8a73` | Único acento: viñetas, foco, detalles. Nunca para texto largo. |
| `--pino` | `#2e5a45` | Estado "abierto ahora" del buffet. |
| `--cal` | `#fffaf8` | Fondo claro principal (blanco de cal, no crema). |
| `--piedra` | `#f1e9e4` | Fondo secundario claro (cotizador, franjas). |
| `--tinta` | `#1d1a1f` | Texto principal sobre claro. |
| `--gris` | `#5f5a63` | Texto secundario sobre claro. |
| `--wa` | `#1fa855` | Solo botones de WhatsApp. |

Contraste: texto blanco sobre `--sierra`, `--rosa` y `--rosa-2` ≥ 4.5:1. `--coral` no se usa para texto sobre claro.
Sin modo oscuro propio: las secciones ya alternan claro y oscuro.

## Tipografía

- **Young Serif** (títulos): suave, de letrero de pueblo. Un solo peso.
- **Figtree** 400/500/600/700 (texto, botones, etiquetas).
- Escala: 13 · 15 · 17 (cuerpo) · 20 · 24 · 32 · 48 · 72–90 (portada). Títulos con interlínea 1.0–1.1; cuerpo 1.6.
- Nada en mayúsculas sostenidas, sin letras espaciadas de adorno, sin palabras sueltas en otro color.

## Espaciado y medida

- Escala de 4: 4, 8, 12, 16, 24, 32, 48, 72, 96.
- Secciones: 72 px arriba y abajo (96 en pantallas anchas).
- Ancho de contenido: 1240 px; texto corrido ≤ 60 caracteres.

## Forma y profundidad

- Radios: 999 px (botones y chips), 16–22 px (fotos y paneles). Nada más.
- Una sola sombra: la del panel del cotizador.
- Bandas de color a todo lo ancho; sin tarjetas iguales en fila.

## Componentes

- **Botón principal**: verde WhatsApp, píldora, 48 px de alto, ícono a la izquierda. Al tocar, se encoge un poco.
- **Botón secundario**: contorno de 1.5 px del color del texto.
- **Botón oscuro**: `--sierra` con texto blanco, para acciones que no son WhatsApp.
- **Chips**: píldoras para tipos de evento y opciones del cotizador (presionado = `--sierra`).
- **Franjas de horario**: fila con hora en serif, nombre y la marca "Ahora" en `--pino`.
- **Herrería**: el barandal de forja dibujado en SVG, como separador de las secciones del salón y del hotel.
- **Piso de barro**: patrón de baldosas con rombo, solo de fondo en el cotizador.
- **Reloj floral**: control de la portada; pétalos rosa y coral alrededor de la carátula.
- **Cenefa de frutas**: manzanas y peras como la pintada en el restaurante; arriba del restaurante y como viñeta en "Qué hacer en Zacatlán".
- **Neblina**: velo blanco que se mueve lento en la mañana y la noche.

## Movimiento

Una idea: la vista a tres horas (mañana, atardecer, noche), controlada con un reloj floral como el de Zacatlán.
Cambia sola cada 7 s mientras la portada está a la vista, hasta que la persona toque el reloj o deslice; el atardecer tiene las nubes en movimiento (video corto, solo con buena conexión).
Lo demás responde a lo que hace la persona o aparece una sola vez:
- la herrería se dibuja al entrar al salón,
- el 350 cuenta una vez,
- las fotos del salón se abren como cortina una vez.
Con `prefers-reduced-motion` todo queda quieto y en su estado final.

## Imágenes

- Solo fotos reales del lugar. Nada generado con IA para mostrar el lugar.
- Las fotos chicas se agrandan con SeedVR2 (Fal) sin cambiar su contenido.
- Sin fotos de menores de edad.
- Íconos: solo el de WhatsApp, en línea, del mismo color que el texto del botón.
