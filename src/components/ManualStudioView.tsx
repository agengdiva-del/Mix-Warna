import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Copy, Minus, Plus, RotateCcw } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor, IndustrySectorId, PigmentComposition, PigmentKey } from '../types/color';
import {
  findClosestCatalogColors,
  getContrastTextColor,
  hexToRgb,
  mixPigmentsToHex,
  normalizeComposition,
  PIGMENT_DEFINITIONS,
  rgbToCmyk,
} from '../utils/colorEngine';
import { FormulaBatchPanel } from './FormulaBatchPanel';

interface ManualStudioViewProps {
  composition: PigmentComposition;
  onCompositionChange: (next: PigmentComposition) => void;
  industryId: IndustrySectorId;
  onIndustryChange: (id: IndustrySectorId) => void;
  batchAmount: number;
  onBatchAmountChange: (amount: number) => void;
  batchUnit: 'gram' | 'ml';
  onBatchUnitChange: (unit: 'gram' | 'ml') => void;
  onInspectCatalogColor: (color: CatalogColor) => void;
  onOpenSaveModal: (
    comp: PigmentComposition,
    title: string,
    refCode: string,
    std: 'Custom',
    hex: string
  ) => void;
  onOpenPrintModal: (
    comp: PigmentComposition,
    title: string,
    refCode: string,
    hex: string
  ) => void;
}

const DEFAULT_MANUAL_COMP: PigmentComposition = {
  red: 35,
  yellow: 40,
  blue: 5,
  black: 10,
  white: 10,
};

const QUICK_MIX_PRESETS: Array<{ label: string; hex: string; comp: PigmentComposition }> = [
  {
    label: 'Terakota',
    hex: '#9A4B2B',
    comp: { red: 35, yellow: 50, blue: 5, black: 5, white: 5 },
  },
  {
    label: 'Merah Logo',
    hex: '#C8102E',
    comp: { red: 78, yellow: 12, blue: 0, black: 10, white: 0 },
  },
  {
    label: 'Hijau Daun',
    hex: '#197D42',
    comp: { red: 0, yellow: 52, blue: 38, black: 6, white: 4 },
  },
  {
    label: 'Biru Laut',
    hex: '#005EB8',
    comp: { red: 2, yellow: 4, blue: 74, black: 4, white: 16 },
  },
  {
    label: 'Krem Pastel',
    hex: '#DFCFA9',
    comp: { red: 6, yellow: 14, blue: 0, black: 2, white: 78 },
  },
];

export const ManualStudioView: React.FC<ManualStudioViewProps> = ({
  composition,
  onCompositionChange,
  industryId,
  onIndustryChange,
  batchAmount,
  onBatchAmountChange,
  batchUnit,
  onBatchUnitChange,
  onInspectCatalogColor,
  onOpenSaveModal,
  onOpenPrintModal,
}) => {
  const [rawParts, setRawParts] = useState<PigmentComposition>(composition);
  const [autoKeep100, setAutoKeep100] = useState<boolean>(true);
  const [hexCopied, setHexCopied] = useState(false);

  const normalizedComp = useMemo(() => normalizeComposition(composition), [composition]);
  const mixedHex = useMemo(() => mixPigmentsToHex(normalizedComp), [normalizedComp]);
  const mixedText = getContrastTextColor(mixedHex);
  const rgb = hexToRgb(mixedHex);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);

  const closestMatches = useMemo(
    () => findClosestCatalogColors(mixedHex, COLOR_DATABASE, 4),
    [mixedHex]
  );
  const bestMatch = closestMatches[0];

  const handleSliderChange = (key: PigmentKey, nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));

    if (!autoKeep100) {
      const updatedRaw = { ...rawParts, [key]: clamped };
      setRawParts(updatedRaw);
      onCompositionChange(normalizeComposition(updatedRaw));
      return;
    }

    const otherKeys = (['red', 'yellow', 'blue', 'black', 'white'] as PigmentKey[]).filter(
      (k) => k !== key
    );
    const remainingTarget = 100 - clamped;
    const currentOtherSum = otherKeys.reduce((acc, k) => acc + normalizedComp[k], 0);

    const draft: PigmentComposition = { ...normalizedComp, [key]: clamped };
    if (currentOtherSum <= 0) {
      const equalShare = Math.floor(remainingTarget / otherKeys.length);
      let rem = remainingTarget - equalShare * otherKeys.length;
      otherKeys.forEach((k) => {
        draft[k] = equalShare + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
      });
    } else {
      let running = 0;
      otherKeys.forEach((k, idx) => {
        if (idx === otherKeys.length - 1) {
          draft[k] = Math.max(0, remainingTarget - running);
        } else {
          const scaled = Math.round((normalizedComp[k] / currentOtherSum) * remainingTarget);
          draft[k] = scaled;
          running += scaled;
        }
      });
    }

    setRawParts(draft);
    onCompositionChange(draft);
  };

  const applyPreset = (comp: PigmentComposition) => {
    setRawParts(comp);
    onCompositionChange(comp);
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(mixedHex);
      setHexCopied(true);
      setTimeout(() => setHexCopied(false), 1400);
    } catch {
      setHexCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
      {/* Left: Compact 5 Pigment Precision Sliders */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Racik Manual 5 Warna Induk
            </h2>
            <p className="text-[11px] text-slate-500">
              Simulasi pencampuran Kubelka-Munk
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92, rotate: -18 }}
            onClick={() => applyPreset(DEFAULT_MANUAL_COMP)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </motion.button>
        </div>

        {/* One-tap inspiration presets */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-[10px] font-medium text-slate-400">Coba cepat:</span>
          {QUICK_MIX_PRESETS.map((preset) => (
            <motion.button
              key={preset.label}
              type="button"
              whileTap={{ scale: 0.93 }}
              whileHover={{ y: -1 }}
              onClick={() => applyPreset(preset.comp)}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:border-emerald-700 hover:bg-white"
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-slate-300"
                style={{ backgroundColor: preset.hex }}
              />
              {preset.label}
            </motion.button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
          <span className="font-medium text-slate-600">Mode Slider</span>
          <div className="flex rounded border border-slate-200 bg-white p-0.5">
            {(
              [
                { val: true, label: 'Kunci 100%' },
                { val: false, label: 'Rasio Bebas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  if (!opt.val) setRawParts(normalizedComp);
                  setAutoKeep100(opt.val);
                }}
                className={`relative rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  autoKeep100 === opt.val ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {autoKeep100 === opt.val && (
                  <motion.span
                    layoutId="slider-mode-pill"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-0 rounded bg-emerald-800"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 space-y-3">
          {PIGMENT_DEFINITIONS.map((pigment) => {
            const sliderVal = autoKeep100
              ? normalizedComp[pigment.key]
              : rawParts[pigment.key];
            const effectivePct = normalizedComp[pigment.key];
            const trackColor =
              pigment.key === 'white' ? '#CBD5E1' : pigment.swatchHex;

            return (
              <div key={pigment.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: pigment.swatchHex }}
                    />
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {pigment.nameEn}{' '}
                      <span className="font-normal text-slate-500">({pigment.nameId})</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => handleSliderChange(pigment.key, sliderVal - 1)}
                      aria-label={`Kurangi ${pigment.nameEn} 1%`}
                      className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    >
                      <Minus className="h-3 w-3" />
                    </motion.button>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      aria-label={`Persentase ${pigment.nameEn}`}
                      value={effectivePct}
                      onChange={(e) =>
                        handleSliderChange(pigment.key, parseInt(e.target.value || '0', 10))
                      }
                      className="w-12 rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus:bg-white focus:outline-none"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => handleSliderChange(pigment.key, sliderVal + 1)}
                      aria-label={`Tambah ${pigment.nameEn} 1%`}
                      className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" />
                    </motion.button>
                    <span className="w-3 font-mono text-[11px] text-slate-400">%</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderVal}
                  aria-label={`Slider ${pigment.nameEn}`}
                  onChange={(e) =>
                    handleSliderChange(pigment.key, parseInt(e.target.value, 10))
                  }
                  className="pigment-slider w-full"
                  style={{
                    background: `linear-gradient(to right, ${trackColor} 0%, ${trackColor} ${sliderVal}%, #E2E8F0 ${sliderVal}%, #E2E8F0 100%)`,
                  }}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-700">Total Komposisi</span>
          <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
            100%
          </span>
        </div>
      </div>

      {/* Right: Animated Mixed Swatch Bar + Batch Calculator */}
      <div className="space-y-3.5 lg:col-span-7">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="flex items-center gap-3 border-b border-slate-200 p-3 sm:border-b-0 sm:border-r">
              <button
                type="button"
                onClick={handleCopyHex}
                title="Klik untuk salin kode HEX"
                className="swatch-gloss flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200"
                style={{ backgroundColor: mixedHex, color: mixedText }}
                aria-label="Warna hasil campuran manual. Klik untuk salin HEX"
              >
                {hexCopied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-0 transition-opacity hover:opacity-100" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500">
                    Hasil Campuran
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyHex}
                    className="text-[10px] font-semibold text-emerald-800 hover:underline"
                  >
                    {hexCopied ? 'Tersalin!' : 'Salin'}
                  </button>
                </div>
                <div className="font-mono text-base font-bold text-slate-900">
                  {mixedHex}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  RGB {rgb.r},{rgb.g},{rgb.b} · CMYK {cmyk.c}/{cmyk.m}/{cmyk.y}/{cmyk.k}
                </div>
              </div>
            </div>

            {bestMatch && (
              <div className="flex items-center gap-3 p-3">
                <div
                  className="swatch-gloss h-16 w-16 shrink-0 rounded-lg border border-slate-200"
                  style={{ backgroundColor: bestMatch.color.hex }}
                  aria-label={`Standar terdekat ${bestMatch.color.code}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">
                      Standar Terdekat
                    </span>
                    <motion.span
                      key={bestMatch.deltaE}
                      initial={{ scale: 1.08 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.16 }}
                      className="font-mono text-[11px] font-semibold text-emerald-800 tabular-nums"
                    >
                      ΔE {bestMatch.deltaE}
                    </motion.span>
                  </div>
                  <div className="truncate text-sm font-bold text-slate-900">
                    {bestMatch.color.code}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-slate-500">
                      {bestMatch.color.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectCatalogColor(bestMatch.color)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
                    >
                      Detail
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
            <span className="text-[11px] font-medium text-slate-500">Alternatif:</span>
            {closestMatches.slice(1).map((m) => (
              <motion.button
                key={m.color.code}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onInspectCatalogColor(m.color)}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:border-emerald-700"
              >
                <span
                  className="h-2 w-2 rounded-full border border-slate-300"
                  style={{ backgroundColor: m.color.hex }}
                />
                <span className="font-medium">{m.color.code}</span>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  {m.deltaE}
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        <FormulaBatchPanel
          title="Formula Custom Manual"
          subtitle={bestMatch ? `Dekat ${bestMatch.color.code}` : 'Campuran 5 Pigmen'}
          hex={mixedHex}
          composition={normalizedComp}
          industryId={industryId}
          onIndustryChange={onIndustryChange}
          batchAmount={batchAmount}
          onBatchAmountChange={onBatchAmountChange}
          batchUnit={batchUnit}
          onBatchUnitChange={onBatchUnitChange}
          onSaveClick={() =>
            onOpenSaveModal(
              normalizedComp,
              bestMatch
                ? `Custom (${bestMatch.color.name})`
                : `Formula Custom ${mixedHex}`,
              bestMatch ? `Custom ~ ${bestMatch.color.code}` : 'Custom',
              'Custom',
              mixedHex
            )
          }
          onPrintClick={() =>
            onOpenPrintModal(
              normalizedComp,
              'Formula Campuran Manual',
              bestMatch ? `Mendekati ${bestMatch.color.code}` : 'Custom Mix',
              mixedHex
            )
          }
        />
      </div>
    </div>
  );
};
