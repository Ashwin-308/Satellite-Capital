/** Monthly crop-health index (NDVI) for each past season. seasons = number[][12]. */
export default function NdviChart({ seasons }) {
  const x = (i) => 38 + i * 25.6;
  const y = (v) => 130 - v * 110;
  return (
    <figure className="chart">
      <svg viewBox="0 0 320 150" role="img" aria-label="Crop health by month for the last three seasons">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1="28" x2="312" y1={y(v)} y2={y(v)} className="grid" />
            <text x="2" y={y(v) + 3} className="axis">{v.toFixed(2)}</text>
          </g>
        ))}
        {'JFMAMJJASOND'.split('').map((m, i) => <text key={i} x={x(i) - 3} y="145" className="axis">{m}</text>)}
        {seasons.map((s, k) => (
          <polyline key={k} fill="none" className={`line l${k}`} strokeWidth={k === seasons.length - 1 ? 2.5 : 1.5} points={s.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        ))}
      </svg>
      <figcaption>Crop health by month. Grey: two seasons ago, blue: last season, green: latest.</figcaption>
    </figure>
  );
}
