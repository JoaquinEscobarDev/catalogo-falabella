-- Garmin Smartwatch Forerunner 165 (negro) en Relojes.
INSERT INTO products (sku, category_id)
SELECT '17363752', c.id FROM categories c WHERE c.nombre = 'Relojes'
ON CONFLICT (sku) DO NOTHING;
