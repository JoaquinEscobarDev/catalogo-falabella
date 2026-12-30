// Refresh masivo de precios + stock. Lo usa el worker del servidor
// (src/jobs/refreshWorker.js) y también los scripts manuales de scripts/.

const db = require('../config/database');
const env = require('../config/env');
const productService = require('./productService');
const scraperService = require('./scraperService');
const cuponesAutoService = require('./cuponesAutoService');
const connectColeccionService = require('./connectColeccionService');
const stockService = require('./stockService');
const productsRepository = require('../repositories/productsRepository');
const refreshRequestsRepository = require('../repositories/refreshRequestsRepository');
const refreshRunsRepository = require('../repositories/refreshRunsRepository');

const PAUSA_MS = parseInt(process.env.REFRESH_PAUSA_MS, 10) || 400; // ritmo prudente, no hay apuro
const ESPERA_SIN_INTERNET_MS = 30 * 1000;

// Si se fue internet (el teléfono perdió el wifi, el móvil quedó sin señal),
// el refresh se pone en pausa hasta que vuelva, en vez de marcar cientos de
// productos como fallidos y terminar como "bloqueado". Los carriles en
// paralelo comparten una sola espera. Devuelve true si hubo que esperar.
let esperaInternet = null;
function esperarInternet(log) {
  if (!esperaInternet) {
    esperaInternet = (async () => {
      if (await scraperService.hayInternet()) return false;
      const desde = Date.now();
      log('  ...  sin internet: refresh en pausa hasta que vuelva la conexión');
      while (!(await scraperService.hayInternet())) {
        await new Promise(res => setTimeout(res, ESPERA_SIN_INTERNET_MS));
      }
      log(`  ...  volvió internet (${Math.max(1, Math.round((Date.now() - desde) / 60000))} min sin conexión); sigue el refresh`);
      return true;
    })().finally(() => { esperaInternet = null; });
  }
  return esperaInternet;
}
// Tantos productos seguidos sin poder leerse = Falabella está bloqueando a
// este servidor. Se corta la corrida en vez de insistir con cientos de SKUs.
const FALLOS_SEGUIDOS_PARA_CORTAR = 12;

// Qué se está refrescando ahora mismo (en memoria, para mostrar avance en la web).
let enCurso = null;
function estadoActual() { return enCurso ? { ...enCurso } : null; }

const ahora = () => new Date().toLocaleString('es-CL');

// Cuántos productos se leen a la vez. El servidor va de a uno (su respaldo es
// un único browser); el worker remoto, que solo usa curl, va de a varios.
// REFRESH_CONCURRENCIA lo cambia.
const CONCURRENCIA = Math.min(8, Math.max(1,
  parseInt(process.env.REFRESH_CONCURRENCIA, 10) || (env.workerOrigen === 'remoto' ? 4 : 1)
));

// Precio que paga el cliente (el más bajo disponible).
const precioFinal = p => p ? (p.precioCMR || p.precioOferta || p.precio || p.precio_cmr || p.precio_oferta || p.precio_normal || null) : null;

// enVivo=false: en vez de una línea por producto (que con varios carriles
// salen desordenadas), una línea de avance cada tanto; el detalle ordenado
// queda en r.detalle para el reporte final.
async function refrescarSkus(skus, { fetchFn, conStock = true, antesDelPrimerOk, onAvance, log = () => {}, enVivo = true } = {}) {
  const r = { ok: 0, fail: 0, cambios: 0, viaDirecta: 0, bloqueado: false, detalle: [] };
  const cadaCuanto = Math.max(10, Math.round(skus.length / 20));
  let fallosSeguidos = 0;
  let siguiente = 0;   // próximo índice a tomar
  let hechos = 0;      // productos terminados (bien o mal)
  let cortar = false;
  let limpieza = null; // promesa de antesDelPrimerOk: corre una sola vez

  async function carril() {
    while (!cortar) {
      const i = siguiente++;
      if (i >= skus.length) return;
      const sku = skus[i];
      try {
        // Si lo que falla es la conexión a la base (la red del teléfono se
        // cortó un momento), se espera y se reintenta el mismo producto: no
        // es un bloqueo de Falabella y no debe contar como tal.
        let res;
        for (let intento = 1; ; intento++) {
          try {
            res = await productService.refreshSku(sku, fetchFn);
            break;
          } catch (e) {
            const esBase = db.esErrorDeConexion(e);
            if (!esBase && !e.sinRed) throw e;
            // Sin internet: se espera lo que haga falta y se reintenta.
            if (await esperarInternet(log)) continue;
            // Hay internet: si falló Falabella, es un fallo normal (y cuenta
            // para el corte por bloqueo); si falló la base, unos reintentos.
            if (!esBase || intento >= 4) throw e;
            log(`  ...  sin conexión a la base, reintentando ${sku} en 20 s`);
            await new Promise(res2 => setTimeout(res2, 20000));
          }
        }
        if (!res.ok) throw new Error('sin datos');
        if (antesDelPrimerOk) await (limpieza ||= antesDelPrimerOk());
        r.ok++;
        fallosSeguidos = 0;
        if (res.viaDirecta) r.viaDirecta++;
        if (res.cambio) r.cambios++;
        r.detalle.push({
          sku, ok: true, cambio: !!res.cambio, cupon: !!res.producto.cupon,
          nombre: res.producto.nombre, marca: res.producto.marca,
          ahora: precioFinal(res.producto), antes: res.cambio ? precioFinal(res.previo) : null,
        });
        if (enVivo) log(`  OK   ${sku} - ${res.producto.nombre} - $${res.producto.precio || res.producto.precioOferta || '?'}${res.cambio ? ' (precio cambió)' : ''}${res.producto.cupon ? ' (cupón)' : ''}`);
        if (conStock) await stockService.refreshStock(sku).catch(() => {});
      } catch (e) {
        r.fail++;
        if (!db.esErrorDeConexion(e)) fallosSeguidos++;
        r.detalle.push({ sku, ok: false, error: e.message });
        if (enVivo) log(`  FAIL ${sku} - ${e.message}`);
      }
      hechos++;
      if (!enVivo && (hechos % cadaCuanto === 0 || hechos === skus.length)) {
        const pct = Math.round(hechos * 100 / skus.length);
        const barra = '█'.repeat(Math.round(pct / 5)).padEnd(20, '░');
        log(`  ...  ${barra} ${String(pct).padStart(3)}%  ${hechos}/${skus.length} · ${r.cambios} cambios · ${r.fail} sin respuesta`);
      }
      if (onAvance) await Promise.resolve(onAvance(hechos, r)).catch(() => {});
      if (fallosSeguidos >= FALLOS_SEGUIDOS_PARA_CORTAR && !cortar) {
        cortar = true;
        log(`  Cortado: ${fallosSeguidos} productos seguidos sin respuesta (bloqueo de Falabella).`);
      }
      if (!cortar && siguiente < skus.length) await new Promise(res => setTimeout(res, PAUSA_MS));
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCIA, skus.length) }, carril));

  if (cortar) {
    r.bloqueado = true;
    r.fail += skus.length - hechos; // los que quedaron sin intentar
  }
  // No se pudo leer ni un producto: para el usuario es lo mismo que un bloqueo.
  if (skus.length && r.ok === 0) r.bloqueado = true;
  return r;
}

// Refresh completo de todos los SKUs.
//   tipo: 'diario' (programado) | 'manual' (botón "Actualizar todo")
//   limpiar: marca como vistos los cambios de precio anteriores y vacía el
//            ToDo, para que la lista muestre solo los cambios de hoy. Recién
//            se hace cuando el primer producto se leyó bien, así un bloqueo
//            no borra la lista sin traer nada nuevo.
async function refreshTotal({ tipo = 'diario', limpiar = false, fetchFn, log = () => {}, enVivo = true, reporte } = {}) {
  const skus = await productsRepository.findAllSkus();
  log(`[${ahora()}] Refrescando ${skus.length} SKUs (${tipo})...`);
  const runId = await refreshRunsRepository.start(tipo, null, skus.length, env.workerOrigen);
  enCurso = { tipo, detalle: null, solicitudId: null, total: skus.length, hechos: 0, ok: 0, fail: 0 };

  let r = { ok: 0, fail: 0, cambios: 0, viaDirecta: 0, bloqueado: false };
  let estado = 'error';
  try {
    // Cupones de campaña de la página de cupones: tarda unos segundos y, si
    // falla, el refresh de precios sigue igual.
    await cuponesAutoService.buscar({ log }).catch(e => log(`Cupones automáticos: error (${e.message}).`));
    // Precio de los equipos con plan (colección Falabella Connect).
    await connectColeccionService.buscar({ log, ...(fetchFn ? { fetchFn } : {}) }).catch(e => log(`Connect: error (${e.message}).`));

    r = await refrescarSkus(skus, {
      fetchFn, log, enVivo,
      antesDelPrimerOk: limpiar ? async () => {
        await db.query('UPDATE price_history SET visto = TRUE WHERE visto = FALSE');
        await db.query('DELETE FROM todo_items');
      } : null,
      onAvance: async (hechos, parcial) => {
        Object.assign(enCurso, { hechos, ok: parcial.ok, fail: parcial.fail });
        if (hechos % 5 === 0) await refreshRunsRepository.progress(runId, parcial).catch(() => {});
      },
    });
    estado = r.bloqueado ? 'bloqueado' : 'ok';
  } finally {
    enCurso = null;
    await refreshRunsRepository.finish(runId, { ...r, estado }).catch(() => {});
  }
  if (reporte) await Promise.resolve(reporte({ titulo: ({ diario: 'Actualización diaria', manual: 'Actualizar todo ahora' })[tipo] || `Actualización ${tipo}`, total: skus.length, r })).catch(e => log(`Reporte: ${e.message}`));
  else log(`[${ahora()}] Listo: ${r.ok} OK (${r.viaDirecta} vía página directa, ${r.cambios} con cambio de precio) / ${r.fail} FAIL de ${skus.length}${r.bloqueado ? ' — BLOQUEADO' : ''}`);
  return r;
}

// Atiende las solicitudes del botón "Actualizar precios" de una categoría.
async function procesarSolicitudesPendientes({ fetchFn, log = () => {}, enVivo = true, reporte } = {}) {
  const solicitudes = await refreshRequestsRepository.findPending();

  for (const { id, tipo, categoria: nombreCategoria } of solicitudes) {
    const categoria = tipo || nombreCategoria; // lo que se muestra en la web
    log(`[${ahora()}] Procesando solicitud #${id} (${categoria})...`);
    // Se marca como tomada antes de empezar, para que otro proceso no la repita.
    await refreshRequestsRepository.markProcessed(id);

    const skus = tipo
      ? await productsRepository.findSkusByTipo(tipo)
      : await productsRepository.findSkusByCategoryName(nombreCategoria);
    const runId = await refreshRunsRepository.start('categoria', categoria, skus.length, env.workerOrigen);
    enCurso = { tipo: 'categoria', detalle: categoria, solicitudId: id, total: skus.length, hechos: 0, ok: 0, fail: 0 };

    let r = { ok: 0, fail: 0, cambios: 0, bloqueado: false };
    let estado = 'error';
    try {
      r = await refrescarSkus(skus, {
        fetchFn, log, enVivo,
        onAvance: async (hechos, parcial) => {
          Object.assign(enCurso, { hechos, ok: parcial.ok, fail: parcial.fail });
          // Se guarda seguido: la web lee el avance desde la base cuando el
          // trabajo lo hace otro proceso (worker remoto).
          if (hechos % 3 === 0) await refreshRunsRepository.progress(runId, parcial).catch(() => {});
        },
      });
      estado = r.bloqueado ? 'bloqueado' : 'ok';
    } finally {
      enCurso = null;
      await refreshRunsRepository.finish(runId, { ...r, estado }).catch(() => {});
      await refreshRequestsRepository.markFinished(id, r.ok, r.fail).catch(() => {});
    }
    if (reporte) await Promise.resolve(reporte({ titulo: `Actualizar precios · ${categoria}`, total: skus.length, r })).catch(e => log(`Reporte: ${e.message}`));
    else log(`  Listo: ${r.ok} OK / ${r.fail} FAIL de ${skus.length}`);
  }
  return solicitudes.length;
}

module.exports = { refrescarSkus, refreshTotal, procesarSolicitudesPendientes, estadoActual };
