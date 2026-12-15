import type { MaterialSpec } from '../data/thermobarMaterials';
import { interpolateRp02, interpolateYoungModulusGPa } from './pressureCalc';
import { evaluateThreadTorque, type ThreadTorqueResult } from './torqueAndBendingCalc';

export type LzAssemblyMode = 'hotrunner_half' | 'competitor_cold';
export type LzHeadSupportMode = 'pinned_contact' | 'guided_fixed';
export type LzNozzleArchitecture = 'monobloc' | 'two_part';

export interface TwoPartNozzleInput {
  upperMaterial: MaterialSpec; // Matière partie haute (porte-nez / contact moule)
  nutMaterial: MaterialSpec; // Matière écrou d'assemblage
  dExtUpperMm: number; // Ø extérieur Partie 2 haute (différent de Partie 1)
  splitRatio: number; // Position axiale jonction / écrou dans Z (0.25..0.70)
  threadDiameterMm: number; // Diamètre nominal filetage écrou (ex: 36 pour M36×1.50)
  threadPitchMm: number; // Pas (ex: 1.5)
  dkmMm: number; // Diamètre moyen appui écrou
  engagementMm: number; // Longueur filetée en prise
  muThread: number; // Frottement filets
  muHead: number; // Frottement face d'appui écrou
  radialClearanceMm: number; // Jeu radial entre les 2 parties (-0.6 frettage .. +1.5 mm jeu large)
  appliedTorqueNm: number; // Couple de serrage appliqué sur l'écrou (N·m)
  meltPressureBar: number; // Pression plastique interne dans le canal (ex: 1200 bar)
}

export type TwoPartLeakStatus =
  | 'sealed'
  | 'tight_margin'
  | 'seepage'
  | 'leak'
  | 'radial_blowout'
  | 'overtorque';

export interface TwoPartLeakResult {
  appliedTorqueNm: number;
  meltPressureBar: number;
  meltPressureMPa: number;
  dSealExtMm: number;
  sealAreaMm2: number;
  sealModulusMm3: number;
  nominalSealLandMm: number;
  remainingSealLandMm: number;
  radialSlipMm: number;

  // Clearance & shrink-fit (frettage) mechanics
  radialClearanceInputMm: number;
  isFretted: boolean;
  interferenceMm: number;
  shrinkFitPressureMPa: number;
  shrinkFitSealBonusMPa: number;
  shrinkFitAxialRetentionN: number;
  frettingPlasticWarning: boolean;
  effectiveContactPressureMPa: number;
  leakFlowCm3PerMin: number;
  potentialCollarLeakCm3PerMin: number;

  torqueArmMm: number;
  fvAssemblyN: number;
  deltaFvThermalN: number;
  fvAtTempN: number;

  meltHydrostaticForceN: number;
  bendingMomentJointNm: number;
  sigmaBendingJointMPa: number;
  equivalentBendingForceN: number;

  pContactMeanMPa: number;
  pContactMinMPa: number;
  pContactMaxMPa: number;
  requiredSealPressureMPa: number;
  mSealFactor: number;

  torqueLiftOffNm: number;
  torqueMinSealNm: number;
  torqueMaxVdiNm: number;
  canSealWithinThreadLimit: boolean;
  torqueSafetyMarginPct: number;
  leakGapMicrons: number;

  leakStatus: TwoPartLeakStatus;
  leakStatusLabel: string;
  leakExplanation: string;
}

export interface ClearanceSweepPoint {
  clearanceMm: number;
  label: string;
  regime: 'frettage' | 'serre_leger' | 'jeu_fin' | 'jeu_moyen' | 'jeu_large';
  leakFlowCm3PerMin: number;
  potentialLeakCm3PerMin: number;
  effectiveSealPressureMPa: number;
  requiredSealPressureMPa: number;
  torqueMinSealNm: number;
  sigmaMaxMPa: number;
  remainingSealLandMm: number;
  leakStatus: TwoPartLeakStatus;
  leakStatusLabel: string;
}

export interface LzBendingInput {
  distanceLMm: number; // Distance L axe buse -> liaison fixe distributeur (mm)
  heightZMm: number; // Distance libre Z entre distributeur marron et moule bleu fixe (mm)
  dExtMm: number; // Ø extérieur corps buse (ou Partie 1 basse en mode 2 parties) (mm)
  dIntMm: number; // Ø intérieur canal matière corps buse (mm)
  contactDiamMm: number; // Ø embout cylindrique dans moule fixe (mm)
  contactHeightMm: number; // Hauteur embout / épaisseur siège moule (mm)
  tipBoreDiamMm?: number; // Ø trou en bout d'embout (cône 2 à 8 mm, défaut 4 mm)
  manifoldMaterial: MaterialSpec; // Matière distributeur (barre marron)
  nozzleMaterial: MaterialSpec; // Matière buse principale (ou Partie 1 basse)
  tempSimC: number; // Température simulée 0..400 °C
  assemblyMode: LzAssemblyMode; // HotRunner demi-dilatation vs montage à froid
  assemblyTempC: number; // Mi-température d'assemblage HotRunner (~125 °C)
  coldRefTempC: number; // Température à froid (20 °C)
  hotRefTempC: number; // Température de service nominale (250–320 °C)
  headSupportMode: LzHeadSupportMode; // Appui cylindrique court vs bi-encastrée
  safetyFactor: number;
  architecture: LzNozzleArchitecture;
  twoPart?: TwoPartNozzleInput;
}

export interface LzBeamProfilePoint {
  yMm: number;
  yNorm: number; // 0 (base distributeur marron) -> 1 (face moule bleu fixe)
  deflectionMm: number; // Déplacement latéral en flexion pure (0 = axe neutre, pied = effectiveDeltaMm)
  stressMPa: number; // Contrainte flexion max |σ(y)| en MPa
  inTaperZone: boolean;
}

export interface LzBendingResult {
  lzRatio: number;
  lzStatus: 'standard_ok' | 'hotrunner_half_ok' | 'two_part_ok' | 'impossible';
  lzStatusLabel: string;
  lzExplanation: string;
  invalidGeometry: boolean;
  geometryWarning: string | null;

  alphaManifoldMicroPerK: number;
  effectiveAsmTempC: number;
  deltaBaseMm: number; // Déplacement thermique total imposé au distributeur (mm)
  effectiveDeltaMm: number; // Déplacement repris en flexion après jeu (mm)
  slipAtJointMm: number; // Glissement latéral absorbé au joint par le jeu (mm)
  deltaColdMm: number;
  deltaHotMm: number;
  competitorHotDeltaMm: number;

  dExtLowerMm: number;
  dExtUpperMm: number;
  tipBoreDiamMm: number;
  splitYNorm: number;
  splitHeightMm: number;

  iBodyMm4: number;
  iUpperMm4: number;
  iTaperAvgMm4: number;
  iContactMm4: number;
  iEquivalentMm4: number;
  stiffnessNPerMm: number;

  eNozzleGPa: number;
  rp02NozzleAtTemp: number;
  sigmaAdmMPa: number;

  lateralForceN: number;
  momentBaseNm: number;
  momentTaperNm: number;
  momentHeadNm: number;

  sigmaBaseMPa: number;
  sigmaTaperMPa: number;
  sigmaHeadMPa: number;
  sigmaMaxMPa: number;
  criticalLocation:
    | 'Pied buse (Partie 1)'
    | 'Corps Partie 2 (haut)'
    | 'Cône de raccordement'
    | 'Tête guidée (moule)';

  contactBearingPressureMPa: number;
  headAngleDeg: number;
  utilizationPct: number;
  actualSafetyFactor: number;

  // Comparison at hotRefTempC: HotRunner half-expansion vs Cold assembly
  hotrunnerPeakStressMPa: number;
  competitorHotStressMPa: number;
  stressReductionPct: number;

  // Two-part nozzle + clearance + nut + leak results
  clearanceMm: number;
  clearanceUsedPct: number;
  clearanceRemainingMm: number;
  recommendedMinClearanceMm: number;
  nutTorqueResult: ThreadTorqueResult | null;
  leakAnalysis: TwoPartLeakResult | null;

  status: 'conforme' | 'limite' | 'non_conforme';
  statusLabel: string;
  profile: LzBeamProfilePoint[];
}

export function getAlphaPerK(material: MaterialSpec): number {
  return (material.alphaMicroPerK ?? 12.0) * 1e-6;
}

export function evaluateLzBending(input: LzBendingInput): LzBendingResult {
  const L = Math.max(10, input.distanceLMm);
  const Z = Math.max(20, input.heightZMm);
  const dExtLower = Math.max(10, input.dExtMm);
  const isTwoPart = input.architecture === 'two_part' && Boolean(input.twoPart);
  const dExtUpper = isTwoPart
    ? Math.max(10, input.twoPart!.dExtUpperMm)
    : dExtLower;
  const dInt = Math.max(0, input.dIntMm);
  const dContact = Math.max(4, input.contactDiamMm);
  const hContact = Math.max(4, input.contactHeightMm);
  const tipBore = Math.max(1.5, Math.min(dContact - 0.8, input.tipBoreDiamMm ?? 4));

  // Conical transition height just below the blue mold embout
  const taperHeightMm = Math.min(Z * 0.16, Math.max(4, Math.abs(dExtUpper - dContact) * 0.55));
  const hBody = Math.max(6, Z - taperHeightMm);
  const splitRatio = isTwoPart
    ? Math.max(0.2, Math.min(0.75, input.twoPart!.splitRatio))
    : 1.0;
  const splitHeightMm = isTwoPart
    ? Math.max(4, Math.min(hBody - 4, splitRatio * Z))
    : hBody;
  const splitYNorm = splitHeightMm / Z;

  const dTaperMean = (dExtUpper + dContact) / 2;
  const dIntTaperMean = (dInt + tipBore) / 2;

  const invalidGeometry =
    dInt >= dExtLower || dInt >= dExtUpper || tipBore >= dContact;
  const safeDIntLower = Math.min(dInt, dExtLower - 1);
  const safeDIntUpper = Math.min(dInt, dExtUpper - 1);
  const safeDIntTaper = Math.min(dIntTaperMean, dTaperMean - 0.8);
  const safeDIntContact = Math.min(tipBore, dContact - 0.8);

  let geometryWarning: string | null = null;
  if (tipBore >= dContact) {
    geometryWarning = `Attention : Ø orifice embout (${tipBore} mm) ≥ Ø extérieur embout (${dContact} mm).`;
  } else if (dInt >= dExtLower) {
    geometryWarning = `Attention : Ø intérieur canal (${dInt} mm) ≥ Ø extérieur Partie 1 (${dExtLower} mm).`;
  } else if (isTwoPart && dInt >= dExtUpper) {
    geometryWarning = `Attention : Ø intérieur canal (${dInt} mm) ≥ Ø extérieur Partie 2 (${dExtUpper} mm).`;
  }

  // Thermal expansion displacement of the brown manifold relative to fixed mold
  const alphaManifold = getAlphaPerK(input.manifoldMaterial);
  const alphaManifoldMicroPerK = alphaManifold * 1e6;
  const effectiveAsmTempC =
    input.assemblyMode === 'hotrunner_half' ? input.assemblyTempC : input.coldRefTempC;

  const deltaAtTemp = (t: number, asmT: number) => L * alphaManifold * (t - asmT);

  const deltaBaseMm = deltaAtTemp(input.tempSimC, effectiveAsmTempC);
  const deltaColdMm = deltaAtTemp(input.coldRefTempC, effectiveAsmTempC);
  const deltaHotMm = deltaAtTemp(input.hotRefTempC, effectiveAsmTempC);
  const competitorHotDeltaMm = deltaAtTemp(input.hotRefTempC, input.coldRefTempC);

  // Two-part clearance / frettage (negative = shrink-fit interference, positive = radial clearance)
  const rawClearanceMm = isTwoPart ? input.twoPart!.radialClearanceMm : 0;
  const isFretted = isTwoPart && rawClearanceMm < -0.001;
  const clearanceMm = isTwoPart ? Math.max(0, rawClearanceMm) : 0;
  const applyClearance = (d: number) => {
    if (!isTwoPart || clearanceMm <= 0) return d;
    const absD = Math.abs(d);
    if (absD <= clearanceMm) return 0;
    return Math.sign(d) * (absD - clearanceMm);
  };
  const effectiveDeltaMm = applyClearance(deltaBaseMm);
  const slipAtJointMm = deltaBaseMm - effectiveDeltaMm;
  const recommendedMinClearanceMm = Math.max(Math.abs(deltaColdMm), Math.abs(deltaHotMm));
  const clearanceUsedPct =
    clearanceMm > 0 ? (Math.abs(deltaBaseMm) / clearanceMm) * 100 : Math.abs(deltaBaseMm) > 0 ? 999 : 0;
  const clearanceRemainingMm = isFretted ? rawClearanceMm : clearanceMm - Math.abs(deltaBaseMm);

  // Nut thread torque evaluation (if two-part)
  const nutTorqueResult: ThreadTorqueResult | null =
    isTwoPart && input.twoPart
      ? evaluateThreadTorque({
          diameterMm: input.twoPart.threadDiameterMm,
          pitchMm: input.twoPart.threadPitchMm,
          maleMaterial: input.nozzleMaterial,
          femaleMaterial: input.twoPart.nutMaterial,
          tempC: input.tempSimC,
          muThread: input.twoPart.muThread,
          muHead: input.twoPart.muHead,
          dkmMm: input.twoPart.dkmMm,
          engagementMm: input.twoPart.engagementMm,
          safetyFactor: input.safetyFactor,
        })
      : null;

  // L/Z Ratio & status
  const lzRatio = L / Z;
  let lzStatus: LzBendingResult['lzStatus'] = 'standard_ok';
  let lzStatusLabel = 'OK Standard (L/Z ≤ 2,0)';
  let lzExplanation =
    'Ratio inférieur ou égal à 2,0 : passe en montage standard à froid comme en demi-dilatation HotRunner.';

  if (isTwoPart) {
    if (isFretted) {
      lzStatus =
        lzRatio >= 3.0 ? 'impossible' : lzRatio > 2.0 ? 'hotrunner_half_ok' : 'standard_ok';
      lzStatusLabel = `Fretté (${rawClearanceMm.toFixed(2)} mm) — Glissement bloqué (L/Z = ${lzRatio.toFixed(2)})`;
      lzExplanation =
        'L’emmanchement serré (frettage) supprime tout jeu radial : étanchéité maximale au joint, mais la buse ne peut plus glisser et reprend 100 % de la flexion L/Z.';
    } else if (clearanceRemainingMm >= -0.005) {
      lzStatus = 'two_part_ok';
      lzStatusLabel = `OK Buse 2 parties + Jeu +${clearanceMm.toFixed(2)} mm (L/Z = ${lzRatio.toFixed(2)})`;
      lzExplanation =
        'Le jeu radial intégré sous l’écrou absorbe le déplacement thermique latéral sans brider la buse en flexion.';
    } else {
      lzStatus = lzRatio >= 3.0 ? 'impossible' : 'hotrunner_half_ok';
      lzStatusLabel = `Jeu insuffisant (${Math.abs(deltaBaseMm).toFixed(2)} > ${clearanceMm.toFixed(2)} mm)`;
      lzExplanation = `Augmentez le jeu radial à au moins ${recommendedMinClearanceMm.toFixed(2)} mm pour annuler le moment de flexion au joint.`;
    }
  } else if (lzRatio >= 3.0) {
    lzStatus = 'impossible';
    lzStatusLabel = 'Non possible monobloc (L/Z ≥ 3,0)';
    lzExplanation =
      'Au-delà de L/Z = 3,0, la buse monobloc encaisse une flexion excessive : augmentez Z, réduisez L ou passez en buse 2 parties avec jeu et écrou d’assemblage.';
  } else if (lzRatio > 2.0) {
    if (input.assemblyMode === 'hotrunner_half') {
      lzStatus = 'hotrunner_half_ok';
      lzStatusLabel = 'OK HotRunner Demi-Dilatation (2 < L/Z < 3)';
      lzExplanation =
        'Hors limite concurrente (> 2,0) mais validé par l’architecture HotRunner : assemblage à mi-température (~125 °C) donnant une demi-contrainte à froid et à chaud en sens opposé.';
    } else {
      lzStatus = 'hotrunner_half_ok';
      lzStatusLabel = 'Hors limite à froid (> 2,0) — Passer en Demi-Dilatation';
      lzExplanation =
        'Les systèmes montés à froid sont limités à L/Z ≤ 2,0. Activez le mode HotRunner demi-dilatation (~125 °C) pour valider jusqu’à L/Z < 3,0.';
    }
  }

  // Hollow beam inertias & section moduli for each stepped section
  const iBodyMm4 = (Math.PI / 64) * (Math.pow(dExtLower, 4) - Math.pow(safeDIntLower, 4));
  const iUpperMm4 = (Math.PI / 64) * (Math.pow(dExtUpper, 4) - Math.pow(safeDIntUpper, 4));
  const iTaperAvgMm4 = (Math.PI / 64) * (Math.pow(dTaperMean, 4) - Math.pow(safeDIntTaper, 4));
  const iContactMm4 = (Math.PI / 64) * (Math.pow(dContact, 4) - Math.pow(safeDIntContact, 4));

  const wBody = (Math.PI / 32) * ((Math.pow(dExtLower, 4) - Math.pow(safeDIntLower, 4)) / dExtLower);
  const wUpper = (Math.PI / 32) * ((Math.pow(dExtUpper, 4) - Math.pow(safeDIntUpper, 4)) / dExtUpper);
  const wTaper =
    (Math.PI / 32) * ((Math.pow(dTaperMean, 4) - Math.pow(safeDIntTaper, 4)) / dTaperMean);
  const wContact =
    (Math.PI / 32) * ((Math.pow(dContact, 4) - Math.pow(safeDIntContact, 4)) / dContact);

  const upperMat = isTwoPart && input.twoPart ? input.twoPart.upperMaterial : input.nozzleMaterial;

  // Piecewise Castigliano compliance solver (using u = Z - y from mold head u=0 to base u=Z)
  const solveAtTemp = (tempC: number, absDeltaMm: number) => {
    const eLowerGPa = Math.max(0.5, interpolateYoungModulusGPa(input.nozzleMaterial, tempC));
    const eUpperGPa = isTwoPart
      ? Math.max(0.5, interpolateYoungModulusGPa(upperMat, tempC))
      : eLowerGPa;

    const eiLower = eLowerGPa * 1000 * iBodyMm4;
    const eiUpper = eUpperGPa * 1000 * iUpperMm4;
    const eiTaper = eUpperGPa * 1000 * iTaperAvgMm4;

    // Intervals in u = Z - y:
    // Taper: [0, taperHeightMm] -> eiTaper
    // Upper body (if two-part): [taperHeightMm, Z - splitHeightMm] -> eiUpper
    // Lower body: [Z - splitHeightMm, Z] (or [taperHeightMm, Z] in monobloc) -> eiLower
    const uSplit = isTwoPart ? Z - splitHeightMm : taperHeightMm;
    const segments = [
      { ua: 0, ub: taperHeightMm, ei: eiTaper },
      ...(isTwoPart && uSplit > taperHeightMm
        ? [{ ua: taperHeightMm, ub: uSplit, ei: eiUpper }]
        : []),
      { ua: isTwoPart ? uSplit : taperHeightMm, ub: Z, ei: eiLower },
    ];

    let a0 = 0;
    let a1 = 0;
    let a2 = 0;
    for (const seg of segments) {
      if (seg.ub <= seg.ua) continue;
      a0 += (seg.ub - seg.ua) / seg.ei;
      a1 += (seg.ub * seg.ub - seg.ua * seg.ua) / (2 * seg.ei);
      a2 += (Math.pow(seg.ub, 3) - Math.pow(seg.ua, 3)) / (3 * seg.ei);
    }

    const compliance = input.headSupportMode === 'pinned_contact' ? a2 : a2 - (a1 * a1) / a0;
    const stiffnessNPerMm = 1 / compliance;
    const forceN = stiffnessNPerMm * absDeltaMm;
    const mHeadPerF = input.headSupportMode === 'pinned_contact' ? 0 : a1 / a0;

    const mBaseNmm = forceN * Math.abs(Z - mHeadPerF);
    const mJointNmm = forceN * Math.abs(Z - splitHeightMm - mHeadPerF);
    const mTaperNmm = forceN * Math.abs(taperHeightMm - mHeadPerF);
    const mHeadNmm = forceN * mHeadPerF;

    const sigBase = mBaseNmm / wBody;
    const sigUpperJoint = isTwoPart ? mJointNmm / wUpper : 0;
    const sigTaper = mTaperNmm / wTaper;
    const sigHead = mHeadNmm / wContact;
    const sigMax = Math.max(sigBase, sigUpperJoint, sigTaper, sigHead);

    let criticalLocation: LzBendingResult['criticalLocation'] = 'Pied buse (Partie 1)';
    if (sigHead >= sigMax - 0.01 && sigHead > 0.01) {
      criticalLocation = 'Tête guidée (moule)';
    } else if (sigTaper >= sigMax - 0.01 && sigTaper > 0.01) {
      criticalLocation = 'Cône de raccordement';
    } else if (isTwoPart && sigUpperJoint >= sigMax - 0.01 && sigUpperJoint > 0.01) {
      criticalLocation = 'Corps Partie 2 (haut)';
    }

    return {
      eLowerGPa,
      eUpperGPa,
      stiffnessNPerMm,
      forceN,
      mHeadPerF,
      mBaseNm: mBaseNmm / 1000,
      mJointNm: mJointNmm / 1000,
      mTaperNm: mTaperNmm / 1000,
      mHeadNm: mHeadNmm / 1000,
      sigBase,
      sigUpperJoint,
      sigTaper,
      sigHead,
      sigMax,
      criticalLocation,
      compliance,
    };
  };

  const nowRes = solveAtTemp(input.tempSimC, Math.abs(effectiveDeltaMm));
  const iEquivalentMm4 =
    Math.pow(Z, 3) / (3 * nowRes.compliance * (nowRes.eLowerGPa * 1000));

  const rp02Lower = Math.max(0, interpolateRp02(input.nozzleMaterial, input.tempSimC));
  const rp02Upper = isTwoPart
    ? Math.max(0, interpolateRp02(upperMat, input.tempSimC))
    : rp02Lower;
  const rp02NozzleAtTemp = isTwoPart ? Math.min(rp02Lower, rp02Upper) : rp02Lower;
  const safeS = Math.max(1.0, input.safetyFactor);
  const sigmaAdmMPa = rp02NozzleAtTemp / safeS;

  const contactBearingPressureMPa = nowRes.forceN / (dContact * hContact);

  // Comparison at hotRefTempC (HotRunner peak vs Competitor cold-start)
  const hotrunnerColdRes = solveAtTemp(
    input.coldRefTempC,
    Math.abs(applyClearance(deltaAtTemp(input.coldRefTempC, input.assemblyTempC)))
  );
  const hotrunnerHotRes = solveAtTemp(
    input.hotRefTempC,
    Math.abs(applyClearance(deltaAtTemp(input.hotRefTempC, input.assemblyTempC)))
  );
  const competitorHotRes = solveAtTemp(
    input.hotRefTempC,
    Math.abs(competitorHotDeltaMm)
  );
  const hotrunnerPeakStressMPa = Math.max(hotrunnerColdRes.sigMax, hotrunnerHotRes.sigMax);
  const competitorHotStressMPa = competitorHotRes.sigMax;
  const stressReductionPct =
    competitorHotStressMPa > 0.1
      ? ((competitorHotStressMPa - hotrunnerPeakStressMPa) / competitorHotStressMPa) * 100
      : 0;

  // --- TWO-PART SEALING, SHRINK-FIT FRETTING & MELT LEAK PHYSICS (1200 bar @ 300-320 °C) ---
  let leakAnalysis: TwoPartLeakResult | null = null;
  if (isTwoPart && input.twoPart && nutTorqueResult) {
    const tp = input.twoPart;
    const dSealExtMm = Math.min(dExtLower, dExtUpper);
    const safeDIntSeal = Math.min(dInt, dSealExtMm - 0.8);
    const nominalSealLandMm = Math.max(0.2, (dSealExtMm - safeDIntSeal) / 2);
    const radialSlipMm = Math.abs(slipAtJointMm);
    const interferenceMm = tp.radialClearanceMm < 0 ? Math.abs(tp.radialClearanceMm) : 0;
    const radialClearancePosMm = tp.radialClearanceMm > 0 ? tp.radialClearanceMm : 0;

    // Large positive radial clearance reduces concentric overlap & uniform seal bearing land even before full thermal slip
    const effectiveSealLossMm =
      interferenceMm > 0
        ? 0
        : Math.max(radialSlipMm, radialClearancePosMm * 0.45);
    const remainingSealLandMm = Math.max(0, nominalSealLandMm - effectiveSealLossMm);

    const sealAreaMm2 =
      remainingSealLandMm > 0
        ? (Math.PI / 4) * (dSealExtMm * dSealExtMm - safeDIntSeal * safeDIntSeal) *
          Math.min(1, remainingSealLandMm / nominalSealLandMm + 0.15)
        : 0.01;
    const sealModulusMm3 =
      (Math.PI / 32) *
      ((Math.pow(dSealExtMm, 4) - Math.pow(safeDIntSeal, 4)) / dSealExtMm);

    // Shrink-fit (Frettage) Lamé contact pressure & axial retention when radialClearanceMm < 0
    const rRatio = safeDIntSeal / dSealExtMm;
    const rRatio2 = rRatio * rRatio;
    const eAvgNowMPa = ((nowRes.eLowerGPa + nowRes.eUpperGPa) / 2) * 1000;
    const pLameRawMPa =
      interferenceMm > 0
        ? eAvgNowMPa * (interferenceMm / dSealExtMm) * ((1 - rRatio2) / 2)
        : 0;
    // Cap contact pressure at elasto-plastic bearing limit (~0.58 * Rp0.2)
    const pLameMaxMPa = rp02NozzleAtTemp * 0.58 * (1 - rRatio2);
    const shrinkFitPressureMPa = Math.min(pLameRawMPa, pLameMaxMPa);
    const frettingPlasticWarning = interferenceMm > 0.15;
    const fitOverlapLenMm = Math.min(18, Math.max(8, tp.engagementMm * 0.65));
    const shrinkFitAxialRetentionN =
      shrinkFitPressureMPa * Math.PI * ((dSealExtMm + safeDIntSeal) / 2) * fitOverlapLenMm * 0.16;
    const shrinkFitSealBonusMPa = shrinkFitPressureMPa * 0.85;

    // Torque -> Clamping Force arm (VDI 2230, N·mm / N)
    const pitchArmMm = 0.159155 * tp.threadPitchMm;
    const threadFricArmMm = 0.57735 * tp.muThread * nutTorqueResult.d2Mm;
    const headFricArmMm = 0.5 * tp.muHead * Math.max(tp.threadDiameterMm * 1.05, tp.dkmMm);
    const torqueArmMm = pitchArmMm + threadFricArmMm + headFricArmMm;

    const appliedTorqueNm = Math.max(0, tp.appliedTorqueNm);
    const fvAssemblyN = (appliedTorqueNm * 1000) / torqueArmMm;

    // Thermal modulus relaxation + differential expansion between clamped nozzle flanges & nut
    const eNutAsm = Math.max(10, interpolateYoungModulusGPa(tp.nutMaterial, effectiveAsmTempC));
    const eNutNow = Math.max(10, interpolateYoungModulusGPa(tp.nutMaterial, input.tempSimC));
    const eRatio = eNutNow / eNutAsm;
    const relaxFactor = input.tempSimC > 150 ? 0.94 : 0.98;

    const alphaAvgNozzle = (getAlphaPerK(input.nozzleMaterial) + getAlphaPerK(upperMat)) / 2;
    const alphaNut = getAlphaPerK(tp.nutMaterial);
    const lClampMm = Math.max(14, tp.engagementMm * 0.85 + 10);
    const deltaLDiffMm = lClampMm * (alphaAvgNozzle - alphaNut) * (input.tempSimC - effectiveAsmTempC);

    const aNutMm2 = Math.max(
      nutTorqueResult.stressAreaMm2 * 0.95,
      (Math.PI / 4) * (Math.pow(tp.threadDiameterMm * 1.24, 2) - Math.pow(tp.threadDiameterMm, 2))
    );
    const eNutNowMPa = eNutNow * 1000;
    const axialComplianceJoint =
      lClampMm / (eNutNowMPa * aNutMm2) + lClampMm / (eAvgNowMPa * Math.max(20, sealAreaMm2));
    const axialStiffnessNPerMm = 1 / axialComplianceJoint;
    const deltaFvThermalN = deltaLDiffMm * axialStiffnessNPerMm;

    const fvAtTempN = Math.max(0, fvAssemblyN * eRatio * relaxFactor + deltaFvThermalN);

    // Opening loads at joint: hydrostatic melt pressure + bending moment
    const meltPressureBar = Math.max(0, tp.meltPressureBar);
    const meltPressureMPa = meltPressureBar * 0.1;
    const boreAreaMm2 = (Math.PI / 4) * safeDIntSeal * safeDIntSeal;
    const meltHydrostaticForceN = meltPressureMPa * boreAreaMm2;

    const bendingMomentJointNm = nowRes.mJointNm;
    const sigmaBendingJointMPa = (bendingMomentJointNm * 1000) / Math.max(1, sealModulusMm3);
    const equivalentBendingForceN = sigmaBendingJointMPa * sealAreaMm2;

    const pContactMeanMPa = (fvAtTempN - meltHydrostaticForceN) / sealAreaMm2;
    const pContactMinMPa = pContactMeanMPa - sigmaBendingJointMPa;
    const pContactMaxMPa = pContactMeanMPa + sigmaBendingJointMPa;
    const effectiveContactPressureMPa = pContactMinMPa + shrinkFitSealBonusMPa;

    // Melt viscosity + radial land thinning + collar clearance sealing factor
    const tempMeltFactor =
      input.tempSimC <= 180
        ? 1.05
        : 1.15 + 0.17 * Math.min(1.4, (input.tempSimC - 180) / 140);
    const landThinningFactor =
      remainingSealLandMm > 0.25
        ? Math.pow(nominalSealLandMm / Math.max(0.4, remainingSealLandMm), 0.35)
        : 3.2;
    // Larger radial clearance (+0.1 -> +1.0 mm) needs slightly higher face seating factor to prevent extrusion into collar
    const clearanceExtrusionPenalty =
      interferenceMm > 0
        ? 0.88
        : 1 + Math.min(0.42, radialClearancePosMm * 0.32);
    const mSealFactor = Math.min(2.9, tempMeltFactor * landThinningFactor * clearanceExtrusionPenalty);
    const requiredSealPressureMPa = meltPressureMPa * mSealFactor;

    const netAxialSealNeededMPa = Math.max(0, requiredSealPressureMPa - shrinkFitSealBonusMPa);
    const fvLiftOffReqN = Math.max(
      0,
      meltHydrostaticForceN + sealAreaMm2 * Math.max(0, sigmaBendingJointMPa - shrinkFitSealBonusMPa) - shrinkFitAxialRetentionN * 0.35
    );
    const fvSealReqN = Math.max(
      0,
      meltHydrostaticForceN + sealAreaMm2 * (sigmaBendingJointMPa + netAxialSealNeededMPa) - shrinkFitAxialRetentionN * 0.35
    );

    const fvToAssemblyTorque = (fvTargetN: number) => {
      const fvAsmNeeded = Math.max(0, (fvTargetN - deltaFvThermalN) / (eRatio * relaxFactor));
      return (fvAsmNeeded * torqueArmMm) / 1000;
    };

    const torqueLiftOffNm = fvToAssemblyTorque(fvLiftOffReqN);
    const torqueMinSealNm = fvToAssemblyTorque(fvSealReqN);
    const torqueMaxVdiNm = nutTorqueResult.torqueMaxNm;
    const canSealWithinThreadLimit =
      remainingSealLandMm > 0.35 && torqueMinSealNm <= torqueMaxVdiNm;

    const unclampedForceN = Math.max(0, fvLiftOffReqN - fvAtTempN);
    const leakGapMicrons = (unclampedForceN / axialStiffnessNPerMm) * 1000;

    // Hagen-Poiseuille laminar molten polymer leakage rate through annular/collar clearance (cm3/min)
    // Q = (W * h^3 * ΔP) / (12 * η * L_path), showing strong h^3 growth from frettage (h≈0) -> 0.1mm -> 1.0mm
    const etaPaS = input.tempSimC < 180 ? 450 : 85;
    const deltaPPa = meltPressureMPa * 1e6;
    const wCircumMm = Math.PI * ((dSealExtMm + safeDIntSeal) / 2);
    const pathLenMm = Math.max(4, remainingSealLandMm + (interferenceMm > 0 ? fitOverlapLenMm : 5));
    const computePoiseuilleCm3Min = (gapMm: number) => {
      if (gapMm <= 0.0005 || deltaPPa <= 0) return 0;
      const wM = wCircumMm * 1e-3;
      const hM = gapMm * 1e-3;
      const lM = pathLenMm * 1e-3;
      const qM3PerS = (wM * Math.pow(hM, 3) * deltaPPa) / (12 * etaPaS * lM);
      return Number((qM3PerS * 60 * 1e6).toFixed(2));
    };

    // Potential collar leakage if melt bypasses axial seal seat (depends directly on radial jeu: frettage ≈ 0, 0.1mm low, 1.0mm huge!)
    const collarPotentialGapMm =
      interferenceMm > 0
        ? Math.max(0.004, 0.018 / (1 + shrinkFitPressureMPa / 35))
        : Math.max(0.02, radialClearancePosMm * 0.48 + 0.02);
    const potentialCollarLeakCm3PerMin = computePoiseuilleCm3Min(collarPotentialGapMm);

    let activeLeakGapMm = 0;
    if (remainingSealLandMm <= 0.35) {
      activeLeakGapMm = Math.max(0.22, radialClearancePosMm * 0.65);
    } else if (effectiveContactPressureMPa <= 0) {
      const axialOpenMm = Math.max(0.015, leakGapMicrons / 1000);
      activeLeakGapMm =
        interferenceMm > 0
          ? axialOpenMm * (1 / (1 + shrinkFitPressureMPa / 50))
          : axialOpenMm + radialClearancePosMm * 0.45;
    } else if (effectiveContactPressureMPa < requiredSealPressureMPa) {
      const deficitRatio =
        (requiredSealPressureMPa - effectiveContactPressureMPa) /
        Math.max(1, requiredSealPressureMPa);
      activeLeakGapMm =
        interferenceMm > 0
          ? 0.008 * deficitRatio
          : (0.018 + radialClearancePosMm * 0.38) * Math.max(0.2, deficitRatio);
    }
    const leakFlowCm3PerMin = computePoiseuilleCm3Min(activeLeakGapMm);

    const torqueSafetyMarginPct =
      torqueMinSealNm > 0.1
        ? ((appliedTorqueNm - torqueMinSealNm) / torqueMinSealNm) * 100
        : 100;

    let leakStatus: TwoPartLeakStatus = 'sealed';
    let leakStatusLabel = interferenceMm > 0 ? 'ÉTANCHE — Fretté + Écrou validé' : 'ÉTANCHE — Joint validé';
    let leakExplanation =
      interferenceMm > 0
        ? `Frettage (${tp.radialClearanceMm.toFixed(2)} mm) ajoute +${shrinkFitSealBonusMPa.toFixed(0)} MPa de serrage radial : pression totale ${effectiveContactPressureMPa.toFixed(1)} MPa ≥ ${requiredSealPressureMPa.toFixed(1)} MPa requis.`
        : `Pression de contact minimale (${effectiveContactPressureMPa.toFixed(1)} MPa) supérieure au seuil d’étanchéité (${requiredSealPressureMPa.toFixed(1)} MPa) à ${meltPressureBar} bar.`;

    if (remainingSealLandMm <= 0.35) {
      leakStatus = 'radial_blowout';
      leakStatusLabel = `FUITE RADIALE MASSIVE (≈ ${leakFlowCm3PerMin.toFixed(1)} cm³/min)`;
      leakExplanation = `Le jeu/glissement (${effectiveSealLossMm.toFixed(2)} mm) consomme quasi toute la portée (${nominalSealLandMm.toFixed(2)} mm) : fort débit Poiseuille (∝ j³).`;
    } else if (effectiveContactPressureMPa <= 0) {
      leakStatus = 'leak';
      leakStatusLabel = `FUITE FRANCHE (≈ ${leakFlowCm3PerMin.toFixed(1)} cm³/min · ${leakGapMicrons.toFixed(1)} µm)`;
      leakExplanation = `Décollement au plan de joint sous ${meltPressureBar} bar + flexion : passez le serrage au-dessus de ${torqueMinSealNm.toFixed(0)} N·m ou réduisez le jeu radial.`;
    } else if (effectiveContactPressureMPa < requiredSealPressureMPa) {
      leakStatus = 'seepage';
      leakStatusLabel = `SUINTEMENT PLASTIQUE (≈ ${leakFlowCm3PerMin.toFixed(2)} cm³/min)`;
      leakExplanation = `Pression effective (${effectiveContactPressureMPa.toFixed(1)} MPa) insuffisante face à ${meltPressureBar} bar (seuil ${requiredSealPressureMPa.toFixed(1)} MPa → serrer ≥ ${torqueMinSealNm.toFixed(0)} N·m).`;
    } else if (appliedTorqueNm > torqueMaxVdiNm) {
      leakStatus = 'overtorque';
      leakStatusLabel = 'SUR-SERRAGE (Filetage écrou dépassé)';
      leakExplanation = `Couple appliqué (${appliedTorqueNm.toFixed(0)} N·m) supérieur à la limite VDI 2230 de l’écrou à ${input.tempSimC} °C (${torqueMaxVdiNm.toFixed(0)} N·m) : risque de grippage / rupture filets.`;
    } else if (effectiveContactPressureMPa < requiredSealPressureMPa * 1.15) {
      leakStatus = 'tight_margin';
      leakStatusLabel = 'ÉTANCHE — Marge serrage serrée';
      leakExplanation = `Étanchéité assurée mais marge < 15 % (${effectiveContactPressureMPa.toFixed(1)} vs ${requiredSealPressureMPa.toFixed(1)} MPa requis).`;
    }

    leakAnalysis = {
      appliedTorqueNm,
      meltPressureBar,
      meltPressureMPa,
      dSealExtMm,
      sealAreaMm2,
      sealModulusMm3,
      nominalSealLandMm,
      remainingSealLandMm,
      radialSlipMm,
      radialClearanceInputMm: tp.radialClearanceMm,
      isFretted,
      interferenceMm,
      shrinkFitPressureMPa,
      shrinkFitSealBonusMPa,
      shrinkFitAxialRetentionN,
      frettingPlasticWarning,
      effectiveContactPressureMPa,
      leakFlowCm3PerMin,
      potentialCollarLeakCm3PerMin,
      torqueArmMm,
      fvAssemblyN,
      deltaFvThermalN,
      fvAtTempN,
      meltHydrostaticForceN,
      bendingMomentJointNm,
      sigmaBendingJointMPa,
      equivalentBendingForceN,
      pContactMeanMPa,
      pContactMinMPa,
      pContactMaxMPa,
      requiredSealPressureMPa,
      mSealFactor,
      torqueLiftOffNm,
      torqueMinSealNm,
      torqueMaxVdiNm,
      canSealWithinThreadLimit,
      torqueSafetyMarginPct,
      leakGapMicrons,
      leakStatus,
      leakStatusLabel,
      leakExplanation,
    };
  }

  // Build exact beam deflection & stress profile along y in [0, Z]
  const steps = 40;
  const profile: LzBeamProfilePoint[] = [];
  const eLowerMPa = nowRes.eLowerGPa * 1000;
  const eUpperMPa = nowRes.eUpperGPa * 1000;
  const sign = effectiveDeltaMm >= 0 ? 1 : -1;
  let theta = 0;
  let vRel = 0;
  let prevCurvature = 0;
  let prevTheta = 0;
  let headAngleRad = 0;

  for (let i = 0; i <= steps; i++) {
    const y = (Z * i) / steps;
    const inTaperZone = y > hBody;
    const inUpperZone = isTwoPart && y >= splitHeightMm && !inTaperZone;

    let localDiameter = dExtLower;
    let localEMPa = eLowerMPa;
    let localDIntTarget = dInt;
    if (inTaperZone) {
      const fracInTaper = Math.min(1, (y - hBody) / taperHeightMm);
      localDiameter = dExtUpper - fracInTaper * (dExtUpper - dContact);
      localDIntTarget = dInt - fracInTaper * (dInt - tipBore);
      localEMPa = eUpperMPa;
    } else if (inUpperZone) {
      localDiameter = dExtUpper;
      localEMPa = eUpperMPa;
    }

    const localDInt = Math.min(localDIntTarget, localDiameter - 0.8);
    const iLocal = (Math.PI / 64) * (Math.pow(localDiameter, 4) - Math.pow(localDInt, 4));
    const wLocal = iLocal / (localDiameter / 2);

    const mSignedNmm = -sign * nowRes.forceN * (Z - y - nowRes.mHeadPerF);
    const curvature = mSignedNmm / (localEMPa * iLocal);
    const stressMPa = Math.abs(mSignedNmm) / wLocal;

    if (i > 0) {
      const dy = Z / steps;
      const newTheta = theta + 0.5 * (prevCurvature + curvature) * dy;
      vRel += 0.5 * (prevTheta + newTheta) * dy;
      theta = newTheta;
    }
    prevCurvature = curvature;
    prevTheta = theta;

    if (i === steps) {
      headAngleRad = theta;
    }

    profile.push({
      yMm: y,
      yNorm: y / Z,
      deflectionMm: effectiveDeltaMm + vRel,
      stressMPa,
      inTaperZone,
    });
  }

  const endResidual = profile[profile.length - 1]?.deflectionMm ?? 0;
  for (const pt of profile) {
    pt.deflectionMm -= endResidual * pt.yNorm * pt.yNorm;
  }

  const headAngleDeg = (Math.abs(headAngleRad) * 180) / Math.PI;
  const utilizationPct = sigmaAdmMPa > 0 ? (nowRes.sigMax / sigmaAdmMPa) * 100 : 999;
  const actualSafetyFactor = nowRes.sigMax > 0.01 ? rp02NozzleAtTemp / nowRes.sigMax : 99;

  const hasLeakFailure =
    leakAnalysis &&
    (leakAnalysis.leakStatus === 'leak' ||
      leakAnalysis.leakStatus === 'seepage' ||
      leakAnalysis.leakStatus === 'radial_blowout' ||
      leakAnalysis.leakStatus === 'overtorque');

  let status: LzBendingResult['status'] = 'conforme';
  let statusLabel = '● Conforme';
  if (invalidGeometry || lzStatus === 'impossible' || nowRes.sigMax > sigmaAdmMPa || hasLeakFailure) {
    status = 'non_conforme';
    if (invalidGeometry) {
      statusLabel = '✖ Géométrie Ø invalide';
    } else if (leakAnalysis?.leakStatus === 'leak' || leakAnalysis?.leakStatus === 'seepage') {
      statusLabel = '✖ Fuite plastique joint';
    } else if (leakAnalysis?.leakStatus === 'radial_blowout') {
      statusLabel = '✖ Jeu ≥ portée joint';
    } else if (leakAnalysis?.leakStatus === 'overtorque') {
      statusLabel = '✖ Sur-serrage écrou';
    } else if (lzStatus === 'impossible') {
      statusLabel = '✖ L/Z ≥ 3 (Passer 2 parties)';
    } else {
      statusLabel = '✖ Dépassement σ_adm';
    }
  } else if (
    utilizationPct > 85 ||
    (!isTwoPart && lzRatio > 2.6) ||
    leakAnalysis?.leakStatus === 'tight_margin'
  ) {
    status = 'limite';
    statusLabel =
      leakAnalysis?.leakStatus === 'tight_margin'
        ? '▲ Marge étanchéité juste'
        : '▲ Marge réduite';
  }

  return {
    lzRatio,
    lzStatus,
    lzStatusLabel,
    lzExplanation,
    invalidGeometry,
    geometryWarning,
    alphaManifoldMicroPerK,
    effectiveAsmTempC,
    deltaBaseMm,
    effectiveDeltaMm,
    slipAtJointMm,
    deltaColdMm,
    deltaHotMm,
    competitorHotDeltaMm,
    dExtLowerMm: dExtLower,
    dExtUpperMm: dExtUpper,
    tipBoreDiamMm: tipBore,
    splitYNorm,
    splitHeightMm,
    iBodyMm4,
    iUpperMm4,
    iTaperAvgMm4,
    iContactMm4,
    iEquivalentMm4,
    stiffnessNPerMm: nowRes.stiffnessNPerMm,
    eNozzleGPa: nowRes.eLowerGPa,
    rp02NozzleAtTemp,
    sigmaAdmMPa,
    lateralForceN: nowRes.forceN,
    momentBaseNm: nowRes.mBaseNm,
    momentTaperNm: nowRes.mTaperNm,
    momentHeadNm: nowRes.mHeadNm,
    sigmaBaseMPa: nowRes.sigBase,
    sigmaTaperMPa: nowRes.sigTaper,
    sigmaHeadMPa: nowRes.sigHead,
    sigmaMaxMPa: nowRes.sigMax,
    criticalLocation: nowRes.criticalLocation,
    contactBearingPressureMPa,
    headAngleDeg,
    utilizationPct,
    actualSafetyFactor,
    hotrunnerPeakStressMPa,
    competitorHotStressMPa,
    stressReductionPct,
    clearanceMm: isTwoPart ? rawClearanceMm : 0,
    clearanceUsedPct,
    clearanceRemainingMm,
    recommendedMinClearanceMm,
    nutTorqueResult,
    leakAnalysis,
    status,
    statusLabel,
    profile,
  };
}

export function evaluateTwoPartClearanceSweep(
  baseInput: LzBendingInput
): ClearanceSweepPoint[] {
  if (!baseInput.twoPart) return [];
  const points: { mm: number; label: string; regime: ClearanceSweepPoint['regime'] }[] = [
    { mm: -0.5, label: '-0,50 mm (Frettage fort)', regime: 'frettage' },
    { mm: -0.2, label: '-0,20 mm (Frettage)', regime: 'frettage' },
    { mm: -0.05, label: '-0,05 mm (Serré élast.)', regime: 'serre_leger' },
    { mm: 0.0, label: '0,00 mm (Ajusté H7/h6)', regime: 'jeu_fin' },
    { mm: 0.1, label: '+0,10 mm (Jeu fin)', regime: 'jeu_fin' },
    { mm: 0.35, label: '+0,35 mm (Jeu moyen)', regime: 'jeu_moyen' },
    { mm: 0.6, label: '+0,60 mm (Jeu libre)', regime: 'jeu_large' },
    { mm: 1.0, label: '+1,00 mm (Jeu très large)', regime: 'jeu_large' },
  ];

  return points.map((pt) => {
    const res = evaluateLzBending({
      ...baseInput,
      architecture: 'two_part',
      twoPart: {
        ...baseInput.twoPart!,
        radialClearanceMm: pt.mm,
      },
    });
    const la = res.leakAnalysis!;
    return {
      clearanceMm: pt.mm,
      label: pt.label,
      regime: pt.regime,
      leakFlowCm3PerMin: la.leakFlowCm3PerMin,
      potentialLeakCm3PerMin: la.potentialCollarLeakCm3PerMin,
      effectiveSealPressureMPa: la.effectiveContactPressureMPa,
      requiredSealPressureMPa: la.requiredSealPressureMPa,
      torqueMinSealNm: la.torqueMinSealNm,
      sigmaMaxMPa: res.sigmaMaxMPa,
      remainingSealLandMm: la.remainingSealLandMm,
      leakStatus: la.leakStatus,
      leakStatusLabel: la.leakStatusLabel,
    };
  });
}


