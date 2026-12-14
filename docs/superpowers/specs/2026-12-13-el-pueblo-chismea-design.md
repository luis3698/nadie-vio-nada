# Nadie vio nada 2: el pueblo chismea

Amplía el juego actual a cinco casos encadenados. La novedad central: lo que el jugador dice viaja por el pueblo, y puede usar rumores como carnada.

Se apoya en el diseño original (`2026-12-13-nadie-vio-nada-design.md`). Sigue vigente la regla principal: el código decide, la IA actúa.

## Para qué

Que el juego se sienta profesional y propio: algo para enseñar en el portafolio y GitHub que no sea "otro chat con personajes".

## La mecánica: el chisme

- **Red de confianza.** Cada persona habla con dos o tres. El jugador la va descubriendo y la ve en su tablero.
- **Sembrar un rumor.** Se arma con piezas: qué se halló, sobre quién o en qué lugar. Hay 3 rumores por caso. No es texto libre, para que el código pueda seguirlo sin equivocarse.
- **El rumor viaja.** Cada dos preguntas avanza un paso por la red.
- **Reacciones.** Quien lo recibe reacciona según su papel: lo repite, se asusta, cambia su coartada, busca a un cómplice o esconde algo.
- **El desliz.** El culpable a veces añade un detalle que nadie dijo ("¿era el guante negro?"). El jugador debe notarlo y marcarlo; el juego no lo señala.
- **Alerta.** Cada reacción del culpable a un rumor sube su alerta. Con alerta alta destruye una prueba. Siempre quedan al menos dos caminos para resolver.
- Los deslices y los rumores los escribe el código. La IA puede dar tono, pero si cambia un dato se muestra la frase original.

## Los cinco casos

| # | Caso | Escenario | Mecánica nueva | Para ganar |
|---|---|---|---|---|
| 1 | La Guacamaya de Oro (robo) | El pueblo en feria | Sembrar rumores y cazar deslices | Culpable y prueba |
| 2 | La cosecha arruinada (sabotaje) | Finca cafetera | Rastrear la cadena: "¿quién le contó?" | Culpable y prueba |
| 3 | El concurso amañado (fraude) | Feria y casa de catación | Dos cómplices; dar versiones distintas a cada uno los delata | Los dos cómplices y prueba |
| 4 | La profe no llegó (desaparición) | Noche de niebla | Reloj: hay que encontrarla antes del amanecer | Responsable y lugar |
| 5 | El último tinto (asesinato) | Hacienda aislada por la tormenta | El culpable siembra sus propios rumores para incriminar a otro | Culpable, prueba y rumor falso |

- Sin sangre ni escenas fuertes. Nadie maltrata a la profe: la encuentran sana.
- **Reparto recurrente:** los seis vecinos vuelven en cada caso, con secretos nuevos. Como la profe desaparece en el 4 y en el 5 la víctima es un juez de café visitante, esos casos añaden un personaje invitado.
- Cada caso genera culpable, motivo y pistas distintos en cada partida completa.

## Progreso

- Solo el caso 1 empieza abierto. Ganar uno abre el siguiente.
- Hasta 3 estrellas por caso: resolverlo; hacerlo dentro del presupuesto de preguntas; y sin llevar la alerta al máximo.
- Se guarda en el navegador, con opción de borrar el progreso. La demo y el juego con IA comparten progreso.
- Perder permite reintentar el mismo caso.

## Acabado

- Mapa de casos con candados y estrellas.
- Escena de introducción y de cierre por caso, con texto y pixel art.
- Tablero de detective: fichas, red de confianza y pistas que se unen con hilo.
- Personajes con animación al caminar y gestos al reaccionar; indicador visible de por dónde va un rumor ya descubierto.
- Música y ambiente propios por escenario, generados con código, con control de volumen.
- Pausa, salir al mapa y reiniciar caso.
- Se corrigen los tres detalles pendientes: orientación de "¿Qué sabe de…?", salida a mitad de partida y aviso de tiempo agotado.

## Modos

Los cinco casos existen en los dos modos. En la demo cada caso es fijo y se pregunta con botones. Con IA el caso cambia y se pregunta con texto libre.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. El pueblo chismea (elegido)** | Estrategia propia, encaja con el nombre, el código controla todo | La más difícil de equilibrar |
| B. Careos entre sospechosos | Vistoso | El modelo pequeño desvaría en diálogos largos |
| C. Noche en tiempo real | Tensión | Premia rapidez más que deducción |

## Técnica

- Misma base: HTML, CSS y JavaScript sin dependencias; `node --test`; Ollama opcional.
- Un motor común (red, rumores, reacciones, alerta) y cada caso definido como datos.
- El motor no depende de la pantalla, para simular miles de partidas.
- Pruebas por caso sobre miles de semillas: siempre tiene solución, ningún dato suelto señala al culpable, y los rumores nunca lo dejan sin salida.
- Las capturas y el README se actualizan.

## Entrega por fases

Cada fase queda jugable y la pruebas antes de seguir:

1. Motor del chisme, mapa de casos y caso 1 renovado.
2. Casos 2 y 3.
3. Casos 4 y 5.
4. Acabado final, README y publicación (con tu permiso).

## Límites

**Fuera:** cuentas, multijugador, nube, voz y otros idiomas.

**Sería un fracaso si:** el rumor fuera un adorno que se puede ignorar; el desliz fuera tan obvio o tan oculto que dé igual; o un caso quedara sin solución.

## Por comprobar jugando

El ritmo del rumor, el límite de 3 y el presupuesto de estrellas son valores iniciales. Se ajustan después de jugar la fase 1.

## Libre para quien construya

Diseño de los mapas, personajes invitados, redacción, paletas y música.
