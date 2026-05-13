import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

/**
 * Apple-style parameter slider with custom glass thumb
 */
export const SliderControl = ({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  accentColor = '#a78bfa',
}) => {
  // Calculate fill percentage for visual track fill
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col gap-1.5 w-full text-left my-1.5 select-none">
      <div className="flex justify-between items-center text-[11px]">
        <span className="text-white/50 font-medium">{label}</span>
        <span className="font-mono text-white/90 font-semibold tabular-nums">
          {typeof value === 'number' && value % 1 !== 0 ? value.toFixed(1) : value}
          {unit && <span className="text-white/30 ml-0.5 font-normal">{unit}</span>}
        </span>
      </div>
      <div className="relative w-full h-[18px] flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full cursor-pointer"
          style={{
            background: `linear-gradient(to right, ${accentColor}88 0%, ${accentColor} ${pct}%, rgba(255,255,255,0.08) ${pct}%, rgba(255,255,255,0.08) 100%)`,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Reusable Switch Toggle
 */
export const ToggleControl = ({ label, checked, onChange, accentColor = '#a78bfa' }) => {
  return (
    <label className="flex items-center justify-between cursor-pointer w-full my-2 select-none">
      <span className="text-[11px] text-white/50 font-medium">{label}</span>
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div
          className="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all after:shadow-md"
          style={{ backgroundColor: checked ? accentColor : 'rgba(255,255,255,0.1)' }}
        ></div>
      </div>
    </label>
  );
};

/**
 * Apple-style simulation play/reset controls
 */
export const SimulationControls = ({ isPlaying, onTogglePlay, onReset }) => {
  return (
    <div className="flex items-center gap-2 w-full mt-3 pt-3 border-t border-white/[0.06]">
      <button
        onClick={onTogglePlay}
        className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-semibold text-[12px] transition-all ${
          isPlaying
            ? 'glass-btn text-amber-300 border-amber-400/20'
            : 'bg-gradient-to-b from-violet-500 to-violet-600 text-white shadow-lg'
        }`}
        style={!isPlaying ? { boxShadow: '0 4px 16px rgba(120,80,255,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' } : {}}
      >
        {isPlaying ? (
          <>
            <Pause size={13} /> Pause
          </>
        ) : (
          <>
            <Play size={13} className="fill-current" /> Start
          </>
        )}
      </button>

      <button
        onClick={onReset}
        title="Reset"
        className="glass-btn flex items-center justify-center p-2.5 text-white/40 hover:text-white/80"
      >
        <RotateCcw size={14} />
      </button>
    </div>
  );
};
