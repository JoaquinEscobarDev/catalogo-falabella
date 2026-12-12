-- El acumulado de Aileen del 1 al 11 de diciembre queda como 1 sola garantía
-- (confirmado): se quita "cantidad por confirmar" de la nota.
UPDATE garantias_ventas g SET nota = 'Acumulado 1–11 dic', cantidad = 1
FROM vendedores v
WHERE g.vendedor_id = v.id AND v.nombre = 'Aileen'
  AND g.nota = 'Acumulado 1–11 dic (cantidad por confirmar)';
