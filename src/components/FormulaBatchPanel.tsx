import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Copy, Printer } from 'lucide-react';
import { INDUSTRY_PROFILES } from '../data/colorDatabase';
import { IndustrySectorId, PigmentComposition } from '../types/color';
import { calculateBatch, normalizeComposition } from '../utils/colorEngine';

interface FormulaBatchPanelProps {
  title: string;
  subtitle: string;
  hex: string;
  composition: PigmentComposition;
  industryId: IndustrySectorId;
  onIndustryChange: (id: IndustrySectorId) => void;
  batchAmount: number;
  onBatchAmountChange: (amount: number) => void;
  batchUnit: 'gram' | 'ml';
  onBatchUnitChange: (unit: 'gram' | 'ml') => void;
  onSaveClick: () => void;
  onPrintClick: () => void;
}

export const FormulaBatchPanel: React.FC<FormulaBatchPanelProps> = ({
  title,
  subtitle,
  hex,
  composition,
  industryId,
  onIndustryChange,
  batchAmount,
  onBatchAmountChange,
  batchUnit,
  onBatchUnitChange,
  onSaveClick,
  onPrintClick,
}) => {
  const [copied, setCopied] = useState(false);

  const industry =
    INDUSTRY_PROFILES.find((ind) => ind.id === industryId) ?? INDUSTRY_PROFILES[0];
  const norm = normalizeComposition(composition);
  const batch = calculateBatch(norm, batchAmount, batchUnit, industry);

  const handleCopyRecipe = async () => {
    const lines = [
      `MIX WARNA INDONESIA — FORMULA PRODUKSI`,
      `Target: ${title} (${subtitle}) · ${hex}`,
      `Sektor: ${industry.name}`,
      `Total Batch: ${batch.totalGrams} g (${batch.totalMl} ml) · ${batch.recommendedBase}`,
      `-----------------------------------------`,
      ...batch.rows.map(
        (r) =>
          `${r.nameEn} (${r.nameId}) [${r.industrialCode}]: ${r.percentage}% | ${r.grams} g | ${r.milliliters} ml`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Komposisi 5 Warna Induk &amp; Kalkulasi Batch
          </h2>
          <p className="text-[11px] text-slate-500">
            {batch.recommendedBase.split('(')[0].trim()} · BJ {batch.effectiveDensity} g/ml
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleCopyRecipe}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="copied"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1 text-emerald-700"
                >
                  <Check className="h-3 w-3" />
                  Tersalin
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="h-3 w-3 text-slate-500" />
                  Salin
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onPrintClick}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3 w-3 text-slate-500" />
            Label
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onSaveClick}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
          >
            <Bookmark className="h-3 w-3" />
            Simpan
          </motion.button>
        </div>
      </div>

      {/* Compact Industry & Batch Row */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-7">
          <label
            htmlFor="industry-select"
            className="block text-[11px] font-semibold text-slate-600"
          >
            Aplikasi Industri
          </label>
          <select
            id="industry-select"
            value={industry.id}
            onChange={(e) => {
              const nextId = e.target.value as IndustrySectorId;
              onIndustryChange(nextId);
              const nextProf = INDUSTRY_PROFILES.find((p) => p.id === nextId);
              if (nextProf) {
                onBatchAmountChange(nextProf.defaultAmount);
                onBatchUnitChange(nextProf.defaultUnit);
              }
            }}
            className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 transition-colors focus:border-emerald-700 focus:bg-white focus:outline-none"
          >
            {INDUSTRY_PROFILES.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label
            htmlFor="batch-amount-input"
            className="block text-[11px] font-semibold text-slate-600"
          >
            Target Campuran
          </label>
          <div className="mt-1 flex items-center gap-1.5">
            <input
              id="batch-amount-input"
              type="number"
              min={1}
              max={100000}
              value={batchAmount}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v > 0) onBatchAmountChange(v);
              }}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums transition-colors focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
            <div className="relative flex shrink-0 rounded-md border border-slate-200 bg-slate-100 p-0.5">
              {(['gram', 'ml'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onBatchUnitChange(unit)}
                  className={`relative rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    batchUnit === unit ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {batchUnit === unit && (
                    <motion.span
                      layoutId="batch-unit-pill"
                      transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                      className="absolute inset-0 rounded bg-white shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{unit === 'gram' ? 'g' : 'ml'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        {industry.presets.map((preset) => {
          const active = batchAmount === preset.amount && batchUnit === preset.unit;
          return (
            <motion.button
              key={preset.label}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                onBatchAmountChange(preset.amount);
                onBatchUnitChange(preset.unit);
              }}
              className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </motion.button>
          );
        })}
      </div>

      {/* Animated Visual Pigment Ratio Strip */}
      <div
        className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100"
        aria-label="Visualisasi proporsi 5 warna induk"
      >
        {batch.rows.map((row) =>
          row.percentage > 0 ? (
            <motion.div
              key={row.key}
              initial={false}
              animate={{ flexGrow: row.percentage }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              title={`${row.nameEn} (${row.nameId}): ${row.percentage}%`}
              style={{
                flexBasis: 0,
                backgroundColor: row.key === 'white' ? '#E2E8F0' : row.swatchHex,
              }}
            />
          ) : null
        )}
      </div>

      {/* Compact Formulation Table */}
      <div className="mt-2.5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-1.5 pr-2">Warna Induk</th>
              <th className="hidden w-24 py-1.5 px-2 sm:table-cell">Proporsi</th>
              <th className="py-1.5 px-2 text-right">%</th>
              <th className="py-1.5 px-2 text-right">Berat (g)</th>
              <th className="py-1.5 px-2 text-right">Vol (ml)</th>
              <th className="hidden py-1.5 pl-2 text-right md:table-cell">Shot</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {batch.rows.map((row) => (
              <tr key={row.key} className="transition-colors hover:bg-slate-50/80">
                <td className="py-2 pr-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: row.swatchHex }}
                    />
                    <span className="font-medium text-slate-900">
                      {row.nameEn}{' '}
                      <span className="font-normal text-slate-500">({row.nameId})</span>
                    </span>
                  </div>
                </td>
                <td className="hidden py-2 px-2 sm:table-cell">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: row.percentage / 100 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full w-full origin-left rounded-full"
                      style={{
                        backgroundColor:
                          row.key === 'white' ? '#CBD5E1' : row.swatchHex,
                      }}
                    />
                  </div>
                </td>
                <td className="py-2 px-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                  {row.percentage}%
                </td>
                <td className="py-2 px-2 text-right font-mono font-medium text-slate-900 tabular-nums">
                  {row.grams.toFixed(2)}
                </td>
                <td className="py-2 px-2 text-right font-mono text-slate-700 tabular-nums">
                  {row.milliliters.toFixed(2)}
                </td>
                <td className="hidden py-2 pl-2 text-right font-mono text-[11px] text-slate-500 tabular-nums md:table-cell">
                  {row.shots}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-300 bg-slate-50/80 font-semibold text-slate-900">
              <td className="py-2 pr-2">Total Campuran</td>
              <td className="hidden py-2 px-2 sm:table-cell" />
              <td className="py-2 px-2 text-right font-mono tabular-nums">100%</td>
              <td className="py-2 px-2 text-right font-mono text-emerald-800 tabular-nums">
                {batch.totalGrams.toFixed(2)} g
              </td>
              <td className="py-2 px-2 text-right font-mono text-emerald-800 tabular-nums">
                {batch.totalMl.toFixed(2)} ml
              </td>
              <td className="hidden py-2 pl-2 text-right font-mono text-[11px] text-slate-500 tabular-nums md:table-cell">
                {batch.rows.reduce((s, r) => s + r.shots, 0)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
        {industry.mixingNote}
      </p>
    </div>
  );
};
