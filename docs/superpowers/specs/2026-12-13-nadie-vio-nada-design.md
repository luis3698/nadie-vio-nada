# Nadie vio nada: diseño

Juego de detectives en pixel art donde se interroga a los habitantes de un pueblo escribiendo libremente. Los personajes los actúa una IA local y gratuita.

## Para qué

Un proyecto para el portafolio y GitHub de Luis: innovador, que se pueda probar, y con IA de código o pesos abiertos sin ningún cobro.

## La historia

La noche de la feria, en un pueblo cafetero de montaña, desaparece la Guacamaya de Oro, el trofeo del concurso de café. El jugador tiene hasta el amanecer para descubrir quién se la llevó.

Es un robo, no un asesinato, para que sea apto para todas las edades.

Sospechosos (seis, todos originales): la panadera, el caficultor, la maestra, el músico de la banda, el tendero y la alcaldesa. Cada uno tiene nombre, forma de hablar y un secreto propio que puede no tener nada que ver con el robo.

## Cómo se juega

1. Se camina por el pueblo (vista desde arriba, teclado o toque) y se entra a hablar con alguien.
2. Se le pregunta escribiendo lo que se quiera.
3. Las pistas que suelta quedan anotadas en una libreta.
4. Se le puede mostrar una pista de la libreta a un sospechoso para desmontar una mentira.
5. Hay 20 preguntas en total. Cada pregunta o confrontación gasta una.
6. Al final se acusa a una persona y se presenta la pista que lo demuestra. Se gana solo si ambas son correctas.
7. El final cuenta lo que de verdad pasó, hora por hora.

## La regla principal: el código decide, la IA actúa

Un modelo pequeño olvida y se contradice. Por eso la verdad del caso nunca depende de él.

- **Generador del caso** (código): en cada partida elige culpable, motivo, hora y escondite; arma dónde estuvo cada persona en cada franja; reparte testimonios y secretos.
- **Garantía de solución:** todo caso generado tiene al menos dos caminos independientes para probar la culpa. Se comprueba con pruebas automáticas sobre miles de casos.
- **Fichas:** la IA recibe solo lo que ese personaje sabe, más sus mentiras. Ningún personaje inocente conoce al culpable.
- **Tema de la pregunta:** la IA la clasifica (coartada, otra persona, el trofeo, motivo, otro). El código decide qué dato se revela y la IA solo lo dice con la voz del personaje.
- **Preguntas fuera del caso:** el personaje responde con charla breve y no revela nada. Gasta la pregunta.
- **Confrontación:** el código sabe qué pistas desmienten cada mentira. Con la correcta, el personaje admite la verdad; con otra, se defiende.
- **Pistas válidas al acusar:** cualquiera que pruebe la culpa según el caso generado.
- **Libreta:** guarda el texto de la pista escrito por el código, no lo que improvisó la IA.
- Si la IA falla o no responde, se muestra una frase de reserva del personaje y no se gasta la pregunta.

## Modos

| | Demo | Completo |
|---|---|---|
| Dónde | GitHub Pages, sin instalar nada | En el PC, con Ollama |
| Caso | Uno fijo | Nuevo en cada partida |
| Preguntas | Botones con opciones | Texto libre |
| Respuestas | Escritas de antemano | Generadas por la IA |

El modo completo se abre desde el proyecto descargado, con un archivo `.bat` de doble clic. Desde GitHub Pages no, porque una página publicada que llama a la IA de tu PC exige configurar Ollama a mano y el navegador puede bloquearlo.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Web + Ollama, con modo demo (elegido)** | Ligero, modelos intercambiables, demo para todos | La IA requiere instalar Ollama |
| B. IA dentro del navegador (WebLLM) | Nada que instalar | Descarga pesada, requiere navegador y tarjeta compatibles, menos modelos |
| C. Escritorio en Python | Sigue a `voz-a-texto` | No se prueba desde la web |

## Técnica

- HTML, CSS y JavaScript sin frameworks ni compilación. El pueblo se dibuja en `canvas`.
- Gráficos y sonidos propios, generados con código.
- Ollama por su API local. Se elige el modelo entre los instalados.
- Modelo inicial: `nemotron-3-nano:4b` (unos 2,8 GB). Antes de fijarlo se compara en español con uno o dos modelos pequeños alternativos.
- Equipo de referencia: GTX 1060 de 6 GB y 16 GB de RAM.
- El texto del jugador y de la IA se muestra siempre como texto plano.
- Pruebas con `node --test` para el generador, la libreta, la acusación y el cliente de IA (con una IA simulada).
- README en español con capturas, instalación y explicación de la regla principal. Licencia MIT.

## Objetivos y límites

**Se logra si:** la demo se puede terminar desde un enlace; en el modo completo cada partida tiene un caso distinto y resoluble; y una respuesta tarda pocos segundos en el equipo de referencia (por medir).

**Fuera de esta versión:** cuentas, multijugador, guardado en la nube, voz, otros idiomas y más de un pueblo.

**Sería un fracaso si:** un personaje regala el culpable, el caso no tiene solución, o la IA se siente como un adorno.

## Libre para quien construya

Nombres de los personajes, distribución del mapa, paleta, música y redacción de los diálogos de la demo.
