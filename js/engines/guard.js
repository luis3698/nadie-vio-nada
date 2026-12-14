// El modelo pequeño a veces improvisa. Lo que confunda el caso se cambia por texto seguro.
import { SUSPECTS } from '../data/village.js';
import { linesFor } from './scripted.js';
import { THEMES } from '../data/themes.js';

// Todos los lugares de todos los casos, sin el artículo.
const PLACE_WORDS = Object.values(THEMES).flatMap((t) => Object.values(t.places).map((n) => n.replace(/^(el|la|los) /, '')));

const CONFESSION = /lo hice yo|fui yo|(yo|s[íi],?) (l[eo] )?(mat[ée]|envenen[ée])|l[eo] (mat[ée]|envenen[ée])(?!\p{L})|yo (me )?(la |lo )?(rob[ée]|llev[ée]|tom[ée]|cog[íi]|escond[íi])|me l[ao] (rob[ée]|llev[ée])/iu;

// Palabras que cambian el caso: horas, personas, rasgos y lugares.
const KEYWORDS = [
  '\\d{1,2}:\\d{2}',
  ...SUSPECTS.map((s) => s.name.split(' ').pop().toLowerCase()),
  'ruana', 'sombrero', 'gafas', 'mochila', 'llave', 'pañoleta',
  'panader', 'caficultor', 'maestr', 'músico', 'tendero', 'alcaldesa',
  ...PLACE_WORDS,
  'julián', 'fotógraf',
];
const KEYWORD = new RegExp(KEYWORDS.join('|'), 'g');
const keywords = (text) => new Set(text.toLowerCase().match(KEYWORD) ?? []);
const denies = (text) => /(^|\P{L})no(\P{L}|$)/iu.test(text);
const bare = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Fiel: conserva todos los datos, no añade otros y no quita una negación.
function faithful(said, text) {
  const wanted = keywords(said);
  const got = keywords(text);
  return wanted.size > 0 && wanted.size === got.size && [...wanted].every((k) => got.has(k))
    && (!denies(said) || denies(text));
}

export function guard(suspectId, facts, text, question = '', theme) {
  if (facts.length) {
    const said = facts.map((f) => f.said).join(' ');
    return !CONFESSION.test(text) && faithful(said, text) ? text : said;
  }
  const risky = bare(text) === bare(question) || CONFESSION.test(text) || keywords(text).size > 0;
  return risky ? linesFor(theme, suspectId).none : text;
}
