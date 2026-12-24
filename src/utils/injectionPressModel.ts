import * as THREE from 'three';

export type InjectionMode = 'sequential' | 'simultaneous';
export type PolymerId = 'pp_epdm' | 'pc_abs' | 'pa6_gf30';
export type CameraPreset = 'iso' | 'hotrunner' | 'screw' | 'clamp';
export type SceneDisplayMode = 'press_cutaway' | 'press_closed' | 'hotrunner_only';

export interface PolymerSpec {
  id: PolymerId;
  label: string;
  meltTempC: number;
  moldTempC: number;
  peakBarSeq: number;
  peakBarSimul: number;
  clampTonnes: number;
  cycleSec: number;
  colorHex: number;
  pelletColorHex: number;
  shotMassKg: number;
}

export const POLYMERS: Record<PolymerId, PolymerSpec> = {
  pp_epdm: {
    id: 'pp_epdm',
    label: 'PP + EPDM 20% (Pare-chocs auto)',
    meltTempC: 230,
    moldTempC: 45,
    peakBarSeq: 680,
    peakBarSimul: 890,
    clampTonnes: 1850,
    cycleSec: 34,
    colorHex: 0x1e2430,
    pelletColorHex: 0xfacc15,
    shotMassKg: 3.45,
  },
  pc_abs: {
    id: 'pc_abs',
    label: 'PC / ABS (Pare-chocs peint classe A)',
    meltTempC: 265,
    moldTempC: 70,
    peakBarSeq: 920,
    peakBarSimul: 1180,
    clampTonnes: 2300,
    cycleSec: 39,
    colorHex: 0x334155,
    pelletColorHex: 0xfde047,
    shotMassKg: 3.82,
  },
  pa6_gf30: {
    id: 'pa6_gf30',
    label: 'PA6 GF30 (Bouclier / traverse structurelle)',
    meltTempC: 285,
    moldTempC: 85,
    peakBarSeq: 1050,
    peakBarSimul: 1340,
    clampTonnes: 2550,
    cycleSec: 42,
    colorHex: 0x18181b,
    pelletColorHex: 0xfbbf24,
    shotMassKg: 4.15,
  },
};

export interface NozzleDropDef {
  id: number;
  z: number;
  yOffset: number;
  tipX: number;
  seqOpenAt: number;
}

// 5 stepped HotRunner valve-gate drops matching wrap-around bumper geometry
// Central drop #3 is offset laterally (+0.32) to stay clear of the central sprue melt inlet at z = 0
// Each tipX matches the exact outer (+X) surface of evalBumperSurface at (z, yOffset)
export const HOTRUNNER_DROPS: NozzleDropDef[] = [
  { id: 1, z: -1.72, yOffset: -0.06, tipX: -0.132, seqOpenAt: 0.46 },
  { id: 2, z: -0.88, yOffset: 0.04, tipX: 0.082, seqOpenAt: 0.21 },
  { id: 3, z: 0.32, yOffset: 0.06, tipX: 0.122, seqOpenAt: 0.0 },
  { id: 4, z: 0.88, yOffset: 0.04, tipX: 0.082, seqOpenAt: 0.21 },
  { id: 5, z: 1.72, yOffset: -0.06, tipX: -0.132, seqOpenAt: 0.46 },
];

export interface CyclePhaseInfo {
  id: 'close' | 'inject' | 'pack' | 'cool_dose' | 'open' | 'eject';
  shortLabel: string;
  label: string;
  pedagogyNote: string;
  moldOpenFactor: number; // 0 = locked closed, 1 = open
  screwPos01: number; // 0 = front (injected), 1 = rear (dosed shot ready)
  screwSpinning: boolean;
  ringValveSealed: boolean;
  fillProgress: number; // 0..1.05
  coolFactor: number; // 0..1
  ejectFactor: number; // 0..1
  pressurePct: number;
  clampPct: number;
  activeGateIndices: number[];
}

export function evaluateCyclePhase(p: number, mode: InjectionMode): CyclePhaseInfo {
  const t = ((p % 1) + 1) % 1;

  // 1. Mold Closing & Toggle Lock (0.00 -> 0.14)
  if (t < 0.14) {
    const u = t / 0.14;
    const smooth = u * u * (3 - 2 * u);
    return {
      id: 'close',
      shortLabel: '1. Fermeture',
      label: '1. Fermeture du moule & verrouillage genouillère',
      pedagogyNote:
        'Le vérin de fermeture déploie la genouillère pour plaquer le plateau mobile et développer le tonnage de verrouillage.',
      moldOpenFactor: 1 - smooth,
      screwPos01: 1,
      screwSpinning: false,
      ringValveSealed: false,
      fillProgress: 0,
      coolFactor: 0,
      ejectFactor: 0,
      pressurePct: 0,
      clampPct: u > 0.72 ? (u - 0.72) / 0.28 : 0,
      activeGateIndices: [],
    };
  }

  // 2. Injection + HotRunner Sequential Cascade (0.14 -> 0.50)
  if (t < 0.50) {
    const u = (t - 0.14) / 0.36;
    const activeGateIndices = HOTRUNNER_DROPS.map((_, idx) => idx).filter((idx) =>
      mode === 'simultaneous' ? true : u >= HOTRUNNER_DROPS[idx].seqOpenAt
    );
    const pressurePct =
      mode === 'sequential'
        ? 0.28 + 0.72 * Math.pow(u, 0.75)
        : 0.42 + 0.58 * Math.pow(u, 0.52);

    return {
      id: 'inject',
      shortLabel: '2. Injection',
      label:
        mode === 'sequential'
          ? '2. Injection vis + cascade séquentielle bloc chaud'
          : '2. Injection vis + ouverture simultanée (soudures)',
      pedagogyNote:
        mode === 'sequential'
          ? 'Le clapet anti-retour se ferme, la vis avance en piston et les 5 pointeaux HotRunner s’ouvrent en cascade derrière le front matière.'
          : 'Les 5 buses s’ouvrent ensemble : les fronts de matière se percutent au milieu des zones, créant 4 lignes de soudure.',
      moldOpenFactor: 0,
      screwPos01: 1 - u * 0.88,
      screwSpinning: false,
      ringValveSealed: true,
      fillProgress: Math.min(1.01, u * 1.04),
      coolFactor: 0,
      ejectFactor: 0,
      pressurePct,
      clampPct: 1,
      activeGateIndices,
    };
  }

  // 3. Packing / Holding & Valve Pin Shutoff (0.50 -> 0.62)
  if (t < 0.62) {
    const u = (t - 0.50) / 0.12;
    return {
      id: 'pack',
      shortLabel: '3. Maintien',
      label: '3. Maintien en pression & fermeture des pointeaux',
      pedagogyNote:
        'La vis maintient le matelas sous pression pour compenser le retrait, puis les pointeaux obturent proprement les seuils.',
      moldOpenFactor: 0,
      screwPos01: 0.12 - u * 0.08,
      screwSpinning: false,
      ringValveSealed: true,
      fillProgress: 1.05,
      coolFactor: u * 0.22,
      ejectFactor: 0,
      pressurePct: 0.74 * (1 - u * 0.45),
      clampPct: 1,
      activeGateIndices: u < 0.35 ? [0, 4] : [],
    };
  }

  // 4. Cooling in Mold + Screw Plasticizing/Dosing (0.62 -> 0.82)
  if (t < 0.82) {
    const u = (t - 0.62) / 0.20;
    const smoothDose = u * u * (3 - 2 * u);
    return {
      id: 'cool_dose',
      shortLabel: '4. Refroid. & Dosage',
      label: '4. Refroidissement pièce & dosage vis (plastification)',
      pedagogyNote:
        'L’eau régulée refroidit le pare-chocs pendant que la vis tourne, recule et prépare la prochaine dose devant le clapet ouvert.',
      moldOpenFactor: 0,
      screwPos01: 0.04 + smoothDose * 0.96,
      screwSpinning: u < 0.94,
      ringValveSealed: false,
      fillProgress: 1.05,
      coolFactor: 0.22 + u * 0.78,
      ejectFactor: 0,
      pressurePct: 0.08 * (1 - u),
      clampPct: 1 - u * 0.12,
      activeGateIndices: [],
    };
  }

  // 5. Mold Opening (0.82 -> 0.91)
  if (t < 0.91) {
    const u = (t - 0.82) / 0.09;
    const smooth = u * u * (3 - 2 * u);
    return {
      id: 'open',
      shortLabel: '5. Ouverture',
      label: '5. Repli genouillère & ouverture du moule',
      pedagogyNote:
        'Le vérin replie la genouillère et recule le plateau mobile sur les 4 colonnes chromées pour dégager le pare-chocs.',
      moldOpenFactor: smooth,
      screwPos01: 1,
      screwSpinning: false,
      ringValveSealed: false,
      fillProgress: 1.05,
      coolFactor: 1,
      ejectFactor: 0,
      pressurePct: 0,
      clampPct: 0,
      activeGateIndices: [],
    };
  }

  // 6. Ejection (0.91 -> 1.00)
  const u = (t - 0.91) / 0.09;
  const ejectWave = u < 0.62 ? u / 0.62 : 1 - (u - 0.62) / 0.38;
  return {
    id: 'eject',
    shortLabel: '6. Éjection',
    label: '6. Éjection du pare-chocs & reprise cycle',
    pedagogyNote:
      'La batterie d’éjecteurs pousse le pare-chocs hors du noyau avant la fermeture du cycle suivant.',
    moldOpenFactor: 1,
    screwPos01: 1,
    screwSpinning: false,
    ringValveSealed: false,
    fillProgress: 1.05,
    coolFactor: 1,
    ejectFactor: Math.max(0, Math.min(1, ejectWave)),
    pressurePct: 0,
    clampPct: 0,
    activeGateIndices: [],
  };
}

/**
 * Evaluate point on the sculpted automotive bumper in local coordinates
 * (centered at (0,0,0), spanning width along Z [-2.12 .. +2.12], height Y [-0.46 .. +0.46],
 * outer Class-A face pointing toward +X / hot runner, wings curving toward -X).
 */
export function evalBumperSurface(u: number, v: number): [number, number, number] {
  const s = (u - 0.5) * 2; // -1 .. +1 across width (Z)
  const t = v; // 0 (bottom splitter) .. 1 (top hood lip)

  const angle = s * 0.72;
  const z = Math.sin(angle) * 2.52;
  const baseX = Math.cos(angle) * 1.15 - 1.08;

  const y = (t - 0.5) * 0.94 + (1 - Math.abs(s)) * 0.035;
  let x = baseX + Math.sin(t * Math.PI) * 0.11;

  // Lower splitter lip
  if (t < 0.15) {
    x += (0.15 - t) * 0.42;
  }

  // Central lower radiator grille pocket
  const grilleZ = Math.max(0, 1 - Math.pow(Math.abs(s) / 0.36, 4));
  const grilleY = Math.max(0, 1 - Math.pow(Math.abs(t - 0.35) / 0.22, 3));
  x -= grilleZ * grilleY * 0.12;

  // Lateral fog-light / air-curtain recesses
  const fogL = Math.max(0, 1 - Math.pow(Math.abs(s + 0.62) / 0.14, 3));
  const fogR = Math.max(0, 1 - Math.pow(Math.abs(s - 0.62) / 0.14, 3));
  const fogY = Math.max(0, 1 - Math.pow(Math.abs(t - 0.42) / 0.17, 3));
  x -= (fogL + fogR) * fogY * 0.11;

  // Upper character crease
  x += Math.exp(-Math.pow((t - 0.75) / 0.06, 2)) * 0.04;

  return [x, y, Math.max(-2.12, Math.min(2.12, z))];
}

export function createBumperShellGeometry(): THREE.BufferGeometry {
  const cols = 128;
  const rows = 36;
  const positions: number[] = [];
  const seqDists: number[] = [];
  const simDists: number[] = [];
  const weldRisks: number[] = [];
  const indices: number[] = [];

  const thickness = 0.038;
  const frontCount = (cols + 1) * (rows + 1);

  for (let layer = 0; layer < 2; layer++) {
    const xOff = layer === 0 ? 0 : -thickness;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const [px, py, pz] = evalBumperSurface(u, v);
        positions.push(px + xOff, py, pz);

        // Sequential flow distance: smooth wave expanding outward from center drop #3
        const radial = Math.hypot(pz / 2.24, (py - 0.02) / 1.25);
        const seqDist = Math.min(0.99, radial * 0.96);

        // Simultaneous flow distance: local radial from nearest of the 5 gates
        let dMin = 999;
        let dSecond = 999;
        for (const drop of HOTRUNNER_DROPS) {
          const d = Math.hypot((pz - drop.z) / 0.54, (py - drop.yOffset) / 0.65);
          if (d < dMin) {
            dSecond = dMin;
            dMin = d;
          } else if (d < dSecond) {
            dSecond = d;
          }
        }
        const simDist = Math.min(0.99, dMin * 0.92);
        const diff = Math.abs(dSecond - dMin);
        const weldRisk = Math.max(0, 1 - diff / 0.16);

        seqDists.push(seqDist);
        simDists.push(simDist);
        weldRisks.push(weldRisk);
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + (cols + 1);
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = frontCount + r * (cols + 1) + c;
      const b = a + 1;
      const d = a + (cols + 1);
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aSeqDist', new THREE.Float32BufferAttribute(seqDists, 1));
  geo.setAttribute('aSimDist', new THREE.Float32BufferAttribute(simDists, 1));
  geo.setAttribute('aWeldRisk', new THREE.Float32BufferAttribute(weldRisks, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
