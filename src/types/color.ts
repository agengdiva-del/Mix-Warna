export type PigmentKey = 'red' | 'yellow' | 'blue' | 'black' | 'white';

export interface PigmentComposition {
  red: number;
  yellow: number;
  blue: number;
  black: number;
  white: number;
}

export type ColorStandard = 'Pantone' | 'RAL' | 'Custom';

export type ColorFamily =
  | 'Merah'
  | 'Oranye'
  | 'Kuning'
  | 'Hijau'
  | 'Biru'
  | 'Ungu'
  | 'Coklat'
  | 'Netral';

export type IndustrySectorId =
  | 'cat-bangunan'
  | 'sablon-tekstil'
  | 'percetakan-offset'
  | 'resin-epoxy'
  | 'kreatif-umkm';

export interface IndustryProfile {
  id: IndustrySectorId;
  name: string;
  shortName: string;
  description: string;
  /** Average paste/ink/paint density in g/ml */
  avgDensity: number;
  /** Default batch unit */
  defaultUnit: 'gram' | 'ml';
  /** Default batch size */
  defaultAmount: number;
  /** Preset batch sizes for quick industrial selection */
  presets: Array<{ label: string; amount: number; unit: 'gram' | 'ml' }>;
  /** Mixing ratio guidance (e.g., binder/base note) */
  mixingNote: string;
  /** Comparable industrial system reference */
  systemReference: string;
}

export interface CatalogColor {
  code: string;
  name: string;
  standard: 'Pantone' | 'RAL';
  series: string;
  hex: string;
  family: ColorFamily;
  description: string;
  usage: string;
  /** Optional pre-calibrated composition; if omitted, computed via Kubelka-Munk solver */
  composition?: PigmentComposition;
}

export interface SavedFormula {
  id: string;
  name: string;
  referenceCode: string;
  standard: ColorStandard;
  hex: string;
  composition: PigmentComposition;
  industry: IndustrySectorId;
  batchAmount: number;
  batchUnit: 'gram' | 'ml';
  notes: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface LABColor {
  l: number;
  a: number;
  b: number;
}

export interface CMYKColor {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface HSLColor {
  h: number;
  s: number;
  l: number;
}

export interface PigmentDefinition {
  key: PigmentKey;
  nameId: string;
  nameEn: string;
  industrialCode: string;
  swatchHex: string;
  densityGPerMl: number;
}

export interface BatchCalculationRow {
  key: PigmentKey;
  nameId: string;
  nameEn: string;
  industrialCode: string;
  swatchHex: string;
  percentage: number;
  grams: number;
  milliliters: number;
  /** Standard tinting machine shots (1 shot = 0.077 ml ≈ 1/384 fl oz or 1 ml = 13 shots) */
  shots: number;
}

export interface ColorMatchResult {
  color: CatalogColor;
  deltaE: number;
  matchPercent: number;
}

export type AppTab =
  | 'search'
  | 'manual'
  | 'scanner'
  | 'database'
  | 'saved'
  | 'harmony';
