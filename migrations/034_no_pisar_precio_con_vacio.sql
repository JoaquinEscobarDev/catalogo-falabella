-- Si una actualización trae la ficha sin ningún precio (los DV_ y productos sin
-- venta online tienen ficha en la web pero sin precio), se conservan nombre,
-- marca, precios e imagen que ya había (p. ej. cargados desde la hoja de tienda).
-- Va en la base para que valga también para el worker del teléfono/PC, que
-- corre su propia copia del código.
CREATE OR REPLACE FUNCTION conservar_datos_sin_precio() RETURNS trigger AS $$
BEGIN
  IF NEW.precio_normal IS NULL AND NEW.precio_oferta IS NULL AND NEW.precio_cmr IS NULL
     AND (OLD.precio_normal IS NOT NULL OR OLD.precio_oferta IS NOT NULL OR OLD.precio_cmr IS NOT NULL) THEN
    NEW.nombre        := OLD.nombre;
    NEW.marca         := OLD.marca;
    NEW.precio_normal := OLD.precio_normal;
    NEW.precio_oferta := OLD.precio_oferta;
    NEW.precio_cmr    := OLD.precio_cmr;
    NEW.imagen        := COALESCE(NEW.imagen, OLD.imagen);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_conservar_sin_precio ON products;
CREATE TRIGGER products_conservar_sin_precio
  BEFORE UPDATE OF precio_normal, precio_oferta, precio_cmr ON products
  FOR EACH ROW EXECUTE FUNCTION conservar_datos_sin_precio();
