import React from 'react';

/**
 * Single liquid glass metric card
 */
export const MetricCard = ({ label, value, unit = '', color = '#a78bfa' }) => {
  return (
    <div
      className="glass-panel p-3 rounded-xl flex flex-col items-start justify-between"
      style={{ borderLeft: `3px solid ${color}40` }}
    >
      <span className="text-[10px] text-white/35 font-medium tracking-wide uppercase truncate w-full text-left">
        {label}
      </span>
      <div className="flex items-baseline gap-1 mt-1">
        <span className="text-lg font-bold font-mono tracking-tight tabular-nums" style={{ color }}>
          {typeof value === 'number' ? value.toFixed(2) : value}
        </span>
        {unit && <span className="text-[10px] text-white/25 font-semibold">{unit}</span>}
      </div>
    </div>
  );
};

/**
 * Grid container wrapping multiple metric cards
 */
export const MetricsDisplay = ({ metrics = [] }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 w-full">
      {metrics.map((m, idx) => (
        <MetricCard key={idx} {...m} />
      ))}
    </div>
  );
};
