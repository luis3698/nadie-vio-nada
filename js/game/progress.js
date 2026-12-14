const KEY = 'nadie-vio-nada';
const GOOD_PACE = 0.7; // parte de las preguntas

export function starsFor(game, won) {
  if (!won) return 0;
  return 1 + (game.total - game.left <= Math.round(game.total * GOOD_PACE)) + (game.gossip.alert < 3);
}

// El progreso vive en memoria y se copia al navegador si este lo permite.
export function createProgress(storage) {
  const stars = {};
  try {
    const saved = JSON.parse(storage.getItem(KEY))?.stars;
    for (const [id, n] of Object.entries(saved ?? {})) {
      if ([1, 2, 3].includes(n)) stars[id] = n;
    }
  } catch {
    // sin datos o ilegibles: se empieza de cero
  }
  const write = (run) => { try { run(); } catch { /* almacenamiento bloqueado */ } };

  return {
    stars: (id) => stars[id] ?? 0,
    isOpen: (id) => id === 1 || Boolean(stars[id - 1]),
    record(id, n) {
      if (n <= (stars[id] ?? 0)) return;
      stars[id] = n;
      write(() => storage.setItem(KEY, JSON.stringify({ stars })));
    },
    reset() {
      for (const id of Object.keys(stars)) delete stars[id];
      write(() => storage.removeItem(KEY));
    },
  };
}
