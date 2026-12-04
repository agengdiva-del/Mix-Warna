import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Plus,
  Printer,
  Search,
  Sliders,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { INDUSTRY_PROFILES } from '../data/colorDatabase';
import { SavedFormula } from '../types/color';
import { calculateBatch } from '../utils/colorEngine';

interface SavedFormulasViewProps {
  formulas: SavedFormula[];
  onToggleFavorite: (id: string) => void;
  onDeleteFormula: (id: string) => void;
  onLoadToStudio: (formula: SavedFormula) => void;
  onPrintFormula: (formula: SavedFormula) => void;
  onCreateNew: () => void;
  onImportFormulas: (imported: SavedFormula[]) => void;
}

export const SavedFormulasView: React.FC<SavedFormulasViewProps> = ({
  formulas,
  onToggleFavorite,
  onDeleteFormula,
  onLoadToStudio,
  onPrintFormula,
  onCreateNew,
  onImportFormulas,
}) => {
  const [tab, setTab] = useState<'all' | 'favorites'>('all');
  const [query, setQuery] = useState('');
  const [exportedFeedback, setExportedFeedback] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formulas.filter((f) => {
      if (tab === 'favorites' && !f.isFavorite) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.referenceCode.toLowerCase().includes(q) ||
        f.hex.toLowerCase().includes(q) ||
        f.notes.toLowerCase().includes(q)
      );
    });
  }, [formulas, tab, query]);

  const handleExportJson = async () => {
    const jsonText = JSON.stringify(formulas, null, 2);
    try {
      const blob = new Blob([jsonText], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mix-warna-indonesia-formula-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback handled below via clipboard
    }
    try {
      await navigator.clipboard.writeText(jsonText);
    } catch {
      // Ignore if clipboard permission not granted
    }
    setExportedFeedback(true);
    setTimeout(() => setExportedFeedback(false), 1800);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '[]'));
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item) =>
              item &&
              typeof item.name === 'string' &&
              typeof item.hex === 'string' &&
              item.composition
          );
          if (valid.length > 0) {
            onImportFormulas(valid);
          }
        }
      } catch {
        // Ignore malformed JSON silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Compact Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tersimpan ({formulas.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('favorites')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'favorites'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Favorit ({formulas.filter((f) => f.isFavorite).length})
            </button>
          </div>

          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau kode..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3 w-3 text-slate-500" />
            Impor
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {exportedFeedback ? (
              <>
                <Check className="h-3 w-3 text-emerald-700" />
                Tersalin
              </>
            ) : (
              <>
                <Download className="h-3 w-3 text-slate-500" />
                Ekspor
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Formula Baru
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-xs font-semibold text-slate-900">
            {tab === 'favorites'
              ? 'Belum ada formula Favorit.'
              : 'Belum ada formula tersimpan yang sesuai pencarian.'}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            <Plus className="h-3.5 w-3.5" />
            Buat Formula Baru
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((formula) => {
            const industry =
              INDUSTRY_PROFILES.find((i) => i.id === formula.industry) ??
              INDUSTRY_PROFILES[0];
            const batch = calculateBatch(
              formula.composition,
              formula.batchAmount,
              formula.batchUnit,
              industry
            );

            return (
              <div
                key={formula.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200"
                        style={{ backgroundColor: formula.hex }}
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {formula.name}
                        </h3>
                        <p className="truncate text-[11px] text-slate-500">
                          {formula.referenceCode} · {industry.shortName} ·{' '}
                          <span className="font-mono">{formula.hex}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(formula.id)}
                      aria-label={
                        formula.isFavorite ? 'Hapus dari favorit' : 'Tandai favorit'
                      }
                      className={`rounded p-1 transition-colors ${
                        formula.isFavorite
                          ? 'text-amber-500 hover:bg-amber-50'
                          : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                      }`}
                    >
                      <Star
                        className="h-3.5 w-3.5"
                        fill={formula.isFavorite ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Compact 5 Pigment Proportions */}
                  <div className="mt-3 grid grid-cols-5 gap-1 rounded-lg bg-slate-50 p-2 text-center font-mono text-[11px] tabular-nums">
                    <div>
                      <span className="block text-[9px] text-slate-400">R</span>
                      <span className="font-semibold text-slate-800">
                        {formula.composition.red}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400">Y</span>
                      <span className="font-semibold text-slate-800">
                        {formula.composition.yellow}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400">B</span>
                      <span className="font-semibold text-slate-800">
                        {formula.composition.blue}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400">K</span>
                      <span className="font-semibold text-slate-800">
                        {formula.composition.black}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400">W</span>
                      <span className="font-semibold text-slate-800">
                        {formula.composition.white}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {batch.totalGrams} g ({batch.totalMl} ml)
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {batch.recommendedBase.split('(')[0].trim()}
                    </span>
                  </div>

                  {formula.notes && (
                    <p className="mt-1.5 line-clamp-1 text-[11px] text-slate-500">
                      {formula.notes}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onLoadToStudio(formula)}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                  >
                    <Sliders className="h-3 w-3" />
                    Buka Studio
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPrintFormula(formula)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Printer className="h-3 w-3" />
                      Label
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFormula(formula.id)}
                      aria-label={`Hapus ${formula.name}`}
                      className="inline-flex items-center rounded-md border border-slate-200 p-1 text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
