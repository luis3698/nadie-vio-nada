import { spend, note } from '../game/state.js';
import { personOf, tidy } from '../data/village.js';
import { deliver } from './spread.js';

export const FALSE_MARK_COST = 3;

export function sow(game, suspectId, { object, place }) {
  const { gossip } = game;
  const id = `${object}-${place}`;
  if (game.left <= 0) throw new Error('No quedan preguntas');
  if (gossip.left <= 0) throw new Error('No quedan rumores');
  if (gossip.heard[suspectId]?.includes(id)) throw new Error('Ya oyó ese rumor');
  let rumor = gossip.rumors.find((r) => r.id === id);
  if (!rumor) gossip.rumors.push((rumor = { id, object, place, origin: suspectId }));
  gossip.left -= 1;
  const line = deliver(game, suspectId, rumor);
  spend(game);
  return line;
}

export function challenge(game, lineId) {
  const line = game.gossip.lines.find((l) => l.id === lineId);
  if (!line) throw new Error('Esa frase no existe');
  if (line.result) return line.result;
  spend(game);
  const suspectById = (id) => personOf(game.case.theme, id);
  const name = suspectById(line.who).name;
  // Acusar en falso ofende: cuesta caro.
  if (!['desliz', 'complice'].includes(line.kind)) {
    for (let i = 1; i < FALSE_MARK_COST && game.left > 0; i++) spend(game);
  }
  let result = { caught: false, explanation: `${name} no dijo nada que no pudiera saber. Se ofende y pierdes tiempo.`, facts: [] };
  if (line.kind === 'desliz') {
    const { detail, culprit } = game.case;
    const fact = {
      id: 'desliz', kind: 'desliz', about: culprit, proves: culprit,
      text: `${name} sabía algo que nadie le había contado: ${detail.text}.`,
      said: `Eso... eso lo habré oído por ahí.`,
    };
    note(game, [fact]);
    result = { caught: true, explanation: `${name} pierde el color: nadie le había contado eso.`, facts: [fact] };
  } else if (line.kind === 'complice') {
    const { culprit, partner } = game.case;
    const other = suspectById(line.who === culprit ? partner : culprit).name;
    const fact = {
      id: 'complice', kind: 'complice', about: line.who, proves: culprit,
      text: `${name} sabía lo que solo le contaste a ${other}: se hablan a escondidas.`,
      said: 'Bueno... a veces hablamos. ¿Eso es delito?',
    };
    fact.text = tidy(fact.text);
    note(game, [fact]);
    result = { caught: true, explanation: tidy(`${name} se enreda: eso solo se lo dijiste a ${other}.`), facts: [fact] };
  } else if (line.kind === 'eco') {
    result.explanation = tidy(`${name} habla con ${suspectById(line.source).name}: fue quien se lo contó.`);
  }
  line.result = result;
  return result;
}
