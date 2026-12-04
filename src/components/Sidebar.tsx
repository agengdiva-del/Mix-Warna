import React from 'react';
import {
  Bookmark,
  Camera,
  Database,
  Layers,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { AppTab } from '../types/color';
import { PIGMENT_DEFINITIONS } from '../utils/colorEngine';

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  savedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'search', label: 'Cari Pantone & RAL', icon: Search },
  { id: 'manual', label: 'Formula Manual', icon: Sliders },
  { id: 'scanner', label: 'Scan Warna', icon: Camera },
  { id: 'database', label: 'Database Warna', icon: Database },
  { id: 'saved', label: 'Formula Saya', icon: Bookmark },
  { id: 'harmony', label: 'Palet Harmonis', icon: Layers },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  savedCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleNav = (id: AppTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-56 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2">
            <svg
              width="22"
              height="22"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="28" height="28" rx="6" fill="#0F172A" />
              <circle cx="9.5" cy="9.5" r="3" fill="#D1192E" />
              <circle cx="18.5" cy="9.5" r="3" fill="#F4C414" />
              <circle cx="9.5" cy="18.5" r="3" fill="#0D5BB5" />
              <circle cx="18.5" cy="18.5" r="3" fill="#F8FAFC" />
            </svg>
            <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Mix Warna Indonesia
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 px-2.5 py-3" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-800 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'saved' && (
                  <span
                    className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {savedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-3.5 py-3">
          <p className="mb-2 text-[11px] font-semibold text-slate-500">
            5 Warna Induk
          </p>
          <div className="flex items-center justify-between gap-1">
            {PIGMENT_DEFINITIONS.map((pigment) => (
              <div
                key={pigment.key}
                title={`${pigment.nameEn} (${pigment.nameId}) · ${pigment.densityGPerMl} g/ml`}
                className="flex flex-col items-center gap-1"
              >
                <span
                  className="h-4 w-4 rounded-full border border-slate-300"
                  style={{ backgroundColor: pigment.swatchHex }}
                />
                <span className="text-[10px] font-medium text-slate-500">
                  {pigment.nameEn.slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
};
