import { useId, type CSSProperties } from 'react';

const facets = [
  ['0,-112 -54,-65 -32,7 9,63 23,-9', '#9d2448'],
  ['0,-112 53,-65 33,2 23,-9', '#f44d64'],
  ['53,-65 70,-6 33,2', '#731635'],
  ['70,-6 53,54 9,63 33,2', '#3b132c'],
  ['53,54 3,106 9,63', '#8e2246'],
  ['3,106 -56,54 -32,7 9,63', '#561735'],
  ['-56,54 -72,-10 -54,-65 -32,7', '#351527'],
  ['-54,-65 0,-112 -10,-59 -32,7', '#ff6274'],
] as const;
const cracks = ['M0-105 -10-59 13-32 -3 1 21 18 9 58 3 99', 'M-63-15 -32 7 -3 1', 'M13-32 33 2 66-7', 'M21 18 38 32 52 53'];
const arcs = ['M-125-38 -96-55 -85-35 -57-57','M55-69 83-85 94-60 123-50','M53 51 83 44 105 65 127 54','M-57 52 -83 76 -99 57 -130 71'];
const debris = Array.from({ length: 44 }, (_, i) => {
  const angle = i * 2.39996;
  const distance = 75 + (i * 29 % 115);
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * .74, size: 2 + i % 9, delay: i * 41 % 370, turn: (i % 2 ? -1 : 1) * (65 + i * 19 % 200) };
});
const bursts = [[-43,-49,26],[17,-68,21],[46,-26,32],[-25,1,26],[54,25,23],[-40,50,19],[20,58,33],[-8,21,47]];

export function EndingCore({ progress, visible, stage }: { progress: number; visible: boolean; stage: string }) {
  const id = useId();
  const fill = (suffix: string) => `url(#${id}-${suffix})`;
  return <div className="act4-ending__core" data-awake={visible || undefined}
    style={{ '--erasure': progress } as CSSProperties} aria-hidden="true">
    <svg viewBox="0 0 380 300" shapeRendering="crispEdges">
      <defs>
        <radialGradient id={`${id}-heat`}><stop stopColor="#fff4e5" /><stop offset=".2" stopColor="#ff9a89" /><stop offset=".52" stopColor="#f42c5e" stopOpacity=".65" /><stop offset="1" stopColor="#8b103e" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-blue`}><stop stopColor="#fff" /><stop offset=".35" stopColor="#9de8ff" stopOpacity=".84" /><stop offset="1" stopColor="#466fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-facet`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#110610" /><stop offset=".43" stopColor="#842044" stopOpacity=".05" /><stop offset="1" stopColor="#100817" stopOpacity=".88" /></linearGradient>
      </defs>
      <g transform="translate(190 146)">
        <ellipse className="act4-core__haze" rx="153" ry="125" fill={fill('heat')} />
        <g className="act4-core__rings" fill="none">
          <ellipse rx="145" ry="51" transform="rotate(-12)" strokeDasharray="111 12 25 37 80 16" />
          <ellipse rx="118" ry="37" transform="rotate(19)" strokeDasharray="46 8 10 17 100 28" />
          <circle r="119" strokeDasharray="1 12" />
        </g>
        <g className="act4-ending__crystal">
          {facets.map(([points, color], i) => <g key={points} className="act4-core__facet"
            style={{ '--dx': `${(i - 4) * 17}px`, '--dy': `${(i % 3 - 1) * 47}px`, '--lag': `${i * 85}ms` } as CSSProperties}>
            <polygon points={points} fill={color} stroke="#ec6a88" strokeWidth=".6" />
            <polygon points={points} fill={fill('facet')} />
          </g>)}
          <ellipse className="act4-core__heart" rx="60" ry="89" fill={fill('heat')} />
          <g className="act4-core__circuit"><path d="M-51-53 -34-34 -39-11 -23 4 M37-55 24-26 36-14 55-20 M-38 45 -25 36 -12 46 -8 70 M14 57 31 42 44 44" /></g>
          <g className="act4-ending__crack">{cracks.map((d) => <path key={d} d={d} pathLength="1" />)}</g>
        </g>
        <g className="act4-core__arcs">{arcs.map((d) => <path key={d} d={d} />)}</g>
        {debris.map(({ x, y, size, delay, turn }, i) => <g key={i} transform={`translate(${x} ${y})`}>
          <path className="act4-ending__shard" d={`M0 ${-size} ${size} 0 0 ${size * .6} ${-size * .6} 0Z`}
            style={{ '--dx': `${x}px`, '--dy': `${y}px`, '--lag': `${delay}ms`, '--turn': `${turn}deg` } as CSSProperties} />
        </g>)}
        {stage === 'cascade' && bursts.map(([x, y, radius], i) => <g key={i} transform={`translate(${x} ${y})`}>
          <g className="act4-core__burst" style={{ '--lag': `${(i * 103 + i % 3 * 44)}ms` } as CSSProperties}>
            <circle r={radius} fill={fill('heat')} />
            <circle r={radius * .72} fill="none" stroke="#ffb3a4" strokeWidth="1.8" />
          </g>
        </g>)}
        {stage === 'rupture' && <g className="act4-core__blast">
          <circle r="166" fill={fill('blue')} className="act4-core__nova" />
          {[0,1,2].map((i) => <circle key={i} r={58 + i * 28} className="act4-core__wave"
            style={{ '--lag': `${i * 88}ms` } as CSSProperties} />)}
          <g className="act4-core__rays">{[0,1,2,3,4,5,6,7,8,9].map((i) => <path key={i}
            transform={`rotate(${i * 36 + i % 3 * 4})`} d={`M-2 1 0 ${-175 - (i * 7 % 55)} 3 1Z`} />)}</g>
        </g>}
      </g>
    </svg>
  </div>;
}
