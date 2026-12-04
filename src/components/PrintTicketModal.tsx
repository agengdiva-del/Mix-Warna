import React, { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import { INDUSTRY_PROFILES } from '../data/colorDatabase';
import { IndustrySectorId, PigmentComposition } from '../types/color';
import { calculateBatch, hexToRgb, normalizeComposition, rgbToCmyk } from '../utils/colorEngine';

interface PrintTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  referenceCode: string;
  hex: string;
  composition: PigmentComposition;
  industryId: IndustrySectorId;
  batchAmount: number;
  batchUnit: 'gram' | 'ml';
}

export const PrintTicketModal: React.FC<PrintTicketModalProps> = ({
  isOpen,
  onClose,
  title,
  referenceCode,
  hex,
  composition,
  industryId,
  batchAmount,
  batchUnit,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const industry =
    INDUSTRY_PROFILES.find((i) => i.id === industryId) ?? INDUSTRY_PROFILES[0];
  const norm = normalizeComposition(composition);
  const batch = calculateBatch(norm, batchAmount, batchUnit, industry);
  const rgb = hexToRgb(hex);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleCopyTicket = async () => {
    const lines = [
      `MIX WARNA INDONESIA — KARTU RACIKAN BATCH`,
      `Nama: ${title}`,
      `Referensi: ${referenceCode} · Sektor: ${industry.shortName} · Tgl: ${dateStr}`,
      `HEX: ${hex} | RGB: ${rgb.r},${rgb.g},${rgb.b} | CMYK: ${cmyk.c}/${cmyk.m}/${cmyk.y}/${cmyk.k}`,
      `Base: ${batch.recommendedBase}`,
      `-----------------------------------------`,
      ...batch.rows.map(
        (r) =>
          `${r.nameEn} (${r.nameId}): ${r.percentage}% | ${r.grams.toFixed(2)} g | ${r.milliliters.toFixed(2)} ml`
      ),
      `-----------------------------------------`,
      `Total: 100% | ${batch.totalGrams.toFixed(2)} g | ${batch.totalMl.toFixed(2)} ml`,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-ticket-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 id="print-ticket-title" className="text-base font-semibold text-slate-900">
            Label Formula Produksi Siap Cetak
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal cetak"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Mix Warna Indonesia · Kartu Racikan Batch
                </p>
                <h4 className="mt-1 text-lg font-bold text-slate-900">{title}</h4>
                <p className="mt-0.5 text-xs text-slate-600">
                  Referensi: {referenceCode} · Sektor: {industry.shortName} · Tanggal: {dateStr}
                </p>
              </div>
              <div
                className="h-14 w-20 shrink-0 rounded-md border border-slate-300"
                style={{ backgroundColor: hex }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 border-b border-slate-200 pb-3 text-xs">
              <div>
                <span className="text-slate-500">Kode HEX / RGB</span>
                <p className="font-mono font-semibold text-slate-900">
                  {hex} ({rgb.r},{rgb.g},{rgb.b})
                </p>
              </div>
              <div>
                <span className="text-slate-500">CMYK</span>
                <p className="font-mono font-semibold text-slate-900">
                  {cmyk.c}/{cmyk.m}/{cmyk.y}/{cmyk.k}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Base Tinting</span>
                <p className="font-mono font-semibold text-slate-900">
                  {batch.recommendedBase.split('(')[0].trim()}
                </p>
              </div>
            </div>

            <table className="mt-3 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5">Pigmen Induk</th>
                  <th className="py-1.5 text-right">Persen</th>
                  <th className="py-1.5 text-right">Berat (g)</th>
                  <th className="py-1.5 text-right">Volume (ml)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {batch.rows.map((row) => (
                  <tr key={row.key}>
                    <td className="py-1.5 font-sans font-medium text-slate-900">
                      {row.nameEn} ({row.nameId})
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{row.percentage}%</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {row.grams.toFixed(2)} g
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {row.milliliters.toFixed(2)} ml
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 font-mono font-bold text-slate-900">
                  <td className="pt-2 font-sans">Total Batch</td>
                  <td className="pt-2 text-right tabular-nums">100%</td>
                  <td className="pt-2 text-right tabular-nums">{batch.totalGrams.toFixed(2)} g</td>
                  <td className="pt-2 text-right tabular-nums">{batch.totalMl.toFixed(2)} ml</td>
                </tr>
              </tfoot>
            </table>

            <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              {industry.mixingNote}
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleCopyTicket}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" />
                Salin Teks
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Printer className="h-4 w-4" />
            Cetak Kartu
          </button>
        </div>
      </div>
    </div>
  );
};
