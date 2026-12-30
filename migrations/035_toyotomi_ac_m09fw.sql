-- Aire acondicionado portátil Toyotomi AC-M09FW (17260011): de la lista de
-- carteles de Toyotomi, el único con stock en Los Dominicos que faltaba.
INSERT INTO products (sku, category_id, subcategoria)
SELECT '17260011', id, 'Climatización' FROM categories WHERE nombre = 'Electro y Línea Blanca'
ON CONFLICT (sku) DO NOTHING;
