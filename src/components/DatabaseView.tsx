import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, LayoutGrid, List, Search, X } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor, ColorFamily } from '../types/color';
import { hexToRgb, solveCompositionFromHex } from '../utils/colorEngine';

interface DatabaseViewProps {
  onSelectColor: (color: CatalogColor) => void;
  selectedCode?: string;
}

const FAMILIES: Array<'Semua' | ColorFamily> = [
  'Semua',
  'Merah',
  'Oranye',
  'Kuning',
  'Hijau',
  'Biru',
  'Ungu',
  'Coklat',
  'Netral',
];

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  onSelectColor,
  selectedCode,
}) => {
  const [query, setQuery] = useState('');
  const [standardFilter, setStandardFilter] = useState<'Semua' | 'Pantone' | 'RAL'>('Semua');
  const [familyFilter, setFamilyFilter] = useState<'Semua' | ColorFamily>('Semua');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COLOR_DATABASE.filter((c) => {
      if (standardFilter !== 'Semua' && c.standard !== standardFilter) return false;
      if (familyFilter !== 'Semua' && c.family !== familyFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.hex.toLowerCase().includes(q) ||
        c.usage.toLowerCase().includes(q)
      );
    });
  }, [query, standardFilter, familyFilter]);

  return (
    <div className="space-y-3">
      {/* Compact Filter Toolbar */}
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode atau nama warna (Pantone 186 C, RAL 3020, Merah...)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['Semua', 'Pantone', 'RAL'] as const).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => setStandardFilter(std)}
                  className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    standardFilter === std ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {standardFilter === std && (
                    <motion.span
                      layoutId="db-std-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{std === 'Semua' ? 'Semua' : std}</span>
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(
                [
                  { id: 'list', label: 'Tampilan Daftar', Icon: List },
                  { id: 'grid', label: 'Tampilan Grid', Icon: LayoutGrid },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  aria-label={label}
                  className={`relative rounded-md p-1 transition-colors ${
                    viewMode === id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {viewMode === id && (
                    <motion.span
                      layoutId="db-view-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {FAMILIES.map((fam) => (
            <motion.button
              key={fam}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setFamilyFilter(fam)}
              className={`rounded border px-2.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                familyFilter === fam
                  ? 'border-emerald-800 bg-emerald-800 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {fam}
            </motion.button>
          ))}
          <span className="ml-auto font-mono text-[11px] text-slate-500 tabular-nums">
            {filtered.length} warna
          </span>
        </div>
      </div>

      {/* Scrollable Results Container */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-xs font-medium text-slate-800">
            Tidak ada warna yang cocok dengan filter saat ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStandardFilter('Semua');
              setFamilyFilter('Semua');
            }}
            className="mt-2.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filter
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto lg:max-h-[calc(100vh-190px)] lg:overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pl-4 pr-2">Contoh &amp; Kode Standar</th>
                  <th className="py-2.5 px-2">Keluarga</th>
                  <th className="py-2.5 px-2">HEX / RGB</th>
                  <th className="hidden py-2.5 px-2 md:table-cell">Komposisi (R · Y · B · K · W)</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((color) => {
                  const rgb = hexToRgb(color.hex);
                  const comp =
                    color.composition ?? solveCompositionFromHex(color.hex).composition;
                  const isSelected = selectedCode === color.code;
                  return (
                    <tr
                      key={color.code}
                      onClick={() => onSelectColor(color)}
                      className={`group cursor-pointer transition-colors hover:bg-slate-50 ${
                        isSelected ? 'bg-emerald-50/50' : ''
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-7 w-7 shrink-0 rounded border border-slate-200 transition-transform duration-150 group-hover:scale-110"
                            style={{ backgroundColor: color.hex }}
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{color.code}</div>
                            <div className="text-[11px] text-slate-500">
                              {color.name} · {color.series}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-slate-700">{color.family}</td>
                      <td className="py-2 px-2 font-mono text-slate-700 tabular-nums">
                        <span className="font-semibold text-slate-900">{color.hex}</span>
                        <span className="ml-2 text-[11px] text-slate-400">
                          {rgb.r},{rgb.g},{rgb.b}
                        </span>
                      </td>
                      <td className="hidden py-2 px-2 font-mono text-[11px] text-slate-600 tabular-nums md:table-cell">
                        {comp.red}% · {comp.yellow}% · {comp.blue}% · {comp.black}% · {comp.white}%
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-800 transition-transform group-hover:translate-x-0.5">
                          Racik
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 pr-0.5 sm:grid-cols-3 lg:max-h-[calc(100vh-190px)] lg:grid-cols-4 lg:overflow-y-auto xl:grid-cols-6">
          {filtered.map((color, idx) => (
            <motion.button
              key={color.code}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: Math.min(idx * 0.015, 0.25) }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectColor(color)}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-colors hover:border-emerald-700"
            >
              <div
                className="swatch-gloss h-20 w-full border-b border-slate-100"
                style={{ backgroundColor: color.hex }}
              />
              <div className="p-2.5">
                <div className="truncate text-xs font-bold text-slate-900">{color.code}</div>
                <div className="truncate text-[11px] text-slate-500">{color.name}</div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>{color.hex}</span>
                  <span>{color.family}</span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
};
