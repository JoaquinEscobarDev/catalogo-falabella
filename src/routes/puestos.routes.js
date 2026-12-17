// Puestos de la semana (página /puestos). Ver es libre; cargar o cambiar el
// turno pide el código de la jefa, que se valida acá contra el hash guardado.
const express = require('express');
const crypto = require('crypto');
const db = require('../config/database');
const asyncHandler = require('../controllers/asyncHandler');

const router = express.Router();

const MAX_FALLOS = 6;
const BLOQUEO_MS = 10 * 60 * 1000;
let fallos = { n: 0, hasta: 0 };

function codigoValido(codigo, guardado) {
  const [salt, hash] = String(guardado).split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(String(codigo), salt, 32);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado);
}

async function verificarJefa(codigo) {
  if (fallos.hasta > Date.now()) {
    return { error: `Demasiados intentos. Probá de nuevo en ${Math.ceil((fallos.hasta - Date.now()) / 60000)} min.`, status: 429 };
  }
  const { rows } = await db.query("SELECT codigo_hash FROM accesos WHERE rol = 'jefa'");
  if (!rows[0] || !/^\d{4,10}$/.test(String(codigo || '')) || !codigoValido(codigo, rows[0].codigo_hash)) {
    const n = (fallos.hasta && fallos.hasta <= Date.now() ? 0 : fallos.n) + 1;
    fallos = { n, hasta: n >= MAX_FALLOS ? Date.now() + BLOQUEO_MS : 0 };
    return { error: 'Código incorrecto', status: 401 };
  }
  fallos = { n: 0, hasta: 0 };
  return { ok: true };
}

const esFecha = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s));
const esLunes = s => new Date(s + 'T12:00:00Z').getUTCDay() === 1;

router.get('/puestos', asyncHandler(async (req, res) => {
  const semana = req.query.semana;
  if (!esFecha(semana) || !esLunes(semana)) return res.status(400).json({ error: 'Semana inválida (debe ser un lunes)' });
  const [actual, anterior] = await Promise.all([
    db.query("SELECT to_char(semana,'YYYY-MM-DD') AS semana, turno, asignacion, actualizado FROM puestos_semana WHERE semana = $1", [semana]),
    // La última semana cargada antes de esta: sirve de base para el turno nuevo.
    db.query("SELECT turno FROM puestos_semana WHERE semana < $1 ORDER BY semana DESC LIMIT 1", [semana]),
  ]);
  res.json({ semana, ...(actual.rows[0] || {}), turnoAnterior: anterior.rows[0]?.turno || null });
}));

router.post('/puestos/validar', asyncHandler(async (req, res) => {
  const v = await verificarJefa(req.body?.codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  res.json({ ok: true });
}));

router.put('/puestos', asyncHandler(async (req, res) => {
  const { semana, codigo, turno, asignacion } = req.body || {};
  const v = await verificarJefa(codigo);
  if (v.error) return res.status(v.status).json({ error: v.error });
  if (!esFecha(semana) || !esLunes(semana)) return res.status(400).json({ error: 'Semana inválida' });
  const ok = obj => obj && typeof obj === 'object' && !Array.isArray(obj)
    && Object.values(obj).every(a => Array.isArray(a) && a.length === 7);
  if (!ok(turno) || !ok(asignacion) || JSON.stringify(turno).length > 5000 || JSON.stringify(asignacion).length > 5000) {
    return res.status(400).json({ error: 'Turno inválido' });
  }
  await db.query(
    `INSERT INTO puestos_semana (semana, turno, asignacion, actualizado) VALUES ($1, $2, $3, NOW())
     ON CONFLICT (semana) DO UPDATE SET turno = EXCLUDED.turno, asignacion = EXCLUDED.asignacion, actualizado = NOW()`,
    [semana, JSON.stringify(turno), JSON.stringify(asignacion)]
  );
  res.json({ ok: true });
}));

module.exports = router;
