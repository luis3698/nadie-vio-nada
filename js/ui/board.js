import { castOf } from '../data/village.js';
import { drawPerson } from './sprites.js';


// Solo se ven los lazos por los que ya se ha visto correr un chisme.
export function knownLinks(game) {
  const links = new Map();
  for (const line of game.gossip.lines.filter((l) => l.seen)) {
    for (const other of [line.from, line.result && line.source]) {
      if (other) links.set([other, line.who].sort().join(), [other, line.who]);
    }
  }
  return [...links.values()];
}

export function drawBoard(canvas, caption, game) {
  const ctx = canvas.getContext('2d');
  const cast = castOf(game.case.theme);
  const short = (id) => cast.find((s) => s.id === id).name.split(' ').pop();
  const spot = (i) => [
    Math.round(120 + 85 * Math.cos((i / 6) * 2 * Math.PI - Math.PI / 2)),
    Math.round(84 + 62 * Math.sin((i / 6) * 2 * Math.PI - Math.PI / 2)),
  ];
  const at = Object.fromEntries(cast.map((s, i) => [s.id, spot(i)]));
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const links = knownLinks(game);
  ctx.strokeStyle = '#d1263b';
  for (const [a, b] of links) {
    ctx.beginPath();
    ctx.moveTo(...at[a]);
    ctx.lineTo(...at[b]);
    ctx.stroke();
  }
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  for (const s of cast) {
    const [x, y] = at[s.id];
    ctx.fillStyle = '#f2e6c9';
    ctx.fillRect(x - 10, y - 11, 20, 22);
    drawPerson(ctx, s.traits, s.color, x - 6, y - 8);
    ctx.fillStyle = '#f4f4f4';
    ctx.fillText(short(s.id), x, y + 20);
  }
  caption.textContent = links.length
    ? `Se hablan: ${links.map(([a, b]) => `${short(a)} y ${short(b)}`).join('; ')}.`
    : 'Aún no sabes quién habla con quién. Suelta un rumor y mira cómo corre.';
}
