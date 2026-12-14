// El modelo pequeño a veces improvisa. Lo que confunda el caso se cambia por texto seguro.
import { SUSPECTS, TRAITS } from '../data/village.js';
import { LINES } from './scripted.js';

const CONFESSION = /lo hice yo|fui yo|yo (me )?(la |lo )?(rob[ée]|llev[ée]|tom[ée]|cog[íi]|escond[íi])|me l[ao] (rob[ée]|llev[ée])/i;

const INVENTED = new RegExp([
  ...SUSPECTS.map((s) => s.name.split(' ').pop()),
  ...Object.keys(TRAITS), 'pañoleta',
  'panader', 'caficultor', 'maestr', 'músico', 'tendero', 'alcald', 'escuela', 'tienda', 'cafetal',
].join('|'), 'i');

export function guard(suspectId, facts, text) {
  if (facts.length) return CONFESSION.test(text) ? facts.map((f) => f.said).join(' ') : text;
  return CONFESSION.test(text) || INVENTED.test(text) ? LINES[suspectId].none : text;
}
