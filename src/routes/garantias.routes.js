// Garantías extendidas vendidas por día (página /garantias).
// Leer es libre; anotar o borrar pide el código del vendedor, que se valida
// acá en el servidor contra el hash guardado en la tabla vendedores.
const express = require('express');
const crypto = require('crypto');
const db = require('../config/database');
const asyncHandler = require('../controllers/asyncHandler');

const router = express.Router();

// Tras varios códigos incorrectos seguidos, el vendedor queda bloqueado un rato.
const MAX_FALLOS = 6;
const BLOQUEO_MS = 10 * 60 * 1000;
const fallos = new Map(); // vendedorId -> { n, hasta }

function codigoValido(codigo, guardado) {
  const [salt, hash] = String(guardado).split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(String(codigo), salt, 32);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado);
}

async function verificar(vendedorId, codigo) {
  const id = parseInt(vendedorId, 10);
  const f = fallos.get(id);
  if (f && f.hasta > Date.now()) {
    const min = Math.ceil((f.hasta - Date.now()) / 60000);
    return { error: `Demasiados intentos. Probá de nuevo en ${min} min.`, status: 429 };
  }
  const { rows } = await db.query('SELECT id, nombre, codigo_hash FROM vendedores WHERE id = $1 AND activo', [id]);
  if (!rows[0]) return { error: 'Vendedor no encontrado', status: 404 };
  if (!/^\d{4,10}$/.test(String(codigo || '')) || !codigoValido(codigo, rows[0].codigo_hash)) {
    // Si ya había cumplido un bloqueo, se empieza a contar de nuevo.
    const n = (f && f.hasta && f.hasta <= Date.now() ? 0 : f?.n || 0) + 1;
    fallos.set(id, { n, hasta: n >= MAX_FALLOS ? Date.now() + BLOQUEO_MS : 0 });
    return { error: 'Código de vendedor incorrecto', status: 401 };
  }
  fallos.delete(id);
  return { vendedor: rows[0] };
}

const esTipo = t => /^J\d{8}$/.test(String(t || ''));
const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s));

router.get('/garantias', asyncHandler(async (req, res) => {
  const hasta = esFecha(req.query.hasta) ? req.query.hasta : null;
  const desde = esFecha(req.query.desde) ? req.query.desde : null;
  const [vend, regs] = await Promise.all([
    db.query('SELECT id, nombre FROM vendedores WHERE activo ORDER BY orden, nombre'),
    db.query(`
      SELECT g.id, g.vendedor_id, to_char(g.fecha, 'YYYY-MM-DD') AS fecha, g.cantidad, g.monto, g.nota, g.tipo, g.ajuste, g.creado_en
      FROM garantias_ventas g
      WHERE ($1::date IS NULL OR g.fecha >= $1) AND ($2::date IS NULL OR g.fecha <= $2)
      ORDER BY g.fecha DESC, g.creado_en DESC
      LIMIT 2000`, [desde, hasta]),
  ]);
  res.json({ vendedores: vend.rows, registros: regs.rows });
}));

// Precios de garantía de los productos del catálogo: sirven para sugerir el
// tipo de una garantía según su monto (junto con lo ya anotado).
router.get('/garantias/precios', asyncHandler(async (req, res) => {
  const { rows } = await db.query(`
    SELECT p.nombre, c.nombre AS categoria, p.subcategoria,
           p.garantia_1a AS g1, p.garantia_2a AS g2, p.garantia_3a AS g3
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE p.nombre IS NOT NULL AND COALESCE(p.garantia_1a, p.garantia_2a, p.garantia_3a) IS NOT NULL`);
  res.set('Cache-Control', 'public, max-age=600').json(rows);
}));

// Solo valida el código (para entrar al formulario).
router.post('/garantias/validar', asyncHandler(async (req, res) => {
  const v = await verificar(req.body?.vendedorId, req.body?.codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  res.json({ ok: true, vendedor: { id: v.vendedor.id, nombre: v.vendedor.nombre } });
}));

router.post('/garantias', asyncHandler(async (req, res) => {
  const { vendedorId, codigo, fecha, cantidad, monto, nota, tipo } = req.body || {};
  const v = await verificar(vendedorId, codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  const cant = parseInt(cantidad, 10);
  if (!(cant >= 1 && cant <= 100)) return res.status(400).json({ error: 'Cantidad inválida (1 a 100)' });
  if (!esFecha(fecha)) return res.status(400).json({ error: 'Fecha inválida' });
  const m = monto === '' || monto == null ? null : parseInt(String(monto).replace(/\D/g, ''), 10);
  if (m != null && !(m >= 0)) return res.status(400).json({ error: 'Monto inválido' });
  const { rows } = await db.query(
    `INSERT INTO garantias_ventas (vendedor_id, fecha, cantidad, monto, nota, tipo)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, vendedor_id, to_char(fecha, 'YYYY-MM-DD') AS fecha, cantidad, monto, nota, tipo, ajuste, creado_en`,
    [v.vendedor.id, fecha, cant, m, String(nota || '').trim().slice(0, 200) || null, esTipo(tipo) ? tipo : null]
  );
  res.status(201).json({ ok: true, registro: rows[0] });
}));

// Cambiar producto / tipo de un registro (para categorizar los antiguos).
router.patch('/garantias/:id', asyncHandler(async (req, res) => {
  const { rows } = await db.query('SELECT vendedor_id, ajuste FROM garantias_ventas WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Registro no encontrado' });
  if (rows[0].ajuste) return res.status(400).json({ error: 'Los ajustes del reporte no tienen producto' });
  const v = await verificar(rows[0].vendedor_id, req.body?.codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  const { nota, tipo } = req.body || {};
  const r = await db.query(
    `UPDATE garantias_ventas SET nota = $2, tipo = $3 WHERE id = $1
     RETURNING id, vendedor_id, to_char(fecha, 'YYYY-MM-DD') AS fecha, cantidad, monto, nota, tipo, ajuste, creado_en`,
    [req.params.id, String(nota || '').trim().slice(0, 200) || null, esTipo(tipo) ? tipo : null]);
  res.json({ ok: true, registro: r.rows[0] });
}));

// Borrar: solo con el código del vendedor que la anotó.
router.delete('/garantias/:id', asyncHandler(async (req, res) => {
  const { rows } = await db.query('SELECT vendedor_id FROM garantias_ventas WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Registro no encontrado' });
  const v = await verificar(rows[0].vendedor_id, req.body?.codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  await db.query('DELETE FROM garantias_ventas WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
