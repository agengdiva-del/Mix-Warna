import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { INDUSTRY_PROFILES } from '../data/colorDatabase';
import { ColorStandard, IndustrySectorId, PigmentComposition } from '../types/color';
import { getContrastTextColor, normalizeComposition } from '../utils/colorEngine';

interface SaveFormulaModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultName: string;
  referenceCode: string;
  standard: ColorStandard;
  hex: string;
  composition: PigmentComposition;
  industryId: IndustrySectorId;
  batchAmount: number;
  batchUnit: 'gram' | 'ml';
  onConfirmSave: (payload: {
    name: string;
    referenceCode: string;
    standard: ColorStandard;
    industry: IndustrySectorId;
    batchAmount: number;
    batchUnit: 'gram' | 'ml';
    notes: string;
    isFavorite: boolean;
  }) => void;
}

export const SaveFormulaModal: React.FC<SaveFormulaModalProps> = ({
  isOpen,
  onClose,
  defaultName,
  referenceCode,
  standard,
  hex,
  composition,
  industryId,
  batchAmount,
  batchUnit,
  onConfirmSave,
}) => {
  const [name, setName] = useState(defaultName);
  const [industry, setIndustry] = useState<IndustrySectorId>(industryId);
  const [notes, setNotes] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const norm = normalizeComposition(composition);
  const contrastText = getContrastTextColor(hex);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || defaultName || 'Formula Campuran';
    onConfirmSave({
      name: trimmed,
      referenceCode,
      standard,
      industry,
      batchAmount,
      batchUnit,
      notes: notes.trim(),
      isFavorite,
    });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h3 id="save-modal-title" className="text-sm font-semibold text-slate-900">
            Simpan Formula Warna
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <div
            className="swatch-gloss flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
            style={{ backgroundColor: hex, color: contrastText }}
          >
            <div>
              <div className="text-sm font-semibold">{referenceCode}</div>
              <div className="font-mono text-xs opacity-90">{hex}</div>
            </div>
            <div className="font-mono text-[11px] tabular-nums">
              R {norm.red}% · Y {norm.yellow}% · B {norm.blue}% · K {norm.black}% · W {norm.white}%
            </div>
          </div>

          <div>
            <label htmlFor="formula-name-input" className="block text-xs font-semibold text-slate-700">
              Nama Formula / Proyek
            </label>
            <input
              id="formula-name-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Merah Logo Kemasan Kopi"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="modal-industry-select" className="block text-xs font-semibold text-slate-700">
                Kebutuhan Industri
              </label>
              <select
                id="modal-industry-select"
                value={industry}
                onChange={(e) => setIndustry(e.target.value as IndustrySectorId)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                {INDUSTRY_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-700">Takaran Default</span>
              <p className="mt-2 font-mono text-sm font-medium text-slate-800 tabular-nums">
                {batchAmount} {batchUnit}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="formula-notes-input" className="block text-xs font-semibold text-slate-700">
              Catatan Produksi (Opsional)
            </label>
            <textarea
              id="formula-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Kertas Ivory 310gsm, tambah thinner 1:0,8, atau kode pelanggan."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
            />
            <span>Tandai sebagai Formula Favorit</span>
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Simpan ke Formula Saya
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
