import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const INDIA = [20.5937, 78.9629];

export default function PlotMap({ points = [], onChange, crs = 'wgs84', readOnly = false }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pointsRef = useRef(points);
  const onChangeRef = useRef(onChange);
  const layerRef = useRef(null);

  pointsRef.current = points;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (crs !== 'wgs84') return undefined;
    const map = L.map(containerRef.current).setView(INDIA, 5);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    if (!readOnly && onChangeRef.current) {
      map.on('click', ({ latlng }) => {
        onChangeRef.current([
          ...pointsRef.current,
          [Number(latlng.lng.toFixed(7)), Number(latlng.lat.toFixed(7))],
        ]);
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [crs, readOnly]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const latLngs = points.map(([lng, lat]) => [lat, lng]);
    if (latLngs.length >= 3) {
      L.polygon(latLngs, { color: '#236044', fillColor: '#236044', fillOpacity: 0.3, weight: 2 }).addTo(layer);
    } else if (latLngs.length === 2) {
      L.polyline(latLngs, { color: '#236044', weight: 2 }).addTo(layer);
    }
    latLngs.forEach((latLng) => L.circleMarker(latLng, {
      radius: 5,
      color: '#174630',
      fillColor: '#ffffff',
      fillOpacity: 1,
      weight: 2,
    }).addTo(layer));

    if (readOnly && latLngs.length) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [24, 24], maxZoom: 16 });
    }
  }, [points, readOnly]);

  if (crs !== 'wgs84') {
    return <p className="muted small">This plot was saved using the old screen-grid format and has no real-world location.</p>;
  }

  return <div ref={containerRef} className="map" role="application" aria-label="Interactive OpenStreetMap plot map" />;
}

export function areaHaOf(points) {
  if (points.length < 3) return 0;
  const lat0 = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  const metresPerDegreeX = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const metresPerDegreeY = 110540;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [lon1, lat1] = points[i];
    const [lon2, lat2] = points[(i + 1) % points.length];
    sum += lon1 * metresPerDegreeX * lat2 * metresPerDegreeY
      - lon2 * metresPerDegreeX * lat1 * metresPerDegreeY;
  }
  return Math.abs(sum) / 2 / 10000;
}
