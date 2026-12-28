-- Productos de los listados de inventario de la tienda (27-12-2026) que faltaban.

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, NULL
FROM (VALUES ('17764878'), ('17764879'), ('17775932'), ('17775933'), ('17776932'), ('17776936'), ('17776942'), ('80688171'), ('883997617'), ('883997621'), ('15970235'), ('16322011'), ('16696445'), ('17032337'), ('17032338'), ('17230089'), ('17230095'), ('17284714'), ('17363751'), ('17387969'), ('17387970'), ('17450005'), ('17514481'), ('17540932'), ('17563887'), ('17572939'), ('17584363'), ('17585698'), ('17687666'), ('17713257'), ('17713259'), ('17758594'), ('17764871'), ('17764873'), ('17764874'), ('17764876'), ('17764877')) AS v(sku)
JOIN categories c ON c.nombre = 'Relojes'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, NULL
FROM (VALUES ('16502293'), ('16570989'), ('16916149'), ('17525985'), ('17548865'), ('5686606'), ('6859205'), ('7389076'), ('80659271'), ('80787953'), ('80795089'), ('80799374')) AS v(sku)
JOIN categories c ON c.nombre = 'Consolas'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, NULL
FROM (VALUES ('80744721'), ('80640656'), ('80742729'), ('80751593'), ('17185043'), ('80725428'), ('80725430'), ('80150574'), ('80758963'), ('80768190'), ('80799597'), ('17310496'), ('17521765'), ('17521767'), ('80523452'), ('80523464'), ('80758775'), ('80758811'), ('80758818'), ('80874632')) AS v(sku)
JOIN categories c ON c.nombre = 'TV'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Impresoras'
FROM (VALUES ('16876303'), ('6713826'), ('80873408')) AS v(sku)
JOIN categories c ON c.nombre = 'Computación'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Tintas'
FROM (VALUES ('16101706'), ('16101707'), ('16101708'), ('6540136'), ('6540297'), ('6540307'), ('6540314'), ('6905427'), ('6905940'), ('6906138'), ('6906140'), ('15139514'), ('15139515'), ('15139516'), ('15139538'), ('5189680'), ('5189685'), ('5189696'), ('5189698'), ('17297265'), ('17297266'), ('17297267'), ('17297268'), ('17297269'), ('17297270'), ('17297271'), ('4740791'), ('4740792'), ('4740793'), ('6630660'), ('13211279'), ('5617455'), ('5617590'), ('5617767')) AS v(sku)
JOIN categories c ON c.nombre = 'Computación'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Computadores'
FROM (VALUES ('80800089'), ('80817949'), ('80842710'), ('17461851'), ('15108797'), ('16936049'), ('17423627'), ('80726514'), ('80836097'), ('80725441')) AS v(sku)
JOIN categories c ON c.nombre = 'Computación'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, 'Tablets'
FROM (VALUES ('17331552'), ('17407632')) AS v(sku)
JOIN categories c ON c.nombre = 'Computación'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, category_id, subcategoria)
SELECT v.sku, c.id, NULL
FROM (VALUES ('17536132'), ('17632413'), ('17654093'), ('17654095'), ('17714320'), ('17558932'), ('17623502'), ('17691613'), ('17722121'), ('17792816'), ('17792817'), ('17812580'), ('17812581'), ('17619333'), ('17619334'), ('17716712'), ('17558926'), ('17558929'), ('17586084')) AS v(sku)
JOIN categories c ON c.nombre = 'Connect'
ON CONFLICT (sku) DO NOTHING;
