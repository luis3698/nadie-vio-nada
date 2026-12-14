import { sow } from '../js/rumor/rumor.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { createGame, ask, confront, accuse } from '../js/game/state.js';
import { SUSPECTS } from '../js/data/village.js';

const c = generateCase(11);
const holder = (pred) => {
  for (const [id, k] of Object.entries(c.knowledge)) {
    if (k.trofeo.some(pred)) return id;
  }
  throw new Error('nadie la tiene');
};
const finder = holder((k) => k.id === 'rastro');
const innocent = SUSPECTS.map((s) => s.id).find((id) => id !== c.culprit);

// El testigo habla cuando le llega un rumor sobre donde estaba.
const loosen = (g) => sow(g, finder, { object: 'guante', place: c.whereabouts[finder][c.theftSlot] });

test('preguntar resta una y anota', () => {
  const g = createGame(c);
  const { facts } = ask(g, innocent, 'coartada');
  assert.equal(g.left, 19);
  assert.deepEqual(g.notebook, facts);
});

test('tema otro resta una y no anota', () => {
  const g = createGame(c);
  assert.deepEqual(ask(g, innocent, 'otro').facts, []);
  assert.equal(g.left, 19);
  assert.equal(g.notebook.length, 0);
});

test('pista repetida no se duplica', () => {
  const g = createGame(c);
  loosen(g);
  ask(g, finder, 'trofeo');
  const size = g.notebook.length;
  ask(g, finder, 'trofeo');
  assert.equal(g.notebook.length, size);
});

test('confrontar con la pista correcta anota la admisión', () => {
  const g = createGame(c);
  loosen(g);
  ask(g, finder, 'trofeo');
  const result = confront(g, c.culprit, 'rastro');
  assert.equal(result.broke, true);
  assert.ok(g.notebook.some((k) => k.id === `admision-${c.culprit}`));
  assert.equal(ask(g, c.culprit, 'coartada').facts[0].id, `admision-${c.culprit}`);
});

test('con otra pista no rompe pero gasta', () => {
  const g = createGame(c);
  ask(g, innocent, 'coartada');
  const result = confront(g, innocent, `coartada-${innocent}`);
  assert.deepEqual(result, { broke: false, facts: [] });
  assert.equal(g.left, 18);
});

test('mostrar una pista que no está en la libreta lanza Error sin gastar', () => {
  const g = createGame(c);
  assert.throws(() => confront(g, c.culprit, 'rastro'), Error);
  assert.equal(g.left, 20);
});

test('sin preguntas, ask lanza Error', () => {
  const g = createGame(c, 1);
  ask(g, innocent, 'otro');
  assert.throws(() => ask(g, innocent, 'otro'), Error);
});

test('gana solo con culpable y prueba', () => {
  const g = createGame(c);
  loosen(g);
  ask(g, finder, 'trofeo');
  assert.equal(accuse(g, c.culprit, 'rastro').won, true);
  assert.equal(g.over, true);
});

test('persona equivocada o pista que no prueba, pierde', () => {
  const g = createGame(c);
  loosen(g);
  ask(g, finder, 'trofeo');
  ask(g, c.culprit, 'coartada');
  assert.equal(accuse(g, innocent, 'rastro').won, false);
  assert.equal(accuse(g, c.culprit, `coartada-${c.culprit}`).won, false);
  assert.equal(accuse(g, c.culprit, null).won, false);
});

test('la historia cuenta las cuatro franjas', () => {
  const { story } = accuse(createGame(c), c.culprit, null);
  assert.equal(story.length, 4);
  for (const [i, slot] of ['20:00', '21:00', '22:00', '23:00'].entries()) assert.ok(story[i].startsWith(slot));
});
