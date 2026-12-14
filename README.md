# 🦜 Nadie vio nada

**[▶ Jugar la demo en el navegador](https://luis3698.github.io/nadie-vio-nada/)**

Juego de detectives en pixel art donde **lo que dices corre por el pueblo**. Cinco casos encadenados en La Cumbre, donde todos juran que no vieron nada y todos hablan de más.

Los personajes los puede actuar una IA que corre **en tu propio equipo** con [Ollama](https://ollama.com): sin claves, sin pagos y sin enviar tus preguntas a ningún servidor.

![Escena del primer caso](docs/img/escena.jpg)

## Qué lo hace distinto

- **El chisme es un arma.** Sueltas un rumor, viaja de vecino en vecino y cada quien reacciona según lo que sabe.
- **Nadie habla en frío.** Quien vio algo lo cuenta cuando le llega un rumor sobre el lugar donde estaba, o cuando ya se pilló a alguien mintiendo. Preguntar lo mismo a todos no sirve.
- **Tú atas los hilos.** El tablero no saca conclusiones por ti.

## Casos

Cada uno se abre al ganar el anterior y trae su escenario, su música y una mecánica propia.

| # | Caso | Mecánica | Para ganar |
|---|---|---|---|
| 1 | La Guacamaya de Oro (robo) | Deslices | Culpable y prueba |
| 2 | La cosecha arruinada (sabotaje) | Seguir la cadena: «¿quién le contó?» | Quién inventó el chisme |
| 3 | El concurso amañado (fraude) | Versiones distintas para dos cómplices | Los dos y la prueba |
| 4 | La profe no llegó (desaparición) | Reloj hasta el amanecer | Responsable, prueba y lugar |
| 5 | El último tinto (asesinato) | Rumores sembrados por el culpable | Culpable, prueba y rumor falso |

Sin sangre ni escenas fuertes.

| El pueblo | Un interrogatorio | El tablero |
|---|---|---|
| ![Pueblo](docs/img/pueblo.jpg) | ![Interrogatorio](docs/img/interrogatorio.jpg) | ![Tablero](docs/img/tablero.jpg) |

## Cómo se juega

- Camina con las flechas o WASD, o toca el mapa. Con **E** o un toque hablas con quien tengas al lado. Con **P**, pausa.
- Tienes **20 preguntas** (18 en el caso contrarreloj) y **3 rumores**. Visita a quien tenga un **!** en el mapa.
- Todos reaccionan dando una razón. Si alguien sabe algo que no podría saber, pulsa **«¿Cómo lo sabe?»**; fallar cuesta 3 preguntas.
- Muestra una pista a quien creas que miente.
- Ojo: un vecino puede repetir lo que de verdad le contaron, y si el culpable oye tres rumores destruye una prueba.
- Acusas una sola vez. Ganas hasta 3 estrellas: resolver, gastar pocas preguntas y no alarmar del todo al culpable.

| | Modo demo | Juego completo |
|---|---|---|
| Qué necesitas | Navegador y Python | Además, Ollama y un modelo |
| Los casos | Fijos | Nuevos en cada partida |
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

- El código genera culpable, hora, coartadas y testimonios, y garantiza que cada caso tenga solución. Las pruebas automáticas lo comprueban sobre miles de casos.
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
| `js/game` | Reglas, turnos y progreso |
| `js/rumor` | Motor del chisme |
| `js/engines` | Motor de demo y motor de Ollama |
| `js/ui` | Mapa, escenas, diálogos, tablero, sonido y música |

## Licencia

[MIT](LICENSE) © Luis Gerardo Mancilla
