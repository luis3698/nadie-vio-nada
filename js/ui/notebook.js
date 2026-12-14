import { castOf, personOf, tidy, wears } from '../data/village.js';
import { $, el, fill } from './dom.js';
import { drawBoard } from './board.js';
import { drawPerson } from './sprites.js';
import { toggleThread, threadsOf } from '../game/threads.js';

export function openNotebook(game) {
  drawBoard($('#board'), $('#links'), game);
  const cast = castOf(game.case.theme);
  const { theme, theftSlot, chain } = game.case;
  const talk = chain ? ` Corre el chisme de que fue ${personOf(theme, chain.goat).name}: averigua quién lo inventó.` : '';
  $('#case-fact').textContent = theme.hook(theftSlot) + tidy(talk);
  drawThreads(game);
  $('#suspects').replaceChildren(...cast.map((s) => el('li', `${s.name}, ${s.role}: lleva ${wears(s)}.`)));
  $('#notebook').showModal();
}

// Se elige una pista y luego una persona para atar (o desatar) un hilo.
let picked = null;

function drawThreads(game) {
  const cast = castOf(game.case.theme);
  if (!game.notebook.some((k) => k.id === picked)) picked = null;
  const threads = threadsOf(game);
  const button = (text, pressed, onClick) => {
    const node = el('button', text);
    node.setAttribute('aria-pressed', String(pressed));
    node.addEventListener('click', onClick);
    return node;
  };
  const clues = new Map(game.notebook.map((k) => [k.id, button(k.text, k.id === picked, () => {
    picked = k.id === picked ? null : k.id;
    drawThreads(game);
  })]));
  const people = new Map(cast.map((s) => {
    const tied = picked && threads.some(([c, p]) => c === picked && p === s.id);
    const node = button(s.name, Boolean(tied), () => {
      if (!picked) return;
      toggleThread(game, picked, s.id);
      drawThreads(game);
    });
    const face = document.createElement('canvas');
    face.width = 12;
    face.height = 16;
    drawPerson(face.getContext('2d'), s.traits, s.color, 0, 0);
    node.prepend(face);
    return [s.id, node];
  }));
  $('#clues').replaceChildren(...(clues.size ? clues.values() : [el('p', 'Todavía no hay pistas.', 'hint')]));
  $('#faces').replaceChildren(...people.values());

  // Los hilos van en un SVG por detrás de las fichas.
  const lay = () => {
    const box = $('#corkboard').getBoundingClientRect();
    $('#yarn').replaceChildren(...threads.map(([clue, person]) => {
      const [a, b] = [clues.get(clue).getBoundingClientRect(), people.get(person).getBoundingClientRect()];
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', a.right - box.left);
      line.setAttribute('y1', a.top + a.height / 2 - box.top);
      line.setAttribute('x2', b.left - box.left);
      line.setAttribute('y2', b.top + b.height / 2 - box.top);
      return line;
    }));
  };
  requestAnimationFrame(lay);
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
