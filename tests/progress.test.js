import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../js/data/cases.js';
import { createProgress, starsFor } from '../js/game/progress.js';

const memory = (initial) => {
  let value = initial ?? null;
  return { getItem: () => value, setItem: (_, v) => { value = v; }, removeItem: () => { value = null; } };
};

test('hay cinco casos y los tres primeros están listos', () => {
  assert.deepEqual(CASES.map((c) => c.id), [1, 2, 3, 4, 5]);
  assert.deepEqual(CASES.map((c) => c.ready), [true, true, true, false, false]);
});

test('al empezar solo el 1 está abierto y ganar abre el siguiente', () => {
  const p = createProgress(memory());
  assert.deepEqual([p.isOpen(1), p.isOpen(2)], [true, false]);
  p.record(1, 2);
  assert.deepEqual([p.isOpen(2), p.isOpen(3)], [true, false]);
});

test('perder no abre nada y repetir no quita estrellas', () => {
  const p = createProgress(memory());
  p.record(1, 0);
  assert.equal(p.isOpen(2), false);
  p.record(1, 3);
  p.record(1, 1);
  assert.equal(p.stars(1), 3);
  p.reset();
  assert.equal(p.stars(1), 0);
});

test('el progreso se conserva al recargar', () => {
  const store = memory();
  createProgress(store).record(1, 2);
  assert.equal(createProgress(store).stars(1), 2);
});

test('datos corruptos equivalen a empezar', () => {
  for (const bad of ['no es json', 'null', '{"stars":"x"}', '{"stars":{"1":"tres"}}', '{"stars":{"1":99}}']) {
    const p = createProgress(memory(bad));
    assert.deepEqual([p.isOpen(1), p.isOpen(2), p.stars(1)], [true, false, 0], bad);
  }
});

test('un almacenamiento bloqueado no rompe el juego', () => {
  const boom = () => { throw new Error('bloqueado'); };
  for (const store of [{ getItem: boom, setItem: boom, removeItem: boom }, null]) {
    const p = createProgress(store);
    assert.equal(p.isOpen(1), true);
    p.record(1, 1);
    assert.equal(p.isOpen(2), true);
    p.reset();
  }
});

test('estrellas: resolver, pocas preguntas y sin alerta máxima', () => {
  const game = (left, alert) => ({ total: 20, left, gossip: { alert } });
  assert.equal(starsFor(game(10, 0), false), 0);
  assert.equal(starsFor(game(6, 0), true), 3);
  assert.equal(starsFor(game(5, 0), true), 2);
  assert.equal(starsFor(game(5, 3), true), 1);
});
