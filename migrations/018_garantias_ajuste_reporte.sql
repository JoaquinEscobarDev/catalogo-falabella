-- Ajustes para que los montos de la app calcen con los reportes de Falabella
-- (solo vendedores que están en la app):
--   · Período de pago 15/11–14/12 (Excel "Venta x Vendedor", Venta Bruta GEXT)
--   · Mes comercial hasta el 15/12 (tabla 30/11–15/12, Venta Bruta GEXT)
-- Un ajuste es un registro con `ajuste = TRUE`: suma (o resta) monto pero no
-- cuenta como garantía (cantidad 0). Se calcula contra lo que ya esté anotado,
-- así no se borra nada de lo que anotaron a mano.
ALTER TABLE garantias_ventas ADD COLUMN IF NOT EXISTS ajuste BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE garantias_ventas DROP CONSTRAINT IF EXISTS garantias_ventas_cantidad_check;
ALTER TABLE garantias_ventas DROP CONSTRAINT IF EXISTS garantias_ventas_monto_check;
ALTER TABLE garantias_ventas ADD CONSTRAINT garantias_ventas_cantidad_check
  CHECK ((ajuste AND cantidad = 0) OR (NOT ajuste AND cantidad > 0 AND cantidad <= 100));
ALTER TABLE garantias_ventas ADD CONSTRAINT garantias_ventas_monto_check
  CHECK (ajuste OR monto IS NULL OR monto >= 0);

CREATE TEMP TABLE reporte (nombre TEXT, pago INTEGER, mes INTEGER);
INSERT INTO reporte VALUES
  ('Juan Pablo', 2218322, 1098314),
  ('Joaquín',    1748266,  777428),
  ('Jairo',      1975325,  468080),
  ('Aileen',     1414680,  760520);

-- 1) Mes comercial (1/12–15/12): ajuste fechado el 1/12.
INSERT INTO garantias_ventas (vendedor_id, fecha, cantidad, monto, nota, ajuste)
SELECT v.id, DATE '2026-12-01', 0,
       r.mes - COALESCE((SELECT SUM(g.monto) FROM garantias_ventas g
                         WHERE g.vendedor_id = v.id AND g.fecha BETWEEN '2026-12-01' AND '2026-12-15'), 0),
       'Ajuste según reporte 30/11–15/12', TRUE
FROM reporte r JOIN vendedores v ON v.nombre = r.nombre
WHERE NOT EXISTS (SELECT 1 FROM garantias_ventas g WHERE g.vendedor_id = v.id AND g.ajuste);

-- 2) Período de pago (15/11–14/12): ajuste fechado el 15/11, después del anterior.
INSERT INTO garantias_ventas (vendedor_id, fecha, cantidad, monto, nota, ajuste)
SELECT v.id, DATE '2026-11-15', 0,
       r.pago - COALESCE((SELECT SUM(g.monto) FROM garantias_ventas g
                          WHERE g.vendedor_id = v.id AND g.fecha BETWEEN '2026-11-15' AND '2026-12-14'), 0),
       'Ajuste según reporte 15/11–14/12', TRUE
FROM reporte r JOIN vendedores v ON v.nombre = r.nombre
WHERE NOT EXISTS (SELECT 1 FROM garantias_ventas g WHERE g.vendedor_id = v.id AND g.ajuste AND g.fecha = '2026-11-15');

-- Ajustes en cero no aportan nada.
DELETE FROM garantias_ventas WHERE ajuste AND monto = 0;
DROP TABLE reporte;
