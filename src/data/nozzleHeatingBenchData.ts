export interface HeaterBandSpec {
  id: string;
  refCode: string;
  heightMm: number;
  costEur: number;
  powerW: number;
  stages: number;
  wPerMm: number;
  costPerMmEur: number;
  /** Empirical max spacing after H50 head collar (p.15 Acte 1, THC middle, ±20°C limit) */
  empiricalMaxGapAfterH50Mm: number;
  isNew2020?: boolean;
}

/** Catalogue colliers Zoppas Acier Buse B Ø37 mm (CR HotRunner Déc 2020, pages 4 & 36–37) */
export const ZOPPAS_B37_BANDS: HeaterBandSpec[] = [
  {
    id: 'cc50',
    refCode: 'R0304370',
    heightMm: 50,
    costEur: 16.0,
    powerW: 230,
    stages: 1,
    wPerMm: 4.6,
    costPerMmEur: 0.32,
    empiricalMaxGapAfterH50Mm: 145,
  },
  {
    id: 'cc90',
    refCode: 'R0304371',
    heightMm: 90,
    costEur: 17.9,
    powerW: 420,
    stages: 1,
    wPerMm: 4.67,
    costPerMmEur: 0.2,
    empiricalMaxGapAfterH50Mm: 160,
  },
  {
    id: 'cc130',
    refCode: 'R0304372',
    heightMm: 130,
    costEur: 19.6,
    powerW: 600,
    stages: 2,
    wPerMm: 4.62,
    costPerMmEur: 0.15,
    empiricalMaxGapAfterH50Mm: 150,
  },
  {
    id: 'cc170',
    refCode: 'R0304373',
    heightMm: 170,
    costEur: 21.1,
    powerW: 770,
    stages: 2,
    wPerMm: 4.53,
    costPerMmEur: 0.12,
    empiricalMaxGapAfterH50Mm: 160,
  },
  {
    id: 'cc210',
    refCode: 'R0304374',
    heightMm: 210,
    costEur: 23.6,
    powerW: 950,
    stages: 3,
    wPerMm: 4.52,
    costPerMmEur: 0.11,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc250',
    refCode: 'R0304375',
    heightMm: 250,
    costEur: 25.5,
    powerW: 1150,
    stages: 3,
    wPerMm: 4.6,
    costPerMmEur: 0.1,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc290',
    refCode: 'R0304376',
    heightMm: 290,
    costEur: 26.7,
    powerW: 1300,
    stages: 3,
    wPerMm: 4.48,
    costPerMmEur: 0.09,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc330',
    refCode: 'R0304377',
    heightMm: 330,
    costEur: 31.0,
    powerW: 1500,
    stages: 4,
    wPerMm: 4.55,
    costPerMmEur: 0.09,
    empiricalMaxGapAfterH50Mm: 124,
  },
  {
    id: 'cc380',
    refCode: 'NEW-H380 (2020)',
    heightMm: 380,
    costEur: 39.0,
    powerW: 1725,
    stages: 4,
    wPerMm: 4.54,
    costPerMmEur: 0.1,
    empiricalMaxGapAfterH50Mm: 120,
    isNew2020: true,
  },
];

export interface NozzleLengthReference {
  id: string;
  zMm: number;
  bodyLengthColdMm: number;
  label: string;
  monoHeatupMin: number;
  multiHeatupMin: number;
}

export const BENCH_NOZZLE_STANDARDS: NozzleLengthReference[] = [
  {
    id: 'z156',
    zMm: 156,
    bodyLengthColdMm: 105.54,
    label: 'Z = 156 mm (L_CB = 105,5 mm)',
    monoHeatupMin: 15,
    multiHeatupMin: 14,
  },
  {
    id: 'z260',
    zMm: 260,
    bodyLengthColdMm: 208.22,
    label: 'Z = 260 mm (L_CB = 208,2 mm)',
    monoHeatupMin: 19,
    multiHeatupMin: 15,
  },
  {
    id: 'z520',
    zMm: 520,
    bodyLengthColdMm: 468.22,
    label: 'Z = 520 mm (L_CB = 468,2 mm)',
    monoHeatupMin: 37,
    multiHeatupMin: 15,
  },
  {
    id: 'z832',
    zMm: 832,
    bodyLengthColdMm: 780.22,
    label: 'Z = 832 mm (L_CB = 780,2 mm)',
    monoHeatupMin: 52,
    multiHeatupMin: 16,
  },
];

export interface BandConfigInput {
  heightMm: number;
  /** Position thermocouple en % depuis le côté embout/tête du collier (10..90%) */
  thcPosPct: number;
}

export interface BenchmarkTrialPreset {
  id: string;
  essaiCode: string;
  acte: 'Acte 1' | 'Acte 2' | 'Techtip' | 'Déploiement';
  title: string;
  zMm: number;
  bodyLengthMm: number;
  heatingMode: 'multizone' | 'monozone';
  supplier: 'zoppas' | 'acim';
  bands: BandConfigInput[];
  /** Gaps in mm: [tipOffset, ...betweenBands, lastBandToDI] */
  tipOffsetMm: number;
  gapsBetweenMm: number[];
  gapToDiMm: number;
  bagueThermalBridge: boolean;
  gripacimGrease: boolean;
  protectiveTube: boolean;
  horizontalMount: boolean;
  excessTape3M: boolean;
  measuredPeakC: number;
  measuredMinC: number;
  /** Pic interne IR / surchauffe mesurée hors trous X1..X18 (colonne PIC de Profile.pdf) */
  picTempC?: number;
  /** Temps de montée à 250 °C (min..max issus de 250degres.pdf) */
  warmupMinMin?: number;
  warmupMaxMin?: number;
  verdict: 'Conforme' | 'Limite' | 'Non conforme';
  observation: string;
}

/** Essais représentatifs issus des matrices Acte 1 (1–52), Acte 2 (53–127), Techtip (128–134) & Déploiement (Final.pdf) */
export const BENCHMARK_TRIALS: BenchmarkTrialPreset[] = [
  {
    id: 'essai-13',
    essaiCode: 'Essai 13 · STD',
    acte: 'Acte 1',
    title: '156 Multi Standard (50 / 7 / 50 · eDI=17)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 80 },
      { heightMm: 50, thcPosPct: 43 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [7],
    gapToDiMm: 17,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 264,
    measuredMinC: 244,
    verdict: 'Conforme',
    observation: 'Acte 1 réel : [264, 255, 253, 244] (+14 / -6 °C, amp 20 °C). Suréquipé en 2 zones pour 105,5 mm.',
  },
  {
    id: 'essai-15',
    essaiCode: 'Essai 15 · Nv Multi',
    acte: 'Acte 1',
    title: '156 Monozone Optimisé (CC50 seul · écart DI 74 mm)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [{ heightMm: 50, thcPosPct: 80 }],
    tipOffsetMm: 2,
    gapsBetweenMm: [],
    gapToDiMm: 74,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 266,
    measuredMinC: 247,
    verdict: 'Conforme',
    observation: 'Acte 1 réel : [266, 259, 257, 247] (+16 / -3 °C). Suppression complète zone 2 = -16 €/buse.',
  },
  {
    id: 'essai-54-cc50',
    essaiCode: 'Essai 54–57 · Répétabilité',
    acte: 'Acte 2',
    title: '156 CC50/S70 Zoppas (série 4 répétitions)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [{ heightMm: 50, thcPosPct: 20 }],
    tipOffsetMm: 2,
    gapsBetweenMm: [],
    gapToDiMm: 70,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 274,
    measuredMinC: 250,
    picTempC: 276,
    warmupMinMin: 13.13,
    warmupMaxMin: 17.55,
    verdict: 'Conforme',
    observation: '4 répétitions (54–57) : PIC = [267, 268, 270, 276 °C] (σ = 4,03 °C). Montée à 250 °C en 13:08–17:33.',
  },
  {
    id: 'essai-58-cc90',
    essaiCode: 'Essai 58–62 · CC90 Tête',
    acte: 'Acte 2',
    title: '156 CC90 en tête (Acim 58 & Zoppas 59–62 · PIC 303–313 °C)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'acim',
    bands: [{ heightMm: 90, thcPosPct: 11 }],
    tipOffsetMm: 2,
    gapsBetweenMm: [],
    gapToDiMm: 30,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 297,
    measuredMinC: 250,
    picTempC: 303,
    warmupMinMin: 10.05,
    warmupMaxMin: 12.58,
    verdict: 'Non conforme',
    observation: 'Acim 58 PIC=303 °C ; Zoppas 59–62 PIC=[307, 303, 313, 305 °C] (325 °C avec Scotch 3M 62C) : proscrit.',
  },
  {
    id: 'essai-9-260',
    essaiCode: 'Essai 9 · STD 260',
    acte: 'Acte 1',
    title: '260 Multi Standard (50 / 30 / 130 · eDI=18)',
    zMm: 260,
    bodyLengthMm: 208.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 75 },
      { heightMm: 130, thcPosPct: 50 },
    ],
    tipOffsetMm: 5,
    gapsBetweenMm: [30],
    gapToDiMm: 18,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 263,
    measuredMinC: 243,
    verdict: 'Conforme',
    observation: 'Corrigé Acte 1 réel : [262, 263, 258, 252, 250, 248, 243] (+13 / -7 °C, amp 20 °C). Conforme (les 292 °C venaient des essais 6–8).',
  },
  {
    id: 'essai-6-260',
    essaiCode: 'Essai 6 · 260 Dérive',
    acte: 'Acte 1',
    title: '260 Multi initial sans H50 tête (292..234 °C)',
    zMm: 260,
    bodyLengthMm: 208.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 90, thcPosPct: 12 },
      { heightMm: 90, thcPosPct: 50 },
    ],
    tipOffsetMm: 5,
    gapsBetweenMm: [25],
    gapToDiMm: 20,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 292,
    measuredMinC: 234,
    verdict: 'Non conforme',
    observation: 'Essais 6–8 Acte 1 : pic à 292–293 °C (+42 °C) et point bas à 234 °C (-16 °C), amplitude 58–59 °C.',
  },
  {
    id: 'nv-260-opt',
    essaiCode: 'Déploiement 260',
    acte: 'Déploiement',
    title: '260 Nouvelle Répartition (50 / 63 / 50 / 62)',
    zMm: 260,
    bodyLengthMm: 208.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 50, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [63],
    gapToDiMm: 62,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 270,
    measuredMinC: 241,
    verdict: 'Conforme',
    observation: 'Remplace le CC130 par un CC50 : profil parfaitement contenu dans 230–270 °C (gain 3,6 €/buse).',
  },
  {
    id: 'essai-17-520',
    essaiCode: 'Essai 17 · STD 520',
    acte: 'Acte 1',
    title: '520 Multi Standard 3 zones (50 / 40 / 170 / 40 / 170)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 80 },
      { heightMm: 170, thcPosPct: 44 },
      { heightMm: 170, thcPosPct: 62 },
    ],
    tipOffsetMm: 10,
    gapsBetweenMm: [40, 40],
    gapToDiMm: 18,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 268,
    measuredMinC: 243,
    verdict: 'Conforme',
    observation: 'Standard 3 zones : +18 / -7 °C (amp 25 °C) mais coûteux (58,2 € colliers + 3 voies régulateur).',
  },
  {
    id: 'nv-520-opt',
    essaiCode: 'Déploiement 520',
    acte: 'Déploiement',
    title: '520 Nouvelle Répartition 2 zones (50 / 73 / 290 / 72)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 290, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [73],
    gapToDiMm: 72,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 260,
    measuredMinC: 237,
    verdict: 'Conforme',
    observation: 'Suppression 1 zone complète (-18,6 à -21,7 €/buse + câblage) ! Conforme ±20 °C.',
  },
  {
    id: 'essai-29-520',
    essaiCode: 'Essai 29 · Acte 1 DI 167',
    acte: 'Acte 1',
    title: '520 DI 167 mm (50 / 140 / 130 / 167 · THC 80/84%)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 80 },
      { heightMm: 130, thcPosPct: 84 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [140],
    gapToDiMm: 167,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 255,
    measuredMinC: 214,
    verdict: 'Non conforme',
    observation: 'Acte 1 réel : +5 / -36 °C (chute à 214 °C côté DI sur écart 167 mm avec CC130).',
  },
  {
    id: 'essai-67-520-reservoir',
    essaiCode: 'Essai 67 · Réservoir PIC 309',
    acte: 'Acte 2',
    title: '520 Réservoir masqué (C50/S128/C290/S19 Xhaut)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 290, thcPosPct: 20 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [128],
    gapToDiMm: 19,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 264,
    measuredMinC: 243,
    picTempC: 309,
    warmupMinMin: 10.0,
    warmupMaxMin: 20.27,
    verdict: 'Non conforme',
    observation: 'Cas d’école Acte 2 : les trous X1..X12 semblent parfaits (243–264 °C, amp 21 °C) mais le PIC interne atteint 309 °C !',
  },
  {
    id: 'essai-75-520-177',
    essaiCode: 'Essai 75 · Acte 2 DI 177',
    acte: 'Acte 2',
    title: '520 Écart DI 177 mm (C50/S50/C210/S77 Xhaut)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 210, thcPosPct: 29 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [50],
    gapToDiMm: 177,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 264,
    measuredMinC: 194,
    picTempC: 265,
    warmupMinMin: 13.02,
    warmupMaxMin: 23.0,
    verdict: 'Non conforme',
    observation: 'Acte 2 réel : +14 / -56 °C (chute à 194 °C, amplitude 70 °C). Montée à 250 °C entre 13:01 et 23:00.',
  },
  {
    id: 'essai-101-520-pic336',
    essaiCode: 'Essai 101 · PIC Max 336 °C',
    acte: 'Acte 2',
    title: '520 Double dérive CC90 + Xhaut (C90/S150/C210/S37)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 90, thcPosPct: 11 },
      { heightMm: 210, thcPosPct: 15 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [150],
    gapToDiMm: 37,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 295,
    measuredMinC: 243,
    picTempC: 336,
    warmupMinMin: 8.27,
    warmupMaxMin: 31.0,
    verdict: 'Non conforme',
    observation: 'Record PIC interne 336 °C (293 °C une fois le THC recentré à 50 % sur essai 102) et 31 min de chauffe !',
  },
  {
    id: 'essai-33-832',
    essaiCode: 'Essai 33 · STD 832',
    acte: 'Acte 1',
    title: '832 Multi Standard (50 / 30 / 330 / 30 / 330 / 30)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 80 },
      { heightMm: 330, thcPosPct: 50 },
      { heightMm: 330, thcPosPct: 46 },
    ],
    tipOffsetMm: 5,
    gapsBetweenMm: [30, 30],
    gapToDiMm: 30,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 267,
    measuredMinC: 231,
    verdict: 'Conforme',
    observation: 'Acte 1 réel : +17 / -19 °C (amp 36 °C, min 231 °C au milieu X10). 3 zones serrées (78 € de colliers).',
  },
  {
    id: 'nv-832-opt',
    essaiCode: 'Déploiement 832',
    acte: 'Déploiement',
    title: '832 Nouvelle Répartition (50 / 77 / 250 / 85 / 250 / 85)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 250, thcPosPct: 50 },
      { heightMm: 250, thcPosPct: 50 },
    ],
    tipOffsetMm: 10,
    gapsBetweenMm: [77, 85],
    gapToDiMm: 85,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 266,
    measuredMinC: 231,
    verdict: 'Conforme',
    observation: 'Descente CC330→CC250 (-11 €/buse), écarts 77/85/85 mm validés à ±20 °C.',
  },
  {
    id: 'essai-113-832-fail',
    essaiCode: 'Essai 113 · 2 Zones 832',
    acte: 'Acte 2',
    title: '832 en 2 zones seulement (50 / 50 / 330 / 369)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 330, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [50],
    gapToDiMm: 369,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 276,
    measuredMinC: 118,
    picTempC: 280,
    warmupMinMin: 12.3,
    warmupMaxMin: 15.95,
    verdict: 'Non conforme',
    observation: 'Acte 2 réel : chute à 118 °C (-132 °C) dans l’écart de 369 mm + PIC à 280 °C : 3 zones obligatoires >591,5 mm.',
  },
  {
    id: 'essai-129-techtip',
    essaiCode: 'Essai 129 · Techtip 832',
    acte: 'Techtip',
    title: '832 Techtip 3 zones (50 / 111 / 210 / 100 / 210 / 115)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 210, thcPosPct: 50 },
      { heightMm: 210, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [111, 100],
    gapToDiMm: 115,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 254,
    measuredMinC: 228,
    picTempC: 275,
    warmupMinMin: 12.75,
    warmupMaxMin: 21.0,
    verdict: 'Limite',
    observation: 'Techtip réel : +4 / -22 °C (chute 228 °C côté tête), PIC = 275 °C, chauffe 14:50–21:00 min.',
  },
];

/**
 * Journal complet des 135 essais issus des 3 PDFs bruts :
 * - Acte1_054c8216.pdf (Essais 1 à 52)
 * - Profile_d64219a8.pdf (Essais 53 à 134 dont 62A/B/C et 101')
 * - 250degres_43fb0e0c.pdf (Temps de montée à 250°C en mm:ss)
 */
export interface RawTrialLogEntry {
  code: string;
  acte: 'Acte 1' | 'Acte 2' | 'Techtip';
  zMm: 156 | 260 | 520 | 832;
  config: string;
  tMaxC: number;
  tMinC: number;
  ampC: number;
  picC?: number;
  warmupMin?: string;
  warmupMax?: string;
  warmupMaxNum?: number;
  status20C: 'OK' | 'Limite' | 'HS';
  presetId?: string;
}

function classify20C(tMaxC: number, tMinC: number, picC?: number): 'OK' | 'Limite' | 'HS' {
  const effectiveMax = Math.max(tMaxC, picC ?? tMaxC);
  if (tMinC >= 230 && effectiveMax <= 270) return 'OK';
  if (tMinC >= 225 && effectiveMax <= 280) return 'Limite';
  return 'HS';
}

const r = (
  code: string,
  acte: 'Acte 1' | 'Acte 2' | 'Techtip',
  zMm: 156 | 260 | 520 | 832,
  config: string,
  tMaxC: number,
  tMinC: number,
  ampC: number,
  picC?: number,
  warmupMin?: string,
  warmupMax?: string,
  presetId?: string
): RawTrialLogEntry => {
  let warmupMaxNum: number | undefined;
  if (warmupMax && warmupMax !== '00:00') {
    const [m, s] = warmupMax.split(':').map(Number);
    if (Number.isFinite(m) && Number.isFinite(s)) warmupMaxNum = Math.round((m + s / 60) * 100) / 100;
  }
  return {
    code,
    acte,
    zMm,
    config,
    tMaxC,
    tMinC,
    ampC,
    picC,
    warmupMin,
    warmupMax,
    warmupMaxNum,
    status20C: classify20C(tMaxC, tMinC, picC),
    presetId,
  };
};

export const ALL_RAW_TRIALS: RawTrialLogEntry[] = [
  // ACTE 1 (52 essais : Z156 [12-15], Z260 [1-11], Z520 [16-31], Z832 [32-52])
  r('1', 'Acte 1', 260, '260 Mono (répétition 1)', 269, 252, 19),
  r('2', 'Acte 1', 260, '260 Mono STD (répétition 2)', 260, 253, 10),
  r('3', 'Acte 1', 260, '260 Mono (répétition 3)', 265, 252, 15),
  r('4', 'Acte 1', 260, '260 Mono (répétition 4)', 265, 253, 15),
  r('5', 'Acte 1', 260, '260 Mono (répétition 5)', 264, 254, 14),
  r('6', 'Acte 1', 260, '260 Multi initial sans H50 (dérive)', 292, 234, 58, undefined, undefined, undefined, 'essai-6-260'),
  r('7', 'Acte 1', 260, '260 Multi initial sans H50 (répét)', 293, 234, 59),
  r('8', 'Acte 1', 260, '260 Multi initial sans H50 (DI)', 292, 244, 48),
  r('9', 'Acte 1', 260, '260 Multi STD · 50 / S30 / 130 / S18 (75/50%)', 263, 243, 20, undefined, undefined, undefined, 'essai-9-260'),
  r('10', 'Acte 1', 260, '260 Multi · 170 / S57 (THC 94%)', 332, 281, 82),
  r('11', 'Acte 1', 260, '260 Multi · 50 / S70 / 90 (THC 80/25%)', 270, 248, 22),
  r('12', 'Acte 1', 156, '156 Mono', 265, 250, 15),
  r('13', 'Acte 1', 156, '156 Multi STD · 50 / S7 / 50 / S17 (80/43%)', 264, 244, 20, undefined, undefined, undefined, 'essai-13'),
  r('14', 'Acte 1', 156, '156 Multi · 90 / S33 (THC 89%)', 286, 250, 36, 303),
  r('15', 'Acte 1', 156, '156 Multi · 50 / S74 (THC 80%)', 266, 247, 19, undefined, undefined, undefined, 'essai-15'),
  r('16', 'Acte 1', 520, '520 Mono STD', 264, 237, 27),
  r('17', 'Acte 1', 520, '520 Multi STD · 50/40/170/40/170/80 (44/62%)', 268, 243, 25, undefined, undefined, undefined, 'essai-17-520'),
  r('18', 'Acte 1', 520, '520 Multi · 50 / S90 / 330 / S80 (THC 86%)', 263, 247, 16),
  r('19', 'Acte 1', 520, '520 Multi · 50 / S90 / 330 / S80 (THC 64%)', 262, 244, 18),
  r('20', 'Acte 1', 520, '520 Multi · 50 / S55 / 330 / S52 (THC 83%)', 265, 241, 24),
  r('21', 'Acte 1', 520, '520 Multi · 50 / S55 / 330 / S52 (THC 50%)', 265, 240, 25),
  r('22', 'Acte 1', 520, '520 Multi · 50 / S55 / 330 / S52 (THC 16%)', 268, 245, 23),
  r('23', 'Acte 1', 520, '520 Multi · 50 / S70 / 290 / S77 (THC 77%)', 262, 235, 27),
  r('24', 'Acte 1', 520, '520 Multi · 50 / S90 / 250 / S98 (THC 82%)', 259, 238, 21),
  r('25', 'Acte 1', 520, '520 Multi · 50 / S90 / 250 / S98 (THC 12%)', 260, 238, 22),
  r('26', 'Acte 1', 520, '520 Multi · 50 / S110 / 210 / S117 (THC 76%)', 255, 227, 28),
  r('27', 'Acte 1', 520, '520 Multi · 50 / S130 / 210 / S97 (THC 85%)', 261, 234, 27),
  r('28', 'Acte 1', 520, '520 Multi · 50 / S150 / 170 / S117 (THC 93%)', 262, 231, 31),
  r('29', 'Acte 1', 520, '520 Multi · 50 / S140 / 130 / S167 (THC 84%)', 255, 214, 41, undefined, undefined, undefined, 'essai-29-520'),
  r('30', 'Acte 1', 520, '520 Multi · 50 / S140 / 130 / S155 (THC 55%)', 254, 218, 36),
  r('31', 'Acte 1', 520, '520 Multi · 50 / S152 / 130 / S155 (THC 93%)', 258, 222, 36),
  r('32', 'Acte 1', 832, '832 Mono', 259, 217, 42),
  r('33', 'Acte 1', 832, '832 Multi STD · 50/30/330/30/330/30 (50/46%)', 267, 231, 36, undefined, undefined, undefined, 'essai-33-832'),
  r('34', 'Acte 1', 832, '832 Multi · 330/105/330/35 (THC 54%)', 403, 239, 164),
  r('35', 'Acte 1', 832, '832 Multi 2z · 90 / S185 / 330 / S194', 285, 196, 89),
  r('36', 'Acte 1', 832, '832 Multi 2z · 90 / S235 / 330 / S145 (89/89%)', 297, 185, 112),
  r('37', 'Acte 1', 832, '832 Multi 2z · 90 / S235 / 330 / S145 (89/14%)', 275, 203, 72),
  r('38', 'Acte 1', 832, '832 Multi 2z · 90 / S249 / 330 / S130 (89/24%)', 273, 196, 77),
  r('39', 'Acte 1', 832, '832 Multi 2z · 90 / S279 / 330 / S100 (89/24%)', 260, 169, 91),
  r('40', 'Acte 1', 832, '832 Multi 2z · 90 / S150 / 330 / S230 (89/94%)', 275, 165, 110),
  r('41', 'Acte 1', 832, '832 Multi 3z · 130/150/170/160/90/100', 307, 217, 90),
  r('42', 'Acte 1', 832, '832 Multi 3z · 90/145/170/145/130/120', 295, 214, 81),
  r('43', 'Acte 1', 832, '832 Multi 3z · 90/150/130/150/130/149', 298, 214, 84),
  r('44', 'Acte 1', 832, '832 Multi 3z · 50/170/170/125/170/110 (76/74%)', 260, 219, 41),
  r('45', 'Acte 1', 832, '832 Multi 3z · 50/170/170/125/170/110 (86/74%)', 255, 218, 32),
  r('46', 'Acte 1', 832, '832 Multi 3z · 50/134/90/164/250/110 (71/91%)', 284, 217, 67),
  r('47', 'Acte 1', 832, '832 Multi 3z · 50/164/90/134/250/110 (38/91%)', 277, 228, 49),
  r('48', 'Acte 1', 832, '832 Multi 3z · 50/144/300/109/50/116 (85/46%)', 264, 228, 36),
  r('49', 'Acte 1', 832, '832 Multi 3z · 50/120/250/150/50/180 (84/20%)', 265, 215, 50),
  r('50', 'Acte 1', 832, '832 Multi 3z · 50/130/210/140/130/135 (81/77%)', 259, 215, 44),
  r('51', 'Acte 1', 832, '832 Multi 3z · 50/153/130/143/210/113 (68/84%)', 262, 221, 41),
  r('52', 'Acte 1', 832, '832 Multi 3z · 50/113/210/113/210/113 (76/86%)', 265, 226, 39),

  // ACTE 2 (Essais 53 à 127 + 62A/62B/62C/101')
  r('53', 'Acte 2', 156, 'Hacim CC50/S70', 276, 250, 26, undefined, '11:16', '15:57'),
  r('54', 'Acte 2', 156, 'Zoppas CC50/S70 (Répét 1)', 267, 250, 17, 267, '14:15', '16:26', 'essai-54-cc50'),
  r('55', 'Acte 2', 156, 'Zoppas CC50/S70 (Répét 2)', 267, 250, 17, 268, '14:38', '17:33'),
  r('56', 'Acte 2', 156, 'Zoppas CC50/S70 (Répét 3)', 269, 250, 19, 270, '14:07', '17:00'),
  r('57', 'Acte 2', 156, 'Zoppas CC50/S70 (Répét 4)', 274, 250, 24, 276, '13:08', '16:06'),
  r('58', 'Acte 2', 156, 'Hacim CC90/S30', 297, 250, 47, 303, '10:03', '12:35', 'essai-58-cc90'),
  r('59', 'Acte 2', 156, 'Zoppas CC90/S30 (Répét 1)', 296, 250, 46, 307, '10:10', '12:38'),
  r('60', 'Acte 2', 156, 'Zoppas CC90/S30 (Répét 2)', 296, 250, 46, 303, '09:10', '11:07'),
  r('61', 'Acte 2', 156, 'Zoppas CC90/S30 (Répét 3)', 298, 250, 48, 313, '10:08', '12:40'),
  r('62', 'Acte 2', 156, 'Zoppas CC90/S30 (Répét 4)', 295, 250, 45, 305, '11:10', '13:20'),
  r('62A', 'Acte 2', 156, 'Zoppas CC90/S30 Bloc 1', 297, 250, 47),
  r('62B', 'Acte 2', 156, 'Zoppas CC90/S30 sans Scotch', 298, 250, 48),
  r('62C', 'Acte 2', 156, 'Zoppas CC90/S30 avec Scotch 3M', 303, 250, 53, 325),

  // Acte 2 Z520 (63 à 111)
  r('63', 'Acte 2', 520, 'C50/S50/C290/S97 Xhaut', 267, 220, 47, 267, '12:20', '30:00'),
  r('64', 'Acte 2', 520, 'C50/S50/C290/S97 Xmilieu', 268, 223, 45, 268, '11:40', '25:00'),
  r('65', 'Acte 2', 520, 'C50/S100/C290/S47 Xhaut', 264, 240, 24, 273, '11:53', '16:18'),
  r('66', 'Acte 2', 520, 'C50/S100/C290/S47 Xmilieu', 264, 241, 23, 264, '12:17', '27:30'),
  r('67', 'Acte 2', 520, 'C50/S128/C290/S19 Xhaut (PIC 309)', 264, 243, 21, 309, '10:00', '20:16', 'essai-67-520-reservoir'),
  r('68', 'Acte 2', 520, 'C50/S128/C290/S19 Xmilieu', 260, 236, 24, 265, '12:51', '22:00'),
  r('69', 'Acte 2', 520, 'C50/S50/C250/S137 Xhaut', 266, 213, 53, 269, '11:40', '30:00'),
  r('70', 'Acte 2', 520, 'C50/S50/C250/S137 Xmilieu', 268, 225, 43, 297, '12:30', '22:00'),
  r('71', 'Acte 2', 520, 'C50/S100/C250/S87 Xhaut', 263, 235, 28, 275, '11:52', '17:00'),
  r('72', 'Acte 2', 520, 'C50/S100/C250/S87 Xmilieu', 264, 235, 29, 287, '12:04', '16:00'),
  r('73', 'Acte 2', 520, 'C50/S150/C250/S37 Xhaut', 261, 236, 25, 290, '10:31', '24:00'),
  r('74', 'Acte 2', 520, 'C50/S150/C250/S37 Xmilieu', 256, 226, 30, 268, '12:45', '29:00'),
  r('75', 'Acte 2', 520, 'C50/S50/C210/S77 Xhaut (DI 177)', 264, 194, 70, 265, '13:01', '23:00', 'essai-75-520-177'),
  r('76', 'Acte 2', 520, 'C50/S50/C210/S77 Xmilieu', 266, 197, 69, 265, '12:00', '30:00'),
  r('77', 'Acte 2', 520, 'C50/S100/C210/S127 Xhaut', 260, 221, 39, 283, '11:42', '27:00'),
  r('78', 'Acte 2', 520, 'C50/S100/C210/S127 Xmilieu', 262, 223, 39, 282, '11:44', '27:20'),
  r('79', 'Acte 2', 520, 'C50/S150/C210/S77 Xhaut', 258, 233, 25, 290, '11:20', '24:00'),
  r('80', 'Acte 2', 520, 'C50/S150/C210/S77 Xmilieu', 257, 228, 29, 263, '13:00', '27:00'),
  r('81', 'Acte 2', 520, 'C50/S50/C170/S217 Xhaut', 267, 176, 91, 267, '12:00', '23:00'),
  r('82', 'Acte 2', 520, 'C50/S50/C170/S217 Xmilieu', 268, 183, 85, 273, '11:53', '26:00'),
  r('83', 'Acte 2', 520, 'C50/S100/C170/S167 Xhaut', 263, 208, 55, 273, '11:59', '24:00'),
  r('84', 'Acte 2', 520, 'C50/S100/C170/S167 Xmilieu', 265, 211, 54, 269, '11:00', '21:40'),
  r('85', 'Acte 2', 520, 'C50/S150/C170/S117 Xhaut', 261, 232, 29, 290, '09:47', '23:30'),
  r('86', 'Acte 2', 520, 'C50/S150/C170/S117 Xmilieu', 260, 233, 27, 264, '13:05', '24:00'),
  r('87', 'Acte 2', 520, 'C90/S50/C290/S57 Xhaut', 296, 227, 69, 308, '10:30', '13:00'),
  r('88', 'Acte 2', 520, 'C90/S50/C290/S57 Xmilieu', 297, 236, 61, 308, '10:08', '13:00'),
  r('89', 'Acte 2', 520, 'C90/S90/C290/S17 Xhaut', 292, 246, 46, 303, '11:00', '17:03'),
  r('90', 'Acte 2', 520, 'C90/S90/C290/S17 Xmilieu', 295, 249, 46, 302, '10:15', '22:11'),
  r('91', 'Acte 2', 520, 'C90/S50/C250/S97 Xhaut', 294, 222, 72, 300, '11:20', '19:00'),
  r('92', 'Acte 2', 520, 'C90/S50/C250/S97 Xmilieu', 292, 228, 64, 292, '10:50', '15:30'),
  r('93', 'Acte 2', 520, 'C90/S100/C250/S47 Xhaut', 291, 242, 49, 292, '10:57', '13:40'),
  r('94', 'Acte 2', 520, 'C90/S100/C250/S47 Xmilieu', 288, 244, 44, 292, '11:24', '29:09'),
  r('95', 'Acte 2', 520, 'C90/S130/C250/S17 Xhaut', 287, 245, 42, 314, '10:45', '18:14'),
  r('96', 'Acte 2', 520, 'C90/S130/C250/S17 Xmilieu', 291, 239, 52, 295, '10:43', '21:00'),
  r('97', 'Acte 2', 520, 'C90/S50/C210/S137 Xhaut', 296, 209, 87, 305, '11:06', '26:00'),
  r('98', 'Acte 2', 520, 'C90/S50/C210/S137 Xmilieu', 298, 218, 80, 307, '10:22', '30:00'),
  r('99', 'Acte 2', 520, 'C90/S100/C210/S87 Xhaut', 295, 233, 62, 300, '10:19', '22:35'),
  r('100', 'Acte 2', 520, 'C90/S100/C210/S87 Xmilieu', 295, 237, 58, 300, '10:39', '21:43'),
  r('101', 'Acte 2', 520, 'C90/S150/C210/S37 Xhaut (PIC 336)', 295, 243, 52, 336, '08:16', '31:00', 'essai-101-520-pic336'),
  r("101'", 'Acte 2', 520, 'C90/S150/C210/S37 Xhaut (bis)', 293, 236, 57, 295, '11:39', '26:00'),
  r('102', 'Acte 2', 520, 'C90/S150/C210/S37 Xmilieu', 291, 234, 57, 293, '10:59', '27:00'),
  r('103', 'Acte 2', 520, 'C90/S50/C170/S177 Xhaut', 298, 196, 102, 309, '10:10', '30:00'),
  r('104', 'Acte 2', 520, 'C90/S50/C170/S177 Xmilieu', 298, 201, 97, 308, '09:49', '27:00'),
  r('105', 'Acte 2', 520, 'C90/S100/C170/S127 Xhaut', 298, 223, 75, 304, '11:04', '25:00'),
  r('106', 'Acte 2', 520, 'C90/S100/C170/S127 Xmilieu', 296, 226, 70, 300, '09:53', '20:30'),
  r('107', 'Acte 2', 520, 'C90/S150/C170/S77 Xhaut (PIC 328)', 294, 244, 50, 328, '10:34', '19:30'),
  r('108', 'Acte 2', 520, 'C90/S150/C170/S77 Xmilieu', 293, 238, 55, 296, '10:28', '25:00'),
  r('109', 'Acte 2', 520, 'C90/S160/C130/S107 Xmilieu', 294, 236, 58, 295, '11:20', '26:00'),
  r('110', 'Acte 2', 520, 'C90/S180/C90/S127 Xmilieu', 293, 232, 61, 294, '10:41', '29:00'),
  r('111', 'Acte 2', 520, 'C130/S135/C90/S132 Xmilieu', 314, 227, 87, 325, '10:20', '25:00'),

  // Acte 2 Z832 (112 à 127)
  r('112', 'Acte 2', 832, 'C50/S50/C330/S369 Xhaut', 265, 119, 127, 273, '12:19', '15:43'),
  r('113', 'Acte 2', 832, 'C50/S50/C330/S369 Xmilieu', 276, 118, 136, 280, '12:18', '15:57', 'essai-113-832-fail'),
  r('114', 'Acte 2', 832, 'C50/S100/C330/S319 Xhaut (PIC 303)', 262, 136, 82, 303, '11:20', '25:38'),
  r('115', 'Acte 2', 832, 'C50/S100/C330/S319 Xmilieu', 260, 132, 87, 263, '12:30', '30:00'),
  r('116', 'Acte 2', 832, 'C50/S150/C330/S269 Xhaut', 265, 161, 46, 300, '10:50', '28:00'),
  r('117', 'Acte 2', 832, 'C50/S150/C330/S269 Xmilieu', 254, 154, 44, 265, '12:00', '28:00'),
  r('118', 'Acte 2', 832, 'C50/S200/C330/S219 Xhaut', 283, 188, 82, 308, '12:05', '30:00'),
  r('119', 'Acte 2', 832, 'C50/S200/C330/S219 Xmilieu', 278, 202, 67, undefined, '11:49', '19:00'),
  r('120', 'Acte 2', 832, 'C50/S2/C330/S417 Xhaut', 263, 101, 154, undefined, '12:30', '20:15'),
  r('121', 'Acte 2', 832, 'C50/S2/C330/S160/C130/S127 XH&M', 273, 203, 70, 275, '10:30', '18:10'),
  r('122', 'Acte 2', 832, 'C50/S5/C330/S125/C170/S120 XM', 273, 217, 56, undefined, '13:53', '17:00'),
  r('123', 'Acte 2', 832, 'C50/S10/C330/S120/C170/S120 XM', 272, 220, 52, 277, '16:46', '18:37'),
  r('124', 'Acte 2', 832, 'C50/S20/C330/S110/C170/S120 XM', 269, 223, 46),
  r('125', 'Acte 2', 832, 'C50/S30/C330/S125/C170/S94 Xmh', 268, 227, 40),
  r('126', 'Acte 2', 832, 'C90/S100/C330/S69/C90/S120 XM', 292, 228, 55),
  r('127', 'Acte 2', 832, 'C90/S5/C330/S124/C130/S120 XM', 295, 220, 75, 314),

  // TECHTIP (128 à 134)
  r('128', 'Techtip', 832, 'C90/S5/C330/S124/C130/S120 XM (Techtip)', 293, 213, 80, 311, '12:50', '15:35'),
  r('129', 'Techtip', 832, 'C50/S111/C210/S100/C210/S115 Xmilieu', 254, 228, 21, 275, '14:50', '21:00', 'essai-129-techtip'),
  r('130', 'Techtip', 520, 'C50/S36/C170/S40/C170/S18 Xmilieu (STD)', 267, 240, 27, undefined, '12:40', '15:40'),
  r('131', 'Techtip', 520, 'C50/S114/C210/S113 Xmilieu', 261, 231, 30, 283),
  r('132', 'Techtip', 520, 'C50/S50/C210/S177 Xmilieu', 268, 199, 69, undefined, '13:46', '20:00'),
  r('133', 'Techtip', 520, 'C50/S100/C210/S127 Xmilieu', 263, 224, 39, 274),
  r('134', 'Techtip', 520, 'C50/S150/C210/S77 Xmilieu', 256, 224, 32),
];

/** Séries de répétabilité empiriques issues de Profile_d64219a8.pdf & Acte1_054c8216.pdf */
export interface RepeatabilitySeries {
  id: string;
  label: string;
  supplier: 'Zoppas' | 'Acim Jouanin';
  trials: string[];
  metricName: string;
  valuesC: number[];
  meanC: number;
  stdDevC: number;
  rangeC: number;
  warmupRangeMin: string;
  insight: string;
}

export const REPEATABILITY_SERIES: RepeatabilitySeries[] = [
  {
    id: 'rep-cc50-zoppas',
    label: 'Z156 · CC50 / S70 (4 répétitions identiques)',
    supplier: 'Zoppas',
    trials: ['54', '55', '56', '57'],
    metricName: 'PIC interne (°C)',
    valuesC: [267, 268, 270, 276],
    meanC: 270.25,
    stdDevC: 4.03,
    rangeC: 9,
    warmupRangeMin: '13:08 – 17:33',
    insight: 'Dispersion intrinsèque réelle ±4,0 °C sur 4 montages CC50 (vs Acim 53 à 276 °C) : réduit directement la marge Cpk.',
  },
  {
    id: 'rep-cc90-zoppas',
    label: 'Z156 · CC90 / S30 (4 répétitions identiques)',
    supplier: 'Zoppas',
    trials: ['59', '60', '61', '62'],
    metricName: 'PIC interne (°C)',
    valuesC: [307, 303, 313, 305],
    meanC: 307.0,
    stdDevC: 4.32,
    rangeC: 10,
    warmupRangeMin: '09:10 – 13:20',
    insight: 'Centré 37 °C au-dessus du seuil 270 °C : Cpk PIC négatif (-2,4) et jusqu’à 325 °C avec excès adhésif 3M (62C).',
  },
  {
    id: 'rep-mono-260',
    label: 'Z260 · Monozone Spirale (5 répétitions)',
    supplier: 'Zoppas',
    trials: ['1', '2', '3', '4', '5'],
    metricName: 'T_max nez (°C)',
    valuesC: [269, 260, 265, 265, 264],
    meanC: 264.6,
    stdDevC: 3.21,
    rangeC: 9,
    warmupRangeMin: '~19 min',
    insight: 'Répétabilité ±3,2 °C en nez de buse sur Z260, mais décrochage au centre dès Z520/Z832 (217 °C) et chauffe 37–52 min.',
  },
];

/** Historique parc HotRunner 1 an / 4 ans / 10 ans issu de ResumeCB_629eb6d5.pdf */
export interface ParcHorizonSummary {
  id: '1y' | '4y' | '10y' | '2019_b';
  label: string;
  totalMulti: number;
  avgLengthMm: number;
  bins: { minMm: number; maxMm: number; sharePct: number; count: number }[];
}

export const HISTORICAL_PARC_DEMAND: ParcHorizonSummary[] = [
  {
    id: '1y',
    label: 'Historique 1 an (2 358 buses Multi)',
    totalMulti: 2358,
    avgLengthMm: 300.2,
    bins: [
      { minMm: 76, maxMm: 109, sharePct: 2.6, count: 61 },
      { minMm: 109, maxMm: 142, sharePct: 6.9, count: 163 },
      { minMm: 142, maxMm: 175, sharePct: 10.9, count: 257 },
      { minMm: 175, maxMm: 208, sharePct: 12.0, count: 283 },
      { minMm: 208, maxMm: 241, sharePct: 14.0, count: 330 },
      { minMm: 241, maxMm: 274, sharePct: 8.4, count: 198 },
      { minMm: 274, maxMm: 307, sharePct: 6.9, count: 163 },
      { minMm: 307, maxMm: 340, sharePct: 6.4, count: 151 },
      { minMm: 340, maxMm: 373, sharePct: 6.1, count: 144 },
      { minMm: 373, maxMm: 406, sharePct: 4.9, count: 116 },
      { minMm: 406, maxMm: 855, sharePct: 20.9, count: 492 },
    ],
  },
  {
    id: '4y',
    label: 'Historique 4 ans (5 163 buses Multi)',
    totalMulti: 5163,
    avgLengthMm: 319.7,
    bins: [
      { minMm: 76, maxMm: 109, sharePct: 2.6, count: 134 },
      { minMm: 109, maxMm: 142, sharePct: 5.7, count: 294 },
      { minMm: 142, maxMm: 175, sharePct: 8.9, count: 460 },
      { minMm: 175, maxMm: 208, sharePct: 10.7, count: 552 },
      { minMm: 208, maxMm: 241, sharePct: 14.1, count: 728 },
      { minMm: 241, maxMm: 274, sharePct: 9.9, count: 511 },
      { minMm: 274, maxMm: 307, sharePct: 6.9, count: 356 },
      { minMm: 307, maxMm: 340, sharePct: 6.2, count: 320 },
      { minMm: 340, maxMm: 373, sharePct: 4.1, count: 212 },
      { minMm: 373, maxMm: 406, sharePct: 4.9, count: 253 },
      { minMm: 406, maxMm: 855, sharePct: 26.0, count: 1343 },
    ],
  },
  {
    id: '10y',
    label: 'Historique 10 ans (5 834 buses Multi)',
    totalMulti: 5834,
    avgLengthMm: 307.4,
    bins: [
      { minMm: 76, maxMm: 109, sharePct: 3.0, count: 175 },
      { minMm: 109, maxMm: 142, sharePct: 6.1, count: 356 },
      { minMm: 142, maxMm: 175, sharePct: 9.5, count: 554 },
      { minMm: 175, maxMm: 208, sharePct: 11.1, count: 648 },
      { minMm: 208, maxMm: 241, sharePct: 13.7, count: 799 },
      { minMm: 241, maxMm: 274, sharePct: 9.8, count: 572 },
      { minMm: 274, maxMm: 307, sharePct: 6.8, count: 397 },
      { minMm: 307, maxMm: 340, sharePct: 5.8, count: 338 },
      { minMm: 340, maxMm: 373, sharePct: 4.0, count: 233 },
      { minMm: 373, maxMm: 406, sharePct: 5.0, count: 292 },
      { minMm: 406, maxMm: 855, sharePct: 25.2, count: 1470 },
    ],
  },
];

/** Règles CAD issues de Photos_f2d19c20.pdf & BDDsimple_8f80e4ee.pdf */
export const PHOTOS_SPACING_TIERS = [
  {
    id: 'direction_final' as const,
    name: 'Règle Direction Standard (Photos haut · ±20 °C)',
    singleCollarToDiMm: '80 – 120 mm',
    headToNextMm: '60 – 80 mm',
    betweenBandsMm: '80 – 100 mm max',
    lastBandToDiMm: '80 – 100 mm',
  },
  {
    id: 'strict_40_60_80' as const,
    name: 'Règle Stricte Resserrée (Photos bas · PA66 ±15 °C)',
    singleCollarToDiMm: '40 – 60 mm',
    headToNextMm: '40 – 60 mm max',
    betweenBandsMm: '60 – 80 mm max',
    lastBandToDiMm: '60 – 80 mm',
  },
];

/**
 * Tableau officiel Déploiement Page 38 & Final_f34abae0.pdf (Actuel vs Nouvelle Répartition Direction 26/11/2020)
 * Volume 2019 Buse B Multizone : 1410 Easytip + 389 Techtip = 1799 buses
 */
export interface DeploymentBracketRow {
  id: string;
  oldMinMm: number;
  oldMaxMm: number;
  oldCc1: number;
  oldCc2: number;
  oldCc3: number;
  oldZones: number;
  oldNbEasy: number;
  oldNbTech: number;
  oldCostEur: number;
  newMinMm: number;
  newMaxMm: number;
  newCc1: number;
  newCc2: number;
  newCc3: number;
  newZones: number;
  newNbEasy: number;
  newNbTech: number;
  newCostEur: number;
  highlightNote?: string;
}

export const DEPLOYMENT_MATRIX_P38: DeploymentBracketRow[] = [
  { id: 'b01', oldMinMm: 46, oldMaxMm: 92.15, oldCc1: 50, oldCc2: 0, oldCc3: 0, oldZones: 1, oldNbEasy: 25, oldNbTech: 11, oldCostEur: 815.4, newMinMm: 46, newMaxMm: 111.5, newCc1: 50, newCc2: 0, newCc3: 0, newZones: 1, newNbEasy: 65, newNbTech: 23, newCostEur: 1993.2, highlightNote: 'Passage 1→2 zones décalé à 111,5 mm' },
  { id: 'b02', oldMinMm: 92.15, oldMaxMm: 102.5, oldCc1: 90, oldCc2: 0, oldCc3: 0, oldZones: 1, oldNbEasy: 16, oldNbTech: 7, oldCostEur: 564.65, newMinMm: 111.5, newMaxMm: 241.5, newCc1: 50, newCc2: 50, newCc3: 0, newZones: 2, newNbEasy: 517, newNbTech: 228, newCostEur: 33748.5, highlightNote: 'H90 supprimé en tête + CC50+50 couvre jusqu’à 241,5 mm' },
  { id: 'b03', oldMinMm: 102.5, oldMaxMm: 142.5, oldCc1: 50, oldCc2: 50, oldCc3: 0, oldZones: 2, oldNbEasy: 120, oldNbTech: 50, oldCostEur: 7701, newMinMm: 241.5, newMaxMm: 281.5, newCc1: 50, newCc2: 90, newCc3: 0, newZones: 2, newNbEasy: 152, newNbTech: 15, newCostEur: 7882.4 },
  { id: 'b04', oldMinMm: 142.5, oldMaxMm: 182.5, oldCc1: 50, oldCc2: 90, oldCc3: 0, oldZones: 2, oldNbEasy: 150, oldNbTech: 65, oldCostEur: 10148, newMinMm: 281.5, newMaxMm: 341.5, newCc1: 50, newCc2: 130, newCc3: 0, newZones: 2, newNbEasy: 177, newNbTech: 39, newCostEur: 10562.4 },
  { id: 'b05', oldMinMm: 182.5, oldMaxMm: 222.5, oldCc1: 50, oldCc2: 130, oldCc3: 0, oldZones: 2, oldNbEasy: 185, oldNbTech: 100, oldCostEur: 13936.5, newMinMm: 341.5, newMaxMm: 381.5, newCc1: 50, newCc2: 170, newCc3: 0, newZones: 2, newNbEasy: 97, newNbTech: 8, newCostEur: 5292 },
  { id: 'b06', oldMinMm: 222.5, oldMaxMm: 262.5, oldCc1: 50, oldCc2: 170, oldCc3: 0, oldZones: 2, oldNbEasy: 177, oldNbTech: 29, oldCostEur: 10382.4, newMinMm: 381.5, newMaxMm: 421.5, newCc1: 50, newCc2: 210, newCc3: 0, newZones: 2, newNbEasy: 110, newNbTech: 27, newCostEur: 7247.3 },
  { id: 'b07', oldMinMm: 262.5, oldMaxMm: 302.5, oldCc1: 50, oldCc2: 210, oldCc3: 0, oldZones: 2, oldNbEasy: 132, oldNbTech: 8, oldCostEur: 7406, newMinMm: 421.5, newMaxMm: 461.5, newCc1: 50, newCc2: 250, newCc3: 0, newZones: 2, newNbEasy: 58, newNbTech: 8, newCostEur: 3616.8, highlightNote: 'Économie 1 zone entière (421,5→461,5 mm)' },
  { id: 'b08', oldMinMm: 302.5, oldMaxMm: 342.5, oldCc1: 50, oldCc2: 250, oldCc3: 0, oldZones: 2, oldNbEasy: 108, oldNbTech: 35, oldCostEur: 7836.4, newMinMm: 461.5, newMaxMm: 501.5, newCc1: 50, newCc2: 290, newCc3: 0, newZones: 2, newNbEasy: 39, newNbTech: 3, newCostEur: 2352, highlightNote: 'Économie 1 zone entière (461,5→501,5 mm)' },
  { id: 'b09', oldMinMm: 342.5, oldMaxMm: 382.5, oldCc1: 50, oldCc2: 290, oldCc3: 0, oldZones: 2, oldNbEasy: 99, oldNbTech: 8, oldCostEur: 5992, newMinMm: 501.5, newMaxMm: 541.5, newCc1: 50, newCc2: 330, newCc3: 0, newZones: 2, newNbEasy: 40, newNbTech: 8, newCostEur: 2894.4, highlightNote: 'Économie 1 zone entière (501,5→541,5 mm)' },
  { id: 'b10', oldMinMm: 382.5, oldMaxMm: 422.5, oldCc1: 50, oldCc2: 290, oldCc3: 0, oldZones: 2, oldNbEasy: 108, oldNbTech: 27, oldCostEur: 7560, newMinMm: 541.5, newMaxMm: 591.5, newCc1: 50, newCc2: 380, newCc3: 0, newZones: 2, newNbEasy: 50, newNbTech: 14, newCostEur: 4371.2, highlightNote: 'Nouveau CC380 · Suppression zone 3 jusqu’à 591,5 mm !' },
  { id: 'b11', oldMinMm: 422.5, oldMaxMm: 475, oldCc1: 50, oldCc2: 170, oldCc3: 170, oldZones: 3, oldNbEasy: 72, oldNbTech: 10, oldCostEur: 6408.3, newMinMm: 591.5, newMaxMm: 651.5, newCc1: 50, newCc2: 170, newCc3: 170, newZones: 3, newNbEasy: 26, newNbTech: 16, newCostEur: 3282.3 },
  { id: 'b12', oldMinMm: 475, oldMaxMm: 555, oldCc1: 50, oldCc2: 210, oldCc3: 210, oldZones: 3, oldNbEasy: 73, oldNbTech: 15, oldCostEur: 7317.2, newMinMm: 651.5, newMaxMm: 691.5, newCc1: 50, newCc2: 170, newCc3: 210, newZones: 3, newNbEasy: 24, newNbTech: 0, newCostEur: 1935.6 },
  { id: 'b13', oldMinMm: 555, oldMaxMm: 635, oldCc1: 50, oldCc2: 250, oldCc3: 250, oldZones: 3, oldNbEasy: 62, oldNbTech: 18, oldCostEur: 6956, newMinMm: 691.5, newMaxMm: 731.5, newCc1: 50, newCc2: 210, newCc3: 210, newZones: 3, newNbEasy: 26, newNbTech: 0, newCostEur: 2161.9 },
  { id: 'b14', oldMinMm: 635, oldMaxMm: 715, oldCc1: 50, oldCc2: 290, oldCc3: 290, oldZones: 3, oldNbEasy: 51, oldNbTech: 6, oldCostEur: 5092.95, newMinMm: 731.5, newMaxMm: 771.5, newCc1: 50, newCc2: 210, newCc3: 250, newZones: 3, newNbEasy: 14, newNbTech: 0, newCostEur: 1190.7 },
  { id: 'b15', oldMinMm: 715, oldMaxMm: 855, oldCc1: 50, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 22, oldNbTech: 0, oldCostEur: 2154.9, newMinMm: 771.5, newMaxMm: 811.5, newCc1: 50, newCc2: 250, newCc3: 250, newZones: 3, newNbEasy: 3, newNbTech: 0, newCostEur: 260.85 },
  { id: 'b16', oldMinMm: 855, oldMaxMm: 898, oldCc1: 90, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 0, oldNbTech: 0, oldCostEur: 0, newMinMm: 811.5, newMaxMm: 851.5, newCc1: 50, newCc2: 250, newCc3: 290, newZones: 3, newNbEasy: 2, newNbTech: 0, newCostEur: 176.3 },
  { id: 'b17', oldMinMm: 898, oldMaxMm: 938, oldCc1: 130, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 4, oldNbTech: 0, oldCostEur: 406.2, newMinMm: 851.5, newMaxMm: 891.5, newCc1: 50, newCc2: 290, newCc3: 290, newZones: 3, newNbEasy: 0, newNbTech: 0, newCostEur: 0 },
  { id: 'b18', oldMinMm: 938, oldMaxMm: 978, oldCc1: 170, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 3, oldNbTech: 0, oldCostEur: 309.15, newMinMm: 891.5, newMaxMm: 931.5, newCc1: 50, newCc2: 290, newCc3: 330, newZones: 3, newNbEasy: 4, newNbTech: 0, newCostEur: 374.6 },
  { id: 'b19', oldMinMm: 978, oldMaxMm: 1018, oldCc1: 210, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 2, oldNbTech: 0, oldCostEur: 211.1, newMinMm: 931.5, newMaxMm: 971.5, newCc1: 50, newCc2: 330, newCc3: 330, newZones: 3, newNbEasy: 3, newNbTech: 0, newCostEur: 293.85 },
  { id: 'b20', oldMinMm: 1018, oldMaxMm: 1200, oldCc1: 250, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 1, oldNbTech: 0, oldCostEur: 107.45, newMinMm: 971.5, newMaxMm: 1021.5, newCc1: 50, newCc2: 330, newCc3: 380, newZones: 3, newNbEasy: 2, newNbTech: 0, newCostEur: 211.9 },
  { id: 'b21', oldMinMm: 1200, oldMaxMm: 1211.5, oldCc1: 250, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 0, oldNbTech: 0, oldCostEur: 0, newMinMm: 1021.5, newMaxMm: 1131.5, newCc1: 50, newCc2: 380, newCc3: 380, newZones: 3, newNbEasy: 1, newNbTech: 0, newCostEur: 113.95 },
];

export const OFFICIAL_2019_SUMMARY = {
  totalNozzles: 1799,
  easyCount: 1410,
  techCount: 389,
  oldTotalCostEur: 101305.6,
  newTotalCostEur: 89962.15,
  annualSavingEur: 11343.45,
  variant90TotalCostEur: 87941.05,
  oldZone1To2Mm: 102.5,
  newZone1To2Mm: 111.5,
  oldZone2To3Mm: 422.5,
  newZone2To3Mm: 591.5,
};

export interface ResinFlowSpec {
  id: 'pp_pe' | 'abs_ps' | 'pa66' | 'pc';
  label: string;
  meltDensityGcm3: number;
  cpJPerGK: number;
  typicalSetpointC: number;
  shearHeatFactor: number;
  description: string;
}

export const RESIN_FLOW_PROFILES: ResinFlowSpec[] = [
  {
    id: 'pp_pe',
    label: 'PP / PE (Easytip)',
    meltDensityGcm3: 0.76,
    cpJPerGK: 2.45,
    typicalSetpointC: 230,
    shearHeatFactor: 0.55,
    description: 'Forte capacité calorifique Cp (~2,45 J/g·K) : fort effet caloporteur dans les espacements.',
  },
  {
    id: 'abs_ps',
    label: 'ABS / PS (Easytip)',
    meltDensityGcm3: 0.94,
    cpJPerGK: 1.95,
    typicalSetpointC: 245,
    shearHeatFactor: 0.85,
    description: 'Viscosité moyenne, bon équilibre advection / échauffement par cisaillement.',
  },
  {
    id: 'pa66',
    label: 'PA66 (Techtip)',
    meltDensityGcm3: 0.98,
    cpJPerGK: 2.35,
    typicalSetpointC: 285,
    shearHeatFactor: 1.15,
    description: 'Fenêtre fusion étroite : sensible aux points froids (<250 °C) en phase de pause cycle.',
  },
  {
    id: 'pc',
    label: 'PC / PMMA (Techtip)',
    meltDensityGcm3: 1.04,
    cpJPerGK: 1.85,
    typicalSetpointC: 300,
    shearHeatFactor: 1.5,
    description: 'Très visqueux : cisaillement notable en tête, sensible aux pics >320 °C (dégradation).',
  },
];

export interface ProtocolStationSet {
  zMm: number;
  bodyLengthMonoMm: number;
  bodyLengthMultiMm: number;
  /** Cotes mesurées depuis l'extrémité avant (mm), issues de Protocole1-PositionsTHC */
  monoStationsMm: number[];
  multiStationsMm: number[];
  /** Indices de trous utilisés pour la régulation standard (vert sur Protocole1) */
  monoRegulatedXMm: number[];
  multiRegulatedXMm: number[];
  /** Référence Access BDD : X1TC=-21, X2TC, X3TC (Buse A/B vs Buse C) */
  accessBaselineDesc: string;
  accessBuseAB: { bands: BandConfigInput[]; gapsBetweenMm: number[]; tipOffsetMm: number };
  accessBuseC: { bands: BandConfigInput[]; gapsBetweenMm: number[]; tipOffsetMm: number };
}

export const PROTOCOL_CBMOX_DRILLINGS: ProtocolStationSet[] = [
  {
    zMm: 156,
    bodyLengthMonoMm: 107,
    bodyLengthMultiMm: 106.07,
    monoStationsMm: [23, 45, 53, 83, 95],
    multiStationsMm: [21, 23, 45, 53, 83, 113.07],
    monoRegulatedXMm: [95],
    multiRegulatedXMm: [21, 45],
    accessBaselineDesc: 'L102,5 : A/B CC1 50 + CC2 50 (X2=45) | Buse C 90+50 dès L142,5',
    accessBuseAB: {
      bands: [
        { heightMm: 50, thcPosPct: 42 },
        { heightMm: 50, thcPosPct: 50 },
      ],
      gapsBetweenMm: [4],
      tipOffsetMm: 2,
    },
    accessBuseC: {
      bands: [{ heightMm: 90, thcPosPct: 23 }],
      gapsBetweenMm: [],
      tipOffsetMm: 2,
    },
  },
  {
    zMm: 260,
    bodyLengthMonoMm: 209.79,
    bodyLengthMultiMm: 209.79,
    monoStationsMm: [30, 67, 85, 97, 127, 157, 187, 197.79],
    multiStationsMm: [21, 37, 67, 85, 97, 127, 157, 187, 216.79],
    monoRegulatedXMm: [197.79],
    multiRegulatedXMm: [21, 85],
    accessBaselineDesc: 'L182,5–222,5 : A/B CC50+130 (X2=85) | Buse C CC90+90 (X2=55)',
    accessBuseAB: {
      bands: [
        { heightMm: 50, thcPosPct: 42 },
        { heightMm: 130, thcPosPct: 50 },
      ],
      gapsBetweenMm: [18],
      tipOffsetMm: 2,
    },
    accessBuseC: {
      bands: [
        { heightMm: 90, thcPosPct: 23 },
        { heightMm: 90, thcPosPct: 50 },
      ],
      gapsBetweenMm: [16],
      tipOffsetMm: 2,
    },
  },
  {
    zMm: 520,
    bodyLengthMonoMm: 469.07,
    bodyLengthMultiMm: 469.07,
    monoStationsMm: [27, 77, 100, 127, 170, 227, 277, 302, 327, 377, 427, 457.07],
    multiStationsMm: [21, 27, 77, 105, 127, 177, 227, 277, 302, 327, 377, 427, 476.07],
    monoRegulatedXMm: [457.07],
    multiRegulatedXMm: [21, 105, 302],
    accessBaselineDesc: 'L475 : A/B CC50+210+210 (X1=-21) | Buse C CC90+170+210 (L472,5)',
    accessBuseAB: {
      bands: [
        { heightMm: 50, thcPosPct: 42 },
        { heightMm: 170, thcPosPct: 50 },
        { heightMm: 170, thcPosPct: 50 },
      ],
      gapsBetweenMm: [30, 30],
      tipOffsetMm: 2,
    },
    accessBuseC: {
      bands: [
        { heightMm: 90, thcPosPct: 23 },
        { heightMm: 130, thcPosPct: 50 },
        { heightMm: 170, thcPosPct: 50 },
      ],
      gapsBetweenMm: [25, 30],
      tipOffsetMm: 2,
    },
  },
  {
    zMm: 832,
    bodyLengthMonoMm: 780.22,
    bodyLengthMultiMm: 780.22,
    monoStationsMm: [30, 89, 139, 180, 189, 239, 289, 339, 389, 439, 489, 539, 555, 589, 639, 689, 745, 768.22],
    multiStationsMm: [21, 39, 89, 139, 180, 189, 239, 289, 339, 389, 439, 489, 539, 555, 589, 639, 689, 739, 787.22],
    monoRegulatedXMm: [768.22],
    multiRegulatedXMm: [21, 180, 555],
    accessBaselineDesc: 'L715–855 : A/B CC50+330+330 | Buse C CC90+290+290 (L712,5)',
    accessBuseAB: {
      bands: [
        { heightMm: 50, thcPosPct: 42 },
        { heightMm: 330, thcPosPct: 50 },
        { heightMm: 330, thcPosPct: 50 },
      ],
      gapsBetweenMm: [28, 28],
      tipOffsetMm: 2,
    },
    accessBuseC: {
      bands: [
        { heightMm: 90, thcPosPct: 23 },
        { heightMm: 290, thcPosPct: 50 },
        { heightMm: 290, thcPosPct: 50 },
      ],
      gapsBetweenMm: [32, 40],
      tipOffsetMm: 2,
    },
  },
];
