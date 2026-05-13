import React from 'react';
import { Rocket, CircleDot, Component, Waves } from 'lucide-react';

/**
 * Apple-style frosted glass Sidebar with pill-shaped active tabs
 */
export const Sidebar = ({ activeTab, onSelectTab }) => {
  const tabs = [
    { id: 'projectile', label: 'Projectile', icon: Rocket, accent: '#a78bfa' },
    { id: 'pendulum', label: 'Pendulum', icon: CircleDot, accent: '#38bdf8' },
    { id: 'collision', label: 'Collision', icon: Component, accent: '#34d399' },
    { id: 'spring', label: 'Spring-Mass', icon: Waves, accent: '#fbbf24' },
  ];

  return (
    <aside className="w-full lg:w-56 glass-sidebar border-b lg:border-b-0 lg:border-r border-white/[0.06] p-2.5 flex lg:flex-col gap-1 overflow-x-auto select-none shrink-0 z-20">
      <span className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.12em] px-2.5 py-1.5 hidden lg:block text-left">
        Simulations
      </span>

      <div className="flex lg:flex-col gap-1 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium text-left whitespace-nowrap relative transition-all ${
                isActive
                  ? 'glass-tab-active text-white font-semibold'
                  : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]'
              }`}
            >
              <Icon
                size={15}
                style={{ color: isActive ? tab.accent : undefined }}
                className={!isActive ? 'opacity-50' : ''}
              />
              <span>{tab.label}</span>
              {/* Active dot indicator */}
              {isActive && (
                <span
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full hidden lg:block"
                  style={{ backgroundColor: tab.accent, boxShadow: `0 0 6px ${tab.accent}` }}
                />
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
