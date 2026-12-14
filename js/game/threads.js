// Los hilos del tablero los ata el jugador: el juego no saca conclusiones por él.
export const threadsOf = (game) => [...(game.threads ?? [])].map((key) => key.split('>'));

export function toggleThread(game, clueId, suspectId) {
  if (!game.notebook.some((k) => k.id === clueId)) return;
  const threads = (game.threads ??= new Set());
  const key = `${clueId}>${suspectId}`;
  if (!threads.delete(key)) threads.add(key);
}
