-- Seguro Connect de Joaquín ($607.800) suma para el ranking. Aparece en los dos
-- reportes (15/11–14/12 y 30/11–15/12), así que va fechado el 1/12 para que
-- cuente en el período de pago y en el mes comercial. No cuenta como garantía.
INSERT INTO garantias_ventas (vendedor_id, fecha, cantidad, monto, nota, ajuste)
SELECT v.id, DATE '2026-12-01', 0, 607800, 'Seguro Connect (reporte 15/11–15/12)', TRUE
FROM vendedores v
WHERE v.nombre = 'Joaquín'
  AND NOT EXISTS (SELECT 1 FROM garantias_ventas g WHERE g.vendedor_id = v.id AND g.nota LIKE 'Seguro Connect%');
