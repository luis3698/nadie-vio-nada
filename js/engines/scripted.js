// Motor del modo demo: respuestas escritas de antemano, sin IA.
export const LINES = {
  panadera: { open: 'Ay, mijo, claro que le cuento.', none: 'De eso no sé nada, mijo. ¿Un pandebono?', deny: '¿Y eso qué tiene que ver conmigo, mija?', fail: 'Espérese, que se me quema el pan...' },
  caficultor: { open: 'Pues vea.', none: 'En boca cerrada no entran moscas.', deny: 'Con eso no me coge.', fail: 'Mmm... déjeme pensarlo.' },
  maestra: { open: 'Con mucho gusto, y vocalizando.', none: 'No me consta, y no afirmo lo que no me consta.', deny: 'Esa conclusión no se sigue de la premisa.', fail: 'Un momento, se me fue la idea.' },
  musico: { open: 'Listo, ahí le va.', none: 'De eso no me sé ni la primera estrofa.', deny: 'Esa nota desafina, parcero.', fail: 'Perdón, andaba tarareando.' },
  tendero: { open: 'A la orden. Y de paso lleve algo.', none: 'Eso no lo tengo en existencias.', deny: 'Eso no me lo cobre a mí.', fail: 'Ya vuelvo, que hay un cliente.' },
  alcaldesa: { open: 'En honor a la verdad, declaro:', none: 'La administración no tiene información al respecto.', deny: 'Rechazo categóricamente esa insinuación.', fail: 'Permítame consultar con mi despacho.' },
};

export const linesFor = (theme, id) => (theme?.guest?.id === id ? theme.guest.lines : LINES[id]);

// Lo dice quien vio algo y aún no se anima: es la pista para soltarle un rumor.
export const SHY = 'Algo noté esa noche, pero en frío no me sale. Si se hablara de donde yo andaba...';

export function createScriptedEngine(theme) {
  return {
    interpret: async (question) => question,
    speak: async ({ suspectId, facts, broke, shy }) => {
      const lines = linesFor(theme, suspectId);
      if (broke === true) return facts.map((f) => f.said).join(' ');
      if (broke === false) return lines.deny;
      if (shy) return [lines.open, ...facts.map((f) => f.said), SHY].join(' ');
      if (!facts.length) return lines.none;
      return `${lines.open} ${facts.map((f) => f.said).join(' ')}`;
    },
  };
}
