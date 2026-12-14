import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, parseVolume, frequency } from '../js/ui/sound.js';
import { toggleThread, threadsOf } from '../js/game/threads.js';
import { createGame, ask, outOfTime } from '../js/game/state.js';
import { generateCase } from '../js/case/generate.js';
import { drawScene } from '../js/ui/scenes.js';

test('cada caso tiene su propia música', () => {
  const tunes = [1, 2, 3, 4, 5].map((id) => JSON.stringify(TRACKS[id]));
  assert.equal(new Set(tunes).size, 5);
  for (const id of [1, 2, 3, 4, 5]) {
    for (const note of [...TRACKS[id].melody, ...TRACKS[id].bass]) {
      assert.ok(note === '-' || frequency(note) > 30, `caso ${id}: ${note}`);
    }
  }
});

test('el volumen guardado se valida', () => {
  assert.equal(parseVolume(null), 60);
  assert.equal(parseVolume('basura'), 60);
  assert.equal(parseVolume('0'), 0);
  assert.equal(parseVolume('250'), 100);
  assert.equal(parseVolume('-4'), 0);
});

test('el jugador ata y desata sus propios hilos; el juego no ata ninguno', () => {
  const g = createGame(generateCase(1));
  ask(g, 'panadera', 'coartada');
  assert.deepEqual(threadsOf(g), []);
  const clue = g.notebook[0].id;
  toggleThread(g, clue, 'musico');
  assert.deepEqual(threadsOf(g), [[clue, 'musico']]);
  toggleThread(g, clue, 'musico');
  assert.deepEqual(threadsOf(g), []);
  toggleThread(g, 'no-existe', 'musico');
  assert.deepEqual(threadsOf(g), []);
});

test('se sabe cuándo se acabó el tiempo y aún falta acusar', () => {
  const g = createGame(generateCase(1), 1);
  assert.equal(outOfTime(g), false);
  ask(g, 'panadera', 'coartada');
  assert.equal(outOfTime(g), true);
  g.over = true;
  assert.equal(outOfTime(g), false);
});

test('las escenas de los cinco casos se dibujan', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, key) => (key === 'canvas' ? { width: 320, height: 120 } : (...a) => calls.push([key, ...a])), set: () => true });
  const seen = [1, 2, 3, 4, 5].map((id) => {
    calls.length = 0;
    drawScene(ctx, id, 1234);
    assert.ok(calls.length > 20, `caso ${id}`);
    return JSON.stringify(calls);
  });
  assert.equal(new Set(seen).size, 5);
});
