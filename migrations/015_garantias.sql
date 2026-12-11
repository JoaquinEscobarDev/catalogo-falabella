-- Garantías extendidas vendidas por día y por vendedor.
-- El código de vendedor se guarda con hash (scrypt "salt:hash"), nunca en texto.
CREATE TABLE IF NOT EXISTS vendedores (
  id          SERIAL PRIMARY KEY,
  nombre      TEXT NOT NULL UNIQUE,
  codigo_hash TEXT NOT NULL,
  orden       INTEGER NOT NULL DEFAULT 0,
  activo      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS garantias_ventas (
  id          SERIAL PRIMARY KEY,
  vendedor_id INTEGER NOT NULL REFERENCES vendedores(id),
  fecha       DATE NOT NULL,
  cantidad    INTEGER NOT NULL CHECK (cantidad > 0 AND cantidad <= 100),
  monto       INTEGER CHECK (monto IS NULL OR monto >= 0),
  nota        TEXT,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_garantias_fecha ON garantias_ventas(fecha);

INSERT INTO vendedores (nombre, codigo_hash, orden) VALUES
  ('Juan Pablo', '6f806eb245ef0080a80bf87b:0add0e14d695687b55c7df3261d248f130d9f77c883b7a175993f50bedf3a313', 1),
  ('Jairo',      '2e134cc76b64eaede4810bb9:63b5a10ccb46b7dc6b157c4c1ac114f014156e823708fa50111af92e9f6a5560', 2),
  ('Joaquín',    'ad6f7b3eedd0f816a01fe7e1:3dcc15f63c9aec11d83d2232b4003e4efb922ee64f1ed99dd476cdd6fa26ead4', 3)
ON CONFLICT (nombre) DO NOTHING;
