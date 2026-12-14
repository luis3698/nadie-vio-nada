// Lo que dice cada quien al oír un rumor. Lo escribe el código para que ningún dato cambie.
// Todas las reacciones tienen la misma forma: la diferencia está en lo que cada quien sabe.
const OPEN = {
  panadera: 'Ay, mijo,', caficultor: 'Pues vea,', maestra: 'Permítame precisar:',
  musico: 'Uy, parcero,', tendero: 'Entre nos,', alcaldesa: 'Como primera autoridad, declaro:',
};

const BECAUSE = {
  repite: () => 'a mí nadie me había dicho nada de eso',
  nervios: () => 'yo anduve un buen rato por ese lado y ni me fijé',
  testigo: () => 'yo estuve allá a esa hora y no vi nada en el suelo',
  desliz: (detail) => detail,
  eco: (spot) => `me contaron que junto a ${spot} quedó algo`,
  complice: (first) => `primero me llegó lo de ${first} y ahora esto`,
  doble: (first) => `primero me llegó lo de ${first} y ahora esto`,
};

export const lineFor = (who, kind, rumorText, extra, open = OPEN[who]) =>
  `${open} ¿que hallaron ${rumorText}? Raro, porque ${BECAUSE[kind](extra)}.`;
