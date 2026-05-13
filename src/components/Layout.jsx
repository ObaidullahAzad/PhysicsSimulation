import React from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

/**
 * Root layout with Apple iOS mesh-gradient wallpaper and floating ambient orbs
 */
export const Layout = ({
  children,
  activeTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  slowMoEnabled,
  onToggleSlowMo,
  onExportCsv,
}) => {
  return (
    <div className="flex flex-col w-full min-h-screen text-white overflow-hidden relative">
      {/* Floating ambient light orbs behind the glass layers */}
      <div className="absolute top-[-8%] left-[-5%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-violet-600/30 via-fuchsia-500/15 to-transparent blur-[100px] pointer-events-none animate-liquid-1 z-0"></div>

      <div className="absolute bottom-[-8%] right-[-5%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tl from-cyan-500/25 via-blue-500/10 to-transparent blur-[100px] pointer-events-none animate-liquid-2 z-0"></div>

      <div className="absolute top-[25%] right-[15%] w-[35vw] h-[35vw] rounded-full bg-emerald-500/8 blur-[120px] pointer-events-none animate-liquid-1 z-0" style={{ animationDelay: '-7s' }}></div>

      <div className="absolute bottom-[20%] left-[10%] w-[25vw] h-[25vw] rounded-full bg-amber-500/8 blur-[100px] pointer-events-none animate-liquid-2 z-0" style={{ animationDelay: '-12s' }}></div>

      <Header
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        slowMoEnabled={slowMoEnabled}
        onToggleSlowMo={onToggleSlowMo}
        onExportCsv={onExportCsv}
      />

      <div className="flex flex-col lg:flex-row flex-1 w-full max-w-[1700px] mx-auto overflow-hidden relative z-10">
        <Sidebar activeTab={activeTab} onSelectTab={onSelectTab} />
        <main className="flex-1 flex flex-col overflow-y-auto overflow-x-hidden p-3 lg:p-5 z-10">
          {children}
        </main>
      </div>
    </div>
  );
};
