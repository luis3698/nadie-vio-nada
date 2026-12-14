import { createRng } from '../rng.js';
import { SUSPECTS, SLOTS, MOTIVES, TRAITS, DETAILS, suspectById, placeName } from '../data/village.js';

const PUBLIC_PLACES = ['plaza', 'panaderia', 'escuela', 'tienda', 'cafetal'];
const ALIBI_PLACES = ['panaderia', 'escuela', 'tienda', 'cafetal'];

// text: lo que queda en la libreta. said: cómo lo dice quien lo cuenta.
const clue = (id, kind, about, text, said, proves = null) => ({ id, kind, about, text, said, proves });

export function generateCase(seed) {
  const rng = createRng(seed);
  const ids = SUSPECTS.map((s) => s.id);
  const [culprit, herring, seer, finder, denier, gossip] = rng.shuffle(ids);
  const theftSlot = rng.pick(SLOTS.slice(1));
  const hidingPlace = rng.pick(PUBLIC_PLACES);
  const motive = rng.pick(MOTIVES);
  const [culpritClaim, herringTruth, herringClaim] = rng.shuffle(ALIBI_PLACES);

  const whereabouts = {};
  for (const id of ids) {
    whereabouts[id] = Object.fromEntries(SLOTS.map((slot) => [slot, rng.pick(PUBLIC_PLACES)]));
  }
  Object.assign(whereabouts[culprit], { [theftSlot]: 'alcaldia' });
  whereabouts[herring][theftSlot] = herringTruth;
  whereabouts[seer][theftSlot] = 'plaza'; // frente a la alcaldía
  whereabouts[denier][theftSlot] = culpritClaim;
  whereabouts[gossip][theftSlot] = herringTruth;
  whereabouts[finder][theftSlot] = 'plaza'; // junto a quien vigilaba: se confirman

  const nameOf = (id) => suspectById(id).name;
  // Un rasgo se ve y el otro deja rastro: solo cruzándolos queda una persona.
  const [seenTrait, leftTrait] = rng.shuffle(suspectById(culprit).traits);

  const sighting = clue('avistamiento', 'avistamiento', culprit,
    `A las ${theftSlot}, ${nameOf(seer)} vio entrar a la alcaldía a alguien con ${TRAITS[seenTrait].seen}.`,
    `A las ${theftSlot} vi entrar a la alcaldía a alguien con ${TRAITS[seenTrait].seen}.`, culprit);
  const trace = clue('rastro', 'rastro', culprit,
    `${nameOf(finder)} encontró ${TRAITS[leftTrait].trace} junto a la vitrina vacía.`,
    `Encontré ${TRAITS[leftTrait].trace} junto a la vitrina vacía.`, culprit);
  sighting.trait = seenTrait;
  trace.trait = leftTrait;
  const denial = (witness, liar, claimed) => clue(`desmentido-${liar}`, 'desmentido', liar,
    `${nameOf(witness)} asegura que a las ${theftSlot} ${nameOf(liar)} no estaba en ${placeName(claimed)}.`,
    `Le aseguro que a las ${theftSlot} ${nameOf(liar)} no estaba en ${placeName(claimed)}.`);
  const gossipDenial = clue(`desmentido-${herring}`, 'desmentido', herring,
    `${nameOf(gossip)} vio a ${nameOf(herring)} a las ${theftSlot} en ${placeName(herringTruth)}, no en ${placeName(herringClaim)}.`,
    `Yo vi a ${nameOf(herring)} a las ${theftSlot} en ${placeName(herringTruth)}, no en ${placeName(herringClaim)}.`);
  // Dos motivos, el real y uno de despiste: el motivo nunca señala a una sola persona.
  const decoy = rng.pick(MOTIVES.filter((m) => m.id !== motive.id));
  const motiveClue = (id, m) => clue(`motivo-${id}`, 'motivo', id,
    `Según ${nameOf(gossip)}, ${nameOf(id)} ${m.text}.`,
    `Mire, yo solo digo que ${nameOf(id)} ${m.text}.`);
  const motives = rng.shuffle([motiveClue(culprit, motive), motiveClue(herring, decoy)]);

  const admission = (id, text, said) => clue(`admision-${id}`, 'admision', id, text, said);
  const lies = {
    [culprit]: {
      slot: theftSlot, claimedPlace: culpritClaim, truePlace: 'alcaldia',
      breakers: ['desmentido-' + culprit, 'avistamiento', 'rastro'],
      admission: admission(culprit, `${nameOf(culprit)} reconoce que mintió: no estuvo en ${placeName(culpritClaim)}.`,
        `Está bien... no estaba en ${placeName(culpritClaim)}. Pero eso no prueba nada.`),
    },
    [herring]: {
      slot: theftSlot, claimedPlace: herringClaim, truePlace: herringTruth,
      breakers: ['desmentido-' + herring],
      admission: admission(herring,
        `${nameOf(herring)} confiesa que estaba en ${placeName(herringTruth)}: ${suspectById(herring).secret}.`,
        `Está bien, le digo la verdad: yo estaba en ${placeName(herringTruth)}. ${suspectById(herring).confession}`),
    },
  };

  const knowledge = {};
  for (const id of ids) {
    const claimed = lies[id]?.claimedPlace ?? whereabouts[id][theftSlot];
    knowledge[id] = {
      coartada: clue(`coartada-${id}`, 'coartada', id,
        `${nameOf(id)} dice que a las ${theftSlot} estaba en ${placeName(claimed)}.`,
        `A las ${theftSlot} yo estaba en ${placeName(claimed)}.`),
      persona: {},
      trofeo: [],
      motivo: [],
    };
  }
  knowledge[seer].persona[culprit] = [sighting];
  knowledge[seer].trofeo = [sighting];
  knowledge[finder].trofeo = [trace];
  knowledge[denier].persona[culprit] = [denial(denier, culprit, culpritClaim)];
  knowledge[gossip].persona[herring] = [gossipDenial];
  knowledge[gossip].motivo = motives;
  for (const [a, b] of [[seer, finder], [finder, seer]]) {
    const where = `a las ${theftSlot} ${nameOf(b)} estaba en ${placeName('plaza')}`;
    knowledge[a].persona[b] = [clue(`confirma-${b}`, 'confirma', b,
      `${nameOf(a)} confirma que ${where}.`, `Yo le confirmo que ${where}.`)];
  }

  // Red de confianza: un anillo (todos conectados) y una cuerda que lo cruza.
  const ring = rng.shuffle(ids);
  const network = Object.fromEntries(ids.map((id) => [id, []]));
  const link = (a, b) => { network[a].push(b); network[b].push(a); };
  ring.forEach((id, i) => link(id, ring[(i + 1) % ring.length]));
  link(ring[0], ring[2 + rng.int(3)]);
  const detail = rng.pick(DETAILS);

  return { seed, culprit, theftSlot, hidingPlace, motive, whereabouts, lies, knowledge, network, detail };
}
