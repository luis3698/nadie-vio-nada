// item: rasgo visible (lo ve un testigo). trace: lo que deja atrás.
export const SUSPECTS = [
  { id: 'panadera', name: 'Doña Rosalba', role: 'la panadera', color: '#e07a5f',
    voice: 'cariñosa y habladora; trata a todos de "mijo" o "mija"',
    item: 'un delantal blanco de panadería', trace: 'un rastro de harina',
    secret: 'estaba ensayando en secreto una torta que quiere vender a escondidas de su socia',
    confession: 'Estaba ensayando una torta que quiero vender sin que se entere mi socia.' },
  { id: 'caficultor', name: 'Don Evelio', role: 'el caficultor', color: '#81b29a',
    voice: 'de pocas palabras, desconfiado, usa refranes del campo',
    item: 'un sombrero aguadeño', trace: 'huellas de barro rojo del cafetal',
    secret: 'estaba arreglando a escondidas unos bultos de café que se le mojaron antes del concurso',
    confession: 'Estaba salvando unos bultos de café que se me mojaron.' },
  { id: 'maestra', name: 'La profe Nubia', role: 'la maestra', color: '#8e7dbe',
    voice: 'correcta y precisa; corrige la gramática de quien pregunta',
    item: 'unas gafas redondas', trace: 'polvo de tiza',
    secret: 'estaba tomando clases de tango y le da pena que se sepa',
    confession: 'Estaba en clase de tango. Sí, de tango.' },
  { id: 'musico', name: 'Wilmer', role: 'el músico de la banda', color: '#3d85c6',
    voice: 'relajado y bromista, habla de canciones',
    item: 'un estuche de clarinete al hombro', trace: 'una lengüeta de clarinete',
    secret: 'estaba practicando porque en realidad no se sabe el himno del pueblo',
    confession: 'Estaba practicando el himno, porque no me lo sé.' },
  { id: 'tendero', name: 'Don Fabio', role: 'el tendero', color: '#f2cc8f',
    voice: 'negociante, siempre ofrece algo de su tienda',
    item: 'un manojo de llaves que suena al caminar', trace: 'un recibo de su tienda',
    secret: 'estaba contando una mercancía fiada que no quiere reconocer',
    confession: 'Estaba contando una mercancía fiada que no quiero reconocer.' },
  { id: 'alcaldesa', name: 'La alcaldesa Consuelo', role: 'la alcaldesa', color: '#d1495b',
    voice: 'solemne, habla como si diera un discurso',
    item: 'una banda tricolor', trace: 'un hilo amarillo, azul y rojo',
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

export const MOTIVES = [
  { id: 'deuda', text: 'anda con deudas y esa Guacamaya vale mucha plata' },
  { id: 'concurso', text: 'no soportaba que el trofeo se lo llevara otra persona este año' },
  { id: 'abuelo', text: 'dice que la Guacamaya la mandó hacer su abuelo y que es de su familia' },
  { id: 'broma', text: 'quería armar un susto en la feria para que por fin le prestaran atención' },
];

export const suspectById = (id) => SUSPECTS.find((s) => s.id === id);
export const placeName = (id) => PLACES.find((p) => p.id === id).name;
