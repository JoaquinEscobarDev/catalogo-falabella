-- Se confirman las sugerencias por monto de las garantías de Aileen del 12 dic.
-- Los acumulados del 1 dic (sin detalle de producto) quedan sin categoría.
UPDATE garantias_ventas SET tipo = v.tipo
FROM (VALUES (15, 'J11110902'), (16, 'J11110101'), (17, 'J11110902'), (18, 'J11110901'),
             (19, 'J11110902'), (20, 'J11110901'), (21, 'J11110207')) AS v(id, tipo)
WHERE garantias_ventas.id = v.id AND garantias_ventas.tipo IS NULL AND NOT garantias_ventas.ajuste;

UPDATE garantias_ventas SET nota = 'Acumulado 1–11 dic'
WHERE id IN (1, 2, 3) AND nota IS NULL AND fecha = '2026-12-01' AND NOT ajuste;
