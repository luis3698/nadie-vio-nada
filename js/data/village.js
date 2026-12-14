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
    traits: ['panoleta', 'ruana'],
    secret: 'estaba ensayando en secreto una torta que quiere vender a escondidas de su socia',
    confession: 'Estaba ensayando una torta que quiero vender sin que se entere mi socia.' },
  { id: 'caficultor', name: 'Don Evelio', role: 'el caficultor', color: '#81b29a',
    voice: 'de pocas palabras, desconfiado, usa refranes del campo',
    traits: ['ruana', 'sombrero'],
    secret: 'estaba arreglando a escondidas unos bultos de café que se le mojaron antes del concurso',
    confession: 'Estaba salvando unos bultos de café que se me mojaron.' },
  { id: 'maestra', name: 'La profe Nubia', role: 'la maestra', color: '#8e7dbe',
    voice: 'correcta y precisa; corrige la gramática de quien pregunta',
    traits: ['sombrero', 'gafas'],
    secret: 'estaba tomando clases de tango y le da pena que se sepa',
    confession: 'Estaba en clase de tango. Sí, de tango.' },
  { id: 'musico', name: 'Wilmer', role: 'el músico de la banda', color: '#3d85c6',
    voice: 'relajado y bromista, habla de canciones',
    traits: ['gafas', 'mochila'],
    secret: 'estaba practicando porque en realidad no se sabe el himno del pueblo',
    confession: 'Estaba practicando el himno, porque no me lo sé.' },
  { id: 'tendero', name: 'Don Fabio', role: 'el tendero', color: '#f2cc8f',
    voice: 'negociante, siempre ofrece algo de su tienda',
    traits: ['mochila', 'llaves'],
    secret: 'estaba contando una mercancía fiada que no quiere reconocer',
    confession: 'Estaba contando una mercancía fiada que no quiero reconocer.' },
  { id: 'alcaldesa', name: 'La alcaldesa Consuelo', role: 'la alcaldesa', color: '#d1495b',
    voice: 'solemne, habla como si diera un discurso',
    traits: ['llaves', 'panoleta'],
    secret: 'estaba pidiendo ayuda para escribir su discurso de clausura',
    confession: 'Estaba pidiendo ayuda para escribir mi discurso de clausura.' },
];

export const PLACES = [
  { id: 'plaza', name: 'la plaza' },
  { id: 'panaderia', name: 'la panadería' },
  { id: 'escuela', name: 'la escuela' },
  { id: 'tienda', name: 'la tienda' },
  { id: 'cafetal', name: 'el cafetal' },
  { id: 'alcaldia', name: 'la alcaldía' },
];

export const SLOTS = ['20:00', '21:00', '22:00', '23:00'];

// Lo que solo vio quien estuvo allí. Si alguien lo menciona sin que se lo hayan contado, se delata.
export const DETAILS = [
  { id: 'ganzua', text: 'la vitrina no se rompió: la abrieron con una ganzúa', said: 'la vitrina ni se rompió, la abrieron con una ganzúa' },
  { id: 'costal', text: 'a la Guacamaya la sacaron envuelta en un costal', said: 'a la Guacamaya la sacaron envuelta en un costal' },
  { id: 'ventana', text: 'salieron por la ventana de atrás', said: 'por donde salieron fue por la ventana de atrás' },
  { id: 'ala', text: 'a la Guacamaya se le partió un ala al sacarla', said: 'al sacarla se le partió un ala al pajarraco' },
  { id: 'bombillo', text: 'aflojaron el bombillo del pasillo antes de entrar', said: 'antes de entrar aflojaron el bombillo del pasillo' },
];

export const RUMOR_OBJECTS = [
  { id: 'guante', name: 'un guante' },
  { id: 'boton', name: 'un botón' },
  { id: 'moneda', name: 'una moneda' },
  { id: 'panuelo', name: 'un pañuelo' },
];

export const MOTIVES = [
  { id: 'deuda', text: 'anda con deudas y esa Guacamaya vale mucha plata' },
  { id: 'concurso', text: 'no soportaba que el trofeo se lo llevara otra persona este año' },
  { id: 'abuelo', text: 'dice que la Guacamaya la mandó hacer su abuelo y que es de su familia' },
  { id: 'broma', text: 'quería armar un susto en la feria para que por fin le prestaran atención' },
];

export const wears = (suspect) => suspect.traits.map((t) => TRAITS[t].name).join(' y ');
export const suspectById = (id) => SUSPECTS.find((s) => s.id === id);
export const placeName = (id) => PLACES.find((p) => p.id === id).name;
