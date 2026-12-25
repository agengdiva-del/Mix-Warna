import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Bookmark,
  Camera,
  CheckCircle2,
  Database,
  Menu,
  Search,
  Sliders,
} from 'lucide-react';
import { ColorScannerView } from './components/ColorScannerView';
import { DatabaseView } from './components/DatabaseView';
import { HarmoniousPaletteView } from './components/HarmoniousPaletteView';
import { ManualStudioView } from './components/ManualStudioView';
import { PrintTicketModal } from './components/PrintTicketModal';
import { SavedFormulasView } from './components/SavedFormulasView';
import { SaveFormulaModal } from './components/SaveFormulaModal';
import { SearchAndInspectView } from './components/SearchAndInspectView';
import { Sidebar } from './components/Sidebar';
import {
  COLOR_DATABASE,
  DEFAULT_SAVED_FORMULAS,
  INDUSTRY_PROFILES,
} from './data/colorDatabase';
import {
  AppTab,
  CatalogColor,
  ColorStandard,
  IndustrySectorId,
  PigmentComposition,
  SavedFormula,
} from './types/color';

const STORAGE_KEY = 'mix_warna_indonesia_saved_formulas_v1';

const TAB_TITLES: Record<AppTab, string> = {
  search: 'Cari Pantone & RAL',
  manual: 'Formula Manual 5 Warna Induk',
  scanner: 'Scan Warna Kamera & Foto',
  database: 'Database Warna Pantone & RAL',
  saved: 'Formula Saya',
  harmony: 'Palet Warna Serupa & Harmonis',
};

const MOBILE_NAV: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'search', label: 'Cari', icon: Search },
  { id: 'manual', label: 'Racik', icon: Sliders },
  { id: 'scanner', label: 'Scan', icon: Camera },
  { id: 'database', label: 'Katalog', icon: Database },
  { id: 'saved', label: 'Simpan', icon: Bookmark },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('search');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedColor, setSelectedColor] = useState<CatalogColor>(COLOR_DATABASE[0]);
  const [manualComposition, setManualComposition] = useState<PigmentComposition>({
    red: 35,
    yellow: 40,
    blue: 5,
    black: 10,
    white: 10,
  });

  const [industryId, setIndustryId] = useState<IndustrySectorId>('cat-bangunan');
  const [batchAmount, setBatchAmount] = useState<number>(1000);
  const [batchUnit, setBatchUnit] = useState<'gram' | 'ml'>('ml');

  const [savedFormulas, setSavedFormulas] = useState<SavedFormula[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to starter formulas
    }
    return DEFAULT_SAVED_FORMULAS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedFormulas));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedFormulas]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  // Save Modal State
  const [saveModalData, setSaveModalData] = useState<{
    open: boolean;
    composition: PigmentComposition;
    defaultName: string;
    referenceCode: string;
    standard: ColorStandard;
    hex: string;
  } | null>(null);

  // Print Ticket Modal State
  const [printModalData, setPrintModalData] = useState<{
    open: boolean;
    composition: PigmentComposition;
    title: string;
    referenceCode: string;
    hex: string;
    industry: IndustrySectorId;
    batchAmount: number;
    batchUnit: 'gram' | 'ml';
  } | null>(null);

  const handleSelectCatalogColor = (color: CatalogColor) => {
    setSelectedColor(color);
    setActiveTab('search');
  };

  const handleSendToManual = (comp: PigmentComposition, label: string) => {
    setManualComposition(comp);
    setActiveTab('manual');
    showToast(`Komposisi ${label} dimuat ke Studio Formula Manual.`);
  };

  const handleOpenSaveModal = (
    comp: PigmentComposition,
    defaultName: string,
    referenceCode: string,
    standard: ColorStandard,
    hex: string
  ) => {
    setSaveModalData({
      open: true,
      composition: comp,
      defaultName,
      referenceCode,
      standard,
      hex,
    });
  };

  const handleConfirmSaveFormula = (payload: {
    name: string;
    referenceCode: string;
    standard: ColorStandard;
    industry: IndustrySectorId;
    batchAmount: number;
    batchUnit: 'gram' | 'ml';
    notes: string;
    isFavorite: boolean;
  }) => {
    if (!saveModalData) return;
    const now = new Date().toISOString();
    const newItem: SavedFormula = {
      id: `formula-${Date.now()}`,
      name: payload.name,
      referenceCode: payload.referenceCode,
      standard: payload.standard,
      hex: saveModalData.hex,
      composition: saveModalData.composition,
      industry: payload.industry,
      batchAmount: payload.batchAmount,
      batchUnit: payload.batchUnit,
      notes: payload.notes,
      isFavorite: payload.isFavorite,
      createdAt: now,
      updatedAt: now,
    };
    setSavedFormulas((prev) => [newItem, ...prev]);
    setSaveModalData(null);
    showToast(`Formula "${payload.name}" disimpan ke Formula Saya.`);
  };

  const handleOpenPrintModal = (
    comp: PigmentComposition,
    title: string,
    referenceCode: string,
    hex: string,
    customIndustry?: IndustrySectorId,
    customAmount?: number,
    customUnit?: 'gram' | 'ml'
  ) => {
    setPrintModalData({
      open: true,
      composition: comp,
      title,
      referenceCode,
      hex,
      industry: customIndustry ?? industryId,
      batchAmount: customAmount ?? batchAmount,
      batchUnit: customUnit ?? batchUnit,
    });
  };

  const handleToggleFavorite = (id: string) => {
    setSavedFormulas((prev) =>
      prev.map((f) => (f.id === id ? { ...f, isFavorite: !f.isFavorite } : f))
    );
  };

  const handleDeleteFormula = (id: string) => {
    setSavedFormulas((prev) => prev.filter((f) => f.id !== id));
    showToast('Formula dihapus dari daftar tersimpan.');
  };

  const handleLoadSavedToStudio = (formula: SavedFormula) => {
    setManualComposition(formula.composition);
    setIndustryId(formula.industry);
    setBatchAmount(formula.batchAmount);
    setBatchUnit(formula.batchUnit);
    setActiveTab('manual');
    showToast(`Formula "${formula.name}" dimuat ke kalkulator batch.`);
  };

  const handleImportFormulas = (imported: SavedFormula[]) => {
    setSavedFormulas((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = imported.filter((item) => !existingIds.has(item.id));
      return [...fresh, ...prev];
    });
    showToast(`${imported.length} formula berhasil diimpor.`);
  };

  const activeIndustry =
    INDUSTRY_PROFILES.find((i) => i.id === industryId) ?? INDUSTRY_PROFILES[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-slate-50 text-slate-900 lg:h-screen lg:overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          savedCount={savedFormulas.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
          {/* Compact Top Header */}
          <header className="no-print sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                aria-label="Buka navigasi"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span className="hidden whitespace-nowrap text-slate-400 sm:inline">
                  Mix Warna Indonesia
                </span>
                <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                  /
                </span>
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={activeTab}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.14 }}
                    className="truncate text-sm font-semibold text-slate-900"
                  >
                    {TAB_TITLES[activeTab]}
                  </motion.h1>
                </AnimatePresence>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden whitespace-nowrap text-xs text-slate-500 md:inline">
                {activeIndustry.shortName}
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveTab('manual')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
              >
                <Sliders className="h-3.5 w-3.5" />
                Studio Racik
              </motion.button>
            </div>
          </header>

          {/* Main Workspace Viewport with Smooth View Transitions */}
          <main className="mx-auto w-full max-w-7xl flex-1 overflow-y-auto px-3 pb-16 pt-3 sm:px-5 sm:py-4 lg:pb-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'search' && (
                  <SearchAndInspectView
                    selectedColor={selectedColor}
                    onSelectColor={handleSelectCatalogColor}
                    industryId={industryId}
                    onIndustryChange={setIndustryId}
                    batchAmount={batchAmount}
                    onBatchAmountChange={setBatchAmount}
                    batchUnit={batchUnit}
                    onBatchUnitChange={setBatchUnit}
                    onSendToManual={handleSendToManual}
                    onOpenSaveModal={handleOpenSaveModal}
                    onOpenPrintModal={(comp, title, refCode, hex) =>
                      handleOpenPrintModal(comp, title, refCode, hex)
                    }
                  />
                )}

                {activeTab === 'manual' && (
                  <ManualStudioView
                    composition={manualComposition}
                    onCompositionChange={setManualComposition}
                    industryId={industryId}
                    onIndustryChange={setIndustryId}
                    batchAmount={batchAmount}
                    onBatchAmountChange={setBatchAmount}
                    batchUnit={batchUnit}
                    onBatchUnitChange={setBatchUnit}
                    onInspectCatalogColor={handleSelectCatalogColor}
                    onOpenSaveModal={handleOpenSaveModal}
                    onOpenPrintModal={(comp, title, refCode, hex) =>
                      handleOpenPrintModal(comp, title, refCode, hex)
                    }
                  />
                )}

                {activeTab === 'scanner' && (
                  <ColorScannerView
                    industryId={industryId}
                    onIndustryChange={setIndustryId}
                    batchAmount={batchAmount}
                    onBatchAmountChange={setBatchAmount}
                    batchUnit={batchUnit}
                    onBatchUnitChange={setBatchUnit}
                    onInspectCatalogColor={handleSelectCatalogColor}
                    onSendToManual={handleSendToManual}
                    onOpenSaveModal={handleOpenSaveModal}
                    onOpenPrintModal={(comp, title, refCode, hex) =>
                      handleOpenPrintModal(comp, title, refCode, hex)
                    }
                  />
                )}

                {activeTab === 'database' && (
                  <DatabaseView
                    selectedCode={selectedColor.code}
                    onSelectColor={handleSelectCatalogColor}
                  />
                )}

                {activeTab === 'saved' && (
                  <SavedFormulasView
                    formulas={savedFormulas}
                    onToggleFavorite={handleToggleFavorite}
                    onDeleteFormula={handleDeleteFormula}
                    onLoadToStudio={handleLoadSavedToStudio}
                    onPrintFormula={(f) =>
                      handleOpenPrintModal(
                        f.composition,
                        f.name,
                        f.referenceCode,
                        f.hex,
                        f.industry,
                        f.batchAmount,
                        f.batchUnit
                      )
                    }
                    onCreateNew={() => setActiveTab('manual')}
                    onImportFormulas={handleImportFormulas}
                  />
                )}

                {activeTab === 'harmony' && (
                  <HarmoniousPaletteView
                    baseColor={selectedColor}
                    onSelectColor={handleSelectCatalogColor}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Compact Mobile Quick-Nav Bar (easy thumb access on Android APK) */}
          <nav
            aria-label="Navigasi Cepat"
            className="no-print fixed bottom-0 left-0 right-0 z-30 flex h-13 items-center justify-around border-t border-slate-200 bg-white/95 px-1 backdrop-blur-xs lg:hidden"
          >
            {MOBILE_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition-colors ${
                    isActive ? 'text-emerald-800' : 'text-slate-500'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                      className="absolute top-0 h-0.5 w-8 rounded-full bg-emerald-800"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Save Formula Modal */}
        <AnimatePresence>
          {saveModalData && (
            <SaveFormulaModal
              key="save-formula-modal"
              isOpen={saveModalData.open}
              onClose={() => setSaveModalData(null)}
              defaultName={saveModalData.defaultName}
              referenceCode={saveModalData.referenceCode}
              standard={saveModalData.standard}
              hex={saveModalData.hex}
              composition={saveModalData.composition}
              industryId={industryId}
              batchAmount={batchAmount}
              batchUnit={batchUnit}
              onConfirmSave={handleConfirmSaveFormula}
            />
          )}
        </AnimatePresence>

        {/* Print Production Label Modal */}
        <AnimatePresence>
          {printModalData && (
            <PrintTicketModal
              key="print-ticket-modal"
              isOpen={printModalData.open}
              onClose={() => setPrintModalData(null)}
              title={printModalData.title}
              referenceCode={printModalData.referenceCode}
              hex={printModalData.hex}
              composition={printModalData.composition}
              industryId={printModalData.industry}
              batchAmount={printModalData.batchAmount}
              batchUnit={printModalData.batchUnit}
            />
          )}
        </AnimatePresence>

        {/* Animated Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="no-print fixed bottom-16 right-4 z-50 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg lg:bottom-5 lg:right-5"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
