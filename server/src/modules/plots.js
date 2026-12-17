import { Router } from 'express';
import { wrap, HttpError } from '../core/http.js';
import { areaHa, polygonsOverlap, validPolygon } from '../core/geometry.js';

const present = (p) => ({ id: p.id, name: p.name, crop: p.crop, polygon: p.polygon, crs: p.crs, areaHa: Number(p.area_ha) });
const geoJsonPolygon = (polygon) => JSON.stringify({
  type: 'Polygon',
  coordinates: [[...polygon, polygon[0]]],
});
const overlapError = () => new HttpError(409, 'This plot overlaps a plot that is already registered. Redraw it, or contact support if you think this is a mistake.', 'OVERLAP');

export default {
  name: 'plots',
  create({ db, auth, audit, policy }) {
    const r = Router();
    r.use(auth.authenticate, auth.requirePerm('plot:own'));

    r.get('/', wrap(async (req, res) => {
      const { rows } = await db.query('select * from plots where user_id = $1 order by id desc', [req.user.id]);
      res.json(rows.map(present));
    }));

    r.post('/', wrap(async (req, res) => {
      const { name, crop, polygon, crs = 'local' } = req.body;
      if (!name || !name.trim()) throw new HttpError(400, 'Give the plot a name.');
      if (!policy.crops[crop]) throw new HttpError(400, 'Choose a supported crop.');
      if (!['local', 'wgs84'].includes(crs)) throw new HttpError(400, 'Unsupported coordinate system.');
      if (db.supportsPostgis && crs !== 'wgs84') throw new HttpError(400, 'Plot boundaries must use real map coordinates.');
      if (!validPolygon(polygon)) throw new HttpError(400, 'Mark at least 3 corners of the plot.');
      if (crs === 'wgs84' && polygon.some(([lon, lat]) => lon < -180 || lon > 180 || lat < -90 || lat > 90)) {
        throw new HttpError(400, 'Plot corners must be valid longitude and latitude coordinates.');
      }
      let area = areaHa(polygon, crs);
      if (area < 0.05) throw new HttpError(400, 'This plot is too small to map. Mark a larger area.');
      const geoJson = crs === 'wgs84' ? geoJsonPolygon(polygon) : null;
      if (db.supportsPostgis) {
        const measured = await db.query(
          'select ST_Area(shape::geography) / 10000 as area_ha, ST_IsValid(shape) as valid from (select ST_SetSRID(ST_GeomFromGeoJSON($1::json), 4326) as shape) candidate',
          [geoJson],
        );
        if (!measured.rows[0].valid) throw new HttpError(400, 'The plot boundary crosses itself. Redraw the boundary without crossing lines.');
        area = Number(measured.rows[0].area_ha);
      }
      if (area < 0.05) throw new HttpError(400, 'This plot is too small to map. Mark a larger area.');
      if (db.supportsPostgis) {
        const overlap = await db.query(
          "with candidate as (select ST_SetSRID(ST_GeomFromGeoJSON($1::json), 4326) as geom) select plots.id from plots, candidate where plots.geom && candidate.geom and ST_Relate(plots.geom, candidate.geom, 'T********') limit 1",
          [geoJson],
        );
        if (overlap.rows.length) throw overlapError();
      } else {
        const others = await db.query('select id, polygon, crs from plots');
        if (others.rows.some((o) => o.crs === crs && polygonsOverlap(polygon, o.polygon))) throw overlapError();
      }
      const { rows } = db.supportsPostgis
        ? await db.query(
          'insert into plots (user_id, name, crop, polygon, crs, area_ha, geom) values ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_GeomFromGeoJSON($7::json), 4326)) returning *',
          [req.user.id, name.trim(), crop, JSON.stringify(polygon), crs, area, geoJson],
        )
        : await db.query(
          'insert into plots (user_id, name, crop, polygon, crs, area_ha) values ($1, $2, $3, $4, $5, $6) returning *',
          [req.user.id, name.trim(), crop, JSON.stringify(polygon), crs, area],
        );
      await audit(req.user.id, 'plot.create', 'plot', rows[0].id, { areaHa: area });
      res.status(201).json(present(rows[0]));
    }));
    return r;
  },
};
