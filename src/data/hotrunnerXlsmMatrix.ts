import type { EnergyKey, NozzleClass, NozzleLetter, RegulationKey, ViscosityLevel } from '../types/app';
import { determineNozzleAndClass } from './interactiveProductData';

export type XlsmSystemCode = 'OPTIMAX' | 'COOLFLOW' | 'MODULFLOW' | 'CANALFLOW';
export type StepflowVariant = 'OPTIMAX' | 'MODULFLOW' | 'OPTIMAX COMPACT' | 'OPTIMAX SHIFTED';
export type FlowDriverChoice = 'NC' | 'YES' | 'NO';

export interface XlsmSpecLookup {
  found: boolean;
  lookupKey: string;
  systemCode: XlsmSystemCode;
  nozzleClass: NozzleClass;
  nozzleLetter: NozzleLetter;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  cutOutNumber: string;
  nozzleBodyDiam: string;
  nozzlesStdDiam: string;
  manifoldStdDiam: string;
  stdGatesDiam: string;
  colorexGates: string;
  flowDriverPossibility: string;
  progressiveGate: string;
  nozzleTipDiam: string;
  nozzleHousingDiam: string;
  needleDiam: string;
  nozzleTipOverlength: string;
  needleOverlength: string;
  ndNonEmerging: string;
  pressure: string;
  minCentreDistance: string;
  manifoldThickness: string;
  manifoldHousing: string;
  totalPlateThickness: string;
  cylinderThickness: string;
  flowRateLowCm3s: string;
  flowRateHighCm3s: string;
  maxShotLowCm3: string;
  maxShotHighCm3: string;
}

export const NOZZLE_BODY_DIAMETER: Record<'A' | 'B' | 'C' | 'D', string> = {
  A: 'Ø42 mm',
  B: 'Ø37 mm',
  C: 'Ø27 mm',
  D: 'Ø20-23 mm',
};

export const RATE_TABLE_FLOW: Record<
  'A' | 'B' | 'C' | 'D',
  { lowFlow: string; highFlow: string; lowMaxVol: string; highMaxVol: string }
> = {
  A: { lowFlow: '1000 – 1200 cm³/s', highFlow: '500 – 600 cm³/s', lowMaxVol: '2500 cm³', highMaxVol: '1250 cm³' },
  B: { lowFlow: '600 – 750 cm³/s', highFlow: '300 – 375 cm³/s', lowMaxVol: '1500 cm³', highMaxVol: '750 cm³' },
  C: { lowFlow: '200 – 300 cm³/s', highFlow: '100 – 150 cm³/s', lowMaxVol: '400 cm³', highMaxVol: '200 cm³' },
  D: { lowFlow: '100 – 150 cm³/s', highFlow: '50 – 75 cm³/s', lowMaxVol: '200 cm³', highMaxVol: '100 cm³' },
};

export const STEPFLOW_VARIANTS: {
  id: StepflowVariant;
  baseThickness: string;
  withFdThickness?: string;
}[] = [
  { id: 'OPTIMAX', baseThickness: '250 mm' },
  { id: 'MODULFLOW', baseThickness: '280 mm', withFdThickness: '300 mm' },
  { id: 'OPTIMAX COMPACT', baseThickness: '210 mm' },
  { id: 'OPTIMAX SHIFTED', baseThickness: '132 mm' },
];

export function mapEnergyToExcel(energyKey: EnergyKey): 'Pneumatic' | 'Hydraulic High Pressure' | 'Hydraulic Low Pressure' | 'NO' {
  switch (energyKey) {
    case 'hydraulic_hp':
      return 'Hydraulic High Pressure';
    case 'hydraulic_lp':
      return 'Hydraulic Low Pressure';
    case 'pneumatic':
      return 'Pneumatic';
    case 'no_energy':
    default:
      return 'NO';
  }
}

export function mapRegulationToExcel(regKey: RegulationKey): 'MONOZONE' | 'MULTIZONE' {
  return regKey === 'multizone' ? 'MULTIZONE' : 'MONOZONE';
}

/**
 * RateTable!B17:W21 — Lateral Nozzle & Bi-Material (non-MODULFLOW)
 * Uses Class 1 only (C instead of D for small volumes).
 */
export function determineLateralOrNonModulflowNozzle(
  volumeCm3PerPt: number,
  viscosity: ViscosityLevel
): { letter: NozzleLetter; cls: NozzleClass; minBound: number; maxBound: number } {
  if (!Number.isFinite(volumeCm3PerPt) || volumeCm3PerPt <= 0) {
    return { letter: '!!', cls: '!!', minBound: 10, maxBound: viscosity === 'LOW' ? 2499 : 1249 };
  }
  if (viscosity === 'LOW') {
    if (volumeCm3PerPt < 10 || volumeCm3PerPt >= 2500) {
      return { letter: '!!', cls: '!!', minBound: 10, maxBound: 2499 };
    }
    if (volumeCm3PerPt <= 399) return { letter: 'C', cls: '1', minBound: 10, maxBound: 2499 };
    if (volumeCm3PerPt <= 1499) return { letter: 'B', cls: '1', minBound: 10, maxBound: 2499 };
    return { letter: 'A', cls: '1', minBound: 10, maxBound: 2499 };
  }
  // HIGH viscosity
  if (volumeCm3PerPt < 10 || volumeCm3PerPt >= 1250) {
    return { letter: '!!', cls: '!!', minBound: 10, maxBound: 1249 };
  }
  if (volumeCm3PerPt <= 199) return { letter: 'C', cls: '1', minBound: 10, maxBound: 1249 };
  if (volumeCm3PerPt <= 749) return { letter: 'B', cls: '1', minBound: 10, maxBound: 1249 };
  return { letter: 'A', cls: '1', minBound: 10, maxBound: 1249 };
}

/**
 * Calc sheet — Angle client solver for Lateral Nozzle
 */
export function evaluateClientAngle(
  angleDeg: number | null,
  tipFamily: 'EASYTIP' | 'TECHTIP' | null
): { proposition: string; tone: 'ok' | 'special' | 'error' | 'neutral' } {
  if (angleDeg === null || !Number.isFinite(angleDeg) || !tipFamily) {
    return { proposition: 'NC', tone: 'neutral' };
  }
  if (angleDeg < 0) {
    return { proposition: 'Angle invalide (< 0°)', tone: 'error' };
  }
  if (tipFamily === 'EASYTIP') {
    if (angleDeg <= 24.99) return { proposition: 'Straight Nozzle', tone: 'ok' };
    if (angleDeg <= 52.99) return { proposition: '45°', tone: 'ok' };
    if (angleDeg <= 79.99) return { proposition: '60°', tone: 'ok' };
    if (angleDeg <= 110) return { proposition: '90°', tone: 'ok' };
    return { proposition: 'Not Possible (> 110°)', tone: 'error' };
  }
  // TECHTIP
  if (angleDeg <= 10) return { proposition: 'Straight Nozzle', tone: 'ok' };
  if (angleDeg <= 34.99) return { proposition: 'Special (10°–35°)', tone: 'special' };
  if (angleDeg <= 52.49) return { proposition: '45°', tone: 'ok' };
  if (angleDeg <= 70) return { proposition: '60°', tone: 'ok' };
  if (angleDeg <= 79.99) return { proposition: 'Special (70°–80°)', tone: 'special' };
  if (angleDeg <= 100) return { proposition: '90°', tone: 'ok' };
  return { proposition: 'Not Possible (> 100°)', tone: 'error' };
}

/**
 * PLATES sheet lookup
 */
export function lookupPlatesSpec(
  systemCode: XlsmSystemCode,
  nozzleClass: NozzleClass,
  energyKey: EnergyKey,
  flowDriverWish: FlowDriverChoice,
  stepflowVariant?: StepflowVariant
): {
  manifoldThickness: string;
  manifoldHousing: string;
  totalPlateThickness: string;
  cylinderThickness: string;
} {
  if (nozzleClass === '!!') {
    return {
      manifoldThickness: '-',
      manifoldHousing: '-',
      totalPlateThickness: '-',
      cylinderThickness: '-',
    };
  }

  const manifoldThickness = nozzleClass === '1' ? '52 mm' : '34 mm';
  const manifoldHousing = nozzleClass === '1' ? '70 mm' : '52 mm';

  const withFd = flowDriverWish === 'YES';

  let cylinderThickness = '-';
  let totalPlateFromPlates = '-';

  if (energyKey === 'no_energy') {
    cylinderThickness = '-';
    totalPlateFromPlates = systemCode === 'OPTIMAX' ? '125 mm' : manifoldHousing;
  } else if (nozzleClass === '1') {
    cylinderThickness = withFd ? '80 mm' : '70 mm';
    totalPlateFromPlates = withFd ? '150 mm' : '140 mm';
  } else {
    // Class 2
    if (energyKey === 'hydraulic_hp') {
      cylinderThickness = withFd ? '63 mm' : '53 mm';
      totalPlateFromPlates = withFd ? '115 mm' : '105 mm';
    } else if (energyKey === 'hydraulic_lp') {
      cylinderThickness = withFd ? '78 mm' : '68 mm';
      totalPlateFromPlates = withFd ? '130 mm' : '120 mm';
    } else {
      cylinderThickness = withFd ? '81 mm' : '71 mm';
      totalPlateFromPlates = withFd ? '133 mm' : '123 mm';
    }
  }

  if (stepflowVariant) {
    const sf = STEPFLOW_VARIANTS.find((v) => v.id === stepflowVariant);
    if (sf) {
      totalPlateFromPlates =
        sf.id === 'MODULFLOW' && withFd && sf.withFdThickness
          ? sf.withFdThickness
          : sf.baseThickness;
    }
  } else if (systemCode === 'OPTIMAX') {
    totalPlateFromPlates = '125 mm';
  }

  return {
    manifoldThickness,
    manifoldHousing,
    totalPlateThickness: totalPlateFromPlates,
    cylinderThickness,
  };
}

function getCutOutNumber(
  systemCode: XlsmSystemCode,
  cls: '1' | '2',
  energy: 'Pneumatic' | 'Hydraulic High Pressure' | 'Hydraulic Low Pressure' | 'NO',
  tip: 'EASYTIP' | 'TECHTIP',
  nozzle: 'A' | 'B' | 'C',
  reg: 'MONOZONE' | 'MULTIZONE'
): string {
  const regOffset = reg === 'MULTIZONE' ? 1 : 0;

  if (systemCode === 'OPTIMAX' && cls === '1' && energy !== 'NO') {
    const engBase = energy === 'Pneumatic' ? 0 : energy === 'Hydraulic High Pressure' ? 12 : 24;
    const tipBase = tip === 'EASYTIP' ? 0 : 6;
    const nozBase = nozzle === 'A' ? 1 : nozzle === 'B' ? 3 : 5;
    return String(engBase + tipBase + nozBase + regOffset);
  }

  if (systemCode === 'COOLFLOW') {
    return 'Not available';
  }

  if (systemCode === 'MODULFLOW' && cls === '1' && energy !== 'NO') {
    if (energy === 'Pneumatic') {
      if (nozzle === 'B') {
        return String((tip === 'EASYTIP' ? 39 : 43) + regOffset);
      }
      return 'Not available';
    }
    const engBase = energy === 'Hydraulic High Pressure' ? 47 : 57;
    if (nozzle === 'A') return String(engBase + regOffset);
    if (tip === 'EASYTIP') {
      return String(engBase + (nozzle === 'B' ? 2 : 4) + regOffset);
    }
    return String(engBase + (nozzle === 'B' ? 6 : 8) + regOffset);
  }

  if (systemCode === 'MODULFLOW' && cls === '2' && nozzle === 'C' && energy !== 'NO') {
    const engBase =
      energy === 'Pneumatic' ? 67 : energy === 'Hydraulic High Pressure' ? 71 : 75;
    const tipBase = tip === 'EASYTIP' ? 0 : 2;
    return String(engBase + tipBase + regOffset);
  }

  if (systemCode === 'CANALFLOW' && cls === '1' && energy === 'NO' && tip === 'TECHTIP') {
    const nozBase = nozzle === 'A' ? 79 : nozzle === 'B' ? 81 : 83;
    return String(nozBase + regOffset);
  }

  return 'Not available';
}

/**
 * Full lookup reproducing Table!$B$1:$DW$16 + PLATES + Choix + RateTable
 */
export function lookupXlsmTechnicalSpec(params: {
  systemCode: XlsmSystemCode;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  unitVolume: number;
  viscosity: ViscosityLevel;
  energyKey: EnergyKey;
  regulationKey: RegulationKey;
  flowDriverWish?: FlowDriverChoice;
  stepflowVariant?: StepflowVariant;
  forceClassOne?: boolean;
  nozzleOverride?: { letter: NozzleLetter; cls: NozzleClass };
}): XlsmSpecLookup {
  const {
    systemCode,
    tipFamily,
    unitVolume,
    viscosity,
    energyKey,
    regulationKey,
    flowDriverWish = 'NC',
    stepflowVariant,
    forceClassOne = false,
    nozzleOverride,
  } = params;

  const effTip: 'EASYTIP' | 'TECHTIP' = systemCode === 'CANALFLOW' ? 'TECHTIP' : tipFamily;
  const effEnergyKey: EnergyKey = systemCode === 'CANALFLOW' ? 'no_energy' : energyKey;

  const baseSizing = nozzleOverride
    ? nozzleOverride
    : forceClassOne
    ? determineLateralOrNonModulflowNozzle(unitVolume, viscosity)
    : determineNozzleAndClass(unitVolume, viscosity);

  // OPTIMAX / COOLFLOW / CANALFLOW operate in Class 1 in the workbook
  const effClass: NozzleClass =
    baseSizing.cls === '!!'
      ? '!!'
      : systemCode === 'MODULFLOW'
      ? baseSizing.cls
      : '1';

  const nozzleLetter = baseSizing.letter;
  const energyExcel = mapEnergyToExcel(effEnergyKey);
  const regExcel = mapRegulationToExcel(regulationKey);
  const lookupKey = `${systemCode}${effClass}${energyExcel}${effTip}${nozzleLetter}${regExcel}`;

  const plates = lookupPlatesSpec(
    systemCode,
    effClass,
    effEnergyKey,
    flowDriverWish,
    stepflowVariant
  );

  const flowInfo =
    nozzleLetter !== '!!'
      ? RATE_TABLE_FLOW[nozzleLetter]
      : { lowFlow: '-', highFlow: '-', lowMaxVol: '-', highMaxVol: '-' };

  const bodyDiam = nozzleLetter !== '!!' ? NOZZLE_BODY_DIAMETER[nozzleLetter] : '-';

  // Out of bounds or Nozzle D (not in Table!$B$1:$DW$16)
  if (nozzleLetter === '!!' || effClass === '!!') {
    return {
      found: false,
      lookupKey,
      systemCode,
      nozzleClass: effClass,
      nozzleLetter,
      tipFamily: effTip,
      cutOutNumber: 'Hors plage',
      nozzleBodyDiam: '-',
      nozzlesStdDiam: '-',
      manifoldStdDiam: '-',
      stdGatesDiam: '-',
      colorexGates: 'NO',
      flowDriverPossibility: 'NOT Possible',
      progressiveGate: '-',
      nozzleTipDiam: '-',
      nozzleHousingDiam: '-',
      needleDiam: '-',
      nozzleTipOverlength: '-',
      needleOverlength: '-',
      ndNonEmerging: '-',
      pressure: '-',
      minCentreDistance: '-',
      ...plates,
      flowRateLowCm3s: flowInfo.lowFlow,
      flowRateHighCm3s: flowInfo.highFlow,
      maxShotLowCm3: flowInfo.lowMaxVol,
      maxShotHighCm3: flowInfo.highMaxVol,
    };
  }

  if (nozzleLetter === 'D') {
    const pressure =
      energyExcel === 'Pneumatic'
        ? '8 bars'
        : energyExcel === 'Hydraulic High Pressure'
        ? '100 bars'
        : energyExcel === 'Hydraulic Low Pressure'
        ? '50 bars'
        : '-';
    return {
      found: true,
      lookupKey,
      systemCode,
      nozzleClass: effClass,
      nozzleLetter,
      tipFamily: effTip,
      cutOutNumber: 'Standard Série D',
      nozzleBodyDiam: bodyDiam,
      nozzlesStdDiam: '6 – 8',
      manifoldStdDiam: '8 – 10',
      stdGatesDiam: '1.2 – 2.0',
      colorexGates: 'NO',
      flowDriverPossibility: 'NOT Possible',
      progressiveGate: '-',
      nozzleTipDiam: 'Ø 11 mm',
      nozzleHousingDiam: regExcel === 'MULTIZONE' ? 'Ø 32 mm' : 'Ø 26 mm',
      needleDiam: effEnergyKey === 'no_energy' ? '-' : 'Ø 4 mm',
      nozzleTipOverlength: '3.5 mm',
      needleOverlength: '4 mm',
      ndNonEmerging: 'Ø 1.5 & 2 mm',
      pressure,
      minCentreDistance: systemCode === 'OPTIMAX' ? '50 mm' : '65 mm',
      ...plates,
      flowRateLowCm3s: flowInfo.lowFlow,
      flowRateHighCm3s: flowInfo.highFlow,
      maxShotLowCm3: flowInfo.lowMaxVol,
      maxShotHighCm3: flowInfo.highMaxVol,
    };
  }

  const cutOutNumber = getCutOutNumber(
    systemCode,
    effClass,
    energyExcel,
    effTip,
    nozzleLetter,
    regExcel
  );

  // CANALFLOW special branch (DR..DW)
  if (systemCode === 'CANALFLOW') {
    if (nozzleLetter === 'A') {
      return {
        found: true,
        lookupKey,
        systemCode,
        nozzleClass: '1',
        nozzleLetter,
        tipFamily: 'TECHTIP',
        cutOutNumber,
        nozzleBodyDiam: bodyDiam,
        nozzlesStdDiam: '-',
        manifoldStdDiam: '-',
        stdGatesDiam: '-',
        colorexGates: '-',
        flowDriverPossibility: '-',
        progressiveGate: '-',
        nozzleTipDiam: '-',
        nozzleHousingDiam: '-',
        needleDiam: '-',
        nozzleTipOverlength: '-',
        needleOverlength: '-',
        ndNonEmerging: '-',
        pressure: '-',
        minCentreDistance: '-',
        ...plates,
        flowRateLowCm3s: flowInfo.lowFlow,
        flowRateHighCm3s: flowInfo.highFlow,
        maxShotLowCm3: flowInfo.lowMaxVol,
        maxShotHighCm3: flowInfo.highMaxVol,
      };
    }
    const isB = nozzleLetter === 'B';
    return {
      found: true,
      lookupKey,
      systemCode,
      nozzleClass: '1',
      nozzleLetter,
      tipFamily: 'TECHTIP',
      cutOutNumber,
      nozzleBodyDiam: bodyDiam,
      nozzlesStdDiam: isB ? '16-18-21' : '10-12-14',
      manifoldStdDiam: isB ? '16-18-20' : '10-12-14',
      stdGatesDiam: isB ? '4 - 5 - 6' : '2 - 3 - 4',
      colorexGates: '-',
      flowDriverPossibility: '-',
      progressiveGate: '-',
      nozzleTipDiam: isB ? 'Ø 22 mm' : 'Ø 15 mm',
      nozzleHousingDiam: isB
        ? regExcel === 'MULTIZONE'
          ? 'Ø 57 mm'
          : 'Ø 47 mm'
        : regExcel === 'MULTIZONE'
        ? 'Ø 47 mm'
        : 'Ø 36 mm',
      needleDiam: '-',
      nozzleTipOverlength: '-',
      needleOverlength: '-',
      ndNonEmerging: '-',
      pressure: '-',
      minCentreDistance: '-',
      ...plates,
      flowRateLowCm3s: flowInfo.lowFlow,
      flowRateHighCm3s: flowInfo.highFlow,
      maxShotLowCm3: flowInfo.lowMaxVol,
      maxShotHighCm3: flowInfo.highMaxVol,
    };
  }

  // Empty energy ('NO') on Valve Gate systems (OPTIMAX / COOLFLOW / MODULFLOW)
  if (energyExcel === 'NO') {
    return {
      found: false,
      lookupKey,
      systemCode,
      nozzleClass: effClass,
      nozzleLetter,
      tipFamily: effTip,
      cutOutNumber: 'Buse ouverte (Sans obturation)',
      nozzleBodyDiam: bodyDiam,
      nozzlesStdDiam: nozzleLetter === 'A' ? '22-24' : nozzleLetter === 'B' ? '16-18-21' : '10-12-14',
      manifoldStdDiam: nozzleLetter === 'A' ? '20-22' : nozzleLetter === 'B' ? '16-18-20' : '10-12-14',
      stdGatesDiam: nozzleLetter === 'A' ? '7.9' : nozzleLetter === 'B' ? '4 - 5 - 5.9' : '2 - 3 - 3.9',
      colorexGates: '-',
      flowDriverPossibility: 'NO',
      progressiveGate: '-',
      nozzleTipDiam: nozzleLetter === 'A' ? 'Ø 28 mm' : nozzleLetter === 'B' ? 'Ø 22 mm' : 'Ø 15 mm',
      nozzleHousingDiam:
        nozzleLetter === 'A'
          ? regExcel === 'MULTIZONE'
            ? 'Ø 69 mm'
            : 'Ø 51 mm'
          : nozzleLetter === 'B'
          ? regExcel === 'MULTIZONE'
            ? 'Ø 57 mm'
            : 'Ø 47 mm'
          : regExcel === 'MULTIZONE'
          ? 'Ø 47 mm'
          : 'Ø 36 mm',
      needleDiam: '-',
      nozzleTipOverlength: nozzleLetter === 'C' ? '5 mm' : '10 mm',
      needleOverlength: '-',
      ndNonEmerging: '-',
      pressure: 'Sans énergie',
      minCentreDistance: systemCode === 'OPTIMAX' ? (nozzleLetter === 'A' ? '74 mm' : '60 mm') : '-',
      ...plates,
      flowRateLowCm3s: flowInfo.lowFlow,
      flowRateHighCm3s: flowInfo.highFlow,
      maxShotLowCm3: flowInfo.lowMaxVol,
      maxShotHighCm3: flowInfo.highMaxVol,
    };
  }

  // Standard Valve Gate table values (OPTIMAX1, COOLFLOW1, MODULFLOW1, MODULFLOW2)
  const isClass2 = systemCode === 'MODULFLOW' && effClass === '2' && nozzleLetter === 'C';

  const nozzlesStdDiam = isClass2
    ? '8-10-12-14'
    : nozzleLetter === 'A'
    ? '22-24'
    : nozzleLetter === 'B'
    ? '16-18-21'
    : '10-12-14';

  const manifoldStdDiam = isClass2
    ? '10-12-14'
    : nozzleLetter === 'A'
    ? '20-22'
    : nozzleLetter === 'B'
    ? '16-18-20'
    : '10-12-14';

  const stdGatesDiam =
    nozzleLetter === 'A' ? '7.9' : nozzleLetter === 'B' ? '4 - 5 - 5.9' : '2 - 3 - 3.9';

  let colorexGates = 'NO';
  if (nozzleLetter === 'B' && !(systemCode === 'MODULFLOW' && energyExcel === 'Pneumatic')) {
    colorexGates = '16 - 16 / 4 - 5 - 5.9';
  } else if (nozzleLetter === 'C') {
    if (isClass2 && energyExcel === 'Pneumatic') {
      colorexGates = 'NO';
    } else if (systemCode === 'MODULFLOW' && effClass === '1' && energyExcel === 'Pneumatic') {
      colorexGates = 'NO';
    } else {
      colorexGates = '12 - 12 / 2 - 3 - 3.9';
    }
  }
  if (systemCode === 'MODULFLOW' && effClass === '1' && energyExcel === 'Pneumatic' && nozzleLetter === 'B') {
    colorexGates = 'NO';
  }

  let flowDriverPossibility = energyExcel === 'Pneumatic' ? 'NOT Possible' : 'Possible';
  if (isClass2 && energyExcel === 'Hydraulic High Pressure') {
    flowDriverPossibility = 'Contact DO';
  }
  if (systemCode === 'COOLFLOW' && energyExcel !== 'Pneumatic' && effTip === 'EASYTIP' && nozzleLetter === 'B') {
    flowDriverPossibility = 'Progressive gate = Ø4 · Easytip Aspect = Ø5.9';
  }

  const progressiveGate =
    nozzleLetter === 'B' &&
    (effTip === 'EASYTIP' ||
      (systemCode === 'OPTIMAX' && energyExcel === 'Pneumatic' && effTip === 'TECHTIP'))
      ? '16-18-21 / Gate Ø4 mm'
      : '-';

  const nozzleTipDiam =
    nozzleLetter === 'A' ? 'Ø 28 mm' : nozzleLetter === 'B' ? 'Ø 22 mm' : 'Ø 15 mm';

  const nozzleHousingDiam =
    nozzleLetter === 'A'
      ? regExcel === 'MULTIZONE'
        ? 'Ø 69 mm'
        : 'Ø 51 mm'
      : nozzleLetter === 'B'
      ? regExcel === 'MULTIZONE'
        ? 'Ø 57 mm'
        : 'Ø 47 mm'
      : regExcel === 'MULTIZONE'
      ? 'Ø 47 mm'
      : 'Ø 36 mm';

  let needleDiam = 'Ø 5.5 mm';
  if (nozzleLetter === 'A') needleDiam = 'Ø 8 mm';
  else if (nozzleLetter === 'B') needleDiam = 'Ø 6 mm';
  else if (systemCode === 'COOLFLOW') needleDiam = 'Ø 6 mm';

  let nozzleTipOverlength = '10 mm';
  if (nozzleLetter === 'C') {
    if (isClass2 || (systemCode === 'MODULFLOW' && effTip === 'TECHTIP')) {
      nozzleTipOverlength = '3.5 mm';
    } else {
      nozzleTipOverlength = '5 mm';
    }
  }

  const needleOverlength = nozzleLetter === 'C' ? '4 mm' : '3 mm';

  const ndNonEmerging =
    nozzleLetter === 'A'
      ? 'Ø7 mm (7.9 mm)'
      : nozzleLetter === 'B'
      ? 'Ø4 & 5 mm'
      : 'Ø2 & 3 mm';

  const pressure =
    energyExcel === 'Pneumatic'
      ? '8 bars'
      : energyExcel === 'Hydraulic High Pressure'
      ? '100 bars'
      : '50 bars';

  let minCentreDistance = 'x';
  if (systemCode === 'OPTIMAX') {
    minCentreDistance = nozzleLetter === 'A' ? '74 mm' : '60 mm';
  } else if (systemCode === 'COOLFLOW' || (systemCode === 'MODULFLOW' && effClass === '1')) {
    minCentreDistance =
      energyExcel === 'Hydraulic High Pressure'
        ? '100 mm'
        : energyExcel === 'Hydraulic Low Pressure'
        ? '110 mm'
        : 'x';
  } else if (isClass2) {
    minCentreDistance =
      energyExcel === 'Hydraulic High Pressure'
        ? '80 mm'
        : energyExcel === 'Hydraulic Low Pressure'
        ? '100 mm'
        : 'x';
  }

  return {
    found: true,
    lookupKey,
    systemCode,
    nozzleClass: effClass,
    nozzleLetter,
    tipFamily: effTip,
    cutOutNumber,
    nozzleBodyDiam: bodyDiam,
    nozzlesStdDiam,
    manifoldStdDiam,
    stdGatesDiam,
    colorexGates,
    flowDriverPossibility,
    progressiveGate,
    nozzleTipDiam,
    nozzleHousingDiam,
    needleDiam,
    nozzleTipOverlength,
    needleOverlength,
    ndNonEmerging,
    pressure,
    minCentreDistance,
    ...plates,
    flowRateLowCm3s: flowInfo.lowFlow,
    flowRateHighCm3s: flowInfo.highFlow,
    maxShotLowCm3: flowInfo.lowMaxVol,
    maxShotHighCm3: flowInfo.highMaxVol,
  };
}
