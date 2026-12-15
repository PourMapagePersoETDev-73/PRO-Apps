import hotrunnerBimaterialImg from '../assets/images/hotrunner_bimaterial_realiste_1795809541841.jpg';
import hotrunnerLateralImg from '../assets/images/hotrunner_lateral_fixed_1796202419622.jpg';
import hotrunnerModulflowImg from '../assets/images/hotrunner_modulflow_realiste_1795809538585.jpg';
import hotrunnerOptimaxImg from '../assets/images/hotrunner_optimax_clean_1797000108416.jpg';
import hotrunnerRunflowImg from '../assets/images/hotrunner_runflow_realiste_1795810816865.jpg';
import hotrunnerStepflowImg from '../assets/images/hotrunner_stepflow_realiste_1795809539909.jpg';
import type { EnergyKey, NozzleClass, NozzleLetter, RegulationKey, ViscosityLevel } from '../types/app';
import { assetUrl } from '../utils/assetUrl';

export const EASYTIP_MATERIALS = [
  'PP',
  'PP/EPDM',
  'PE',
  'EPDM',
  'TPE',
  'TPO',
  'TPU',
  'TPV',
] as const;

export const TECHTIP_MATERIALS = [
  'SEBS',
  'ABS',
  'ABS/PA',
  'ABS/PC',
  'ASA',
  'ASA/PC',
  'PA6',
  'PA66',
  'PBT',
  'PBT/ASA',
  'PC',
  'PC/PBT',
  'PCTA',
  'PET',
  'SMA',
  'PMMA',
] as const;

export const ALL_MATERIALS = [...EASYTIP_MATERIALS, ...TECHTIP_MATERIALS] as const;

export const VISCOSITY_MAP: Record<string, ViscosityLevel> = {
  PP: 'LOW',
  'PP/EPDM': 'LOW',
  PE: 'LOW',
  EPDM: 'LOW',
  TPE: 'LOW',
  TPO: 'LOW',
  TPU: 'LOW',
  TPV: 'LOW',
  SEBS: 'LOW',
  ABS: 'HIGH',
  'ABS/PA': 'HIGH',
  'ABS/PC': 'HIGH',
  ASA: 'HIGH',
  'ASA/PC': 'HIGH',
  PA6: 'LOW',
  PA66: 'LOW',
  PBT: 'LOW',
  'PBT/ASA': 'HIGH',
  PC: 'HIGH',
  'PC/PBT': 'HIGH',
  PCTA: 'HIGH',
  PET: 'HIGH',
  SMA: 'HIGH',
  PMMA: 'HIGH',
};

export interface MaterialThermalSpec {
  meltTempC: [number, number];
  moldTempC: [number, number];
  shrinkagePct: string;
}

export const MATERIAL_SPECS: Record<string, MaterialThermalSpec> = {
  PP: { meltTempC: [210, 260], moldTempC: [20, 60], shrinkagePct: '1.2 – 2.2%' },
  'PP/EPDM': { meltTempC: [200, 245], moldTempC: [20, 50], shrinkagePct: '1.0 – 1.8%' },
  PE: { meltTempC: [190, 250], moldTempC: [15, 50], shrinkagePct: '1.5 – 3.0%' },
  EPDM: { meltTempC: [180, 220], moldTempC: [20, 50], shrinkagePct: '1.2 – 2.0%' },
  TPE: { meltTempC: [185, 230], moldTempC: [20, 45], shrinkagePct: '0.8 – 1.6%' },
  TPO: { meltTempC: [195, 240], moldTempC: [20, 50], shrinkagePct: '0.9 – 1.5%' },
  TPU: { meltTempC: [190, 230], moldTempC: [20, 50], shrinkagePct: '0.6 – 1.5%' },
  TPV: { meltTempC: [195, 235], moldTempC: [20, 50], shrinkagePct: '1.0 – 1.8%' },
  SEBS: { meltTempC: [180, 230], moldTempC: [20, 45], shrinkagePct: '0.8 – 1.4%' },
  ABS: { meltTempC: [220, 260], moldTempC: [40, 80], shrinkagePct: '0.4 – 0.7%' },
  'ABS/PA': { meltTempC: [240, 275], moldTempC: [60, 85], shrinkagePct: '0.5 – 0.9%' },
  'ABS/PC': { meltTempC: [245, 285], moldTempC: [60, 90], shrinkagePct: '0.5 – 0.7%' },
  ASA: { meltTempC: [230, 270], moldTempC: [50, 80], shrinkagePct: '0.4 – 0.7%' },
  'ASA/PC': { meltTempC: [250, 285], moldTempC: [65, 95], shrinkagePct: '0.5 – 0.7%' },
  PA6: { meltTempC: [240, 280], moldTempC: [60, 90], shrinkagePct: '0.8 – 1.5%' },
  PA66: { meltTempC: [270, 300], moldTempC: [70, 100], shrinkagePct: '1.0 – 2.0%' },
  PBT: { meltTempC: [240, 270], moldTempC: [50, 80], shrinkagePct: '1.3 – 2.0%' },
  'PBT/ASA': { meltTempC: [245, 275], moldTempC: [55, 85], shrinkagePct: '0.6 – 1.1%' },
  PC: { meltTempC: [280, 320], moldTempC: [80, 110], shrinkagePct: '0.5 – 0.7%' },
  'PC/PBT': { meltTempC: [255, 285], moldTempC: [65, 90], shrinkagePct: '0.6 – 1.0%' },
  PCTA: { meltTempC: [265, 295], moldTempC: [40, 75], shrinkagePct: '0.3 – 0.6%' },
  PET: { meltTempC: [270, 300], moldTempC: [20, 120], shrinkagePct: '0.3 – 1.8%' },
  SMA: { meltTempC: [230, 275], moldTempC: [50, 80], shrinkagePct: '0.4 – 0.6%' },
  PMMA: { meltTempC: [220, 260], moldTempC: [50, 80], shrinkagePct: '0.3 – 0.6%' },
};

export interface NozzleRule {
  min: number;
  max: number;
  letter: Exclude<NozzleLetter, '!!'>;
  cls: Exclude<NozzleClass, '!!'>;
}

export const NOZZLE_RULES: Record<ViscosityLevel, NozzleRule[]> = {
  LOW: [
    { min: 10, max: 199, letter: 'D', cls: '2' },
    { min: 200, max: 299, letter: 'C', cls: '2' },
    { min: 300, max: 399, letter: 'C', cls: '1' },
    { min: 400, max: 1499, letter: 'B', cls: '1' },
    { min: 1500, max: 2499, letter: 'A', cls: '1' },
  ],
  HIGH: [
    { min: 10, max: 99, letter: 'D', cls: '2' },
    { min: 100, max: 149, letter: 'C', cls: '2' },
    { min: 150, max: 199, letter: 'C', cls: '1' },
    { min: 200, max: 749, letter: 'B', cls: '1' },
    { min: 750, max: 1249, letter: 'A', cls: '1' },
  ],
};

export const NOZZLE_DIMENSIONS: Record<
  'A' | 'B' | 'C' | 'D',
  { boreMm: number; outerMm: number; stdLengthsMm: number[]; flowMaxCm3s: number; label: string }
> = {
  D: { boreMm: 6, outerMm: 22, stdLengthsMm: [60, 80, 100, 125], flowMaxCm3s: 35, label: 'Série D · Micro / Compacte' },
  C: { boreMm: 8, outerMm: 28, stdLengthsMm: [80, 100, 125, 160], flowMaxCm3s: 75, label: 'Série C · Standard Polyvalente' },
  B: { boreMm: 12, outerMm: 36, stdLengthsMm: [100, 140, 180, 220], flowMaxCm3s: 190, label: 'Série B · Haut Débit' },
  A: { boreMm: 16, outerMm: 46, stdLengthsMm: [140, 180, 240, 300], flowMaxCm3s: 380, label: 'Série A · Forte Capacité' },
};

export function determineNozzleAndClass(
  volumeCm3PerPt: number,
  viscosity: ViscosityLevel
): { letter: NozzleLetter; cls: NozzleClass; minBound: number; maxBound: number } {
  const rules = NOZZLE_RULES[viscosity] ?? [];
  const minBound = rules.length ? Math.min(...rules.map((r) => r.min)) : 10;
  const maxBound = rules.length ? Math.max(...rules.map((r) => r.max)) : 2499;

  if (!Number.isFinite(volumeCm3PerPt) || volumeCm3PerPt <= 0) {
    return { letter: '!!', cls: '!!', minBound, maxBound };
  }

  for (const rule of rules) {
    if (volumeCm3PerPt >= rule.min && volumeCm3PerPt <= rule.max) {
      return { letter: rule.letter, cls: rule.cls, minBound, maxBound };
    }
  }
  return { letter: '!!', cls: '!!', minBound, maxBound };
}

export interface PlateVariantSpec {
  id: string;
  label: string;
  nozzleClass: '1' | '2' | '1-2';
  energyLabel: string;
  manifoldMm: number;
  housingMm: number;
  cylinderMm: number;
  cylinderFdMm?: number;
  totalPlateMm: number;
  totalPlateFdMm?: number;
  minPitchMm: string;
  pressureBar: string;
}

export interface FamilyCompatibilityRow {
  feature: string;
  status: string;
  detail: string;
}

export interface NozzleEnvelopeRow {
  letter: 'A' | 'B' | 'C' | 'D';
  classLabel: string;
  bodyDiamMm: string;
  tipDiamMm: string;
  housingDiamMm: string;
  needleDiamMm: string;
  stdGatesMm: string;
  colorexGatesMm: string;
  tipOverlengthMm: string;
  needleOverlengthMm: string;
  nonEmergingMm: string;
}

export const NOZZLE_ENVELOPE_SPECS: NozzleEnvelopeRow[] = [
  {
    letter: 'A',
    classLabel: 'Classe 1',
    bodyDiamMm: 'Ø 42 mm',
    tipDiamMm: 'Ø 28 mm',
    housingDiamMm: 'Ø 51 / 69 mm',
    needleDiamMm: 'Ø 8.0 mm',
    stdGatesMm: '7.9 mm',
    colorexGatesMm: 'Sur demande',
    tipOverlengthMm: '10 mm',
    needleOverlengthMm: '3 mm',
    nonEmergingMm: 'Ø 7.0 (7.9) mm',
  },
  {
    letter: 'B',
    classLabel: 'Classe 1',
    bodyDiamMm: 'Ø 37 mm',
    tipDiamMm: 'Ø 22 mm',
    housingDiamMm: 'Ø 47 / 57 mm',
    needleDiamMm: 'Ø 6.0 mm',
    stdGatesMm: '4.0 – 5.0 – 5.9 mm',
    colorexGatesMm: '16–16 (4 – 5 – 5.9)',
    tipOverlengthMm: '10 mm',
    needleOverlengthMm: '3 mm',
    nonEmergingMm: 'Ø 4 & 5 mm',
  },
  {
    letter: 'C',
    classLabel: 'Classe 1 / 2',
    bodyDiamMm: 'Ø 27 mm',
    tipDiamMm: 'Ø 15 mm',
    housingDiamMm: 'Ø 36 / 47 mm',
    needleDiamMm: 'Ø 5.5 mm',
    stdGatesMm: '2.0 – 3.0 – 3.9 mm',
    colorexGatesMm: '12–12 (2 – 3 – 3.9)',
    tipOverlengthMm: '5.0 mm (3.5 Cl.2)',
    needleOverlengthMm: '4 mm',
    nonEmergingMm: 'Ø 2 & 3 mm',
  },
  {
    letter: 'D',
    classLabel: 'Classe 2',
    bodyDiamMm: 'Ø 20–23 mm',
    tipDiamMm: 'Ø 15 mm',
    housingDiamMm: 'Ø 36 / 47 mm',
    needleDiamMm: 'Ø 5.5 mm',
    stdGatesMm: '2.0 – 3.0 – 3.9 mm',
    colorexGatesMm: '12–12 (2 – 3 – 3.9)',
    tipOverlengthMm: '3.5 mm',
    needleOverlengthMm: '4 mm',
    nonEmergingMm: 'Ø 2 & 3 mm',
  },
];

export interface RunflowNozzleSpecRow {
  type: 'RF08' | 'RF10' | 'RF12' | 'RF15' | 'RF18' | 'RF22';
  channelMm: number;
  housingDiaMm: string;
  needleDiaMm: number;
  valveThicknessMiniAMm: number;
  cylinderType: string;
  cylinderPitchMiniBMm: number;
  cylinderPitchMiniCMm: number;
  openThicknessMiniAMm: number | null;
  openNozzlePitchBMm: number | null;
  openGatesCC: string;
  openGatesTacTlc: string;
  openGatesSacSlc: string;
  valveGates: string;
}

export const RUNFLOW_NOZZLE_SPECS: RunflowNozzleSpecRow[] = [
  {
    type: 'RF08',
    channelMm: 8,
    housingDiaMm: 'Ø 32 / 40',
    needleDiaMm: 4,
    valveThicknessMiniAMm: 175,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: 125,
    openNozzlePitchBMm: 45,
    openGatesCC: '1.0 / 1.2 / 1.5',
    openGatesTacTlc: '0.8 / 1.0 / 1.5',
    openGatesSacSlc: '0.8 / 1.0 / 1.5 / 2.0',
    valveGates: '1.2 / 1.5 / 2.0',
  },
  {
    type: 'RF10',
    channelMm: 10,
    housingDiaMm: 'Ø 45',
    needleDiaMm: 4,
    valveThicknessMiniAMm: 180,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: 130,
    openNozzlePitchBMm: 50,
    openGatesCC: '1.0 / 1.5 / 2.0',
    openGatesTacTlc: '1.0 / 1.5 / 2.0',
    openGatesSacSlc: '1.5 / 2.0 / 2.5 / 3.0',
    valveGates: '1.5 / 2.0 / 2.5',
  },
  {
    type: 'RF12',
    channelMm: 12,
    housingDiaMm: 'Ø 45',
    needleDiaMm: 6,
    valveThicknessMiniAMm: 185,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: 135,
    openNozzlePitchBMm: 50,
    openGatesCC: '1.5 / 2.0 / 2.5',
    openGatesTacTlc: '1.5 / 2.0 / 2.5',
    openGatesSacSlc: '2.0 / 2.5 / 3.0 / 4.0',
    valveGates: '3.0 / 3.5',
  },
  {
    type: 'RF15',
    channelMm: 15,
    housingDiaMm: 'Ø 55',
    needleDiaMm: 6,
    valveThicknessMiniAMm: 185,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: 135,
    openNozzlePitchBMm: 60,
    openGatesCC: '1.5 / 2.0 / 2.5',
    openGatesTacTlc: '1.5 / 2.0 / 2.5',
    openGatesSacSlc: '2.0 / 2.5 / 3.0 / 4.0',
    valveGates: '3.0 / 3.5 / 4.0',
  },
  {
    type: 'RF18',
    channelMm: 18,
    housingDiaMm: 'Ø 55',
    needleDiaMm: 6,
    valveThicknessMiniAMm: 195,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: null,
    openNozzlePitchBMm: null,
    openGatesCC: '—',
    openGatesTacTlc: '—',
    openGatesSacSlc: '—',
    valveGates: '3.0 / 3.5 / 4.0',
  },
  {
    type: 'RF22',
    channelMm: 22,
    housingDiaMm: 'Ø 65',
    needleDiaMm: 8,
    valveThicknessMiniAMm: 195,
    cylinderType: 'RHC40',
    cylinderPitchMiniBMm: 75,
    cylinderPitchMiniCMm: 70,
    openThicknessMiniAMm: 145,
    openNozzlePitchBMm: 70,
    openGatesCC: '2.0 / 3.0 / 4.0',
    openGatesTacTlc: '2.0 / 3.0 / 4.0',
    openGatesSacSlc: '2.5 / 3.0 / 4.0 / 5.0',
    valveGates: '5.0 / 6.0 / 7.0',
  },
];

export interface RunflowTipTech {
  id: string;
  name: string;
  target: string;
  detail: string;
}

export const RUNFLOW_TIP_TECHS: RunflowTipTech[] = [
  {
    id: '3d-printed',
    name: 'Pointe imprimée 3D (Alliage Cuivre)',
    target: 'Résines chargées fibres de verre & haute conductivité',
    detail: 'Base et pointe en alliage cuivre haute conductivité combinant résistance à l’usure et transfert thermique maximal.',
  },
  {
    id: 'tungsten-steel',
    name: 'Pointe Acier Tungstène',
    target: 'Matières très abrasives (PA66-GF, PBT-GF)',
    detail: 'Dureté élevée et excellente tenue à l’abrasion pour les séries longues chargées fibres de verre.',
  },
  {
    id: 'copper-clad',
    name: 'Pointe Acier Plaqué Cuivre',
    target: 'Applications standards polyvalentes',
    detail: 'Combinaison bimétallique optimisée assurant à la fois conductivité thermique et tenue mécanique.',
  },
];

export interface ProductFamilySpec {
  id: string;
  name: string;
  tagline: string;
  accentColor: string;
  description: string;
  supportedEnergies: EnergyKey[];
  supportedTips: ('EASYTIP' | 'TECHTIP')[];
  supportedRegulations: RegulationKey[];
  supportedNozzles: ('A' | 'B' | 'C' | 'D')[];
  gateStyle: string;
  maxPressureBar: number;
  imageUrl?: string;
  realisticImageUrl: string;
  plateSummary: string;
  plateVariants: PlateVariantSpec[];
  compatibilityRows: FamilyCompatibilityRow[];
  highlights: string[];
}

export const PRODUCT_FAMILIES: ProductFamilySpec[] = [
  {
    id: 'optimax',
    name: 'OPTIMAX',
    tagline: '125mm thickness Plug & Play',
    accentColor: '#0284C7',
    description:
      'Bloc chaud complet pré-câblé et prêt à monter en épaisseur standard 125 mm. Idéal pour intégration rapide Plug & Play avec obturation hydraulique, pneumatique ou buse ouverte.',
    supportedEnergies: ['hydraulic_hp', 'hydraulic_lp', 'pneumatic', 'no_energy'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['monozone', 'multizone'],
    supportedNozzles: ['A', 'B', 'C', 'D'],
    gateStyle: 'Pointeau obturé ou buse ouverte Plug & Play',
    maxPressureBar: 160,
    imageUrl: assetUrl('/assets/hotrunner/optimax.png'),
    realisticImageUrl: hotrunnerOptimaxImg,
    plateSummary: 'Plaques 125 mm · Distributeur 52 mm',
    plateVariants: [
      {
        id: 'opt-pnp-hp',
        label: 'Plug & Play · Hyd. HP',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 125,
        minPitchMm: '60 mm (B/C) · 74 mm (A)',
        pressureBar: '100 bar',
      },
      {
        id: 'opt-pnp-lp',
        label: 'Plug & Play · Hyd. BP',
        nozzleClass: '1',
        energyLabel: 'Hydraulique BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 125,
        minPitchMm: '60 mm (B/C) · 74 mm (A)',
        pressureBar: '50 bar',
      },
      {
        id: 'opt-pnp-pneu',
        label: 'Plug & Play · Pneumatique',
        nozzleClass: '1',
        energyLabel: 'Pneumatique',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 125,
        minPitchMm: '60 mm (B/C) · 74 mm (A)',
        pressureBar: '8 bar',
      },
    ],
    compatibilityRows: [
      { feature: 'Flow Driver (régulation débit)', status: 'Non disponible', detail: 'Architecture Plug & Play pré-assemblée (125 mm)' },
      { feature: 'Colorex (changement couleur)', status: 'Compatible', detail: 'Ø 12–12 (Buse C) · Ø 16–16 (Buse B)' },
      { feature: 'Seuil Progressif (Flow Control)', status: 'Compatible Buse B', detail: 'Seuil Ø 4 mm / Aspect Ø 5,9 mm' },
      { feature: 'Boîtier électrique & câblage', status: 'Intégré d’usine', detail: 'Pré-câblé, testé et prêt à bridage sur plaque' },
    ],
    highlights: [
      'Épaisseur standardisée 125 mm Plug & Play (v3.1 Easy O Flow)',
      'Vérins déportés 162,5 mm (100 bar) / 190,5 mm (50 bar) sans refroidissement',
      'Pointe, pointeau et douille indexés + axes céramique > 1M cycles',
    ],
  },
  {
    id: 'modulflow',
    name: 'MODULFLOW',
    tagline: 'Compact · Classe 1 & Classe 2',
    accentColor: '#0F766E',
    description:
      'Système modulaire compact optimisé pour entraxes serrés et encombrement réduit dans les plaques du moule, disponible en Classe 1 (52 mm) et Classe 2 ultra-compacte (34 mm).',
    supportedEnergies: ['hydraulic_hp', 'hydraulic_lp', 'pneumatic', 'no_energy'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['monozone', 'multizone'],
    supportedNozzles: ['B', 'C', 'D'],
    gateStyle: 'Architecture compacte multi-empreintes',
    maxPressureBar: 160,
    imageUrl: assetUrl('/assets/hotrunner/modulflow.png'),
    realisticImageUrl: hotrunnerModulflowImg,
    plateSummary: 'Plaques 105–150 mm · Distributeur 34/52 mm',
    plateVariants: [
      {
        id: 'mf-c1-hp',
        label: 'Classe 1 · Hyd. HP',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        cylinderFdMm: 80,
        totalPlateMm: 140,
        totalPlateFdMm: 150,
        minPitchMm: '100 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'mf-c1-lp',
        label: 'Classe 1 · Hyd. BP',
        nozzleClass: '1',
        energyLabel: 'Hydraulique BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        cylinderFdMm: 80,
        totalPlateMm: 140,
        totalPlateFdMm: 150,
        minPitchMm: '110 mm',
        pressureBar: '50 bar',
      },
      {
        id: 'mf-c2-hp',
        label: 'Classe 2 · Hyd. HP',
        nozzleClass: '2',
        energyLabel: 'Hydraulique HP',
        manifoldMm: 34,
        housingMm: 52,
        cylinderMm: 53,
        cylinderFdMm: 63,
        totalPlateMm: 105,
        totalPlateFdMm: 115,
        minPitchMm: '80 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'mf-c2-lp',
        label: 'Classe 2 · Hyd. BP',
        nozzleClass: '2',
        energyLabel: 'Hydraulique BP',
        manifoldMm: 34,
        housingMm: 52,
        cylinderMm: 68,
        cylinderFdMm: 78,
        totalPlateMm: 120,
        totalPlateFdMm: 130,
        minPitchMm: '100 mm',
        pressureBar: '50 bar',
      },
      {
        id: 'mf-c2-pneu',
        label: 'Classe 2 · Pneumatique',
        nozzleClass: '2',
        energyLabel: 'Pneumatique',
        manifoldMm: 34,
        housingMm: 52,
        cylinderMm: 71,
        cylinderFdMm: 81,
        totalPlateMm: 123,
        totalPlateFdMm: 133,
        minPitchMm: 'Entraxe compact',
        pressureBar: '8 bar',
      },
    ],
    compatibilityRows: [
      { feature: 'Flow Driver (+10 mm plaque)', status: 'Disponible', detail: 'Compatible Hyd. HP & Hyd. BP (+10 mm vérin & plaque)' },
      { feature: 'Colorex (changement couleur)', status: 'Compatible', detail: 'Ø 12–12 (Buse C/D) · Ø 16–16 (Buse B)' },
      { feature: 'Seuil Progressif', status: 'Compatible Buse B', detail: 'Réglage individuel de course pointeau' },
      { feature: 'Encombrement plaques', status: '105 à 150 mm', detail: 'Manifold 34 mm (Cl.2) ou 52 mm (Cl.1)' },
    ],
    highlights: [
      'Encombrement réduit 105–140 mm (obturation) & 70 mm Easy C Flow (buse ouverte)',
      'Distribution équilibrée pour moules multi-empreintes (entraxes 60–110 mm)',
      'Option Flow Driver (+10 mm) sur vérin hydraulique',
    ],
  },
  {
    id: 'runflow',
    name: 'RUNFLOW',
    tagline: 'Monolithic Plug & Play · RF08 à RF22',
    accentColor: '#0369A1',
    description:
      'Nouvelle gamme monolithique v3.1 pré-assemblée en usine (câblage, mécanique, chauffe, hydraulique 40–60 bar ou pneumatique). Buses vissées sur distributeur anti-fuite et goulotte séparant flexibles et câbles.',
    supportedEnergies: ['hydraulic_lp', 'pneumatic', 'no_energy'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['monozone', 'multizone'],
    supportedNozzles: ['A', 'B', 'C', 'D'],
    gateStyle: 'Valve (RHC40) & Open Gate monolithique Plug & Play',
    maxPressureBar: 60,
    imageUrl: assetUrl('/assets/hotrunner/runflow.png'),
    realisticImageUrl: hotrunnerRunflowImg,
    plateSummary: 'Monolithique RF08–RF22 · 125–195 mm',
    plateVariants: [
      {
        id: 'rf-valve-08-15',
        label: 'Valve RF08 / RF10 / RF12 / RF15',
        nozzleClass: '1',
        energyLabel: 'Hydraulique 40–60 bar (RHC40)',
        manifoldMm: 52,
        housingMm: 75,
        cylinderMm: 70,
        totalPlateMm: 185,
        minPitchMm: '75 mm (B) · 70 mm (C)',
        pressureBar: '40–60 bar',
      },
      {
        id: 'rf-valve-18-22',
        label: 'Valve RF18 / RF22 Forte Capacité',
        nozzleClass: '1',
        energyLabel: 'Hydraulique 40–60 bar (RHC40)',
        manifoldMm: 55,
        housingMm: 80,
        cylinderMm: 75,
        totalPlateMm: 195,
        minPitchMm: '75 mm (B) · 70 mm (C)',
        pressureBar: '40–60 bar',
      },
      {
        id: 'rf-open-08-15',
        label: 'Open Gate RF08 / RF10 / RF12 / RF15',
        nozzleClass: '2',
        energyLabel: 'Buse ouverte thermique',
        manifoldMm: 45,
        housingMm: 70,
        cylinderMm: 20,
        totalPlateMm: 135,
        minPitchMm: '45–60 mm (B)',
        pressureBar: 'Sans vérin',
      },
      {
        id: 'rf-open-22',
        label: 'Open Gate RF22',
        nozzleClass: '1',
        energyLabel: 'Buse ouverte Ø22',
        manifoldMm: 55,
        housingMm: 80,
        cylinderMm: 20,
        totalPlateMm: 145,
        minPitchMm: '70 mm (B)',
        pressureBar: 'Sans vérin',
      },
    ],
    compatibilityRows: [
      { feature: 'Architecture Monolithique', status: 'Plug & Play Usine', detail: 'Testée en usine, livrée prête à gruter dans le moule' },
      { feature: 'Buses vissées anti-fuite', status: 'RF08 à RF22', detail: '6 calibres standard Ø8 à Ø22 mm · Pression hyd. 40–60 bar' },
      { feature: 'Goulotte séparation fluides', status: 'Intégrée', detail: 'Séparation physique flexibles hydrauliques et faisceaux électriques' },
      { feature: '3 technologies de pointes', status: '3D / Tungstène / Cu', detail: 'Imprimée 3D cuivre, acier tungstène (GF) ou acier plaqué cuivre' },
    ],
    highlights: [
      'Système monolithique Plug & Play testé en usine (v3.1)',
      'Buses vissées sur distributeur évitant toute fuite matière',
      '6 tailles RF08 à RF22 (Valve 175–195 mm · Open 125–145 mm)',
    ],
  },
  {
    id: 'stepflow',
    name: 'STEPFLOW',
    tagline: 'STACK MOLD · Moules à étages',
    accentColor: '#4338CA',
    description:
      'Solution dédiée aux moules à étages (Stack Mold) intégrant buse de transfert automatique inter-plans et électrovanne hydraulique avec filtre, régulateur et manomètre.',
    supportedEnergies: ['hydraulic_hp', 'hydraulic_lp', 'pneumatic'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['multizone'],
    supportedNozzles: ['A', 'B', 'C'],
    gateStyle: 'Automatic Transfer Nozzle & Valve Gate',
    maxPressureBar: 160,
    imageUrl: assetUrl('/assets/hotrunner/stepflow.png'),
    realisticImageUrl: hotrunnerStepflowImg,
    plateSummary: 'Étage 132–300 mm · Transfert Ø47/57',
    plateVariants: [
      {
        id: 'sf-opt-shifted',
        label: 'Base OPTIMAX Shifted',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP / BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 132,
        minPitchMm: '60–74 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'sf-opt-compact',
        label: 'Base OPTIMAX Compact',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP / BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 210,
        minPitchMm: '60–74 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'sf-opt-std',
        label: 'Base OPTIMAX Standard',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP / BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 250,
        minPitchMm: '60–74 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'sf-mf',
        label: 'Base MODULFLOW (+FD)',
        nozzleClass: '1',
        energyLabel: 'Hydraulique HP / BP',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        cylinderFdMm: 80,
        totalPlateMm: 280,
        totalPlateFdMm: 300,
        minPitchMm: '100–110 mm',
        pressureBar: '100 bar',
      },
    ],
    compatibilityRows: [
      { feature: 'Buse de transfert automatique', status: 'Ø 47 / Ø 57 mm', detail: 'Ø 47 mm (Monozone) · Ø 57 mm (Multizone)' },
      { feature: 'Flow Driver (base Modulflow)', status: 'Compatible (+20 mm)', detail: 'Étage 280 mm std · 300 mm avec Flow Driver' },
      { feature: 'Bloc électrovanne hydraulique', status: 'Intégré', detail: 'Filtre, indicateur LED, régulateur & manomètre' },
      { feature: 'Colorex inter-plans', status: 'Sur étude rhéologie', detail: 'Contacter le département rhéologie HotRunner' },
    ],
    highlights: [
      '4 hauteurs d’étage disponibles (132 / 210 / 250 / 280–300 mm)',
      'Buse de transfert automatique Ø 47 mm ou Ø 57 mm',
      'Doublement de capacité presse en moule à étages',
    ],
  },
  {
    id: 'lateral-nozzle',
    name: 'LATERAL NOZZLE',
    tagline: '45° · 60° · 90° Every Angle',
    accentColor: '#D97706',
    description:
      'Buse d’injection latérale ou inclinée (45°, 60°, 90°) permettant d’injecter directement sur le flanc des pièces tubulaires, connecteurs ou pièces sans accès axial.',
    supportedEnergies: ['no_energy', 'pneumatic', 'hydraulic_lp'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['monozone', 'multizone'],
    supportedNozzles: ['C', 'D'],
    gateStyle: 'Injection latérale radiale / angulaire',
    maxPressureBar: 80,
    imageUrl: assetUrl('/assets/hotrunner/lateral_nozzle.png'),
    realisticImageUrl: hotrunnerLateralImg,
    plateSummary: 'Angles 45°/60°/90° · Plaques 125/140 mm',
    plateVariants: [
      {
        id: 'ln-opt-125',
        label: 'Base OPTIMAX Latérale',
        nozzleClass: '1',
        energyLabel: 'Hyd. BP / Pneu / Ouverte',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        totalPlateMm: 125,
        minPitchMm: 'Radial / Angulaire',
        pressureBar: '50–80 bar',
      },
      {
        id: 'ln-std-140',
        label: 'Base MODULFLOW Latérale',
        nozzleClass: '1',
        energyLabel: 'Hyd. BP / Pneumatique',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        cylinderFdMm: 80,
        totalPlateMm: 140,
        totalPlateFdMm: 150,
        minPitchMm: 'Radial 45°/60°/90°',
        pressureBar: '50–80 bar',
      },
    ],
    compatibilityRows: [
      { feature: 'Angles d’injection disponibles', status: '45° · 60° · 90°', detail: 'Pointes latérales remplaçables sans démontage bloc' },
      { feature: 'Flow Driver', status: 'Sur Buse B', detail: 'Disponible uniquement sur buses droites associées (B)' },
      { feature: 'Colorex', status: 'Non disponible', detail: 'Architecture latérale optimisée faible volume mort' },
      { feature: 'Transfert radial / entraxes', status: 'Ø 47 / Ø 57 mm', detail: 'Adaptée aux corps cylindriques, seringues, bouchons' },
    ],
    highlights: [
      'Angles 45°, 60° et 90° avec pointes interchangeables',
      'Montage sans démontage complet du bloc chaud',
      'Compatible combinaison buses droites + latérales',
    ],
  },
  {
    id: 'bi-material',
    name: 'BI-MATERIAL',
    tagline: 'Double circuit Optimax / Modulflow',
    accentColor: '#7C3AED',
    description:
      'Architecture bi-injection combinant deux circuits indépendants (Optimax, Modulflow et/ou Canalflow) avec régulation thermique et séquençage dédiés par matière.',
    supportedEnergies: ['hydraulic_hp', 'hydraulic_lp', 'pneumatic', 'no_energy'],
    supportedTips: ['EASYTIP', 'TECHTIP'],
    supportedRegulations: ['multizone'],
    supportedNozzles: ['A', 'B', 'C', 'D'],
    gateStyle: 'Double circuit indépendant / Séquentiel',
    maxPressureBar: 160,
    imageUrl: assetUrl('/assets/hotrunner/bi_material.png'),
    realisticImageUrl: hotrunnerBimaterialImg,
    plateSummary: 'Double circuit · Plaques 105–150 mm',
    plateVariants: [
      {
        id: 'bm-opt-mf',
        label: 'Système 1 OPTIMAX + Syst. 2 MODULFLOW',
        nozzleClass: '1',
        energyLabel: 'Bi-circuit indépendant',
        manifoldMm: 52,
        housingMm: 70,
        cylinderMm: 70,
        cylinderFdMm: 80,
        totalPlateMm: 140,
        totalPlateFdMm: 150,
        minPitchMm: '60–100 mm',
        pressureBar: '100 bar',
      },
      {
        id: 'bm-c2-compact',
        label: 'Circuit 2 Compact Classe 2',
        nozzleClass: '2',
        energyLabel: 'Hyd. HP / BP',
        manifoldMm: 34,
        housingMm: 52,
        cylinderMm: 53,
        cylinderFdMm: 63,
        totalPlateMm: 105,
        totalPlateFdMm: 115,
        minPitchMm: '80 mm',
        pressureBar: '50–100 bar',
      },
    ],
    compatibilityRows: [
      { feature: 'Combinaison de systèmes', status: '2 circuits isolés', detail: 'Optimax, Modulflow et/ou Canalflow (buse ouverte TECHTIP)' },
      { feature: 'Flow Driver (Système 1 / 2)', status: 'Sur Modulflow / Buse B', detail: 'Equilibrage différentiel entre résine rigide & TPE' },
      { feature: 'Colorex', status: 'Possible sur Circuit 1', detail: 'Changement couleur rapide hors circuit Canalflow' },
      { feature: 'Coffrets électriques séparés', status: 'Double connectique', detail: 'Isolation thermique et zones de régulation dédiées' },
    ],
    highlights: [
      'Combinaison Optimax + Modulflow / Canalflow',
      'Isolation thermique entre résine rigide et élastomère',
      'Pilotage séquentiel compatible Flow Driver & Colorex',
    ],
  },
];

export interface ProductOptionItem {
  id: string;
  label: string;
  category: 'Pointe & Seuil' | 'Chauffe & Régulation' | 'Traitement & Protection';
  detail: string;
}

export const PRODUCT_OPTIONS: ProductOptionItem[] = [
  {
    id: 'tip-cube',
    label: 'Pointe CuBe2 Haute Conductivité',
    category: 'Pointe & Seuil',
    detail: 'Idéale pour PP, PE, TPE (EASYTIP) — coupure thermique franche.',
  },
  {
    id: 'tip-tzm',
    label: 'Pointe TZM / Carbure Anti-Abrasion',
    category: 'Pointe & Seuil',
    detail: 'Recommandée pour PA66, PC, PBT et résines chargées fibres (TECHTIP).',
  },
  {
    id: 'heater-coil',
    label: 'Collier Blindé Haute Densité + TC-J',
    category: 'Chauffe & Régulation',
    detail: 'Profil thermique compensé en extrémité avec thermocouple type J intégré.',
  },
  {
    id: 'heater-dual',
    label: 'Double Zone Buse + Pointe Indépendante',
    category: 'Chauffe & Régulation',
    detail: 'Régulation multizone séparée pour fenêtre de transformation étroite.',
  },
  {
    id: 'seal-titanium',
    label: 'Douille d’Étanchéité Titane Ti-6Al-4V',
    category: 'Traitement & Protection',
    detail: 'Faible dilatation thermique et isolation pont thermique vers l’empreinte.',
  },
  {
    id: 'dlc-pin',
    label: 'Pointeau Traité DLC / Nitruration',
    category: 'Traitement & Protection',
    detail: 'Réduction du frottement et tenue accrue à l’usure sur cycles > 2M.',
  },
];

export interface LangPack {
  home: string;
  study: string;
  lang: string;
  welcome: string;
  sub: string;
  input_t: string;
  btn_ok: string;
  btn_reset: string;
  mode_total: string;
  mode_unit: string;
  mat_title: string;
  data_title: string;
  vol_lab: string;
  nb_lab: string;
  eng_title: string;
  eng_list: [string, string, string, string, string];
  reg_title: string;
  reg_list: [string, string, string];
  out_of_range: string;
  nozzle_type: string;
  choose_range: string;
}

export const LANG_PACKS: Record<string, LangPack> = {
  '🇫🇷 Français': {
    home: 'Accueil',
    study: 'Nouvelle Étude',
    lang: 'Langue',
    welcome: 'Bienvenue',
    sub: 'Configurez votre système chaud étape par étape',
    input_t: 'Saisie des Données',
    btn_ok: 'Valider & Choisir la Gamme',
    btn_reset: 'Réinitialiser',
    mode_total: 'Vol. Total',
    mode_unit: 'Vol. Unitaire',
    mat_title: '1- Matière / Résine',
    data_title: "2- Données d'Injection",
    vol_lab: 'Vol.',
    nb_lab: 'Nb Buses:',
    eng_title: "3- Type d'Énergie",
    eng_list: ['...', 'Hydraulique Haute Pression', 'Hydraulique Basse Pression', 'Pneumatique', 'SANS Énergie'],
    reg_title: '4- Régulation',
    reg_list: ['...', 'Monozone', 'Multizone'],
    out_of_range: 'Hors plage standard',
    nozzle_type: 'Type de Buse Recommandé',
    choose_range: 'Choisissez votre Gamme',
  },
  '🇺🇸 English': {
    home: 'Home',
    study: 'New Study',
    lang: 'Language',
    welcome: 'Welcome',
    sub: 'Configure your hot runner system step by step',
    input_t: 'Data Input',
    btn_ok: 'Validate & Choose Range',
    btn_reset: 'RESET',
    mode_total: 'Total Vol.',
    mode_unit: 'Unit Vol.',
    mat_title: '1- Material / Resin',
    data_title: '2- Injection Data',
    vol_lab: 'Vol.',
    nb_lab: 'Nb Nozzles:',
    eng_title: '3- Type of Energy',
    eng_list: ['...', 'Hydraulic High Pressure', 'Hydraulic Low Pressure', 'Pneumatic', 'NO Energy'],
    reg_title: '4- Regulation',
    reg_list: ['...', 'Monozone', 'Multizone'],
    out_of_range: 'Out of standard Range',
    nozzle_type: 'Recommended Nozzle Type',
    choose_range: 'Choose your Range',
  },
  '🇩🇪 Deutsch': {
    home: 'Startseite',
    study: 'Neue Studie',
    lang: 'Sprache',
    welcome: 'Willkommen',
    sub: 'Konfigurieren Sie Ihr Heißkanalsystem Schritt für Schritt',
    input_t: 'Dateneingabe',
    btn_ok: 'OK & Baureihe wählen',
    btn_reset: 'ZURÜCKSETZEN',
    mode_total: 'Gesamtvol.',
    mode_unit: 'Einzelvol.',
    mat_title: '1- Material / Harz',
    data_title: '2- Spritzgussdaten',
    vol_lab: 'Vol.',
    nb_lab: 'Düsenanzahl:',
    eng_title: '3- Energietyp',
    eng_list: ['...', 'Hydraulik Hochdruck', 'Hydraulik Niederdruck', 'Pneumatisch', 'OHNE Energie'],
    reg_title: '4- Regelung',
    reg_list: ['...', 'Einzonen', 'Multizonen'],
    out_of_range: 'Außerhalb des Standardbereichs',
    nozzle_type: 'Empfohlener Düsentyp',
    choose_range: 'Baureihe auswählen',
  },
  '🇮🇹 Italiano': {
    home: 'Home',
    study: 'Nuovo Studio',
    lang: 'Lingua',
    welcome: 'Benvenuti',
    sub: 'Configura il tuo sistema a canale caldo passo dopo passo',
    input_t: 'Inserimento Dati',
    btn_ok: 'OK & Scegli Gamma',
    btn_reset: 'RESET',
    mode_total: 'Vol. Totale',
    mode_unit: 'Vol. Unitario',
    mat_title: '1- Materiale / Resina',
    data_title: '2- Dati di Iniezione',
    vol_lab: 'Vol.',
    nb_lab: 'N. Ugelli:',
    eng_title: '3- Tipo di Energia',
    eng_list: ['...', 'Idraulica Alta Pressione', 'Idraulica Bassa Pressione', 'Pneumatica', 'SENZA Energia'],
    reg_title: '4- Regolazione',
    reg_list: ['...', 'Monozona', 'Multizona'],
    out_of_range: "Fuori dall'intervallo standard",
    nozzle_type: 'Tipo di Ugello Consigliato',
    choose_range: 'Scegli la tua Gamma',
  },
  '🇪🇸 Español': {
    home: 'Inicio',
    study: 'Nuevo Estudio',
    lang: 'Idioma',
    welcome: 'Bienvenido',
    sub: 'Configure su sistema de canal caliente paso a paso',
    input_t: 'Entrada de Datos',
    btn_ok: 'OK & Elegir Gama',
    btn_reset: 'REINICIAR',
    mode_total: 'Vol. Total',
    mode_unit: 'Vol. Unitario',
    mat_title: '1- Material / Resina',
    data_title: '2- Datos de Inyección',
    vol_lab: 'Vol.',
    nb_lab: 'N. Boquillas:',
    eng_title: '3- Tipo de Energía',
    eng_list: ['...', 'Hidráulica Alta Presión', 'Hidráulica Baja Presión', 'Neumática', 'SIN Energía'],
    reg_title: '4- Regulación',
    reg_list: ['...', 'Monozona', 'Multizona'],
    out_of_range: 'Fuera del rango estándar',
    nozzle_type: 'Tipo de Boquilla Recomendado',
    choose_range: 'Elija su Gama',
  },
  '🇵🇹 Português': {
    home: 'Início',
    study: 'Novo Estudo',
    lang: 'Idioma',
    welcome: 'Bem-vindo',
    sub: 'Configure o seu sistema de câmara quente passo a passo',
    input_t: 'Entrada de Dados',
    btn_ok: 'OK & Escolher Gama',
    btn_reset: 'REDEFINIR',
    mode_total: 'Vol. Total',
    mode_unit: 'Vol. Unitário',
    mat_title: '1- Material / Resina',
    data_title: '2- Dados de Injeção',
    vol_lab: 'Vol.',
    nb_lab: 'N. Bicos:',
    eng_title: '3- Tipo de Energia',
    eng_list: ['...', 'Hidráulica Alta Pressão', 'Hidráulica Baixa Pressão', 'Pneumática', 'SEM Energia'],
    reg_title: '4- Regulação',
    reg_list: ['...', 'Monozona', 'Multizona'],
    out_of_range: 'Fora da faixa padrão',
    nozzle_type: 'Tipo de Bico Recomendado',
    choose_range: 'Escolha a sua Gama',
  },
  '🇰🇷 한국어': {
    home: '홈',
    study: '새 연구',
    lang: '언어',
    welcome: '환영합니다',
    sub: '단계별로 핫 러너 시스템을 구성하십시오',
    input_t: '데이터 입력',
    btn_ok: '확인 및 제품군 선택',
    btn_reset: '초기화',
    mode_total: '총 부피',
    mode_unit: '단위 부피',
    mat_title: '1- 재료 / 수지',
    data_title: '2- 사출 데이터',
    vol_lab: '부피',
    nb_lab: '노즐 수:',
    eng_title: '3- 에너지 유형',
    eng_list: ['...', '유압 고압', '유압 저압', '공압', '에너지 없음'],
    reg_title: '4- 온도 조절',
    reg_list: ['...', '단일 영역', '다중 영역'],
    out_of_range: '표준 범위를 벗어남',
    nozzle_type: '권장 노즐 유형',
    choose_range: '제품군 선택',
  },
  '🇨🇳 中文': {
    home: '首页',
    study: '新研究',
    lang: '语言',
    welcome: '欢迎',
    sub: '分步配置您的热流道系统',
    input_t: '数据输入',
    btn_ok: '确认并选择系列',
    btn_reset: '重置',
    mode_total: '总容积',
    mode_unit: '单位容积',
    mat_title: '1- 材料 / 树脂',
    data_title: '2- 注塑数据',
    vol_lab: '容积',
    nb_lab: '热咀数量:',
    eng_title: '3- 能源类型',
    eng_list: ['...', '高压液压', '低压液压', '气动', '无能源'],
    reg_title: '4- 温控类型',
    reg_list: ['...', '单区控温', '多区控温'],
    out_of_range: '超出标准范围',
    nozzle_type: '推荐热咀类型',
    choose_range: '选择您的产品系列',
  },
};

export const ENERGY_KEYS: EnergyKey[] = ['hydraulic_hp', 'hydraulic_lp', 'pneumatic', 'no_energy'];
export const REGULATION_KEYS: RegulationKey[] = ['monozone', 'multizone'];
