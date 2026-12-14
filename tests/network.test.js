import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { SUSPECTS } from '../js/data/village.js';
import { THEMES } from '../js/data/themes.js';
const DETAILS = THEMES[1].details;

const CASES = Array.from({ length: 5000 }, (_, seed) => generateCase(seed));
const IDS = SUSPECTS.map((s) => s.id);

test('la red es simétrica, con 2 o 3 vecinos por persona', () => {
  for (const c of CASES) {
    for (const id of IDS) {
      assert.ok([2, 3].includes(c.network[id].length), `seed ${c.seed}`);
      for (const other of c.network[id]) assert.ok(c.network[other].includes(id) && other !== id);
    }
  }
});

test('todos están conectados', () => {
  for (const c of CASES) {
    const seen = new Set([IDS[0]]);
    for (const id of seen) for (const n of c.network[id]) seen.add(n);
    assert.equal(seen.size, 6);
  }
});

test('el detalle secreto no aparece en ningún testimonio', () => {
  assert.ok(DETAILS.length >= 4);
  for (const c of CASES.slice(0, 300)) {
    const texts = JSON.stringify([c.knowledge, c.lies]);
    for (const d of DETAILS) assert.ok(!texts.includes(d.said) && !texts.includes(d.text));
    assert.ok(DETAILS.some((d) => d.id === c.detail.id));
  }
});
