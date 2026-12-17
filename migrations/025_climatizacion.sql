-- Ventiladores y aires acondicionados de la tienda (fotos 17-12-2026) en
-- "Electro y Línea Blanca", subcategoría "Climatización". El nombre, precio
-- y garantías los completa la próxima actualización.
INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Climatización'
FROM (VALUES ('883590576'), ('883590580'), ('883861192'), ('8118873'), ('8118874'),
             ('14613419'), ('880968447'), ('7927704'), ('7927702'), ('883590574'),
             ('883590582'), ('80613142'), ('80613143')) AS v(sku)
JOIN categories c ON c.nombre = 'Electro y Línea Blanca'
ON CONFLICT (sku) DO NOTHING;
