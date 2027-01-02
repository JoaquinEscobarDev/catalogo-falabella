-- Categoría Perfumes. La subcategoría de cada producto es su cuadro (Mujer,
-- Hombre…). Los perfumes devueltos van en DV con subcategoría 'Perfumes'.
INSERT INTO categories (nombre) VALUES ('Perfumes') ON CONFLICT (nombre) DO NOTHING;
