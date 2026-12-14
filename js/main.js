import { SUSPECTS } from './data/village.js';
import { generateCase } from './case/generate.js';
import { createGame, accuse } from './game/state.js';
import { createController, DEMO_SEED } from './game/controller.js';
import { createScriptedEngine } from './engines/scripted.js';
import { createOllamaEngine, listModels } from './engines/ollama.js';
import { createMap } from './ui/map.js';
import { createTalk } from './ui/dialog.js';
import { openNotebook, openAccuse } from './ui/notebook.js';
import { drawPerson } from './ui/sprites.js';
import { play, toggleMute } from './ui/sound.js';
import { $, el, fill } from './ui/dom.js';

const PREFERRED_MODEL = 'nemotron-3-nano:4b';
let game = null;

const show = (id) => {
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  scrollTo(0, 0);
};
const updateHud = () => { $('#left').textContent = `Preguntas: ${game.left}`; };

const talk = createTalk({ onChange: updateHud });
const map = createMap($('#map'), {
  onTalk: (id) => talk.open(id),
  onStep: () => play('step'),
  isPaused: () => $('#town').hidden || Boolean(document.querySelector('dialog[open]')),
});

function start(mode) {
  const caseData = generateCase(mode === 'demo' ? DEMO_SEED : crypto.getRandomValues(new Uint32Array(1))[0]);
  const engine = mode === 'demo' ? createScriptedEngine() : createOllamaEngine({ model: $('#model').value, caseData });
  engine.warmUp?.().catch(() => {}); // si falla, el aviso sale al preguntar
  game = createGame(caseData);
  talk.start(game, createController(game, engine), mode);
  updateHud();
  show('town');
  map.reset();
  openNotebook(game);
}

async function checkAi() {
  const status = $('#ai-status');
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
    status.textContent = 'Para jugar con preguntas libres, descarga el proyecto, instala Ollama y abre iniciar.bat.';
    return;
  }
  try {
    const models = await listModels();
    if (!models.length) throw new Error('sin modelos');
    fill($('#model'), models.map((m) => [m, m]));
    if (models.includes(PREFERRED_MODEL)) $('#model').value = PREFERRED_MODEL;
    $('#model-row').hidden = false;
    $('#play-ai').disabled = false;
    status.textContent = 'Ollama está listo: pregunta lo que quieras.';
  } catch {
    status.textContent = `No encontré Ollama con un modelo. Instálalo, ejecuta "ollama pull ${PREFERRED_MODEL}" y recarga. Mientras, juega la demo.`;
  }
}

$('#play-demo').addEventListener('click', () => start('demo'));
$('#play-ai').addEventListener('click', () => start('ai'));
$('#open-notebook').addEventListener('click', () => openNotebook(game));
$('#open-accuse').addEventListener('click', () => openAccuse(game));
$('#mute').addEventListener('click', () => {
  const muted = toggleMute();
  $('#mute').textContent = `Sonido: ${muted ? 'no' : 'sí'}`;
  $('#mute').setAttribute('aria-pressed', String(muted));
});
for (const button of document.querySelectorAll('dialog .close')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}
$('#confirm-accuse').addEventListener('click', () => {
  const { won, story } = accuse(game, $('#suspect').value, $('#proof').value || null);
  $('#accuse').close();
  $('#verdict').textContent = won ? '¡Caso resuelto!' : 'Se te escapó';
  $('#story').replaceChildren(...story.map((line) => el('li', line)));
  show('ending');
  play(won ? 'win' : 'lose');
});
$('#again').addEventListener('click', () => show('title'));
$('#people').replaceChildren(...SUSPECTS.map((s) => {
  const button = el('button', s.name);
  button.addEventListener('click', () => map.goTo(s.id));
  return button;
}));

const cast = $('#cast').getContext('2d');
SUSPECTS.forEach((s, i) => drawPerson(cast, s.traits, s.color, i * 24 + 6, 4));
checkAi();
