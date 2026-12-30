-- Elimina los productos que no aparecieron en ninguna hoja de inventario (quedaron sin UPC).
DELETE FROM products WHERE sku IN (
  '16689297','16726827','80753983','11086186','17436017','17225163','17436016','17436018',
  '16585960','14557291','14929764','15418172','15964893','14557298',
  '80589071','80692858','15357548','80057250'
);
