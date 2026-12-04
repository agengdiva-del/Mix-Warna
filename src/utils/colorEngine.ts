import {
  BatchCalculationRow,
  CatalogColor,
  CMYKColor,
  ColorMatchResult,
  HSLColor,
  IndustryProfile,
  LABColor,
  PigmentComposition,
  PigmentDefinition,
  PigmentKey,
  RGBColor,
} from '../types/color';

export const PIGMENT_DEFINITIONS: PigmentDefinition[] = [
  {
    key: 'red',
    nameId: 'Merah',
    nameEn: 'Red',
    industrialCode: 'PR-112 · Carmine Base',
    swatchHex: '#D1192E',
    densityGPerMl: 1.18,
  },
  {
    key: 'yellow',
    nameId: 'Kuning',
    nameEn: 'Yellow',
    industrialCode: 'PY-74 · Hansa Yellow Base',
    swatchHex: '#F4C414',
    densityGPerMl: 1.14,
  },
  {
    key: 'blue',
    nameId: 'Biru',
    nameEn: 'Blue',
    industrialCode: 'PB-15:3 · Phthalo Blue Base',
    swatchHex: '#0D5BB5',
    densityGPerMl: 1.16,
  },
  {
    key: 'black',
    nameId: 'Hitam',
    nameEn: 'Black',
    industrialCode: 'PBk-7 · Carbon Black Base',
    swatchHex: '#18181B',
    densityGPerMl: 1.24,
  },
  {
    key: 'white',
    nameId: 'Putih',
    nameEn: 'White',
    industrialCode: 'PW-6 · Titanium TiO₂ Base',
    swatchHex: '#F8FAFC',
    densityGPerMl: 1.48,
  },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((ch) => ch + ch)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return '#000000';
}

export function hexToRgb(hex: string): RGBColor {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToCmyk(r: number, g: number, b: number): CMYKColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return {
    c: Math.round(c),
    m: Math.round(m),
    y: Math.round(y),
    k: Math.round(k * 100),
  };
}

export function rgbToHsl(r: number, g: number, b: number): HSLColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RGBColor {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function rgbToLab(r: number, g: number, b: number): LABColor {
  const linearize = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const rl = linearize(r);
  const gl = linearize(g);
  const bl = linearize(b);

  // sRGB to XYZ (D65)
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function hexToLab(hex: string): LABColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToLab(r, g, b);
}

/**
 * CIEDE2000 perceptual color difference (industry standard for paint & print QC)
 */
export function deltaE2000(lab1: LABColor, lab2: LABColor): number {
  const deg2rad = (deg: number) => (deg * Math.PI) / 180;
  const rad2deg = (rad: number) => (rad * 180) / Math.PI;

  const C1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
  const C2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
  const Cbar = (C1 + C2) / 2;

  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1Prime = (1 + G) * lab1.a;
  const a2Prime = (1 + G) * lab2.a;

  const C1Prime = Math.sqrt(a1Prime * a1Prime + lab1.b * lab1.b);
  const C2Prime = Math.sqrt(a2Prime * a2Prime + lab2.b * lab2.b);

  const hPrime = (bVal: number, aPrime: number) => {
    if (bVal === 0 && aPrime === 0) return 0;
    const h = rad2deg(Math.atan2(bVal, aPrime));
    return h >= 0 ? h : h + 360;
  };

  const h1Prime = hPrime(lab1.b, a1Prime);
  const h2Prime = hPrime(lab2.b, a2Prime);

  const dLPrime = lab2.l - lab1.l;
  const dCPrime = C2Prime - C1Prime;

  let dhPrime = 0;
  if (C1Prime * C2Prime !== 0) {
    const diff = h2Prime - h1Prime;
    if (Math.abs(diff) <= 180) dhPrime = diff;
    else if (diff > 180) dhPrime = diff - 360;
    else dhPrime = diff + 360;
  }

  const dHPrime = 2 * Math.sqrt(C1Prime * C2Prime) * Math.sin(deg2rad(dhPrime / 2));

  const LbarPrime = (lab1.l + lab2.l) / 2;
  const CbarPrime = (C1Prime + C2Prime) / 2;

  let hbarPrime = h1Prime + h2Prime;
  if (C1Prime * C2Prime !== 0) {
    if (Math.abs(h1Prime - h2Prime) <= 180) hbarPrime = (h1Prime + h2Prime) / 2;
    else if (h1Prime + h2Prime < 360) hbarPrime = (h1Prime + h2Prime + 360) / 2;
    else hbarPrime = (h1Prime + h2Prime - 360) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos(deg2rad(hbarPrime - 30)) +
    0.24 * Math.cos(deg2rad(2 * hbarPrime)) +
    0.32 * Math.cos(deg2rad(3 * hbarPrime + 6)) -
    0.2 * Math.cos(deg2rad(4 * hbarPrime - 63));

  const dTheta = 30 * Math.exp(-Math.pow((hbarPrime - 275) / 25, 2));
  const CbarPrime7 = Math.pow(CbarPrime, 7);
  const RC = 2 * Math.sqrt(CbarPrime7 / (CbarPrime7 + Math.pow(25, 7)));

  const LbarMinus50Sq = Math.pow(LbarPrime - 50, 2);
  const SL = 1 + (0.015 * LbarMinus50Sq) / Math.sqrt(20 + LbarMinus50Sq);
  const SC = 1 + 0.045 * CbarPrime;
  const SH = 1 + 0.015 * CbarPrime * T;
  const RT = -Math.sin(deg2rad(2 * dTheta)) * RC;

  return Math.sqrt(
    Math.pow(dLPrime / SL, 2) +
      Math.pow(dCPrime / SC, 2) +
      Math.pow(dHPrime / SH, 2) +
      RT * (dCPrime / SC) * (dHPrime / SH)
  );
}

/**
 * 6-Band Kubelka-Munk Physical Pigment Mixing Model
 * Bands: [420nm Violet, 465nm Blue, 515nm Cyan-Green, 555nm Yellow-Green, 600nm Orange, 650nm Red]
 */
const PIGMENT_SPECTRA: Record<PigmentKey, { refl: number[]; scatter: number }> = {
  // PR-112 Carmine / Vivid Red
  red: { refl: [0.045, 0.025, 0.02, 0.03, 0.34, 0.80], scatter: 0.92 },
  // PY-74 Hansa Yellow
  yellow: { refl: [0.035, 0.055, 0.42, 0.86, 0.92, 0.89], scatter: 1.05 },
  // PB-15:3 Phthalo Blue
  blue: { refl: [0.40, 0.74, 0.56, 0.14, 0.025, 0.02], scatter: 0.88 },
  // PBk-7 Carbon Black
  black: { refl: [0.022, 0.022, 0.022, 0.022, 0.022, 0.022], scatter: 0.95 },
  // PW-6 Titanium Dioxide
  white: { refl: [0.96, 0.97, 0.975, 0.975, 0.975, 0.97], scatter: 1.45 },
};

// Precomputed K/S = (1 - R)^2 / (2R) per pigment band
const PIGMENT_KS: Record<PigmentKey, number[]> = (Object.keys(PIGMENT_SPECTRA) as PigmentKey[]).reduce(
  (acc, key) => {
    acc[key] = PIGMENT_SPECTRA[key].refl.map((r) => Math.pow(1 - r, 2) / (2 * r));
    return acc;
  },
  {} as Record<PigmentKey, number[]>
);

// Band weights converting 6 spectral reflectances to linear RGB
const BAND_TO_RGB = {
  r: [0.08, 0.0, 0.0, 0.14, 0.36, 0.45],
  g: [0.02, 0.09, 0.34, 0.46, 0.11, 0.0],
  b: [0.32, 0.58, 0.12, 0.0, 0.0, 0.0],
};

function linearToSrgb(c: number): number {
  const clamped = clamp(c, 0, 1);
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

export function mixPigmentsToRgb(comp: PigmentComposition): RGBColor {
  const keys: PigmentKey[] = ['red', 'yellow', 'blue', 'black', 'white'];
  const total = keys.reduce((sum, k) => sum + Math.max(0, comp[k]), 0);
  if (total <= 0.0001) {
    return { r: 248, g: 250, b: 252 };
  }

  const bandRefl = [0, 0, 0, 0, 0, 0];
  for (let b = 0; b < 6; b++) {
    let ksSum = 0;
    let sSum = 0;
    for (const k of keys) {
      const c = Math.max(0, comp[k]) / total;
      const s = PIGMENT_SPECTRA[k].scatter;
      ksSum += c * s * PIGMENT_KS[k][b];
      sSum += c * s;
    }
    const km = ksSum / Math.max(sSum, 1e-6);
    // Kubelka-Munk inverse: R = 1 + (K/S) - sqrt((K/S)^2 + 2*(K/S))
    bandRefl[b] = clamp(1 + km - Math.sqrt(km * km + 2 * km), 0, 1);
  }

  let linR = 0;
  let linG = 0;
  let linB = 0;
  for (let b = 0; b < 6; b++) {
    linR += bandRefl[b] * BAND_TO_RGB.r[b];
    linG += bandRefl[b] * BAND_TO_RGB.g[b];
    linB += bandRefl[b] * BAND_TO_RGB.b[b];
  }

  return {
    r: Math.round(linearToSrgb(linR) * 255),
    g: Math.round(linearToSrgb(linG) * 255),
    b: Math.round(linearToSrgb(linB) * 255),
  };
}

export function mixPigmentsToHex(comp: PigmentComposition): string {
  const { r, g, b } = mixPigmentsToRgb(comp);
  return rgbToHex(r, g, b);
}

/**
 * Normalize composition to integer percentages summing strictly to 100
 */
export function normalizeComposition(comp: PigmentComposition): PigmentComposition {
  const keys: PigmentKey[] = ['red', 'yellow', 'blue', 'black', 'white'];
  const raw = keys.map((k) => Math.max(0, comp[k]));
  const total = raw.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    return { red: 20, yellow: 20, blue: 20, black: 20, white: 20 };
  }
  const scaled = raw.map((v) => (v / total) * 100);
  const floored = scaled.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);

  const remainders = scaled
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floored[remainders[i].idx] += 1;
  }

  return {
    red: floored[0],
    yellow: floored[1],
    blue: floored[2],
    black: floored[3],
    white: floored[4],
  };
}

/**
 * Solves for 5-pigment composition (%) that best reproduces targetHex under Kubelka-Munk mixing
 */
export function solveCompositionFromHex(targetHex: string): {
  composition: PigmentComposition;
  predictedHex: string;
  deltaE: number;
} {
  const targetRgb = hexToRgb(targetHex);
  const targetLab = rgbToLab(targetRgb.r, targetRgb.g, targetRgb.b);
  const keys: PigmentKey[] = ['red', 'yellow', 'blue', 'black', 'white'];

  const evalVec = (vec: number[]): number => {
    const comp: PigmentComposition = {
      red: vec[0],
      yellow: vec[1],
      blue: vec[2],
      black: vec[3],
      white: vec[4],
    };
    const mixed = mixPigmentsToRgb(comp);
    const lab = rgbToLab(mixed.r, mixed.g, mixed.b);
    return deltaE2000(targetLab, lab);
  };

  // Multi-start initial guesses based on target RGB/CMYK intuition
  const cmyk = rgbToCmyk(targetRgb.r, targetRgb.g, targetRgb.b);
  const lum = (0.299 * targetRgb.r + 0.587 * targetRgb.g + 0.114 * targetRgb.b) / 255;

  const candidates: number[][] = [
    [
      Math.max(1, cmyk.m),
      Math.max(1, cmyk.y),
      Math.max(1, cmyk.c),
      Math.max(0, cmyk.k * 0.5),
      Math.max(1, lum * 75),
    ],
    [20, 20, 20, 10, 30],
    [60, 20, 5, 5, 10],
    [10, 55, 25, 5, 5],
    [15, 10, 60, 5, 10],
    [5, 5, 5, 5, 80],
    [5, 5, 5, 80, 5],
  ];

  let bestVec = [20, 20, 20, 20, 20];
  let bestScore = Infinity;

  const projectSimplex = (v: number[]) => {
    const clamped = v.map((x) => Math.max(0, x));
    const sum = clamped.reduce((a, b) => a + b, 0);
    if (sum <= 0) return [20, 20, 20, 20, 20];
    return clamped.map((x) => (x / sum) * 100);
  };

  for (const init of candidates) {
    let cur = projectSimplex(init);
    let curScore = evalVec(cur);

    for (const step of [18, 9, 4, 2, 1]) {
      let improved = true;
      let iter = 0;
      while (improved && iter < 16) {
        improved = false;
        iter++;
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < 5; j++) {
            if (i === j || cur[j] < 0.5) continue;
            const delta = Math.min(step, cur[j]);
            const next = [...cur];
            next[i] += delta;
            next[j] -= delta;
            const s = evalVec(next);
            if (s < curScore - 0.01) {
              cur = next;
              curScore = s;
              improved = true;
            }
          }
        }
      }
    }

    if (curScore < bestScore) {
      bestScore = curScore;
      bestVec = cur;
    }
  }

  const normalized = normalizeComposition({
    red: bestVec[0],
    yellow: bestVec[1],
    blue: bestVec[2],
    black: bestVec[3],
    white: bestVec[4],
  });

  const predictedHex = mixPigmentsToHex(normalized);
  const predictedLab = hexToLab(predictedHex);
  return {
    composition: normalized,
    predictedHex,
    deltaE: Number(deltaE2000(targetLab, predictedLab).toFixed(2)),
  };
}

/**
 * Calculates exact gram, ml, and tinting shots per pigment for a target batch
 */
export function calculateBatch(
  comp: PigmentComposition,
  batchAmount: number,
  batchUnit: 'gram' | 'ml',
  industry: IndustryProfile
): {
  rows: BatchCalculationRow[];
  totalGrams: number;
  totalMl: number;
  effectiveDensity: number;
  recommendedBase: string;
} {
  const norm = normalizeComposition(comp);
  const safeAmount = Math.max(1, batchAmount);

  // Compute weighted pigment blend density blended with industry medium density
  const pigmentWeightedDensity = PIGMENT_DEFINITIONS.reduce((acc, p) => {
    return acc + (norm[p.key] / 100) * p.densityGPerMl;
  }, 0);
  const effectiveDensity = Number(((pigmentWeightedDensity + industry.avgDensity) / 2).toFixed(3));

  const totalGrams = batchUnit === 'gram' ? safeAmount : safeAmount * effectiveDensity;
  const totalMl = batchUnit === 'ml' ? safeAmount : safeAmount / effectiveDensity;

  const rows: BatchCalculationRow[] = PIGMENT_DEFINITIONS.map((p) => {
    const pct = norm[p.key];
    const grams = (totalGrams * pct) / 100;
    const ml = (totalMl * pct) / 100;
    // Standard tinting shot ≈ 1/384 fl oz ≈ 0.077 ml (≈ 13 shots per ml)
    const shots = ml * 12.98;
    return {
      key: p.key,
      nameId: p.nameId,
      nameEn: p.nameEn,
      industrialCode: p.industrialCode,
      swatchHex: p.swatchHex,
      percentage: pct,
      grams: Number(grams.toFixed(2)),
      milliliters: Number(ml.toFixed(2)),
      shots: Math.round(shots),
    };
  });

  let recommendedBase = 'Base C (Deep / Clear Accent Base)';
  if (norm.white >= 65) {
    recommendedBase = 'Base A (White / Pastel Tint Base)';
  } else if (norm.white >= 25) {
    recommendedBase = 'Base B (Medium / Mid-Tone Base)';
  }

  return {
    rows,
    totalGrams: Number(totalGrams.toFixed(2)),
    totalMl: Number(totalMl.toFixed(2)),
    effectiveDensity,
    recommendedBase,
  };
}

/**
 * Find closest matching Pantone / RAL colors from database using CIEDE2000
 */
export function findClosestCatalogColors(
  targetHex: string,
  catalog: CatalogColor[],
  limit = 6,
  excludeCode?: string
): ColorMatchResult[] {
  const targetLab = hexToLab(targetHex);

  return catalog
    .filter((c) => !excludeCode || c.code !== excludeCode)
    .map((color) => {
      const dE = deltaE2000(targetLab, hexToLab(color.hex));
      const matchPercent = Math.max(0, Math.min(100, Math.round(100 - dE * 2.2)));
      return {
        color,
        deltaE: Number(dE.toFixed(2)),
        matchPercent,
      };
    })
    .sort((a, b) => a.deltaE - b.deltaE)
    .slice(0, limit);
}

/**
 * Generate harmonious color schemes (Triadic, Complementary, Analogous, Split-Complementary, Monochromatic)
 */
export interface HarmonyGroup {
  id: string;
  title: string;
  description: string;
  swatches: Array<{
    hex: string;
    label: string;
    nearestCode: string;
    nearestName: string;
  }>;
}

export function generateHarmoniousPalettes(
  baseHex: string,
  catalog: CatalogColor[]
): HarmonyGroup[] {
  const { r, g, b } = hexToRgb(baseHex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const effectiveS = s < 12 ? 35 : s;
  const effectiveL = l < 12 ? 35 : l > 88 ? 65 : l;

  const mapSwatch = (hex: string, label: string) => {
    const closest = findClosestCatalogColors(hex, catalog, 1)[0];
    return {
      hex,
      label,
      nearestCode: closest ? closest.color.code : 'Custom',
      nearestName: closest ? closest.color.name : hex,
    };
  };

  return [
    {
      id: 'triadic',
      title: 'Triadik',
      description: 'Tiga warna berjarak 120° pada roda warna, seimbang dan kontras untuk branding & kemasan.',
      swatches: [
        mapSwatch(baseHex, 'Utama'),
        mapSwatch(hslToHex((h + 120) % 360, effectiveS, effectiveL), '+120°'),
        mapSwatch(hslToHex((h + 240) % 360, effectiveS, effectiveL), '+240°'),
      ],
    },
    {
      id: 'complementary',
      title: 'Komplementer',
      description: 'Warna berseberangan 180° untuk aksen kuat pada sablon, poster, dan interior.',
      swatches: [
        mapSwatch(baseHex, 'Utama'),
        mapSwatch(hslToHex((h + 180) % 360, effectiveS, effectiveL), 'Komplemen 180°'),
        mapSwatch(hslToHex((h + 180) % 360, Math.max(15, effectiveS - 20), clamp(effectiveL + 22, 18, 88)), 'Komplemen Terang'),
      ],
    },
    {
      id: 'analogous',
      title: 'Analogus',
      description: 'Deretan warna bersebelahan (±30°), harmonis dan natural untuk cat bangunan & tekstil.',
      swatches: [
        mapSwatch(hslToHex((h - 30 + 360) % 360, effectiveS, effectiveL), '-30°'),
        mapSwatch(baseHex, 'Utama'),
        mapSwatch(hslToHex((h + 30) % 360, effectiveS, effectiveL), '+30°'),
        mapSwatch(hslToHex((h + 60) % 360, Math.max(20, effectiveS - 10), clamp(effectiveL + 8, 20, 82)), '+60°'),
      ],
    },
    {
      id: 'monochromatic',
      title: 'Monokromatik',
      description: 'Gradasi kecerahan satu rona untuk hirarki tipografi, fasad bangunan, dan resin.',
      swatches: [
        mapSwatch(hslToHex(h, effectiveS, clamp(effectiveL - 22, 12, 85)), 'Gelap'),
        mapSwatch(baseHex, 'Utama'),
        mapSwatch(hslToHex(h, Math.max(10, effectiveS - 12), clamp(effectiveL + 18, 20, 88)), 'Sedang'),
        mapSwatch(hslToHex(h, Math.max(8, effectiveS - 24), clamp(effectiveL + 32, 30, 94)), 'Pastel'),
      ],
    },
  ];
}

export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  const { r, g, b } = hexToRgb(hex);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 145 ? '#0F172A' : '#FFFFFF';
}
