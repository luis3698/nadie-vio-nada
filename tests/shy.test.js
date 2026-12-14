import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, confront } from '../js/game/state.js';
import { createController } from '../js/game/controller.js';
import { createScriptedEngine, SHY } from '../js/engines/scripted.js';
import { createOllamaEngine } from '../js/engines/ollama.js';
import { sow } from '../js/rumor/rumor.js';
import { castOf } from '../js/data/village.js';
import { THEMES } from '../js/data/themes.js';

const IDS = castOf(THEMES[1]).map((s) => s.id);
const many = (caseId, n = 500) => Array.from({ length: n }, (_, seed) => generateCase(seed, caseId));
const secret = (k) => k.id === 'avistamiento' || k.id === 'rastro' || k.kind === 'lugar';
const claimed = (c, id) => c.lies[id]?.claimedPlace ?? c.whereabouts[id][c.theftSlot];
const holders = (c) => IDS.filter((id) => c.knowledge[id].trofeo.some(secret));

test('preguntar lo mismo a todos no suelta ni una prueba', () => {
  for (const caseId of [1, 4, 5]) {
    for (const c of many(caseId)) {
      const g = createGame(c);
      for (const id of IDS) ask(g, id, 'trofeo');
      assert.ok(!g.notebook.some(secret), `caso ${caseId} seed ${c.seed}`);
    }
  }
});

test('preguntar por el culpable tampoco sirve de atajo', () => {
  const c = generateCase(5);
  const g = createGame(c);
  const seer = IDS.find((id) => c.knowledge[id].trofeo.some((k) => k.id === 'avistamiento'));
  const reply = ask(g, seer, 'persona', c.culprit);
  assert.deepEqual(reply.facts, []);
  assert.equal(reply.shy, true);
});

test('un rumor sobre el lugar donde estaba le suelta la lengua', () => {
  for (const caseId of [1, 4, 5]) {
    for (const c of many(caseId)) {
      const g = createGame(c);
      for (const id of holders(c).slice(0, 3)) {
        sow(g, id, { object: ['guante', 'boton', 'moneda'][holders(c).indexOf(id)], place: claimed(c, id) });
        const spoke = ask(g, id, 'trofeo').facts.some(secret);
        // Con el tercer rumor el culpable puede haber borrado el rastro.
        assert.ok(spoke || g.gossip.alert >= 3, `caso ${caseId} seed ${c.seed} ${id}`);
      }
    }
  }
});

test('un rumor sobre otro lugar no basta', () => {
  const c = generateCase(5);
  const [id] = holders(c);
  const g = createGame(c);
  const place = Object.keys(c.theme.places).find((p) => p !== claimed(c, id) && p !== 'alcaldia');
  sow(g, id, { object: 'guante', place });
  assert.equal(ask(g, id, 'trofeo').shy, true);
});

test('pillar una mentira también suelta las lenguas, así que nunca queda sin salida', () => {
  for (const caseId of [1, 4, 5]) {
    for (const c of many(caseId)) {
      const g = createGame(c);
      const denier = IDS.find((id) => c.knowledge[id].persona[c.culprit]?.some((k) => k.kind === 'desmentido'));
      ask(g, denier, 'persona', c.culprit);
      assert.equal(confront(g, c.culprit, `desmentido-${c.culprit}`).broke, true);
      for (const id of holders(c)) assert.ok(ask(g, id, 'trofeo').facts.some(secret), `caso ${caseId} seed ${c.seed}`);
    }
  }
});

test('los testigos no están siempre en el mismo lugar', () => {
  const places = new Set(many(1, 200).map((c) => claimed(c, holders(c)[0])));
  assert.ok(places.size >= 4, [...places].join());
});

test('quien calla lo dice, en la demo y con IA, sin llamar al modelo', async () => {
  const c = generateCase(5);
  const [id] = holders(c);
  const engines = [createScriptedEngine(c.theme), createOllamaEngine({
    model: 'x', caseData: c, fetchFn: async () => { throw new Error('no debía llamar'); },
  })];
  for (const engine of engines) {
    const result = await createController(createGame(c), { ...engine, interpret: async () => ({ topic: 'trofeo' }) })
      .question(id, '¿Vio algo?');
    assert.equal(result.ok, true);
    assert.ok(result.text.includes(SHY), result.text);
  }
});
