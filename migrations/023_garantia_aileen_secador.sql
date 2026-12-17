-- La garantía de $10.990 de Aileen (12 dic) era de un secador de pelo.
UPDATE garantias_ventas SET nota = 'Secador de pelo', tipo = 'J11110902'
WHERE id = 15 AND monto = 10990 AND nota IS NULL;
