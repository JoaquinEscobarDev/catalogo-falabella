// Garantía extendida (GEXT): porcentaje (NFACTOR) por subclase de Falabella.
// Al valor de la garantía se le quita el IVA (19%) y sobre ese neto se aplica
// el porcentaje: comisión = valor / 1,19 × factor.
// Lo usan la calculadora (/calculadoras) y las tarjetas del catálogo.
(function () {
  const FACTORES = [
    ['J11110101', 'Televisión', 9.12],
    ['J11110102', 'Plasma', 4.50],
    ['J11110103', 'LCD', 4.50],
    ['J11110104', 'DVD', 10.56],
    ['J11110201', 'Home cine', 8.96],
    ['J11110202', 'Equipos de sonido', 8.64],
    ['J11110203', 'Audio portable', 9.44],
    ['J11110204', 'Equipos alta fidelidad', 5.60],
    ['J11110206', 'Car audio', 6.00],
    ['J11110207', 'Audio menor', 9.68],
    ['J11110301', 'Cámara fotografía', 6.88],
    ['J11110302', 'Cámara video', 4.48],
    ['J11110401', 'Desktop', 4.50],
    ['J11110402', 'Notebooks', 4.50],
    ['J11110403', 'Monitores', 2.24],
    ['J11110404', 'Impresoras', 6.24],
    ['J11110405', 'Accesorios computación', 7.60],
    ['J11110406', 'Calculadoras y PDA', 5.36],
    ['J11110407', 'Videojuegos', 8.08],
    ['J11110501', 'Telefonía fija', 14.72],
    ['J11110502', 'Celulares', 7.44],
    ['J11110601', 'Refrigeradores', 5.76],
    ['J11110602', 'Freezer', 6.48],
    ['J11110603', 'Frigobar / wine cooler', 8.00],
    ['J11110701', 'Lavadoras', 6.16],
    ['J11110702', 'Secadoras', 7.04],
    ['J11110703', 'Centrífuga', 14.24],
    ['J11110704', 'Lavavajilla', 5.84],
    ['J11110801', 'Cocina gas', 10.80],
    ['J11110802', 'Cocina empotrables', 11.20],
    ['J11110804', 'Campanas', 14.96],
    ['J11110901', 'Electrodomésticos menores', 23.20],
    ['J11110902', 'Cuidado personal', 21.04],
    ['J11110903', 'Microondas', 13.20],
    ['J11110904', 'Limpieza', 14.72],
    ['J11110905', 'Costura', 13.84],
    ['J11111001', 'Calefacción', 5.12],
    ['J11111002', 'Calienta cama', 19.28],
    ['J11111003', 'Aire acondicionado', 8.96],
    ['J11140000', 'Relojes / smartwatch', 7.60], // provisorio: J1114 (accesorios), mismo % que Accesorios computación
    ['J11111004', 'Ventiladores', 24.80], // código provisorio (en la tabla venía como J1110…)
  ].map(([codigo, nombre, factor]) => ({ codigo, nombre, factor }));

  const porCodigo = Object.fromEntries(FACTORES.map(f => [f.codigo, f]));
  const sinTildes = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // Reglas por nombre del producto (primero las más específicas).
  const REGLAS = [
    [/smartwatch|smart watch|reloj|\bwatch\b|smartband|smart band|\bband \d|forerunner|fenix|venu|instinct|amazfit|mi band/, 'J11140000'],
    [/barra de sonido|soundbar|sound bar|home ?theat|home cine/, 'J11110201'],
    [/subwoofer|minicomponente|equipo de (musica|sonido)|tornamesa/, 'J11110202'],
    [/car ?audio|radio (de )?auto/, 'J11110206'],
    [/smart ?tv|televisor|\btv\b|\bqled\b|\boled\b|\bled \d{2}/, 'J11110101'],
    [/refrigerador|side by side|french door|bottom freezer|top mount|no frost/, 'J11110601'],
    [/freezer|congelador/, 'J11110602'],
    [/frigobar|wine cooler|cava/, 'J11110603'],
    [/lavaseca|lava ?seca|lavadora/, 'J11110701'],
    [/secadora/, 'J11110702'],
    [/centrifuga/, 'J11110703'],
    [/lavavajilla|lava vajilla/, 'J11110704'],
    [/empotr|encimera|horno empotr/, 'J11110802'],
    [/cocina/, 'J11110801'],
    [/campana/, 'J11110804'],
    [/microondas/, 'J11110903'],
    [/aspiradora|robot vacuum|vaporeta|limpiador|lustradora|hidrolavadora/, 'J11110904'],
    [/maquina de coser|overlock|costura/, 'J11110905'],
    [/calienta ?cama|frazada electrica|cobertor electrico/, 'J11111002'],
    [/ventilador|ventil sobremesa/, 'J11111004'],
    [/aire acondicionado|aire acond|\ba\/a\b|split|portatil frio|climatiz/, 'J11111003'],
    [/estufa|calefactor|radiador|termoventilador|panel calefactor/, 'J11111001'],
    [/impresora|multifuncional|ecotank|smart tank|ink tank/, 'J11110404'],
    [/monitor/, 'J11110403'],
    [/notebook|laptop|macbook|\bmac\b|chromebook|ideapad|vivobook|zenbook|galaxy book/, 'J11110402'],
    [/all in one|all-in-one|desktop|computador de escritorio|\bpc gamer\b/, 'J11110401'],
    [/tablet|\bipad\b|galaxy tab|redmi pad|xiaomi pad|matepad|idea ?tab|honor pad|lenovo tab/, 'J11110406'],
    [/playstation|\bps5\b|xbox|nintendo|switch 2|consola/, 'J11110407'],
    [/celular|smartphone|iphone|galaxy [asz]\d|redmi note|motorola|honor|xiaomi \d/, 'J11110502'],
    [/telefono (fijo|inalambrico)/, 'J11110501'],
    [/telefono|\bcel\b|samsung galaxy|galaxy|pixel/, 'J11110502'],
    [/camara (de )?video|videocamara|gopro|action cam/, 'J11110302'],
    [/camara/, 'J11110301'],
    [/audifono|earbuds|buds|in ear|over ear|headphone|headset/, 'J11110207'],
    [/parlante|speaker|boombox/, 'J11110203'],
    [/disco (duro|externo)|\bssd\b|pendrive|mouse|teclado|webcam/, 'J11110405'],
    [/cafetera|sandwichera|panini|helad|creami|hervidor|tetera electrica|licuadora|batidora|freidora|air ?fryer|tostador|arrocera|olla|procesador(a)? de alimentos|minipimer|juguera|extractor de jugo|parrilla electrica|waflera|horno electrico|plancha(?! (de )?pelo)/, 'J11110901'],
    [/secador|alisador|ondulador|plancha (de )?pelo|rizador|depilad|afeitad|cortapelo|corta pelo|recortador|trimmer|multigroom|cepillo (secador|alisador|modelador)/, 'J11110902'],
  ];

  // Si el nombre no alcanza, la categoría del catálogo decide.
  const POR_CATEGORIA = {
    'TV': 'J11110101',
    'Relojes': 'J11140000',
    'Connect': 'J11110502',
    'Consolas': 'J11110407',
    'Cuidado Personal': 'J11110902',
    'Audífonos': 'J11110207',
    'Audífonos Cascos': 'J11110207',
    'Parlantes': 'J11110203',
    'Electro y Línea Blanca': 'J11110901',
  };
  const POR_SUBCATEGORIA = {
    'Sonido': 'J11110201',
    'Televisores': 'J11110101',
    'Computadores': 'J11110402',
    'Impresoras': 'J11110404',
    'Tablets': 'J11110406',
    'Refrigeradores': 'J11110601',
    'Lavado': 'J11110701',
    'Cocinas': 'J11110801',
    'Climatización': 'J11111003',
  };

  function tipoGext(nombre, categoria, subcategoria) {
    const t = sinTildes(nombre);
    for (const [re, codigo] of REGLAS) if (re.test(t)) return porCodigo[codigo];
    const c = POR_SUBCATEGORIA[subcategoria] || POR_CATEGORIA[categoria];
    return c ? porCodigo[c] : null;
  }

  const IVA = 0.19;
  const netoSinIva = valor => Math.round(valor / (1 + IVA));
  const comisionGext = (valor, tipo) => (valor > 0 && tipo ? Math.round(valor / (1 + IVA) * tipo.factor / 100) : null);

  window.GEXT = { FACTORES, porCodigo, tipoGext, netoSinIva, comisionGext, IVA };
})();
