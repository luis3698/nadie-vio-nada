import { SUSPECTS, suspectById, tidy, wears } from '../data/village.js';
import { $, el, fill } from './dom.js';
import { drawBoard } from './board.js';

export function openNotebook(game) {
  drawBoard($('#board'), $('#links'), game);
  const { theme, theftSlot, chain } = game.case;
  const talk = chain ? ` Corre el chisme de que fue ${suspectById(chain.goat).name}: averigua quién lo inventó.` : '';
  $('#case-fact').textContent = theme.hook(theftSlot) + tidy(talk);
  const clues = game.notebook.map((k) => el('li', k.text));
  $('#clues').replaceChildren(...(clues.length ? clues : [el('li', 'Todavía no hay pistas.')]));
  $('#suspects').replaceChildren(...SUSPECTS.map((s) => el('li', `${s.name}, ${s.role}: lleva ${wears(s)}.`)));
  $('#notebook').showModal();
}

export function openAccuse(game) {
  fill($('#suspect'), SUSPECTS.map((s) => [s.id, `${s.name}, ${s.role}`]));
  fill($('#proof'), [['', 'Sin prueba'], ...game.notebook.map((k) => [k.id, k.text])]);
  $('#accuse-hint').textContent = `Solo hay una oportunidad. ${game.case.theme.accuseHint}`;
  $('#partner-row').hidden = !game.case.partner;
  fill($('#suspect2'), SUSPECTS.map((s) => [s.id, `${s.name}, ${s.role}`]));
  $('#accuse').showModal();
}
