import React from 'react';
import { Atom, Volume2, VolumeX, Snail, Maximize2, Download } from 'lucide-react';

/**
 * Apple-style frosted glass Header bar
 */
export const Header = ({
  soundEnabled,
  onToggleSound,
  slowMoEnabled,
  onToggleSlowMo,
  onExportCsv,
}) => {
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  return (
    <header className="w-full h-13 glass-header px-4 lg:px-6 flex items-center justify-between z-30 select-none" style={{ height: 52 }}>
      {/* Brand */}
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-[10px] bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white/90" style={{ boxShadow: '0 2px 8px rgba(120,80,255,0.3)' }}>
          <Atom size={15} strokeWidth={2.5} />
        </div>
        <span className="text-[13px] font-semibold text-white/90 tracking-tight">physicssimu</span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5">
        {/* Slow Motion */}
        <button
          onClick={onToggleSlowMo}
          title="Toggle Slow-Motion (0.25×)"
          className={`glass-btn flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium ${
            slowMoEnabled
              ? 'text-cyan-300 border-cyan-500/30'
              : 'text-white/50 hover:text-white/80'
          }`}
          style={slowMoEnabled ? { boxShadow: '0 0 16px rgba(6,182,212,0.2), inset 0 1px 0 rgba(255,255,255,0.1)' } : {}}
        >
          <Snail size={13} className={slowMoEnabled ? 'animate-bounce' : ''} />
          <span className="hidden md:inline">{slowMoEnabled ? '0.25×' : '1×'}</span>
        </button>

        {/* Sound */}
        <button
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute Audio' : 'Enable Audio'}
          className={`glass-btn p-1.5 ${
            soundEnabled ? 'text-violet-300' : 'text-white/40 hover:text-white/70'
          }`}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        {/* Export */}
        <button
          onClick={onExportCsv}
          title="Export CSV"
          className="glass-btn flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-white/50 hover:text-white/80"
        >
          <Download size={13} />
          <span className="hidden sm:inline">CSV</span>
        </button>

        {/* Fullscreen */}
        <button
          onClick={toggleFullscreen}
          title="Fullscreen"
          className="glass-btn p-1.5 text-white/40 hover:text-white/70 hidden sm:inline-flex"
        >
          <Maximize2 size={13} />
        </button>
      </div>
    </header>
  );
};
