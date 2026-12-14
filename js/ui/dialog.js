import { RUMOR_OBJECTS, castOf, personOf, wears } from '../data/village.js';
import { rumorText } from '../rumor/spread.js';
import { drawPerson } from './sprites.js';
import { $, el, fill } from './dom.js';
import { play } from './sound.js';

const WHY = { 'sin-preguntas': 'ya no quedan preguntas', ocupado: 'espera la respuesta anterior' };
const SHORT = (text) => (text.length > 70 ? `${text.slice(0, 67)}…` : text);

export function createTalk({ onChange }) {
  const box = $('#talk');
  let session = null; // { game, controller, mode, logs, waiting }
  let current = null;
  const person = (id) => personOf(session.game.case.theme, id);
  const cast = () => castOf(session.game.case.theme);

  // Las reacciones pendientes de esta persona entran a su conversación.
  function pull(who) {
    for (const line of session.game.gossip.lines) {
      if (line.who !== who || line.seen) continue;
      line.seen = true;
      (session.logs[who] ??= []).push(['gossip', line.id]);
    }
  }

  function gossipNodes(id) {
    const line = session.game.gossip.lines.find((l) => l.id === id);
    const nodes = [el('p', `${person(line.who).name}: ${line.text}`, 'gossip')];
    if (line.result) {
      nodes.push(el('p', line.result.explanation, 'note'));
    } else {
      const button = el('button', '¿Cómo lo sabe?');
      button.disabled = Boolean(session.waiting) || session.game.left <= 0;
      button.addEventListener('click', () => send(null, () => session.controller.challenge(id), (result) => {
        play(result.caught ? 'clue' : 'talk');
      }));
      nodes.push(button);
    }
    return nodes;
  }

  function paint() {
    if (!current) return;
    const log = $('#log');
    log.replaceChildren(...(session.logs[current] ?? []).flatMap(([kind, value]) =>
      (kind === 'gossip' ? gossipNodes(value) : [el('p', value, kind)])));
    if (session.waiting === current) log.append(el('p', '…pensando…', 'note'));
    log.scrollTop = log.scrollHeight;
    const { game } = session;
    fill($('#evidence'), game.notebook.map((k) => [k.id, SHORT(k.text)]));
    const blocked = Boolean(session.waiting) || game.left <= 0;
    for (const control of box.querySelectorAll('#demo-asks button, #chain-ask button, #free-ask button, #show')) control.disabled = blocked;
    if (!game.notebook.length) $('#show').disabled = true;
    $('#sow').textContent = `Soltar (${game.gossip.left})`;
    $('#sow').disabled = blocked || game.gossip.left <= 0;
  }

  // Gesto de quien acaba de ser pillado.
  function shake() {
    const face = $('#portrait');
    face.classList.remove('shake');
    void face.offsetWidth; // reinicia la animación
    face.classList.add('shake');
  }

  // you: lo que dice el jugador. onOk: qué añadir a la conversación si salió bien.
  async function send(you, run, onOk) {
    const active = session;
    if (active.game.over) return;
    const who = current;
    if (active.waiting) return;
    active.waiting = who;
    const known = active.game.notebook.length;
    const pending = run(who);
    const lines = (active.logs[who] ??= []);
    if (you) lines.push(['you', `Tú: ${you}`]);
    paint();
    const result = await pending;
    active.waiting = null;
    if (active !== session) return; // el jugador ya empezó otra partida
    if (result.ok) {
      if (result.caught) shake();
      onOk(result, lines, who);
      for (const k of active.game.notebook.slice(known)) lines.push(['note', `Anotado: ${k.text}`]);
    } else {
      if (you) lines.pop();
      lines.push(['note', `No se gastó la pregunta: ${WHY[result.error] ?? result.error}.`]);
    }
    pull(who);
    if (active.game.left <= 0) lines.push(['note', 'Se acabaron las preguntas. Hora de acusar.']);
    onChange();
    paint();
  }

  const reply = (result, lines, who) => {
    lines.push(['them', `${person(who).name}: ${result.text}`]);
    if (result.broke === false) lines.push(['note', 'Esa pista no desmiente nada de lo que dijo.']);
    play(result.facts.length ? 'clue' : 'talk');
  };

  // Marca por quién ya se le preguntó a cada persona.
  function fillAbout() {
    const asked = session.asked[current] ?? new Set();
    const chosen = $('#about').value;
    fill($('#about'), cast().filter((s) => s.id !== current)
      .map((s) => [s.id, asked.has(s.id) ? `✓ ${s.name}` : s.name]));
    if (chosen && chosen !== current) $('#about').value = chosen;
  }

  const askTopic = (label, input) => send(label, (who) => session.controller.question(who, input), reply);

  for (const button of box.querySelectorAll('[data-topic]')) {
    button.addEventListener('click', () => askTopic(button.textContent, { topic: button.dataset.topic }));
  }
  $('#ask-about').addEventListener('click', () => {
    const target = $('#about').value;
    (session.asked[current] ??= new Set()).add(target);
    askTopic(`¿Qué sabe de ${person(target).name}?`, { topic: 'persona', target });
    fillAbout();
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
    if (clue) send(`Mire esto: ${clue.text}`, (who) => session.controller.show(who, id), reply);
  });

  fill($('#rumor-object'), RUMOR_OBJECTS.map((o) => [o.id, o.name]));
  $('#sow').addEventListener('click', () => {
    const rumor = { object: $('#rumor-object').value, place: $('#rumor-place').value };
    send(`¿Ya supo? Hallaron ${rumorText(session.game.case.theme, rumor)}.`, (who) => session.controller.sow(who, rumor), () => play('talk'));
  });

  return {
    start(game, controller, mode) {
      session = { game, controller, mode, logs: {}, asked: {}, waiting: null };
      current = null;
      $('#demo-asks').hidden = mode !== 'demo';
      $('#free-ask').hidden = mode === 'demo';
      const { theme } = game.case;
      $('#chain-ask').hidden = !theme.chain && !theme.frame;
      box.querySelector('[data-topic=fuente]').hidden = !theme.chain;
      box.querySelector('[data-topic=chisme]').hidden = !theme.frame;
      box.querySelector('[data-topic=trofeo]').textContent = theme.askScene;
      fill($('#rumor-place'), Object.entries(theme.places));
    },
    open(id) {
      current = id;
      const who = person(id);
      $('#talk-name').textContent = who.name;
      $('#talk-item').textContent = `${who.role}. Siempre lleva ${wears(who)}.`;
      const canvas = $('#portrait');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPerson(ctx, who.traits, who.color, 0, 0);
      $('#about').value = '';
      fillAbout();
      $('#about').selectedIndex = 0;
      pull(id);
      paint();
      box.showModal();
      if (session.mode !== 'demo') $('#question').focus();
      play('talk');
    },
  };
}
