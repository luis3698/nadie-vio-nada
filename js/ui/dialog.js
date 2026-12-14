import { SUSPECTS, suspectById, wears } from '../data/village.js';
import { drawPerson } from './sprites.js';
import { $, el, fill } from './dom.js';
import { play } from './sound.js';

const SHORT = (text) => (text.length > 70 ? `${text.slice(0, 67)}…` : text);

export function createTalk({ onChange }) {
  const box = $('#talk');
  let session = null; // { game, controller, mode, logs, waiting }
  let current = null;

  function paint() {
    if (!current) return;
    const log = $('#log');
    log.replaceChildren(...(session.logs[current] ?? []).map(([className, text]) => el('p', text, className)));
    if (session.waiting === current) log.append(el('p', '…pensando…', 'note'));
    log.scrollTop = log.scrollHeight;
    fill($('#evidence'), session.game.notebook.map((k) => [k.id, SHORT(k.text)]));
    const blocked = Boolean(session.waiting) || session.game.left <= 0;
    for (const control of box.querySelectorAll('#demo-asks button, #free-ask button, #show')) control.disabled = blocked;
    if (!session.game.notebook.length) $('#show').disabled = true;
  }

  async function send(you, run) {
    const active = session;
    const who = current;
    if (active.waiting) return;
    active.waiting = who;
    const known = active.game.notebook.length;
    const pending = run(who);
    (active.logs[who] ??= []).push(['you', `Tú: ${you}`]);
    paint();
    const result = await pending;
    active.waiting = null;
    if (active !== session) return; // el jugador ya empezó otra partida
    const lines = active.logs[who];
    const name = suspectById(who).name;
    if (result.ok) {
      lines.push(['them', `${name}: ${result.text}`]);
      const added = active.game.notebook.slice(known);
      for (const k of added) lines.push(['note', `Anotado: ${k.text}`]);
      if (result.broke === false) lines.push(['note', 'Esa pista no desmiente nada de lo que dijo.']);
      play(added.length ? 'clue' : 'talk');
    } else {
      lines.pop();
      lines.push(['note', `${result.text} (No se gastó la pregunta: ${result.error}.)`]);
    }
    if (active.game.left <= 0) lines.push(['note', 'Se acabaron las preguntas. Hora de acusar.']);
    onChange();
    paint();
  }

  const askTopic = (label, input) => send(label, (who) => session.controller.question(who, input));

  for (const button of box.querySelectorAll('[data-topic]')) {
    button.addEventListener('click', () => askTopic(button.textContent, { topic: button.dataset.topic }));
  }
  $('#ask-about').addEventListener('click', () => {
    const target = $('#about').value;
    askTopic(`¿Qué sabe de ${suspectById(target).name}?`, { topic: 'persona', target });
  });
  $('#free-ask').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('#question').value.trim();
    if (!text || session.waiting) return;
    $('#question').value = '';
    askTopic(text, text);
  });
  $('#show').addEventListener('click', () => {
    const id = $('#evidence').value;
    const clue = session.game.notebook.find((k) => k.id === id);
    if (clue) send(`Mire esto: ${clue.text}`, (who) => session.controller.show(who, id));
  });

  return {
    start(game, controller, mode) {
      session = { game, controller, mode, logs: {}, waiting: null };
      current = null;
      $('#demo-asks').hidden = mode !== 'demo';
      $('#free-ask').hidden = mode === 'demo';
    },
    open(id) {
      current = id;
      const who = suspectById(id);
      $('#talk-name').textContent = who.name;
      $('#talk-item').textContent = `${who.role}. Siempre lleva ${wears(who)}.`;
      const canvas = $('#portrait');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPerson(ctx, who.traits, who.color, 0, 0);
      fill($('#about'), SUSPECTS.filter((s) => s.id !== id).map((s) => [s.id, s.name]));
      paint();
      box.showModal();
      if (session.mode !== 'demo') $('#question').focus();
      play('talk');
    },
  };
}
