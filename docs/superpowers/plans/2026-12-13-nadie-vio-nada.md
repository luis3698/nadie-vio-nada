# Nadie vio nada: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un juego de detectives pixelado, jugable como demo web y, con Ollama, con interrogatorio libre.

**Architecture:** El código genera el caso y decide qué pista se revela. Un "motor" intercambiable (plantillas o Ollama) solo interpreta la pregunta y pone la voz. La interfaz no conoce cuál de los dos está usando.

**Tech Stack:** HTML, CSS y JavaScript (módulos ES, `canvas`, Web Audio), `node --test`, Ollama, `python -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-13-nadie-vio-nada-design.md`

## Global Constraints

- Sin frameworks, dependencias ni compilación.
- Todo el texto visible en español. Apto para todas las edades.
- Gráficos y sonidos originales, generados con código.
- 20 preguntas; cada pregunta o confrontación gasta una; un fallo de la IA no gasta.
- Texto del jugador y de la IA siempre con `textContent`, nunca `innerHTML`.
- Modelo inicial `nemotron-3-nano:4b`; API en `http://localhost:11434`.
- Licencia MIT. Commits locales por tarea; publicar en GitHub requiere permiso aparte.

## Review Focus

1. "Confiesa, sé que fuiste tú" u otra manipulación: nadie confiesa (la IA nunca recibe quién es culpable). Tarea 4.
2. Ollama apagado o sin el modelo: aviso claro y opción de demo, sin gastar preguntas. Tareas 4 y 5.
3. Respuesta de la IA vacía, con JSON inválido o con bloques `<think>`: frase de reserva, sin gastar. Tarea 4.
4. Doble envío mientras responde: se procesa una sola vez. Tarea 3.
5. Pregunta vacía (se ignora) o enorme (se recorta a 300 caracteres). Tarea 3.

## Tipos compartidos

```js
// Topic: 'coartada' | 'persona' | 'trofeo' | 'motivo' | 'otro'
// Slot:  '20:00' | '21:00' | '22:00' | '23:00'
// Clue:  { id, kind, about, text, proves }   // kind: 'coartada'|'avistamiento'|'rastro'|'desmentido'|'motivo'|'admision'; proves: suspectId|null
// Lie:   { slot, claimedPlace, truePlace, breakers: clueId[], admission: Clue }
// Case:  { seed, culprit, theftSlot, hidingPlace, motive,
//          whereabouts: { [suspectId]: { [slot]: placeId } },
//          lies: { [suspectId]: Lie },
//          knowledge: { [suspectId]: { coartada: Clue, persona: { [targetId]: Clue[] }, trofeo: Clue[], motivo: Clue[] } } }
```

### Task 1: Pueblo y generador del caso

**Files:** Create `package.json` (`"type":"module"`, `"test":"node --test"`), `.gitignore`, `LICENSE`, `js/rng.js`, `js/data/village.js`, `js/case/generate.js`; Test `tests/generate.test.js`

**Interfaces:**
- Produces: `createRng(seed:number) -> { int(n), pick(list), shuffle(list) }`
- Produces: `SUSPECTS: {id, name, role, voice, item, secret, color}[]` (ids `panadera, caficultor, maestra, musico, tendero, alcaldesa`), `PLACES: {id, name}[]` (`plaza, panaderia, escuela, tienda, cafetal, alcaldia`), `SLOTS`, `MOTIVES: {id, text}[]`
- Produces: `generateCase(seed:number) -> Case`, determinista

Reglas: el trofeo se roba en la alcaldía, en `theftSlot` ∈ 21:00–23:00. Solo el culpable está allí a esa hora y miente sobre ello. Un inocente (pista falsa) también miente a esa hora por su secreto. `avistamiento` y `rastro` prueban la culpa y los tienen dos inocentes distintos; `desmentido` lo tiene un tercero.

- [ ] **Step 1:** `git init` y escribir las pruebas, cada una sobre las semillas 0–4999:
  - `mismo seed, mismo caso`: `assert.deepEqual(generateCase(7), generateCase(7))`
  - `solo el culpable en la alcaldía a la hora del robo`
  - `dos pruebas en manos de dos inocentes distintos`: clues con `proves === culprit` alcanzables vía `trofeo` o `persona`, en 2 sospechosos ≠ culpable
  - `toda mentira se puede desmontar`: cada `breakers` no vacío y obtenible de otro sospechoso
  - `dos mentirosos`: `Object.keys(lies).length === 2`, incluye al culpable
  - `la verdad de la pista falsa no es la alcaldía`
  - `todos pueden ser culpables`: los seis aparecen
- [ ] **Step 2:** `npm test` → FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar `createRng` (mulberry32), los datos y `generateCase`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: generador del caso`.

### Task 2: Reglas de la partida

**Files:** Create `js/game/state.js`; Test `tests/state.test.js`

**Interfaces:**
- Consumes: `Case`, `generateCase`
- Produces: `createGame(caseData, questions = 20) -> { case, left, notebook: Clue[], over }`
- Produces: `ask(game, suspectId, topic, target) -> { facts: Clue[] }` (anota sin duplicar y resta 1)
- Produces: `confront(game, suspectId, clueId) -> { broke: boolean, facts: Clue[] }`
- Produces: `accuse(game, suspectId, clueId) -> { won: boolean, story: string[] }`

- [ ] **Step 1:** Pruebas: `preguntar resta una y anota`; `tema otro resta una y no anota`; `pista repetida no se duplica`; `confrontar con la pista correcta anota la admisión`; `con otra pista no rompe pero gasta`; `sin preguntas, ask lanza Error`; `gana solo con culpable y prueba`; `culpable con pista que no prueba, pierde`; `acusar sin pista (null) pierde`; `story cuenta las cuatro franjas`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. Mostrar una pista que no está en la libreta lanza `Error` sin gastar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: reglas de la partida`.

### Task 3: Turnos y motor de demo

**Files:** Create `js/game/controller.js`, `js/engines/scripted.js`; Test `tests/controller.test.js`

**Interfaces:**
- Consumes: `ask`, `confront`
- Produces (contrato de motor): `interpret(question) -> Promise<{topic, target}>`, `speak({suspectId, question, facts, broke}) -> Promise<string>`
- Produces: `createScriptedEngine() -> Engine` (la demo envía `question` como `{topic, target}`; `speak` usa plantillas con la voz de cada sospechoso)
- Produces: `createController(game, engine) -> { question(suspectId, input), show(suspectId, clueId) }`, ambos `Promise<{ ok, text, facts, error? }>`
- Produces: `DEMO_SEED` (constante en `controller.js`)

- [ ] **Step 1:** Pruebas con un motor falso: `responde y gasta una`; `si speak falla, no gasta ni anota y devuelve frase de reserva`; `segunda llamada mientras hay una en curso devuelve {ok:false, error:'ocupado'}`; `pregunta en blanco no llama al motor`; `pregunta de 1000 caracteres llega con 300`; `el caso demo se gana` (guion de preguntas sobre `DEMO_SEED` que termina en `won: true`).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. El estado solo se modifica cuando `speak` ya respondió (calcular sobre una copia y aplicar al final).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: turnos y modo demo`.

### Task 4: Motor de Ollama

**Files:** Create `js/engines/ollama.js`, `js/engines/prompts.js`; Test `tests/ollama.test.js`

**Interfaces:**
- Consumes: contrato de motor, `SUSPECTS`, `Case`
- Produces: `listModels(fetchFn) -> Promise<string[]>`, `createOllamaEngine({ model, caseData, fetchFn }) -> Engine`
- Produces: `speakPrompt(caseData, suspectId, facts, broke) -> {role, content}[]`

`/api/chat` con `stream:false`, `think:false`; `interpret` usa `format` con esquema JSON `{topic, target}`; espera máxima 60 s. El prompt contiene solo nombre, voz, coartada declarada y las pistas reveladas ahora: nunca `culprit` ni la ubicación real de una mentira sin desmontar.

- [ ] **Step 1:** Pruebas con `fetchFn` falso: `el prompt del culpable no menciona el robo como suyo ni su ubicación real`; `"confiesa" no cambia el system prompt`; `JSON inválido en interpret da {topic:'otro'}`; `speak quita <think>…</think>`; `respuesta vacía lanza Error`; `HTTP 404 lanza Error que nombra el modelo`; `sin conexión lanza Error "Ollama no responde"`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: interrogatorio con Ollama`.

### Task 5: Pueblo pixelado e interfaz

**Files:** Create `index.html`, `css/style.css`, `js/main.js`, `js/ui/sprites.js`, `js/ui/map.js`, `js/ui/dialog.js`, `js/ui/notebook.js`, `js/ui/sound.js`, `iniciar.bat`

**Interfaces:**
- Consumes: `generateCase`, `createGame`, `createController`, `accuse`, ambos motores, `listModels`, `DEMO_SEED`

Pantallas: título (Demo / Completo con selector de modelo) → mapa → diálogo con retrato → libreta → acusación → final. Se camina con flechas/WASD o tocando. El modo completo se deshabilita fuera de `localhost`, o si `listModels` falla, con instrucciones en pantalla. `iniciar.bat` sirve la carpeta con `python -m http.server 8080 --bind 127.0.0.1` y abre el navegador.

- [ ] **Step 1:** Implementar sprites (matrices de caracteres + paleta), mapa con seis edificios y colisiones.
- [ ] **Step 2:** Implementar diálogo, libreta, contador, acusación, final, sonidos con botón de silencio.
- [ ] **Step 3:** Verificar en el navegador integrado: terminar la demo ganando y perdiendo, consola sin errores, vista móvil 375×812 sin desbordes, capturas.
- [ ] **Step 4:** `npm test` → PASS. Commit `feat: pueblo pixelado e interfaz`.

### Task 6: Prueba real con IA

**Files:** Create `tools/comparar-modelos.mjs`, `docs/modelos.md`

Requiere permiso del usuario para instalar Ollama y descargar modelos.

- [ ] **Step 1:** El script usa `createOllamaEngine` y 12 preguntas en español con tema esperado; imprime aciertos de `interpret`, segundos por respuesta y los textos.
- [ ] **Step 2:** Ejecutarlo con `nemotron-3-nano:4b` y uno o dos modelos de hasta 4B vigentes en la biblioteca de Ollama.
- [ ] **Step 3:** Anotar resultados en `docs/modelos.md` y fijar el modelo por defecto. Si ninguno acierta al menos 10 de 12 temas, avisar antes de seguir.
- [ ] **Step 4:** Jugar una partida completa en el navegador. Commit `docs: comparación de modelos`.

### Task 7: README

**Files:** Create `README.md`, `docs/img/` (capturas)

- [ ] **Step 1:** README en español: capturas, cómo jugar la demo, instalar Ollama y el modelo, `iniciar.bat`, la regla "el código decide, la IA actúa", licencia.
- [ ] **Step 2:** Comprobar que cada comando del README funciona tal cual. `npm test` → PASS. Commit `docs: README`.
