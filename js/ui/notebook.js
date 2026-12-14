import { castOf, personOf, tidy, wears } from '../data/village.js';
import { $, el, fill } from './dom.js';
import { drawBoard } from './board.js';

export function openNotebook(game) {
  drawBoard($('#board'), $('#links'), game);
  const cast = castOf(game.case.theme);
  const { theme, theftSlot, chain } = game.case;
  const talk = chain ? ` Corre el chisme de que fue ${personOf(theme, chain.goat).name}: averigua quién lo inventó.` : '';
  $('#case-fact').textContent = theme.hook(theftSlot) + tidy(talk);
  const clues = game.notebook.map((k) => el('li', k.text));
  $('#clues').replaceChildren(...(clues.length ? clues : [el('li', 'Todavía no hay pistas.')]));
  $('#suspects').replaceChildren(...cast.map((s) => el('li', `${s.name}, ${s.role}: lleva ${wears(s)}.`)));
  $('#notebook').showModal();
}

export function openAccuse(game) {
  const { theme, partner } = game.case;
  const cast = castOf(theme);
  fill($('#suspect'), cast.map((s) => [s.id, `${s.name}, ${s.role}`]));
  fill($('#proof'), [['', 'Sin prueba'], ...game.notebook.filter((k) => k.kind !== 'rumor').map((k) => [k.id, k.text])]);
  $('#place-row').hidden = !theme.find;
  fill($('#place'), Object.entries(theme.places).filter(([id]) => id !== 'alcaldia'));
  $('#rumor-row').hidden = !theme.frame;
  const heard = game.notebook.filter((k) => k.kind === 'rumor');
  fill($('#false-rumor'), [['', 'No lo sé'], ...heard.map((k) => [k.id, k.text])]);
  $('#accuse-hint').textContent = `Solo hay una oportunidad. ${theme.accuseHint}`;
  $('#partner-row').hidden = !partner;
  fill($('#suspect2'), cast.map((s) => [s.id, `${s.name}, ${s.role}`]));
  $('#accuse').showModal();
}
