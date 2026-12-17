-- Puestos semanales: la jefa carga el turno de la semana (quién trabaja cada
-- día y quién sale temprano) y la página reparte a cada persona en una zona.
CREATE TABLE IF NOT EXISTS accesos (
  rol         TEXT PRIMARY KEY,
  codigo_hash TEXT NOT NULL
);
INSERT INTO accesos (rol, codigo_hash) VALUES ('jefa', 'd8362216fc6e8f6ff40cc792:da3c2062ff73493821f82297b82bdfefb2ccd3e054aa8d0fdb2e6deb4a6e763c')
ON CONFLICT (rol) DO NOTHING;

CREATE TABLE IF NOT EXISTS puestos_semana (
  semana      DATE PRIMARY KEY,          -- lunes de la semana
  turno       JSONB NOT NULL,            -- { persona: ['N'|'T'|'L' x 7] }
  asignacion  JSONB NOT NULL,            -- { persona: [zona|null x 7] }
  actualizado TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
