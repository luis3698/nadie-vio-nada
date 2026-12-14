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

// Accesorios pintados encima: [x, y, ancho, alto, color].
const EXTRAS = {
  ruana: [[3, 8, 6, 4, '#8a5a3b'], [3, 10, 6, 1, '#f2e6c9']],
  sombrero: [[1, 2, 10, 1, '#f2e6c9'], [3, 0, 6, 2, '#f2e6c9'], [3, 1, 6, 1, '#333c57']],
  gafas: [[3, 4, 3, 1, '#1a1c2c'], [6, 4, 3, 1, '#1a1c2c']],
  mochila: [[9, 10, 3, 4, '#d9a066'], [8, 8, 1, 3, '#d9a066']],
  llaves: [[3, 11, 2, 2, '#ffcd75']],
  panoleta: [[4, 7, 4, 1, '#d1263b'], [5, 8, 2, 1, '#d1263b']],
  detective: [[2, 2, 8, 1, '#5d275d'], [3, 0, 6, 2, '#5d275d']],
};

const PALETTE = { h: '#5c3a28', s: '#e8b796', e: '#1a1c2c', p: '#333c57', z: '#1a1c2c' };

// traits: rasgos del sospechoso, o ['detective'] para el jugador.
// step: 0 quieto; 1 y 2 alternan las piernas al caminar.
const STRIDE = {
  1: ['...pp..pp...', '..pp....pp..', '.zzz....zzz.'],
  2: ['...pp..pp...', '....pppp....', '....zzzz....'],
};

export function drawPerson(ctx, traits, color, x, y, step = 0) {
  const body = step ? [...BODY.slice(0, 13), ...STRIDE[step]] : BODY;
  body.forEach((row, j) => {
    [...row].forEach((key, i) => {
      const fill = key === 'c' ? color : PALETTE[key];
      if (!fill) return;
      ctx.fillStyle = fill;
      ctx.fillRect(x + i, y + j, 1, 1);
    });
  });
  for (const [dx, dy, w, h, fill] of traits.flatMap((t) => EXTRAS[t] ?? [])) {
    ctx.fillStyle = fill;
    ctx.fillRect(x + dx, y + dy, w, h);
  }
}
