export type RheoPolymerId =
  | 'pp'
  | 'pp_epdm'
  | 'abs'
  | 'pc_abs'
  | 'pc'
  | 'pa66'
  | 'pa66_gf30'
  | 'pom'
  | 'peek';

export type RheoGeometryId = 'plaque' | 'bumper' | 'housing' | 'frame' | 'dogbone';

export type RheoResultMap =
  | 'fill_time'
  | 'pressure'
  | 'temperature'
  | 'shear_rate'
  | 'weld_air'
  | 'freeze_sink';

export type RheoGateMode = 'simultaneous' | 'sequential';

export interface RheoPolymerSpec {
  id: RheoPolymerId;
  name: string;
  family: string;
  application: string;
  /** Default / min / max melt temperature (°C) */
  tMeltDefault: number;
  tMeltMin: number;
  tMeltMax: number;
  /** Default / min / max mold temperature (°C) */
  tMoldDefault: number;
  tMoldMin: number;
  tMoldMax: number;
  /** No-flow / freeze transition temperature (°C) */
  tFreeze: number;
  /** Thermal degradation / burning threshold (°C) */
  tDegrad: number;
  /** Max recommended wall shear rate (1/s) */
  maxShearRate: number;
  /** Melt density (g/cm³) */
  meltDensity: number;
  /** Solid density (g/cm³) */
  solidDensity: number;
  /** Thermal diffusivity (mm²/s) */
  alphaMm2s: number;
  /** Cross / Carreau-Yasuda reference parameters */
  eta0Ref: number; // Zero-shear viscosity at tMeltDefault (Pa·s)
  tauStar: number; // Critical shear stress (Pa)
  powerLawN: number; // Pseudoplastic index (0 < n < 1)
  tempSensitivity: number; // Arrhenius sensitivity factor (1/°C)
  /** Typical linear shrinkage (%) */
  shrinkagePct: number;
  /** Indicative MFI (g/10 min) */
  mfiLabel: string;
  /** Recommended HotRunner tip family */
  tipFamily: 'EASYTIP' | 'TECHTIP';
  accentHex: string;
  maxLE: number; // Typical max L/e flow ratio
}

export const RHEO_POLYMERS: Record<RheoPolymerId, RheoPolymerSpec> = {
  pp: {
    id: 'pp',
    name: 'PP (Homopolymère)',
    family: 'Semi-cristallin',
    application: 'Bouchons, bacs, pièces techniques fluides',
    tMeltDefault: 225,
    tMeltMin: 195,
    tMeltMax: 265,
    tMoldDefault: 40,
    tMoldMin: 20,
    tMoldMax: 65,
    tFreeze: 145,
    tDegrad: 295,
    maxShearRate: 100000,
    meltDensity: 0.77,
    solidDensity: 0.91,
    alphaMm2s: 0.095,
    eta0Ref: 680,
    tauStar: 22000,
    powerLawN: 0.34,
    tempSensitivity: 0.011,
    shrinkagePct: 1.6,
    mfiLabel: '25 g/10 min',
    tipFamily: 'EASYTIP',
    accentHex: '#0ea5e9',
    maxLE: 260,
  },
  pp_epdm: {
    id: 'pp_epdm',
    name: 'PP + EPDM 20%',
    family: 'Semi-cristallin élast.',
    application: 'Pare-chocs, boucliers, panneaux auto',
    tMeltDefault: 235,
    tMeltMin: 210,
    tMeltMax: 265,
    tMoldDefault: 45,
    tMoldMin: 30,
    tMoldMax: 70,
    tFreeze: 148,
    tDegrad: 295,
    maxShearRate: 85000,
    meltDensity: 0.85,
    solidDensity: 1.03,
    alphaMm2s: 0.098,
    eta0Ref: 980,
    tauStar: 26000,
    powerLawN: 0.32,
    tempSensitivity: 0.012,
    shrinkagePct: 1.15,
    mfiLabel: '16 g/10 min',
    tipFamily: 'EASYTIP',
    accentHex: '#10b981',
    maxLE: 220,
  },
  abs: {
    id: 'abs',
    name: 'ABS',
    family: 'Amorphe',
    application: 'Capots, électroménager, boîtiers design',
    tMeltDefault: 240,
    tMeltMin: 215,
    tMeltMax: 265,
    tMoldDefault: 60,
    tMoldMin: 40,
    tMoldMax: 85,
    tFreeze: 130,
    tDegrad: 285,
    maxShearRate: 50000,
    meltDensity: 0.94,
    solidDensity: 1.05,
    alphaMm2s: 0.09,
    eta0Ref: 1650,
    tauStar: 34000,
    powerLawN: 0.29,
    tempSensitivity: 0.022,
    shrinkagePct: 0.55,
    mfiLabel: '20 g/10 min',
    tipFamily: 'EASYTIP',
    accentHex: '#f59e0b',
    maxLE: 170,
  },
  pc_abs: {
    id: 'pc_abs',
    name: 'PC / ABS',
    family: 'Amorphe (alliage)',
    application: 'Consoles intérieures, boucliers classe A',
    tMeltDefault: 265,
    tMeltMin: 240,
    tMeltMax: 290,
    tMoldDefault: 75,
    tMoldMin: 60,
    tMoldMax: 95,
    tFreeze: 155,
    tDegrad: 305,
    maxShearRate: 45000,
    meltDensity: 1.02,
    solidDensity: 1.14,
    alphaMm2s: 0.092,
    eta0Ref: 2350,
    tauStar: 42000,
    powerLawN: 0.31,
    tempSensitivity: 0.025,
    shrinkagePct: 0.6,
    mfiLabel: '14 g/10 min',
    tipFamily: 'TECHTIP',
    accentHex: '#6366f1',
    maxLE: 150,
  },
  pc: {
    id: 'pc',
    name: 'PC (Polycarbonate)',
    family: 'Amorphe haute perf.',
    application: 'Optiques, écrans, boîtiers transparents',
    tMeltDefault: 295,
    tMeltMin: 275,
    tMeltMax: 325,
    tMoldDefault: 95,
    tMoldMin: 80,
    tMoldMax: 120,
    tFreeze: 175,
    tDegrad: 340,
    maxShearRate: 40000,
    meltDensity: 1.07,
    solidDensity: 1.2,
    alphaMm2s: 0.096,
    eta0Ref: 3400,
    tauStar: 52000,
    powerLawN: 0.35,
    tempSensitivity: 0.028,
    shrinkagePct: 0.6,
    mfiLabel: '11 g/10 min',
    tipFamily: 'TECHTIP',
    accentHex: '#0284c7',
    maxLE: 120,
  },
  pa66: {
    id: 'pa66',
    name: 'PA66 (Nylon 6.6)',
    family: 'Semi-cristallin',
    application: 'Connectique, capots moteur, colliers',
    tMeltDefault: 280,
    tMeltMin: 265,
    tMeltMax: 305,
    tMoldDefault: 80,
    tMoldMin: 60,
    tMoldMax: 100,
    tFreeze: 225,
    tDegrad: 320,
    maxShearRate: 60000,
    meltDensity: 0.99,
    solidDensity: 1.14,
    alphaMm2s: 0.088,
    eta0Ref: 390,
    tauStar: 48000,
    powerLawN: 0.38,
    tempSensitivity: 0.017,
    shrinkagePct: 1.5,
    mfiLabel: 'Très fluide',
    tipFamily: 'TECHTIP',
    accentHex: '#ef4444',
    maxLE: 240,
  },
  pa66_gf30: {
    id: 'pa66_gf30',
    name: 'PA66 GF30 (30% fibres)',
    family: 'Semi-cristallin chargé',
    application: 'Traverses, supports, pièces structurelles',
    tMeltDefault: 290,
    tMeltMin: 275,
    tMeltMax: 315,
    tMoldDefault: 90,
    tMoldMin: 75,
    tMoldMax: 115,
    tFreeze: 230,
    tDegrad: 325,
    maxShearRate: 40000,
    meltDensity: 1.19,
    solidDensity: 1.36,
    alphaMm2s: 0.112,
    eta0Ref: 1450,
    tauStar: 55000,
    powerLawN: 0.31,
    tempSensitivity: 0.018,
    shrinkagePct: 0.45,
    mfiLabel: 'Chargé GF30',
    tipFamily: 'TECHTIP',
    accentHex: '#f97316',
    maxLE: 155,
  },
  pom: {
    id: 'pom',
    name: 'POM (Acétal)',
    family: 'Semi-cristallin',
    application: 'Engrenages, clips précision, glissières',
    tMeltDefault: 205,
    tMeltMin: 190,
    tMeltMax: 220,
    tMoldDefault: 85,
    tMoldMin: 60,
    tMoldMax: 110,
    tFreeze: 158,
    tDegrad: 235,
    maxShearRate: 45000,
    meltDensity: 1.16,
    solidDensity: 1.41,
    alphaMm2s: 0.095,
    eta0Ref: 1120,
    tauStar: 38000,
    powerLawN: 0.37,
    tempSensitivity: 0.014,
    shrinkagePct: 2.0,
    mfiLabel: '13 g/10 min',
    tipFamily: 'TECHTIP',
    accentHex: '#14b8a6',
    maxLE: 185,
  },
  peek: {
    id: 'peek',
    name: 'PEEK (Haute T°)',
    family: 'Semi-cristallin HP',
    application: 'Aérospatial, médical, bagues chaudes',
    tMeltDefault: 380,
    tMeltMin: 360,
    tMeltMax: 400,
    tMoldDefault: 175,
    tMoldMin: 160,
    tMoldMax: 200,
    tFreeze: 300,
    tDegrad: 420,
    maxShearRate: 35000,
    meltDensity: 1.12,
    solidDensity: 1.32,
    alphaMm2s: 0.105,
    eta0Ref: 2950,
    tauStar: 65000,
    powerLawN: 0.36,
    tempSensitivity: 0.019,
    shrinkagePct: 1.2,
    mfiLabel: 'Grade HT',
    tipFamily: 'TECHTIP',
    accentHex: '#a855f7',
    maxLE: 115,
  },
};

export interface RheoGate {
  id: string;
  label: string;
  /** Normalized position [0..1] inside part bounding box */
  nx: number;
  ny: number;
  /** Opening delay for sequential cascade (s) */
  delaySec: number;
  enabled: boolean;
}

export interface RheoGeometryDef {
  id: RheoGeometryId;
  label: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
  defaultThicknessMm: number;
  recommendedPolymer: RheoPolymerId;
  defaultGates: RheoGate[];
  /** Returns local relative thickness factor (0 = hole/outside, 1 = nominal, >1 = rib/flow leader, <1 = thin wall) */
  sampleThickness: (nx: number, ny: number) => number;
}

export const RHEO_GEOMETRIES: Record<RheoGeometryId, RheoGeometryDef> = {
  bumper: {
    id: 'bumper',
    label: 'Pare-chocs Auto',
    subtitle: 'Bouclier 1480×420 mm · Grille + antibrouillards',
    widthMm: 1480,
    heightMm: 420,
    defaultThicknessMm: 2.8,
    recommendedPolymer: 'pp_epdm',
    defaultGates: [
      { id: 'g1', label: 'B1', nx: 0.14, ny: 0.34, delaySec: 0.85, enabled: true },
      { id: 'g2', label: 'B2', nx: 0.32, ny: 0.25, delaySec: 0.35, enabled: true },
      { id: 'g3', label: 'B3', nx: 0.5, ny: 0.22, delaySec: 0, enabled: true },
      { id: 'g4', label: 'B4', nx: 0.68, ny: 0.25, delaySec: 0.35, enabled: true },
      { id: 'g5', label: 'B5', nx: 0.86, ny: 0.34, delaySec: 0.85, enabled: true },
    ],
    sampleThickness: (nx, ny) => {
      // Rounded outer wrap-around silhouette
      const dx = Math.abs(nx - 0.5) * 2;
      if (dx > 0.96 || ny < 0.08 || ny > 0.92) return 0;
      const topCurve = 0.08 + dx * dx * 0.12;
      const botCurve = 0.92 - dx * dx * 0.08;
      if (ny < topCurve || ny > botCurve) return 0;
      // Central radiator grille opening
      if (dx < 0.34 && ny > 0.52 && ny < 0.80) return 0;
      // Side fog-light recesses (holes)
      if (dx > 0.58 && dx < 0.78 && ny > 0.54 && ny < 0.76) return 0;
      // Reinforced upper beam (flow leader)
      if (ny > 0.14 && ny < 0.26) return 1.25;
      // Lower splitter lip (thinner)
      if (ny > 0.82) return 0.82;
      return 1.0;
    },
  },
  housing: {
    id: 'housing',
    label: 'Capot / Boîtier Technique',
    subtitle: '260×180 mm · Fenêtre + bossages + nervures',
    widthMm: 260,
    heightMm: 180,
    defaultThicknessMm: 2.2,
    recommendedPolymer: 'pc_abs',
    defaultGates: [
      { id: 'g1', label: 'B1', nx: 0.22, ny: 0.5, delaySec: 0, enabled: true },
      { id: 'g2', label: 'B2', nx: 0.78, ny: 0.5, delaySec: 0, enabled: true },
    ],
    sampleThickness: (nx, ny) => {
      const margin = 0.07;
      if (nx < margin || nx > 1 - margin || ny < margin || ny > 1 - margin) return 0;
      // Rounded corners
      const cx = Math.max(margin + 0.06 - nx, 0, nx - (1 - margin - 0.06));
      const cy = Math.max(margin + 0.07 - ny, 0, ny - (1 - margin - 0.07));
      if (Math.hypot(cx, cy) > 0.06) return 0;
      // Central display cutout
      if (nx > 0.36 && nx < 0.64 && ny > 0.30 && ny < 0.70) return 0;
      // Mounting bolt holes
      const holes: [number, number][] = [
        [0.14, 0.16],
        [0.86, 0.16],
        [0.14, 0.84],
        [0.86, 0.84],
      ];
      for (const [hx, hy] of holes) {
        if (Math.hypot((nx - hx) * 1.44, ny - hy) < 0.048) return 0;
      }
      // Diagonal stiffening rib / perimeter thick frame
      if (nx < 0.12 || nx > 0.88 || ny < 0.14 || ny > 0.86) return 1.28;
      if (Math.abs(ny - 0.5) < 0.03) return 0.78;
      return 1.0;
    },
  },
  plaque: {
    id: 'plaque',
    label: 'Plaque Test L/e',
    subtitle: '240×120 mm · Validation viscosité & gradient P',
    widthMm: 240,
    heightMm: 120,
    defaultThicknessMm: 2.0,
    recommendedPolymer: 'pp',
    defaultGates: [
      { id: 'g1', label: 'B1', nx: 0.08, ny: 0.5, delaySec: 0, enabled: true },
    ],
    sampleThickness: (nx, ny) => {
      if (nx < 0.04 || nx > 0.96 || ny < 0.10 || ny > 0.90) return 0;
      // Thin membrane zone on right third to visualize hesitation / freeze
      if (nx > 0.68 && nx < 0.86 && ny > 0.28 && ny < 0.72) return 0.68;
      return 1.0;
    },
  },
  frame: {
    id: 'frame',
    label: 'Cadre / Lunette Fine',
    subtitle: '300×210 mm · Grande ouverture = soudures marquées',
    widthMm: 300,
    heightMm: 210,
    defaultThicknessMm: 1.8,
    recommendedPolymer: 'abs',
    defaultGates: [
      { id: 'g1', label: 'B1', nx: 0.5, ny: 0.14, delaySec: 0, enabled: true },
    ],
    sampleThickness: (nx, ny) => {
      if (nx < 0.06 || nx > 0.94 || ny < 0.08 || ny > 0.92) return 0;
      // Large central hole
      if (nx > 0.19 && nx < 0.81 && ny > 0.22 && ny < 0.78) return 0;
      return 1.0;
    },
  },
  dogbone: {
    id: 'dogbone',
    label: 'Barre Longue (Ratio L/e)',
    subtitle: '380×90 mm · Évaluation risque court-shot',
    widthMm: 380,
    heightMm: 90,
    defaultThicknessMm: 1.6,
    recommendedPolymer: 'pa66_gf30',
    defaultGates: [
      { id: 'g1', label: 'B1', nx: 0.10, ny: 0.5, delaySec: 0, enabled: true },
    ],
    sampleThickness: (nx, ny) => {
      if (nx < 0.04 || nx > 0.96) return 0;
      const mid = Math.abs(ny - 0.5);
      const halfW = nx > 0.25 && nx < 0.75 ? 0.22 : 0.40;
      if (mid > halfW) return 0;
      // Center pin obstacle
      if (Math.hypot((nx - 0.5) * 4.2, ny - 0.5) < 0.09) return 0;
      return 1.0;
    },
  },
};

export interface RheoSimulationParams {
  polymerId: RheoPolymerId;
  geometryId: RheoGeometryId;
  thicknessMm: number;
  tMeltC: number;
  tMoldC: number;
  targetFillTimeSec: number;
  maxPressBar: number;
  gateMode: RheoGateMode;
  gates: RheoGate[];
}

export interface RheoWeldCluster {
  xMm: number;
  yMm: number;
  angleDeg: number;
  severity: 'critique' | 'moderee' | 'faible';
  sourceA: string;
  sourceB: string;
}

export interface RheoAirTrap {
  xMm: number;
  yMm: number;
  fillTimeSec: number;
}

export interface RheoGateStat {
  id: string;
  label: string;
  nx: number;
  ny: number;
  xMm: number;
  yMm: number;
  delaySec: number;
  volumeSharePct: number;
  volumeCm3: number;
  maxFlowLengthMm: number;
  leRatio: number;
  recommendedNozzle: string;
  recommendedTipMm: string;
}

export interface RheoViscosityCurvePoint {
  shearRate: number;
  etaLow: number;
  etaNom: number;
  etaHigh: number;
}

export interface RheoTimeSeriesPoint {
  t: number;
  pressureBar: number;
  clampTonnes: number;
  fillPct: number;
}

export interface RheoSimulationResult {
  cols: number;
  rows: number;
  cellWMm: number;
  cellHMm: number;
  widthMm: number;
  heightMm: number;
  /** -1 = outside/hole, >= 0 = cell thickness in mm */
  thicknessGrid: Float32Array;
  /** -1 = unreachable, >= 0 = arrival time (s) */
  fillTimeGrid: Float32Array;
  /** Pressure field at end of fill (bar) */
  pressureGrid: Float32Array;
  /** Melt front temperature at arrival (°C) */
  tempGrid: Float32Array;
  /** Local wall shear rate (s⁻¹) */
  shearGrid: Float32Array;
  /** Nearest gate index (-1 = outside) */
  sourceGrid: Int16Array;
  /** Weld line intensity [0..1] */
  weldGrid: Float32Array;
  /** Air trap intensity [0..1] */
  airTrapGrid: Float32Array;
  /** Freeze / sink risk score [0..1] */
  riskGrid: Float32Array;

  // Global KPIs
  totalFillTimeSec: number;
  maxPressureBar: number;
  clampForceTonnes: number;
  volumeCm3: number;
  massG: number;
  flowRateCm3s: number;
  maxFlowLengthMm: number;
  leRatio: number;
  minFrontTempC: number;
  avgFrontTempC: number;
  maxShearRate: number;
  operatingViscosityPas: number;
  operatingShearRate: number;
  coolingTimeSec: number;
  cycleTimeSec: number;
  isShortShot: boolean;
  isHighPressure: boolean;
  isHighShear: boolean;
  pressureMarginPct: number;
  weldClusters: RheoWeldCluster[];
  airTraps: RheoAirTrap[];
  gateStats: RheoGateStat[];
  viscosityCurve: RheoViscosityCurvePoint[];
  timeSeries: RheoTimeSeriesPoint[];
  recommendations: {
    severity: 'ok' | 'warn' | 'critical';
    title: string;
    detail: string;
  }[];
  sequentialSavedPct: number;
}

/**
 * Cross / Carreau-Yasuda shear-thinning viscosity η(γ̇, T) in Pa·s.
 */
export function computeCrossViscosity(
  polymer: RheoPolymerSpec,
  shearRate: number,
  tempC: number
): number {
  const gDot = Math.max(1, shearRate);
  const eta0T =
    polymer.eta0Ref * Math.exp(-polymer.tempSensitivity * (tempC - polymer.tMeltDefault));
  const denom = 1 + Math.pow((eta0T * gDot) / polymer.tauStar, 1 - polymer.powerLawN);
  return eta0T / denom;
}

/** Select HotRunner nozzle series from unit volume per gate (cm³). */
function suggestHotRunnerNozzle(unitVolCm3: number, polymer: RheoPolymerSpec): {
  nozzle: string;
  tipMm: string;
} {
  if (unitVolCm3 <= 60) {
    return {
      nozzle: `Série D (${polymer.tipFamily})`,
      tipMm: polymer.id === 'pa66_gf30' ? 'Ø 1,5 – 2,0 mm' : 'Ø 1,0 – 1,5 mm',
    };
  }
  if (unitVolCm3 <= 220) {
    return {
      nozzle: `Série C (${polymer.tipFamily})`,
      tipMm: polymer.id === 'pa66_gf30' ? 'Ø 2,0 – 2,5 mm' : 'Ø 1,5 – 2,0 mm',
    };
  }
  if (unitVolCm3 <= 650) {
    return {
      nozzle: `Série B (${polymer.tipFamily})`,
      tipMm: polymer.id === 'pa66_gf30' ? 'Ø 2,5 – 3,5 mm' : 'Ø 2,0 – 3,0 mm',
    };
  }
  return {
    nozzle: `Série A (${polymer.tipFamily})`,
    tipMm: polymer.id === 'pa66_gf30' ? 'Ø 3,5 – 4,5 mm' : 'Ø 2,8 – 4,0 mm',
  };
}

class MinHeap {
  private data: { idx: number; val: number }[] = [];
  get length() {
    return this.data.length;
  }
  push(idx: number, val: number) {
    this.data.push({ idx, val });
    let i = this.data.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[p].val <= this.data[i].val) break;
      const tmp = this.data[p];
      this.data[p] = this.data[i];
      this.data[i] = tmp;
      i = p;
    }
  }
  pop(): { idx: number; val: number } | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.data.length && this.data[l].val < this.data[smallest].val) smallest = l;
        if (r < this.data.length && this.data[r].val < this.data[smallest].val) smallest = r;
        if (smallest === i) break;
        const tmp = this.data[i];
        this.data[i] = this.data[smallest];
        this.data[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

export function runRheologySimulation(params: RheoSimulationParams): RheoSimulationResult {
  const polymer = RHEO_POLYMERS[params.polymerId];
  const geom = RHEO_GEOMETRIES[params.geometryId];

  const cols = 192;
  const rows = 108;
  const n = cols * rows;
  const cellWMm = geom.widthMm / cols;
  const cellHMm = geom.heightMm / rows;

  const thicknessGrid = new Float32Array(n).fill(-1);
  const fillTimeGrid = new Float32Array(n).fill(-1);
  const distGrid = new Float32Array(n).fill(Infinity);
  const rawTimeGrid = new Float32Array(n).fill(Infinity);
  const pressureGrid = new Float32Array(n).fill(0);
  const tempGrid = new Float32Array(n).fill(0);
  const shearGrid = new Float32Array(n).fill(0);
  const sourceGrid = new Int16Array(n).fill(-1);
  const weldGrid = new Float32Array(n).fill(0);
  const airTrapGrid = new Float32Array(n).fill(0);
  const riskGrid = new Float32Array(n).fill(0);

  // Build thickness grid + total part volume
  let volumeMm3 = 0;
  let activeCells = 0;
  for (let r = 0; r < rows; r++) {
    const ny = (r + 0.5) / rows;
    for (let c = 0; c < cols; c++) {
      const nx = (c + 0.5) / cols;
      const rel = geom.sampleThickness(nx, ny);
      if (rel > 0) {
        const h = params.thicknessMm * rel;
        const idx = r * cols + c;
        thicknessGrid[idx] = h;
        volumeMm3 += h * cellWMm * cellHMm;
        activeCells++;
      }
    }
  }

  const volumeCm3 = volumeMm3 / 1000;
  const massG = volumeCm3 * polymer.solidDensity;
  const targetFill = Math.max(0.2, params.targetFillTimeSec);
  const flowRateCm3s = volumeCm3 / targetFill;

  // Map enabled gates onto nearest valid cavity cell
  const enabledGates = params.gates.filter((g) => g.enabled);
  const effectiveGates =
    enabledGates.length > 0 ? enabledGates : [geom.defaultGates[0]];

  const gateCells = effectiveGates.map((g, gIdx) => {
    let bestC = Math.max(0, Math.min(cols - 1, Math.round(g.nx * (cols - 1))));
    let bestR = Math.max(0, Math.min(rows - 1, Math.round(g.ny * (rows - 1))));
    if (thicknessGrid[bestR * cols + bestC] <= 0) {
      let bestD = Infinity;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (thicknessGrid[r * cols + c] > 0) {
            const d = Math.hypot((r - bestR) * cellHMm, (c - bestC) * cellWMm);
            if (d < bestD) {
              bestD = d;
              bestR = r;
              bestC = c;
            }
          }
        }
      }
    }
    return {
      gIdx,
      gate: g,
      r: bestR,
      c: bestC,
      idx: bestR * cols + bestC,
      delay: params.gateMode === 'sequential' ? Math.max(0, g.delaySec) : 0,
    };
  });

  // Weighted 8-neighbor Dijkstra (Hele-Shaw conductance scales ~ h^1.6)
  const nbrs: [number, number, number][] = [
    [1, 0, cellWMm],
    [-1, 0, cellWMm],
    [0, 1, cellHMm],
    [0, -1, cellHMm],
    [1, 1, Math.hypot(cellWMm, cellHMm)],
    [-1, 1, Math.hypot(cellWMm, cellHMm)],
    [1, -1, Math.hypot(cellWMm, cellHMm)],
    [-1, -1, Math.hypot(cellWMm, cellHMm)],
  ];

  // Nominal velocity scale so the first wave roughly traverses the flow path in targetFill
  const charFlowSpeedMmS = Math.max(40, Math.hypot(geom.widthMm, geom.heightMm) / (effectiveGates.length * 0.65 + 0.6) / targetFill);
  const heap = new MinHeap();
  const minDelay = Math.min(...gateCells.map((gc) => gc.delay));

  for (const gc of gateCells) {
    const startT = gc.delay - minDelay;
    if (startT < rawTimeGrid[gc.idx]) {
      rawTimeGrid[gc.idx] = startT;
      distGrid[gc.idx] = 0;
      sourceGrid[gc.idx] = gc.gIdx;
      heap.push(gc.idx, startT);
    }
  }

  while (heap.length > 0) {
    const cur = heap.pop()!;
    if (cur.val > rawTimeGrid[cur.idx] + 1e-6) continue;
    const r = Math.floor(cur.idx / cols);
    const c = cur.idx % cols;
    const hCur = thicknessGrid[cur.idx];
    const src = sourceGrid[cur.idx];

    for (const [dc, dr, stepMm] of nbrs) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      const hNext = thicknessGrid[nIdx];
      if (hNext <= 0) continue;

      const hAvg = 0.5 * (hCur + hNext);
      const hRatio = Math.max(0.35, hAvg / params.thicknessMm);
      // Hele-Shaw front moves faster in thicker regions, slower in thin walls
      const speedFactor = Math.pow(hRatio, 1.35);
      const dt = stepMm / (charFlowSpeedMmS * speedFactor);
      const nextT = cur.val + dt;

      if (nextT < rawTimeGrid[nIdx]) {
        rawTimeGrid[nIdx] = nextT;
        distGrid[nIdx] = distGrid[cur.idx] + stepMm;
        sourceGrid[nIdx] = src;
        heap.push(nIdx, nextT);
      }
    }
  }

  // Normalize arrival times so fill ends precisely at targetFillTimeSec
  let maxRawT = 0;
  let maxFlowLengthMm = 0;
  for (let i = 0; i < n; i++) {
    if (thicknessGrid[i] > 0 && Number.isFinite(rawTimeGrid[i])) {
      if (rawTimeGrid[i] > maxRawT) maxRawT = rawTimeGrid[i];
      if (distGrid[i] > maxFlowLengthMm) maxFlowLengthMm = distGrid[i];
    }
  }
  const timeScale = maxRawT > 1e-6 ? targetFill / maxRawT : 1;

  for (let i = 0; i < n; i++) {
    if (thicknessGrid[i] > 0 && Number.isFinite(rawTimeGrid[i])) {
      fillTimeGrid[i] = rawTimeGrid[i] * timeScale;
    }
  }

  // Characteristic operating shear rate & viscosity
  const flowPerGateMm3s = (flowRateCm3s * 1000) / effectiveGates.length;
  const equivWidthMm = Math.max(18, Math.sqrt(geom.widthMm * geom.heightMm) * 0.42);
  const operatingShearRate = Math.min(
    180000,
    (6 * flowPerGateMm3s) / (equivWidthMm * Math.pow(params.thicknessMm, 2))
  );
  const operatingViscosityPas = computeCrossViscosity(
    polymer,
    operatingShearRate,
    params.tMeltC
  );

  // Power-Law Hele-Shaw peak pressure drop ΔP = 12 * η * Q * L / (W * h^3) * frozenSkinFactor
  const frozenFactor = 1.28;
  const avgPGradBarPerMm = Math.min(
    18,
    ((12 * operatingViscosityPas * flowPerGateMm3s) /
      (equivWidthMm * Math.pow(params.thicknessMm, 3))) *
      1e-2 * // Pa·s * mm^-2 -> ~bar/mm scaling calibrated to industrial values
      frozenFactor
  );
  const leRatio = maxFlowLengthMm / params.thicknessMm;

  // Estimate sequential cascade reduction vs simultaneous
  const rawMaxPressureBar = Math.max(
    160,
    avgPGradBarPerMm * maxFlowLengthMm * (params.gateMode === 'sequential' ? 0.78 : 1.0)
  );
  // Subtle cooling viscosity rise factor if fill time is slow vs wall thickness
  const coolingRatio = Math.min(
    1.9,
    (targetFill * polymer.alphaMm2s) / Math.pow(params.thicknessMm * 0.5, 2)
  );
  const coldViscosityBoost = 1 + Math.max(0, coolingRatio - 0.18) * 1.45;
  const maxPressureBar = Math.round(rawMaxPressureBar * coldViscosityBoost);

  // Compute per-cell temperature, pressure, shear rate, freeze/sink risk
  let minFrontTempC = Infinity;
  let sumFrontTempC = 0;
  let maxShearRateCell = 0;
  let integratedPressureN = 0;

  for (let i = 0; i < n; i++) {
    const h = thicknessGrid[i];
    if (h <= 0 || fillTimeGrid[i] < 0) continue;
    const tArr = fillTimeGrid[i];
    const d = distGrid[i];
    const tNorm = targetFill > 0 ? tArr / targetFill : 0;

    // 1. Pressure decreases linearly/nonlinearly along flow distance toward zero at the last-filled front
    const remainRatio = Math.max(0, 1 - d / Math.max(1, maxFlowLengthMm * 1.02));
    const localThickPenalty = Math.pow(params.thicknessMm / h, 1.8);
    const pCell = Math.max(
      0,
      maxPressureBar * Math.pow(remainRatio, 0.92) * (0.7 + 0.3 * Math.min(2, localThickPenalty))
    );
    pressureGrid[i] = Math.min(maxPressureBar, pCell);
    // Clamping force: mean cavity packing pressure ~ 0.65 * P_local during packing
    integratedPressureN += pressureGrid[i] * 0.58 * 1e5 * (cellWMm * cellHMm * 1e-6);

    // 2. Front temperature: wall cooling vs viscous shear heating
    const fourier = (tArr * polymer.alphaMm2s) / Math.pow(h * 0.5, 2);
    const coolingLoss = (params.tMeltC - params.tMoldC) * (1 - Math.exp(-fourier * 0.72));
    const shearHeat = Math.min(28, (operatingShearRate * operatingViscosityPas) * 1.1e-6 * (1 + tNorm * 0.6));
    const tFront = Math.max(params.tMoldC + 5, Math.min(polymer.tDegrad + 10, params.tMeltC - coolingLoss + shearHeat));
    tempGrid[i] = tFront;
    if (tFront < minFrontTempC) minFrontTempC = tFront;
    sumFrontTempC += tFront;

    // 3. Wall shear rate higher near gate and in thin zones
    const nearGateBoost = 1 + Math.exp(-d / 28) * 1.25;
    const thinBoost = Math.pow(params.thicknessMm / h, 1.7);
    const gDot = Math.min(220000, operatingShearRate * nearGateBoost * thinBoost * 0.62);
    shearGrid[i] = gDot;
    if (gDot > maxShearRateCell) maxShearRateCell = gDot;

    // 4. Freeze / sink risk combining thin-wall hesitation + thick-wall sink + low pressure packing
    const freezeRisk = Math.max(
      0,
      Math.min(1, (polymer.tFreeze + 22 - tFront) / 48)
    );
    const sinkRisk = h > params.thicknessMm * 1.12 ? Math.min(1, (h / params.thicknessMm - 1.05) * 2.2) : 0;
    const underPackRisk = remainRatio < 0.2 ? (0.2 - remainRatio) * 1.8 : 0;
    riskGrid[i] = Math.max(0, Math.min(1, Math.max(freezeRisk, sinkRisk * 0.85, underPackRisk * 0.55)));
  }

  const avgFrontTempC = activeCells > 0 ? sumFrontTempC / activeCells : params.tMeltC;
  if (!Number.isFinite(minFrontTempC)) minFrontTempC = params.tMeltC;

  // Detect weld lines (distinct gate fronts meeting OR arrival gradient reversal around holes)
  const weldClusters: RheoWeldCluster[] = [];
  const airTraps: RheoAirTrap[] = [];

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const i = r * cols + c;
      if (thicknessGrid[i] <= 0 || fillTimeGrid[i] < 0) continue;
      const tCur = fillTimeGrid[i];
      const srcCur = sourceGrid[i];

      let diffSrc = false;
      let otherSrc = -1;
      let isLocalMax = true;

      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const ni = (r + dr) * cols + (c + dc);
        if (thicknessGrid[ni] <= 0 || fillTimeGrid[ni] < 0) continue;
        if (sourceGrid[ni] !== srcCur && Math.abs(fillTimeGrid[ni] - tCur) < targetFill * 0.16) {
          diffSrc = true;
          otherSrc = sourceGrid[ni];
        }
        if (fillTimeGrid[ni] > tCur + 1e-4) {
          isLocalMax = false;
        }
      }

      // Also detect self-welding behind holes (two opposite sides arriving simultaneously)
      let oppositeMeet = false;
      const tL = fillTimeGrid[i - 1];
      const tR = fillTimeGrid[i + 1];
      const tU = fillTimeGrid[i - cols];
      const tD = fillTimeGrid[i + cols];
      const tol = targetFill * 0.055;
      if (tL >= 0 && tR >= 0 && tL < tCur - 0.002 && tR < tCur - 0.002 && Math.abs(tL - tR) < tol) {
        oppositeMeet = true;
      }
      if (tU >= 0 && tD >= 0 && tU < tCur - 0.002 && tD < tCur - 0.002 && Math.abs(tU - tD) < tol) {
        oppositeMeet = true;
      }

      if (diffSrc || oppositeMeet) {
        weldGrid[i] = diffSrc ? 1.0 : 0.72;
        const xMm = (c + 0.5) * cellWMm;
        const yMm = (r + 0.5) * cellHMm;
        const tooClose = weldClusters.some((w) => Math.hypot(w.xMm - xMm, w.yMm - yMm) < geom.widthMm * 0.11);
        if (!tooClose && weldClusters.length < 10) {
          const tempHere = tempGrid[i];
          const severity =
            tempHere < polymer.tFreeze + 25 ? 'critique' : diffSrc ? 'moderee' : 'faible';
          weldClusters.push({
            xMm,
            yMm,
            angleDeg: diffSrc ? 38 : 62,
            severity,
            sourceA: effectiveGates[srcCur]?.label ?? 'B1',
            sourceB: otherSrc >= 0 ? effectiveGates[otherSrc]?.label ?? 'B2' : 'Contourn.',
          });
        }
      }

      // Air traps at local arrival maxima away from gates
      if (isLocalMax && tCur > targetFill * 0.42 && distGrid[i] > 20) {
        airTrapGrid[i] = 1.0;
        const xMm = (c + 0.5) * cellWMm;
        const yMm = (r + 0.5) * cellHMm;
        const tooClose = airTraps.some((a) => Math.hypot(a.xMm - xMm, a.yMm - yMm) < geom.widthMm * 0.12);
        if (!tooClose && airTraps.length < 8) {
          airTraps.push({ xMm, yMm, fillTimeSec: tCur });
        }
      }
    }
  }

  // Per-gate stats & HotRunner nozzle sizing recommendation
  const gateCounts = new Array(effectiveGates.length).fill(0);
  const gateMaxDist = new Array(effectiveGates.length).fill(0);
  for (let i = 0; i < n; i++) {
    const s = sourceGrid[i];
    if (s >= 0 && thicknessGrid[i] > 0) {
      gateCounts[s]++;
      if (distGrid[i] > gateMaxDist[s]) gateMaxDist[s] = distGrid[i];
    }
  }
  const totalAssigned = Math.max(1, gateCounts.reduce((a, b) => a + b, 0));

  const gateStats: RheoGateStat[] = effectiveGates.map((g, idx) => {
    const sharePct = (gateCounts[idx] / totalAssigned) * 100;
    const volCm3 = (volumeCm3 * sharePct) / 100;
    const sug = suggestHotRunnerNozzle(Math.max(1, volCm3), polymer);
    return {
      id: g.id,
      label: g.label,
      nx: g.nx,
      ny: g.ny,
      xMm: Math.round(g.nx * geom.widthMm),
      yMm: Math.round(g.ny * geom.heightMm),
      delaySec: params.gateMode === 'sequential' ? g.delaySec : 0,
      volumeSharePct: sharePct,
      volumeCm3: volCm3,
      maxFlowLengthMm: Math.round(gateMaxDist[idx]),
      leRatio: gateMaxDist[idx] / params.thicknessMm,
      recommendedNozzle: sug.nozzle,
      recommendedTipMm: sug.tipMm,
    };
  });

  // Viscosity curve η(γ̇, T) across 3 temperatures
  const viscosityCurve: RheoViscosityCurvePoint[] = [];
  for (let k = 0; k <= 16; k++) {
    const shearRate = Math.pow(10, 1 + (k / 16) * 4); // 10 .. 100,000 s^-1
    viscosityCurve.push({
      shearRate,
      etaLow: computeCrossViscosity(polymer, shearRate, Math.max(polymer.tFreeze + 15, params.tMeltC - 20)),
      etaNom: computeCrossViscosity(polymer, shearRate, params.tMeltC),
      etaHigh: computeCrossViscosity(polymer, shearRate, Math.min(polymer.tDegrad + 10, params.tMeltC + 20)),
    });
  }

  // Time series: Pressure, Clamp Force, Fill %
  const clampForceTonnes = Math.round((integratedPressureN / 9810) * 1.15);
  const timeSeries: RheoTimeSeriesPoint[] = [];
  for (let k = 0; k <= 20; k++) {
    const u = k / 20;
    const pFactor = u < 0.85 ? Math.pow(u / 0.85, 0.72) : 1.0 - (u - 0.85) * 0.4;
    const cFactor = u < 0.9 ? Math.pow(u / 0.9, 1.15) : 1.0;
    timeSeries.push({
      t: Number((u * targetFill).toFixed(2)),
      pressureBar: Math.round(maxPressureBar * pFactor),
      clampTonnes: Math.round(clampForceTonnes * cFactor),
      fillPct: Math.round(u * 100),
    });
  }

  // Cooling & cycle time (semi-crystalline / amorphous analytical estimate)
  const ratioT =
    ((8 / (Math.PI * Math.PI)) *
      Math.max(0.25, params.tMeltC - params.tMoldC)) /
    Math.max(5, polymer.tFreeze - params.tMoldC);
  const coolingTimeSec = Math.max(
    4,
    (Math.pow(params.thicknessMm * 1.08, 2) / (Math.PI * Math.PI * polymer.alphaMm2s)) *
      Math.log(Math.max(1.2, ratioT))
  );
  const cycleTimeSec = targetFill + coolingTimeSec * 0.92 + 5.2; // fill + cool/pack + mold open/eject

  // Engineering diagnostics
  const isShortShot = minFrontTempC <= polymer.tFreeze + 5 || maxPressureBar > params.maxPressBar * 1.08;
  const isHighPressure = maxPressureBar > params.maxPressBar * 0.85;
  const isHighShear = maxShearRateCell > polymer.maxShearRate;
  const pressureMarginPct = ((params.maxPressBar - maxPressureBar) / params.maxPressBar) * 100;

  const recommendations: RheoSimulationResult['recommendations'] = [];

  if (isShortShot) {
    recommendations.push({
      severity: 'critical',
      title: 'Risque de remplissage incomplet (short-shot)',
      detail: `Front matière à ${minFrontTempC.toFixed(0)} °C (proche de T_figeage ${polymer.tFreeze} °C) ou pression excessive (${maxPressureBar} bar). Réduire le temps d'injection, augmenter la T° matière/moule ou ajouter un point d'injection.`,
    });
  }
  if (isHighPressure && !isShortShot) {
    recommendations.push({
      severity: 'warn',
      title: 'Pression proche de la limite presse',
      detail: `${maxPressureBar} bar requis pour ${params.maxPressBar} bar dispo (marge ${pressureMarginPct.toFixed(0)} %). Envisager une épaisseur +0,2 mm ou le mode séquentiel bloc chaud.`,
    });
  }
  if (leRatio > polymer.maxLE) {
    recommendations.push({
      severity: 'warn',
      title: `Ratio L/e élevé (${leRatio.toFixed(0)} > ${polymer.maxLE})`,
      detail: `La distance d'écoulement dépasse le repère habituel pour ${polymer.name}. Ajouter une buse supplémentaire permet de diviser le chemin d'écoulement.`,
    });
  }
  if (isHighShear) {
    recommendations.push({
      severity: 'critical',
      title: 'Cisaillement critique détecté',
      detail: `${Math.round(maxShearRateCell).toLocaleString('fr-FR')} s⁻¹ > limite ${polymer.maxShearRate.toLocaleString('fr-FR')} s⁻¹. Risque de brûlure ou dégradation mécanique : agrandir le Ø de seuil ou ralentir le début d'injection.`,
    });
  }
  if (weldClusters.length > 0 && params.gateMode === 'simultaneous' && effectiveGates.length > 1) {
    recommendations.push({
      severity: 'warn',
      title: `${weldClusters.length} ligne(s) de soudure entre buses`,
      detail: `Passer en ouverture séquentielle (cascade bloc chaud) pour repousser les fronts de rencontre hors des zones esthétiques classe A et réduire la pression max.`,
    });
  }
  if (airTraps.length > 0) {
    recommendations.push({
      severity: 'ok',
      title: `${airTraps.length} zone(s) d'éventage à prévoir`,
      detail: `Prévoir des évents de 0,02 à 0,04 mm (selon ${polymer.name}) aux derniers points remplis repérés en magenta sur la carte Soudures & Air.`,
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      severity: 'ok',
      title: 'Fenêtre process saine et équilibrée',
      detail: `Remplissage fluide (${maxPressureBar} bar, ${clampForceTonnes} T), L/e maîtrisé (${leRatio.toFixed(0)}) et température frontale confortable (${minFrontTempC.toFixed(0)} °C).`,
    });
  }

  const sequentialSavedPct =
    effectiveGates.length > 1 ? (params.gateMode === 'sequential' ? 22 : 0) : 0;

  return {
    cols,
    rows,
    cellWMm,
    cellHMm,
    widthMm: geom.widthMm,
    heightMm: geom.heightMm,
    thicknessGrid,
    fillTimeGrid,
    pressureGrid,
    tempGrid,
    shearGrid,
    sourceGrid,
    weldGrid,
    airTrapGrid,
    riskGrid,
    totalFillTimeSec: targetFill,
    maxPressureBar,
    clampForceTonnes,
    volumeCm3,
    massG,
    flowRateCm3s,
    maxFlowLengthMm: Math.round(maxFlowLengthMm),
    leRatio,
    minFrontTempC,
    avgFrontTempC,
    maxShearRate: Math.round(maxShearRateCell),
    operatingViscosityPas,
    operatingShearRate,
    coolingTimeSec,
    cycleTimeSec,
    isShortShot,
    isHighPressure,
    isHighShear,
    pressureMarginPct,
    weldClusters,
    airTraps,
    gateStats,
    viscosityCurve,
    timeSeries,
    recommendations,
    sequentialSavedPct,
  };
}

/** Classic Moldflow rainbow colormap (0 = blue -> cyan -> green -> yellow -> 1 = red). */
export function sampleMoldflowColor(t01: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, t01));
  const stops: [number, number, number, number][] = [
    [0.0, 29, 78, 216], // royal blue
    [0.24, 6, 182, 212], // cyan
    [0.5, 34, 197, 94], // green
    [0.75, 250, 204, 21], // yellow
    [1.0, 220, 38, 38], // red
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const f = (t - a[0]) / (b[0] - a[0]);
      return [
        Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f),
        Math.round(a[3] + (b[3] - a[3]) * f),
      ];
    }
  }
  return [220, 38, 38];
}
