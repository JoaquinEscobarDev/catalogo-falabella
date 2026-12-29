-- Productos del inventario del 27-dic que la web no muestra (sin stock online):
-- se les pone nombre, marca, precio e imagen según la hoja de tienda. Solo si
-- siguen sin datos; cuando la web responda, el refresh los reemplaza.
UPDATE products p SET nombre = v.nombre, marca = v.marca, precio_normal = v.precio,
  imagen = COALESCE(p.imagen, 'https://media.falabella.com/falabellaCL/' || v.sku || '_1/public?width=500&height=500&fit=inside')
FROM (VALUES
  ('17764879', 'Smart Band 11 Active Gris', 'XIAOMI', 29990),
  ('17776932', 'Apple Watch SE 3 40mm Midnight S/M', 'APPLE', 319990),
  ('17776936', 'Apple Watch SE 3 44mm Midnight S/M', 'APPLE', 349990),
  ('17230089', 'Huawei Watch GT 5 46mm Azul', 'HUAWEI', 249990),
  ('17230095', 'Huawei Watch GT 5 41mm Azul', 'HUAWEI', 249990),
  ('17284714', 'Smartwatch Redmi Watch 5 Lite Oro', 'XIAOMI', 59990),
  ('17450005', 'Huawei Watch Fit 4 Purple', 'HUAWEI', 169990),
  ('17584363', 'Apple Watch S11 42mm Rose Gold S/M', 'APPLE', 569990),
  ('17585698', 'Smartband Xiaomi 9 Active Green', 'XIAOMI', 26990),
  ('17687666', 'Huawei Band 11 Morado', 'HUAWEI', 44990),
  ('80725441', 'MacBook Neo 13" 8GB 256GB Plata', 'APPLE', 949990),
  ('17654093', 'Motorola G06 4+256GB Verde', 'MOTOROLA', 179990),
  ('17654095', 'Motorola G35 4+256GB Gris', 'MOTOROLA', 229990),
  ('17558932', 'Vivo V60 Lite 5G 8+256GB Rosado', 'VIVO', 409990),
  ('17623502', 'Vivo Y21d 6+256GB Morado', 'VIVO', 229990)
) v(sku, nombre, marca, precio)
WHERE p.sku = v.sku AND p.nombre IS NULL;

-- Huawei Fit 4 Gray: estaba en la hoja de Wearables y faltaba en el catálogo.
INSERT INTO products (sku, category_id)
SELECT '17450003', id FROM categories WHERE nombre = 'Relojes'
ON CONFLICT (sku) DO NOTHING;
