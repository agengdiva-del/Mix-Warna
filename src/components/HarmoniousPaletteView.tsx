import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor } from '../types/color';
import {
  findClosestCatalogColors,
  generateHarmoniousPalettes,
  getContrastTextColor,
  solveCompositionFromHex,
} from '../utils/colorEngine';

interface HarmoniousPaletteViewProps {
  baseColor: CatalogColor;
  onSelectColor: (color: CatalogColor) => void;
}

export const HarmoniousPaletteView: React.FC<HarmoniousPaletteViewProps> = ({
  baseColor,
  onSelectColor,
}) => {
  const [customHex, setCustomHex] = useState<string>(baseColor.hex);
  const [useCatalogBase, setUseCatalogBase] = useState<boolean>(true);

  const activeHex = useCatalogBase ? baseColor.hex : customHex;
  const activeLabel = useCatalogBase
    ? `${baseColor.code} — ${baseColor.name}`
    : `Custom ${customHex}`;

  const similarColors = useMemo(
    () =>
      findClosestCatalogColors(
        activeHex,
        COLOR_DATABASE,
        4,
        useCatalogBase ? baseColor.code : undefined
      ),
    [activeHex, useCatalogBase, baseColor.code]
  );

  const harmonies = useMemo(
    () => generateHarmoniousPalettes(activeHex, COLOR_DATABASE),
    [activeHex]
  );

  return (
    <div className="space-y-3.5">
      {/* Compact Anchor Color Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <div
            className="swatch-gloss h-11 w-14 shrink-0 rounded-lg border border-slate-200"
            style={{ backgroundColor: activeHex }}
          />
          <div>
            <p className="text-[11px] font-medium text-slate-500">Warna Referensi Palet</p>
            <h2 className="text-sm font-bold text-slate-900">
              {activeLabel} ·{' '}
              <span className="font-mono font-medium text-slate-500">{activeHex}</span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {(
              [
                { val: true, label: 'Dari Warna Aktif' },
                { val: false, label: 'Warna Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  if (!opt.val) setCustomHex(baseColor.hex);
                  setUseCatalogBase(opt.val);
                }}
                className={`relative rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  useCatalogBase === opt.val
                    ? 'text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {useCatalogBase === opt.val && (
                  <motion.span
                    layoutId="harmony-mode-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            ))}
          </div>

          {!useCatalogBase && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-800">
              <input
                type="color"
                value={customHex}
                onChange={(e) => setCustomHex(e.target.value.toUpperCase())}
                className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
              {customHex}
            </label>
          )}
        </div>
      </div>

      {/* Similar Colors Row */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-900">
            Warna Serupa (Alternatif Pantone &amp; RAL)
          </h3>
          <span className="text-[11px] text-slate-500">Klik untuk buka komposisi</span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {similarColors.map((match, idx) => {
            const comp =
              match.color.composition ??
              solveCompositionFromHex(match.color.hex).composition;
            return (
              <motion.button
                key={match.color.code}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelectColor(match.color)}
                className="overflow-hidden rounded-lg border border-slate-200 text-left transition-colors hover:border-emerald-700"
              >
                <div
                  className="swatch-gloss flex h-12 items-end justify-between px-2.5 py-1.5"
                  style={{
                    backgroundColor: match.color.hex,
                    color: getContrastTextColor(match.color.hex),
                  }}
                >
                  <span className="font-mono text-[10px] font-semibold">
                    {match.color.hex}
                  </span>
                  <span className="font-mono text-[10px] opacity-90 tabular-nums">
                    ΔE {match.deltaE}
                  </span>
                </div>
                <div className="bg-white p-2">
                  <div className="truncate text-xs font-bold text-slate-900">
                    {match.color.code}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {match.color.name}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                    R{comp.red} Y{comp.yellow} B{comp.blue} K{comp.black} W{comp.white}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Compact 2x2 Harmonious Combinations */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {harmonies.map((group, gIdx) => (
          <motion.div
            key={group.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: gIdx * 0.05 }}
            className="rounded-xl border border-slate-200 bg-white p-3.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900">{group.title}</h3>
              <span className="truncate text-[11px] text-slate-400">{group.description}</span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {group.swatches.map((sw, idx) => {
                const catalogMatch = COLOR_DATABASE.find(
                  (c) => c.code === sw.nearestCode
                );
                return (
                  <motion.button
                    key={`${group.id}-${idx}`}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => catalogMatch && onSelectColor(catalogMatch)}
                    className="group overflow-hidden rounded-lg border border-slate-200 text-left transition-colors hover:border-emerald-700"
                  >
                    <div
                      className="swatch-gloss h-12 w-full"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="p-1.5">
                      <div className="truncate text-[10px] font-semibold text-slate-900">
                        {sw.label}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] text-slate-500">
                          {sw.nearestCode}
                        </span>
                        <ArrowRight className="h-2.5 w-2.5 shrink-0 text-emerald-800 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
