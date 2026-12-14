// Personajes de 12×16 dibujados con texto. h pelo, s piel, e ojos, c ropa, p pantalón, z zapatos.
const BODY = [
  '............',
  '....hhhh....',
  '...hhhhhh...',
  '...hssssh...',
  '...sesses...',
  '...ssssss...',
  '....ssss....',
  '..cccccccc..',
  '.cccccccccc.',
  '.scccccccc s',
  '.scccccccc s',
  '...cccccc...',
  '...pppppp...',
  '...pp..pp...',
  '...pp..pp...',
  '..zzz..zzz..',
];

// Rasgo propio de cada quien, pintado encima: [x, y, ancho, alto, color].
const EXTRAS = {
  panadera: [[3, 8, 6, 5, '#f4f4f4']],
  caficultor: [[1, 2, 10, 1, '#f2e6c9'], [3, 0, 6, 2, '#f2e6c9'], [3, 1, 6, 1, '#333c57']],
  maestra: [[3, 4, 3, 1, '#1a1c2c'], [6, 4, 3, 1, '#1a1c2c'], [3, 1, 6, 1, '#94b0c2']],
  musico: [[10, 3, 2, 8, '#1a1c2c'], [10, 4, 2, 1, '#ffcd75']],
  tendero: [[7, 11, 2, 2, '#ffcd75'], [3, 8, 6, 1, '#f4f4f4']],
  alcaldesa: [[2, 8, 2, 1, '#ffcd75'], [4, 9, 2, 1, '#3b5dc9'], [6, 10, 2, 1, '#b13e53']],
  detective: [[2, 2, 8, 1, '#5d275d'], [3, 0, 6, 2, '#5d275d']],
};

const PALETTE = { h: '#5c3a28', s: '#e8b796', e: '#1a1c2c', p: '#333c57', z: '#1a1c2c' };

export function drawPerson(ctx, id, color, x, y) {
  BODY.forEach((row, j) => {
    [...row].forEach((key, i) => {
      const fill = key === 'c' ? color : PALETTE[key];
      if (!fill) return;
      ctx.fillStyle = fill;
      ctx.fillRect(x + i, y + j, 1, 1);
    });
  });
  for (const [dx, dy, w, h, fill] of EXTRAS[id] ?? []) {
    ctx.fillStyle = fill;
    ctx.fillRect(x + dx, y + dy, w, h);
  }
}
