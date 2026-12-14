// Lo propio de los dos últimos casos: dónde está la profe y qué rumor es mentira.
import { SUSPECTS, personOf, tidy } from '../data/village.js';

const PUBLIC = ['plaza', 'panaderia', 'escuela', 'tienda', 'cafetal'];
const clue = (id, kind, about, text, said, extra = {}) =>
  ({ id, kind, about, text: tidy(text), said: tidy(said), proves: null, ...extra });

// Cada pista deja dos sitios posibles; solo juntas señalan uno.
export function addPlaceClues(caseData, rng, { witness }) {
  const { theme, hidingPlace, knowledge, theftSlot } = caseData;
  const [other, another] = rng.shuffle(PUBLIC.filter((p) => p !== hidingPlace));
  const name = (p) => theme.places[p];
  const build = (id, decoy, text, said) => {
    const places = rng.shuffle([hidingPlace, decoy]);
    const where = `${name(places[0])} o ${name(places[1])}`;
    return clue(id, 'lugar', null, text(where), said(where), { places });
  };
  const light = build('lugar-luz', other,
    (w) => `Pasadas las ${theftSlot} se vio una linterna en la niebla, camino de ${w}.`,
    (w) => `Pasadas las ${theftSlot} vi una linterna en la niebla, camino de ${w}. No sé cuál de los dos.`);
  const noise = build('lugar-ruido', another,
    (w) => `Se oyeron golpes en una puerta hacia el lado de ${w}.`,
    (w) => `Oí golpes en una puerta, hacia el lado de ${w}.`);
  caseData.placeClues = [light, noise];
  // Una la cuenta quien desmiente al culpable; la otra, cualquiera del pueblo.
  const second = rng.pick(SUSPECTS.map((s) => s.id).filter((id) => id !== witness && id !== caseData.culprit));
  knowledge[witness].trofeo = [...knowledge[witness].trofeo, light];
  knowledge[second].trofeo = [...knowledge[second].trofeo, noise];
}

// Tres rumores con la misma forma. El culpable sembró el que no es cierto.
export function addRumors(caseData, rng, { herring, framed, denier }) {
  const { theme, whereabouts, theftSlot, hidingPlace, knowledge, culprit } = caseData;
  const truth = whereabouts[framed][theftSlot];
  const elsewhere = hidingPlace !== truth ? hidingPlace : rng.pick(PUBLIC.filter((p) => p !== truth));
  const seen = [
    { about: framed, place: elsewhere, thing: 'un frasco en la mano' },
    { about: herring, place: whereabouts[herring][theftSlot], thing: 'algo escondido bajo el brazo' },
    { about: denier, place: whereabouts[denier][theftSlot], thing: 'una botella sin etiqueta' },
  ];
  const letters = rng.shuffle(['a', 'b', 'c']);
  const rumors = seen.map(({ about, place, thing }, i) => {
    const who = personOf(theme, about).name;
    const what = `vieron a ${who} a las ${theftSlot} en ${theme.places[place]}, con ${thing}`;
    return clue(`rumor-${letters[i]}`, 'rumor', about,
      `Rumor: ${what}.`, `Por ahí dicen que ${what}.`, { place });
  });
  caseData.falseRumor = rumors[0].id;
  caseData.rumors = rumors;
  caseData.culpritName = personOf(theme, culprit).name;
  rng.shuffle(SUSPECTS.map((s) => s.id)).forEach((id, i) => {
    knowledge[id].chisme = [rumors[i % 3]];
  });
}
