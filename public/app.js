// ── Formato relativo de fecha ("hace 3h", "hace 2d") ──
function formatRelativo(fecha) {
  const ms = Date.now() - fecha.getTime();
  const min = Math.round(ms / 60000);
  if (min < 1)  return 'recién';
  if (min < 60) return `hace ${min} min`;
  const horas = Math.round(min / 60);
  if (horas < 24) return `hace ${horas}h`;
  const dias = Math.round(horas / 24);
  return `hace ${dias}d`;
}

// Escapa texto que viene de afuera (Falabella, cupones) antes de meterlo en HTML.
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
const fmtPesos = n => `$${Number(n).toLocaleString('es-CL')}`;

// ── Categorías ──
// Categoría especial: los equipos con plan de la colección Falabella Connect
// (no son SKUs del catálogo; se leen de /api/connect/planes).
const CAT_CONNECT = 'Equipos con plan';

// Subcategoría interna, para la comisión de garantía (gext.js). Si el producto tiene una guardada
// (products.subcategoria) se usa esa; si no, la primera cuyo patrón calza con
// su nombre (o alias); si ninguna calza, la que no tiene patrón.
const SUBCATEGORIAS = {
  'TV': [
    { nombre: 'Sonido',      icono: '🔊', patron: /soundbar|sound bar|barra de sonido|home ?theat|subwoofer/i },
    { nombre: 'Televisores', icono: '📺' },
  ],
  'Computación': [
    { nombre: 'Tablets',      icono: '📱', patron: /\btablet|\bipad\b|galaxy tab|\bmatepad|\bredmi pad|\bxiaomi pad/i },
    { nombre: 'Tintas',       icono: '🖋️', patron: /\btinta|botella|cartucho|t[oó]ner/i },
    { nombre: 'Impresoras',   icono: '🖨️', patron: /impresora|multifuncional|printer|ecotank|ink tank|smart tank/i },
    { nombre: 'Computadores', icono: '💻' },
  ],
  // Subcategorías "dinámicas": son las que cada producto trae guardadas
  // (se cargan al comparar con la lista de tienda); sin una guardada va a "Otros".
  'Electro y Línea Blanca': { dinamica: true, porDefecto: 'Otros' },
  'Cuidado Personal':       { dinamica: true, porDefecto: 'Otros' },
  'Accesorios':             { dinamica: true, porDefecto: 'Otros' },
  // Devoluciones: la subcategoría es la categoría de origen (Relojes, TV...).
  'DV':                     { dinamica: true, porDefecto: 'Otros' },
};
let subcatActiva = '';

function subcategoriaDe(s) {
  const subs = SUBCATEGORIAS[s.categoria];
  if (!subs) return null;
  if (subs.dinamica) return s.subcategoria || subs.porDefecto;
  if (s.subcategoria && subs.some(x => x.nombre === s.subcategoria)) return s.subcategoria;
  const texto = `${productosCache[s.sku]?.nombre || ''} ${s.alias || ''}`;
  return (subs.find(x => x.patron && x.patron.test(texto)) || subs.find(x => !x.patron)).nombre;
}

// Botones dentro de un tipo: el detalle que manda el servidor (Cafeteras,
// Hervidores…). En DV son los tipos de los productos devueltos.
const detalleEnVista = s => (categoriaActiva === CAT_DV ? s.tipo : s.detalle) || null;

function renderSubcats(skusCat) {
  const cont = document.getElementById('subcats');
  const cuenta = {};
  for (const s of skusCat) { const d = detalleEnVista(s); if (d) cuenta[d] = (cuenta[d] || 0) + 1; }
  const nombres = Object.keys(cuenta).sort((a, b) => (a === 'Otros') - (b === 'Otros') || a.localeCompare(b, 'es'));
  if (subcatActiva && !cuenta[subcatActiva]) subcatActiva = '';
  if (nombres.length < 2) { cont.style.display = 'none'; cont.innerHTML = ''; return; }
  const chip = (valor, texto, n) =>
    `<button type="button" class="subcat-chip${subcatActiva === valor ? ' active' : ''}" data-subcat="${esc(valor)}">${esc(texto)} <span class="subcat-n">${n}</span></button>`;
  cont.innerHTML = chip('', 'Todos', skusCat.length) + nombres.map(n => chip(n, n, cuenta[n])).join('');
  cont.style.display = 'flex';
  cont.querySelectorAll('.subcat-chip').forEach(b => b.addEventListener('click', () => {
    subcatActiva = b.dataset.subcat;
    renderGridAnimado();
  }));
}

// Lo que se ve en la portada: un cuadro por tipo de producto, en este orden.
// El tipo de cada SKU lo calcula el servidor (src/utils/tipoProducto.js); uno
// que no esté en esta lista igual aparece, al final.
const CAT_DV = 'DV';
const TIPOS = [
  ['Teléfonos', '📱', 'cian'],
  [CAT_CONNECT, '📶', 'cian'],
  ['Relojes', '⌚', 'cian'],
  ['Tablets', '📲', 'cian'],
  ['Computadores', '💻', 'violeta'],
  ['Impresoras', '🖨️', 'violeta'],
  ['Tintas y papel', '🖋️', 'violeta'],
  ['Televisores', '📺', 'magenta'],
  ['Soundbars', '🎚️', 'magenta'],
  ['Audífonos', '🎧', 'magenta'],
  ['Audífonos cascos', '🎵', 'magenta'],
  ['Parlantes', '🔊', 'magenta'],
  ['Micrófonos', '🎤', 'magenta'],
  ['Consolas', '🕹️', 'violeta'],
  ['Videojuegos', '💿', 'violeta'],
  ['Controles de juego', '🎮', 'violeta'],
  ['Refrigeradores', '🧊', 'menta'],
  ['Congeladores', '❄️', 'menta'],
  ['Lavadoras y secadoras', '🫧', 'menta'],
  ['Cocinas', '🍳', 'menta'],
  ['Electrodomésticos', '☕', 'menta'],
  ['Aspiradoras', '🧹', 'menta'],
  ['Planchas de ropa', '👕', 'menta'],
  ['Ventiladores', '🌀', 'cian'],
  ['Aires acondicionados', '🌬️', 'cian'],
  ['Estufas y calefacción', '🔥', 'cian'],
  ['Perfumes', '🧴', 'magenta'],
  ['Afeitadoras y cortapelos', '🪒', 'magenta'],
  ['Depiladoras', '🌸', 'magenta'],
  ['Secadores de pelo', '💨', 'magenta'],
  ['Alisadores y onduladores', '💇', 'magenta'],
  ['Cepillos de pelo', '🪮', 'magenta'],
  ['Cuidado facial', '✨', 'magenta'],
  ['Cables y cargadores', '🔌', 'ambar'],
  ['Baterías y pilas', '🔋', 'ambar'],
  ['Memorias y discos', '💾', 'ambar'],
  ['Mouse', '🖱️', 'ambar'],
  ['Teclados', '⌨️', 'ambar'],
  ['Mochilas', '🎒', 'ambar'],
  ['Fundas y carcasas', '💼', 'ambar'],
  ['Soportes y bases', '🗜️', 'ambar'],
  ['Lápices para tablet', '✏️', 'ambar'],
  ['Cámaras', '📷', 'violeta'],
  ['Cámaras de seguridad', '📹', 'violeta'],
  ['Drones', '🚁', 'violeta'],
  ['Proyectores', '📽️', 'violeta'],
  ['Streaming y controles', '📡', 'violeta'],
  ['Casa inteligente', '🏠', 'violeta'],
  ['Rastreadores', '📍', 'violeta'],
  ['Scooters', '🛴', 'violeta'],
  ['Calculadoras', '🧮', 'violeta'],
  ['Otros', '📦', 'ambar'],
  [CAT_DV, '↩️', 'ambar'],
].map(([nombre, icono, tono]) => ({ nombre, icono, tono: `var(--c-${tono})`, especial: nombre === CAT_CONNECT }));

// Tipos que por dentro se abren en cuadros en vez de ir directo a la lista.
// Cada producto trae su cuadro en `detalle`. Mientras el tipo está vacío se
// muestran todos; después, solo los que tienen productos (y los nuevos que
// aparezcan al cargar).
const SECCION_TODOS = 'Ver todos';
const CUADROS = {
  'Perfumes': [
    ['Mujer', '🌷'], ['Hombre', '👔'], ['Unisex', '✨'], ['Niños', '🧸'], ['Sets', '🎁'], [CAT_DV, '↩️'],
  ],
};
const iconoSeccion = (tipo, seccion) => CUADROS[tipo]?.find(([n]) => n === seccion)?.[1] || tipoInfo(tipo).icono;

function seccionesDe(tipo) {
  const cuenta = {};
  for (const s of skusDe(tipo)) { const d = s.detalle || 'Otros'; cuenta[d] = (cuenta[d] || 0) + 1; }
  const fijas = CUADROS[tipo].map(([n]) => n);
  const total = skusDe(tipo).length;
  if (!total) return fijas.map(nombre => ({ nombre, n: 0 }));
  // Las nuevas van antes de DV; "Otros", al final.
  const nuevas = Object.keys(cuenta).filter(n => !fijas.includes(n)).sort((a, b) => (a === 'Otros') - (b === 'Otros') || a.localeCompare(b, 'es'));
  const orden = [...fijas.filter(n => n !== CAT_DV), ...nuevas, CAT_DV].filter(n => cuenta[n]);
  return [{ nombre: SECCION_TODOS, n: total }, ...orden.map(nombre => ({ nombre, n: cuenta[nombre] }))];
}

const tipoInfo = nombre => TIPOS.find(t => t.nombre === nombre) || { nombre, icono: '📦', tono: 'var(--c-ambar)' };

// Productos de un tipo. "DV" reúne todas las devoluciones, que además
// aparecen junto a su tipo (un iPhone DV está en Teléfonos y en DV).
const esDV = sku => skusGuardados.some(s => s.sku === sku && s.categoria === CAT_DV);
const skusDe = nombre => skusGuardados.filter(s => (nombre === CAT_DV ? s.categoria === CAT_DV : s.tipo === nombre));

// Categoría interna donde se guarda un SKU de este tipo: la más usada por los
// productos que ya tiene. De ella dependen los cupones y las comisiones.
function baseDe(nombre) {
  if (nombre === CAT_DV) return { categoria: CAT_DV, subcategoria: null };
  if (CUADROS[nombre]) {
    if (seccionActiva === CAT_DV) return { categoria: CAT_DV, subcategoria: nombre };
    return { categoria: nombre, subcategoria: [null, SECCION_TODOS, 'Otros'].includes(seccionActiva) ? null : seccionActiva };
  }
  const cuenta = {};
  for (const s of skusDe(nombre)) {
    if (s.categoria === CAT_DV) continue;
    const k = JSON.stringify([s.categoria, s.subcategoria || null]);
    cuenta[k] = (cuenta[k] || 0) + 1;
  }
  const mejor = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0];
  const [categoria, subcategoria] = mejor ? JSON.parse(mejor) : ['Accesorios', null];
  return { categoria, subcategoria };
}

const tipoDeSku = sku => skusGuardados.find(s => s.sku === sku)?.tipo || 'Otros';

// Categorías internas, para el alcance de los cupones cargados a mano.
const CATEGORIAS_INTERNAS = ['Computación', 'Connect', 'Isla', 'TV', 'Consolas', 'Electro y Línea Blanca', 'Relojes',
  'Audífonos', 'Audífonos Cascos', 'Parlantes', 'Cuidado Personal', 'Perfumes', 'Accesorios', 'DV'];

// ── Estado ──
let categoriaActiva = null;
let seccionActiva   = null; // cuadro abierto dentro de un tipo con cuadros (Perfumes → Mujer)
let skusGuardados   = [];
let productosCache  = {};
let stockCache      = {};
let sizeSkuPending  = null;
let gridPrimeraVez  = false; // true solo al entrar a una categoría → activa animación stagger

// El ToDo vive en el servidor (tabla todo_items), no en localStorage, para
// que todos los dispositivos vean siempre la misma lista.
let todoItems = [];

// ── Elementos ──
const viewCategorias   = document.getElementById('viewCategorias');
const viewProductos    = document.getElementById('viewProductos');
const categoriasGrid   = document.getElementById('categoriasGrid');
const grid             = document.getElementById('grid');
const filtroInput      = document.getElementById('filtro');
const filtroMarca      = document.getElementById('filtroMarca');
const formAgregar      = document.getElementById('formAgregar');
const inputSku         = document.getElementById('inputSku');
const inputAlias       = document.getElementById('inputAlias');
const msgAgregar       = document.getElementById('msgAgregar');
const btnBack          = document.getElementById('btnBack');
const btnRefreshAll    = document.getElementById('btnRefreshAll');
const headerActions    = document.getElementById('headerActions');
const headerTitle      = document.getElementById('headerTitle');
// ToDo
const todoBadge        = document.getElementById('todoBadge');
const todoEmptyState   = document.getElementById('todoEmptyState');
const todoList         = document.getElementById('todoList');
const todoClear        = document.getElementById('todoClear');
const todoFab          = document.getElementById('todoFab');
const todoFabCount     = document.getElementById('todoFabCount');
const todoOverlay      = document.getElementById('todoOverlay');
const todoListModal    = document.getElementById('todoListModal');
const todoModalClose   = document.getElementById('todoModalClose');
const todoClearModal   = document.getElementById('todoClearModal');
const todoModalEmpty   = document.getElementById('todoModalEmpty');

// ── Arranque ──
init();

async function init() {
  const r = await fetch('/api/skus');
  skusGuardados = await r.json();
  renderCategorias();
  cargarEstadoRefresh();
  cargarResumenGarantias();
  // El conteo de "Equipos con plan" llega aparte.
  cargarPlanesConnect().then(() => { if (!categoriaActiva) renderCategorias(); });
  await cargarTodo();
  // Refresca el ToDo cada 20s para que los cambios de otros dispositivos
  // (agregar, quitar, limpiar) se vean sin tener que recargar la página.
  setInterval(cargarTodo, 20000);
}

// ── Cambios de precio detectados por el refresh diario ──
const NOMBRES_CAMPO = { normal: 'Normal', oferta: 'Oferta', cmr: 'CMR' };

let ultimaFirmaTodo = null;
async function cargarTodo() {
  let items;
  try {
    const r = await fetch('/api/todo');
    items = await r.json();
  } catch { return; }

  // Si la lista no cambió no se redibuja nada (en celular se notaba el tirón cada 20 s).
  const firma = JSON.stringify(items);
  if (firma === ultimaFirmaTodo) return;
  ultimaFirmaTodo = firma;

  const fmt = n => n != null ? `$${Number(n).toLocaleString('es-CL')}` : '—';
  todoItems = items.map(item => ({
    ...item,
    cambios: (item.cambios || []).map(c => ({
      id: c.id,
      campo: NOMBRES_CAMPO[c.campo] || c.campo,
      texto: `${NOMBRES_CAMPO[c.campo] || c.campo}: ${fmt(c.precio_anterior)} → ${fmt(c.precio_nuevo)}`,
      fecha: c.fecha,
    })),
  }));

  // Precargar en silencio los productos del ToDo que no están en caché
  // para que las imágenes se vean sin tener que entrar a cada categoría.
  const faltantes = todoItems.map(i => i.sku).filter(sku => productosCache[sku] === undefined);
  if (faltantes.length) {
    await Promise.all(faltantes.map(async sku => {
      try {
        const r = await fetch(`/api/producto/${sku}`);
        const data = await r.json();
        productosCache[sku] = r.ok ? data : { error: data.error };
      } catch {
        productosCache[sku] = { error: 'Error de red' };
      }
    }));
  }

  renderTodo();
  renderGrid();
  if (!categoriaActiva) renderHeroStats();
}

// ══════════════════════════════════════════
// CATEGORÍAS
// ══════════════════════════════════════════

function contarCategoria(c) {
  return c.especial ? (connectDatos?.ofertas?.length ?? 0) : skusDe(c.nombre).length;
}

// Solo los tipos que tienen productos.
function tiposVisibles() {
  const conocidos = new Set(TIPOS.map(t => t.nombre));
  const nuevos = [...new Set(skusGuardados.map(s => s.tipo))].filter(t => t && !conocidos.has(t)).map(tipoInfo);
  return [...TIPOS, ...nuevos].map(t => ({ ...t, n: contarCategoria(t) })).filter(t => t.n > 0 || CUADROS[t.nombre]);
}

const cuadro = (t, i) => `
    <button type="button" class="categoria-card" data-cat="${esc(t.nombre)}" style="--tono:${t.tono};--i:${Math.min(i, 16)}">
      <span class="categoria-icon">${t.icono}</span>
      <span class="categoria-info">
        <span class="categoria-nombre">${esc(t.nombre)}</span>
        <span class="categoria-count">${t.n}</span>
      </span>
    </button>`;

// Cuadros de un tipo (Perfumes: Mujer, Hombre…) en el lugar de la lista.
function renderCuadros() {
  const { tono } = tipoInfo(categoriaActiva);
  const html = `<div class="categorias-grid">${seccionesDe(categoriaActiva)
    .map((s, i) => cuadro({ ...s, tono, icono: iconoSeccion(categoriaActiva, s.nombre) }, i)).join('')}</div>`;
  if (grid.dataset.cuadros === html) return; // sin cambios: no repetir la animación
  grid.dataset.cuadros = html;
  grid.innerHTML = html;
  grid.querySelectorAll('.categoria-card').forEach(c => c.addEventListener('click', () => abrirCategoria(categoriaActiva, c.dataset.cat)));
}

function renderCategorias() {
  categoriasGrid.innerHTML = tiposVisibles().map(cuadro).join('');
  categoriasGrid.querySelectorAll('.categoria-card').forEach(card => {
    card.addEventListener('click', () => abrirCategoria(card.dataset.cat));
  });
  renderHeroStats();
}

// Cifras de la portada: productos, categorías, cambios de precio pendientes.
function renderHeroStats() {
  const el = document.getElementById('heroStats');
  if (!el) return;
  const conProductos = tiposVisibles().length;
  const stat = (n, txt) => `<div class="hero-stat"><span class="hero-stat-n" data-n="${n}">${n.toLocaleString('es-CL')}</span><span class="hero-stat-txt">${txt}</span></div>`;
  el.innerHTML = stat(skusGuardados.length, 'productos')
    + stat(conProductos, 'tipos')
    + stat(todoItems.length, 'cambios');
}

// El botón "← Categorías" y el botón atrás del navegador hacen lo mismo:
// retroceder en el historial. Quien efectivamente cambia la vista es el
// listener de popstate, así ambos caminos quedan sincronizados y el botón
// atrás del navegador ya no saca de la página, solo vuelve a categorías.
function abrirCategoria(nombre, seccion = null) {
  // `nivel` = cuántos pasos hay hasta la portada, para que "Inicio" vuelva directo.
  history.pushState({ categoria: nombre, seccion, nivel: (history.state?.nivel || 0) + 1 }, '');
  mostrarVistaProductos(nombre, seccion);
}

async function mostrarVistaProductos(nombre, seccion = null) {
  categoriaActiva = nombre;
  seccionActiva = CUADROS[nombre] ? seccion : null;
  viewCategorias.style.display = 'none';
  viewProductos.style.display  = 'flex';
  viewProductos.classList.remove('view-enter');
  void viewProductos.offsetWidth;
  viewProductos.classList.add('view-enter');
  btnBack.style.display        = 'inline-grid';
  document.body.classList.add('en-categoria');
  headerActions.style.display  = 'flex';
  const cat = tipoInfo(nombre);
  headerTitle.innerHTML = `<span class="titulo-icono">${seccionActiva ? iconoSeccion(nombre, seccionActiva) : cat.icono}</span>${esc(nombre)}${seccionActiva && seccionActiva !== SECCION_TODOS ? ` · ${esc(seccionActiva)}` : ''}`;
  filtroInput.value = '';
  filtroMarca.value = '';
  subcatActiva = '';
  precioFiltro = { min: null, max: null };
  gridPrimeraVez = true;
  actualizarFab();

  // "Equipos con plan" no es una categoría del catálogo: sin agregar SKU,
  // sin "Actualizar precios" ni lista de cambios.
  const esConnect = nombre === CAT_CONNECT;
  document.getElementById('addPanel').classList.remove('abierto');
  document.getElementById('btnAgregarToggle').hidden = esConnect;
  btnRefreshMini.hidden = esConnect;
  document.getElementById('filtroOrden').value = 'precio-asc';
  marcarOrden();
  window.scrollTo(0, 0);
  marcarNav(null);
  document.getElementById('todoSidebar').style.display = esConnect ? 'none' : '';
  headerActions.style.display = esConnect ? 'none' : 'flex';
  filtroInput.placeholder = esConnect ? 'Buscar equipo o marca…' : 'Filtrar aquí…';
  if (esConnect) {
    renderGrid();
    await cargarPlanesConnect();
    if (categoriaActiva === CAT_CONNECT) renderGrid();
    return;
  }
  renderGrid();

  const skusCat = skusDe(nombre);

  // Un solo request trae precio + stock cacheados de toda la categoría,
  // en vez de 2 por producto. Lo que no tenga caché todavía (poco común)
  // se carga individual como antes.
  let datos = [];
  try {
    const r = await fetch(`/api/tipo/${encodeURIComponent(nombre)}`);
    datos = await r.json();
  } catch { /* sigue con la carga individual de fallback */ }

  const sinCache = [];
  for (const d of datos) {
    if (d.producto) productosCache[d.sku] = d.producto;
    else sinCache.push(d.sku);
    if (d.stock) stockCache[d.sku] = d.stock;
  }
  renderGrid();
  renderTodo();

  const faltantes = skusCat.filter(s => productosCache[s.sku] === undefined || stockCache[s.sku] === undefined);
  await Promise.all(faltantes.map(s => Promise.all([cargarProducto(s.sku), cargarStock(s.sku)])));
}

function mostrarVistaCategorias() {
  categoriaActiva = null;
  seccionActiva = null;
  document.body.classList.remove('en-cuadros');
  viewProductos.style.display  = 'none';
  viewCategorias.style.display = 'block';
  viewCategorias.classList.remove('view-enter');
  void viewCategorias.offsetWidth;
  viewCategorias.classList.add('view-enter');
  btnBack.style.display        = 'none';
  document.body.classList.remove('en-categoria');
  headerActions.style.display  = 'none';
  headerTitle.innerHTML        = 'Catálogo <span class="grad">Dominicos</span>';
  todoFab.style.display        = 'none';
  renderCategorias();
  cargarEstadoRefresh();
  marcarNav('inicio');
}

btnBack.addEventListener('click', () => history.back());

window.addEventListener('popstate', (e) => {
  if (e.state && e.state.categoria) mostrarVistaProductos(e.state.categoria, e.state.seccion);
  else mostrarVistaCategorias();
});

filtroInput.addEventListener('input', () => renderGridAnimado());
filtroMarca.addEventListener('change', () => renderGridAnimado());

// ── Hoja de filtros (marca, orden, precio) ──
const filtrosOverlay = document.getElementById('filtrosOverlay');
const filtroOrdenEl  = document.getElementById('filtroOrden');
const NOMBRE_ORDEN   = { 'precio-asc': 'Menor precio', 'precio-desc': 'Mayor precio', nombre: 'Nombre A–Z', stock: 'Más stock' };

function marcarOrden() {
  document.querySelectorAll('#ordenOpciones button').forEach(b => b.classList.toggle('active', b.dataset.orden === filtroOrdenEl.value));
}
document.querySelectorAll('#ordenOpciones button').forEach(b => b.addEventListener('click', () => {
  filtroOrdenEl.value = b.dataset.orden;
  marcarOrden();
  renderGridAnimado();
}));
const cerrarHoja = el => el.classList.remove('open');
document.getElementById('btnFiltros').addEventListener('click', () => filtrosOverlay.classList.add('open'));
document.getElementById('filtrosCerrar').addEventListener('click', () => cerrarHoja(filtrosOverlay));
document.getElementById('filtrosVer').addEventListener('click', () => cerrarHoja(filtrosOverlay));
document.getElementById('filtrosLimpiar').addEventListener('click', limpiarFiltros);
filtrosOverlay.addEventListener('click', e => { if (e.target === filtrosOverlay) cerrarHoja(filtrosOverlay); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { cerrarHoja(filtrosOverlay); cerrarHoja(actOverlay); }
});

function limpiarFiltros() {
  filtroMarca.value = '';
  filtroOrdenEl.value = 'precio-asc';
  marcarOrden();
  precioFiltro = { min: null, max: null };
  renderGridAnimado();
}

// Cuenta de filtros activos en el botón y etiquetas para quitarlos de a uno.
function renderFiltrosActivos(total) {
  const activos = [];
  if (filtroMarca.value) activos.push(['marca', filtroMarca.value]);
  if (precioFiltro.min != null || precioFiltro.max != null) {
    const { min, max } = precioFiltro;
    activos.push(['precio', min == null ? `Hasta ${fmtCorto(max)}` : max == null ? `Desde ${fmtCorto(min)}` : `${fmtCorto(min)} – ${fmtCorto(max)}`]);
  }
  if (filtroOrdenEl.value !== 'precio-asc') activos.push(['orden', NOMBRE_ORDEN[filtroOrdenEl.value]]);
  const n = document.getElementById('filtrosN');
  n.textContent = activos.length;
  n.hidden = !activos.length;
  document.getElementById('filtrosVer').textContent = `Ver ${total} producto${total === 1 ? '' : 's'}`;
  const cont = document.getElementById('filtrosActivos');
  cont.innerHTML = activos.map(([t, txt]) => `<button type="button" class="filtro-activo" data-t="${t}">${esc(txt)} <span aria-hidden="true">✕</span></button>`).join('');
  cont.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.t === 'marca') filtroMarca.value = '';
    if (b.dataset.t === 'precio') precioFiltro = { min: null, max: null };
    if (b.dataset.t === 'orden') { filtroOrdenEl.value = 'precio-asc'; marcarOrden(); }
    renderGridAnimado();
  }));
}

// "＋" abre y cierra el formulario para agregar un SKU.
document.getElementById('btnAgregarToggle').addEventListener('click', () => {
  if (document.getElementById('addPanel').classList.toggle('abierto')) inputSku.focus();
});

// ── Navegación inferior (celular y tablet) ──
function marcarNav(clave) {
  document.querySelectorAll('#navInferior [data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === clave));
}
// La barra sigue visible con una ventana abierta: tocarla la cierra primero.
const cerrarVentanas = () => document.querySelectorAll('[class*="-overlay"].open').forEach(cerrarHoja);
document.querySelector('[data-nav="inicio"]').addEventListener('click', e => {
  e.preventDefault();
  cerrarVentanas();
  if (categoriaActiva) history.go(-(history.state?.nivel || 1));
  else window.scrollTo({ top: 0, behavior: 'smooth' });
});
document.querySelector('[data-nav="buscar"]').addEventListener('click', e => {
  e.preventDefault();
  cerrarVentanas();
  btnSearchGlobal?.click();
});
document.getElementById('btnCambios').addEventListener('click', () => todoOverlay.classList.add('open'));

// "Actualizar precios" junto al conteo (celular y tablet): muestra el mismo avance.
const btnRefreshMini = document.getElementById('btnRefreshMini');
btnRefreshMini.addEventListener('click', () => btnRefreshAll.click());
new MutationObserver(() => {
  btnRefreshMini.textContent = btnRefreshAll.textContent.replace(' precios', '');
  btnRefreshMini.disabled = btnRefreshAll.disabled;
}).observe(btnRefreshAll, { childList: true, attributes: true, attributeFilter: ['disabled'] });

// Re-render pedido por el usuario (filtros): la grilla hace un fundido corto.
// Los re-render automáticos (cada 20 s) no animan para no parpadear.
function renderGridAnimado() {
  renderGrid();
  grid.classList.remove('grid-refresco');
  void grid.offsetWidth;
  grid.classList.add('grid-refresco');
}

// ══════════════════════════════════════════
// FILTRO DE PRECIO (rango doble + atajos) Y ORDEN
// ══════════════════════════════════════════
let precioFiltro = { min: null, max: null };   // null = sin límite
let precioLimites = { lo: 0, hi: 0 };          // extremos de la categoría actual
const PASOS_RANGO = 1000;
const precioMinEl = document.getElementById('precioMin');
const precioMaxEl = document.getElementById('precioMax');
const precioValoresEl = document.getElementById('precioValores');
const precioResetEl = document.getElementById('precioReset');
const rangoRellenoEl = document.getElementById('rangoRelleno');
const precioRapidosEl = document.getElementById('precioRapidos');
precioMinEl.max = precioMaxEl.max = PASOS_RANGO;
precioMaxEl.value = PASOS_RANGO;

// Escala cuadrática: más precisión en los precios bajos, donde hay más productos.
const posAPrecio = pos => {
  const { lo, hi } = precioLimites;
  const v = lo + (hi - lo) * (pos / PASOS_RANGO) ** 2;
  return Math.round(v / 1000) * 1000;
};
const precioAPos = precio => {
  const { lo, hi } = precioLimites;
  if (hi <= lo) return 0;
  return Math.round(Math.sqrt(Math.min(1, Math.max(0, (precio - lo) / (hi - lo)))) * PASOS_RANGO);
};
const fmtCorto = n => n >= 1e6 ? `$${(n / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 1 })} M`
  : n >= 1000 ? `$${Math.round(n / 1000).toLocaleString('es-CL')} mil` : fmtPesos(n);

const ATAJOS_PRECIO = [
  { txt: 'Hasta $50 mil',     min: null,   max: 50000 },
  { txt: '$50–150 mil',       min: 50000,  max: 150000 },
  { txt: '$150–400 mil',      min: 150000, max: 400000 },
  { txt: '$400 mil – $1 M',   min: 400000, max: 1000000 },
  { txt: 'Más de $1 M',       min: 1000000, max: null },
];

function pasaPrecio(precio) {
  if (precioFiltro.min == null && precioFiltro.max == null) return true;
  if (!Number.isFinite(precio)) return false;
  if (precioFiltro.min != null && precio < precioFiltro.min) return false;
  if (precioFiltro.max != null && precio > precioFiltro.max) return false;
  return true;
}

// Ajusta el control a los precios de la categoría y pinta los atajos que tengan productos.
function actualizarFiltroPrecio(precios) {
  const validos = precios.filter(Number.isFinite);
  const cont = document.getElementById('precioFiltro');
  if (validos.length < 2) { cont.style.display = 'none'; return; }
  cont.style.display = '';
  precioLimites = { lo: Math.floor(Math.min(...validos) / 1000) * 1000, hi: Math.ceil(Math.max(...validos) / 1000) * 1000 };
  if (document.activeElement !== precioMinEl && document.activeElement !== precioMaxEl) {
    precioMinEl.value = precioFiltro.min == null ? 0 : precioAPos(precioFiltro.min);
    precioMaxEl.value = precioFiltro.max == null ? PASOS_RANGO : precioAPos(precioFiltro.max);
  }
  pintarRango();
  precioRapidosEl.innerHTML = ATAJOS_PRECIO.map((a, i) => {
    const n = validos.filter(p => (a.min == null || p >= a.min) && (a.max == null || p <= a.max)).length;
    if (!n) return '';
    const activo = precioFiltro.min === a.min && precioFiltro.max === a.max;
    return `<button type="button" class="precio-chip${activo ? ' active' : ''}" data-i="${i}">${a.txt}<span class="subcat-n">${n}</span></button>`;
  }).join('');
  precioRapidosEl.querySelectorAll('.precio-chip').forEach(b => b.addEventListener('click', () => {
    const a = ATAJOS_PRECIO[b.dataset.i];
    const activo = precioFiltro.min === a.min && precioFiltro.max === a.max;
    precioFiltro = activo ? { min: null, max: null } : { min: a.min, max: a.max };
    precioMinEl.value = precioFiltro.min == null ? 0 : precioAPos(precioFiltro.min);
    precioMaxEl.value = precioFiltro.max == null ? PASOS_RANGO : precioAPos(precioFiltro.max);
    renderGridAnimado();
  }));
}

function pintarRango() {
  const a = Number(precioMinEl.value) / PASOS_RANGO * 100;
  const b = Number(precioMaxEl.value) / PASOS_RANGO * 100;
  rangoRellenoEl.style.left = `${a}%`;
  rangoRellenoEl.style.right = `${100 - b}%`;
  const min = precioFiltro.min ?? precioLimites.lo;
  const max = precioFiltro.max ?? precioLimites.hi;
  precioValoresEl.textContent = `${fmtCorto(min)} — ${fmtCorto(max)}`;
  precioResetEl.hidden = precioFiltro.min == null && precioFiltro.max == null;
}

let rangoDebounce = null;
function alMoverRango(e) {
  let a = Number(precioMinEl.value), b = Number(precioMaxEl.value);
  // Los dos tiradores no se cruzan.
  if (a > b) { if (e.target === precioMinEl) precioMinEl.value = a = b; else precioMaxEl.value = b = a; }
  precioFiltro = {
    min: a <= 0 ? null : posAPrecio(a),
    max: b >= PASOS_RANGO ? null : posAPrecio(b),
  };
  pintarRango();
  clearTimeout(rangoDebounce);
  rangoDebounce = setTimeout(renderGrid, 90);
}
precioMinEl.addEventListener('input', alMoverRango);
precioMaxEl.addEventListener('input', alMoverRango);
precioResetEl.addEventListener('click', () => {
  precioFiltro = { min: null, max: null };
  precioMinEl.value = 0; precioMaxEl.value = PASOS_RANGO;
  renderGridAnimado();
});

function ordenar(lista, { precio, nombre, stock }) {
  const modo = document.getElementById('filtroOrden').value;
  const cmp = {
    'precio-asc':  (a, b) => precio(a) - precio(b),
    'precio-desc': (a, b) => (Number.isFinite(precio(b)) ? precio(b) : -1) - (Number.isFinite(precio(a)) ? precio(a) : -1),
    'nombre':      (a, b) => nombre(a).localeCompare(nombre(b), 'es'),
    'stock':       (a, b) => (stock(b) ?? -1) - (stock(a) ?? -1) || precio(a) - precio(b),
  }[modo] || ((a, b) => precio(a) - precio(b));
  return lista.sort(cmp);
}

function renderResultadoInfo(n, total, precios) {
  const el = document.getElementById('resultadoInfo');
  const validos = precios.filter(Number.isFinite);
  const desde = validos.length ? ` · desde <strong>${fmtPesos(Math.min(...validos))}</strong>` : '';
  renderFiltrosActivos(n);
  el.innerHTML = n === total
    ? `<strong>${n}</strong> productos${desde}`
    : `<strong>${n}</strong> de ${total} productos${desde}`;
}

async function agregarSku(sku, alias) {
  if (!sku || !categoriaActiva) return false;
  mostrarMsg('Agregando…', '');
  const base = baseDe(categoriaActiva);
  const tipoElegido = categoriaActiva === CAT_DV ? null : categoriaActiva;
  const r = await fetch('/api/skus', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Queda en el tipo que está abierto (los DV toman el suyo por el nombre).
    body: JSON.stringify({ sku, alias, ...base, tipo: tipoElegido }),
  });
  const data = await r.json();
  if (!r.ok) { mostrarMsg(data.error || 'Error al agregar', 'err'); return false; }
  mostrarMsg('SKU agregado ✓', 'ok');
  subcatActiva = '';
  skusGuardados.unshift({ sku, alias: alias || null, ...base, tipo: tipoElegido || 'Otros',
    detalle: CUADROS[categoriaActiva] ? (base.categoria === CAT_DV ? CAT_DV : base.subcategoria) : null });
  renderGrid();
  await Promise.all([cargarProducto(sku), cargarStock(sku)]);
  if (CUADROS[tipoElegido]) { // ya con nombre, el servidor sabe en qué cuadro va
    const lista = await fetch('/api/skus').then(x => (x.ok ? x.json() : null)).catch(() => null);
    if (lista) { skusGuardados = lista; renderGrid(); }
  }
  return true;
}

formAgregar.addEventListener('submit', async (e) => {
  e.preventDefault();
  const sku   = inputSku.value.trim();
  const alias = inputAlias.value.trim();
  if (await agregarSku(sku, alias)) {
    inputSku.value   = '';
    inputAlias.value = '';
  }
});

// ══════════════════════════════════════════
// PRODUCTOS
// ══════════════════════════════════════════

async function cargarProducto(sku, force = false) {
  if (!force && productosCache[sku] !== undefined) return;
  productosCache[sku] = null;
  renderGrid();
  try {
    const url  = force ? `/api/producto/${sku}?force=1` : `/api/producto/${sku}`;
    const r    = await fetch(url);
    const data = await r.json();
    productosCache[sku] = r.ok ? data : { error: data.error };
  } catch {
    productosCache[sku] = { error: 'Error de red' };
  }
  renderGrid();
  renderTodo();
}

// Vuelve a pedir precio + stock de toda la categoría en un solo request.
async function recargarCategoria(nombre) {
  let datos;
  try {
    const r = await fetch(`/api/tipo/${encodeURIComponent(nombre)}`);
    datos = await r.json();
  } catch { return; }
  if (!Array.isArray(datos)) return;
  for (const d of datos) {
    if (d.producto) productosCache[d.sku] = d.producto;
    if (d.stock) stockCache[d.sku] = d.stock;
  }
  renderGrid();
  renderTodo();
}

// Abre la ventana de actualización para el tipo abierto (ver ACTUALIZAR PRECIOS).
btnRefreshAll.addEventListener('click', () => { if (categoriaActiva) abrirActualizar(categoriaActiva); });

async function cargarStock(sku) {
  if (stockCache[sku] !== undefined) return;
  stockCache[sku] = null;
  try {
    const r    = await fetch(`/api/stock/${sku}`);
    const data = await r.json();
    stockCache[sku] = r.ok ? data : { stock: null };
  } catch {
    stockCache[sku] = { stock: null };
  }
  renderGrid();
}

// Normaliza (sin acentos, minúsculas) para que "camara" encuentre "Cámara".
function normalizarTexto(str) {
  return str.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// El precio más bajo que realmente paga el cliente: CMR u oferta,
// lo que sea menor; si no hay ninguno, el precio normal.
function precioOrden(prod) {
  if (!prod) return Infinity;
  const conCupon = (prod.cupones || []).map(c => c.mejorPrecio);
  const candidatos = [prod.precioCMR, prod.precioOferta, prod.precio, ...conCupon].filter(p => p != null);
  return candidatos.length ? Math.min(...candidatos) : Infinity;
}

// Reconstruye las opciones del filtro de marca según lo que haya cargado
// de la categoría activa, conservando la selección si sigue existiendo.
function actualizarFiltroMarca(skusCat) {
  const marcas = [...new Set(skusCat.map(s => productosCache[s.sku]?.marca).filter(Boolean))].sort();
  const seleccionActual = filtroMarca.value;
  filtroMarca.innerHTML = '<option value="">Todas las marcas</option>'
    + marcas.map(m => `<option value="${m}">${m}</option>`).join('');
  if (marcas.includes(seleccionActual)) filtroMarca.value = seleccionActual;
}

function renderGrid() {
  if (!categoriaActiva) return;
  if (categoriaActiva === CAT_CONNECT) { document.body.classList.remove('en-cuadros'); renderSubcats([]); renderGridConnect(); return; }
  const palabras = normalizarTexto(filtroInput.value).trim().split(/\s+/).filter(Boolean);
  const enCuadros = !!CUADROS[categoriaActiva] && !seccionActiva && !palabras.length;
  document.body.classList.toggle('en-cuadros', enCuadros);
  if (enCuadros) { renderSubcats([]); renderCuadros(); return; }
  delete grid.dataset.cuadros;
  const skusCat  = skusDe(categoriaActiva).filter(s => !seccionActiva || seccionActiva === SECCION_TODOS || (s.detalle || 'Otros') === seccionActiva);
  renderSubcats(CUADROS[categoriaActiva] ? [] : skusCat);
  actualizarFiltroMarca(skusCat);
  const marcaSeleccionada = filtroMarca.value;
  const precioDe = s => precioOrden(productosCache[s.sku]);
  actualizarFiltroPrecio(skusCat.map(precioDe));
  const lista = ordenar(skusCat.filter(s => {
    const prod = productosCache[s.sku];
    if (subcatActiva && detalleEnVista(s) !== subcatActiva) return false;
    if (marcaSeleccionada && prod?.marca !== marcaSeleccionada) return false;
    if (prod !== undefined && !pasaPrecio(precioDe(s))) return false;
    if (!palabras.length) return true;
    const nombre  = prod?.nombre || '';
    const haystack = normalizarTexto(`${s.sku} ${s.alias || ''} ${nombre} ${prod?.upc || ''} ${prod?.marca || ''}`);
    return palabras.every(p => haystack.includes(p));
  }), {
    precio: precioDe,
    nombre: s => productosCache[s.sku]?.nombre || s.alias || '',
    stock: s => stockCache[s.sku]?.stock,
  });
  renderResultadoInfo(lista.length, skusCat.length, lista.map(precioDe));

  if (!lista.length) {
    grid.innerHTML = skusCat.length
      ? '<div class="empty-state"><span class="empty-icono">⌕</span>Ningún producto coincide con los filtros.</div>'
      : '<div class="empty-state"><span class="empty-icono">📦</span>No hay productos en esta categoría.<br>Agrega un SKU arriba.</div>';
    return;
  }
  // Solo animar cuando ya hay datos reales (no skeletons de carga)
  const hayDatos = lista.some(s => productosCache[s.sku] !== undefined && productosCache[s.sku] !== null);
  const animar = gridPrimeraVez && hayDatos;
  if (animar) gridPrimeraVez = false;
  grid.innerHTML = lista.map((s, i) => tarjeta(s, animar ? i : -1)).join('');
  grid.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => eliminarSku(btn.dataset.sku));
  });
  grid.querySelectorAll('.btn-cambiar').forEach(btn => {
    btn.addEventListener('click', () => toggleTodo(btn.dataset.sku));
  });
  grid.querySelectorAll('.btn-vendido').forEach(btn => {
    btn.addEventListener('click', () => marcarVendido(btn.dataset.sku));
  });
  grid.querySelectorAll('.btn-upc').forEach(btn => {
    btn.addEventListener('click', () => editarUpc(btn.dataset.sku));
  });
  grid.querySelectorAll('.btn-cuotas').forEach(btn => {
    btn.addEventListener('click', () => abrirCuotasModal(btn.dataset.sku));
  });
  grid.querySelectorAll('.btn-simular').forEach(btn => {
    btn.addEventListener('click', () => simularDesdeProducto(btn.dataset.sku));
  });
  enlazarCuponesClickeables(grid);
}

function badgeStock(sku) {
  const info = stockCache[sku];
  if (info === undefined || info === null) return '<span class="stock-badge stock-loading">Stock…</span>';
  const n = info.stock;
  if (n === null || n === undefined) return '<span class="stock-badge stock-unknown">Sin info</span>';
  if (n <= 0) return '<span class="stock-badge stock-low">Sin stock</span>';
  if (n <= 2) return `<span class="stock-badge stock-low">Stock: ${n}</span>`;
  return `<span class="stock-badge stock-ok">Stock: ${n}</span>`;
}

// Cupones que aplican al producto, con el precio final ya calculado por el
// servidor (ver src/services/couponService.js).
function bloqueCupones(prod) {
  const cupones = prod.cupones || [];
  if (!cupones.length) return '';
  const MAX = 3;

  const items = cupones.slice(0, MAX).map(c => {
    const condiciones = [];
    if (c.tope)    condiciones.push(`tope ${fmtPesos(c.tope)}`);
    if (c.minimo)  condiciones.push(`compra mínima ${fmtPesos(c.minimo)}`);
    if (c.soloCMR) condiciones.push('solo con CMR');
    if (c.vence) {
      const [, m, d] = c.vence.split('-');
      condiciones.push(`hasta ${d}/${m}`);
    }
    if (c.general) condiciones.push('cupón general del sitio: puede tener exclusiones');
    const titulo = `🎟️ ${c.codigo ? `Cupón <strong>${esc(c.codigo)}</strong>` : 'Cupón'}${c.etiqueta ? ` −${esc(c.etiqueta)}` : ''}`;

    let cuerpo;
    if (!c.tipo) {
      // Falabella anuncia un cupón pero no se pudo leer de cuánto es.
      cuerpo = `<div class="cupon-nota">${esc(c.texto || 'Cupón disponible')}</div>`;
    } else if (c.noAplica) {
      cuerpo = `<div class="cupon-nota">No alcanza la compra mínima de ${fmtPesos(c.minimo)}</div>`;
    } else {
      const filas = [];
      if (c.precioFinal != null) {
        filas.push(`<div class="precio-fila"><span class="precio-label">Con cupón</span><span class="precio-cupon">${fmtPesos(c.precioFinal)}</span></div>`);
      }
      if (c.precioFinalCMR != null) {
        filas.push(`<div class="precio-fila"><span class="precio-label">Con cupón + CMR</span><span class="precio-cupon${c.precioFinal != null ? ' precio-cupon-cmr' : ''}">${fmtPesos(c.precioFinalCMR)}</span></div>`);
      }
      cuerpo = filas.join('');
    }
    // Tocar el cupón abre la lista de productos a los que aplica.
    const datosCupon = c.id ? `data-cupon-id="${c.id}"` : (c.clave ? `data-cupon-clave="${esc(c.clave)}"` : '');
    return `
      <div class="card-cupon${c.noAplica ? ' card-cupon-off' : ''}${datosCupon ? ' card-cupon-click' : ''}" ${datosCupon} title="${esc(c.explicacion || c.texto || '')}">
        <div class="cupon-titulo">${titulo}${datosCupon ? ' <span class="cupon-ver">›</span>' : ''}</div>
        ${cuerpo}
        ${condiciones.length ? `<div class="cupon-cond">${condiciones.join(' · ')}</div>` : ''}
      </div>`;
  }).join('');

  const extra = cupones.length > MAX ? `<div class="cupon-cond">+${cupones.length - MAX} cupón(es) más</div>` : '';
  return items + extra;
}

function tarjeta({ sku, alias }, idx = -1) {
  const prod    = productosCache[sku];
  const enLista = todoItems.some(item => item.sku === sku);
  const animAttr = idx >= 0 ? ` animate-in" style="--i:${idx}` : '';

  if (prod === undefined || prod === null) {
    return `
      <div class="card loading${animAttr}">
        <div class="card-top-actions">
          <button class="btn-delete" data-sku="${sku}" title="Eliminar">✕</button>
        </div>
        <div class="card-img-placeholder">⏳</div>
        <div class="card-content">
          <div class="card-body">
            ${alias ? `<span class="card-alias">${alias}</span>` : ''}
            <span class="card-sku">SKU: ${sku}</span>
            <p class="card-loading-msg">Cargando…</p>
          </div>
        </div>
      </div>`;
  }

  if (prod.error) {
    return `
      <div class="card error${animAttr}">
        <div class="card-top-actions">
          <button class="btn-delete" data-sku="${sku}" title="Eliminar">✕</button>
        </div>
        <div class="card-img-placeholder">❌</div>
        <div class="card-content">
          <div class="card-body">
            ${alias ? `<span class="card-alias">${alias}</span>` : ''}
            <span class="card-sku">SKU: ${sku}</span>
            <p class="card-error-msg">${prod.error}</p>
          </div>
        </div>
      </div>`;
  }

  const img = prod.imagen
    ? `<img class="card-img" src="${prod.imagen}" alt="${prod.nombre}" loading="lazy" />`
    : `<div class="card-img-placeholder">📦</div>`;

  const fmt = n => n ? `$${Number(n).toLocaleString('es-CL')}` : null;

  const cmrRow = prod.precioCMR
    ? `<div class="precio-fila"><span class="precio-label">CMR</span><span class="precio-cmr">${fmt(prod.precioCMR)}</span></div>`
    : '';

  let bloquePrecio = '';
  if (prod.precioOferta) {
    bloquePrecio = `
      ${prod.precio ? `<div class="precio-fila"><span class="precio-label">Normal</span><span class="precio-tachado">${fmt(prod.precio)}</span></div>` : ''}
      <div class="precio-fila"><span class="precio-label">Oferta</span><span class="precio-oferta">${fmt(prod.precioOferta)}</span></div>
      ${cmrRow}`;
  } else if (prod.precio) {
    bloquePrecio = `
      <div class="precio-fila"><span class="precio-label">Precio</span><span class="precio-normal">${fmt(prod.precio)}</span></div>
      ${cmrRow}`;
  } else {
    bloquePrecio = `<div class="precio-fila"><span class="precio-normal" style="color:#999">Sin precio</span></div>${cmrRow}`;
  }

  let bloqueGarantia = '';
  if (prod.garantia1a || prod.garantia2a || prod.garantia3a) {
    // Comisión GEXT: valor de la garantía sin IVA × porcentaje del tipo de producto.
    const guardado = skusGuardados.find(s => s.sku === sku);
    const tipo = window.GEXT?.tipoGext(prod.nombre || alias, guardado?.categoria, guardado ? subcategoriaDe(guardado) : null);
    const com = v => (tipo ? `<span class="garantia-com">Com. ${fmt(GEXT.comisionGext(v, tipo))}</span>` : '');
    const filas = [
      prod.garantia1a ? `<span class="garantia-item"><small>1 año</small><b>${fmt(prod.garantia1a)}</b>${com(prod.garantia1a)}</span>` : '',
      prod.garantia2a ? `<span class="garantia-item"><small>2 años</small><b>${fmt(prod.garantia2a)}</b>${com(prod.garantia2a)}</span>` : '',
      prod.garantia3a ? `<span class="garantia-item"><small>3 años</small><b>${fmt(prod.garantia3a)}</b>${com(prod.garantia3a)}</span>` : '',
    ].filter(Boolean).join('');
    const pctTxt = tipo ? `<span class="garantia-tipo">Comisión: ${tipo.nombre} · ${String(tipo.factor).replace('.', ',')}% del valor sin IVA</span>` : '';
    bloqueGarantia = `<div class="card-garantia"><span class="garantia-label">🛡️ Garantía extendida</span><div class="garantia-filas">${filas}</div>${pctTxt}</div>`;
  }

  const bloqueCuotas = prod.cuotasSinInteres
    ? `<div class="card-cuotas">💳 Hasta ${prod.cuotasSinInteres} cuotas sin interés (CMR)</div>`
    : '';

  const btnCuotas = `<button class="btn-cuotas" data-sku="${sku}">💳 Cuotas</button>`;

  const bloqueDespacho = prod.despacho24h
    ? `<div class="card-despacho">🚚 Despacho 24 horas</div>`
    : '';

  const bloqueCupon = bloqueCupones(prod);
  const bloqueConnect = bloquePlan(prod, sku);

  const btnLabel = enLista ? '✓ En lista' : '🔖 Cambiar';
  const btnClass = enLista ? 'btn-cambiar en-lista' : 'btn-cambiar';
  // Los DV son piezas únicas: en vez de cambiarles el precio, se marcan vendidos.
  const btnPrincipal = esDV(sku)
    ? `<button class="btn-vendido" data-sku="${sku}">✓ Vendido</button>`
    : `<button class="${btnClass}" data-sku="${sku}">${btnLabel}</button>`;

  let cacheBadge = '';
  if (prod.cached && prod.updatedAt) {
    const d       = new Date(prod.updatedAt);
    const fecha   = d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' });
    const hora    = d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    const relativo = formatRelativo(d);
    const vieja   = (Date.now() - d.getTime()) > 36 * 3600 * 1000; // más de 36h sin actualizar
    cacheBadge  = `<span class="cache-badge${vieja ? ' cache-badge-vieja' : ''}" title="Precio guardado el ${fecha} a las ${hora}">🕐 ${relativo}</span>`;
  }

  return `
    <div class="card${prod.cached ? ' cached' : ''}${animAttr}">
      <div class="card-top-actions">
        <button class="btn-delete" data-sku="${sku}" title="Eliminar">✕</button>
      </div>
      ${img}
      <div class="card-content">
        <div class="card-body">
          ${alias ? `<span class="card-alias">${alias}</span>` : ''}
          ${prod.capacidad ? `<span class="card-capacidad">${prod.capacidad}${prod.color ? ` · ${prod.color}` : ''}</span>` : ''}
          <span class="card-nombre" title="${prod.nombre}">${prod.nombre}</span>
          <span class="card-sku">SKU: ${sku}</span>
          <div class="card-upc-row">
            ${prod.upc
              ? `<span class="card-upc-val">UPC: ${prod.upc}</span>`
              : ''}
            <button class="btn-upc" data-sku="${sku}" title="${prod.upc ? 'Editar UPC' : 'Agregar UPC'}">
              ${prod.upc ? '✏' : '＋ UPC'}
            </button>
          </div>
          <div class="card-precios">${bloquePrecio}</div>
        </div>
        <div class="card-extra">
          ${bloqueCupon}
          ${bloqueConnect}
          ${bloqueDespacho}
          ${bloqueCuotas}
          ${bloqueGarantia}
          <div class="card-estado">${badgeStock(sku)}${cacheBadge}</div>
        </div>
        <div class="card-footer">
          ${prod.url ? `<a class="card-link" href="${prod.url}" target="_blank" rel="noopener">Ver →</a>` : '<span></span>'}
          <div style="display:flex;gap:6px;align-items:center">
            ${btnCuotas}
            ${btnPrincipal}
          </div>
        </div>
      </div>
    </div>`;
}

async function editarUpc(sku) {
  const prod = productosCache[sku];
  const actual = prod?.upc || '';

  // Reemplazar la fila UPC por un input inline
  const row = document.querySelector(`.btn-upc[data-sku="${sku}"]`)?.closest('.card-upc-row');
  if (!row) return;

  row.innerHTML = `
    <input class="upc-input" type="text" value="${actual}" placeholder="Ej: 012345678901" maxlength="14" />
    <button class="upc-save" data-sku="${sku}">✓</button>
    <button class="upc-cancel">✕</button>`;

  const input  = row.querySelector('.upc-input');
  const btnSave   = row.querySelector('.upc-save');
  const btnCancel = row.querySelector('.upc-cancel');

  input.focus();
  input.select();

  const guardar = async () => {
    const val = input.value.trim();
    btnSave.disabled = true;
    await fetch(`/api/producto/${sku}/upc`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upc: val }),
    });
    if (productosCache[sku]) productosCache[sku].upc = val || null;
    renderGrid();
  };

  btnSave.addEventListener('click', guardar);
  btnCancel.addEventListener('click', () => renderGrid());
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') guardar();
    if (e.key === 'Escape') renderGrid();
  });
}

async function eliminarSku(sku) {
  if (!confirm(`¿Eliminar el SKU ${sku}?`)) return;
  await fetch(`/api/skus/${sku}`, { method: 'DELETE' });
  await fetch(`/api/todo/${sku}`, { method: 'DELETE' });
  delete productosCache[sku];
  delete stockCache[sku];
  skusGuardados = skusGuardados.filter(s => s.sku !== sku);
  todoItems = todoItems.filter(item => item.sku !== sku);
  renderGrid();
  renderTodo();
  renderCategorias();
}

// "Vendido" de un DV: sale de la vista al instante y se borra en el servidor a
// los 6 segundos, para poder deshacer un toque por error. Si se cierra o se
// cambia de página antes, el borrado se envía igual.
const VENDIDO_ESPERA_MS = 6000;
let ventaPendiente = null; // { item, posicion, timer }
const avisoEl = document.createElement('div');
avisoEl.className = 'aviso';
avisoEl.setAttribute('role', 'status');
document.body.appendChild(avisoEl);
let avisoTimer = null;

function mostrarAviso(texto, ms, alDeshacer) {
  clearTimeout(avisoTimer);
  avisoEl.innerHTML = `<span>${esc(texto)}</span>${alDeshacer ? '<button type="button">Deshacer</button>' : ''}`;
  if (alDeshacer) avisoEl.querySelector('button').addEventListener('click', alDeshacer);
  avisoEl.classList.add('visible');
  avisoTimer = setTimeout(() => avisoEl.classList.remove('visible'), ms);
}

function refrescarTrasVenta() {
  if (categoriaActiva) renderGrid();
  renderCategorias();
}

function reponerVendido({ item, posicion }) {
  if (!skusGuardados.some(s => s.sku === item.sku)) skusGuardados.splice(posicion, 0, item);
  refrescarTrasVenta();
}

function marcarVendido(sku) {
  confirmarVenta(); // si había otra esperando, se cierra ahora
  const posicion = skusGuardados.findIndex(s => s.sku === sku);
  if (posicion === -1) return;
  const [item] = skusGuardados.splice(posicion, 1);
  ventaPendiente = { item, posicion, timer: setTimeout(confirmarVenta, VENDIDO_ESPERA_MS) };
  refrescarTrasVenta();
  const unidades = stockCache[sku]?.stock;
  const extra = unidades > 1 ? ` (tenía ${unidades} en stock)` : '';
  mostrarAviso(`Vendido: ${productosCache[sku]?.nombre || sku}${extra}`, VENDIDO_ESPERA_MS, () => {
    if (ventaPendiente?.item.sku !== sku) return;
    clearTimeout(ventaPendiente.timer);
    const venta = ventaPendiente;
    ventaPendiente = null;
    reponerVendido(venta);
    mostrarAviso('Listo, el producto sigue en el catálogo', 2500);
  });
}

async function confirmarVenta() {
  const venta = ventaPendiente;
  if (!venta) return;
  ventaPendiente = null;
  clearTimeout(venta.timer);
  const { sku } = venta.item;
  try {
    const r = await fetch(`/api/skus/${sku}`, { method: 'DELETE', keepalive: true });
    if (!r.ok) throw new Error();
  } catch {
    reponerVendido(venta);
    mostrarAviso('No se pudo eliminar el producto. Prueba de nuevo.', 5000);
    return;
  }
  delete productosCache[sku];
  delete stockCache[sku];
  if (todoItems.some(i => i.sku === sku)) {
    todoItems = todoItems.filter(i => i.sku !== sku);
    renderTodo();
    fetch(`/api/todo/${sku}`, { method: 'DELETE' }).catch(() => {});
  }
}
window.addEventListener('pagehide', confirmarVenta);

function mostrarMsg(msg, tipo) {
  msgAgregar.textContent = msg;
  msgAgregar.className   = 'msg ' + tipo;
  if (tipo === 'ok') setTimeout(() => { msgAgregar.textContent = ''; }, 3000);
}

// ══════════════════════════════════════════
// TODO
// ══════════════════════════════════════════

async function toggleTodo(sku) {
  ultimaFirmaTodo = null;
  const idx = todoItems.findIndex(item => item.sku === sku);
  if (idx !== -1) {
    todoItems.splice(idx, 1);
    renderTodo();
    renderGrid();
    await fetch(`/api/todo/${sku}`, { method: 'DELETE' });
  } else {
    abrirSizeModal(sku);
  }
}

async function limpiarTodo() {
  ultimaFirmaTodo = null;
  todoItems = [];
  renderTodo();
  renderGrid();
  await fetch('/api/todo/clear', { method: 'POST' });
}

function renderTodo() {
  const count = todoItems.length;

  todoBadge.textContent = count;
  todoBadge.classList.toggle('zero', count === 0);
  todoEmptyState.style.display = count === 0 ? 'block' : 'none';
  todoModalEmpty.style.display = count === 0 ? 'block' : 'none';
  todoClearModal.style.display = count === 0 ? 'none'  : 'block';

  actualizarFab();

  const grupos = {};
  for (const item of todoItems) {
    const categoria = skusGuardados.find(s => s.sku === item.sku)?.tipo || 'Otros';
    (grupos[categoria] ||= []).push(item);
  }

  const itemHTML = ({ sku, size, quantity, cambios }) => {
    const prod  = productosCache[sku];
    const datos = skusGuardados.find(s => s.sku === sku);
    const alias = datos?.alias || '';

    const thumb = prod?.imagen
      ? `<img class="todo-thumb" src="${prod.imagen}" alt="" />`
      : `<div class="todo-thumb-placeholder">📦</div>`;

    const nombre = prod?.nombre || alias || sku;
    const fmt    = n => n ? `$${Number(n).toLocaleString('es-CL')}` : null;
    const precio = prod?.precioOferta
      ? fmt(prod.precioOferta)
      : (prod?.precio ? fmt(prod.precio) : '—');

    const fechaCambio = cambios?.length ? new Date(cambios[cambios.length - 1].fecha) : null;
    const cambiosHTML = cambios?.length
      ? `<div class="todo-cambios">
          ${cambios.map(c => `<span class="todo-cambio-linea">${c.texto}</span>`).join('')}
          ${fechaCambio ? `<span class="todo-cambio-fecha">${fechaCambio.toLocaleDateString('es-CL')}</span>` : ''}
        </div>`
      : '';

    return `
      <li class="todo-item">
        ${thumb}
        <div class="todo-info">
          <span class="todo-nombre" title="${nombre}">${nombre}</span>
          <span class="todo-sku">SKU: ${sku}</span>
          <span class="todo-precio">${precio}</span>
          <span class="todo-size">${size} × ${quantity}</span>
          ${cambiosHTML}
        </div>
        <button class="todo-remove" data-sku="${sku}" title="Quitar">✕</button>
      </li>`;
  };

  const itemsHTML = Object.keys(grupos).sort((a, b) => a.localeCompare(b, 'es')).map(categoria =>
    `<li class="todo-categoria">${categoria}</li>${grupos[categoria].map(itemHTML).join('')}`
  ).join('');

  todoList.innerHTML      = itemsHTML;
  todoListModal.innerHTML = itemsHTML;

  document.querySelectorAll('.todo-remove').forEach(btn => {
    btn.addEventListener('click', () => toggleTodo(btn.dataset.sku));
  });
}

function actualizarFab() {
  todoFabCount.textContent = todoItems.length;
  const navN = document.getElementById('navCambiosN');
  navN.textContent = todoItems.length;
  navN.hidden = !todoItems.length;
  document.getElementById('btnCambios').hidden = !todoItems.length;
  if (categoriaActiva) todoFab.style.display = 'flex';
  todoFab.classList.toggle('has-items', todoItems.length > 0);
}

// ══════════════════════════════════════════
// MODAL TAMAÑO / CANTIDAD
// ══════════════════════════════════════════

function abrirSizeModal(sku) {
  sizeSkuPending = sku;
  const prod  = productosCache[sku];
  const datos = skusGuardados.find(s => s.sku === sku);
  const nombre = prod?.nombre || datos?.alias || `SKU ${sku}`;
  document.getElementById('sizeTitulo').textContent =
    nombre.length > 40 ? nombre.slice(0, 40) + '…' : nombre;
  document.getElementById('sizeStep1').style.display = 'block';
  document.getElementById('sizeStep2').style.display = 'none';
  document.getElementById('sizeStep2').dataset.size  = '';
  document.getElementById('qtyInput').value          = 1;
  document.getElementById('sizeOverlay').classList.add('open');
}

document.querySelectorAll('.size-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('sizeStep2').dataset.size        = btn.dataset.size;
    document.getElementById('sizeSelectedLabel').textContent = btn.dataset.size;
    document.getElementById('sizeStep1').style.display       = 'none';
    document.getElementById('sizeStep2').style.display       = 'block';
  });
});

document.getElementById('qtyMinus').addEventListener('click', () => {
  const input = document.getElementById('qtyInput');
  if (parseInt(input.value) > 1) input.value = parseInt(input.value) - 1;
});

document.getElementById('qtyPlus').addEventListener('click', () => {
  const input = document.getElementById('qtyInput');
  input.value = parseInt(input.value) + 1;
});

document.getElementById('sizeConfirm').addEventListener('click', async () => {
  const size     = document.getElementById('sizeStep2').dataset.size;
  const quantity = parseInt(document.getElementById('qtyInput').value) || 1;
  if (!size) return;
  const sku = sizeSkuPending;
  todoItems.push({ sku, size, quantity, cambios: [] });
  renderTodo();
  renderGrid();
  document.getElementById('sizeOverlay').classList.remove('open');
  await fetch('/api/todo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sku, size, quantity }),
  });
});

document.getElementById('sizeClose').addEventListener('click', () => {
  document.getElementById('sizeOverlay').classList.remove('open');
});

document.getElementById('sizeOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('sizeOverlay'))
    document.getElementById('sizeOverlay').classList.remove('open');
});

// ══════════════════════════════════════════
// BÚSQUEDA GLOBAL
// ══════════════════════════════════════════

const btnSearchGlobal = document.getElementById('btnSearchGlobal');
const searchOverlay   = document.getElementById('searchOverlay');
const searchInput     = document.getElementById('searchInput');
const searchClose     = document.getElementById('searchClose');
const searchBody      = document.getElementById('searchBody');

// Si el HTML cacheado por el SW no tiene el modal (versión vieja), no inicializar
// para evitar TypeError que rompe el script completo.
const searchDisponible = btnSearchGlobal && searchOverlay && searchInput && searchClose && searchBody;

let searchDebounce = null;

if (searchDisponible) {

  btnSearchGlobal.addEventListener('click', () => {
    searchOverlay.classList.add('open');
    searchInput.value = '';
    searchBody.innerHTML = '<p class="search-hint">Escribí al menos 2 caracteres</p>';
    setTimeout(() => searchInput.focus(), 80);
  });

  searchClose.addEventListener('click', cerrarBusqueda);
  searchOverlay.addEventListener('click', e => { if (e.target === searchOverlay) cerrarBusqueda(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarBusqueda(); });

  searchInput.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    const q = searchInput.value.trim();
    if (q.length < 2) {
      searchBody.innerHTML = '<p class="search-hint">Escribí al menos 2 caracteres</p>';
      return;
    }
    searchBody.innerHTML = '<p class="search-loading">Buscando…</p>';
    searchDebounce = setTimeout(() => buscarProductos(q), 280);
  });

}

function cerrarBusqueda() {
  if (searchOverlay) searchOverlay.classList.remove('open');
}

async function buscarProductos(q) {
  let resultados;
  try {
    const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    resultados = await r.json();
  } catch {
    if (searchBody) searchBody.innerHTML = '<p class="search-empty">Error al buscar</p>';
    return;
  }

  if (!Array.isArray(resultados) || !resultados.length) {
    const esc = q.replace(/</g, '&lt;');
    searchBody.innerHTML = `<p class="search-empty">Sin resultados para "<strong>${esc}</strong>"</p>`;
    return;
  }

  // Inyectar en caché para que tarjeta() lea los datos correctamente
  for (const p of resultados) {
    productosCache[p.sku] = p;
    if (p.stock !== undefined) stockCache[p.sku] = { stock: p.stock };
  }

  searchBody.innerHTML = resultados.map(p => {
    // Reusar tarjeta() para mostrar exactamente la misma info que en el grid
    const cardHtml = tarjeta({ sku: p.sku, alias: p.alias });
    // Insertar badge de categoría antes del nombre
    return cardHtml.replace(
      '<span class="card-nombre"',
      `<span class="search-result-cat" style="margin-bottom:4px">${esc(tipoDeSku(p.sku))}</span><span class="card-nombre"`
    );
  }).join('');

  // Ocultar botón eliminar (no corresponde en el contexto de búsqueda)
  searchBody.querySelectorAll('.btn-delete').forEach(btn => btn.style.display = 'none');

  searchBody.querySelectorAll('.btn-cuotas').forEach(btn => {
    btn.addEventListener('click', () => abrirCuotasModal(btn.dataset.sku));
  });

  searchBody.querySelectorAll('.btn-simular').forEach(btn => {
    btn.addEventListener('click', () => { cerrarBusqueda(); simularDesdeProducto(btn.dataset.sku); });
  });
  enlazarCuponesClickeables(searchBody);

  // Botón cambiar funciona igual que en el grid
  searchBody.querySelectorAll('.btn-cambiar').forEach(btn => {
    btn.addEventListener('click', () => toggleTodo(btn.dataset.sku));
  });
  searchBody.querySelectorAll('.btn-vendido').forEach(btn => {
    btn.addEventListener('click', () => {
      marcarVendido(btn.dataset.sku);
      btn.closest('.card').remove();
    });
  });

  // Click en cualquier parte de la card (excepto botones/links) → ir a categoría
  searchBody.querySelectorAll('.card').forEach((el, i) => {
    const cat = tipoDeSku(resultados[i]?.sku);
    el.style.cursor = 'pointer';
    el.addEventListener('click', e => {
      if (e.target.closest('.btn-cambiar') || e.target.closest('.btn-vendido') || e.target.closest('.card-link') || e.target.closest('.btn-cuotas') || e.target.closest('.btn-simular') || e.target.closest('.card-cupon-click')) return;
      cerrarBusqueda();
      abrirCategoria(cat, CUADROS[cat] ? skusGuardados.find(s => s.sku === resultados[i].sku)?.detalle : null);
    });
  });
}

// ── Modal ToDo ──
todoFab.addEventListener('click', () => todoOverlay.classList.add('open'));
todoModalClose.addEventListener('click', () => todoOverlay.classList.remove('open'));
todoOverlay.addEventListener('click', e => {
  if (e.target === todoOverlay) todoOverlay.classList.remove('open');
});

todoClear.addEventListener('click', () => {
  if (todoItems.length === 0) return;
  if (confirm('¿Limpiar toda la lista?')) limpiarTodo();
});
todoClearModal.addEventListener('click', () => {
  if (confirm('¿Limpiar toda la lista?')) {
    limpiarTodo();
    todoOverlay.classList.remove('open');
  }
});

// ══════════════════════════════════════════
// CALCULADORA DE CUOTAS
// ══════════════════════════════════════════

// Cuotas sin interés estándar en Falabella Chile por banco/tarjeta.
// CMR se toma del dato scrapeado del producto (el más preciso).
// Las de otros bancos corresponden a la oferta base habitual y pueden
// variar según promociones vigentes — verificar en www.falabella.com.
// cuotas = cuotas sin interés estándar en Falabella (CMR viene del producto)
// cae    = CAE referencial del banco (% anual) — puede variar; editable en el modal
const BANCOS_CUOTAS = [
  { banco: 'Banco de Chile',  variante: 'Visa / Mastercard',        cuotas: 3,  cae: 29 },
  { banco: 'BCI',             variante: 'Crédito',                  cuotas: 6,  cae: 27 },
  { banco: 'Santander',       variante: 'Mastercard / Visa',        cuotas: 3,  cae: 32 },
  { banco: 'Banco Estado',    variante: 'Mastercard / CuentaRUT',   cuotas: 3,  cae: 24 },
  { banco: 'Scotiabank',      variante: 'Visa / Mastercard',        cuotas: 3,  cae: 31 },
  { banco: 'Itaú',            variante: 'Crédito',                  cuotas: 3,  cae: 30 },
  { banco: 'BICE',            variante: 'Visa',                     cuotas: 3,  cae: 26 },
  { banco: 'Security',        variante: 'Mastercard',               cuotas: 3,  cae: 28 },
  { banco: 'Coopeuch',        variante: 'Visa Crédito',             cuotas: 3,  cae: 22 },
];

// Fórmula de cuota con interés (amortización francesa)
function calcCuotaConInteres(precio, n, caeAnual) {
  if (caeAnual === 0) return { cuota: Math.ceil(precio / n), total: precio, interes: 0 };
  const r = Math.pow(1 + caeAnual / 100, 1 / 12) - 1;
  const cuota = Math.ceil(precio * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1));
  const total = cuota * n;
  return { cuota, total, interes: total - precio };
}

const cuotasOverlay = document.getElementById('cuotasOverlay');
const cuotasBody    = document.getElementById('cuotasBody');
const cuotasClose   = document.getElementById('cuotasClose');

let cuotasSkuActual = null;
let cuotasPrecioActual = 0;

function abrirCuotasModal(sku) {
  cuotasSkuActual = sku;
  const prod = productosCache[sku];
  if (!prod || prod.error) return;

  // Determinar precios disponibles
  const precios = [];
  if (prod.precioCMR)    precios.push({ label: 'CMR',    valor: prod.precioCMR,    tipo: 'cmr'    });
  if (prod.precioOferta) precios.push({ label: 'Oferta', valor: prod.precioOferta, tipo: 'oferta' });
  if (prod.precio)       precios.push({ label: 'Normal', valor: prod.precio,       tipo: 'normal' });
  if (!precios.length)   return;

  cuotasPrecioActual = precios[0].valor;
  renderCuotasBody(prod, precios, precios[0]);
  cuotasOverlay.classList.add('open');
}

// precioObj = { label, valor, tipo: 'cmr'|'oferta'|'normal' }
// modo: 'sin' | 'con'
function renderCuotasBody(prod, precios, precioObj, bancoSeleccionado = null, modo = 'sin') {
  const fmt   = n => `$${Number(Math.round(n)).toLocaleString('es-CL')}`;
  const fmtSI = (total, n) => fmt(Math.ceil(total / n));
  const precioBase = precioObj.valor;
  const esCMR      = precioObj.tipo === 'cmr';

  // Tabs de precio
  const tabsHTML = precios.map(p =>
    `<button class="cuotas-precio-tab${p.valor === precioBase ? ' active' : ''}" data-tipo="${p.tipo}" data-valor="${p.valor}">
      ${p.label}: ${fmt(p.valor)}
    </button>`
  ).join('');

  const cmrCuotas = prod.cuotasSinInteres;
  const bancoCMR  = { banco: 'CMR Falabella', variante: 'Tarjeta CMR', cuotas: cmrCuotas || 1, cae: 32, esCmr: true };
  const bancosOtros = BANCOS_CUOTAS.map(b => ({ ...b, esCmr: false }));

  // ── PRECIO CMR → solo muestra CMR ──
  if (esCMR) {
    const cuotas = cmrCuotas || '—';
    const cuotaHTML = cmrCuotas
      ? `<div class="cuotas-resultado-cifra">${fmtSI(precioBase, cmrCuotas)}<span class="cuotas-resultado-mes">/mes</span></div>
         <div class="cuotas-resultado-detalle">${cmrCuotas} cuotas sin interés · total ${fmt(precioBase)}</div>`
      : `<div class="cuotas-resultado-cifra" style="font-size:1.2rem;color:var(--texto-suave)">Sin info de cuotas CMR</div>`;

    cuotasBody.innerHTML = `
      <div class="cuotas-producto">
        <p class="cuotas-producto-nombre">${prod.nombre}</p>
        <div class="cuotas-precio-tabs">${tabsHTML}</div>
      </div>
      <div class="cuotas-resultado">
        <div class="cuotas-resultado-banco">CMR Falabella <span class="cuotas-resultado-variante">Tarjeta CMR</span></div>
        ${cuotaHTML}
      </div>
      <p class="cuotas-aviso" style="margin-top:8px">
        ✅ Este precio es exclusivo de la tarjeta CMR Falabella.
        ${cmrCuotas ? `Dato de cuotas sin interés obtenido directamente de falabella.com.` : 'Consultar cuotas en caja.'}
      </p>`;

    cuotasBody.querySelectorAll('.cuotas-precio-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const p = precios.find(x => x.tipo === tab.dataset.tipo);
        if (p) renderCuotasBody(prod, precios, p, null, 'sin');
      });
    });
    return;
  }

  // ── PRECIO OFERTA / NORMAL → todos los otros bancos ──
  if (!bancoSeleccionado) bancoSeleccionado = bancosOtros[0];

  const toggleHTML = `
    <div class="cuotas-modo-toggle">
      <button class="cuotas-modo-btn${modo === 'sin' ? ' active' : ''}" data-modo="sin">Sin interés</button>
      <button class="cuotas-modo-btn${modo === 'con' ? ' active' : ''}" data-modo="con">Con interés</button>
    </div>`;

  let contenidoHTML = '';

  if (modo === 'sin') {
    const resultadoHTML = `
      <div class="cuotas-resultado">
        <div class="cuotas-resultado-banco">${bancoSeleccionado.banco} <span class="cuotas-resultado-variante">${bancoSeleccionado.variante}</span></div>
        <div class="cuotas-resultado-cifra">${fmtSI(precioBase, bancoSeleccionado.cuotas)}<span class="cuotas-resultado-mes">/mes</span></div>
        <div class="cuotas-resultado-detalle">${bancoSeleccionado.cuotas} cuotas sin interés · total ${fmt(precioBase)}</div>
      </div>`;

    const filasHTML = bancosOtros.map(b => {
      const sel = b.banco === bancoSeleccionado.banco;
      return `
        <tr class="cuotas-fila${sel ? ' selected' : ''}" data-banco="${b.banco}" style="cursor:pointer">
          <td><span class="cuotas-banco-nombre">${b.banco}</span><span class="cuotas-banco-variante">${b.variante}</span></td>
          <td><span class="cuotas-badge">${b.cuotas} cuotas</span></td>
          <td><span class="cuotas-monto">${fmtSI(precioBase, b.cuotas)}</span><span class="cuotas-monto-sub">/mes</span></td>
        </tr>`;
    }).join('');

    contenidoHTML = `
      ${resultadoHTML}
      <div class="cuotas-tabla-wrap">
        <p class="cuotas-tabla-titulo">Seleccioná banco / tarjeta</p>
        <table class="cuotas-tabla">
          <thead><tr><th>Banco / Tarjeta</th><th>Cuotas CSI</th><th>Monto/mes</th></tr></thead>
          <tbody>${filasHTML}</tbody>
        </table>
      </div>
      <p class="cuotas-aviso">✅ Sin interés: el cliente paga exactamente el precio indicado. Cuotas base habituales — verificar promociones vigentes en caja.</p>`;

  } else {
    const calcResult = calcCuotaConInteres(precioBase, bancoSeleccionado.cuotas, bancoSeleccionado.cae);
    const opcionesBanco = bancosOtros.map(b =>
      `<option value="${b.banco}"${b.banco === bancoSeleccionado.banco ? ' selected' : ''}>${b.banco}</option>`
    ).join('');
    const opcionesCuotas = [2,3,6,9,12,18,24,36,48].map(n =>
      `<option value="${n}"${n === bancoSeleccionado.cuotas ? ' selected' : ''}>${n} cuotas</option>`
    ).join('');

    contenidoHTML = `
      <div class="cuotas-resultado">
        <div class="cuotas-resultado-banco">${bancoSeleccionado.banco} <span class="cuotas-resultado-variante">${bancoSeleccionado.variante}</span></div>
        <div class="cuotas-resultado-cifra">${fmt(calcResult.cuota)}<span class="cuotas-resultado-mes">/mes</span></div>
        <div class="cuotas-resultado-detalle">${bancoSeleccionado.cuotas} cuotas · total ${fmt(calcResult.total)} <span class="cuotas-interes-badge">+${fmt(calcResult.interes)} intereses</span></div>
      </div>
      <div class="cuotas-tabla-wrap">
        <p class="cuotas-tabla-titulo">Configurar cálculo</p>
        <div class="cuotas-con-form">
          <div class="cuotas-con-row"><label class="cuotas-con-label">Banco / Tarjeta</label><select class="cuotas-calc-select" id="cuotasConBanco">${opcionesBanco}</select></div>
          <div class="cuotas-con-row"><label class="cuotas-con-label">Cuotas</label><select class="cuotas-calc-select" id="cuotasConN">${opcionesCuotas}</select></div>
          <div class="cuotas-con-row"><label class="cuotas-con-label">CAE anual %</label><input class="cuotas-calc-select" id="cuotasConCae" type="number" min="0" max="200" step="0.5" value="${bancoSeleccionado.cae}" style="width:90px" /></div>
        </div>
        <table class="cuotas-tabla" style="margin-top:10px">
          <thead><tr><th>Detalle</th><th style="text-align:right">Valor</th></tr></thead>
          <tbody>
            <tr id="cuotasConTrCuota"><td>Cuota mensual</td><td style="text-align:right"><span class="cuotas-monto">${fmt(calcResult.cuota)}</span></td></tr>
            <tr id="cuotasConTrTotal"><td>Total a pagar</td><td style="text-align:right"><span class="cuotas-monto">${fmt(calcResult.total)}</span></td></tr>
            <tr id="cuotasConTrInteres"><td>Total intereses</td><td style="text-align:right"><span class="cuotas-monto" style="color:var(--rojo)">${fmt(calcResult.interes)}</span></td></tr>
            <tr id="cuotasConTrCae"><td>CAE aplicado</td><td style="text-align:right"><span class="cuotas-banco-variante">${bancoSeleccionado.cae}% anual</span></td></tr>
          </tbody>
        </table>
      </div>
      <p class="cuotas-aviso">⚠️ CAE referencial — verificar tasa exacta con el banco. Cálculo usa amortización francesa (cuota constante).</p>`;
  }

  cuotasBody.innerHTML = `
    <div class="cuotas-producto">
      <p class="cuotas-producto-nombre">${prod.nombre}</p>
      <div class="cuotas-precio-tabs">${tabsHTML}</div>
    </div>
    ${toggleHTML}
    ${contenidoHTML}`;

  // Tabs de precio
  cuotasBody.querySelectorAll('.cuotas-precio-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const p = precios.find(x => x.tipo === tab.dataset.tipo);
      if (p) renderCuotasBody(prod, precios, p, bancoSeleccionado, modo);
    });
  });

  // Toggle sin/con
  cuotasBody.querySelectorAll('.cuotas-modo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      renderCuotasBody(prod, precios, precioObj, bancoSeleccionado, btn.dataset.modo);
    });
  });

  if (modo === 'sin') {
    cuotasBody.querySelectorAll('.cuotas-fila').forEach(fila => {
      fila.addEventListener('click', () => {
        const banco = bancosOtros.find(b => b.banco === fila.dataset.banco);
        if (banco) renderCuotasBody(prod, precios, precioObj, banco, 'sin');
      });
    });
  } else {
    const actualizarConInteres = () => {
      const bancoBuscado = document.getElementById('cuotasConBanco').value;
      const nCuotas  = parseInt(document.getElementById('cuotasConN').value);
      const caeInput = parseFloat(document.getElementById('cuotasConCae').value) || 0;
      const bancoObj = bancosOtros.find(b => b.banco === bancoBuscado) || bancoSeleccionado;
      const r = calcCuotaConInteres(precioBase, nCuotas, caeInput);
      document.getElementById('cuotasConTrCuota').querySelector('.cuotas-monto').textContent  = fmt(r.cuota);
      document.getElementById('cuotasConTrTotal').querySelector('.cuotas-monto').textContent   = fmt(r.total);
      document.getElementById('cuotasConTrInteres').querySelector('.cuotas-monto').textContent = fmt(r.interes);
      document.getElementById('cuotasConTrCae').querySelector('.cuotas-banco-variante').textContent = caeInput + '% anual';
      cuotasBody.querySelector('.cuotas-resultado-banco').innerHTML =
        `${bancoObj.banco} <span class="cuotas-resultado-variante">${bancoObj.variante}</span>`;
      cuotasBody.querySelector('.cuotas-resultado-cifra').innerHTML =
        `${fmt(r.cuota)}<span class="cuotas-resultado-mes">/mes</span>`;
      cuotasBody.querySelector('.cuotas-resultado-detalle').innerHTML =
        `${nCuotas} cuotas · total ${fmt(r.total)} <span class="cuotas-interes-badge">+${fmt(r.interes)} intereses</span>`;
    };
    document.getElementById('cuotasConBanco').addEventListener('change', () => {
      const bancoObj = bancosOtros.find(b => b.banco === document.getElementById('cuotasConBanco').value);
      if (bancoObj) document.getElementById('cuotasConCae').value = bancoObj.cae;
      actualizarConInteres();
    });
    document.getElementById('cuotasConN').addEventListener('change', actualizarConInteres);
    document.getElementById('cuotasConCae').addEventListener('input', actualizarConInteres);
  }
}

cuotasClose.addEventListener('click', () => cuotasOverlay.classList.remove('open'));
cuotasOverlay.addEventListener('click', e => {
  if (e.target === cuotasOverlay) cuotasOverlay.classList.remove('open');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') cuotasOverlay.classList.remove('open');
});


// ══════════════════════════════════════════
// ACTUALIZAR PRECIOS (↻ del encabezado y "Actualizar" de cada tipo)
// ══════════════════════════════════════════
// Una sola ventana con tres pasos: preguntar, mostrar el avance y el resultado.
// El trabajo corre en segundo plano: cerrarla no lo detiene.

const actOverlay = document.getElementById('actOverlay');
const actCuerpo  = document.getElementById('actCuerpo');
const btnEstado  = document.getElementById('btnEstado');
const numero     = n => Number(n || 0).toLocaleString('es-CL');
const minutosTxt = min => (min < 1 ? 'menos de 1 minuto' : `unos ${Math.round(min)} minuto${Math.round(min) === 1 ? '' : 's'}`);

let estadoRefreshTimer = null;
let ultimoEstado  = null;  // última respuesta de /api/estado
let seguimiento   = null;  // corrida que se está mirando: { alcance, solicitudId, previoId, vista }
let actPaso       = null;  // 'preguntar' | 'avance' | 'listo'

const leerEstado = async () => {
  const r = await fetch('/api/estado');
  if (!r.ok) throw new Error('No se pudo consultar el estado');
  ultimoEstado = await r.json();
  return ultimoEstado;
};

// Encabezado: ↻ gira si hay una corrida y muestra un punto si la última falló.
async function cargarEstadoRefresh() {
  clearTimeout(estadoRefreshTimer);
  let corriendo = false;
  try {
    const e = await leerEstado();
    corriendo = !!(e.enCurso || e.totalEnCola);
    btnEstado.classList.toggle('girando', corriendo);
    document.getElementById('estadoPunto').hidden = corriendo || !e.ultimoCompleto || ['ok', 'en_curso'].includes(e.ultimoCompleto.estado);
  } catch { /* se reintenta */ }
  estadoRefreshTimer = setTimeout(cargarEstadoRefresh, corriendo ? 10000 : 60000);
}

btnEstado.addEventListener('click', () => abrirActualizar(null));
document.getElementById('actCerrar').addEventListener('click', () => cerrarHoja(actOverlay));
actOverlay.addEventListener('click', e => { if (e.target === actOverlay) cerrarHoja(actOverlay); });

// alcance: null = todos los productos; si no, el nombre del tipo.
async function abrirActualizar(alcance) {
  actOverlay.classList.add('open');
  if (seguimiento) return; // ya hay una en curso: la ventana la sigue mostrando
  actPaso = null;
  actCuerpo.innerHTML = '<p class="act-texto">Consultando…</p>';
  try { await leerEstado(); } catch (e) { return pintarError(e.message); }
  if (ultimoEstado.enCurso || ultimoEstado.totalEnCola) {
    // La empezó otra persona o la programada: se muestra esa.
    seguimiento = { alcance: ultimoEstado.enCurso?.detalle || null, vista: !!ultimoEstado.enCurso };
    seguir();
    return;
  }
  pintarPregunta(alcance);
}

function pintarPregunta(alcance) {
  actPaso = 'preguntar';
  const total = alcance ? skusDe(alcance).length : skusGuardados.length;
  const u = ultimoEstado?.ultimoCompleto;
  let estimado = '';
  if (u?.terminadoEn && u.ok) {
    const porSku = (new Date(u.terminadoEn) - new Date(u.iniciadoEn)) / 60000 / u.total;
    estimado = `Demora ${minutosTxt(porSku * total)}. `;
  }
  const avisos = [];
  if (ultimoEstado?.remoto && !ultimoEstado.remoto.activo && ultimoEstado.remoto.ultimoLatido) avisos.push('El teléfono que lee los precios está desconectado: la actualización puede fallar.');
  if (!alcance && u && !['ok', 'en_curso'].includes(u.estado)) avisos.push(`La última quedó a medias: ${numero(u.ok)} de ${numero(u.total)} SKU.`);
  const ultima = !alcance && u?.terminadoEn ? `<p class="act-nota">Última completa: ${formatRelativo(new Date(u.terminadoEn))}, ${numero(u.ok)} de ${numero(u.total)} SKU.</p>` : '';
  actCuerpo.innerHTML = `
    <h2 class="act-titulo" id="actTitulo">¿Seguro que quieres actualizar?</h2>
    <div class="act-cifra"><strong>${numero(total)}</strong><span>SKU · ${esc(alcance || 'Todos los productos')}</span></div>
    <p class="act-texto">Se van a leer de nuevo los precios y el stock. ${estimado}Puedes seguir usando la página mientras tanto.</p>
    ${avisos.map(a => `<p class="act-aviso">${esc(a)}</p>`).join('')}
    ${ultima}
    <div class="act-botones">
      <button type="button" class="btn-secondary" id="actNo">Cancelar</button>
      <button type="button" class="btn-primary" id="actSi"${total ? '' : ' disabled'}>Sí, actualizar</button>
    </div>`;
  document.getElementById('actNo').addEventListener('click', () => cerrarHoja(actOverlay));
  document.getElementById('actSi').addEventListener('click', e => { e.target.disabled = true; iniciarActualizacion(alcance, total); });
}

async function iniciarActualizacion(alcance, total) {
  try {
    let r;
    if (alcance) {
      r = await fetch('/api/solicitar-refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoria: baseDe(alcance).categoria, tipo: alcance }),
      });
    } else {
      r = await fetch('/api/refresh-total', { method: 'POST' });
    }
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'No se pudo iniciar');
    seguimiento = { alcance, total, solicitudId: data.id || null, previoId: ultimoEstado?.ultimoCompleto?.id ?? null, vista: false };
  } catch (e) {
    return pintarError(e.message);
  }
  pintarAvance({ enCola: true, total });
  seguir();
}

// Consulta el avance hasta que termina, con la ventana abierta o cerrada.
async function seguir() {
  const s = seguimiento;
  btnRefreshAll.disabled = false;
  btnEstado.classList.add('girando');
  while (seguimiento === s) {
    let fin = null;
    try { fin = s.solicitudId ? await consultarSolicitud(s) : await consultarCorrida(s); } catch { /* sin red: se reintenta */ }
    if (fin) { terminar(s, fin); return; }
    await new Promise(res => setTimeout(res, 2500));
  }
}

// "Actualizar" de un tipo.
async function consultarSolicitud(s) {
  const r = await fetch(`/api/solicitar-refresh/${s.solicitudId}`);
  if (!r.ok) throw new Error();
  const e = await r.json();
  if (e.procesado) {
    const ultimo = (await leerEstado().catch(() => null))?.ultimo;
    return { ok: e.ok || 0, fail: e.fail || 0, cambios: ultimo?.detalle === s.alcance ? ultimo.cambios : 0 };
  }
  if (e.avance) pintarAvance(e.avance);
  else pintarAvance({ enCola: true, total: s.total, esperando: e.esperandoA });
  return null;
}

// Actualización completa, o una que empezó otra persona.
async function consultarCorrida(s) {
  const e = await leerEstado();
  if (e.enCurso) { s.vista = true; pintarAvance(e.enCurso); return null; }
  if (e.totalEnCola) { pintarAvance({ enCola: true, total: s.total }); return null; }
  if (s.vista) return e.ultimo || { ok: 0, fail: 0 };
  if (s.previoId === undefined) return e.ultimo || { ok: 0, fail: 0 }; // ajena: terminó antes de poder verla
  if (e.ultimoCompleto && e.ultimoCompleto.id !== s.previoId) return e.ultimoCompleto;
  return null;
}

function pintarAvance({ enCola, hechos = 0, total = 0, ok = 0, fail = 0, cambios, iniciadoEn, esperando }) {
  const pct = total && !enCola ? Math.min(100, Math.floor(hechos / total * 100)) : 0;
  btnRefreshAll.textContent = enCola ? '↻ En cola…' : `↻ ${numero(hechos)} de ${numero(total)}`;
  if (actPaso !== 'avance') {
    actPaso = 'avance';
    actCuerpo.innerHTML = `
      <h2 class="act-titulo" id="actTitulo">Actualizando precios</h2>
      <p class="act-nota">${esc(seguimiento?.alcance || 'Todos los productos')}</p>
      <div class="act-cifra"><strong id="actVan">0</strong><span id="actDe"></span></div>
      <div class="act-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div id="actRelleno"></div></div>
      <p class="act-texto" id="actDetalle" aria-live="polite"></p>
      <p class="act-nota">Puedes cerrar esta ventana: la actualización sigue sola.</p>
      <div class="act-botones"><button type="button" class="btn-secondary" id="actOcultar">Seguir en segundo plano</button></div>`;
    document.getElementById('actOcultar').addEventListener('click', () => cerrarHoja(actOverlay));
  }
  document.getElementById('actVan').textContent = numero(hechos);
  document.getElementById('actDe').textContent = `de ${numero(total)} SKU${enCola ? '' : ` · ${pct}%`}`;
  const relleno = document.getElementById('actRelleno');
  relleno.style.width = `${pct}%`;
  relleno.parentElement.classList.toggle('en-cola', !!enCola);
  relleno.parentElement.setAttribute('aria-valuenow', pct);
  let txt;
  if (esperando) txt = `En espera: primero termina otra actualización (${numero(esperando.hechos)} de ${numero(esperando.total)}).`;
  else if (enCola) txt = 'Empezando…';
  else {
    const partes = [`${numero(ok || hechos - fail)} actualizados`];
    if (cambios) partes.push(`${numero(cambios)} con cambio de precio`);
    if (fail) partes.push(`${numero(fail)} sin respuesta`);
    txt = partes.join(' · ') + '.';
    const min = iniciadoEn ? (Date.now() - new Date(iniciadoEn)) / 60000 : 0;
    if (hechos >= 20 && min > 0.3) txt += ` Falta${min / hechos * (total - hechos) >= 1.5 ? 'n' : ''} ${minutosTxt(min / hechos * (total - hechos))}.`;
  }
  document.getElementById('actDetalle').textContent = txt;
}

async function terminar(s, { ok = 0, fail = 0, cambios = 0, estado }) {
  seguimiento = null;
  actPaso = 'listo';
  const total = ok + fail;
  const bien = ok > 0 && !['bloqueado', 'interrumpido', 'error'].includes(estado);
  const titulo = bien ? 'Precios actualizados' : ok ? 'Quedó a medias' : 'Falabella no respondió';
  btnRefreshAll.textContent = bien ? '✓ Listo' : '⚠️ Revisar';
  setTimeout(() => { if (!seguimiento) btnRefreshAll.textContent = '↻ Actualizar precios'; }, 4000);
  actCuerpo.innerHTML = `
    <h2 class="act-titulo" id="actTitulo">${titulo}</h2>
    <p class="act-nota">${esc(s.alcance || 'Todos los productos')}</p>
    <div class="act-cifra"><strong>${numero(ok)}</strong><span>de ${numero(total)} SKU actualizados</span></div>
    <p class="act-texto">${cambios ? `${numero(cambios)} con cambio de precio. ` : bien ? 'Ningún precio cambió. ' : ''}${fail ? `${numero(fail)} sin respuesta: conservan el último precio guardado.` : ''}</p>
    <div class="act-botones"><button type="button" class="btn-primary" id="actFin">Listo</button></div>`;
  document.getElementById('actFin').addEventListener('click', () => cerrarHoja(actOverlay));
  cargarEstadoRefresh();
  cargarTodo();
  if (categoriaActiva && categoriaActiva !== CAT_CONNECT) recargarCategoria(categoriaActiva);
}

function pintarError(msg) {
  actPaso = 'listo';
  actCuerpo.innerHTML = `
    <h2 class="act-titulo" id="actTitulo">No se pudo actualizar</h2>
    <p class="act-texto">${esc(msg)}. Revisa la conexión y prueba de nuevo.</p>
    <div class="act-botones"><button type="button" class="btn-secondary" id="actFin">Cerrar</button></div>`;
  document.getElementById('actFin').addEventListener('click', () => cerrarHoja(actOverlay));
}

// ══════════════════════════════════════════
// CUPONES DE DESCUENTO
// ══════════════════════════════════════════

const btnCupones      = document.getElementById('btnCupones');
const cuponesOverlay  = document.getElementById('cuponesOverlay');
const cuponesLista    = document.getElementById('cuponesLista');
const formCupon       = document.getElementById('formCupon');

// Mismo resguardo que la búsqueda: si el HTML cacheado es viejo, no inicializar.
if (btnCupones && cuponesOverlay && cuponesLista && formCupon) {
  const $ = id => document.getElementById(id);
  const msgCupon = $('msgCupon');

  $('cuponAlcanceCategoria').innerHTML = CATEGORIAS_INTERNAS.map(c => `<option value="${c}">${c}</option>`).join('');

  function actualizarCamposCupon() {
    const alcance = $('cuponAlcance').value;
    $('cuponAlcanceValorLabel').style.display = alcance === 'todos' ? 'none' : '';
    $('cuponAlcanceCategoria').style.display  = alcance === 'categoria' ? '' : 'none';
    $('cuponAlcanceTexto').style.display      = alcance === 'marca' || alcance === 'sku' ? '' : 'none';
    $('cuponAlcanceValorTitulo').textContent  = { categoria: 'Categoría', marca: 'Marca', sku: 'SKUs (separados por coma)' }[alcance] || '';
    $('cuponAlcanceTexto').placeholder        = alcance === 'marca' ? 'Ej: Samsung' : 'Ej: 17461845, 16957308';
    $('cuponTopeLabel').style.visibility      = $('cuponTipo').value === 'porcentaje' ? '' : 'hidden';
    $('cuponValor').placeholder               = $('cuponTipo').value === 'porcentaje' ? '10' : '20.000';
  }
  $('cuponAlcance').addEventListener('change', actualizarCamposCupon);
  $('cuponTipo').addEventListener('change', actualizarCamposCupon);

  function descripcionCupon(c) {
    const partes = [c.tipo === 'porcentaje' ? `${c.valor}% de descuento` : `${fmtPesos(c.valor)} de descuento`];
    if (c.tope)    partes.push(`tope ${fmtPesos(c.tope)}`);
    if (c.minimo)  partes.push(`compra mínima ${fmtPesos(c.minimo)}`);
    if (c.soloCMR) partes.push('solo con CMR');
    const alcance = { todos: 'Todos los productos', categoria: `Categoría ${c.alcanceValor}`, marca: `Marca ${c.alcanceValor}`, sku: `SKU ${c.alcanceValor}` }[c.alcance];
    let vence = '';
    if (c.vence) {
      const [a, m, d] = c.vence.split('-');
      vence = c.vencido ? ` · venció el ${d}/${m}/${a}` : ` · vence el ${d}/${m}/${a}`;
    }
    return `${esc(partes.join(' · '))}<br><span class="cupon-item-alcance">${esc(alcance)}${vence}</span>`;
  }

  // Resultado de la última búsqueda automática en la página de cupones.
  function textoBusqueda(b) {
    if (!b) return 'Los cupones de la página de cupones de Falabella se buscan solos en cada actualización completa de precios. Todavía no se ha hecho ninguna búsqueda.';
    const cuando = formatRelativo(new Date(b.en));
    if (!b.ok) return `⚠️ Última búsqueda automática (${cuando}): no se pudo leer la página de cupones de Falabella.`;
    if (!b.aplicados) return `🤖 Última búsqueda automática (${cuando}): no se encontraron cupones para las marcas de tu catálogo.`;
    return `🤖 Última búsqueda automática (${cuando}): ${b.aplicados} cupón(es) aplicados por marca.`;
  }

  const FUENTES = {
    pagina: '🤖 Página de cupones',
    ficha:  '🏷️ Ficha del producto',
    manual: '✍️ Agregado a mano',
  };

  function alcanceCupon(c, conteo) {
    const n = cant => (cant ? ` · ${cant} producto${cant === 1 ? '' : 's'}` : '');
    if (c.fuente === 'ficha') {
      const nombres = c.ejemplos.map(p => p.nombre || p.sku).join(', ');
      const resto = c.productos - c.ejemplos.length;
      return `${c.productos} producto${c.productos === 1 ? '' : 's'}: ${nombres}${resto > 0 ? ` y ${resto} más` : ''}`;
    }
    switch (c.alcance) {
      case 'todos':     return `${c.general ? 'Todo el sitio (cupón general: puede tener exclusiones)' : 'Todos los productos'}${n(conteo?.total)}`;
      case 'marca':     return `Marca ${c.alcanceValor}${n(conteo?.porMarca?.[String(c.alcanceValor).toUpperCase()])}`;
      case 'categoria': return `Categoría ${c.alcanceValor}${n(conteo?.porCategoria?.[c.alcanceValor])}`;
      case 'sku':       return `SKU ${c.alcanceValor}`;
      default:          return '';
    }
  }

  function itemCupon(c, conteo) {
    const descuento = c.tipo
      ? descripcionCupon(c).split('<br>')[0]
      : esc(c.texto || 'Cupón disponible, sin monto informado');
    let vence = '';
    if (c.vence) {
      const [a, m, d] = c.vence.split('-');
      vence = ` · vence el ${d}/${m}/${a}`;
    }
    const datosCupon = c.fuente === 'ficha' ? `data-cupon-clave="${esc(c.clave || '')}"` : `data-cupon-id="${c.id}"`;
    return `
      <li class="cupon-item cupon-item-click" ${datosCupon} title="Ver productos">
        <div class="cupon-item-cuerpo">
          <div class="cupon-item-fila">
            <span class="cupon-item-codigo">${c.codigo ? esc(c.codigo) : 'Sin código'}</span>
            <span class="cupon-item-fuente cupon-fuente-${c.fuente}">${FUENTES[c.fuente]}</span>
          </div>
          <div class="cupon-item-desc">${descuento}</div>
          <div class="cupon-item-alcance">${esc(alcanceCupon(c, conteo))}${vence}</div>
          ${c.fuente === 'pagina' && c.texto ? `<div class="cupon-item-texto">“${esc(c.texto.slice(0, 160))}”</div>` : ''}
          <div class="cupon-item-ver">Ver productos ›</div>
        </div>
        ${c.fuente === 'manual'
          ? `<button class="todo-clear cupon-item-borrar" data-id="${c.id}" title="Eliminar cupón">Eliminar</button>`
          : `<button class="todo-clear cupon-item-ocultar" data-clave="${esc(c.fuente === 'ficha' ? (c.clave || '') : (c.codigo || ''))}" data-etiqueta="${esc(c.codigo || c.texto || 'cupón')}" title="Si este cupón no sirve, ocultarlo de las tarjetas y de la lista">Ocultar</button>`}
      </li>`;
  }

  async function cargarCupones() {
    let datos;
    try {
      const r = await fetch('/api/cupones');
      datos = await r.json();
    } catch {
      cuponesLista.innerHTML = '<li class="cupones-vacio">Error al cargar los cupones</li>';
      return;
    }
    // Compatibilidad: versiones anteriores del servidor devolvían solo la lista.
    const tabla  = Array.isArray(datos) ? datos : (datos?.cupones || []);
    const fichas = Array.isArray(datos) ? [] : (datos?.enFichas || []);
    const conteo = Array.isArray(datos) ? null : datos?.conteo;

    const todos = [
      ...tabla.map(c => ({ ...c, fuente: c.origen === 'automatico' ? 'pagina' : 'manual' })),
      ...fichas.map(c => ({ ...c, fuente: 'ficha' })),
    ].sort((x, y) => (y.tipo ? 1 : 0) - (x.tipo ? 1 : 0)); // primero los que traen descuento

    const estadoBusqueda = Array.isArray(datos) ? '' : `<li class="cupones-busqueda">${esc(textoBusqueda(datos?.busqueda))}</li>`;
    const titulo = `<li class="cupones-titulo">Cupones vigentes (${todos.length})</li>`;
    const ocultos = Array.isArray(datos) ? [] : (datos?.ocultos || []);
    // Varias claves pueden ocultar el mismo cupón: se lista una vez por nombre.
    const ocultosUnicos = [...new Map(ocultos.map(o => [o.etiqueta || o.clave, o])).values()];
    const seccionOcultos = ocultosUnicos.length ? `
      <li class="cupones-titulo cupones-titulo-ocultos">Ocultos (${ocultosUnicos.length})</li>
      ${ocultosUnicos.map(o => `
        <li class="cupon-item cupon-item-oculto">
          <div class="cupon-item-cuerpo"><span class="cupon-item-codigo">${esc(o.etiqueta || o.clave)}</span>
            <div class="cupon-item-alcance">No se muestra en las tarjetas</div></div>
          <button class="todo-clear cupon-item-mostrar" data-clave="${esc(o.clave)}">Mostrar</button>
        </li>`).join('')}` : '';
    cuponesLista.innerHTML = titulo + estadoBusqueda + (todos.length
      ? todos.map(c => itemCupon(c, conteo)).join('')
      : '<li class="cupones-vacio">No hay cupones vigentes por ahora.</li>') + seccionOcultos;

    cuponesLista.querySelectorAll('.cupon-item-ocultar').forEach(btn => {
      btn.addEventListener('click', async e => {
        e.stopPropagation();
        if (!confirm(`¿Ocultar ${btn.dataset.etiqueta}? Deja de mostrarse en las tarjetas aunque Falabella lo siga publicando. Se puede volver a mostrar.`)) return;
        await fetch('/api/cupones/ocultos', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clave: btn.dataset.clave, etiqueta: btn.dataset.etiqueta }),
        });
        await cargarCupones();
        refrescarPreciosConCupon();
      });
    });
    cuponesLista.querySelectorAll('.cupon-item-mostrar').forEach(btn => {
      btn.addEventListener('click', async () => {
        await fetch(`/api/cupones/ocultos?clave=${encodeURIComponent(btn.dataset.clave)}`, { method: 'DELETE' });
        await cargarCupones();
        refrescarPreciosConCupon();
      });
    });

    enlazarCuponesClickeables(cuponesLista);
    cuponesLista.querySelectorAll('.cupon-item-borrar').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation(); // no abrir la lista de productos
        if (!confirm('¿Eliminar este cupón?')) return;
        await fetch(`/api/cupones/${btn.dataset.id}`, { method: 'DELETE' });
        await cargarCupones();
        refrescarPreciosConCupon();
      });
    });
  }

  // Los precios finales los calcula el servidor: tras cambiar un cupón hay
  // que volver a pedir lo que está en pantalla.
  function refrescarPreciosConCupon() {
    if (categoriaActiva) recargarCategoria(categoriaActiva);
  }

  formCupon.addEventListener('submit', async e => {
    e.preventDefault();
    const alcance = $('cuponAlcance').value;
    const body = {
      codigo: $('cuponCodigo').value,
      tipo: $('cuponTipo').value,
      valor: $('cuponValor').value,
      tope: $('cuponTope').value,
      minimo: $('cuponMinimo').value,
      soloCMR: $('cuponSoloCMR').checked,
      alcance,
      alcanceValor: alcance === 'categoria' ? $('cuponAlcanceCategoria').value : $('cuponAlcanceTexto').value,
      vence: $('cuponVence').value || null,
    };
    msgCupon.className = 'msg';
    msgCupon.textContent = 'Guardando…';
    try {
      const r = await fetch('/api/cupones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'No se pudo guardar');
    } catch (err) {
      msgCupon.className = 'msg err';
      msgCupon.textContent = err.message;
      return;
    }
    msgCupon.className = 'msg ok';
    msgCupon.textContent = 'Cupón guardado ✓';
    setTimeout(() => { msgCupon.textContent = ''; }, 3000);
    formCupon.reset();
    actualizarCamposCupon();
    await cargarCupones();
    refrescarPreciosConCupon();
  });

  const cerrarCupones = () => cuponesOverlay.classList.remove('open');
  btnCupones.addEventListener('click', () => {
    actualizarCamposCupon();
    cuponesLista.innerHTML = '<li class="cupones-vacio">Cargando…</li>';
    cuponesOverlay.classList.add('open');
    cargarCupones();
  });
  $('cuponesClose').addEventListener('click', cerrarCupones);
  cuponesOverlay.addEventListener('click', e => { if (e.target === cuponesOverlay) cerrarCupones(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarCupones(); });
}


// ══════════════════════════════════════════
// PLANES CONNECT (portabilidad / línea nueva)
// ══════════════════════════════════════════

const TIPO_PLAN = { portabilidad: 'Portabilidad', linea_nueva: 'Línea nueva', ambos: 'Portabilidad o línea nueva' };
const COMPANIAS_CONNECT = ['Entel', 'Movistar', 'WOM', 'Claro'];

// Bloque de la tarjeta para un equipo vendido con plan.
const TIPO_PRECIO = { cmrPrice: 'CMR', internetPrice: 'oferta', normalPrice: 'normal' };

function bloquePlan(prod, sku) {
  const p = prod.plan && prod.plan.compania ? prod.plan : null;
  const cp = prod.conPlan;
  if (!p && !cp) return '';
  const lineas = [];
  if (cp) {
    // Precio del equipo llevándolo con un plan (colección Falabella Connect).
    lineas.push(`<div class="card-plan-precio">Equipo con plan desde ${fmtPesos(cp.precio)}${cp.tipoPrecio && TIPO_PRECIO[cp.tipoPrecio] ? ` <span class="card-plan-tipo">(${TIPO_PRECIO[cp.tipoPrecio]})</span>` : ''}</div>`);
  }
  if (p) {
    const detalle = [p.nombre, p.gigas && !String(p.nombre || '').includes(String(p.gigas)) ? `${p.gigas} GB` : null].filter(Boolean).join(' · ');
    if (detalle) lineas.push(`<div class="card-plan-nombre">${esc(detalle)}</div>`);
    if (p.mensual) lineas.push(`<div class="card-plan-precio">Plan ${fmtPesos(p.mensual)}/mes</div>`);
  }
  const titulo = p ? `📶 Connect ${esc(p.compania)}${p.tipo ? ` · ${TIPO_PLAN[p.tipo]}` : ''}` : '📶 Connect · portabilidad o línea nueva';
  return `
    <div class="card-plan">
      <div class="card-plan-titulo">${titulo}</div>
      ${lineas.join('')}
      <button class="btn-simular" data-sku="${esc(sku)}">🧮 Simular</button>
    </div>`;
}

const connectOverlay = document.getElementById('connectOverlay');
const connectBody    = document.getElementById('connectBody');
const connectTabs    = document.getElementById('connectTabs');
const btnConnect     = document.getElementById('btnConnect');

let connectDatos = null;          // { manuales, detectados }
let connectTab   = 'planes';
let simEstado    = { equipo: '', sku: '', precio: '', planKey: '', mensual: '', compania: '', plan: '', meses: '12', cuotas: '1' };
let ventaPrefill = null;
let ventasMes    = null;

function leerVendedor() { try { return localStorage.getItem('connect-vendedor') || ''; } catch { return ''; } }
function guardarVendedor(v) { try { localStorage.setItem('connect-vendedor', v || ''); } catch { /* sin almacenamiento */ } }

// Todos los planes (detectados + manuales) en una sola lista para los selects.
function todosLosPlanes() {
  if (!connectDatos) return [];
  const det = connectDatos.detectados.map((p, i) => ({ ...p, key: `d${i}`, fuente: 'ficha' }));
  const man = connectDatos.manuales.map(p => ({ ...p, key: `m${p.id}`, fuente: 'manual' }));
  return [...det, ...man].filter(p => p.mensual);
}

function etiquetaPlan(p) {
  return [p.compania, p.nombre, p.mensual ? `${fmtPesos(p.mensual)}/mes` : null, p.tipo ? TIPO_PLAN[p.tipo] : null].filter(Boolean).join(' · ');
}

async function cargarPlanesConnect() {
  try {
    const r = await fetch('/api/connect/planes');
    connectDatos = await r.json();
  } catch {
    connectDatos = { manuales: [], detectados: [] };
  }
}

function abrirConnect(tab = 'planes') {
  if (!connectOverlay) return;
  connectTab = tab;
  connectOverlay.classList.add('open');
  renderConnect();
  cargarPlanesConnect().then(renderConnect);
}

function renderConnect() {
  connectTabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === connectTab));
  if (connectTab === 'planes') renderPlanesConnect();
  else if (connectTab === 'simulador') renderSimulador();
  else renderVentas();
}

// ── Pestaña Planes ──
function renderPlanesConnect() {
  if (!connectDatos) { connectBody.innerHTML = '<p class="cupones-vacio">Cargando…</p>'; return; }
  const det = connectDatos.detectados;
  const man = connectDatos.manuales;
  const item = (p, fuente, extra) => `
    <li class="cupon-item">
      <div class="cupon-item-cuerpo">
        <div class="cupon-item-fila">
          <span class="cupon-item-codigo">${esc(p.compania)}</span>
          <span class="cupon-item-fuente cupon-fuente-${fuente === 'ficha' ? 'ficha' : 'manual'}">${fuente === 'ficha' ? '🏷️ Ficha del equipo' : '✍️ Agregado a mano'}</span>
        </div>
        <div class="cupon-item-desc">${esc([p.nombre, p.mensual ? `${fmtPesos(p.mensual)}/mes` : 'Valor mensual no informado', p.gigas ? `${p.gigas} GB` : null, p.minutos].filter(Boolean).join(' · '))}</div>
        <div class="cupon-item-alcance">${esc(p.tipo ? TIPO_PLAN[p.tipo] : 'Tipo no informado')}${extra ? ` · ${esc(extra)}` : ''}</div>
      </div>
      <div class="connect-item-acciones">
        ${p.mensual ? `<button class="btn-secondary connect-btn-chico" data-simular="${p.key}">🧮 Simular</button>` : ''}
        ${fuente === 'manual' ? `<button class="todo-clear" data-borrar-plan="${p.id}">Eliminar</button>` : ''}
      </div>
    </li>`;

  const planes = todosLosPlanes();
  const porKey = Object.fromEntries(planes.map(p => [p.key, p]));
  const detItems = det.map((p, i) => {
    const nombres = p.equipos.slice(0, 2).map(e => e.nombre).join(', ');
    const resto = p.equipos.length - 2;
    return item({ ...p, key: `d${i}` }, 'ficha', `${p.equipos.length} equipo${p.equipos.length === 1 ? '' : 's'}: ${nombres}${resto > 0 ? ` y ${resto} más` : ''}`);
  });
  const manItems = man.map(p => item({ ...p, key: `m${p.id}` }, 'manual', p.notas));

  const ofertas = connectDatos.ofertas || [];
  const ofertaItems = ofertas.map((o, i) => `
    <li class="cupon-item">
      <div class="cupon-item-cuerpo">
        <div class="cupon-item-fila">
          <span class="cupon-item-desc"><strong>${esc(o.nombre || 'Equipo')}</strong></span>
          ${o.enCatalogo ? '<span class="cupon-item-fuente cupon-fuente-manual">En tu catálogo</span>' : ''}
        </div>
        <div class="cupon-item-desc">Con plan desde ${fmtPesos(o.precioConPlan)}${TIPO_PRECIO[o.tipoPrecio] ? ` (${TIPO_PRECIO[o.tipoPrecio]})` : ''}${o.precioSinPlan ? ` · sin plan ${fmtPesos(o.precioSinPlan)}` : ''}</div>
      </div>
      <div class="connect-item-acciones">
        <button class="btn-secondary connect-btn-chico" data-simular-oferta="${i}">🧮 Simular</button>
      </div>
    </li>`);

  connectBody.innerHTML = `
    <p class="cupones-ayuda">Los planes y los precios de los equipos con plan se leen solos de falabella.com en cada actualización de precios. Si falta un plan, agregalo abajo.</p>
    <ul class="cupones-lista">
      <li class="cupones-titulo">Planes (${det.length + man.length})</li>
      ${det.length + man.length ? detItems.join('') + manItems.join('') : '<li class="cupones-vacio">Falabella no publica el valor mensual de los planes junto a los equipos: agregá a mano los planes que ofrecen en la tienda.</li>'}
    </ul>
    <ul class="cupones-lista">
      <li class="cupones-titulo">Equipos con plan en falabella.com (${ofertas.length})</li>
      ${ofertas.length ? ofertaItems.join('') : '<li class="cupones-vacio">Todavía no se leyó la colección Falabella Connect. Se lee en cada actualización completa de precios.</li>'}
    </ul>
    <form id="formPlan" class="cupon-form" autocomplete="off">
      <h3>Agregar plan</h3>
      <div class="cupon-form-fila">
        <label>Compañía
          <select id="planCompania">${COMPANIAS_CONNECT.map(c => `<option>${c}</option>`).join('')}</select>
        </label>
        <label>Valor mensual
          <input type="text" id="planMensual" inputmode="numeric" placeholder="$ 24.990" required />
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Nombre (opcional)
          <input type="text" id="planNombre" placeholder="Plan Libre 300GB" maxlength="60" />
        </label>
        <label>Tipo
          <select id="planTipo">
            <option value="ambos">Portabilidad o línea nueva</option>
            <option value="portabilidad">Solo portabilidad</option>
            <option value="linea_nueva">Solo línea nueva</option>
          </select>
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Gigas (opcional)
          <input type="text" id="planGigas" inputmode="numeric" placeholder="300" />
        </label>
        <label>Minutos (opcional)
          <input type="text" id="planMinutos" placeholder="Ilimitados" maxlength="40" />
        </label>
      </div>
      <button type="submit" class="btn-primary">Guardar plan</button>
      <p id="msgPlan" class="msg"></p>
    </form>`;

  connectBody.querySelectorAll('[data-simular]').forEach(btn => btn.addEventListener('click', () => {
    const p = porKey[btn.dataset.simular];
    if (!p) return;
    const equipo = p.equipos?.[0];
    simEstado = {
      ...simEstado, planKey: p.key, mensual: String(p.mensual || ''), compania: p.compania, plan: p.nombre || '',
      ...(equipo ? { equipo: equipo.nombre, sku: equipo.sku, precio: String(equipo.precio || '') } : {}),
    };
    connectTab = 'simulador';
    renderConnect();
  }));
  connectBody.querySelectorAll('[data-simular-oferta]').forEach(btn => btn.addEventListener('click', () => {
    const o = ofertas[Number(btn.dataset.simularOferta)];
    if (!o) return;
    simEstado = { ...simEstado, equipo: o.nombre || '', sku: o.skuCatalogo || '', precio: String(o.precioConPlan || '') };
    connectTab = 'simulador';
    renderConnect();
  }));
  connectBody.querySelectorAll('[data-borrar-plan]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('¿Eliminar este plan?')) return;
    await fetch(`/api/connect/planes/${btn.dataset.borrarPlan}`, { method: 'DELETE' });
    await cargarPlanesConnect();
    renderConnect();
  }));
  document.getElementById('formPlan').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('msgPlan');
    const body = {
      compania: document.getElementById('planCompania').value,
      mensual: document.getElementById('planMensual').value,
      nombre: document.getElementById('planNombre').value,
      tipo: document.getElementById('planTipo').value,
      gigas: document.getElementById('planGigas').value,
      minutos: document.getElementById('planMinutos').value,
    };
    try {
      const r = await fetch('/api/connect/planes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'No se pudo guardar');
    } catch (err) {
      msg.className = 'msg err'; msg.textContent = err.message; return;
    }
    await cargarPlanesConnect();
    renderConnect();
  });
}

// ── Pestaña Simulador ──
function renderSimulador() {
  const planes = todosLosPlanes();
  const opciones = planes.map(p => `<option value="${p.key}"${simEstado.planKey === p.key ? ' selected' : ''}>${esc(etiquetaPlan(p))}</option>`).join('');
  connectBody.innerHTML = `
    <p class="cupones-ayuda">Cuánto paga el cliente en total por el equipo más el plan.</p>
    <form id="formSim" class="cupon-form" autocomplete="off">
      <label>Equipo (opcional)
        <input type="text" id="simEquipo" value="${esc(simEstado.equipo)}" placeholder="Samsung Galaxy A17 128GB" />
      </label>
      <div class="cupon-form-fila">
        <label>Precio del equipo
          <input type="text" id="simPrecio" inputmode="numeric" value="${esc(simEstado.precio)}" placeholder="$ 149.990" />
        </label>
        <label>Cuotas del equipo
          <select id="simCuotas">
            ${['1', '3', '6', '12', '24'].map(n => `<option value="${n}"${simEstado.cuotas === n ? ' selected' : ''}>${n === '1' ? 'Al contado' : `${n} cuotas sin interés`}</option>`).join('')}
          </select>
        </label>
      </div>
      <label>Plan
        <select id="simPlan">
          <option value="">Otro valor (escribirlo abajo)</option>
          ${opciones}
        </select>
      </label>
      <div class="cupon-form-fila">
        <label>Valor mensual del plan
          <input type="text" id="simMensual" inputmode="numeric" value="${esc(simEstado.mensual)}" placeholder="$ 24.990" />
        </label>
        <label>Meses a calcular
          <select id="simMeses">
            ${['6', '12', '18', '24'].map(n => `<option value="${n}"${simEstado.meses === n ? ' selected' : ''}>${n} meses</option>`).join('')}
          </select>
        </label>
      </div>
    </form>
    <div class="connect-resultado" id="simResultado"></div>
    <button class="btn-primary connect-btn-ancho" id="simVender">📝 Registrar venta con estos datos</button>`;

  const $ = id => document.getElementById(id);
  const num = v => parseInt(String(v || '').replace(/\D/g, ''), 10) || 0;
  const porKey = Object.fromEntries(planes.map(p => [p.key, p]));

  function calcular() {
    simEstado = {
      ...simEstado,
      equipo: $('simEquipo').value, precio: $('simPrecio').value, mensual: $('simMensual').value,
      meses: $('simMeses').value, cuotas: $('simCuotas').value, planKey: $('simPlan').value,
    };
    const precio = num(simEstado.precio);
    const mensual = num(simEstado.mensual);
    const meses = num(simEstado.meses);
    const cuotas = num(simEstado.cuotas);
    const res = $('simResultado');
    if (!precio && !mensual) { res.innerHTML = '<p class="cupones-vacio">Ingresá el precio del equipo y el valor del plan.</p>'; return; }

    const cuotaEquipo = cuotas > 1 ? Math.ceil(precio / cuotas) : 0;
    const total = precio + mensual * meses;
    const filas = [];
    if (cuotas > 1) {
      filas.push(['Pago mensual', `${fmtPesos(mensual + cuotaEquipo)}`, `plan ${fmtPesos(mensual)} + cuota del equipo ${fmtPesos(cuotaEquipo)} (${cuotas} cuotas)`]);
      if (cuotas < meses) filas.push(['Después de la cuota ' + cuotas, fmtPesos(mensual), 'solo el plan']);
      if (cuotas > meses) filas.push(['Ojo', '', `las cuotas del equipo siguen después del mes ${meses}`]);
    } else {
      filas.push(['Pago hoy', fmtPesos(precio), 'equipo al contado']);
      filas.push(['Pago mensual', fmtPesos(mensual), 'solo el plan']);
    }
    filas.push([`Total en ${meses} meses`, fmtPesos(total), `equipo ${fmtPesos(precio)} + plan ${fmtPesos(mensual)} × ${meses}`]);
    if (meses) filas.push(['Promedio mensual', fmtPesos(Math.round(total / meses)), '']);
    res.innerHTML = filas.map(([t, v, d]) => `
      <div class="connect-fila"><span class="connect-fila-titulo">${esc(t)}</span><span class="connect-fila-valor">${esc(v)}</span></div>
      ${d ? `<div class="connect-fila-detalle">${esc(d)}</div>` : ''}`).join('');
  }

  $('simPlan').addEventListener('change', () => {
    const p = porKey[$('simPlan').value];
    if (p) { $('simMensual').value = p.mensual || ''; simEstado.compania = p.compania; simEstado.plan = p.nombre || ''; }
    calcular();
  });
  ['simEquipo', 'simPrecio', 'simMensual', 'simMeses', 'simCuotas'].forEach(id => $(id).addEventListener('input', calcular));
  $('simVender').addEventListener('click', () => {
    calcular();
    const p = porKey[simEstado.planKey];
    ventaPrefill = {
      compania: p?.compania || simEstado.compania || '',
      plan: p ? (p.nombre || '') : simEstado.plan,
      mensual: simEstado.mensual, equipo: simEstado.equipo, sku: simEstado.sku, precioEquipo: simEstado.precio,
      tipo: p?.tipo === 'linea_nueva' ? 'linea_nueva' : (p?.tipo === 'portabilidad' ? 'portabilidad' : ''),
    };
    connectTab = 'ventas';
    renderConnect();
  });
  calcular();
}

// Abre el simulador con los datos de un producto de la grilla o la búsqueda.
function simularDesdeProducto(sku) {
  const prod = productosCache[sku];
  if (!prod) return;
  const p = prod.plan || {};
  simEstado = {
    ...simEstado,
    equipo: prod.nombre || '', sku, precio: String(prod.conPlan?.precio || prod.precioOferta || prod.precio || ''),
    mensual: String(p.mensual || ''), compania: p.compania || '', plan: p.nombre || '', planKey: '',
  };
  abrirConnect('simulador');
}

// ── Pestaña Ventas ──
async function renderVentas() {
  const pre = ventaPrefill || {};
  const planes = todosLosPlanes();
  const porKey = Object.fromEntries(planes.map(p => [p.key, p]));
  connectBody.innerHTML = `
    <form id="formVenta" class="cupon-form connect-form-venta" autocomplete="off">
      <h3>Registrar venta</h3>
      <div class="connect-tipo" role="radiogroup">
        <label><input type="radio" name="ventaTipo" value="portabilidad"${pre.tipo === 'portabilidad' ? ' checked' : ''} required /> Portabilidad</label>
        <label><input type="radio" name="ventaTipo" value="linea_nueva"${pre.tipo === 'linea_nueva' ? ' checked' : ''} /> Línea nueva</label>
      </div>
      <div class="cupon-form-fila">
        <label>Compañía
          <select id="ventaCompania">${COMPANIAS_CONNECT.map(c => `<option${pre.compania === c ? ' selected' : ''}>${c}</option>`).join('')}</select>
        </label>
        <label>Plan
          <select id="ventaPlanSel">
            <option value="">Escribirlo</option>
            ${planes.map(p => `<option value="${p.key}">${esc(etiquetaPlan(p))}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Nombre del plan
          <input type="text" id="ventaPlan" value="${esc(pre.plan || '')}" maxlength="80" />
        </label>
        <label>Valor mensual
          <input type="text" id="ventaMensual" inputmode="numeric" value="${esc(pre.mensual || '')}" placeholder="$ 24.990" />
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Equipo (opcional)
          <input type="text" id="ventaEquipo" value="${esc(pre.equipo || '')}" maxlength="120" />
        </label>
        <label>Precio del equipo
          <input type="text" id="ventaPrecio" inputmode="numeric" value="${esc(pre.precioEquipo || '')}" />
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Cliente (opcional)
          <input type="text" id="ventaCliente" maxlength="80" />
        </label>
        <label>Teléfono (opcional)
          <input type="text" id="ventaTelefono" inputmode="tel" maxlength="20" />
        </label>
      </div>
      <div class="cupon-form-fila">
        <label>Vendedor
          <input type="text" id="ventaVendedor" value="${esc(leerVendedor())}" maxlength="60" />
        </label>
        <label>Notas (opcional)
          <input type="text" id="ventaNotas" maxlength="200" />
        </label>
      </div>
      <input type="hidden" id="ventaSku" value="${esc(pre.sku || '')}" />
      <button type="submit" class="btn-primary">Registrar venta</button>
      <p id="msgVenta" class="msg"></p>
    </form>
    <div class="connect-ventas-cabecera">
      <input type="month" id="ventasMes" value="${esc(ventasMes || '')}" />
      <a class="btn-secondary connect-btn-chico" id="ventasCsv" href="#">⬇️ Exportar</a>
    </div>
    <div id="ventasResumen" class="connect-resumen"></div>
    <ul class="cupones-lista" id="ventasLista"><li class="cupones-vacio">Cargando…</li></ul>`;
  ventaPrefill = null;

  const $ = id => document.getElementById(id);
  $('ventaPlanSel').addEventListener('change', () => {
    const p = porKey[$('ventaPlanSel').value];
    if (!p) return;
    $('ventaCompania').value = p.compania;
    $('ventaPlan').value = p.nombre || '';
    $('ventaMensual').value = p.mensual || '';
  });
  $('formVenta').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('msgVenta');
    const tipo = connectBody.querySelector('input[name="ventaTipo"]:checked')?.value;
    guardarVendedor($('ventaVendedor').value);
    const body = {
      tipo, compania: $('ventaCompania').value, plan: $('ventaPlan').value, mensual: $('ventaMensual').value,
      equipo: $('ventaEquipo').value, sku: $('ventaSku').value, precioEquipo: $('ventaPrecio').value,
      cliente: $('ventaCliente').value, telefono: $('ventaTelefono').value,
      vendedor: $('ventaVendedor').value, notas: $('ventaNotas').value,
    };
    try {
      const r = await fetch('/api/connect/ventas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'No se pudo registrar');
    } catch (err) {
      msg.className = 'msg err'; msg.textContent = err.message; return;
    }
    renderVentas();
  });
  $('ventasMes').addEventListener('change', () => { ventasMes = $('ventasMes').value; cargarVentas(); });
  cargarVentas();
}

async function cargarVentas() {
  const lista = document.getElementById('ventasLista');
  if (!lista) return;
  let d;
  try {
    const r = await fetch(`/api/connect/ventas${ventasMes ? `?mes=${encodeURIComponent(ventasMes)}` : ''}`);
    d = await r.json();
  } catch {
    lista.innerHTML = '<li class="cupones-vacio">Error al cargar las ventas</li>';
    return;
  }
  ventasMes = d.mes;
  document.getElementById('ventasMes').value = d.mes;
  document.getElementById('ventasCsv').href = `/api/connect/ventas.csv?mes=${encodeURIComponent(d.mes)}`;
  const r = d.resumen;
  const chips = [
    `<span class="connect-chip connect-chip-total">${r.total} venta${r.total === 1 ? '' : 's'}</span>`,
    ...Object.entries(r.porTipo).map(([t, n]) => `<span class="connect-chip">${esc(TIPO_PLAN[t] || t)}: ${n}</span>`),
    ...Object.entries(r.porCompania).map(([c, n]) => `<span class="connect-chip">${esc(c)}: ${n}</span>`),
  ];
  document.getElementById('ventasResumen').innerHTML = chips.join('');

  if (!d.ventas.length) { lista.innerHTML = '<li class="cupones-vacio">Sin ventas registradas en este mes.</li>'; return; }
  lista.innerHTML = d.ventas.map(v => {
    const f = new Date(v.fecha);
    const fecha = `${f.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })} ${f.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;
    const plan = [v.plan, v.mensual ? `${fmtPesos(v.mensual)}/mes` : null].filter(Boolean).join(' · ');
    const quien = [v.cliente, v.telefono, v.vendedor ? `vendió ${v.vendedor}` : null].filter(Boolean).join(' · ');
    return `
      <li class="cupon-item">
        <div class="cupon-item-cuerpo">
          <div class="cupon-item-fila">
            <span class="cupon-item-codigo">${esc(v.compania)}</span>
            <span class="cupon-item-fuente ${v.tipo === 'portabilidad' ? 'cupon-fuente-pagina' : 'cupon-fuente-manual'}">${TIPO_PLAN[v.tipo]}</span>
            <span class="cupon-item-alcance connect-fecha">${esc(fecha)}</span>
          </div>
          ${plan ? `<div class="cupon-item-desc">${esc(plan)}</div>` : ''}
          ${v.equipo ? `<div class="cupon-item-alcance">${esc(v.equipo)}${v.precioEquipo ? ` · ${fmtPesos(v.precioEquipo)}` : ''}</div>` : ''}
          ${quien ? `<div class="cupon-item-alcance">${esc(quien)}</div>` : ''}
          ${v.notas ? `<div class="cupon-item-texto">${esc(v.notas)}</div>` : ''}
        </div>
        <button class="todo-clear" data-borrar-venta="${v.id}">Eliminar</button>
      </li>`;
  }).join('');
  lista.querySelectorAll('[data-borrar-venta]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('¿Eliminar esta venta del registro?')) return;
    await fetch(`/api/connect/ventas/${btn.dataset.borrarVenta}`, { method: 'DELETE' });
    cargarVentas();
  }));
}

// Ya no hay botón 📶 en la barra superior (pedido del usuario): la ventana
// se abre desde el botón Simular de las tarjetas de equipos con plan.
if (connectOverlay && connectBody && connectTabs) {
  if (btnConnect) btnConnect.addEventListener('click', () => abrirConnect(connectTab));
  connectTabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { connectTab = b.dataset.tab; renderConnect(); }));
  document.getElementById('connectClose').addEventListener('click', () => connectOverlay.classList.remove('open'));
  connectOverlay.addEventListener('click', e => { if (e.target === connectOverlay) connectOverlay.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') connectOverlay.classList.remove('open'); });
}


// ══════════════════════════════════════════
// PRODUCTOS DE UN CUPÓN (ventana al tocar un cupón)
// ══════════════════════════════════════════

const cuponProdOverlay = document.getElementById('cuponProdOverlay');
let cuponProdDatos = null;

function enlazarCuponesClickeables(raiz) {
  if (!cuponProdOverlay || !raiz) return;
  raiz.querySelectorAll('[data-cupon-id], [data-cupon-clave]').forEach(el => {
    el.addEventListener('click', e => {
      // El botón Eliminar de un cupón manual tiene su propia acción.
      if (e.target.closest('.cupon-item-borrar, .cupon-item-ocultar')) return;
      e.stopPropagation();
      abrirProductosCupon(el.dataset.cuponId ? { id: el.dataset.cuponId } : { clave: el.dataset.cuponClave });
    });
  });
}

async function abrirProductosCupon({ id, clave }) {
  const titulo = document.getElementById('cuponProdTitulo');
  const lista = document.getElementById('cuponProdLista');
  const resumen = document.getElementById('cuponProdResumen');
  const filtro = document.getElementById('cuponProdFiltro');
  titulo.textContent = '🎟️ Cargando…';
  resumen.textContent = '';
  filtro.value = '';
  lista.innerHTML = '<li class="cupones-vacio">Cargando productos…</li>';
  cuponProdOverlay.classList.add('open');

  try {
    const qs = id ? `id=${encodeURIComponent(id)}` : `clave=${encodeURIComponent(clave)}`;
    const r = await fetch(`/api/cupones/productos?${qs}`);
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar');
    cuponProdDatos = d;
  } catch (e) {
    titulo.textContent = '🎟️ Cupón';
    lista.innerHTML = `<li class="cupones-vacio">${esc(e.message)}</li>`;
    return;
  }

  const c = cuponProdDatos.cupon;
  titulo.textContent = `🎟️ ${c.codigo || 'Cupón'}${c.etiqueta ? ` −${c.etiqueta}` : ''}`;
  const condiciones = [
    c.tope ? `tope ${fmtPesos(c.tope)}` : null,
    c.minimo ? `compra mínima ${fmtPesos(c.minimo)}` : null,
    c.soloCMR ? 'solo con CMR' : null,
    c.general ? 'cupón general del sitio: puede tener exclusiones' : null,
  ].filter(Boolean);
  const n = cuponProdDatos.productos.length;
  resumen.textContent = [
    `${n} producto${n === 1 ? '' : 's'}`,
    ...condiciones,
    c.explicacion || (!c.tipo && c.texto) || null,
  ].filter(Boolean).join(' · ');
  renderProductosCupon();
}

function renderProductosCupon() {
  const lista = document.getElementById('cuponProdLista');
  const q = normalizarTexto(document.getElementById('cuponProdFiltro').value).trim();
  const productos = cuponProdDatos.productos.filter(p =>
    !q || normalizarTexto(`${p.nombre || ''} ${p.sku} ${p.upc || ''} ${p.marca || ''}`).includes(q));
  if (!productos.length) {
    lista.innerHTML = '<li class="cupones-vacio">Sin productos que coincidan.</li>';
    return;
  }
  lista.innerHTML = productos.map(p => {
    const base = [];
    if (p.precioOferta) base.push(`Oferta ${fmtPesos(p.precioOferta)}`);
    else if (p.precio) base.push(`Precio ${fmtPesos(p.precio)}`);
    if (p.precioCMR) base.push(`CMR ${fmtPesos(p.precioCMR)}`);
    const conCupon = [];
    if (p.precioFinal != null) conCupon.push(`con cupón <strong>${fmtPesos(p.precioFinal)}</strong>`);
    if (p.precioFinalCMR != null) conCupon.push(`con cupón + CMR <strong>${fmtPesos(p.precioFinalCMR)}</strong>`);
    return `
      <li class="cupon-prod">
        <div class="cupon-prod-nombre">${esc(p.nombre || 'Sin nombre todavía')}</div>
        <div class="cupon-prod-ids">SKU ${esc(p.sku)}${p.upc ? ` · UPC ${esc(p.upc)}` : ''}</div>
        <div class="cupon-prod-precios">${base.length ? esc(base.join(' · ')) : 'Sin precio'}${conCupon.length ? ` → ${conCupon.join(' · ')}` : ''}</div>
      </li>`;
  }).join('');
}

if (cuponProdOverlay) {
  const cerrar = () => cuponProdOverlay.classList.remove('open');
  document.getElementById('cuponProdClose').addEventListener('click', cerrar);
  cuponProdOverlay.addEventListener('click', e => { if (e.target === cuponProdOverlay) cerrar(); });
  document.getElementById('cuponProdFiltro').addEventListener('input', () => { if (cuponProdDatos) renderProductosCupon(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
}


// ══════════════════════════════════════════
// CATEGORÍA "EQUIPOS CON PLAN" (colección Falabella Connect)
// ══════════════════════════════════════════

const ORDEN_COMPANIAS = ['WOM', 'Entel', 'Movistar', 'Claro'];

// Plan más barato de una compañía entre los conocidos (detectados + cargados a mano).
function planMasBarato(compania) {
  return todosLosPlanes()
    .filter(p => p.compania === compania && p.mensual)
    .sort((a, b) => a.mensual - b.mensual)[0] || null;
}

function gigasTxt(g) {
  if (g == null) return null;
  return g === 'Libres' ? 'gigas libres' : `${g} GB`;
}

// Una línea por compañía: "WOM · equipo $259.990 · $19.990 al mes".
function lineaCompania(o, comp) {
  const op = o.operadores?.[comp] || null;
  const clase = `connect-comp connect-${comp.toLowerCase()}`;
  if (op?.mensual) {
    const detalle = [op.plan, gigasTxt(op.gigas) && !String(op.plan || '').includes(String(op.gigas)) ? gigasTxt(op.gigas) : null, op.meses ? `${op.meses} meses` : null]
      .filter(Boolean).join(' · ');
    return `
      <div class="${clase}">
        <span class="connect-comp-nombre">${comp}</span>
        <span class="connect-comp-valor">${op.pie != null ? `Equipo <strong>${fmtPesos(op.pie)}</strong> · ` : ''}<strong>${fmtPesos(op.mensual)}</strong> al mes</span>
        ${detalle ? `<span class="connect-comp-plan">${esc(detalle)}</span>` : ''}
      </div>`;
  }
  // Falabella no publica planes de esta compañía para el equipo: el plan cargado a mano, si hay.
  const plan = planMasBarato(comp);
  if (plan) {
    return `
      <div class="${clase}">
        <span class="connect-comp-nombre">${comp}</span>
        <span class="connect-comp-valor">Equipo desde <strong>${fmtPesos(o.precioConPlan)}</strong> · <strong>${fmtPesos(plan.mensual)}</strong> al mes</span>
        <span class="connect-comp-plan">${esc(plan.nombre || 'Plan cargado a mano')} (cargado a mano)</span>
      </div>`;
  }
  return `
    <div class="${clase} connect-comp-sin">
      <span class="connect-comp-nombre">${comp}</span>
      <span class="connect-comp-valor">Sin planes publicados para este equipo</span>
    </div>`;
}

function tarjetaConnect(o) {
  const specs = (o.specs || []).slice(0, 4).map(sp => esc(sp.nombre ? `${sp.nombre}: ${sp.valor}` : sp.valor)).join(' · ');
  return `
    <div class="card card-connect">
      ${o.imagen ? `<img class="card-img" src="${esc(o.imagen)}" alt="${esc(o.nombre || '')}" loading="lazy" />` : '<div class="card-img-placeholder">📱</div>'}
      <div class="card-content">
        <div class="card-body">
          ${o.marca ? `<span class="card-alias">${esc(o.marca)}</span>` : ''}
          <span class="card-nombre" title="${esc(o.nombre || '')}">${esc(o.nombre || 'Equipo')}</span>
          ${specs ? `<span class="connect-specs">${specs}</span>` : ''}
          ${o.enCatalogo ? '<span class="connect-en-catalogo">✓ En tu catálogo</span>' : ''}
          <div class="card-precios">
            ${o.precioSinPlan ? `<div class="precio-fila"><span class="precio-label">Sin plan</span><span class="precio-normal">${fmtPesos(o.precioSinPlan)}</span></div>` : ''}
            <div class="precio-fila"><span class="precio-label">Pie inicial desde${TIPO_PRECIO[o.tipoPrecio] ? ` (${TIPO_PRECIO[o.tipoPrecio]})` : ''}</span><span class="precio-oferta">${fmtPesos(o.precioConPlan)}</span></div>
          </div>
        </div>
        <div class="card-extra">
          <div class="connect-companias">${ORDEN_COMPANIAS.map(c => lineaCompania(o, c)).join('')}</div>
        </div>
        <div class="card-footer">
          ${o.url ? `<a class="card-link" href="${esc(o.url)}" target="_blank" rel="noopener">Ver en falabella.com →</a>` : '<span></span>'}
        </div>
      </div>
    </div>`;
}

function renderGridConnect() {
  const ofertas = connectDatos?.ofertas;
  if (!ofertas) { grid.innerHTML = '<div class="empty-state">Cargando equipos…</div>'; return; }

  // Filtro de marca con las marcas de los equipos.
  const marcas = [...new Set(ofertas.map(o => o.marca).filter(Boolean))].sort();
  const seleccion = filtroMarca.value;
  filtroMarca.innerHTML = '<option value="">Todas las marcas</option>' + marcas.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('');
  if (marcas.includes(seleccion)) filtroMarca.value = seleccion;

  const palabras = normalizarTexto(filtroInput.value).trim().split(/\s+/).filter(Boolean);
  const precioDe = o => o.precioSinPlan || o.precioConPlan || Infinity;
  actualizarFiltroPrecio(ofertas.map(precioDe));
  const lista = ordenar(ofertas.filter(o => {
    if (filtroMarca.value && o.marca !== filtroMarca.value) return false;
    if (!pasaPrecio(precioDe(o))) return false;
    const texto = normalizarTexto(`${o.nombre || ''} ${o.marca || ''}`);
    return palabras.every(p => texto.includes(p));
  }), { precio: precioDe, nombre: o => o.nombre || '', stock: () => null });
  renderResultadoInfo(lista.length, ofertas.length, lista.map(precioDe));

  if (!ofertas.length) {
    grid.innerHTML = '<div class="empty-state">Todavía no se leyeron los equipos con plan.<br>Se leen de falabella.com en cada actualización completa de precios.</div>';
    return;
  }
  grid.innerHTML = lista.length
    ? lista.map(tarjetaConnect).join('')
    : '<div class="empty-state">Ningún equipo coincide con el filtro.</div>';
}

// ══════════════════════════════════════════
// GARANTÍAS EXTENDIDAS (botón de la portada → /garantias)
// ══════════════════════════════════════════
async function cargarResumenGarantias() {
  const subs = document.querySelectorAll('.gext-resumen');
  if (!subs.length) return;
  try {
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
    // Período de pago: del 15 al 14. Mes comercial: del 1 a fin de mes.
    const [a, m, d] = hoy.split('-').map(Number);
    const inicioPago = new Date(Date.UTC(a, d >= 15 ? m - 1 : m - 2, 15)).toISOString().slice(0, 10);
    const inicioMes = hoy.slice(0, 8) + '01';
    const r = await fetch(`/api/garantias?desde=${inicioPago < inicioMes ? inicioPago : inicioMes}`);
    if (!r.ok) return;
    const { registros = [] } = await r.json();
    const suma = lista => lista.reduce((s, x) => s + x.cantidad, 0);
    const resumen = `Hoy: ${suma(registros.filter(x => x.fecha === hoy))} · Mes: ${suma(registros.filter(x => x.fecha >= inicioMes))} · Pago (15–14): ${suma(registros.filter(x => x.fecha >= inicioPago))}`;
    subs.forEach(el => { el.textContent = resumen; });
  } catch { /* sin conexión: queda el texto por defecto */ }
}


// ══════════════════════════════════════════
// EFECTOS DE INTERFAZ
// ══════════════════════════════════════════
(function efectosUI() {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header de vidrio que se compacta al hacer scroll.
  const header = document.querySelector('header');
  const alScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', alScroll, { passive: true });
  alScroll();

  // Buscador grande de la portada y atajo "/" abren la búsqueda global.
  document.getElementById('heroBuscar')?.addEventListener('click', () => btnSearchGlobal?.click());
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.target.closest('input, textarea, select')) return;
    e.preventDefault();
    btnSearchGlobal?.click();
  });

  // Desde otra página, "Buscar" llega como /?buscar=1.
  if (new URLSearchParams(location.search).has('buscar')) {
    history.replaceState(null, '', '/');
    btnSearchGlobal?.click();
  }

  if (reducido) return;

  // Onda al presionar botones.
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('button, .gext-btn');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2;
    const o = document.createElement('span');
    o.className = 'onda';
    o.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.classList.add('con-onda');
    b.appendChild(o);
    setTimeout(() => o.remove(), 600);
  });

  // Las cifras de la portada cuentan hacia arriba al aparecer.
  const contar = el => {
    const fin = Number(el.dataset.n) || 0;
    if (!fin || el.dataset.contado === String(fin)) return;
    el.dataset.contado = String(fin);
    const t0 = performance.now(), dur = 700;
    const paso = t => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(fin * (1 - (1 - k) ** 3)).toLocaleString('es-CL');
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  new MutationObserver(() => document.querySelectorAll('.hero-stat-n').forEach(contar))
    .observe(document.getElementById('heroStats'), { childList: true });
})();
