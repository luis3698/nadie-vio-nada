// El chisme avanza por la red de confianza. No conoce la pantalla ni la IA.
import { TRAITS, RUMOR_OBJECTS, placeName } from '../data/village.js';
import { lineFor } from './lines.js';

export const MAX_RUMORS = 3;

export const createGossip = () => ({ left: MAX_RUMORS, rumors: [], heard: {}, lines: [], alert: 0, ticks: 0 });

export const rumorText = ({ object, place }) =>
  `${RUMOR_OBJECTS.find((o) => o.id === object).name} en ${placeName(place)}`;

const physical = (caseData, id) => Object.values(caseData.knowledge).flatMap((k) => k.trofeo).find((k) => k.id === id);
const holderOf = (caseData, clueId) =>
  Object.keys(caseData.knowledge).find((id) => caseData.knowledge[id].trofeo.some((k) => k.id === clueId));

export function deliver(game, who, rumor, from = null) {
  const { gossip } = game;
  const caseData = game.case;
  const heard = (gossip.heard[who] ??= []);
  if (heard.includes(rumor.id)) return null;
  heard.push(rumor.id);

  let kind = 'repite';
  let extra;
  let source = null;
  const finder = holderOf(caseData, 'rastro');
  const lie = caseData.lies[who];
  // Un rumor "toca" a alguien si cae donde dice haber estado.
  const claimed = lie?.claimedPlace ?? caseData.whereabouts[who][caseData.theftSlot];
  const touched = rumor.place === claimed;
  const slipped = gossip.lines.some((l) => l.kind === 'desliz');
  if (who === caseData.culprit) {
    gossip.alert = heard.length;
    if (touched && !slipped) {
      kind = 'desliz';
      extra = caseData.detail.said;
    }
  } else if (lie) {
    if (touched) kind = 'nervios';
  } else if (caseData.network[finder].includes(who)) {
    // Trampa honesta: parece saber de más, pero se lo contó su vecino.
    kind = 'eco';
    source = finder;
    extra = TRAITS[physical(caseData, 'rastro').trait].trace;
  } else if (touched) {
    kind = 'testigo';
  }

  const line = {
    id: `l${gossip.lines.length + 1}`, who, from, source, rumorId: rumor.id, kind,
    text: lineFor(who, kind, rumorText(rumor), extra), seen: false, result: null,
  };
  gossip.lines.push(line);
  return line;
}

// Un paso por la red cada dos preguntas.
export function advance(game) {
  const { gossip } = game;
  gossip.ticks += 1;
  if (gossip.ticks % 2) return [];
  const fresh = [];
  for (const rumor of gossip.rumors) {
    const tellers = Object.keys(gossip.heard).filter((id) => gossip.heard[id].includes(rumor.id));
    for (const teller of tellers) {
      for (const next of game.case.network[teller]) {
        const line = deliver(game, next, rumor, teller);
        if (line) fresh.push(line);
      }
    }
  }
  return fresh;
}
