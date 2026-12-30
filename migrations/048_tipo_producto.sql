-- Tipo de producto elegido a mano (al agregar un SKU desde un tipo). Si es NULL
-- se calcula por el nombre en src/utils/tipoProducto.js.
ALTER TABLE products ADD COLUMN IF NOT EXISTS tipo TEXT;

-- "Actualizar precios" de un tipo. category_id queda como respaldo para un
-- worker que todavía no conozca los tipos.
ALTER TABLE refresh_requests ADD COLUMN IF NOT EXISTS tipo TEXT;
