import { SUSPECTS, wears } from '../data/village.js';
import { $, el, fill } from './dom.js';

export function openNotebook(game) {
  $('#case-fact').textContent = `La Guacamaya desapareció de la alcaldía hacia las ${game.case.theftSlot}.`;
  const clues = game.notebook.map((k) => el('li', k.text));
  $('#clues').replaceChildren(...(clues.length ? clues : [el('li', 'Todavía no hay pistas.')]));
  $('#suspects').replaceChildren(...SUSPECTS.map((s) => el('li', `${s.name}, ${s.role}: lleva ${wears(s)}.`)));
  $('#notebook').showModal();
}

export function openAccuse(game) {
  fill($('#suspect'), SUSPECTS.map((s) => [s.id, `${s.name}, ${s.role}`]));
  fill($('#proof'), [['', 'Sin prueba'], ...game.notebook.map((k) => [k.id, k.text])]);
  $('#accuse').showModal();
}
