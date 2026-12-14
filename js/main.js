import { SUSPECTS, castOf } from './data/village.js';
import { generateCase } from './case/generate.js';
import { createGame, accuse, outOfTime } from './game/state.js';
import { createController } from './game/controller.js';
import { createProgress, starsFor } from './game/progress.js';
import { createScriptedEngine } from './engines/scripted.js';
import { createOllamaEngine, listModels } from './engines/ollama.js';
import { createMap } from './ui/map.js';
import { createTalk } from './ui/dialog.js';
import { openNotebook, openAccuse } from './ui/notebook.js';
import { renderCases, starText } from './ui/cases.js';
import { drawPerson } from './ui/sprites.js';
import { play, toggleMute, startMusic, stopMusic, setVolume, getVolume } from './ui/sound.js';
import { drawScene } from './ui/scenes.js';
import { $, el, fill } from './ui/dom.js';

const PREFERRED_MODEL = 'nemotron-3-nano:4b';
let game = null;
let mode = 'demo';
let current = null; // caso elegido

const storage = () => { try { return localStorage; } catch { return null; } };
const progress = createProgress(storage());

const show = (id) => {
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  scrollTo(0, 0);
  if (id !== 'town') stopMusic();
};

// Anima la escena mientras su pantalla esté a la vista.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(canvas, caseId, extra = () => {}) {
  const ctx = canvas.getContext('2d');
  const frame = (t) => {
    if (canvas.closest('.screen').hidden) return;
    drawScene(ctx, caseId, t);
    extra(ctx, t);
    if (!calm) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
const hasNews = (id) => Boolean(game?.gossip.lines.some((l) => l.who === id && !l.seen));

function update() {
  // En el caso contrarreloj las preguntas se muestran como la noche que pasa.
  const minutes = (game.total - game.left) * (360 / game.total);
  const time = `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
  const clock = game.case.theme.clock ? `Hora: ${time} (amanece a las 6:00) · ` : '';
  $('#left').textContent = `${clock}Preguntas: ${game.left} · Rumores: ${game.gossip.left}`;
  for (const [i, button] of [...$('#people').children].entries()) {
    const s = castOf(game.case.theme)[i];
    button.textContent = hasNews(s.id) ? `${s.name} (!)` : s.name;
  }
  $('#timeup').hidden = !outOfTime(game);
  map.draw();
}

const talk = createTalk({ onChange: () => update() });
const map = createMap($('#map'), {
  onTalk: (id) => { talk.open(id); update(); },
  onStep: () => play('step'),
  isPaused: () => $('#town').hidden || Boolean(document.querySelector('dialog[open]')),
  hasNews,
});

function showCases(chosen = mode) {
  mode = chosen;
  $('#mode-label').textContent = mode === 'demo' ? 'Modo demo: casos fijos, preguntas con botones.' : `Con IA: ${$('#model').value}`;
  renderCases(progress, showBrief);
  show('cases');
}

function showBrief(chosen) {
  current = chosen;
  $('#brief-kicker').textContent = `Caso ${current.id} · ${current.crime}`;
  $('#brief-title').textContent = current.title;
  $('#brief-intro').textContent = current.intro;
  show('brief');
  animate($('#intro-scene'), current.id);
}

function start() {
  const caseData = generateCase(mode === 'demo' ? current.demoSeed : crypto.getRandomValues(new Uint32Array(1))[0], current.id);
  const engine = mode === 'demo' ? createScriptedEngine(caseData.theme) : createOllamaEngine({ model: $('#model').value, caseData });
  engine.warmUp?.().catch(() => {}); // si falla, el aviso sale al preguntar
  game = createGame(caseData);
  talk.start(game, createController(game, engine), mode);
  $('#timeup').hidden = true;
  show('town');
  map.setTheme(caseData.theme);
  map.reset();
  update();
  startMusic(current.id);
  openNotebook(game);
}

async function checkAi() {
  const status = $('#ai-status');
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
    status.textContent = 'En la web se juega la demo. Para preguntar con tus palabras, descarga el proyecto, instala Ollama y abre iniciar.bat.';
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
    status.textContent = `Ollama no responde. Si ya lo tienes, ábrelo y recarga. Si no, instálalo y ejecuta "ollama pull ${PREFERRED_MODEL}". Mientras, juega la demo.`;
  }
}

$('#play-demo').addEventListener('click', () => showCases('demo'));
$('#play-ai').addEventListener('click', () => showCases('ai'));
$('#back-title').addEventListener('click', () => show('title'));
$('#back-cases').addEventListener('click', () => showCases());
$('#begin').addEventListener('click', start);
$('#retry').addEventListener('click', () => showBrief(current));
$('#again').addEventListener('click', () => showCases());
const openPause = () => {
  stopMusic();
  $('#volume').value = getVolume();
  $('#pause-menu').showModal();
};
$('#pause').addEventListener('click', openPause);
$('#pause-menu').addEventListener('close', () => {
  if (!$('#town').hidden) startMusic(current.id);
});
$('#resume').addEventListener('click', () => $('#pause-menu').close());
$('#volume').addEventListener('input', () => setVolume($('#volume').value));
$('#restart').addEventListener('click', () => {
  if (!confirm('¿Reiniciar el caso? Se pierde la partida en curso.')) return;
  $('#pause-menu').close();
  start();
});
$('#leave').addEventListener('click', () => {
  if (!confirm('¿Salir del caso? Se pierde la partida en curso.')) return;
  showCases();
  $('#pause-menu').close();
});
$('#timeup-accuse').addEventListener('click', () => openAccuse(game));
addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'p' && !$('#town').hidden && !document.querySelector('dialog[open]')) openPause();
});
// Cerrar la pestaña a mitad de partida pide confirmación.
addEventListener('beforeunload', (event) => {
  if (game && !game.over && !$('#town').hidden) event.preventDefault();
});
$('#reset-progress').addEventListener('click', () => {
  if (!confirm('¿Borrar estrellas y casos desbloqueados?')) return;
  progress.reset();
  showCases();
});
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
$('#talk').addEventListener('close', () => update());
$('#confirm-accuse').addEventListener('click', () => {
  const { won, story } = accuse(game, game.case.partner ? [$('#suspect').value, $('#suspect2').value] : $('#suspect').value, $('#proof').value || null,
    { place: $('#place').value, rumor: $('#false-rumor').value });
  const stars = starsFor(game, won);
  progress.record(current.id, stars);
  $('#accuse').close();
  $('#verdict').textContent = won ? '¡Caso resuelto!' : 'Se te escapó';
  $('#stars').textContent = starText(stars);
  $('#outro').textContent = won ? current.outro : game.case.theme.lose;
  $('#story').replaceChildren(...story.map((line) => el('li', line)));
  show('ending');
  const { culprit, theme } = game.case;
  const villain = castOf(theme).find((s) => s.id === culprit);
  // Si se resuelve, el culpable queda junto al detective; si no, se escabulle.
  animate($('#end-scene'), current.id, (ctx, t) => {
    const walk = calm ? 0 : 1 + Math.floor(t / 250) % 2;
    if (won) {
      drawPerson(ctx, ['detective'], '#73413c', 130, 96);
      drawPerson(ctx, villain.traits, villain.color, 170, 96);
    } else {
      drawPerson(ctx, ['detective'], '#73413c', 60, 96);
      drawPerson(ctx, villain.traits, villain.color, calm ? 260 : 150 + (t / 30) % 180, 96, walk);
    }
  });
  play(won ? 'win' : 'lose');
});
$('#people').replaceChildren(...SUSPECTS.map((s) => {
  const button = el('button', s.name);
  button.addEventListener('click', () => map.goTo(s.id));
  return button;
}));

const cast = $('#cast').getContext('2d');
SUSPECTS.forEach((s, i) => drawPerson(cast, s.traits, s.color, i * 24 + 6, 4));
checkAi();
