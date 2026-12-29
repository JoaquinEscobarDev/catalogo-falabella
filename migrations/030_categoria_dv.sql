-- Productos DV_ (devoluciones) de las hojas de inventario de tienda del 27-dic.
-- No existen en la web: se cargan con el nombre y precio de la hoja en una
-- categoría propia "DV" (subcategoría = categoría de origen). El refresh no
-- los pisa porque solo escribe cuando la web responde.
INSERT INTO categories (nombre) VALUES ('DV') ON CONFLICT (nombre) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria, nombre, marca, precio_normal)
SELECT v.sku, c.id, v.sub, v.nombre, v.marca, v.precio FROM (VALUES
  ('17825064', 'Relojes', 'DV Huawei Fit 4 Purple', 'HUAWEI', 54900),
  ('17825065', 'Relojes', 'DV Huawei Fit 4 Black', 'HUAWEI', 54900),
  ('17826205', 'Relojes', 'DV Redmi Watch 6 Active Naranjo', 'XIAOMI', 18490),
  ('17431784', 'Relojes', 'DV Smartwatch Redmi 5 Active Gris', 'XIAOMI', 17490),
  ('17815590', 'TV', 'DV Smart TV QLED 4K 50" Q65D 2024', 'SAMSUNG', 349800),
  ('17822809', 'TV', 'DV Smart TV LG 55" OLED evo AI C6', 'LG', 1399990),
  ('17714327', 'Computación', 'DV Multifuncional Epson L3210', 'EPSON', 97400),
  ('17714329', 'Computación', 'DV Multifuncional Epson L4260', 'EPSON', 104800),
  ('17819372', 'Computación', 'DV Multifuncional Epson L4360', 'EPSON', 139800),
  ('17657049', 'Computación', 'DV Impresora Multifuncional Canon Pixma G4110', 'CANON', 124800),
  ('17759038', 'Computación', 'DV Multifuncional Canon G-4110 E', 'CANON', 104800),
  ('17759039', 'Computación', 'DV Multifuncional Canon G-3170 WiFi Negra', 'CANON', 74900),
  ('17825068', 'Computación', 'DV Notebook Acer Core i3 12va 16GB 512GB', 'ACER', 259800),
  ('17556935', 'Computación', 'DV Notebook Lenovo 15ITL6 Core i5 8GB 256GB', 'LENOVO', 334800),
  ('17742507', 'Computación', 'DV Tablet Lenovo YT-J706X G90T 4GB 128GB 2K', 'LENOVO', 174800),
  ('17528199', 'Computación', 'DV Laptop HP 255 G7 AMD Athlon 3020e 8GB 1TB', 'HP', 299800),
  ('17775345', 'Computación', 'DV Multifuncional HP Smart Tank 580', 'HP', 79900),
  ('17825062', 'Computación', 'DV Notebook Gamer HP Victus 15-FB2019LA R7 RTX 4050', 'HP', 749800),
  ('17766980', 'Computación', 'DV MacBook Air Apple M1 256GB MGN93BE/A', 'APPLE', 270800),
  ('17826504', 'Computación', 'DV iPad Air M1 10.9" 256GB MM9P3CI/A', 'APPLE', 499800),
  ('17693992', 'Connect', 'DV Moto Edge 50 Pro 5G 512GB Lila', 'MOTOROLA', 299800),
  ('17710653', 'Connect', 'DV Moto Edge 50 Pro 5G 512GB Lila', 'MOTOROLA', 299800),
  ('17825070', 'Connect', 'DV Vivo Y11d 4+256GB Negro', 'VIVO', 139800),
  ('17132695', 'Connect', 'DV Samsung Z Flip 5 512GB Lavanda', 'SAMSUNG', 392800),
  ('17525432', 'Connect', 'DV Samsung Z Flip 5 256GB Lavanda', 'SAMSUNG', 289800),
  ('17574986', 'Connect', 'DV Samsung S23 Ultra 5G 512GB Black', 'SAMSUNG', 824800)
) v(sku, sub, nombre, marca, precio)
JOIN categories c ON c.nombre = 'DV'
ON CONFLICT (sku) DO UPDATE SET category_id = EXCLUDED.category_id, subcategoria = EXCLUDED.subcategoria,
  nombre = COALESCE(products.nombre, EXCLUDED.nombre), marca = COALESCE(products.marca, EXCLUDED.marca),
  precio_normal = COALESCE(products.precio_normal, EXCLUDED.precio_normal);

-- Stock de la hoja (1 c/u) mientras el stock en vivo no responda.
INSERT INTO stock_cache (sku, stock, store_name)
SELECT sku, 1, 'FALABELLA LOS DOMINICOS' FROM (VALUES
  ('17825064'),
  ('17825065'),
  ('17826205'),
  ('17431784'),
  ('17815590'),
  ('17822809'),
  ('17714327'),
  ('17714329'),
  ('17819372'),
  ('17657049'),
  ('17759038'),
  ('17759039'),
  ('17825068'),
  ('17556935'),
  ('17742507'),
  ('17528199'),
  ('17775345'),
  ('17825062'),
  ('17766980'),
  ('17826504'),
  ('17693992'),
  ('17710653'),
  ('17825070'),
  ('17132695'),
  ('17525432'),
  ('17574986')
) v(sku)
ON CONFLICT (sku) DO NOTHING;
