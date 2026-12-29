-- Huawei Fit 4 Gray (17450003): la web no lo muestra; datos de la hoja del 27-dic.
UPDATE products SET nombre = 'Huawei Watch Fit 4 Gray', marca = 'HUAWEI', precio_normal = 169990,
  imagen = COALESCE(imagen, 'https://media.falabella.com/falabellaCL/17450003_1/public?width=500&height=500&fit=inside')
WHERE sku = '17450003' AND nombre IS NULL;
