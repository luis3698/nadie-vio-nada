import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { SUSPECTS } from '../js/data/village.js';

const CASES = Array.from({ length: 5000 }, (_, seed) => generateCase(seed));
const others = (c, id) => SUSPECTS.filter((s) => s.id !== id).map((s) => s.id);
const sharable = (c, id) => [...c.knowledge[id].trofeo, ...c.knowledge[id].motivo, ...Object.values(c.knowledge[id].persona).flat()];

test('mismo seed, mismo caso', () => {
  assert.deepEqual(generateCase(7), generateCase(7));
});

test('solo el culpable está en la alcaldía a la hora del robo', () => {
  for (const c of CASES) {
    const there = SUSPECTS.filter((s) => c.whereabouts[s.id][c.theftSlot] === 'alcaldia').map((s) => s.id);
    assert.deepEqual(there, [c.culprit]);
  }
});

test('dos pruebas en manos de dos inocentes distintos', () => {
  for (const c of CASES) {
    const holders = others(c, c.culprit).filter((id) => sharable(c, id).some((k) => k.proves === c.culprit));
    assert.ok(holders.length >= 2, `seed ${c.seed}`);
  }
});

test('toda mentira se puede desmontar con pistas de otra persona', () => {
  for (const c of CASES) {
    for (const [liar, lie] of Object.entries(c.lies)) {
      assert.ok(lie.breakers.length > 0);
      const available = others(c, liar).flatMap((id) => sharable(c, id).map((k) => k.id));
      for (const b of lie.breakers) assert.ok(available.includes(b), `seed ${c.seed}: ${b}`);
    }
  }
});

test('dos mentirosos, uno es el culpable y la pista falsa no estuvo en la alcaldía', () => {
  for (const c of CASES) {
    const liars = Object.keys(c.lies);
    assert.equal(liars.length, 2);
    assert.ok(liars.includes(c.culprit));
    const herring = liars.find((id) => id !== c.culprit);
    assert.notEqual(c.lies[herring].truePlace, 'alcaldia');
    assert.notEqual(c.lies[herring].truePlace, c.lies[herring].claimedPlace);
  }
});

test('cada testimonio coincide con dónde estaba cada quien', () => {
  for (const c of CASES) {
    for (const [liar, lie] of Object.entries(c.lies)) {
      assert.equal(c.whereabouts[liar][c.theftSlot], lie.truePlace);
      const witness = others(c, liar).find((id) => (c.knowledge[id].persona[liar] ?? []).some((k) => k.id === `desmentido-${liar}`));
      const expected = liar === c.culprit ? lie.claimedPlace : lie.truePlace;
      assert.equal(c.whereabouts[witness][c.theftSlot], expected);
    }
  }
});

test('las seis personas pueden ser culpables', () => {
  assert.equal(new Set(CASES.map((c) => c.culprit)).size, 6);
});

test('el motivo nunca señala a una sola persona', () => {
  for (const c of CASES) {
    const about = Object.values(c.knowledge).flatMap((k) => k.motivo).map((k) => k.about);
    assert.equal(new Set(about).size, 2, `seed ${c.seed}`);
    assert.ok(about.includes(c.culprit));
  }
});

const matching = (clue) => SUSPECTS.filter((s) => s.traits.includes(clue.trait)).map((s) => s.id);
const physical = (c) => {
  const all = Object.values(c.knowledge).flatMap((k) => k.trofeo);
  return [all.find((k) => k.id === 'avistamiento'), all.find((k) => k.id === 'rastro')];
};

test('ninguna pista física señala sola a una persona, pero las dos juntas sí', () => {
  for (const c of CASES) {
    const [sighting, trace] = physical(c);
    const a = matching(sighting);
    const b = matching(trace);
    assert.equal(a.length, 2, `seed ${c.seed}`);
    assert.equal(b.length, 2, `seed ${c.seed}`);
    assert.deepEqual(a.filter((id) => b.includes(id)), [c.culprit]);
  }
});

test('cada persona tiene dos rasgos y cada rasgo lo comparten dos', () => {
  const count = {};
  for (const s of SUSPECTS) {
    assert.equal(s.traits.length, 2);
    for (const t of s.traits) count[t] = (count[t] ?? 0) + 1;
  }
  assert.deepEqual(Object.values(count), [2, 2, 2, 2, 2, 2]);
});

test('al menos cuatro personas tienen testimonios sobre ellas', () => {
  for (const c of CASES) {
    const about = new Set(Object.values(c.knowledge).flatMap((k) => Object.keys(k.persona)));
    assert.ok(about.size >= 4, `seed ${c.seed}`);
  }
});

test('lo que se confirma es cierto', () => {
  for (const c of CASES) {
    for (const [id, k] of Object.entries(c.knowledge)) {
      for (const [target, clues] of Object.entries(k.persona)) {
        if (!clues.some((x) => x.id === `confirma-${target}`)) continue;
        assert.ok(!c.lies[target]);
        assert.equal(c.whereabouts[id][c.theftSlot], c.whereabouts[target][c.theftSlot]);
      }
    }
  }
});
