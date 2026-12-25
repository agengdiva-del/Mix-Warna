import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Search, Sliders, X } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor, IndustrySectorId, PigmentComposition } from '../types/color';
import {
  findClosestCatalogColors,
  generateHarmoniousPalettes,
  getContrastTextColor,
  hexToLab,
  hexToRgb,
  rgbToCmyk,
  solveCompositionFromHex,
} from '../utils/colorEngine';
import { FormulaBatchPanel } from './FormulaBatchPanel';

interface SearchAndInspectViewProps {
  selectedColor: CatalogColor;
  onSelectColor: (color: CatalogColor) => void;
  industryId: IndustrySectorId;
  onIndustryChange: (id: IndustrySectorId) => void;
  batchAmount: number;
  onBatchAmountChange: (amount: number) => void;
  batchUnit: 'gram' | 'ml';
  onBatchUnitChange: (unit: 'gram' | 'ml') => void;
  onSendToManual: (comp: PigmentComposition, label: string, hex: string) => void;
  onOpenSaveModal: (comp: PigmentComposition, title: string, refCode: string, std: 'Pantone' | 'RAL', hex: string) => void;
  onOpenPrintModal: (comp: PigmentComposition, title: string, refCode: string, hex: string) => void;
}

const QUICK_CODES = [
  'Pantone 186 C',
  'Pantone 123 C',
  'Pantone 300 C',
  'Pantone 347 C',
  'Pantone 7516 C',
  'RAL 3020',
  'RAL 7016',
];

export const SearchAndInspectView: React.FC<SearchAndInspectViewProps> = ({
  selectedColor,
  onSelectColor,
  industryId,
  onIndustryChange,
  batchAmount,
  onBatchAmountChange,
  batchUnit,
  onBatchUnitChange,
  onSendToManual,
  onOpenSaveModal,
  onOpenPrintModal,
}) => {
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [subTab, setSubTab] = useState<'komposisi' | 'detail' | 'palet'>('komposisi');
  const [hexCopied, setHexCopied] = useState(false);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COLOR_DATABASE.slice(0, 8);
    return COLOR_DATABASE.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.hex.toLowerCase().includes(q) ||
        c.family.toLowerCase().includes(q) ||
        c.standard.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [query]);

  const resolvedFormula = useMemo(() => {
    if (selectedColor.composition) {
      return {
        composition: selectedColor.composition,
        deltaE: 0,
      };
    }
    const solved = solveCompositionFromHex(selectedColor.hex);
    return {
      composition: solved.composition,
      deltaE: solved.deltaE,
    };
  }, [selectedColor]);

  const rgb = hexToRgb(selectedColor.hex);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
  const lab = hexToLab(selectedColor.hex);
  const swatchText = getContrastTextColor(selectedColor.hex);

  const similarColors = useMemo(
    () => findClosestCatalogColors(selectedColor.hex, COLOR_DATABASE, 6, selectedColor.code),
    [selectedColor]
  );

  const harmonies = useMemo(
    () => generateHarmoniousPalettes(selectedColor.hex, COLOR_DATABASE),
    [selectedColor.hex]
  );

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(selectedColor.hex);
      setHexCopied(true);
      setTimeout(() => setHexCopied(false), 1400);
    } catch {
      setHexCopied(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Search Bar & Quick Chips */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="pantone-search-input" className="sr-only">
              Cari kode Pantone, RAL, atau nama warna
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              id="pantone-search-input"
              type="text"
              value={query}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Cari Pantone (186 C, 7516 C) atau RAL (RAL 3020, 7016)..."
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

            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.99 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg"
                >
                  {searchResults.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">
                      Warna &ldquo;{query}&rdquo; tidak ditemukan. Gunakan Studio Racik untuk warna custom.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {searchResults.map((item) => (
                        <li key={item.code}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              onSelectColor(item);
                              setQuery('');
                              setShowDropdown(false);
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2 text-left transition-colors hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className="h-6 w-6 shrink-0 rounded border border-slate-200"
                                style={{ backgroundColor: item.hex }}
                              />
                              <span>
                                <span className="block text-xs font-semibold text-slate-900">
                                  {item.code}
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                  {item.name} · {item.series}
                                </span>
                              </span>
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">{item.hex}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {QUICK_CODES.map((code) => {
              const found = COLOR_DATABASE.find((c) => c.code === code);
              if (!found) return null;
              const active = selectedColor.code === found.code;
              return (
                <motion.button
                  key={code}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  whileHover={{ y: -1 }}
                  onClick={() => onSelectColor(found)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-slate-300"
                    style={{ backgroundColor: found.hex }}
                  />
                  {found.code}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 12-Col Compact Single-Screen Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive Animated Swatch Card */}
        <motion.div
          layout
          transition={{ duration: 0.22 }}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-4"
        >
          <button
            type="button"
            onClick={handleCopyHex}
            title="Klik untuk menyalin kode HEX"
            className="swatch-gloss group flex h-28 w-full items-end justify-between border-b border-slate-200 p-3 text-left"
            style={{ backgroundColor: selectedColor.hex, color: swatchText }}
            aria-label={`Contoh warna ${selectedColor.code}. Klik untuk salin HEX`}
          >
            <span className="font-mono text-xs font-semibold opacity-95">
              {selectedColor.hex}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-black/20 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs transition-transform group-hover:scale-105">
              {hexCopied ? (
                <>
                  <Check className="h-3 w-3" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Salin HEX
                </>
              )}
            </span>
          </button>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedColor.code}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {selectedColor.standard} · {selectedColor.series}
                  </p>
                  <h2 className="text-lg font-bold leading-tight text-slate-900">
                    {selectedColor.code}
                  </h2>
                  <p className="text-xs text-slate-600">{selectedColor.name}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">
                  ΔE {resolvedFormula.deltaE.toFixed(2)}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-[11px]">
                <div>
                  <span className="text-slate-400">RGB</span>
                  <p className="font-mono font-medium text-slate-900 tabular-nums">
                    {rgb.r},{rgb.g},{rgb.b}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">CMYK</span>
                  <p className="font-mono font-medium text-slate-900 tabular-nums">
                    {cmyk.c}/{cmyk.m}/{cmyk.y}/{cmyk.k}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">CIELAB</span>
                  <p className="font-mono font-medium text-slate-900 tabular-nums">
                    {lab.l.toFixed(0)},{lab.a.toFixed(0)},{lab.b.toFixed(0)}
                  </p>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-600">
                {selectedColor.description}
              </p>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() =>
                  onSendToManual(
                    resolvedFormula.composition,
                    selectedColor.code,
                    selectedColor.hex
                  )
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                <Sliders className="h-3.5 w-3.5" />
                Sesuaikan di Formula Manual
              </motion.button>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Right: Sliding Segmented Sub-Tabs + Animated Panel */}
        <div className="space-y-2.5 lg:col-span-8">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {(
              [
                { id: 'komposisi', label: 'Komposisi & Takaran (g / ml)' },
                { id: 'detail', label: 'Spesifikasi & Panduan' },
                { id: 'palet', label: 'Palet Serupa & Harmonis' },
              ] as const
            ).map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`relative rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="inspect-subtab-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={subTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {subTab === 'komposisi' && (
                <FormulaBatchPanel
                  title={selectedColor.code}
                  subtitle={selectedColor.name}
                  hex={selectedColor.hex}
                  composition={resolvedFormula.composition}
                  industryId={industryId}
                  onIndustryChange={onIndustryChange}
                  batchAmount={batchAmount}
                  onBatchAmountChange={onBatchAmountChange}
                  batchUnit={batchUnit}
                  onBatchUnitChange={onBatchUnitChange}
                  onSaveClick={() =>
                    onOpenSaveModal(
                      resolvedFormula.composition,
                      `${selectedColor.name} (${selectedColor.code})`,
                      selectedColor.code,
                      selectedColor.standard,
                      selectedColor.hex
                    )
                  }
                  onPrintClick={() =>
                    onOpenPrintModal(
                      resolvedFormula.composition,
                      `${selectedColor.code} — ${selectedColor.name}`,
                      selectedColor.code,
                      selectedColor.hex
                    )
                  }
                />
              )}

              {subTab === 'detail' && (
                <div className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Karakteristik &amp; Rekomendasi Penggunaan
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {selectedColor.description}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Sektor Penggunaan Utama
                      </span>
                      <p className="mt-0.5 text-xs text-slate-800">{selectedColor.usage}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Klasifikasi Keluarga Warna
                      </span>
                      <p className="mt-0.5 text-xs text-slate-800">
                        {selectedColor.family} · {selectedColor.series}
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <h4 className="text-[11px] font-semibold text-slate-700">
                      Panduan Pencampuran Industri
                    </h4>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                      <li>
                        • <span className="font-semibold text-slate-800">Percetakan &amp; Sablon</span>: Timbang warna terkecil (Black/Blue) lebih dulu pada timbangan 0,01g sebelum dicampur ke warna dominan.
                      </li>
                      <li>
                        • <span className="font-semibold text-slate-800">Cat Bangunan</span>: Base A (Putih &gt;65%), Base B (25–65%), Base C (Clear) untuk warna pekat.
                      </li>
                      <li>
                        • <span className="font-semibold text-slate-800">Resin &amp; Epoxy</span>: Campur pigmen menjadi pasta terlebih dulu, maksimal 5–8% dari total resin + hardener.
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {subTab === 'palet' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Warna Serupa di Katalog Pantone &amp; RAL
                    </h3>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {similarColors.map((match) => (
                        <motion.button
                          key={match.color.code}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => onSelectColor(match.color)}
                          className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-2 text-left transition-colors hover:border-emerald-700 hover:bg-slate-50"
                        >
                          <span
                            className="h-8 w-8 shrink-0 rounded border border-slate-200"
                            style={{ backgroundColor: match.color.hex }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-slate-900">
                              {match.color.code}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {match.color.name} · ΔE {match.deltaE}
                            </span>
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Kombinasi Warna Harmonis
                    </h3>
                    <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {harmonies.map((group) => (
                        <div key={group.id}>
                          <div className="text-[11px] font-semibold text-slate-700">
                            {group.title}
                          </div>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {group.swatches.map((sw, idx) => {
                              const cat = COLOR_DATABASE.find(
                                (c) => c.code === sw.nearestCode
                              );
                              return (
                                <motion.button
                                  key={`${group.id}-${idx}`}
                                  type="button"
                                  whileHover={{ y: -2 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => cat && onSelectColor(cat)}
                                  title={`${sw.label} · Dekat ${sw.nearestCode}`}
                                  className="group flex-1 text-left"
                                >
                                  <div
                                    className="h-9 w-full rounded border border-slate-200"
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                  <div className="mt-0.5 truncate font-mono text-[10px] text-slate-600">
                                    {sw.nearestCode}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
