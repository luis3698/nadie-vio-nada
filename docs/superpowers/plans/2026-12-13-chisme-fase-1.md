# El pueblo chismea, fase 1: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El caso 1 se juega sembrando rumores y cazando deslices, desde un mapa de casos con progreso.

**Architecture:** Un motor de chisme sin pantalla (`js/rumor/`) vive dentro del estado de la partida y avanza con cada pregunta. Las reacciones las escribe el código y se muestran tal cual, en demo y con IA.

**Tech Stack:** HTML, CSS y JavaScript sin dependencias, `localStorage`, `node --test`, Ollama opcional.

**Spec:** `docs/superpowers/specs/2026-12-13-el-pueblo-chismea-design.md`

## Global Constraints

- El código decide, la IA actúa. Rumores, reacciones y deslices los escribe el código.
- 3 rumores por caso; el rumor avanza un paso cada 2 preguntas.
- El culpable destruye el rastro al oír su tercer rumor. Siempre quedan dos caminos.
- Estrellas: resolver; usar 14 preguntas o menos; alerta menor que 3.
- Sin sangre ni escenas fuertes. Texto en español, siempre con `textContent`.
- Sin dependencias. Commits locales en la rama `construccion`; publicar requiere permiso.

## Review Focus

1. Recargar a mitad de caso o `localStorage` corrupto o bloqueado: el juego abre con el caso 1 disponible. Tarea 3.
2. Falla la IA justo cuando el rumor iba a avanzar: ni se gasta la pregunta ni avanza el rumor. Tarea 2.
3. Marcar "¿Cómo lo sabe?" dos veces en la misma frase: cuesta una sola vez. Tarea 2.
4. Sembrar un rumor a quien ya lo oyó, o sin rumores: se rechaza sin gastar. Tarea 2.
5. Quedarse sin preguntas con reacciones sin leer: se pueden leer y acusar. Tarea 2.

## Tipos nuevos

```js
// Case += network: { [suspectId]: suspectId[] }      // simétrica y conexa, 2 o 3 vecinos
//         detail:  { id, text, said }                // lo que solo el culpable sabe
// Rumor: { id, object, place, origin }
// Line:  { id, who, rumorId, kind, text, challenged } // kind: 'repite'|'nervios'|'desliz'|'encubre'|'eco'
// game.gossip = { left: 3, rumors: Rumor[], heard: { [suspectId]: rumorId[] }, lines: Line[], alert: 0, ticks: 0 }
```

`eco` es la trampa honesta: un vecino de quien halló o vio algo lo repite como si lo supiera. Parece un desliz, pero la red lo explica.

### Task 1: Red de confianza y detalle secreto

**Files:** Modify `js/case/generate.js`, `js/data/village.js`; Test `tests/network.test.js`

**Interfaces:** Produces: `Case.network`, `Case.detail`; `DETAILS`, `RUMOR_OBJECTS` (`guante, boton, moneda, panuelo`, con `{id, name}`)

- [ ] **Step 1:** Pruebas sobre 5000 semillas: `la red es simétrica`; `todos están conectados`; `cada quien tiene 2 o 3 vecinos`; `el detalle secreto no aparece en ningún texto público, coartada ni testimonio`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Red = anillo barajado más una cuerda. Al menos cuatro `DETAILS` sobre la escena (la vitrina sin romper, el costal, etc.).
- [ ] **Step 4:** `npm test` → PASS. Commit `feat: red de confianza`.

### Task 2: Motor del chisme

**Files:** Create `js/rumor/rumor.js`, `js/rumor/lines.js`; Modify `js/game/state.js`, `js/game/controller.js`; Test `tests/rumor.test.js`

**Interfaces:**
- Consumes: `Case.network`, `Case.detail`, `createGame`, `createController`
- Produces: `sow(game, suspectId, {object, place}) -> Line` (gasta 1 pregunta y 1 rumor)
- Produces: `advance(game) -> Line[]` (la llama `spend`; propaga en cada tick par)
- Produces: `challenge(game, lineId) -> { caught: boolean, explanation: string, facts: Clue[] }` (gasta 1; un desliz añade la pista `{id:'desliz', proves: culprit}`)
- Produces: `controller.sow(suspectId, rumor)`, `controller.challenge(lineId)` con la forma `{ok, text, facts, error?}`

- [ ] **Step 1:** Pruebas: `sembrar gasta pregunta y rumor y da reacción`; `avanza solo cada 2 preguntas y solo a vecinos`; `el culpable comete un desliz la primera vez`; `el desliz marcado es una prueba que gana`; `marcar otra frase gasta y no anota`; `marcar dos veces cuesta una`; `tercer rumor al culpable destruye el rastro`; `con el rastro destruido aún se puede ganar` (5000 semillas); `ningún inocente dice el detalle secreto`; `el eco viene de un vecino de quien sabe el dato`; `rumor repetido o sin rumores lanza Error sin gastar`; `si la IA falla, el rumor no avanza`; `sin preguntas aún se puede acusar`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. Frases por persona y tipo en `lines.js`. El borrador del controlador pasa a ser `structuredClone` del estado, para incluir `gossip`.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat: motor del chisme`.

### Task 3: Casos, progreso y estrellas

**Files:** Create `js/data/cases.js`, `js/game/progress.js`; Test `tests/progress.test.js`

**Interfaces:**
- Produces: `CASES: {id:1..5, title, crime, intro, outro, demoSeed, ready}[]` (solo el 1 con `ready: true`)
- Produces: `starsFor(game, won) -> 0..3`
- Produces: `createProgress(storage) -> { isOpen(id), stars(id), record(id, stars), reset() }`

- [ ] **Step 1:** Pruebas: `al empezar solo el 1 está abierto`; `ganar abre el siguiente`; `perder no abre nada`; `no se pierden estrellas al repetir`; `datos corruptos equivalen a empezar`; `storage que lanza Error no rompe`; `estrellas según preguntas y alerta`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementar. **Step 4:** `npm test` → PASS. Commit `feat: progreso por casos`.

### Task 4: Pendientes de la versión anterior

**Files:** Modify `js/case/generate.js`, `js/engines/ollama.js`; Test `tests/generate.test.js`, `tests/ollama.test.js`

- [ ] **Step 1:** Pruebas: `al menos cuatro personas tienen testimonios sobre ellas` (5000 semillas); `un tiempo agotado dice "La IA tardó demasiado"`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Testimonios que confirman coartadas ciertas, sin romper las garantías existentes; distinguir `TimeoutError`. **Step 4:** `npm test` → PASS. Commit `fix: testimonios neutros y aviso de espera`.

### Task 5: Interfaz

**Files:** Create `js/ui/cases.js`, `js/ui/board.js`; Modify `index.html`, `css/style.css`, `js/main.js`, `js/ui/dialog.js`, `js/ui/map.js`, `js/ui/notebook.js`

**Interfaces:** Consumes: todo lo anterior.

- [ ] **Step 1:** Mapa de casos (candados, estrellas, borrar progreso), introducción y cierre.
- [ ] **Step 2:** En el diálogo: armar un rumor (objeto y lugar), reacciones con botón "¿Cómo lo sabe?", aviso en el mapa de quién tiene algo que decir.
- [ ] **Step 3:** Tablero con la red descubierta y las pistas; botón para salir al mapa; contador de rumores.
- [ ] **Step 4:** En el navegador: terminar el caso 1 usando un desliz, comprobar candados y estrellas tras recargar, móvil 375×812, consola sin errores. Commit `feat: interfaz del chisme`.

### Task 6: Cierre de la fase

**Files:** Modify `README.md`, `docs/img/`

- [ ] **Step 1:** Jugar una partida con `nemotron-3-nano:4b`. Actualizar README y capturas.
- [ ] **Step 2:** `npm test` → PASS. Commit `docs: fase 1`.
