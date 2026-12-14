import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, accuse } from '../js/game/state.js';
import { createController } from '../js/game/controller.js';
import { sow, challenge } from '../js/rumor/rumor.js';
import { SUSPECTS } from '../js/data/village.js';

const c = generateCase(11);
const IDS = SUSPECTS.map((s) => s.id);
const R = { object: 'guante', place: 'tienda' };
const R2 = { object: 'boton', place: 'plaza' };
const R3 = { object: 'moneda', place: 'escuela' };
const innocent = IDS.find((id) => id !== c.culprit);

test('sembrar gasta pregunta y rumor y da reacción', () => {
  const g = createGame(c);
  const line = sow(g, innocent, R);
  assert.equal(g.left, 19);
  assert.equal(g.gossip.left, 2);
  assert.equal(line.who, innocent);
  assert.ok(line.text.length > 0);
});

test('avanza solo cada 2 preguntas y solo a vecinos', () => {
  const g = createGame(c);
  sow(g, innocent, R);
  assert.equal(g.gossip.lines.length, 1);
  ask(g, innocent, 'otro');
  assert.deepEqual(g.gossip.lines.slice(1).map((l) => l.who).sort(), [...c.network[innocent]].sort());
});

test('el culpable comete un desliz la primera vez y marcarlo gana', () => {
  const g = createGame(c);
  const line = sow(g, c.culprit, R);
  assert.equal(line.kind, 'desliz');
  assert.ok(line.text.includes(c.detail.said));
  const result = challenge(g, line.id);
  assert.equal(result.caught, true);
  assert.equal(accuse(g, c.culprit, 'desliz').won, true);
});

test('marcar otra frase gasta y no anota; marcarla dos veces cuesta una', () => {
  const g = createGame(c);
  const line = sow(g, innocent, R);
  assert.equal(challenge(g, line.id).caught, false);
  assert.equal(challenge(g, line.id).caught, false);
  assert.equal(g.left, 18);
  assert.equal(g.notebook.length, 0);
});

test('rumor repetido o sin rumores lanza Error sin gastar', () => {
  const g = createGame(c);
  sow(g, innocent, R);
  assert.throws(() => sow(g, innocent, R), Error);
  assert.equal(g.left, 19);
  sow(g, innocent, R2);
  sow(g, innocent, R3);
  assert.throws(() => sow(g, innocent, { object: 'panuelo', place: 'plaza' }), Error);
  assert.equal(g.left, 17);
});

test('el tercer rumor al culpable destruye el rastro', () => {
  const g = createGame(c);
  for (const r of [R, R2, R3]) sow(g, c.culprit, r);
  assert.equal(g.gossip.alert, 3);
  const finder = IDS.find((id) => c.knowledge[id].trofeo.some((k) => k.id === 'rastro'));
  assert.ok(!ask(g, finder, 'trofeo').facts.some((k) => k.id === 'rastro'));
});

test('con el rastro destruido aún se puede ganar', () => {
  for (let seed = 0; seed < 5000; seed++) {
    const cs = generateCase(seed);
    const g = createGame(cs);
    const first = sow(g, cs.culprit, R);
    for (const r of [R2, R3]) sow(g, cs.culprit, r);
    challenge(g, first.id);
    assert.equal(accuse(g, cs.culprit, 'desliz').won, true, `seed ${seed}`);
  }
});

test('ningún inocente dice el detalle secreto y el eco viene de un vecino de quien lo halló', () => {
  let echoes = 0;
  for (let seed = 0; seed < 500; seed++) {
    const cs = generateCase(seed);
    const g = createGame(cs);
    sow(g, IDS.find((id) => id !== cs.culprit), R);
    for (let i = 0; i < 8; i++) ask(g, IDS[0], 'otro');
    const finder = IDS.find((id) => cs.knowledge[id].trofeo.some((k) => k.id === 'rastro'));
    for (const line of g.gossip.lines) {
      if (line.who !== cs.culprit) assert.ok(!line.text.includes(cs.detail.said));
      if (line.kind === 'eco') {
        echoes++;
        assert.ok(cs.network[finder].includes(line.who), `seed ${seed}`);
      }
    }
  }
  assert.ok(echoes > 0);
});

test('si la IA falla, el rumor no avanza', async () => {
  const g = createGame(c);
  sow(g, innocent, R);
  const before = structuredClone(g.gossip);
  const ctl = createController(g, { interpret: async () => ({ topic: 'otro' }), speak: async () => { throw new Error('x'); } });
  await ctl.question(innocent, 'hola');
  assert.deepEqual(g.gossip, before);
  assert.equal(g.left, 19);
});

test('el controlador siembra y marca', async () => {
  const g = createGame(c);
  const ctl = createController(g, {});
  const sown = await ctl.sow(c.culprit, R);
  assert.equal(sown.ok, true);
  const marked = await ctl.challenge(g.gossip.lines[0].id);
  assert.deepEqual([marked.ok, marked.facts[0].id], [true, 'desliz']);
});

test('sin preguntas aún se puede acusar', () => {
  const g = createGame(c, 1);
  const line = sow(g, innocent, R);
  assert.throws(() => challenge(g, line.id), Error);
  assert.equal(accuse(g, c.culprit, null).won, false);
});
