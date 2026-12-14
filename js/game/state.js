import { SLOTS, suspectById, placeName } from '../data/village.js';

export function createGame(caseData, questions = 20) {
  return { case: caseData, left: questions, notebook: [], over: false };
}

function spend(game) {
  if (game.left <= 0) throw new Error('No quedan preguntas');
  game.left -= 1;
}

function note(game, facts) {
  for (const fact of facts) {
    if (!game.notebook.some((k) => k.id === fact.id)) game.notebook.push(fact);
  }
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
  };
  const facts = byTopic[topic]?.() ?? [];
  note(game, facts);
  return { facts };
}

export function confront(game, suspectId, clueId) {
  if (!game.notebook.some((k) => k.id === clueId)) throw new Error('Esa pista no está en la libreta');
  spend(game);
  const lie = game.case.lies[suspectId];
  const broke = Boolean(lie?.breakers.includes(clueId));
  const facts = broke ? [lie.admission] : [];
  note(game, facts);
  return { broke, facts };
}

export function accuse(game, suspectId, clueId) {
  game.over = true;
  const { culprit, theftSlot, hidingPlace, motive, whereabouts } = game.case;
  const proof = game.notebook.find((k) => k.id === clueId);
  const won = suspectId === culprit && proof?.proves === culprit;
  const name = suspectById(culprit).name;
  const story = SLOTS.map((slot) => {
    if (slot === theftSlot) {
      return `${slot} · ${name} entró a la alcaldía, se llevó la Guacamaya de Oro y la escondió en ${placeName(hidingPlace)}. ¿Por qué? Porque ${motive.text}.`;
    }
    return `${slot} · ${name} estaba en ${placeName(whereabouts[culprit][slot])}.`;
  });
  return { won, story };
}
