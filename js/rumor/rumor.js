import { spend, note } from '../game/state.js';
import { suspectById } from '../data/village.js';
import { deliver } from './spread.js';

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
  const name = suspectById(line.who).name;
  let result = { caught: false, explanation: `${name} solo repitió lo que le llegó.`, facts: [] };
  if (line.kind === 'desliz') {
    const { detail, culprit } = game.case;
    const fact = {
      id: 'desliz', kind: 'desliz', about: culprit, proves: culprit,
      text: `${name} sabía algo que nadie le había contado: ${detail.text}.`,
      said: `Eso... eso lo habré oído por ahí.`,
    };
    note(game, [fact]);
    result = { caught: true, explanation: `${name} se pone pálido: nadie le había contado eso.`, facts: [fact] };
  } else if (line.kind === 'eco') {
    result.explanation = `${name} habla con ${suspectById(line.source).name}: fue quien se lo contó.`;
  }
  line.result = result;
  return result;
}
