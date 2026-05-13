import React from 'react';

/**
 * Apple-style real-time auto-scaling SVG Line Chart inside a glass panel
 */
export const RealtimeChart = ({
  data = [],
  dataKey = 'value',
  secondaryKey = null,
  title = 'Real-time Chart',
  color = '#a78bfa',
  secondaryColor = '#38bdf8',
  yLabel = '',
}) => {
  const width = 400;
  const height = 180;
  const padding = { top: 20, right: 15, bottom: 25, left: 50 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const validData = data.filter(d => d && typeof d.t === 'number' && typeof d[dataKey] === 'number');

  const minT = validData.length > 0 ? validData[0].t : 0;
  const maxT = validData.length > 0 ? validData[validData.length - 1].t : 10;
  const rangeT = maxT - minT === 0 ? 1 : maxT - minT;

  let minY = 0;
  let maxY = 1;

  if (validData.length > 0) {
    const vals = validData.map(d => d[dataKey]);
    if (secondaryKey) {
      vals.push(...validData.map(d => d[secondaryKey] || 0));
    }
    const computedMin = Math.min(...vals);
    const computedMax = Math.max(...vals);
    minY = computedMin < 0 ? computedMin * 1.1 : 0;
    maxY = computedMax > 0 ? computedMax * 1.1 : 1;
    if (maxY === minY) maxY = minY + 1;
  }

  const rangeY = maxY - minY;

  const mapX = (t) => padding.left + ((t - minT) / rangeT) * chartWidth;
  const mapY = (y) => padding.top + chartHeight - ((y - minY) / rangeY) * chartHeight;

  const buildPath = (key) => {
    if (validData.length === 0) return '';
    return validData.reduce((acc, d, i) => {
      const ptX = mapX(d.t).toFixed(1);
      const ptY = mapY(d[key]).toFixed(1);
      return i === 0 ? `M ${ptX} ${ptY}` : `${acc} L ${ptX} ${ptY}`;
    }, '');
  };

  const primaryPath = buildPath(dataKey);
  const secondaryPath = secondaryKey ? buildPath(secondaryKey) : '';

  const lastPoint = validData[validData.length - 1];
  const currentVal = lastPoint ? lastPoint[dataKey] : 0;
  const currentSecVal = lastPoint && secondaryKey ? lastPoint[secondaryKey] : null;

  return (
    <div className="glass-panel p-3 rounded-xl flex flex-col w-full text-left select-none">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-[10px] font-semibold tracking-wider text-white/35 uppercase">{title}</span>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 font-mono tabular-nums" style={{ color }}>
            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: color }}></span>
            {currentVal.toFixed(2)} {yLabel}
          </span>
          {secondaryKey && currentSecVal !== null && (
            <span className="flex items-center gap-1 font-mono tabular-nums" style={{ color: secondaryColor }}>
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: secondaryColor }}></span>
              {currentSecVal.toFixed(2)} {yLabel}
            </span>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {/* Subtle grid */}
          <line
            x1={padding.left} y1={mapY(0)}
            x2={width - padding.right} y2={mapY(0)}
            stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" strokeWidth="1"
          />
          <line
            x1={padding.left} y1={padding.top}
            x2={padding.left} y2={height - padding.bottom}
            stroke="rgba(255,255,255,0.04)" strokeWidth="1"
          />
          <line
            x1={padding.left} y1={height - padding.bottom}
            x2={width - padding.right} y2={height - padding.bottom}
            stroke="rgba(255,255,255,0.04)" strokeWidth="1"
          />

          {/* Y Axis Labels */}
          <text x={padding.left - 6} y={padding.top + 4} fill="rgba(255,255,255,0.2)" fontSize="9" textAnchor="end" fontFamily="Inter, sans-serif">
            {maxY.toFixed(1)}
          </text>
          <text x={padding.left - 6} y={mapY(0) + 3} fill="rgba(255,255,255,0.2)" fontSize="9" textAnchor="end" fontFamily="Inter, sans-serif">
            0
          </text>
          <text x={padding.left - 6} y={height - padding.bottom} fill="rgba(255,255,255,0.2)" fontSize="9" textAnchor="end" fontFamily="Inter, sans-serif">
            {minY.toFixed(1)}
          </text>

          {/* X Axis Labels */}
          <text x={padding.left} y={height - 10} fill="rgba(255,255,255,0.2)" fontSize="9" textAnchor="middle" fontFamily="Inter, sans-serif">
            {minT.toFixed(1)}s
          </text>
          <text x={width - padding.right} y={height - 10} fill="rgba(255,255,255,0.2)" fontSize="9" textAnchor="middle" fontFamily="Inter, sans-serif">
            {maxT.toFixed(1)}s
          </text>

          {/* Data Paths */}
          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-80"
            />
          )}

          {primaryPath && (
            <path
              d={primaryPath}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Indicator dots */}
          {lastPoint && (
            <>
              <circle
                cx={mapX(lastPoint.t)}
                cy={mapY(lastPoint[dataKey])}
                r="3"
                fill={color}
                className="animate-pulse"
              />
              {secondaryKey && (
                <circle
                  cx={mapX(lastPoint.t)}
                  cy={mapY(lastPoint[secondaryKey])}
                  r="3"
                  fill={secondaryColor}
                  className="animate-pulse"
                />
              )}
            </>
          )}
        </svg>
      </div>
    </div>
  );
};
