import { createRng } from '../rng.js';
import { SUSPECTS, SLOTS, TRAITS, personOf, tidy } from '../data/village.js';
import { THEMES } from '../data/themes.js';
import { addChain } from './chain.js';
import { addPlaceClues, addRumors } from './finale.js';

const PUBLIC_PLACES = ['plaza', 'panaderia', 'escuela', 'tienda', 'cafetal'];
const ALIBI_PLACES = ['panaderia', 'escuela', 'tienda', 'cafetal'];

// text: lo que queda en la libreta. said: cómo lo dice quien lo cuenta.
const clue = (id, kind, about, text, said, proves = null) =>
  ({ id, kind, about, text: tidy(text), said: tidy(said), proves });

export function generateCase(seed, caseId = 1) {
  const rng = createRng(seed);
  const theme = THEMES[caseId];
  const placeName = (id) => theme.places[id];
  const suspectById = (id) => personOf(theme, id);
  const ids = SUSPECTS.map((s) => s.id);
  const [culprit, herring, seer, finder, denier, gossip] = rng.shuffle(ids);
  const theftSlot = rng.pick(SLOTS.slice(1));
  const hidingPlace = rng.pick(PUBLIC_PLACES);
  const motive = rng.pick(theme.motives);
  const [culpritClaim, herringTruth, herringClaim] = rng.shuffle(ALIBI_PLACES);

  const lookout = rng.pick(PUBLIC_PLACES); // desde donde miraban los testigos
  const whereabouts = {};
  for (const id of ids) {
    whereabouts[id] = Object.fromEntries(SLOTS.map((slot) => [slot, rng.pick(PUBLIC_PLACES)]));
  }
  Object.assign(whereabouts[culprit], { [theftSlot]: 'alcaldia' });
  whereabouts[herring][theftSlot] = herringTruth;
  whereabouts[seer][theftSlot] = lookout;
  whereabouts[denier][theftSlot] = culpritClaim;
  whereabouts[gossip][theftSlot] = herringTruth;
  whereabouts[finder][theftSlot] = lookout; // junto a quien vigilaba: se confirman

  const nameOf = (id) => suspectById(id).name;
  // Un rasgo se ve y el otro deja rastro: solo cruzándolos queda una persona.
  const [seenTrait, leftTrait] = rng.shuffle(suspectById(culprit).traits);

  const sighting = clue('avistamiento', 'avistamiento', culprit,
    `A las ${theftSlot}, ${nameOf(seer)} vio entrar ${theme.into} a alguien con ${TRAITS[seenTrait].seen}.`,
    `A las ${theftSlot} vi entrar ${theme.into} a alguien con ${TRAITS[seenTrait].seen}.`, culprit);
  const trace = clue('rastro', 'rastro', culprit,
    `${nameOf(finder)} encontró ${TRAITS[leftTrait].trace} junto a ${theme.spot}.`,
    `Encontré ${TRAITS[leftTrait].trace} junto a ${theme.spot}.`, culprit);
  sighting.trait = seenTrait;
  trace.trait = leftTrait;
  const denial = (witness, liar, claimed) => clue(`desmentido-${liar}`, 'desmentido', liar,
    `${nameOf(witness)} asegura que a las ${theftSlot} ${nameOf(liar)} no estaba en ${placeName(claimed)}.`,
    `Le aseguro que a las ${theftSlot} ${nameOf(liar)} no estaba en ${placeName(claimed)}.`);
  const gossipDenial = clue(`desmentido-${herring}`, 'desmentido', herring,
    `${nameOf(gossip)} vio a ${nameOf(herring)} a las ${theftSlot} en ${placeName(herringTruth)}, no en ${placeName(herringClaim)}.`,
    `Yo vi a ${nameOf(herring)} a las ${theftSlot} en ${placeName(herringTruth)}, no en ${placeName(herringClaim)}.`);
  // Dos motivos, el real y uno de despiste: el motivo nunca señala a una sola persona.
  const decoy = rng.pick(theme.motives.filter((m) => m.id !== motive.id));
  const motiveClue = (id, m) => clue(`motivo-${id}`, 'motivo', id,
    `Según ${nameOf(theme.accomplice ? seer : gossip)}, ${nameOf(id)} ${m.text}.`,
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
        `${nameOf(herring)} confiesa que estaba en ${placeName(herringTruth)}: ${theme.secrets[herring].secret}.`,
        `Está bien, le digo la verdad: yo estaba en ${placeName(herringTruth)}. ${theme.secrets[herring].confession}`),
    },
  };

  // Con cómplice: miente para cubrir al culpable y da su mismo lugar.
  const partner = theme.accomplice ? gossip : null;
  if (partner) {
    lies[partner] = {
      slot: theftSlot, claimedPlace: culpritClaim, truePlace: herringTruth,
      breakers: [`desmentido-${partner}`],
      admission: clue('complice', 'complice', partner,
        `${nameOf(partner)} admite que mintió para cubrir a ${nameOf(culprit)}: no estuvieron en ${placeName(culpritClaim)}.`,
        `Está bien... no estábamos en ${placeName(culpritClaim)}. Me pidieron que lo dijera.`, culprit),
    };
  }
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
  knowledge[partner ? seer : gossip].motivo = motives;
  if (partner) knowledge[denier].persona[partner] = [denial(denier, partner, culpritClaim)];
  for (const [a, b] of [[seer, finder], [finder, seer]]) {
    const where = `a las ${theftSlot} ${nameOf(b)} estaba en ${placeName(lookout)}`;
    knowledge[a].persona[b] = [clue(`confirma-${b}`, 'confirma', b,
      `${nameOf(a)} confirma que ${where}.`, `Yo le confirmo que ${where}.`)];
  }

  // Red de confianza: un anillo (todos conectados) y una cuerda que lo cruza.
  let network;
  do {
    const ring = rng.shuffle(ids);
    network = Object.fromEntries(ids.map((id) => [id, []]));
    const link = (x, y) => { network[x].push(y); network[y].push(x); };
    ring.forEach((id, i) => link(id, ring[(i + 1) % ring.length]));
    link(ring[0], ring[2 + rng.int(3)]);
  } while (partner && network[culprit].includes(partner)); // los cómplices se hablan a escondidas
  const detail = rng.pick(theme.details);

  const result = { seed, caseId, theme, culprit, partner, theftSlot, hidingPlace, motive, whereabouts, lies, knowledge, network, detail };
  if (theme.chain) addChain(result, rng, { herring, goat: gossip });
  if (theme.find) addPlaceClues(result, rng, { witness: denier });
  if (theme.frame) addRumors(result, rng, { herring, framed: finder, denier });
  return result;
}
