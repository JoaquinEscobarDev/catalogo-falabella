-- Tablets Lenovo de la tienda (flejos 28-12-2026) en Computación → Tablets.
INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Tablets'
FROM (VALUES ('80824988'), ('80835874')) AS v(sku)
JOIN categories c ON c.nombre = 'Computación'
ON CONFLICT (sku) DO UPDATE SET subcategoria = 'Tablets', category_id = EXCLUDED.category_id;
