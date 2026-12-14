import { CASES } from '../data/cases.js';
import { $, el } from './dom.js';

export const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export function renderCases(progress, onPick) {
  $('#case-list').replaceChildren(...CASES.map((c) => {
    const open = c.ready && progress.isOpen(c.id);
    const button = el('button', '');
    const state = !c.ready ? 'Próximamente' : open ? starText(progress.stars(c.id)) : 'Bloqueado';
    button.append(el('span', `${open ? '' : '🔒 '}${c.id}. ${c.title} · ${c.crime}`), el('span', state, 'stars'));
    button.disabled = !open;
    button.addEventListener('click', () => onPick(c));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}
