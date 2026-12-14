import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, accuse } from '../js/game/state.js';
import { createController, DEMO_SEED } from '../js/game/controller.js';
import { createScriptedEngine } from '../js/engines/scripted.js';
import { SUSPECTS } from '../js/data/village.js';

const c = generateCase(11);
const fake = (over = {}) => {
  const seen = [];
  return {
    seen,
    interpret: async (q) => { seen.push(q); return { topic: 'coartada' }; },
    speak: async () => 'Yo no fui.',
    ...over,
  };
};
const setup = (engine) => {
  const game = createGame(c);
  return { game, ctl: createController(game, engine) };
};

test('responde y gasta una', async () => {
  const { game, ctl } = setup(fake());
  const r = await ctl.question('panadera', '¿Dónde estaba?');
  assert.equal(r.ok, true);
  assert.equal(r.text, 'Yo no fui.');
  assert.equal(game.left, 19);
  assert.equal(game.notebook.length, 1);
});

test('si la IA falla no gasta ni anota y hay frase de reserva', async () => {
  const { game, ctl } = setup(fake({ speak: async () => { throw new Error('Ollama no responde'); } }));
  const r = await ctl.question('panadera', 'hola');
  assert.equal(r.ok, false);
  assert.equal(r.error, 'Ollama no responde');
  assert.ok(r.text.length > 0);
  assert.equal(game.left, 20);
  assert.equal(game.notebook.length, 0);
});

test('un doble envío se procesa una sola vez', async () => {
  const { game, ctl } = setup(fake());
  const [a, b] = await Promise.all([ctl.question('panadera', 'uno'), ctl.question('panadera', 'dos')]);
  assert.equal(a.ok, true);
  assert.deepEqual([b.ok, b.error], [false, 'ocupado']);
  assert.equal(game.left, 19);
});

test('pregunta en blanco no llama al motor', async () => {
  const engine = fake();
  const { game, ctl } = setup(engine);
  assert.equal((await ctl.question('panadera', '   ')).error, 'vacio');
  assert.equal(engine.seen.length, 0);
  assert.equal(game.left, 20);
});

test('una pregunta enorme llega recortada a 300', async () => {
  const engine = fake();
  const { ctl } = setup(engine);
  await ctl.question('panadera', 'a'.repeat(1000));
  assert.equal(engine.seen[0].length, 300);
});

test('el caso demo se gana con el motor de demo', async () => {
  const demo = generateCase(DEMO_SEED);
  const game = createGame(demo);
  const ctl = createController(game, createScriptedEngine());
  const finder = SUSPECTS.map((s) => s.id).find((id) => demo.knowledge[id].trofeo.some((k) => k.id === 'rastro'));
  assert.equal((await ctl.sow(finder, { object: 'guante', place: demo.whereabouts[finder][demo.theftSlot] })).ok, true);
  for (const s of SUSPECTS) {
    const r = await ctl.question(s.id, { topic: 'trofeo' });
    assert.equal(r.ok, true);
    assert.ok(r.text.length > 0);
  }
  const shown = await ctl.show(demo.culprit, 'rastro');
  assert.equal(shown.ok, true);
  assert.equal(accuse(game, demo.culprit, 'rastro').won, true);
});

test('el motor de demo habla en primera persona de su coartada', async () => {
  const { ctl } = setup(createScriptedEngine());
  const r = await ctl.question('panadera', { topic: 'coartada' });
  assert.match(r.text, /yo estaba en/);
});
