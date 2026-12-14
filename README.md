# 🦜 Nadie vio nada

Juego de detectives en pixel art. La noche de la feria desapareció la Guacamaya de Oro y los seis sospechosos juran que no vieron nada. Interrógalos, pilla sus mentiras y acusa antes del amanecer.

Los personajes los puede actuar una IA que corre **en tu propio equipo** con [Ollama](https://ollama.com): sin claves, sin pagos y sin enviar tus preguntas a ningún servidor.

![El pueblo](docs/img/pueblo.jpg)

| Título | Interrogatorio |
|---|---|
| ![Pantalla de título](docs/img/titulo.jpg) | ![Interrogatorio](docs/img/interrogatorio.jpg) |

## Cómo se juega

- Camina con las flechas o WASD, o toca el mapa. Con **E** o un toque hablas con quien tengas al lado.
- Tienes **20 preguntas**. Las pistas quedan en la libreta.
- Muestra una pista a quien creas que miente.
- Cada rasgo (ruana, gafas, mochila…) lo comparten dos personas: cruza lo que se vio con lo que se halló.
- Acusa a una persona con una prueba física del robo. Solo hay una oportunidad.

| | Modo demo | Juego completo |
|---|---|---|
| Qué necesitas | Navegador y Python | Además, Ollama y un modelo |
| Caso | Siempre el mismo | Nuevo en cada partida |
| Preguntas | Botones | Lo que quieras escribir |

## Jugar en tu PC

Necesitas [Python 3](https://www.python.org/downloads/) para servir los archivos.

```powershell
git clone https://github.com/luis3698/nadie-vio-nada.git
```

En Windows, doble clic en `iniciar.bat`. En otros sistemas:

```bash
python3 tools/serve.py
```

### Activar la IA

1. Instala [Ollama](https://ollama.com/download).
2. Descarga un modelo. El sugerido es Nemotron 3 Nano de NVIDIA (unos 2,8 GB):

```powershell
ollama pull nemotron-3-nano:4b
```

En una GTX 1060 de 6 GB, `nemotron-3-nano:4b` acertó el tema de 11 de 12 preguntas de prueba y respondió en cerca de 1 segundo; la primera carga puede tardar unos 45 segundos. Su español es sencillo y a veces dice cosas raras. Para probar otro modelo:

```powershell
node tools/comparar-modelos.mjs nemotron-3-nano:4b
```

3. Recarga el juego y pulsa **Jugar con IA**. Puedes elegir cualquier modelo que tengas instalado.

## La regla principal: el código decide, la IA actúa

Un modelo pequeño olvida y se contradice, así que la verdad del caso nunca depende de él:

- El código genera culpable, hora, coartadas y testimonios, y garantiza que siempre haya dos pruebas. Las pruebas automáticas lo comprueban sobre 5000 casos.
- La IA solo clasifica tu pregunta y pone la voz. El código decide qué pista se revela.
- La IA nunca recibe quién es culpable, así que no lo puede soltar por más que se lo exijas.
- El código revisa cada respuesta: si el modelo cambia u omite una hora, un nombre, un rasgo o un lugar de la pista, o improvisa una confesión, se muestra la frase original.
- La libreta guarda el texto escrito por el código, no lo que improvise el modelo.

## Desarrollo

HTML, CSS y JavaScript sin dependencias ni compilación. Los gráficos y sonidos se generan con código. Para las pruebas se necesita [Node.js](https://nodejs.org) 22 o superior:

```bash
npm test
```

| Carpeta | Contenido |
|---|---|
| `js/case` | Generador de casos |
| `js/game` | Reglas y turnos |
| `js/engines` | Motor de demo y motor de Ollama |
| `js/ui` | Mapa, diálogos, libreta y sonido |

## Licencia

[MIT](LICENSE) © Luis Gerardo Mancilla
