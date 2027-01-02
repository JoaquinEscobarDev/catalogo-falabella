// Tipo de producto que ve el usuario en la portada (Teléfonos, Refrigeradores…).
// Las categorías de la base (Connect, Isla, Electro y Línea Blanca…) siguen
// existiendo por dentro: de ellas dependen los cupones y las comisiones.
//
// Prioridad: 1) products.tipo (elegido a mano o al agregar el SKU),
// 2) el nombre del producto, 3) su categoría y subcategoría.

const sinTildes = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Se prueban en orden: gana la primera que calza. Van de lo más específico
// ("mouse pad", "funda para notebook") a lo más general ("notebook").
const REGLAS = [
  // Accesorios que nombran otro producto
  ['Mochilas',               /mochila|backpack/],
  ['Fundas y carcasas',      /^(klip xtreme )?funda|carcasa|^case /],
  ['Soportes y bases',       /soporte (hp|metalico|para tv|tv|de tv)|base para notebook|cooler para laptop|ventilador de notebook/],
  ['Lápices para tablet',    /pencil|stylus|s pen/],
  ['Teclados',               /^combo.*(teclado|mouse|wireless|wired|mk\d)|teclado|keyboard|kit 4 en 1 monster/],
  ['Mouse',                  /\bmouse\b/],
  ['Memorias y discos',      /pendrive|micro ?sd|memoria|\bssd\b|disco (duro|hd)/],
  ['Rastreadores',           /airtag|smart ?tag|rastreador|smart track/],
  ['Baterías y pilas',       /power ?bank|^pilas|^blister pilas|^bateria/],
  ['Scooters',               /scooter/],
  ['Calculadoras',           /calculadora/],
  ['Proyectores',            /proyector/],
  // Cámaras y drones
  ['Cámaras de seguridad',   /camaras?.*(seguridad|inteligente|smart|outdoor|xiaomi)|security camera|doorbell|timbre/],
  ['Drones',                 /\bdron(e|es)?\b|dji (avata|mini|neo|flip)/],
  ['Cámaras',                /instax|gopro|osmo|camara (deportiva|infantil)/],
  // Consolas
  ['Controles de juego',     /joystick|joy con|dualsense|dualshock|gamepad|^control (compatible|gamer|inalambrico|ps\d|redragon)/],
  // Sonido
  ['Soundbars',              /sound ?bar|barra de sonido/],
  ['Parlantes',              /^combo parlante|pack one|parlante|karaoke klip|karaoke con microfono|mini karaoke|bassgo/],
  ['Micrófonos',             /^microfono/],
  // Belleza (antes que "secadora" y "plancha")
  ['Cuidado facial',         /mascara de luz|rejuv facial/],
  ['Depiladoras',            /depiladora/],
  ['Cepillos de pelo',       /^cepillo/],
  // Línea blanca
  ['Refrigeradores',         /^refrigerador|^ref |frigobar/],
  ['Congeladores',           /freezer|congelador/],
  ['Lavadoras y secadoras',  /lavadora|^secadora/],
  ['Cocinas',                /^cocina /],
  // Clima
  ['Aires acondicionados',   /aire acondicionado/],
  ['Estufas y calefacción',  /estufa|calefactor|convector|radiador|calientacama|termoventilador/],
  ['Ventiladores',           /ventilador/],
  // Casa
  ['Aspiradoras',            /aspiradora/],
  ['Electrodomésticos',      /cafetera|plancha panini/],
  ['Planchas de ropa',       /^plancha (a |de |vapor|inalambrica|vertical|7801)|centro de planchado|vaporizador/],
  // Cómputo
  ['Impresoras',             /^impresora|^multifuncional/],
];

// Lo que no se reconoce por el nombre se ubica por categoría / subcategoría.
const POR_SUBCATEGORIA = {
  'Computación|Tablets': 'Tablets', 'Computación|Tintas': 'Tintas y papel',
  'Computación|Impresoras': 'Impresoras', 'Computación|Computadores': 'Computadores',
  'TV|Sonido': 'Soundbars',
  'Electro y Línea Blanca|Climatización': 'Ventiladores',
  'Electro y Línea Blanca|Aspiradoras': 'Aspiradoras', 'Electro y Línea Blanca|Aspiradoras robot': 'Aspiradoras',
  'Electro y Línea Blanca|Planchas': 'Planchas de ropa',
  'Cuidado Personal|Afeitado y corte': 'Afeitadoras y cortapelos', 'Cuidado Personal|Depiladoras': 'Depiladoras',
  'Cuidado Personal|Secadores': 'Secadores de pelo', 'Cuidado Personal|Alisadores y onduladores': 'Alisadores y onduladores',
  'Cuidado Personal|Cepillos': 'Cepillos de pelo', 'Cuidado Personal|Otros': 'Cuidado facial',
  'Accesorios|Audio y micrófonos': 'Audífonos', 'Accesorios|Almacenamiento': 'Memorias y discos',
  'Accesorios|Mochilas y fundas': 'Mochilas', 'Accesorios|Mouse y teclados': 'Mouse',
  'Accesorios|Power banks y pilas': 'Baterías y pilas', 'Accesorios|Smart home y cámaras': 'Casa inteligente',
  'Accesorios|Soportes y ventiladores': 'Soportes y bases', 'Accesorios|Drones y cámaras': 'Cámaras',
  'Accesorios|Cables y cargadores': 'Cables y cargadores',
};
const POR_CATEGORIA = {
  'Connect': 'Teléfonos', 'Relojes': 'Relojes', 'Computación': 'Computadores', 'TV': 'Televisores',
  'Audífonos': 'Audífonos', 'Audífonos Cascos': 'Audífonos cascos', 'Parlantes': 'Parlantes',
  'Consolas': 'Videojuegos', 'Electro y Línea Blanca': 'Electrodomésticos',
  'Clima': 'Ventiladores', 'Cuidado Personal': 'Afeitadoras y cortapelos', 'Perfumes': 'Perfumes',
};

// Reglas que solo tienen sentido dentro de una categoría.
const EN_CATEGORIA = {
  'Computación': [
    ['Tablets', /\btablet|\bipad\b|\btab\b|matepad|redmi pad|xiaomi pad/],
    ['Tintas y papel', /\btinta|botella|cartucho|toner|resma/],
    ['Otros', /microsoft 365/],
  ],
  'Consolas': [
    ['Audífonos cascos', /audifono|auricular|pulse (elite|explorer)/],
    ['Consolas', /^consola|lector disco|charging station|soporte vertical/],
  ],
  'Accesorios': [
    ['Audífonos cascos', /headset|cloud stinger|gaming/],
    ['Televisores', /^$/],
    ['Streaming y controles', /roku|streaming|control (remoto|universal)|antena/],
    ['Cables y cargadores', /\bcable/],
  ],
  'Isla': [
    ['Streaming y controles', /roku/],
    ['Audífonos', /audifono|buds/],
    ['Casa inteligente', /./],
  ],
  'Cuidado Personal': [
    ['Alisadores y onduladores', /alisador|ondulador|coanda styler/],
    ['Secadores de pelo', /secador/],
  ],
};

// Subcategoría de los DV = categoría de origen.
const ORIGEN_DV = { Audio: 'Audífonos' };

function porNombre(categoria, texto) {
  // En estas la categoría ya define el tipo (un "Kit Honor + mouse" es un teléfono).
  if (['Connect', 'Relojes', 'Audífonos', 'Audífonos Cascos', 'Parlantes', 'Perfumes'].includes(categoria)) return null;
  if (!texto) return null;
  const buscar = reglas => (reglas || []).find(([, re]) => re.test(texto))?.[0];
  if (categoria === 'Computación') return buscar(EN_CATEGORIA[categoria]) && !/^(impresora|multifuncional)/.test(texto)
    ? buscar(EN_CATEGORIA[categoria]) : (/^(impresora|multifuncional)/.test(texto) ? 'Impresoras' : null);
  return buscar(REGLAS) || buscar(EN_CATEGORIA[categoria]) || null;
}

function tipoDe({ tipo, categoria, subcategoria, nombre, alias }) {
  if (tipo) return tipo;
  const texto = sinTildes(nombre || alias).replace(/^\s*dv[_ ]+\s*/, '').trim();
  let cat = categoria, sub = subcategoria;
  if (cat === 'DV') {
    // El sonido devuelto se separa por nombre (parlante, soundbar) antes que por origen.
    if (sub === 'Audio' && texto) {
      const t = REGLAS.find(([n, re]) => ['Soundbars', 'Parlantes'].includes(n) && re.test(texto));
      if (t) return t[0];
    }
    cat = ORIGEN_DV[sub] || sub || 'Otros'; sub = null;
  }
  return porNombre(cat, texto) || POR_SUBCATEGORIA[`${cat}|${sub}`] || POR_CATEGORIA[cat] || 'Otros';
}

// Botones dentro de un tipo (solo los que lo necesitan).
const DETALLES = {
  'Electrodomésticos': [
    ['Espumadores y molinillos', /espumador de leche|molinillo/],
    ['Cafeteras', /cafetera/],
    ['Hervidores', /hervidor/],
    ['Microondas', /microonda/],
    ['Freidoras de aire', /freidor|air ?fryer/],
    ['Hornos eléctricos', /horno/],
    ['Tostadores y sandwicheras', /tostador|sandwichera/],
    ['Parrillas', /parrilla|panini/],
    ['Batidoras y minipimer', /batidor|minipimer|multimixer/],
    ['Licuadoras', /licuadora/],
    ['Exprimidores', /exprimidor|saca jugo|prensadora/],
    ['Picadoras', /picador|procesador/],
    ['Ollas y arroceras', /arrocera|^olla/],
    ['Helados y hielo', /helado|hielo|granizado/],
    ['Waflera, crepes y dulces', /wafler|crepe|donut|churro|cabritas|algodon|hot dog|hamburguesa|chocolate/],
  ],
  'Aspiradoras': [['Robot', /robot/], ['Verticales', /vertical|stick|x-?force|x-clean|inalambrica|handheld/], ['De arrastre', /./]],
  'Afeitadoras y cortapelos': [['Repuestos', /repuesto|cuchillas de/], ['Cortapelos', /corta ?(pelo|barba)/], ['Afeitadoras', /./]],
  'Memorias y discos': [['Pendrives', /pendrive/], ['Tarjetas SD', /micro ?sd|memoria (kings|micro)|sd canv/], ['Discos', /./]],
  'Baterías y pilas': [['Pilas', /pilas/], ['Baterías portátiles', /./]],
};

// Cuadros dentro de Perfumes. Manda la subcategoría con que se cargó; si no
// tiene, el nombre. Los devueltos van siempre a su propio cuadro.
const PERFUMES = [
  ['Sets', /\bsets?\b|estuche|cofre|\bpack\b/],
  ['Niños', /\bnin[oa]s?\b|infantil|\bkids?\b|\bbebes?\b/],
  ['Unisex', /unisex/],
  ['Mujer', /mujer|\bwom[ae]n\b|femme|\bher\b|femenin|\bdama/],
  ['Hombre', /hombre|\bm[ae]n\b|homme|\bhim\b|masculin|\bvaron/],
];
function detallePerfume({ categoria, subcategoria, texto }) {
  if (categoria === 'DV') return 'DV';
  return subcategoria || PERFUMES.find(([, re]) => re.test(texto))?.[0] || 'Otros';
}

function detalleDe(tipo, { nombre, alias, categoria, subcategoria }) {
  if (tipo === 'Perfumes') return detallePerfume({ categoria, subcategoria, texto: sinTildes(nombre || alias) });
  const reglas = DETALLES[tipo];
  if (!reglas) return null;
  const texto = sinTildes(nombre || alias).trim();
  return (texto && reglas.find(([, re]) => re.test(texto))?.[0]) || 'Otros';
}

module.exports = { tipoDe, detalleDe };
