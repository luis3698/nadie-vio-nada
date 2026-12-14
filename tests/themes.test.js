import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, confront, accuse } from '../js/game/state.js';
import { createController } from '../js/game/controller.js';
import { createScriptedEngine } from '../js/engines/scripted.js';
import { sow, challenge } from '../js/rumor/rumor.js';
import { classifyPrompt, topicsFor } from '../js/engines/prompts.js';
import { createOllamaEngine } from '../js/engines/ollama.js';
import { knownLinks } from '../js/ui/board.js';
import { SUSPECTS, TRAITS } from '../js/data/village.js';
import { THEMES } from '../js/data/themes.js';
import { CASES } from '../js/data/cases.js';

const IDS = SUSPECTS.map((s) => s.id);
const many = (caseId, n = 2000) => Array.from({ length: n }, (_, seed) => generateCase(seed, caseId));
const hourOf = (text) => Number(text.match(/(\d+):00 de la mañana/)[1]);

test('cada caso listo tiene escenario propio', () => {
  assert.deepEqual(CASES.map((c) => c.ready), [true, true, true, false, false]);
  for (const id of [2, 3]) {
    const c = generateCase(1, id);
    const text = JSON.stringify([c.knowledge, c.lies]);
    assert.ok(!/Guacamaya|alcaldía|vitrina/.test(text), `caso ${id}`);
    assert.equal(new Set(Object.values(THEMES[id].places)).size, 6);
    assert.ok(THEMES[id].details.length >= 4);
  }
});

test('ninguna reacción ni historia de los casos nuevos menciona el caso 1', () => {
  for (const id of [2, 3]) {
    const c = generateCase(4, id);
    const g = createGame(c);
    sow(g, IDS[0], { object: 'guante', place: 'plaza' });
    for (let i = 0; i < 6; i++) ask(g, IDS[0], 'otro');
    const said = [...g.gossip.lines.map((l) => l.text), ...accuse(g, c.culprit, null).story].join(' ');
    assert.ok(!/Guacamaya|alcaldía|vitrina/.test(said), said);
  }
});

// --- caso 2: la cadena ---
test('la cadena: solo dos horas son imposibles, juzgando por lo que dicen', () => {
  for (const c of many(2)) {
    for (const id of IDS) {
      const { from, hour } = c.chain.claims[id];
      assert.ok(c.network[id].includes(from), `seed ${c.seed}`);
      assert.equal(hourOf(c.knowledge[id].cadena[0].said), hour);
      const possible = hour > c.chain.claims[from].hour;
      // Quien cita a un mentiroso puede tener una hora intachable; el mentiroso nunca.
      assert.equal(possible, !c.lies[id], `seed ${c.seed} ${id}`);
    }
  }
});

test('siguiendo la cadena y confrontando se prueba el origen', () => {
  for (const c of many(2)) {
    const g = createGame(c);
    const from = c.chain.claims[c.culprit].from;
    ask(g, from, 'fuente');
    const { broke, facts } = confront(g, c.culprit, `cadena-${from}`);
    assert.equal(broke, true, `seed ${c.seed}`);
    assert.equal(facts[0].id, 'origen');
    assert.equal(accuse(g, c.culprit, 'origen').won, true);
  }
});

test('en el caso 2 una prueba física no basta', () => {
  const c = generateCase(3, 2);
  const g = createGame(c);
  for (const id of IDS) ask(g, id, 'trofeo');
  assert.equal(accuse(g, c.culprit, 'rastro').won, false);
});

test('el segundo mentiroso de la cadena revela su fuente real', () => {
  const c = generateCase(9, 2);
  const herring = Object.keys(c.lies).find((id) => id !== c.culprit);
  const g = createGame(c);
  const from = c.chain.claims[herring].from;
  ask(g, from, 'fuente');
  assert.equal(confront(g, herring, `cadena-${from}`).facts[0].id, `cadena-real-${herring}`);
  assert.equal(ask(g, herring, 'fuente').facts[0].id, `cadena-real-${herring}`);
});

// --- caso 3: los cómplices ---
test('los cómplices no se hablan en la red y dicen haber estado juntos', () => {
  for (const c of many(3)) {
    const { partner, culprit } = c;
    assert.ok(partner && partner !== culprit && !c.network[culprit].includes(partner), `seed ${c.seed}`);
    assert.equal(c.lies[partner].claimedPlace, c.lies[culprit].claimedPlace);
    assert.notEqual(c.whereabouts[partner][c.theftSlot], c.lies[partner].claimedPlace);
  }
});

test('dar versiones distintas a cada cómplice los delata', () => {
  for (const c of many(3)) {
    const g = createGame(c);
    sow(g, c.culprit, { object: 'guante', place: 'plaza' });
    const line = sow(g, c.partner, { object: 'moneda', place: 'plaza' });
    assert.equal(line.kind, 'complice', `seed ${c.seed}`);
    assert.ok(line.text.includes('un guante') && line.text.includes('una moneda'));
    assert.equal(challenge(g, line.id).caught, true);
    assert.equal(accuse(g, [c.culprit, c.partner], 'complice').won, true);
  }
});

test('para ganar el caso 3 hacen falta los dos y la prueba de complicidad', () => {
  const c = generateCase(5, 3);
  const outsider = IDS.find((id) => id !== c.culprit && id !== c.partner);
  const play = (suspects, proof) => {
    const g = createGame(c);
    for (const id of IDS) { ask(g, id, 'trofeo'); ask(g, id, 'persona', c.partner); }
    confront(g, c.partner, `desmentido-${c.partner}`);
    return accuse(g, suspects, proof).won;
  };
  assert.equal(play([c.culprit, c.partner], 'complice'), true);
  assert.equal(play([c.partner, c.culprit], 'complice'), true);
  assert.equal(play([c.culprit, outsider], 'complice'), false);
  assert.equal(play([c.culprit], 'complice'), false);
  assert.equal(play([c.culprit, c.partner], 'rastro'), false);
});

test('quien oyó dos rumores por la red habla igual pero no sabe nada de más', () => {
  let decoys = 0;
  for (const c of many(3, 300)) {
    const g = createGame(c);
    sow(g, IDS[0], { object: 'guante', place: 'plaza' });
    sow(g, IDS[0], { object: 'moneda', place: 'plaza' });
    for (let i = 0; i < 8; i++) ask(g, IDS[0], 'otro');
    for (const line of g.gossip.lines.filter((l) => l.kind === 'doble')) {
      decoys++;
      assert.match(line.text, /primero/);
      const copy = { ...g, left: 5, notebook: [...g.notebook], gossip: structuredClone(g.gossip) };
      assert.equal(challenge(copy, line.id).caught, false);
    }
  }
  assert.ok(decoys > 0);
});

test('cada demo se puede ganar', async () => {
  for (const meta of CASES.filter((m) => m.ready)) {
    const c = generateCase(meta.demoSeed, meta.id);
    const g = createGame(c);
    const ctl = createController(g, createScriptedEngine());
    if (meta.id === 1) {
      await ctl.sow(c.culprit, { object: 'guante', place: c.lies[c.culprit].claimedPlace });
      await ctl.challenge(g.gossip.lines[0].id);
      assert.equal(accuse(g, c.culprit, 'desliz').won, true);
    } else if (meta.id === 2) {
      const from = c.chain.claims[c.culprit].from;
      assert.equal((await ctl.question(from, { topic: 'fuente' })).ok, true);
      await ctl.show(c.culprit, `cadena-${from}`);
      assert.equal(accuse(g, c.culprit, 'origen').won, true);
    } else {
      await ctl.sow(c.culprit, { object: 'guante', place: 'plaza' });
      await ctl.sow(c.partner, { object: 'moneda', place: 'plaza' });
      await ctl.challenge(g.gossip.lines.find((l) => l.kind === 'complice').id);
      assert.equal(accuse(g, [c.culprit, c.partner], 'complice').won, true);
    }
  }
});

// --- pendientes de la fase 1 ---
test('el eco no dice qué se halló', () => {
  const traces = Object.values(TRAITS).map((t) => t.trace);
  for (const c of many(1, 500)) {
    const g = createGame(c);
    for (const object of ['guante', 'boton', 'moneda']) sow(g, c.culprit, { object, place: 'plaza' });
    for (let i = 0; i < 8; i++) ask(g, IDS[0], 'otro');
    for (const line of g.gossip.lines) assert.ok(!traces.some((t) => line.text.includes(t)));
  }
});

test('el tablero solo muestra lazos de reacciones ya leídas', () => {
  const g = createGame(generateCase(11));
  sow(g, IDS[0], { object: 'guante', place: 'plaza' });
  ask(g, IDS[0], 'otro');
  assert.deepEqual(knownLinks(g), []);
  g.gossip.lines.forEach((l) => { l.seen = true; });
  assert.ok(knownLinks(g).length > 0);
});

test('con IA, el botón «¿Quién le contó?» no pasa por el clasificador', async () => {
  const g = createGame(generateCase(2, 2));
  let spoken;
  const engine = {
    interpret: async () => { throw new Error('no debía clasificar'); },
    speak: async ({ question }) => { spoken = question; return 'Me lo contaron.'; },
  };
  const result = await createController(g, engine).question(IDS[0], { topic: 'fuente' });
  assert.equal(result.ok, true);
  assert.equal(result.facts[0].kind, 'cadena');
  assert.equal(typeof spoken, 'string');
});

test('solo en la cadena la IA puede clasificar una pregunta como «fuente»', () => {
  assert.match(classifyPrompt('¿quién le dijo?', THEMES[2])[0].content, /fuente:/);
  assert.doesNotMatch(classifyPrompt('¿quién le dijo?', THEMES[1])[0].content, /fuente:/);
  assert.ok(topicsFor(THEMES[2]).includes('fuente'));
  assert.ok(!topicsFor(THEMES[1]).includes('fuente'));
});

test('preguntar la coartada no revela quiénes son los cómplices', () => {
  for (const c of many(3, 300)) {
    for (const id of [c.culprit, c.partner]) {
      assert.ok(!SUSPECTS.some((s) => c.knowledge[id].coartada.said.includes(s.name)), `seed ${c.seed}`);
    }
  }
});

test('los nombres con artículo van en minúscula a mitad de frase', () => {
  for (const id of [1, 2, 3]) {
    for (const c of many(id, 100)) {
      const texts = JSON.stringify([c.knowledge, c.lies]);
      assert.doesNotMatch(texts, /[a-záéíóú,] La (profe|alcaldesa)/);
    }
  }
});

test('con IA, «¿quién le contó?» escrito a mano llega a la cadena sin depender del modelo', async () => {
  const fetchFn = async () => { throw new Error('no debía llamar'); };
  const ask2 = createOllamaEngine({ model: 'x', caseData: generateCase(2, 2), fetchFn });
  for (const q of ['¿Quién le contó eso?', '¿quien te lo dijo?', '¿Y a usted quién le vino con el chisme?']) {
    assert.deepEqual(await ask2.interpret(q), { topic: 'fuente' }, q);
  }
});
