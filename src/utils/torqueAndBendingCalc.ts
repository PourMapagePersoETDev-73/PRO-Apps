import type { MaterialSpec } from '../data/thermobarMaterials';
import { interpolateRp02, interpolateYoungModulusGPa } from './pressureCalc';

export interface IsoThreadPreset {
  id: string;
  label: string;
  diameterMm: number;
  pitchMm: number;
  defaultDkmMm: number;
  note: string;
}

export const ISO_THREAD_PRESETS: IsoThreadPreset[] = [
  { id: 'm6x1', label: 'M6 × 1.00', diameterMm: 6, pitchMm: 1.0, defaultDkmMm: 8.2, note: 'Visserie standard M6' },
  { id: 'm8x1.25', label: 'M8 × 1.25', diameterMm: 8, pitchMm: 1.25, defaultDkmMm: 11.0, note: 'Visserie standard M8' },
  { id: 'm10x1.5', label: 'M10 × 1.50', diameterMm: 10, pitchMm: 1.5, defaultDkmMm: 13.6, note: 'Visserie standard M10' },
  { id: 'm12x1.75', label: 'M12 × 1.75', diameterMm: 12, pitchMm: 1.75, defaultDkmMm: 16.0, note: 'Bridage moule M12' },
  { id: 'm16x1.5', label: 'M16 × 1.50 (Pas fin)', diameterMm: 16, pitchMm: 1.5, defaultDkmMm: 21.0, note: 'Raccord / buse compacte' },
  { id: 'm16x2', label: 'M16 × 2.00', diameterMm: 16, pitchMm: 2.0, defaultDkmMm: 21.0, note: 'Standard gros pas M16' },
  { id: 'm20x1.5', label: 'M20 × 1.50 (Pas fin)', diameterMm: 20, pitchMm: 1.5, defaultDkmMm: 26.0, note: 'Buse série C / raccord' },
  { id: 'm20x2.5', label: 'M20 × 2.50', diameterMm: 20, pitchMm: 2.5, defaultDkmMm: 26.0, note: 'Standard gros pas M20' },
  { id: 'm24x1.5', label: 'M24 × 1.50 (Pas fin)', diameterMm: 24, pitchMm: 1.5, defaultDkmMm: 31.0, note: 'Buse vissée série B/C' },
  { id: 'm24x3', label: 'M24 × 3.00', diameterMm: 24, pitchMm: 3.0, defaultDkmMm: 31.0, note: 'Standard gros pas M24' },
  { id: 'm30x1.5', label: 'M30 × 1.50 (Pas fin)', diameterMm: 30, pitchMm: 1.5, defaultDkmMm: 39.0, note: 'Buse / douille Ø30' },
  { id: 'm36x1.5', label: 'M36 × 1.50 (Pas fin · M36×150)', diameterMm: 36, pitchMm: 1.5, defaultDkmMm: 46.8, note: 'Buse vissée / bague HotRunner M36×1.5' },
  { id: 'm36x4', label: 'M36 × 4.00 (Pas gros)', diameterMm: 36, pitchMm: 4.0, defaultDkmMm: 46.8, note: 'Tirant / gros pas M36' },
  { id: 'm42x1.5', label: 'M42 × 1.50 (Pas fin)', diameterMm: 42, pitchMm: 1.5, defaultDkmMm: 54.0, note: 'Corps buse Série A / douille' },
  { id: 'm48x1.5', label: 'M48 × 1.50 (Pas fin)', diameterMm: 48, pitchMm: 1.5, defaultDkmMm: 61.0, note: 'Douille d’entrée / bague Ø48' },
  { id: 'm52x1.5', label: 'M52 × 1.50 (Pas fin)', diameterMm: 52, pitchMm: 1.5, defaultDkmMm: 66.0, note: 'Gros filetage bloc chaud' },
];

export interface ThreadTorqueInput {
  diameterMm: number;
  pitchMm: number;
  maleMaterial: MaterialSpec;
  femaleMaterial: MaterialSpec;
  tempC: number;
  muThread: number;
  muHead: number;
  dkmMm: number;
  engagementMm: number;
  safetyFactor: number;
}

export interface ThreadTorqueResult {
  d2Mm: number;
  d3Mm: number;
  stressAreaMm2: number;
  dsMm: number;
  rp02MaleAtTemp: number;
  rp02FemaleAtTemp: number;
  sigmaAdmMale: number;
  tauAdmFemale: number;
  fvMaxMaleN: number;
  fvMaxFemaleN: number;
  fvMaxN: number;
  limitingSide: 'male' | 'female';
  limitingLabel: string;
  torqueMaxNm: number;
  torquePitchNm: number;
  torqueThreadFrictionNm: number;
  torqueHeadFrictionNm: number;
  sigmaAxialAtMaxMPa: number;
  tauTorsionAtMaxMPa: number;
  sigmaVmAtMaxMPa: number;
  gallingWarning: string | null;
}

export function evaluateThreadTorque(input: ThreadTorqueInput): ThreadTorqueResult {
  const d = Math.max(2, input.diameterMm);
  const p = Math.max(0.25, Math.min(d * 0.4, input.pitchMm));
  const muG = Math.max(0.04, Math.min(0.6, input.muThread));
  const muK = Math.max(0.04, Math.min(0.6, input.muHead));
  const dkm = Math.max(d * 1.05, input.dkmMm);
  const le = Math.max(p * 2, input.engagementMm);
  const safeS = Math.max(1.0, input.safetyFactor);

  // ISO metric thread geometry
  const d2Mm = d - 0.64952 * p;
  const d3Mm = d - 1.22687 * p;
  const dsMm = (d2Mm + d3Mm) / 2;
  const stressAreaMm2 = (Math.PI / 4) * dsMm * dsMm;

  const rp02MaleAtTemp = Math.max(0, interpolateRp02(input.maleMaterial, input.tempC));
  const rp02FemaleAtTemp = Math.max(0, interpolateRp02(input.femaleMaterial, input.tempC));

  const sigmaAdmMale = rp02MaleAtTemp / safeS;
  const tauAdmFemale = (0.577 * rp02FemaleAtTemp) / safeS;

  // VDI 2230 combined tension + thread torsion per unit axial load (in N -> MPa)
  // Thread moment arm in mm: mG_per_N = 0.159155 * p + 0.57735 * muG * d2Mm
  const pitchArmMm = 0.159155 * p;
  const threadFrictionArmMm = 0.57735 * muG * d2Mm;
  const headFrictionArmMm = 0.5 * muK * dkm;

  const mGPerN_Nmm = pitchArmMm + threadFrictionArmMm;
  const sigmaPerN = 1 / stressAreaMm2;
  const tauPerN = (16 * mGPerN_Nmm) / (Math.PI * Math.pow(dsMm, 3));
  const vmFactorPerN = Math.sqrt(sigmaPerN * sigmaPerN + 3 * tauPerN * tauPerN);

  const fvMaxMaleN = sigmaAdmMale > 0 ? sigmaAdmMale / vmFactorPerN : 0;

  // Female thread stripping capacity (approx 0.72 * pi * d2 * Le shear engagement area)
  const shearAreaFemaleMm2 = Math.PI * d2Mm * le * 0.72;
  const fvMaxFemaleN = tauAdmFemale > 0 ? tauAdmFemale * shearAreaFemaleMm2 : 0;

  const limitingSide: 'male' | 'female' = fvMaxMaleN <= fvMaxFemaleN ? 'male' : 'female';
  const fvMaxN = Math.min(fvMaxMaleN, fvMaxFemaleN);

  const torquePitchNm = (fvMaxN * pitchArmMm) / 1000;
  const torqueThreadFrictionNm = (fvMaxN * threadFrictionArmMm) / 1000;
  const torqueHeadFrictionNm = (fvMaxN * headFrictionArmMm) / 1000;
  const torqueMaxNm = torquePitchNm + torqueThreadFrictionNm + torqueHeadFrictionNm;

  const sigmaAxialAtMaxMPa = fvMaxN * sigmaPerN;
  const tauTorsionAtMaxMPa = fvMaxN * tauPerN;
  const sigmaVmAtMaxMPa = fvMaxN * vmFactorPerN;

  const limitingLabel =
    limitingSide === 'male'
      ? `Filetage mâle (${input.maleMaterial.shortName})`
      : `Taraudage femelle (${input.femaleMaterial.shortName})`;

  const isMaleAustenitic =
    input.maleMaterial.id === 'inox_304l' || input.maleMaterial.id === 'inox_316l';
  const isFemaleAustenitic =
    input.femaleMaterial.id === 'inox_304l' || input.femaleMaterial.id === 'inox_316l';

  let gallingWarning: string | null = null;
  if (isMaleAustenitic && isFemaleAustenitic) {
    gallingWarning =
      'Risque élevé de grippage à chaud (Inox austénitique sur Inox austénitique) : graisse haute température Cu/Céramique ou revêtement anti-grippage impératif sur filets.';
  } else if (
    input.tempC > Math.min(input.maleMaterial.maxServiceTempC, input.femaleMaterial.maxServiceTempC)
  ) {
    gallingWarning = `Attention : température (${input.tempC} °C) supérieure à la plage continue d’au moins une des deux matières.`;
  }

  return {
    d2Mm,
    d3Mm,
    stressAreaMm2,
    dsMm,
    rp02MaleAtTemp,
    rp02FemaleAtTemp,
    sigmaAdmMale,
    tauAdmFemale,
    fvMaxMaleN,
    fvMaxFemaleN,
    fvMaxN,
    limitingSide,
    limitingLabel,
    torqueMaxNm,
    torquePitchNm,
    torqueThreadFrictionNm,
    torqueHeadFrictionNm,
    sigmaAxialAtMaxMPa,
    tauTorsionAtMaxMPa,
    sigmaVmAtMaxMPa,
    gallingWarning,
  };
}

export type BendingLoadCase =
  | 'cantilever_end'
  | 'simply_supported_center'
  | 'simply_supported_uniform'
  | 'fixed_both_center';

export interface BendingLoadCaseSpec {
  id: BendingLoadCase;
  label: string;
  shortLabel: string;
  momentFactor: number; // M_max = momentFactor * F * L
  deflectionFactor: number; // f_max = deflectionFactor * F * L^3 / (E * I)
  description: string;
}

export const BENDING_LOAD_CASES: BendingLoadCaseSpec[] = [
  {
    id: 'cantilever_end',
    label: 'Console (encastrée-libre) · Charge en bout',
    shortLabel: 'Console en bout',
    momentFactor: 1,
    deflectionFactor: 1 / 3,
    description: 'Buse, axe ou barre encastrée à une extrémité avec effort F en bout (L).',
  },
  {
    id: 'simply_supported_center',
    label: 'Bi-appuyée · Charge centrée au milieu',
    shortLabel: 'Bi-appuyée centrée',
    momentFactor: 1 / 4,
    deflectionFactor: 1 / 48,
    description: 'Barre ou tube reposant sur 2 appuis espacés de L, chargé au centre (L/2).',
  },
  {
    id: 'simply_supported_uniform',
    label: 'Bi-appuyée · Charge répartie uniforme (F total)',
    shortLabel: 'Bi-appuyée répartie',
    momentFactor: 1 / 8,
    deflectionFactor: 5 / 384,
    description: 'Charge totale F répartie uniformément sur la portée L entre deux appuis.',
  },
  {
    id: 'fixed_both_center',
    label: 'Bi-encastrée · Charge centrée au milieu',
    shortLabel: 'Bi-encastrée centrée',
    momentFactor: 1 / 8,
    deflectionFactor: 1 / 192,
    description: 'Barre bridée aux deux extrémités avec effort centré en L/2.',
  },
];

export interface TubeBendingInput {
  material: MaterialSpec;
  dExtMm: number;
  dIntMm: number;
  lengthMm: number;
  forceN: number;
  tempC: number;
  loadCase: BendingLoadCase;
  safetyFactor: number;
}

export interface TubeBendingResult {
  invalidGeometry: boolean;
  wallMm: number;
  areaMm2: number;
  inertiaIzMm4: number;
  sectionModulusWelMm3: number;
  rp02AtTemp: number;
  eModulusAtTempGPa: number;
  sigmaAdmMPa: number;
  momentMaxNm: number;
  momentAdmNm: number;
  forceMaxN: number;
  forceMaxKgf: number;
  sigmaBendingMPa: number;
  utilizationPct: number;
  actualSafetyFactor: number;
  deflectionMm: number;
  deflectionAtMaxForceMm: number;
  spanRatio: number;
  status: 'conforme' | 'limite' | 'non_conforme';
  statusLabel: string;
}

export function evaluateTubeBending(input: TubeBendingInput): TubeBendingResult {
  const dExt = Math.max(2, input.dExtMm);
  const dInt = Math.max(0, input.dIntMm);
  const invalidGeometry = dInt >= dExt;
  const safeDInt = invalidGeometry ? dExt * 0.85 : dInt;
  const wallMm = (dExt - safeDInt) / 2;

  const areaMm2 = (Math.PI / 4) * (dExt * dExt - safeDInt * safeDInt);
  const inertiaIzMm4 = (Math.PI / 64) * (Math.pow(dExt, 4) - Math.pow(safeDInt, 4));
  const sectionModulusWelMm3 = inertiaIzMm4 / (dExt / 2);

  const rp02AtTemp = Math.max(0, interpolateRp02(input.material, input.tempC));
  const eModulusAtTempGPa = Math.max(0.1, interpolateYoungModulusGPa(input.material, input.tempC));
  const eMPa = eModulusAtTempGPa * 1000;

  const safeS = Math.max(1.0, input.safetyFactor);
  const sigmaAdmMPa = rp02AtTemp / safeS;

  const caseSpec =
    BENDING_LOAD_CASES.find((c) => c.id === input.loadCase) ?? BENDING_LOAD_CASES[0];

  const L = Math.max(5, input.lengthMm);
  const F = Math.max(0, input.forceN);

  const momentMaxNmm = caseSpec.momentFactor * F * L;
  const momentMaxNm = momentMaxNmm / 1000;

  const momentAdmNmm = sigmaAdmMPa * sectionModulusWelMm3;
  const momentAdmNm = momentAdmNmm / 1000;

  const forceMaxN = momentAdmNmm / (caseSpec.momentFactor * L);
  const forceMaxKgf = forceMaxN / 9.80665;

  const sigmaBendingMPa = sectionModulusWelMm3 > 0 ? momentMaxNmm / sectionModulusWelMm3 : 0;
  const utilizationPct = sigmaAdmMPa > 0 ? (sigmaBendingMPa / sigmaAdmMPa) * 100 : 999;
  const actualSafetyFactor = sigmaBendingMPa > 0 ? rp02AtTemp / sigmaBendingMPa : 99;

  const deflectionMm =
    (caseSpec.deflectionFactor * F * Math.pow(L, 3)) / (eMPa * inertiaIzMm4);
  const deflectionAtMaxForceMm =
    (caseSpec.deflectionFactor * forceMaxN * Math.pow(L, 3)) / (eMPa * inertiaIzMm4);
  const spanRatio = deflectionMm > 0.0001 ? L / deflectionMm : 99999;

  let status: 'conforme' | 'limite' | 'non_conforme' = 'conforme';
  let statusLabel = '● Conforme';
  if (invalidGeometry || forceMaxN <= 0 || sigmaBendingMPa > sigmaAdmMPa) {
    status = 'non_conforme';
    statusLabel = invalidGeometry ? '✖ Ø int ≥ Ø ext' : '✖ Dépassement σ_adm';
  } else if (utilizationPct > 85) {
    status = 'limite';
    statusLabel = '▲ Marge réduite';
  }

  return {
    invalidGeometry,
    wallMm,
    areaMm2,
    inertiaIzMm4,
    sectionModulusWelMm3,
    rp02AtTemp,
    eModulusAtTempGPa,
    sigmaAdmMPa,
    momentMaxNm,
    momentAdmNm,
    forceMaxN,
    forceMaxKgf,
    sigmaBendingMPa,
    utilizationPct,
    actualSafetyFactor,
    deflectionMm,
    deflectionAtMaxForceMm,
    spanRatio,
    status,
    statusLabel,
  };
}
