// El chisme avanza por la red de confianza. No conoce la pantalla ni la IA.
import { RUMOR_OBJECTS } from '../data/village.js';
import { lineFor } from './lines.js';

export const MAX_RUMORS = 3;

export const createGossip = () => ({ left: MAX_RUMORS, rumors: [], heard: {}, lines: [], secret: {}, alert: 0, ticks: 0 });

export const rumorText = (theme, { object, place }) =>
  `${RUMOR_OBJECTS.find((o) => o.id === object).name} en ${theme.places[place]}`;

const holderOf = (caseData, clueId) =>
  Object.keys(caseData.knowledge).find((id) => caseData.knowledge[id].trofeo.some((k) => k.id === clueId));

export function deliver(game, who, rumor, from = null) {
  const { gossip } = game;
  const caseData = game.case;
  const heard = (gossip.heard[who] ??= []);
  if (heard.includes(rumor.id)) return null;
  // Lo que su cómplice le pasó a escondidas y no le ha llegado por la red.
  const leaked = (gossip.secret[who] ?? []).find((id) => id !== rumor.id && !heard.includes(id));
  const earlier = heard[0];
  heard.push(rumor.id);
  const textOf = (id) => rumorText(caseData.theme, gossip.rumors.find((r) => r.id === id));
  // Los cómplices se avisan cuando el jugador le cuenta algo a uno.
  const pair = [caseData.culprit, caseData.partner];
  if (caseData.partner && from === null && pair.includes(who)) {
    (gossip.secret[pair.find((id) => id !== who)] ??= []).push(rumor.id);
  }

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
  } else if (lie && who !== caseData.partner) {
    if (touched) kind = 'nervios';
  } else if (!caseData.partner && gossip.alert < MAX_RUMORS && caseData.network[finder].includes(who)) {
    // Trampa honesta: parece saber de más, pero se lo contó su vecino.
    kind = 'eco';
    source = finder;
    extra = caseData.theme.spotShort;
  } else if (touched) {
    kind = 'testigo';
  }

  if (caseData.partner && kind !== 'desliz') {
    if (leaked && pair.includes(who)) {
      kind = 'complice';
      extra = textOf(leaked);
    } else if (earlier && !pair.includes(who)) {
      kind = 'doble';
      extra = textOf(earlier);
    }
  }

  const line = {
    id: `l${gossip.lines.length + 1}`, who, from, source, rumorId: rumor.id, kind,
    text: lineFor(who, kind, rumorText(caseData.theme, rumor), extra,
      caseData.theme.guest?.id === who ? caseData.theme.guest.lines.open : undefined), seen: false, result: null,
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
