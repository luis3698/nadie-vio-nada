import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, accuse, confront } from '../js/game/state.js';
import { createController } from '../js/game/controller.js';
import { sow, challenge } from '../js/rumor/rumor.js';
import { starsFor } from '../js/game/progress.js';
import { SUSPECTS } from '../js/data/village.js';

const c = generateCase(11);
const IDS = SUSPECTS.map((s) => s.id);
const R = { object: 'guante', place: 'tienda' };
const R2 = { object: 'boton', place: 'plaza' };
const R3 = { object: 'moneda', place: 'escuela' };
const innocent = IDS.find((id) => id !== c.culprit);
// Un rumor que toca la coartada que declara el culpable.
const hot = (cs) => ({ object: 'guante', place: cs.lies[cs.culprit].claimedPlace });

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

test('un rumor sobre su coartada arranca el desliz y marcarlo gana', () => {
  for (let seed = 0; seed < 500; seed++) {
    const cs = generateCase(seed);
    const g = createGame(cs);
    const line = sow(g, cs.culprit, hot(cs));
    assert.equal(line.kind, 'desliz', `seed ${seed}`);
    assert.ok(line.text.includes(cs.detail.said));
    assert.equal(challenge(g, line.id).caught, true);
    assert.equal(g.left, 18);
    assert.equal(accuse(g, cs.culprit, 'desliz').won, true);
  }
});

test('un rumor que no toca su coartada no lo delata', () => {
  const place = ['panaderia', 'escuela', 'tienda', 'cafetal'].find((p) => p !== c.lies[c.culprit].claimedPlace);
  const line = sow(createGame(c), c.culprit, { object: 'guante', place });
  assert.notEqual(line.kind, 'desliz');
  assert.ok(!line.text.includes(c.detail.said));
});

test('todas las reacciones tienen la misma forma', () => {
  for (let seed = 0; seed < 200; seed++) {
    const cs = generateCase(seed);
    const g = createGame(cs);
    sow(g, cs.culprit, hot(cs));
    for (let i = 0; i < 8; i++) ask(g, IDS[0], 'otro');
    for (const line of g.gossip.lines) assert.match(line.text, /\? Raro, porque .+\.$/);
  }
});

test('marcar sin leer no sirve para sacar tres estrellas', () => {
  let perfect = 0;
  const total = 1000;
  for (let seed = 0; seed < total; seed++) {
    const cs = generateCase(seed);
    const g = createGame(cs);
    for (const [object, place] of [['guante', 'tienda'], ['boton', 'escuela'], ['moneda', 'panaderia']]) {
      sow(g, IDS[0], { object, place });
    }
    for (let i = 0; i < g.gossip.lines.length && g.left > 0; i++) {
      if (challenge(g, g.gossip.lines[i].id).caught) break;
      if (i === g.gossip.lines.length - 1) ask(g, IDS[0], 'otro');
    }
    if (starsFor(g, accuse(g, cs.culprit, 'desliz').won) === 3) perfect++;
  }
  assert.ok(perfect < total * 0.4, `${perfect} de ${total}`);
});

test('marcar otra frase gasta y no anota; marcarla dos veces cuesta una', () => {
  const g = createGame(c);
  const line = sow(g, innocent, R);
  assert.equal(challenge(g, line.id).caught, false);
  assert.equal(challenge(g, line.id).caught, false);
  assert.equal(g.left, 16); // 1 del rumor y 3 por ofender en falso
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
    for (const r of [R, R2, R3]) sow(g, cs.culprit, r);
    const seer = IDS.find((id) => cs.knowledge[id].trofeo.some((k) => k.id === 'avistamiento'));
    const denier = IDS.find((id) => cs.knowledge[id].persona[cs.culprit]?.some((k) => k.kind === 'desmentido'));
    ask(g, denier, 'persona', cs.culprit);
    confront(g, cs.culprit, `desmentido-${cs.culprit}`);
    ask(g, seer, 'trofeo');
    assert.equal(accuse(g, cs.culprit, 'avistamiento').won, true, `seed ${seed}`);
    assert.ok(cs.lies[cs.culprit].breakers.includes(`desmentido-${cs.culprit}`));
  }
});

test('lo ya leído sigue leído aunque la IA termine después', async () => {
  const g = createGame(c);
  sow(g, innocent, R);
  let release;
  const slow = new Promise((resolve) => { release = resolve; });
  const ctl = createController(g, { interpret: async () => ({ topic: 'otro' }), speak: () => slow });
  const pending = ctl.question(innocent, 'hola');
  g.gossip.lines[0].seen = true; // el jugador la lee mientras la IA piensa
  release('Nada.');
  await pending;
  assert.equal(g.gossip.lines[0].seen, true);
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
  const sown = await ctl.sow(c.culprit, hot(c));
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
