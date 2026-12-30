-- Video (J1101) 30-dic: agrega el TV que faltaba, elimina el que ya no aparece (sin stock)
-- y carga el UPC del proyector (los demás ya venían de la hoja del 27-dic).
DELETE FROM products WHERE sku = '80523447';
INSERT INTO products (sku, category_id, nombre, precio_normal, upc)
SELECT '17171631', c.id, 'Smart TV LED 43" Frameless FHD Google TV', 209990, '46838502880'
FROM categories c WHERE c.nombre = 'TV' ON CONFLICT (sku) DO NOTHING;
UPDATE products SET upc = '2998836608904' WHERE sku = '883660890';
