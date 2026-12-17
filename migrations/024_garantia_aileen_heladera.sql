-- La garantía de $21.592 de Aileen (12 dic) era de una máquina de helados
-- Ninja (garantía de $26.990 con 20 % de descuento): electrodoméstico menor.
UPDATE garantias_ventas SET nota = 'Máquina de helados Ninja (garantía -20%)', tipo = 'J11110901'
WHERE id = 21 AND monto = 21592 AND nota IS NULL;
