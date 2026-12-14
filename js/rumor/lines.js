// Lo que dice cada quien al oír un rumor. Lo escribe el código para que ningún dato cambie.
const OPEN = {
  panadera: 'Ay, mijo,', caficultor: 'Pues vea,', maestra: 'Permítame precisar:',
  musico: 'Uy, parcero,', tendero: 'Entre nos,', alcaldesa: 'Como primera autoridad, declaro:',
};

const BODY = {
  repite: (r) => `¿que hallaron ${r}? Primera noticia; yo de eso no sé nada más.`,
  nervios: (r) => `¿que hallaron ${r}? Yo anoche andaba en lo mío... no me miren a mí.`,
  desliz: (r, d) => `¿que hallaron ${r}? Raro, porque ${d}.`,
  encubre: (r) => `otra vez con cuentos: ahora que ${r}. Yo no vi nada y no me pregunte más.`,
  eco: (r, clue) => `sobre ${r} no sé, pero junto a la vitrina había ${clue}.`,
};

export const lineFor = (who, kind, rumorText, extra) => `${OPEN[who]} ${BODY[kind](rumorText, extra)}`;
