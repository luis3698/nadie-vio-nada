// Cada rasgo lo comparten dos personas: una sola pista nunca basta para acusar.
// seen: cómo lo describe un testigo. trace: lo que ese rasgo deja atrás.
export const TRAITS = {
  ruana: { name: 'ruana', seen: 'una ruana', trace: 'una hebra de lana de ruana' },
  sombrero: { name: 'sombrero aguadeño', seen: 'un sombrero aguadeño', trace: 'una fibra de paja de sombrero' },
  gafas: { name: 'gafas', seen: 'gafas', trace: 'un pañito de limpiar gafas' },
  mochila: { name: 'mochila de fique', seen: 'una mochila de fique', trace: 'una cabuya de mochila' },
  llaves: { name: 'manojo de llaves', seen: 'un manojo de llaves que sonaba', trace: 'una llave pequeña caída' },
  panoleta: { name: 'pañoleta roja', seen: 'una pañoleta roja', trace: 'un hilo de pañoleta roja' },
};
export const SUSPECTS = [
  { id: 'panadera', name: 'Doña Rosalba', role: 'la panadera', color: '#e07a5f',
    voice: 'cariñosa y habladora; trata a todos de "mijo" o "mija"',
    traits: ['panoleta', 'ruana'], },
  { id: 'caficultor', name: 'Don Evelio', role: 'el caficultor', color: '#81b29a',
    voice: 'de pocas palabras, desconfiado, usa refranes del campo',
    traits: ['ruana', 'sombrero'], },
  { id: 'maestra', name: 'La profe Nubia', role: 'la maestra', color: '#8e7dbe',
    voice: 'correcta y precisa; corrige la gramática de quien pregunta',
    traits: ['sombrero', 'gafas'], },
  { id: 'musico', name: 'Wilmer', role: 'el músico de la banda', color: '#3d85c6',
    voice: 'relajado y bromista, habla de canciones',
    traits: ['gafas', 'mochila'], },
  { id: 'tendero', name: 'Don Fabio', role: 'el tendero', color: '#f2cc8f',
    voice: 'negociante, siempre ofrece algo de su tienda',
    traits: ['mochila', 'llaves'], },
  { id: 'alcaldesa', name: 'La alcaldesa Consuelo', role: 'la alcaldesa', color: '#d1495b',
    voice: 'solemne, habla como si diera un discurso',
    traits: ['llaves', 'panoleta'], },
];

export const SLOTS = ['20:00', '21:00', '22:00', '23:00'];

export const RUMOR_OBJECTS = [
  { id: 'guante', name: 'un guante' },
  { id: 'boton', name: 'un botón' },
  { id: 'moneda', name: 'una moneda' },
  { id: 'panuelo', name: 'un pañuelo' },
];

// Algunos casos cambian a un vecino por un invitado; conserva su id y su puesto en el mapa.
export const castOf = (theme) => SUSPECTS.map((s) => (theme.guest?.id === s.id ? { ...s, ...theme.guest } : s));
export const personOf = (theme, id) => castOf(theme).find((s) => s.id === id);

// «La profe» a mitad de frase va en minúscula.
export const tidy = (text) => text.replace(/(?<=[^.!?:]\s)La (?=profe|alcaldesa)/g, 'la ')
  .replace(/\b(de|a) el\b/g, '$1l');

export const wears = (suspect) => suspect.traits.map((t) => TRAITS[t].name).join(' y ');
export const suspectById = (id) => SUSPECTS.find((s) => s.id === id);
