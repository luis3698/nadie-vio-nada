import { SLOTS, personOf, tidy } from '../data/village.js';
import { createGossip, advance, MAX_RUMORS } from '../rumor/spread.js';

export function createGame(caseData, questions = caseData.theme.questions ?? 20) {
  return { case: caseData, total: questions, left: questions, notebook: [], gossip: createGossip(), over: false };
}

export const outOfTime = (game) => game.left <= 0 && !game.over;

export function spend(game) {
  if (game.left <= 0) throw new Error('No quedan preguntas');
  game.left -= 1;
  advance(game);
}

export function note(game, facts) {
  for (const fact of facts) {
    if (!game.notebook.some((k) => k.id === fact.id)) game.notebook.push(fact);
  }
}

// Lo visto y lo hallado no se suelta en frío.
const secret = (k) => k.id === 'avistamiento' || k.id === 'rastro' || k.kind === 'lugar';
const CAUGHT = ['admision', 'complice', 'origen', 'desliz'];

// Habla quien oye un rumor sobre donde estaba, o cuando ya se pilló a alguien mintiendo.
function talkative(game, suspectId) {
  if (game.notebook.some((k) => CAUGHT.includes(k.kind))) return true;
  const { lies, whereabouts, theftSlot } = game.case;
  const where = lies[suspectId]?.claimedPlace ?? whereabouts[suspectId][theftSlot];
  const { heard, rumors } = game.gossip;
  return (heard[suspectId] ?? []).some((id) => rumors.find((r) => r.id === id).place === where);
}

export function ask(game, suspectId, topic, target) {
  spend(game);
  const known = game.case.knowledge[suspectId];
  const admitted = game.notebook.find((k) => k.id === `admision-${suspectId}`);
  const byTopic = {
    coartada: () => [admitted ?? known.coartada],
    persona: () => known.persona[target] ?? [],
    trofeo: () => known.trofeo,
    motivo: () => known.motivo,
    chisme: () => known.chisme ?? [],
    fuente: () => {
      const real = game.notebook.find((k) => k.id === `cadena-real-${suspectId}`);
      return real ? [real] : (known.cadena ?? []);
    },
  };
  // Con el tercer rumor el culpable borra el rastro que aún no se haya visto.
  const gone = game.gossip.alert >= MAX_RUMORS;
  const noted = (k) => game.notebook.some((n) => n.id === k.id);
  const all = (byTopic[topic]?.() ?? []).filter((k) => !(gone && k.id === 'rastro' && !noted(k)));
  const loose = talkative(game, suspectId);
  const facts = all.filter((k) => loose || !secret(k) || noted(k));
  note(game, facts);
  return { facts, shy: facts.length < all.length };
}

export function confront(game, suspectId, clueId) {
  if (!game.notebook.some((k) => k.id === clueId)) throw new Error('Esa pista no está en la libreta');
  spend(game);
  const lie = game.case.lies[suspectId];
  const broke = Boolean(lie?.breakers.includes(clueId));
  const facts = broke ? [lie.special?.[clueId] ?? lie.admission] : [];
  note(game, facts);
  return { broke, facts };
}

// suspects: un id, o dos cuando el caso tiene cómplice.
// place y rumor: lo que además piden los dos últimos casos.
export function accuse(game, suspects, clueId, { place, rumor } = {}) {
  game.over = true;
  const { culprit, partner, theme, theftSlot, hidingPlace, motive, whereabouts, falseRumor, rumors } = game.case;
  const proof = game.notebook.find((k) => k.id === clueId);
  const named = new Set([suspects].flat());
  const guilty = [culprit, partner].filter(Boolean);
  const won = named.size === guilty.length && guilty.every((id) => named.has(id))
    && proof?.proves === culprit && (theme.proofs?.includes(proof.id) ?? true)
    && (!theme.find || place === hidingPlace)
    && (!theme.frame || rumor === falseRumor);
  const nameOf = (id) => personOf(theme, id).name;
  const name = nameOf(culprit);
  const story = SLOTS.map((slot) => {
    if (slot === theftSlot) {
      const helper = partner ? ` ${nameOf(partner)} mintió para cubrirle.` : '';
      const framed = theme.frame
        ? ` Y echó a correr el rumor sobre ${nameOf(rumors.find((r) => r.id === falseRumor).about)}.` : '';
      return `${slot} · ${name} ${theme.deed(theme.places[hidingPlace])}. ¿Por qué? Porque ${motive.text}.${helper}${framed}`;
    }
    return `${slot} · ${name} estaba en ${theme.places[whereabouts[culprit][slot]]}.`;
  });
  return { won, story: story.map(tidy) };
}
