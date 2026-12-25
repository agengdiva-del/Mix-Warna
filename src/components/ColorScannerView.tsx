import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Crosshair, ImagePlus, RefreshCw, Sliders } from 'lucide-react';
import { COLOR_DATABASE } from '../data/colorDatabase';
import { CatalogColor, IndustrySectorId, PigmentComposition } from '../types/color';
import {
  findClosestCatalogColors,
  hexToRgb,
  rgbToHex,
  solveCompositionFromHex,
} from '../utils/colorEngine';
import { FormulaBatchPanel } from './FormulaBatchPanel';

interface ColorScannerViewProps {
  industryId: IndustrySectorId;
  onIndustryChange: (id: IndustrySectorId) => void;
  batchAmount: number;
  onBatchAmountChange: (amount: number) => void;
  batchUnit: 'gram' | 'ml';
  onBatchUnitChange: (unit: 'gram' | 'ml') => void;
  onInspectCatalogColor: (color: CatalogColor) => void;
  onSendToManual: (comp: PigmentComposition, label: string, hex: string) => void;
  onOpenSaveModal: (
    comp: PigmentComposition,
    title: string,
    refCode: string,
    std: 'Pantone' | 'RAL' | 'Custom',
    hex: string
  ) => void;
  onOpenPrintModal: (
    comp: PigmentComposition,
    title: string,
    refCode: string,
    hex: string
  ) => void;
}

const SAMPLE_SWATCHES = ['#9A4B2B', '#C8102E', '#FFC72C', '#009A44', '#005EB8', '#293133'];

export const ColorScannerView: React.FC<ColorScannerViewProps> = ({
  industryId,
  onIndustryChange,
  batchAmount,
  onBatchAmountChange,
  batchUnit,
  onBatchUnitChange,
  onInspectCatalogColor,
  onSendToManual,
  onOpenSaveModal,
  onOpenPrintModal,
}) => {
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [pickedHex, setPickedHex] = useState<string>('#9A4B2B');
  const [sampleRadius, setSampleRadius] = useState<1 | 5 | 15>(5);
  const [hasImage, setHasImage] = useState<boolean>(false);
  const [markerPos, setMarkerPos] = useState<{ xPct: number; yPct: number } | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [frozenFrame, setFrozenFrame] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    setFrozenFrame(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Browser tidak mendukung kamera langsung. Gunakan tab Upload Foto.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError(
        'Izin kamera ditolak atau kamera tidak terdeteksi. Unggah foto melalui tab Upload Foto.'
      );
      setCameraActive(false);
    }
  };

  const sampleAverageAt = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
      const w = ctx.canvas.width;
      const h = ctx.canvas.height;
      const half = Math.floor(radius / 2);
      const sx = Math.max(0, x - half);
      const sy = Math.max(0, y - half);
      const sw = Math.min(w - sx, radius);
      const sh = Math.min(h - sy, radius);
      if (sw <= 0 || sh <= 0) return;

      const data = ctx.getImageData(sx, sy, sw, sh).data;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      const count = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        rSum += data[i];
        gSum += data[i + 1];
        bSum += data[i + 2];
      }
      const hex = rgbToHex(rSum / count, gSum / count, bSum / count);
      setPickedHex(hex);
    },
    []
  );

  const handleCaptureFromCamera = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, vw, vh);
    sampleAverageAt(ctx, Math.floor(vw / 2), Math.floor(vh / 2), 15);
    setMarkerPos({ xPct: 50, yPct: 50 });
    setHasImage(true);
    setFrozenFrame(true);
  };

  const loadFileToCanvas = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setHasImage(true);
        const cx = Math.floor(canvas.width / 2);
        const cy = Math.floor(canvas.height / 2);
        sampleAverageAt(ctx, cx, cy, sampleRadius);
        setMarkerPos({ xPct: 50, yPct: 50 });
      };
      if (typeof ev.target?.result === 'string') {
        img.src = ev.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !hasImage) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const px = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const py = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    sampleAverageAt(ctx, px, py, sampleRadius);
    setMarkerPos({
      xPct: Math.max(0, Math.min(100, xPct)),
      yPct: Math.max(0, Math.min(100, yPct)),
    });
  };

  const analysis = useMemo(() => {
    const solved = solveCompositionFromHex(pickedHex);
    const matches = findClosestCatalogColors(pickedHex, COLOR_DATABASE, 4);
    const rgb = hexToRgb(pickedHex);
    return { solved, matches, rgb };
  }, [pickedHex]);

  const closest = analysis.matches[0];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Compact Camera / Photo Sampler */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {(
              [
                { id: 'upload', label: 'Upload Foto' },
                { id: 'camera', label: 'Kamera Live' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  if (m.id === 'upload') {
                    stopCamera();
                    setFrozenFrame(false);
                  } else {
                    startCamera();
                  }
                }}
                className={`relative rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === m.id ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode === m.id && (
                  <motion.span
                    layoutId="scanner-mode-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 text-[11px]">
            <span className="text-slate-400">Area:</span>
            {([1, 5, 15] as const).map((rad) => (
              <button
                key={rad}
                type="button"
                onClick={() => setSampleRadius(rad)}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                  sampleRadius === rad
                    ? 'bg-emerald-800 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {rad}px
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          {mode === 'camera' && !frozenFrame && (
            <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-56 w-full object-cover"
              />
              {cameraActive && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border-2 border-white/90 shadow-sm">
                    <div className="animate-scan-beam h-0.5 w-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                  </div>
                  <span className="mt-2 rounded bg-slate-950/75 px-2 py-0.5 text-[11px] text-white">
                    Arahkan kotak ke target warna
                  </span>
                </div>
              )}
              {cameraError && (
                <div className="flex h-56 flex-col items-center justify-center p-4 text-center text-white">
                  <Camera className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('upload');
                      fileInputRef.current?.click();
                    }}
                    className="mt-3 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
                  >
                    Pilih Foto Sampel
                  </button>
                </div>
              )}
            </div>
          )}

          <div
            className={`relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 ${
              mode === 'camera' && !frozenFrame ? 'hidden' : 'block'
            }`}
          >
            {!hasImage ? (
              <motion.div
                whileHover={{ borderColor: '#047857' }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f && f.type.startsWith('image/')) loadFileToCanvas(f);
                }}
                className="flex h-56 flex-col items-center justify-center border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition-colors"
              >
                <ImagePlus className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-xs font-medium text-slate-800">
                  Unggah atau seret foto sampel warna (JPG/PNG)
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 rounded-md bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  Pilih Foto Sampel
                </motion.button>
              </motion.div>
            ) : (
              <div className="relative flex items-center justify-center bg-slate-900">
                <canvas
                  ref={canvasRef}
                  onClick={handleCanvasClick}
                  className="max-h-60 w-full cursor-crosshair object-contain"
                />
                {markerPos && (
                  <motion.div
                    initial={false}
                    animate={{ left: `${markerPos.xPct}%`, top: `${markerPos.yPct}%` }}
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <Crosshair className="h-5 w-5 text-white drop-shadow" />
                  </motion.div>
                )}
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setMode('upload');
                setFrozenFrame(false);
                loadFileToCanvas(file);
              }
            }}
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {mode === 'camera' && !frozenFrame && cameraActive ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleCaptureFromCamera}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                <Camera className="h-3.5 w-3.5" />
                Ambil &amp; Analisis Titik Tengah
              </motion.button>
            ) : mode === 'camera' && frozenFrame ? (
              <button
                type="button"
                onClick={() => {
                  setFrozenFrame(false);
                  startCamera();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Buka Kamera Ulang
              </button>
            ) : (
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  {hasImage ? 'Klik pada foto untuk sampling.' : 'Atau uji warna sampel cepat:'}
                </span>
                {hasImage && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Ganti Foto
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-1.5">
              {SAMPLE_SWATCHES.map((hex) => (
                <motion.button
                  key={hex}
                  type="button"
                  whileHover={{ scale: 1.18 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setPickedHex(hex)}
                  aria-label={`Uji warna ${hex}`}
                  className={`h-5 w-5 rounded-full border transition-shadow ${
                    pickedHex === hex ? 'border-slate-900 ring-2 ring-emerald-700/30' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-medium text-slate-800">
              <input
                type="color"
                value={pickedHex}
                onChange={(e) => setPickedHex(e.target.value.toUpperCase())}
                className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
              {pickedHex}
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: Compact Analysis Match Strip + Batch Calculator */}
      <div className="space-y-3.5 lg:col-span-7">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="flex items-center gap-3 border-b border-slate-200 p-3 sm:border-b-0 sm:border-r">
              <div
                className="swatch-gloss h-14 w-14 shrink-0 rounded-lg border border-slate-200"
                style={{ backgroundColor: pickedHex }}
              />
              <div>
                <span className="text-[11px] text-slate-500">Warna Terdeteksi</span>
                <div className="font-mono text-base font-bold text-slate-900">
                  {pickedHex}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  RGB ({analysis.rgb.r}, {analysis.rgb.g}, {analysis.rgb.b})
                </div>
              </div>
            </div>

            {closest && (
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="swatch-gloss h-14 w-14 shrink-0 rounded-lg border border-slate-200"
                    style={{ backgroundColor: closest.color.hex }}
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-500">Standar Terdekat</span>
                    <div className="truncate text-sm font-bold text-slate-900">
                      {closest.color.code}
                    </div>
                    <div className="truncate text-[11px] text-slate-600">
                      {closest.color.name} ·{' '}
                      <span className="font-mono text-emerald-800">ΔE {closest.deltaE}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectCatalogColor(closest.color)}
                  className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Detail
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Kandidat:</span>
              {analysis.matches.slice(1).map((m) => (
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
                  {m.color.code}
                </motion.button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onSendToManual(
                  analysis.solved.composition,
                  `Scan ${pickedHex}`,
                  pickedHex
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
            >
              <Sliders className="h-3 w-3" />
              Koreksi Manual
            </button>
          </div>
        </div>

        <FormulaBatchPanel
          title={`Hasil Scan ${pickedHex}`}
          subtitle={closest ? `Dekat ${closest.color.code}` : 'Sampel Kamera/Foto'}
          hex={pickedHex}
          composition={analysis.solved.composition}
          industryId={industryId}
          onIndustryChange={onIndustryChange}
          batchAmount={batchAmount}
          onBatchAmountChange={onBatchAmountChange}
          batchUnit={batchUnit}
          onBatchUnitChange={onBatchUnitChange}
          onSaveClick={() =>
            onOpenSaveModal(
              analysis.solved.composition,
              closest ? `Scan ${closest.color.name}` : `Scan ${pickedHex}`,
              closest ? closest.color.code : pickedHex,
              closest ? closest.color.standard : 'Custom',
              pickedHex
            )
          }
          onPrintClick={() =>
            onOpenPrintModal(
              analysis.solved.composition,
              `Hasil Scan Warna (${pickedHex})`,
              closest ? `Mendekati ${closest.color.code}` : 'Scan Sampel',
              pickedHex
            )
          }
        />
      </div>
    </div>
  );
};
