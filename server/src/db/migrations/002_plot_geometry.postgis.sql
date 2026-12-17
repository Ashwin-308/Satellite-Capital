CREATE EXTENSION IF NOT EXISTS postgis;
ALTER TABLE plots ADD COLUMN IF NOT EXISTS geom geometry(Polygon, 4326);
UPDATE plots
SET geom = ST_SetSRID(
  ST_GeomFromGeoJSON(
    jsonb_build_object(
      'type', 'Polygon',
      'coordinates', jsonb_build_array(polygon || jsonb_build_array(polygon -> 0))
    )::text
  ),
  4326
)
WHERE crs = 'wgs84' AND jsonb_typeof(polygon) = 'array' AND jsonb_array_length(polygon) >= 3;
CREATE INDEX IF NOT EXISTS plots_geom_gix ON plots USING GIST (geom);
