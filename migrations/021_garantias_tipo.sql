-- Tipo de producto (subclase GEXT, ej. J11110101 = Televisión) de cada
-- garantía anotada: con él se calcula la comisión (valor sin IVA × %).
ALTER TABLE garantias_ventas ADD COLUMN IF NOT EXISTS tipo VARCHAR(12);
