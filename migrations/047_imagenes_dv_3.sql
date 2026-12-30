-- Imágenes para 3 DV más, desde Sodimac (panel Wurden), la ficha de Gama Senza GL2000 y Notebookcheck (HP 255 G7).
UPDATE products p SET imagen = v.img FROM (VALUES
  ('17749170','https://media.falabella.com/sodimacCL/394932X_01/public?width=500&height=500&fit=inside'),
  ('17705211','https://media.falabella.com/falabellaCL/6370095_1/public?width=500&height=500&fit=inside'),
  ('17528199','https://www.notebookcheck.net/fileadmin/Notebooks/HP/255_G7-159P1EA/4zu3_HP_255_G7.jpg')
) v(sku, img)
WHERE p.sku = v.sku AND p.imagen IS NULL;
