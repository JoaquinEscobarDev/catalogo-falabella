-- Las garantías de Jairo anotadas el 24/12 eran ventas del 23/12.
UPDATE garantias_ventas g SET fecha = '2026-12-23'
FROM vendedores v
WHERE g.vendedor_id = v.id AND v.nombre = 'Jairo'
  AND g.id BETWEEN 129 AND 136 AND g.fecha = '2026-12-24' AND NOT g.ajuste;
