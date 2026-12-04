import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor, IndustrySectorId, PigmentComposition, PigmentKey } from '../types/color';
import {
  findClosestCatalogColors,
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

  const normalizedComp = useMemo(() => normalizeComposition(composition), [composition]);
  const mixedHex = useMemo(() => mixPigmentsToHex(normalizedComp), [normalizedComp]);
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

  const handleReset = () => {
    setRawParts(DEFAULT_MANUAL_COMP);
    onCompositionChange(DEFAULT_MANUAL_COMP);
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
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
          <span className="font-medium text-slate-600">Mode Slider</span>
          <div className="flex rounded border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setAutoKeep100(true)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                autoKeep100 ? 'bg-emerald-800 text-white' : 'text-slate-600'
              }`}
            >
              Kunci 100%
            </button>
            <button
              type="button"
              onClick={() => {
                setRawParts(normalizedComp);
                setAutoKeep100(false);
              }}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                !autoKeep100 ? 'bg-emerald-800 text-white' : 'text-slate-600'
              }`}
            >
              Rasio Bebas
            </button>
          </div>
        </div>

        <div className="mt-3.5 space-y-3.5">
          {PIGMENT_DEFINITIONS.map((pigment) => {
            const sliderVal = autoKeep100
              ? normalizedComp[pigment.key]
              : rawParts[pigment.key];
            const effectivePct = normalizedComp[pigment.key];
            const trackColor =
              pigment.key === 'white' ? '#CBD5E1' : pigment.swatchHex;

            return (
              <div key={pigment.key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: pigment.swatchHex }}
                    />
                    <span className="text-xs font-semibold text-slate-900">
                      {pigment.nameEn}{' '}
                      <span className="font-normal text-slate-500">({pigment.nameId})</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      aria-label={`Persentase ${pigment.nameEn}`}
                      value={effectivePct}
                      onChange={(e) =>
                        handleSliderChange(pigment.key, parseInt(e.target.value || '0', 10))
                      }
                      className="w-14 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus:bg-white focus:outline-none"
                    />
                    <span className="font-mono text-[11px] text-slate-500">%</span>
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

      {/* Right: Compact Mixed Swatch Bar + Batch Calculator */}
      <div className="space-y-3.5 lg:col-span-7">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="flex items-center gap-3 border-b border-slate-200 p-3 sm:border-b-0 sm:border-r">
              <div
                className="h-16 w-16 shrink-0 rounded-lg border border-slate-200"
                style={{ backgroundColor: mixedHex }}
                aria-label="Warna hasil campuran manual"
              />
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-slate-500">
                  Hasil Campuran
                </span>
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
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200"
                  style={{ backgroundColor: bestMatch.color.hex }}
                  aria-label={`Standar terdekat ${bestMatch.color.code}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">
                      Standar Terdekat
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-emerald-800 tabular-nums">
                      ΔE {bestMatch.deltaE}
                    </span>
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
              <button
                key={m.color.code}
                type="button"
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
              </button>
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
