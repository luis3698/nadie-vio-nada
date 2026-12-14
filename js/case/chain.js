// El chisme que ya corría: cada quien dice quién se lo contó y a qué hora.
// Dos mienten: dicen haberlo oído antes de que su supuesta fuente lo supiera.
import { suspectById, tidy } from '../data/village.js';

const clock = (hour) => `${hour}:00 de la mañana`;
const clue = (id, kind, about, text, said, proves = null) =>
  ({ id, kind, about, text: tidy(text), said: tidy(said), proves });

export function addChain(caseData, rng, { herring, goat }) {
  const { culprit, network, lies, knowledge } = caseData;
  const nameOf = (id) => suspectById(id).name;

  // Recorrido desde quien lo inventó: a las 6 nace y cada paso tarda una hora.
  const parent = {};
  const hours = { [culprit]: 6 };
  const queue = [culprit];
  for (const id of queue) {
    for (const next of network[id]) {
      if (next in hours) continue;
      parent[next] = id;
      hours[next] = hours[id] + 1;
      queue.push(next);
    }
  }

  const invented = rng.pick(network[culprit].filter((id) => id !== herring));
  const others = network[herring].filter((id) => id !== parent[herring]);
  const clean = others.filter((id) => id !== culprit);
  const fake = rng.pick(clean.length ? clean : others);

  const claims = {};
  for (const id of Object.keys(network)) claims[id] = { from: parent[id], hour: hours[id] };
  // Una hora antes que su fuente falsa: así nadie honrado queda en entredicho.
  claims[culprit] = { from: invented, hour: hours[invented] - 1 };
  claims[herring] = { from: fake, hour: hours[fake] - 1 };

  for (const [id, { from, hour }] of Object.entries(claims)) {
    knowledge[id].cadena = [clue(`cadena-${id}`, 'cadena', id,
      `${nameOf(id)} dice que supo el chisme a las ${clock(hour)}, por ${nameOf(from)}.`,
      `A mí me lo contó ${nameOf(from)}, a las ${clock(hour)}.`)];
  }

  lies[culprit].breakers.push(`cadena-${invented}`);
  lies[culprit].special = {
    [`cadena-${invented}`]: clue('origen', 'origen', culprit,
      `${nameOf(culprit)} no pudo oírlo de ${nameOf(invented)}: el chisme lo inventó ${nameOf(culprit)}.`,
      'Está bien... ese chisme lo solté yo. Pero solo el chisme, ¿oyó?', culprit),
  };
  lies[herring].breakers.push(`cadena-${fake}`);
  lies[herring].special = {
    [`cadena-${fake}`]: clue(`cadena-real-${herring}`, 'cadena', herring,
      `${nameOf(herring)} admite que en realidad lo supo a las ${clock(hours[herring])}, por ${nameOf(parent[herring])}.`,
      `Bueno, en verdad me lo contó ${nameOf(parent[herring])}, a las ${clock(hours[herring])}.`),
  };
  caseData.chain = { goat, claims, hours };
}
