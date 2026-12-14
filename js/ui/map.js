import { castOf } from '../data/village.js';
import { drawPerson } from './sprites.js';
import { THEMES } from '../data/themes.js';

const T = 16;
const W = 20;
const H = 15;

// [x, y, ancho, alto] en casillas. El nombre y los colores los pone cada caso.
const BUILDINGS = [
  { rect: [1, 1, 5, 3] }, { rect: [7, 1, 6, 3] }, { rect: [14, 1, 5, 3] },
  { rect: [1, 10, 5, 3] }, { rect: [14, 9, 5, 5], crop: true },
];
const FOUNTAIN = [9, 7, 2, 2];

export const SPOTS = {
  panadera: [3, 4], alcaldesa: [10, 4], maestra: [16, 4],
  tendero: [3, 9], caficultor: [13, 11], musico: [7, 7],
};

// Cada vecino respira en un compás distinto.
const SUSPECTS_BEAT = Object.fromEntries(Object.keys(SPOTS).map((id, i) => [id, i]));

const inside = (x, y, [rx, ry, rw, rh]) => x >= rx && x < rx + rw && y >= ry && y < ry + rh;

function walkable(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  if (BUILDINGS.some((b) => inside(x, y, b.rect)) || inside(x, y, FOUNTAIN)) return false;
  return !Object.values(SPOTS).some(([px, py]) => px === x && py === y);
}

// Camino más corto (BFS) hasta la primera casilla que cumpla `done`.
function path(from, done) {
  const queue = [[from, []]];
  const seen = new Set([String(from)]);
  while (queue.length) {
    const [[x, y], steps] = queue.shift();
    if (done(x, y)) return steps;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [x + dx, y + dy];
      if (seen.has(String(next)) || !walkable(...next)) continue;
      seen.add(String(next));
      queue.push([next, [...steps, next]]);
    }
  }
  return null;
}

const near = (x, y, id) => Math.abs(x - SPOTS[id][0]) + Math.abs(y - SPOTS[id][1]) === 1;

export function createMap(canvas, { onTalk, onStep, isPaused, hasNews }) {
  const ctx = canvas.getContext('2d');
  let player = [10, 12];
  let route = [];
  let goal = null;
  let stride = 0;
  let beat = 0; // hace respirar a los vecinos y saltar el aviso
  let theme = THEMES[1];

  function draw() {
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, 0, W * T, H * T);
    ctx.fillStyle = '#257179';
    for (let i = 0; i < 140; i++) ctx.fillRect((i * 97) % 320, (i * 53) % 240, 2, 1);
    ctx.fillStyle = theme.path;
    ctx.fillRect(2 * T, 4 * T, 16 * T, 6 * T);
    ctx.fillRect(9 * T, 10 * T, 2 * T, 5 * T);

    for (const [i, place] of BUILDINGS.entries()) {
      const b = { ...place, ...theme.buildings[i] };
      const [x, y, w, h] = b.rect.map((n) => n * T);
      if (b.crop) {
        ctx.fillStyle = '#8a5a3b';
        ctx.fillRect(x, y, w, h);
        for (let row = 4; row < h; row += 12) {
          for (let col = 4; col < w; col += 12) {
            ctx.fillStyle = '#257179';
            ctx.fillRect(x + col, y + row, 8, 8);
            ctx.fillStyle = '#b13e53';
            ctx.fillRect(x + col + 2, y + row + 3, 2, 2);
          }
        }
      } else {
        ctx.fillStyle = b.wall;
        ctx.fillRect(x, y + 14, w, h - 14);
        ctx.fillStyle = b.roof;
        ctx.fillRect(x - 2, y, w + 4, 16);
        ctx.fillStyle = '#1a1c2c';
        ctx.fillRect(x + w / 2 - 6, y + h - 16, 12, 16);
        ctx.fillRect(x + 8, y + 22, 10, 10);
        ctx.fillRect(x + w - 18, y + 22, 10, 10);
      }
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f4f4f4';
      ctx.fillText(b.name, x + w / 2, y + 10);
    }

    const [fx, fy] = FOUNTAIN.map((n) => n * T);
    ctx.fillStyle = '#566c86';
    ctx.fillRect(fx, fy, 32, 32);
    ctx.fillStyle = '#41a6f6';
    ctx.fillRect(fx + 4, fy + 4, 24, 24);
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(fx + 14, fy + 8, 4, 12);

    for (const s of castOf(theme)) {
      const [x, y] = SPOTS[s.id];
      const hop = hasNews(s.id) ? beat % 2 * 2 : 0;
      drawPerson(ctx, s.traits, s.color, x * T + 2, y * T - (beat % 8 === SUSPECTS_BEAT[s.id] ? 1 : 0));
      if (hasNews(s.id)) {
        ctx.fillStyle = '#b13e53';
        ctx.fillRect(x * T + 11, y * T - 9 - hop, 7, 11);
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(x * T + 14, y * T - 7 - hop, 1, 4);
        ctx.fillRect(x * T + 14, y * T - 1 - hop, 1, 1);
      }
      if (near(...player, s.id)) {
        ctx.fillStyle = '#ffcd75';
        ctx.fillRect(x * T + 6, y * T - 7, 4, 4);
      }
    }
    drawPerson(ctx, ['detective'], '#73413c', player[0] * T + 2, player[1] * T, stride);
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) {
    setInterval(() => {
      if (isPaused()) return;
      beat += 1;
      if (!route.length) stride = 0;
      draw();
    }, 320);
  }

  function arrive() {
    if (goal && near(...player, goal)) {
      const id = goal;
      goal = null;
      onTalk(id);
    }
  }

  setInterval(() => {
    if (!route.length || isPaused()) return;
    player = route.shift();
    stride = stride === 1 ? 2 : 1;
    onStep();
    draw();
    if (!route.length) arrive();
  }, 90);

  function goTo(id) {
    goal = id;
    route = path(player, (x, y) => near(x, y, id)) ?? [];
    if (!route.length) arrive();
  }

  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - box.left - canvas.clientLeft) / canvas.clientWidth * W);
    const y = Math.floor((event.clientY - box.top - canvas.clientTop) / canvas.clientHeight * H);
    // El toque sobre la cabeza del personaje también cuenta.
    const person = Object.keys(SPOTS).find((id) => SPOTS[id][0] === x && Math.abs(SPOTS[id][1] - y) <= 1);
    if (person) return goTo(person);
    goal = null;
    route = path(player, (px, py) => px === x && py === y) ?? [];
  });

  const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  addEventListener('keydown', (event) => {
    if (isPaused()) return;
    const move = KEYS[event.key];
    if (move) {
      event.preventDefault();
      route = [];
      goal = null;
      const next = [player[0] + move[0], player[1] + move[1]];
      if (walkable(...next)) {
        player = next;
        onStep();
        draw();
      }
    } else if (event.key.toLowerCase() === 'e') {
      const id = Object.keys(SPOTS).find((key) => near(...player, key));
      if (id) {
        event.preventDefault();
        onTalk(id);
      }
    }
  });

  return {
    goTo,
    draw,
    setTheme(next) {
      theme = next;
    },
    reset() {
      player = [10, 12];
      route = [];
      goal = null;
      draw();
    },
  };
}
