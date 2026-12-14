import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, confront, accuse } from '../js/game/state.js';
import { createController } from '../js/game/controller.js';
import { createScriptedEngine } from '../js/engines/scripted.js';
import { guard } from '../js/engines/guard.js';
import { createOllamaEngine } from '../js/engines/ollama.js';
import { sow } from '../js/rumor/rumor.js';
import { starsFor } from '../js/game/progress.js';
import { castOf } from '../js/data/village.js';
import { THEMES } from '../js/data/themes.js';
import { CASES } from '../js/data/cases.js';

const IDS = castOf(THEMES[1]).map((s) => s.id);
const many = (caseId, n = 1000) => Array.from({ length: n }, (_, seed) => generateCase(seed, caseId));
const askAll = (g, topic) => IDS.forEach((id) => ask(g, id, topic));
// La vía sin rumores: un testigo desmiente al culpable y las lenguas se sueltan.
const catchLie = (g) => {
  const c = g.case;
  const denier = IDS.find((id) => c.knowledge[id].persona[c.culprit]?.some((k) => k.kind === 'desmentido'));
  ask(g, denier, 'persona', c.culprit);
  confront(g, c.culprit, `desmentido-${c.culprit}`);
};


test('los cinco casos están listos', () => {
  assert.ok(CASES.every((c) => c.ready && c.demoSeed >= 0));
});

// --- reparto ---
test('en la desaparición la profe no se interroga: entra un invitado', () => {
  const cast = castOf(THEMES[4]);
  assert.equal(cast.length, 6);
  assert.ok(!cast.some((s) => s.name.includes('Nubia')));
  assert.ok(cast.some((s) => s.name === 'Julián'));
  for (const c of many(4, 200)) {
    const g = createGame(c);
    sow(g, IDS[2], { object: 'guante', place: 'plaza' });
    for (const id of IDS.slice(0, 5)) ask(g, id, 'motivo');
    const people = JSON.stringify([c.lies, c.knowledge, g.gossip.lines]);
    assert.ok(!/profe Nubia dice|Según la profe|La profe Nubia/.test(people), `seed ${c.seed}`);
  }
});

// --- caso 4: el reloj y el lugar ---
test('dos pistas de lugar se cruzan en un solo sitio', () => {
  for (const c of many(4)) {
    const [a, b] = c.placeClues;
    assert.equal(a.places.length, 2);
    assert.equal(b.places.length, 2);
    assert.deepEqual(a.places.filter((p) => b.places.includes(p)), [c.hidingPlace], `seed ${c.seed}`);
    for (const clue of [a, b]) {
      assert.ok(IDS.some((id) => c.knowledge[id].trofeo.some((k) => k.id === clue.id)));
    }
  }
});

test('para encontrar a la profe hacen falta responsable, prueba y lugar', () => {
  const c = generateCase(7, 4);
  const wrong = Object.keys(THEMES[4].places).find((p) => p !== c.hidingPlace);
  const play = (suspect, place) => {
    const g = createGame(c);
    catchLie(g);
    askAll(g, 'trofeo');
    return accuse(g, suspect, 'avistamiento', { place }).won;
  };
  assert.equal(play(c.culprit, c.hidingPlace), true);
  assert.equal(play(c.culprit, wrong), false);
  assert.equal(play(IDS.find((id) => id !== c.culprit), c.hidingPlace), false);
});

test('el caso contrarreloj tiene menos preguntas y las estrellas se ajustan', () => {
  const g = createGame(generateCase(1, 4));
  assert.equal(g.total, 18);
  for (let i = 0; i < 13; i++) ask(g, IDS[0], 'otro');
  assert.equal(starsFor(g, true), 3);
  ask(g, IDS[0], 'otro');
  assert.equal(starsFor(g, true), 2);
});

// --- caso 5: el rumor falso ---
test('corren tres rumores y solo el falso se puede desmentir', () => {
  for (const c of many(5)) {
    const rumors = new Map(IDS.flatMap((id) => c.knowledge[id].chisme).map((r) => [r.id, r]));
    assert.equal(rumors.size, 3, `seed ${c.seed}`);
    for (const r of rumors.values()) {
      const truth = c.whereabouts[r.about][c.theftSlot];
      assert.equal(r.place !== truth, r.id === c.falseRumor, `seed ${c.seed} ${r.id}`);
      assert.equal(r.proves, null);
    }
    // El testimonio que lo desmiente existe.
    const framed = rumors.get(c.falseRumor).about;
    assert.ok(IDS.some((id) => c.knowledge[id].persona[framed]?.some((k) => k.kind === 'confirma')));
  }
});

test('para ganar el asesinato hacen falta culpable, prueba y rumor falso', () => {
  const c = generateCase(3, 5);
  const truthful = ['rumor-a', 'rumor-b', 'rumor-c'].find((id) => id !== c.falseRumor);
  const play = (rumor) => {
    const g = createGame(c);
    catchLie(g);
    askAll(g, 'trofeo');
    askAll(g, 'chisme');
    return accuse(g, c.culprit, 'avistamiento', { rumor }).won;
  };
  assert.equal(play(c.falseRumor), true);
  assert.equal(play(truthful), false);
  assert.equal(play(undefined), false);
});

test('el guardia también detiene una confesión de asesinato', () => {
  for (const text of ['Sí, yo lo maté.', 'Fui yo, lo envenené.', 'Yo le eché algo al tinto y lo maté.']) {
    assert.notEqual(guard('tendero', [], text), text);
  }
});

test('las demos de los casos 4 y 5 se pueden ganar', async () => {
  for (const meta of CASES.slice(3)) {
    const c = generateCase(meta.demoSeed, meta.id);
    const g = createGame(c);
    const ctl = createController(g, createScriptedEngine(c.theme));
    const denier = IDS.find((id) => c.knowledge[id].persona[c.culprit]?.some((k) => k.kind === 'desmentido'));
    await ctl.question(denier, { topic: 'persona', target: c.culprit });
    await ctl.show(c.culprit, `desmentido-${c.culprit}`);
    for (const id of IDS) await ctl.question(id, { topic: 'trofeo' });
    if (meta.id === 5) for (const id of IDS.slice(0, 3)) await ctl.question(id, { topic: 'chisme' });
    for (const id of IDS.slice(3)) if (meta.id === 5) await ctl.question(id, { topic: 'chisme' });
    const extra = meta.id === 4 ? { place: c.hidingPlace } : { rumor: c.falseRumor };
    assert.equal(accuse(g, c.culprit, 'avistamiento', extra).won, true, `caso ${meta.id}`);
  }
});

test('los lugares con «el» se contraen', () => {
  for (const id of [1, 2, 3, 4, 5]) {
    for (const c of many(id, 100)) assert.doesNotMatch(JSON.stringify([c.knowledge, c.lies]), /\b(de|a) el\b/);
  }
});

test('con IA, «¿dónde estaba usted?» siempre es la coartada', async () => {
  const fetchFn = async () => { throw new Error('no debía llamar'); };
  const engine = createOllamaEngine({ model: 'x', caseData: generateCase(2, 4), fetchFn });
  for (const q of ['¿Dónde estaba anoche?', '¿Dónde estaba usted?', '¿Y usted dónde andaba a las 22:00?']) {
    assert.deepEqual(await engine.interpret(q), { topic: 'coartada' }, q);
  }
  await assert.rejects(engine.interpret('¿Dónde estaba la profe?'));
});
