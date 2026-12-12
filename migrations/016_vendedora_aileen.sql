-- Nueva vendedora: Aileen (código guardado con hash scrypt).
INSERT INTO vendedores (nombre, codigo_hash, orden)
VALUES ('Aileen', '4da96be5efce1f4e95659aa0:b1518445af0c69bf264aab5ed35bc99d637e8479cbc7054652f94fbdb58b528c', 4)
ON CONFLICT (nombre) DO NOTHING;

-- Sus ventas hasta el 12-12-2026: el acumulado del 1 al 11 de diciembre en un
-- solo registro (cantidad por confirmar) y las 7 garantías del 12. Solo se
-- cargan si todavía no tiene registros, para no duplicarlas.
INSERT INTO garantias_ventas (vendedor_id, fecha, cantidad, monto, nota)
SELECT v.id, x.fecha::date, x.cantidad, x.monto, x.nota
FROM vendedores v
CROSS JOIN (VALUES
  ('2026-12-01', 1, 413028, 'Acumulado 1–11 dic (cantidad por confirmar)'),
  ('2026-12-12', 1, 10990, NULL),
  ('2026-12-12', 1, 57990, NULL),
  ('2026-12-12', 1, 17990, NULL),
  ('2026-12-12', 1, 14990, NULL),
  ('2026-12-12', 1, 3990,  NULL),
  ('2026-12-12', 1, 14990, NULL),
  ('2026-12-12', 1, 21592, NULL)
) AS x(fecha, cantidad, monto, nota)
WHERE v.nombre = 'Aileen'
  AND NOT EXISTS (SELECT 1 FROM garantias_ventas g WHERE g.vendedor_id = v.id);
