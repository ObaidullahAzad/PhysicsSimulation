import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Apple-style glass preset pills
 */
export const PresetSelector = ({ presets = [], onSelectPreset }) => {
  if (!presets || presets.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 w-full my-2 text-left select-none">
      <span className="text-[10px] text-white/30 flex items-center gap-1 font-semibold uppercase tracking-wider">
        <Sparkles size={10} className="text-violet-400/70" /> Presets
      </span>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset, idx) => (
          <button
            key={idx}
            onClick={() => onSelectPreset(preset.params)}
            className="glass-btn text-[10px] py-1 px-2.5 text-white/50 hover:text-white/90 font-medium"
          >
            {preset.name}
          </button>
        ))}
      </div>
    </div>
  );
};
