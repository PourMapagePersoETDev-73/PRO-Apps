import type { MaterialSpec } from '../data/thermobarMaterials';

export type CalcModel = 'lame_vm' | 'lame_tresca' | 'barlow';

export interface CalcModelSpec {
  id: CalcModel;
  label: string;
  description: string;
}

export const CALC_MODELS: CalcModelSpec[] = [
  {
    id: 'lame_vm',
    label: 'Lamé – Von Mises (Paroi épaisse exact)',
    description:
      'Référence exacte en élasticité pour cylindres et alésages épais à fond fermé (800–1200 bar). Garantit l’absence de plastification en peau interne.',
  },
  {
    id: 'lame_tresca',
    label: 'Lamé – Tresca (Cisaillement max)',
    description:
      'Critère conservateur basé sur la contrainte de cisaillement maximale (σ_θ − σ_r), environ 15 % plus sévère que Von Mises.',
  },
  {
    id: 'barlow',
    label: 'Barlow (Paroi mince D / 2e)',
    description:
      'Formule approchée de tuyauterie mince (sous-estime la contrainte réelle en peau interne pour les pressions 800–1200 bar).',
  },
];

export interface RadialStressPoint {
  rMm: number;
  sigmaThetaMPa: number;
  sigmaRadialMPa: number;
  sigmaAxialMPa: number;
  sigmaVmMPa: number;
}

export interface PressureEvalInput {
  material: MaterialSpec;
  pressureBar: number;
  tempC: number;
  innerDiameterMm: number;
  wallThicknessMm: number;
  safetyFactor: number;
  model: CalcModel;
}

export interface PressureEvalResult {
  rp02AtTemp: number;
  rp02RetentionPct: number;
  sigmaAdm: number;
  pTargetMPa: number;
  dExtMm: number;
  kRatio: number;
  maxInnerStressMPa: number;
  sigmaThetaInnerMPa: number;
  sigmaRadialInnerMPa: number;
  sigmaAxialMPa: number;
  barlowStressMPa: number;
  utilizationPct: number;
  pMaxBar: number;
  pAsymptoteBar: number;
  kMin: number | null;
  eMinMm: number | null;
  actualSafetyFactor: number;
  isPhysicalImpossible: boolean;
  status: 'conforme' | 'limite' | 'non_conforme';
  statusLabel: string;
  radialProfile: RadialStressPoint[];
}

export function interpolateRp02(material: MaterialSpec, tempC: number): number {
  const pts = material.curve;
  if (pts.length === 0) return 0;
  if (tempC <= pts[0].tempC) return pts[0].rp02;
  if (tempC >= pts[pts.length - 1].tempC) return pts[pts.length - 1].rp02;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (tempC >= a.tempC && tempC <= b.tempC) {
      const ratio = (tempC - a.tempC) / (b.tempC - a.tempC || 1);
      return a.rp02 + ratio * (b.rp02 - a.rp02);
    }
  }
  return pts[pts.length - 1].rp02;
}

export function interpolateYoungModulusGPa(material: MaterialSpec, tempC: number): number {
  const pts = material.curve;
  if (pts.length === 0) return material.e20GPa || 200;
  const getE = (p: (typeof pts)[number]) => p.eGPa ?? material.e20GPa;
  if (tempC <= pts[0].tempC) return getE(pts[0]);
  if (tempC >= pts[pts.length - 1].tempC) return getE(pts[pts.length - 1]);

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (tempC >= a.tempC && tempC <= b.tempC) {
      const ratio = (tempC - a.tempC) / (b.tempC - a.tempC || 1);
      return getE(a) + ratio * (getE(b) - getE(a));
    }
  }
  return getE(pts[pts.length - 1]);
}

export function evaluatePressureResistance(input: PressureEvalInput): PressureEvalResult {
  const {
    material,
    pressureBar,
    tempC,
    innerDiameterMm,
    wallThicknessMm,
    safetyFactor,
    model,
  } = input;

  const rp02At20 = material.curve[0]?.rp02 || 1;
  const rp02AtTemp = Math.max(0, interpolateRp02(material, tempC));
  const rp02RetentionPct = (rp02AtTemp / rp02At20) * 100;

  const safeS = Math.max(1.0, safetyFactor);
  const sigmaAdm = rp02AtTemp / safeS;
  const pTargetMPa = pressureBar / 10;

  const di = Math.max(0.5, innerDiameterMm);
  const e = Math.max(0.1, wallThicknessMm);
  const dExtMm = di + 2 * e;
  const ri = di / 2;
  const re = ri + e;
  const kRatio = dExtMm / di;
  const k2 = kRatio * kRatio;

  // Lamé closed-end stresses at inner wall r = ri
  const sigmaThetaInnerMPa = pTargetMPa * ((k2 + 1) / (k2 - 1));
  const sigmaRadialInnerMPa = -pTargetMPa;
  const sigmaAxialMPa = pTargetMPa * (1 / (k2 - 1));
  const barlowStressMPa = (pTargetMPa * di) / (2 * e);

  const vmInnerMPa = Math.sqrt(3) * pTargetMPa * (k2 / (k2 - 1));
  const trescaInnerMPa = 2 * pTargetMPa * (k2 / (k2 - 1));

  const maxInnerStressMPa =
    model === 'lame_vm'
      ? vmInnerMPa
      : model === 'lame_tresca'
      ? trescaInnerMPa
      : barlowStressMPa;

  const utilizationPct = sigmaAdm > 0 ? (maxInnerStressMPa / sigmaAdm) * 100 : 999;
  const actualSafetyFactor = maxInnerStressMPa > 0 ? rp02AtTemp / maxInnerStressMPa : 0;

  // Max admissible pressure & asymptote (K -> infinity)
  let pMaxMPa = 0;
  let pAsymptoteMPa = 0;
  let kMin: number | null = null;
  let eMinMm: number | null = null;
  let isPhysicalImpossible = false;

  if (model === 'lame_vm') {
    const factor = Math.sqrt(3);
    pAsymptoteMPa = sigmaAdm / factor;
    pMaxMPa = pAsymptoteMPa * ((k2 - 1) / k2);
    const ratio = (factor * pTargetMPa) / (sigmaAdm || 1e-9);
    if (sigmaAdm <= 0 || ratio >= 1) {
      isPhysicalImpossible = true;
    } else {
      kMin = 1 / Math.sqrt(1 - ratio);
      eMinMm = (di * (kMin - 1)) / 2;
    }
  } else if (model === 'lame_tresca') {
    pAsymptoteMPa = sigmaAdm / 2;
    pMaxMPa = pAsymptoteMPa * ((k2 - 1) / k2);
    const ratio = (2 * pTargetMPa) / (sigmaAdm || 1e-9);
    if (sigmaAdm <= 0 || ratio >= 1) {
      isPhysicalImpossible = true;
    } else {
      kMin = 1 / Math.sqrt(1 - ratio);
      eMinMm = (di * (kMin - 1)) / 2;
    }
  } else {
    // Barlow
    pAsymptoteMPa = 99999;
    pMaxMPa = sigmaAdm * ((2 * e) / di);
    if (sigmaAdm <= 0) {
      isPhysicalImpossible = true;
    } else {
      eMinMm = (pTargetMPa * di) / (2 * sigmaAdm);
      kMin = (di + 2 * eMinMm) / di;
    }
  }

  const pMaxBar = pMaxMPa * 10;
  const pAsymptoteBar = pAsymptoteMPa * 10;

  let status: 'conforme' | 'limite' | 'non_conforme' = 'non_conforme';
  let statusLabel = 'Non conforme';
  if (pMaxBar >= pressureBar && !isPhysicalImpossible) {
    if (utilizationPct <= 88) {
      status = 'conforme';
      statusLabel = '● Conforme';
    } else {
      status = 'limite';
      statusLabel = '▲ Marge réduite';
    }
  } else {
    status = 'non_conforme';
    statusLabel = isPhysicalImpossible ? '✖ Plafond dépassé' : '✖ Épaisseur insuffisante';
  }

  // Radial distribution across wall thickness (25 sample points)
  const radialProfile: RadialStressPoint[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const r = ri + (e * i) / steps;
    const base = (pTargetMPa * ri * ri) / (re * re - ri * ri);
    const sigmaTheta = base * (1 + (re * re) / (r * r));
    const sigmaRadial = base * (1 - (re * re) / (r * r));
    const sigmaAxial = base;
    const sigmaVm = Math.sqrt(
      0.5 *
        ((sigmaTheta - sigmaRadial) ** 2 +
          (sigmaRadial - sigmaAxial) ** 2 +
          (sigmaAxial - sigmaTheta) ** 2)
    );
    radialProfile.push({
      rMm: r,
      sigmaThetaMPa: sigmaTheta,
      sigmaRadialMPa: sigmaRadial,
      sigmaAxialMPa: sigmaAxial,
      sigmaVmMPa: sigmaVm,
    });
  }

  return {
    rp02AtTemp,
    rp02RetentionPct,
    sigmaAdm,
    pTargetMPa,
    dExtMm,
    kRatio,
    maxInnerStressMPa,
    sigmaThetaInnerMPa,
    sigmaRadialInnerMPa,
    sigmaAxialMPa,
    barlowStressMPa,
    utilizationPct,
    pMaxBar,
    pAsymptoteBar,
    kMin,
    eMinMm,
    actualSafetyFactor,
    isPhysicalImpossible,
    status,
    statusLabel,
    radialProfile,
  };
}

export function buildCustomMaterial(
  rp02At20: number,
  rmAt20: number,
  retention300Pct: number
): MaterialSpec {
  const ret300 = retention300Pct / 100;
  const ret250 = ret300 + (1 - ret300) * 0.2;
  const ret320 = Math.max(0.1, ret300 - 0.04);
  const ret350 = Math.max(0.05, ret300 - 0.1);
  const ret400 = Math.max(0.05, ret300 - 0.22);

  return {
    id: 'custom',
    name: 'Matériau personnalisé (saisie libre)',
    shortName: 'Matière perso',
    family: 'Personnalisé',
    designation: `Rp0,2(20°C) = ${rp02At20} MPa · Rm = ${rmAt20} MPa · Rétention 300 °C = ${retention300Pct} %`,
    sourceStandard: 'Saisie utilisateur',
    meltingRangeLabel: 'Selon fiche matière',
    serviceRangeLabel: '-20 à +350 °C (estimé)',
    minServiceTempC: -20,
    maxServiceTempC: 350,
    notes: 'Courbe estimée linéairement à partir des propriétés saisies à 20 °C et de la rétention à 300 °C.',
    color: '#0F766E',
    e20GPa: 205,
    curve: [
      { tempC: 20, rp02: rp02At20 },
      { tempC: 100, rp02: Math.round(rp02At20 * (1 - (1 - ret250) * 0.3)) },
      { tempC: 200, rp02: Math.round(rp02At20 * (1 - (1 - ret250) * 0.7)) },
      { tempC: 250, rp02: Math.round(rp02At20 * ret250) },
      { tempC: 300, rp02: Math.round(rp02At20 * ret300) },
      { tempC: 320, rp02: Math.round(rp02At20 * ret320) },
      { tempC: 350, rp02: Math.round(rp02At20 * ret350) },
      { tempC: 400, rp02: Math.round(rp02At20 * ret400) },
    ],
  };
}

export function generateComparisonCsv({
  materials,
  innerDiameterMm,
  wallThicknessMm,
  safetyFactor,
  model,
}: {
  materials: MaterialSpec[];
  innerDiameterMm: number;
  wallThicknessMm: number;
  safetyFactor: number;
  model: CalcModel;
}): string {
  const headers = [
    'Matière',
    'Famille',
    'Fusion',
    'Plage utilisation',
    'Rp0.2 20°C (MPa)',
    'P_max @250°C (bar)',
    'P_max @300°C (bar)',
    'P_max @320°C (bar)',
    'e_min @1000bar 300°C (mm)',
  ];
  const rows = materials.map((mat) => {
    const r250 = evaluatePressureResistance({
      material: mat,
      pressureBar: 1000,
      tempC: 250,
      innerDiameterMm,
      wallThicknessMm,
      safetyFactor,
      model,
    });
    const r300 = evaluatePressureResistance({
      material: mat,
      pressureBar: 1000,
      tempC: 300,
      innerDiameterMm,
      wallThicknessMm,
      safetyFactor,
      model,
    });
    const r320 = evaluatePressureResistance({
      material: mat,
      pressureBar: 1000,
      tempC: 320,
      innerDiameterMm,
      wallThicknessMm,
      safetyFactor,
      model,
    });
    return [
      `"${mat.name}"`,
      `"${mat.family}"`,
      `"${mat.meltingRangeLabel}"`,
      `"${mat.serviceRangeLabel}"`,
      mat.curve[0]?.rp02 ?? 0,
      r250.pMaxBar.toFixed(0),
      r300.pMaxBar.toFixed(0),
      r320.pMaxBar.toFixed(0),
      r300.eMinMm !== null ? r300.eMinMm.toFixed(2) : 'Impossible',
    ].join(';');
  });

  return [headers.join(';'), ...rows].join('\n');
}
