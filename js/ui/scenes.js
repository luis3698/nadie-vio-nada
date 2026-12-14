// Una escena animada por caso, dibujada con rectángulos. t: milisegundos.
const rect = (ctx, color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

const sky = (ctx, colors) => colors.forEach((c, i) => rect(ctx, c, 0, i * (90 / colors.length), 320, Math.ceil(90 / colors.length)));

function hills(ctx, color, base) {
  for (let x = 0; x < 320; x += 4) {
    const h = base + Math.round(12 * Math.sin(x / 37) + 6 * Math.sin(x / 13));
    rect(ctx, color, x, 90 - h, 4, h);
  }
}

function house(ctx, x, w, h, wall, roof, light) {
  rect(ctx, wall, x, 92 - h, w, h);
  rect(ctx, roof, x - 3, 92 - h - 7, w + 6, 8);
  rect(ctx, light, x + 6, 98 - h, 7, 7);
  rect(ctx, light, x + w - 13, 98 - h, 7, 7);
  rect(ctx, '#1a1c2c', x + w / 2 - 4, 80, 8, 12);
}

const SCENES = {
  // feria con pólvora
  1(ctx, t) {
    sky(ctx, ['#14162b', '#1d2147', '#29366f']);
    for (let b = 0; b < 3; b++) {
      const age = ((t / 900) + b * 0.33) % 1;
      const [x, y] = [60 + b * 100, 22 + (b % 2) * 14];
      for (let a = 0; a < 10; a++) {
        rect(ctx, ['#ffcd75', '#ef7d57', '#41a6f6'][b], x + Math.cos(a * 0.628) * age * 26, y + Math.sin(a * 0.628) * age * 26, 2, 2);
      }
    }
    hills(ctx, '#1f3a3a', 28);
    house(ctx, 40, 56, 30, '#c28569', '#b13e53', '#ffcd75');
    house(ctx, 130, 70, 40, '#f2e6c9', '#3b5dc9', '#ffcd75');
    house(ctx, 236, 50, 28, '#ffcd75', '#5d275d', '#fff2c2');
    for (let x = 0; x < 320; x += 16) rect(ctx, ['#d1263b', '#ffcd75', '#38b764'][(x / 16) % 3], x, 56 + Math.sin(x / 40) * 3, 5, 6);
  },
  // finca al amanecer
  2(ctx, t) {
    sky(ctx, ['#566c86', '#ef7d57', '#ffcd75']);
    rect(ctx, '#fff2c2', 232, 40 - ((t / 400) % 10), 22, 22);
    hills(ctx, '#2f6b3a', 34);
    house(ctx, 34, 76, 34, '#cfc6b8', '#8a3b2a', '#566c86');
    for (let x = 130; x < 320; x += 18) {
      rect(ctx, '#257179', x, 74 + (x % 3), 12, 14);
      rect(ctx, '#b13e53', x + 4, 79 + (x % 3), 2, 2);
    }
  },
  // escenario del concurso
  3(ctx, t) {
    sky(ctx, ['#2b1d3a', '#3d2a52', '#5d3a6e']);
    rect(ctx, '#733e39', 40, 62, 240, 30);
    for (let x = 0; x < 320; x += 20) {
      if (x < 50 || x > 250) rect(ctx, '#b13e53', x, 0, 16, 92);
    }
    for (let i = 0; i < 6; i++) {
      rect(ctx, '#f4f4f4', 70 + i * 32, 54, 10, 8);
      rect(ctx, '#c9c3b8', 72 + i * 32, 50 - ((t / 200 + i * 3) % 8), 2, 4);
    }
    rect(ctx, '#ffcd75', 150, 24 + Math.sin(t / 500) * 2, 20, 20);
  },
  // niebla
  4(ctx, t) {
    sky(ctx, ['#0f1424', '#1b2338', '#33415c']);
    rect(ctx, '#e8e4da', 250, 14, 14, 14);
    hills(ctx, '#20342f', 30);
    house(ctx, 140, 54, 34, '#b8c4d0', '#5d6a8a', '#1a1c2c');
    rect(ctx, '#d97b29', 60 + Math.sin(t / 900) * 24, 72, 5, 5);
    for (let i = 0; i < 9; i++) {
      const x = ((t / 60) * (1 + (i % 3)) / 3 + i * 47) % 400 - 80;
      rect(ctx, 'rgba(200,210,225,.16)', x, 40 + (i % 5) * 11, 90, 9);
    }
  },
  // tormenta
  5(ctx, t) {
    const flash = t % 3600 < 120;
    sky(ctx, flash ? ['#8d99a6', '#b8c2d6', '#dfe4ee'] : ['#0d1020', '#161b30', '#252b45']);
    hills(ctx, '#141c24', 32);
    house(ctx, 96, 128, 46, '#6c5b4f', '#3a2430', flash ? '#1a1c2c' : '#e8a84a');
    for (let i = 0; i < 70; i++) {
      rect(ctx, '#8fb6d9', (i * 53 + t / 12) % 320, (i * 29 + t / 4) % 112, 1, 4);
    }
    if (flash) for (let i = 0; i < 6; i++) rect(ctx, '#fff2c2', 262 + (i % 2) * 6, i * 9, 3, 11);
  },
};

export function drawScene(ctx, caseId, t = 0) {
  SCENES[caseId](ctx, t);
  rect(ctx, '#111322', 0, 92, 320, 28);
}
