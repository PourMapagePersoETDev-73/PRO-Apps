import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  Flame,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Wrench,
} from 'lucide-react';
import { MATERIALS, type MaterialSpec } from '../../data/thermobarMaterials';
import {
  evaluateLzBending,
  evaluateTwoPartClearanceSweep,
  type LzAssemblyMode,
  type LzHeadSupportMode,
  type LzNozzleArchitecture,
} from '../../utils/lzExpansionCalc';
import { ISO_THREAD_PRESETS } from '../../utils/torqueAndBendingCalc';

interface LzBendingSimViewProps {
  onSendToDilatation?: (tempFinalC: number, lengthMm: number, label: string) => void;
  onOpenThermoBar?: () => void;
  onOpenTorque?: () => void;
  onOpenBending?: () => void;
}

const DE_PRESETS = [27, 32, 37, 42];
const DE_UPPER_PRESETS = [22, 27, 32, 37];
const DI_PRESETS = [6, 10, 14, 16, 20, 24];
const DC_PRESETS = [11, 15, 22, 24];
const TIP_BORE_PRESETS = [2, 3, 4, 6, 8];
const MELT_PRESSURE_PRESETS = [800, 1000, 1200, 1500, 1800];
const TEMP_PRESETS = [0, 20, 125, 250, 300, 320, 400];

const NUT_THREAD_PRESETS = ISO_THREAD_PRESETS.filter((p) => p.diameterMm >= 20);

const COMPARE_MAT_IDS = [
  'acier_1_2312',
  'acier_sp300',
  'acier_1_2344',
  'acier_42crmo4',
  'inox_17_4ph',
  'inox_304l',
  'inox_316l',
  'cube2',
];

/** SolidWorks Simulation FEA palette (blue -> cyan -> green -> yellow -> red) */
function feaColorForRatio(ratio: number): string {
  const t = Math.max(0, Math.min(1, ratio));
  if (t < 0.25) {
    const u = t / 0.25;
    const r = Math.round(37 + (6 - 37) * u);
    const g = Math.round(99 + (182 - 99) * u);
    const b = Math.round(235 + (212 - 235) * u);
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.5) {
    const u = (t - 0.25) / 0.25;
    const r = Math.round(6 + (34 - 6) * u);
    const g = Math.round(182 + (197 - 182) * u);
    const b = Math.round(212 + (94 - 212) * u);
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.78) {
    const u = (t - 0.5) / 0.28;
    const r = Math.round(34 + (250 - 34) * u);
    const g = Math.round(197 + (204 - 197) * u);
    const b = Math.round(94 + (21 - 94) * u);
    return `rgb(${r},${g},${b})`;
  }
  const u = (t - 0.78) / 0.22;
  const r = Math.round(250 + (220 - 250) * u);
  const g = Math.round(204 + (38 - 204) * u);
  const b = Math.round(21 + (38 - 21) * u);
  return `rgb(${r},${g},${b})`;
}

export function LzBendingSimView({
  onSendToDilatation,
  onOpenThermoBar,
  onOpenTorque,
  onOpenBending,
}: LzBendingSimViewProps) {
  // Architecture: Monobloc vs 2-Part Nozzle + Nut + Clearance
  const [architecture, setArchitecture] = useState<LzNozzleArchitecture>('monobloc');

  // L input mode: Direct L or computed from nozzle (X, Y) relative to fixed point
  const [lMode, setLMode] = useState<'direct' | 'xy'>('direct');
  const [directLMm, setDirectLMm] = useState<number>(260);
  const [nozzleXMm, setNozzleXMm] = useState<number>(180);
  const [nozzleYMm, setNozzleYMm] = useState<number>(190);
  const [anchorXMm, setAnchorXMm] = useState<number>(0);
  const [anchorYMm, setAnchorYMm] = useState<number>(0);

  const distanceLMm = useMemo(() => {
    if (lMode === 'direct') return directLMm;
    const dx = nozzleXMm - anchorXMm;
    const dy = nozzleYMm - anchorYMm;
    return Math.max(10, Math.round(Math.hypot(dx, dy) * 10) / 10);
  }, [lMode, directLMm, nozzleXMm, nozzleYMm, anchorXMm]);

  // Nozzle geometry (Z = free distance between brown manifold and blue mold)
  const [heightZMm, setHeightZMm] = useState<number>(110);
  const [dExtMm, setDExtMm] = useState<number>(37);
  const [dIntMm, setDIntMm] = useState<number>(16);
  const [contactDiamMm, setContactDiamMm] = useState<number>(15);
  const [contactHeightMm, setContactHeightMm] = useState<number>(15);
  const [tipBoreDiamMm, setTipBoreDiamMm] = useState<number>(4);
  const [syncContactHeight, setSyncContactHeight] = useState<boolean>(true);

  // Materials
  const [manifoldMatId, setManifoldMatId] = useState<string>('acier_1_2312');
  const [nozzleMatId, setNozzleMatId] = useState<string>('acier_1_2312');

  // 2-Part Nozzle & Assembly Nut parameters
  const [dExtUpperMm, setDExtUpperMm] = useState<number>(27);
  const [splitRatioPct, setSplitRatioPct] = useState<number>(40);
  const [upperPartMatId, setUpperPartMatId] = useState<string>('inox_304l');
  const [nutMatId, setNutMatId] = useState<string>('acier_1_2312');
  const [threadPresetId, setThreadPresetId] = useState<string>('m36x1.5');
  const [threadEngagementMm, setThreadEngagementMm] = useState<number>(24);
  const [muNut, setMuNut] = useState<number>(0.14);
  const [radialClearanceMm, setRadialClearanceMm] = useState<number>(0.45);
  const [appliedTorqueNm, setAppliedTorqueNm] = useState<number>(520);
  const [meltPressureBar, setMeltPressureBar] = useState<number>(1200);

  // Thermal & assembly strategy
  const [tempSimC, setTempSimC] = useState<number>(300);
  const [assemblyMode, setAssemblyMode] = useState<LzAssemblyMode>('hotrunner_half');
  const [assemblyTempC, setAssemblyTempC] = useState<number>(125);
  const [coldRefTempC, setColdRefTempC] = useState<number>(20);
  const [hotRefTempC, setHotRefTempC] = useState<number>(300);
  const [headSupportMode, setHeadSupportMode] = useState<LzHeadSupportMode>('pinned_contact');
  const [safetyFactor, setSafetyFactor] = useState<number>(1.5);

  // Simulation playback & visual magnification
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [exaggeration, setExaggeration] = useState<number>(35);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTempSimC((prev) => (prev >= 400 ? 0 : prev + 5));
    }, 90);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const manifoldMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === manifoldMatId) ?? MATERIALS[0],
    [manifoldMatId]
  );

  const nozzleMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === nozzleMatId) ?? MATERIALS[0],
    [nozzleMatId]
  );

  const upperPartMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === upperPartMatId) ?? MATERIALS[0],
    [upperPartMatId]
  );

  const nutMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === nutMatId) ?? MATERIALS[0],
    [nutMatId]
  );

  const activeThreadPreset = useMemo(
    () => NUT_THREAD_PRESETS.find((t) => t.id === threadPresetId) ?? NUT_THREAD_PRESETS[0],
    [threadPresetId]
  );

  const effectiveContactHeight = syncContactHeight ? contactDiamMm : contactHeightMm;

  const evalResult = useMemo(
    () =>
      evaluateLzBending({
        distanceLMm,
        heightZMm,
        dExtMm,
        dIntMm,
        contactDiamMm,
        contactHeightMm: effectiveContactHeight,
        tipBoreDiamMm,
        manifoldMaterial,
        nozzleMaterial,
        tempSimC,
        assemblyMode,
        assemblyTempC,
        coldRefTempC,
        hotRefTempC,
        headSupportMode,
        safetyFactor,
        architecture,
        twoPart: {
          upperMaterial: upperPartMaterial,
          nutMaterial,
          dExtUpperMm,
          splitRatio: splitRatioPct / 100,
          threadDiameterMm: activeThreadPreset.diameterMm,
          threadPitchMm: activeThreadPreset.pitchMm,
          dkmMm: activeThreadPreset.defaultDkmMm,
          engagementMm: threadEngagementMm,
          muThread: muNut,
          muHead: muNut,
          radialClearanceMm,
          appliedTorqueNm,
          meltPressureBar,
        },
      }),
    [
      distanceLMm,
      heightZMm,
      dExtMm,
      dIntMm,
      contactDiamMm,
      effectiveContactHeight,
      tipBoreDiamMm,
      manifoldMaterial,
      nozzleMaterial,
      tempSimC,
      assemblyMode,
      assemblyTempC,
      coldRefTempC,
      hotRefTempC,
      headSupportMode,
      safetyFactor,
      architecture,
      upperPartMaterial,
      nutMaterial,
      dExtUpperMm,
      splitRatioPct,
      activeThreadPreset,
      threadEngagementMm,
      muNut,
      radialClearanceMm,
      appliedTorqueNm,
      meltPressureBar,
    ]
  );

  const clearanceSweep = useMemo(() => {
    if (architecture !== 'two_part') return [];
    return evaluateTwoPartClearanceSweep({
      distanceLMm,
      heightZMm,
      dExtMm,
      dIntMm,
      contactDiamMm,
      contactHeightMm: effectiveContactHeight,
      tipBoreDiamMm,
      manifoldMaterial,
      nozzleMaterial,
      tempSimC,
      assemblyMode,
      assemblyTempC,
      coldRefTempC,
      hotRefTempC,
      headSupportMode,
      safetyFactor,
      architecture: 'two_part',
      twoPart: {
        upperMaterial: upperPartMaterial,
        nutMaterial,
        dExtUpperMm,
        splitRatio: splitRatioPct / 100,
        threadDiameterMm: activeThreadPreset.diameterMm,
        threadPitchMm: activeThreadPreset.pitchMm,
        dkmMm: activeThreadPreset.defaultDkmMm,
        engagementMm: threadEngagementMm,
        muThread: muNut,
        muHead: muNut,
        radialClearanceMm,
        appliedTorqueNm,
        meltPressureBar,
      },
    });
  }, [
    architecture,
    distanceLMm,
    heightZMm,
    dExtMm,
    dIntMm,
    contactDiamMm,
    effectiveContactHeight,
    tipBoreDiamMm,
    manifoldMaterial,
    nozzleMaterial,
    tempSimC,
    assemblyMode,
    assemblyTempC,
    coldRefTempC,
    hotRefTempC,
    headSupportMode,
    safetyFactor,
    upperPartMaterial,
    nutMaterial,
    dExtUpperMm,
    splitRatioPct,
    activeThreadPreset,
    threadEngagementMm,
    muNut,
    radialClearanceMm,
    appliedTorqueNm,
    meltPressureBar,
  ]);

  const handleSelectContactDiam = (diam: number) => {
    setContactDiamMm(diam);
    if (syncContactHeight) {
      setContactHeightMm(diam);
    }
  };

  // Temperature curve 0..400 °C comparing HotRunner half-expansion vs Cold assembly
  const curveTemps = [0, 20, 60, 100, 125, 160, 200, 250, 280, 300, 320, 350, 400];
  const curveData = useMemo(() => {
    return curveTemps.map((t) => {
      const rHotrunner = evaluateLzBending({
        distanceLMm,
        heightZMm,
        dExtMm,
        dIntMm,
        contactDiamMm,
        contactHeightMm: effectiveContactHeight,
        tipBoreDiamMm,
        manifoldMaterial,
        nozzleMaterial,
        tempSimC: t,
        assemblyMode: 'hotrunner_half',
        assemblyTempC,
        coldRefTempC,
        hotRefTempC,
        headSupportMode,
        safetyFactor,
        architecture,
        twoPart: {
          upperMaterial: upperPartMaterial,
          nutMaterial,
          dExtUpperMm,
          splitRatio: splitRatioPct / 100,
          threadDiameterMm: activeThreadPreset.diameterMm,
          threadPitchMm: activeThreadPreset.pitchMm,
          dkmMm: activeThreadPreset.defaultDkmMm,
          engagementMm: threadEngagementMm,
          muThread: muNut,
          muHead: muNut,
          radialClearanceMm,
          appliedTorqueNm,
          meltPressureBar,
        },
      });
      const rCold = evaluateLzBending({
        distanceLMm,
        heightZMm,
        dExtMm,
        dIntMm,
        contactDiamMm,
        contactHeightMm: effectiveContactHeight,
        tipBoreDiamMm,
        manifoldMaterial,
        nozzleMaterial,
        tempSimC: t,
        assemblyMode: 'competitor_cold',
        assemblyTempC,
        coldRefTempC,
        hotRefTempC,
        headSupportMode,
        safetyFactor,
        architecture: 'monobloc',
      });
      return {
        tempC: t,
        sigmaHotrunner: rHotrunner.sigmaMaxMPa,
        sigmaCold: rCold.sigmaMaxMPa,
        sigmaAdm: rHotrunner.sigmaAdmMPa,
        rp02: rHotrunner.rp02NozzleAtTemp,
        deltaHotrunner: rHotrunner.deltaBaseMm,
      };
    });
  }, [
    distanceLMm,
    heightZMm,
    dExtMm,
    dIntMm,
    contactDiamMm,
    effectiveContactHeight,
    tipBoreDiamMm,
    manifoldMaterial,
    nozzleMaterial,
    assemblyTempC,
    coldRefTempC,
    hotRefTempC,
    headSupportMode,
    safetyFactor,
    architecture,
    upperPartMaterial,
    nutMaterial,
    dExtUpperMm,
    splitRatioPct,
    activeThreadPreset,
    threadEngagementMm,
    muNut,
    radialClearanceMm,
    appliedTorqueNm,
    meltPressureBar,
  ]);

  const maxChartStress = useMemo(() => {
    const vals = curveData.flatMap((d) => [d.sigmaHotrunner, d.sigmaCold, d.sigmaAdm]);
    const peak = Math.max(200, ...vals);
    return Math.ceil(peak / 100) * 100;
  }, [curveData]);

  // Matrix comparing nozzle materials
  const matrixRows = useMemo(() => {
    return COMPARE_MAT_IDS.map((id) => MATERIALS.find((m) => m.id === id))
      .filter((m): m is MaterialSpec => Boolean(m))
      .map((mat) => {
        const rNow = evaluateLzBending({
          distanceLMm,
          heightZMm,
          dExtMm,
          dIntMm,
          contactDiamMm,
          contactHeightMm: effectiveContactHeight,
          tipBoreDiamMm,
          manifoldMaterial,
          nozzleMaterial: mat,
          tempSimC,
          assemblyMode,
          assemblyTempC,
          coldRefTempC,
          hotRefTempC,
          headSupportMode,
          safetyFactor,
          architecture,
          twoPart: {
            upperMaterial: upperPartMaterial,
            nutMaterial,
            dExtUpperMm,
            splitRatio: splitRatioPct / 100,
            threadDiameterMm: activeThreadPreset.diameterMm,
            threadPitchMm: activeThreadPreset.pitchMm,
            dkmMm: activeThreadPreset.defaultDkmMm,
            engagementMm: threadEngagementMm,
            muThread: muNut,
            muHead: muNut,
            radialClearanceMm,
            appliedTorqueNm,
            meltPressureBar,
          },
        });
        const r320 = evaluateLzBending({
          distanceLMm,
          heightZMm,
          dExtMm,
          dIntMm,
          contactDiamMm,
          contactHeightMm: effectiveContactHeight,
          tipBoreDiamMm,
          manifoldMaterial,
          nozzleMaterial: mat,
          tempSimC: 320,
          assemblyMode,
          assemblyTempC,
          coldRefTempC,
          hotRefTempC,
          headSupportMode,
          safetyFactor,
          architecture,
          twoPart: {
            upperMaterial: upperPartMaterial,
            nutMaterial,
            dExtUpperMm,
            splitRatio: splitRatioPct / 100,
            threadDiameterMm: activeThreadPreset.diameterMm,
            threadPitchMm: activeThreadPreset.pitchMm,
            dkmMm: activeThreadPreset.defaultDkmMm,
            engagementMm: threadEngagementMm,
            muThread: muNut,
            muHead: muNut,
            radialClearanceMm,
            appliedTorqueNm,
            meltPressureBar,
          },
        });
        return { mat, rNow, r320 };
      });
  }, [
    distanceLMm,
    heightZMm,
    dExtMm,
    dIntMm,
    contactDiamMm,
    effectiveContactHeight,
    tipBoreDiamMm,
    manifoldMaterial,
    tempSimC,
    assemblyMode,
    assemblyTempC,
    coldRefTempC,
    hotRefTempC,
    headSupportMode,
    safetyFactor,
    architecture,
    upperPartMaterial,
    nutMaterial,
    dExtUpperMm,
    splitRatioPct,
    activeThreadPreset,
    threadEngagementMm,
    muNut,
    radialClearanceMm,
    appliedTorqueNm,
    meltPressureBar,
  ]);

  const handleExportCsv = () => {
    const header = [
      'Temp_C',
      'Architecture',
      'L_mm',
      'Z_mm',
      'Ratio_L_Z',
      'Matiere_Distributeur',
      'Matiere_Buse',
      'Delta_HotRunner_mm',
      'Sigma_HotRunner_MPa',
      'Sigma_MontageFroid_MPa',
      'Sigma_Adm_MPa',
      'Rp02_MPa',
    ].join(';');

    const rows = curveData.map((pt) =>
      [
        pt.tempC,
        architecture,
        distanceLMm,
        heightZMm,
        evalResult.lzRatio.toFixed(2),
        manifoldMaterial.shortName,
        nozzleMaterial.shortName,
        pt.deltaHotrunner.toFixed(4),
        pt.sigmaHotrunner.toFixed(1),
        pt.sigmaCold.toFixed(1),
        pt.sigmaAdm.toFixed(1),
        pt.rp02.toFixed(0),
      ].join(';')
    );

    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_LZ_L${distanceLMm}_Z${heightZMm}_${architecture}_${nozzleMaterial.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- SolidWorks-style FEA SVG Geometry ---
  const simW = 760;
  const simH = 462;
  const fixedX = 122; // Left fixed ground anchor (nickel-gray hatch)
  const moldTopY = 44; // Top of blue fixed mold plate
  // Contact seat cylinder sits flush inside blue mold plate (same thickness/height as contact seat!)
  const seatHeightPx = Math.min(44, Math.max(22, effectiveContactHeight * 1.45));
  const moldBottomY = moldTopY + seatHeightPx; // Bottom face of blue mold ("Moule fixe")
  const nozzleBottomY = 372; // Top face of brown manifold bar
  const freeSpanPx = Math.min(285, Math.max(150, heightZMm * 1.75));
  const dynamicNozzleBottomY = moldBottomY + freeSpanPx;
  const clampedNozzleBottomY = Math.min(nozzleBottomY, dynamicNozzleBottomY);
  const manifoldHeightPx = 24;

  // Scale L cleanly inside SVG (leaving generous room on right for callouts + FEA legend)
  const baseNozzleX = Math.min(450, Math.max(295, fixedX + distanceLMm * 0.75));
  const visualLowerHalfW = Math.min(26, Math.max(11, dExtMm * 0.52));
  const visualUpperHalfW =
    architecture === 'two_part'
      ? Math.min(26, Math.max(9, dExtUpperMm * 0.52))
      : visualLowerHalfW;
  const visualMaxBodyHalfW = Math.max(visualLowerHalfW, visualUpperHalfW);
  const visualInnerHalfW = Math.min(
    Math.min(visualLowerHalfW, visualUpperHalfW) - 2.5,
    Math.max(2.5, dIntMm * 0.48)
  );
  const visualContactHalfW = Math.min(visualUpperHalfW - 1.5, Math.max(5.5, contactDiamMm * 0.52));
  const visualTipBoreHalfW = Math.max(1.2, Math.min(visualContactHalfW - 1.5, tipBoreDiamMm * 0.5));

  // Small straight cylindrical neck clearance below blue mold plate so cone never touches mold
  const neckGapPx = 9;
  const coneTopY = moldBottomY + neckGapPx;
  // Conical chamfer below the straight neck gap (connecting Øc to Øext_haut)
  const taperHeightPx = Math.min(22, Math.max(9, (visualUpperHalfW - visualContactHalfW) * 1.1));
  const coneBottomY = coneTopY + taperHeightPx;

  // Exaggerated lateral displacements in SVG pixels
  const rawBaseShiftPx = evalResult.deltaBaseMm * exaggeration;
  const clampedBaseShiftPx = Math.max(-88, Math.min(88, rawBaseShiftPx));
  const rawEffShiftPx = evalResult.effectiveDeltaMm * exaggeration;
  const clampedEffShiftPx = Math.max(-88, Math.min(88, rawEffShiftPx));
  // Radial slip absorbed inside the 2-part assembly: Partie 2 tilts coaxially into nut on Partie 1!
  const clampedSlipPx = architecture === 'two_part' ? clampedBaseShiftPx - clampedEffShiftPx : 0;
  const effShiftRatio =
    Math.abs(evalResult.effectiveDeltaMm) > 1e-6
      ? clampedEffShiftPx / evalResult.effectiveDeltaMm
      : 0;

  const prof = evalResult.profile;
  const hasVisibleStress = evalResult.sigmaMaxMPa >= 1.0;
  const feaColorCeiling = hasVisibleStress ? evalResult.sigmaMaxMPa : 100;

  const spanHeightPx = clampedNozzleBottomY - moldBottomY;
  const rawJointY = clampedNozzleBottomY - evalResult.splitYNorm * spanHeightPx;
  const jointY =
    architecture === 'two_part'
      ? Math.max(coneBottomY + 18, Math.min(clampedNozzleBottomY - 18, rawJointY))
      : clampedNozzleBottomY;

  const {
    lowerSegments,
    upperSegments,
    conePolygon,
    lowerLeftPts,
    lowerRightPts,
    upperLeftPts,
    upperRightPts,
    innerLeftLowerPath,
    innerRightLowerPath,
    innerLeftUpperPath,
    innerRightUpperPath,
    nutCenterX,
    nutCenterY,
    nutLowerX,
    nutUpperX,
  } = useMemo(() => {
    const sampleAtY = (targetY: number) => {
      const yNormTarget = Math.max(0, Math.min(1, (clampedNozzleBottomY - targetY) / spanHeightPx));
      const fIdx = yNormTarget * (prof.length - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(prof.length - 1, i0 + 1);
      const t = fIdx - i0;
      const p0 = prof[i0];
      const p1 = prof[i1];
      return {
        y: targetY,
        deflectionMm: p0.deflectionMm + t * (p1.deflectionMm - p0.deflectionMm),
        stressMPa: p0.stressMPa + t * (p1.stressMPa - p0.stressMPa),
      };
    };

    const widthUpperAtY = (yPos: number) => {
      if (yPos >= coneBottomY) return visualUpperHalfW;
      if (yPos <= coneTopY) return visualContactHalfW;
      const frac = Math.max(0, Math.min(1, (coneBottomY - yPos) / taperHeightPx));
      return visualUpperHalfW - frac * (visualUpperHalfW - visualContactHalfW);
    };

    // Internal bore tapers conically from Øint (main canal) down to 2..8 mm inside the embout!
    const innerHalfUpperAtY = (yPos: number) => {
      if (yPos >= coneBottomY) return visualInnerHalfW;
      if (yPos <= coneTopY) return visualTipBoreHalfW;
      const frac = Math.max(0, Math.min(1, (coneBottomY - yPos) / taperHeightPx));
      return visualInnerHalfW - frac * (visualInnerHalfW - visualTipBoreHalfW);
    };

    const upperBottomY = architecture === 'two_part' ? jointY : clampedNozzleBottomY;
    const upperHeightPx = Math.max(1, upperBottomY - moldBottomY);
    const slipOffsetUpperAtY = (yPos: number) => {
      if (architecture !== 'two_part' || clampedSlipPx === 0) return 0;
      // Coaxially align Partie 2 from Embout (moldBottomY) smoothly into the nut on Partie 1 (jointY)
      const t = Math.max(0, Math.min(1, (yPos - moldBottomY) / upperHeightPx));
      return t * clampedSlipPx;
    };

    const allBaseYs = prof.map((p) => clampedNozzleBottomY - p.yNorm * spanHeightPx);

    // Lower section: y in [jointY, clampedNozzleBottomY] (anchored coaxially to brown manifold)
    const lowerSegs: { pts: string; color: string }[] = [];
    let lLeft = '';
    let lRight = '';
    let inLeftLow = '';
    let inRightLow = '';

    if (architecture === 'two_part') {
      const lowYs = allBaseYs.filter((yv) => yv > jointY + 0.25 && yv < clampedNozzleBottomY - 0.25);
      lowYs.push(clampedNozzleBottomY, jointY);
      lowYs.sort((a, b) => b - a);
      const lowSamples = lowYs.map((yv) => sampleAtY(yv));

      for (let i = 0; i < lowSamples.length - 1; i++) {
        const s0 = lowSamples[i];
        const s1 = lowSamples[i + 1];
        const x0 = baseNozzleX + s0.deflectionMm * effShiftRatio + clampedSlipPx;
        const x1 = baseNozzleX + s1.deflectionMm * effShiftRatio + clampedSlipPx;
        const avgStress = (s0.stressMPa + s1.stressMPa) / 2;
        const color = hasVisibleStress ? feaColorForRatio(avgStress / feaColorCeiling) : '#2563EB';
        lowerSegs.push({
          pts: `${(x0 - visualLowerHalfW).toFixed(1)},${s0.y.toFixed(1)} ${(x0 + visualLowerHalfW).toFixed(1)},${s0.y.toFixed(1)} ${(x1 + visualLowerHalfW).toFixed(1)},${s1.y.toFixed(1)} ${(x1 - visualLowerHalfW).toFixed(1)},${s1.y.toFixed(1)}`,
          color,
        });
      }

      lLeft = lowSamples
        .map((s) => `${(baseNozzleX + s.deflectionMm * effShiftRatio + clampedSlipPx - visualLowerHalfW).toFixed(1)},${s.y.toFixed(1)}`)
        .join(' ');
      lRight = lowSamples
        .map((s) => `${(baseNozzleX + s.deflectionMm * effShiftRatio + clampedSlipPx + visualLowerHalfW).toFixed(1)},${s.y.toFixed(1)}`)
        .join(' ');
      inLeftLow = lowSamples
        .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${(baseNozzleX + s.deflectionMm * effShiftRatio + clampedSlipPx - visualInnerHalfW).toFixed(1)} ${s.y.toFixed(1)}`)
        .join(' ');
      inRightLow = lowSamples
        .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${(baseNozzleX + s.deflectionMm * effShiftRatio + clampedSlipPx + visualInnerHalfW).toFixed(1)} ${s.y.toFixed(1)}`)
        .join(' ');
    }

    // Upper section (or full monobloc): y in [moldBottomY, upperBottomY]
    const upYs = allBaseYs.filter((yv) => yv > moldBottomY + 0.25 && yv < upperBottomY - 0.25);
    upYs.push(upperBottomY, moldBottomY);
    if (!upYs.some((yv) => Math.abs(yv - coneBottomY) < 0.25) && coneBottomY < upperBottomY) {
      upYs.push(coneBottomY);
    }
    if (!upYs.some((yv) => Math.abs(yv - coneTopY) < 0.25) && coneTopY < upperBottomY) {
      upYs.push(coneTopY);
    }
    upYs.sort((a, b) => b - a);
    const upSamples = upYs.map((yv) => sampleAtY(yv));

    const upperSegs: { pts: string; color: string }[] = [];
    for (let i = 0; i < upSamples.length - 1; i++) {
      const s0 = upSamples[i];
      const s1 = upSamples[i + 1];
      const hw0 = widthUpperAtY(s0.y);
      const hw1 = widthUpperAtY(s1.y);
      const x0 = baseNozzleX + s0.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s0.y);
      const x1 = baseNozzleX + s1.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s1.y);
      const avgStress = (s0.stressMPa + s1.stressMPa) / 2;
      const color = hasVisibleStress ? feaColorForRatio(avgStress / feaColorCeiling) : '#2563EB';
      upperSegs.push({
        pts: `${(x0 - hw0).toFixed(1)},${s0.y.toFixed(1)} ${(x0 + hw0).toFixed(1)},${s0.y.toFixed(1)} ${(x1 + hw1).toFixed(1)},${s1.y.toFixed(1)} ${(x1 - hw1).toFixed(1)},${s1.y.toFixed(1)}`,
        color,
      });
    }

    const uLeft = upSamples
      .map((s) => `${(baseNozzleX + s.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s.y) - widthUpperAtY(s.y)).toFixed(1)},${s.y.toFixed(1)}`)
      .join(' ');
    const uRight = upSamples
      .map((s) => `${(baseNozzleX + s.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s.y) + widthUpperAtY(s.y)).toFixed(1)},${s.y.toFixed(1)}`)
      .join(' ');
    const inLeftUp = upSamples
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${(baseNozzleX + s.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s.y) - innerHalfUpperAtY(s.y)).toFixed(1)} ${s.y.toFixed(1)}`)
      .join(' ');
    const inRightUp = upSamples
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${(baseNozzleX + s.deflectionMm * effShiftRatio + slipOffsetUpperAtY(s.y) + innerHalfUpperAtY(s.y)).toFixed(1)} ${s.y.toFixed(1)}`)
      .join(' ');

    const sConeBot = sampleAtY(coneBottomY);
    const sConeTop = sampleAtY(coneTopY);
    const xBot = baseNozzleX + sConeBot.deflectionMm * effShiftRatio + slipOffsetUpperAtY(coneBottomY);
    const xTop = baseNozzleX + sConeTop.deflectionMm * effShiftRatio + slipOffsetUpperAtY(coneTopY);
    const conePts = `${(xBot - visualUpperHalfW).toFixed(1)},${coneBottomY.toFixed(1)} ${(xBot + visualUpperHalfW).toFixed(1)},${coneBottomY.toFixed(1)} ${(xTop + visualContactHalfW).toFixed(1)},${coneTopY.toFixed(1)} ${(xTop - visualContactHalfW).toFixed(1)},${coneTopY.toFixed(1)}`;

    const sJoint = sampleAtY(jointY);
    const jLowX = baseNozzleX + sJoint.deflectionMm * effShiftRatio + clampedSlipPx;
    const jUpX = jLowX;

    return {
      lowerSegments: lowerSegs,
      upperSegments: upperSegs,
      conePolygon: conePts,
      lowerLeftPts: lLeft,
      lowerRightPts: lRight,
      upperLeftPts: uLeft,
      upperRightPts: uRight,
      innerLeftLowerPath: inLeftLow,
      innerRightLowerPath: inRightLow,
      innerLeftUpperPath: inLeftUp,
      innerRightUpperPath: inRightUp,
      nutCenterX: jLowX,
      nutCenterY: jointY,
      nutLowerX: jLowX,
      nutUpperX: jUpX,
    };
  }, [
    prof,
    architecture,
    clampedNozzleBottomY,
    moldBottomY,
    jointY,
    spanHeightPx,
    coneBottomY,
    coneTopY,
    taperHeightPx,
    baseNozzleX,
    effShiftRatio,
    clampedSlipPx,
    visualLowerHalfW,
    visualUpperHalfW,
    visualInnerHalfW,
    visualContactHalfW,
    visualTipBoreHalfW,
    hasVisibleStress,
    feaColorCeiling,
  ]);

  // Chart SVG dimensions (0..400 °C)
  const CW = 720;
  const CH = 250;
  const cPadL = 62;
  const cPadR = 22;
  const cPadT = 18;
  const cPadB = 34;
  const cPlotW = CW - cPadL - cPadR;
  const cPlotH = CH - cPadT - cPadB;
  const xForTemp = (t: number) => cPadL + (t / 400) * cPlotW;
  const yForStress = (s: number) =>
    cPadT + cPlotH - (Math.min(maxChartStress, s) / maxChartStress) * cPlotH;

  const statusBadgeClass =
    evalResult.status === 'conforme'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : evalResult.status === 'limite'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-red-50 text-red-700 border-red-200';

  const lzBarPct = Math.min(100, (evalResult.lzRatio / 3.5) * 100);

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <Activity className="w-5 h-5 text-sky-600" />
              <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
                L/Z &amp; Flexion Dilatation
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a href="#lz-sim-view" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Simulateur RDM
              </a>
              <a href="#lz-demi-dilatation" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Demi-dilatation L/Z
              </a>
              <a href="#lz-courbe" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Courbe 0–400 °C
              </a>
              <a href="#lz-matrice" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Comparatif matières
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenBending && (
              <button
                type="button"
                onClick={onOpenBending}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5 text-indigo-600" />
                <span>Flexion Tube</span>
              </button>
            )}
            {onOpenTorque && (
              <button
                type="button"
                onClick={onOpenTorque}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>Serrage Écrou</span>
              </button>
            )}
            {onOpenThermoBar && (
              <button
                type="button"
                onClick={onOpenThermoBar}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5 text-blue-600" />
                <span>ThermoBar</span>
              </button>
            )}
            {onSendToDilatation && (
              <button
                type="button"
                onClick={() =>
                  onSendToDilatation(
                    tempSimC,
                    distanceLMm,
                    `Distributeur ${manifoldMaterial.shortName} (L=${distanceLMm} mm · Z=${heightZMm} mm)`
                  )
                }
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Dilatation ΔL</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Parameter Summary Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-700">
            <span className="font-bold text-slate-950">
              {architecture === 'two_part' ? 'Buse 2 parties + Écrou' : 'Buse Monobloc'} ·{' '}
              {nozzleMaterial.shortName}
            </span>
            <span className="text-slate-300">·</span>
            <span>
              L = <strong className="font-mono text-slate-900">{distanceLMm} mm</strong>
              {lMode === 'xy' && (
                <span className="text-slate-500 font-mono">
                  {' '}
                  (X={nozzleXMm}, Y={nozzleYMm})
                </span>
              )}
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Z = <strong className="font-mono text-slate-900">{heightZMm} mm</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              L/Z ={' '}
              <strong className="font-mono text-sky-800">{evalResult.lzRatio.toFixed(2)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span className="font-mono">
              {architecture === 'two_part'
                ? `Ø${dExtMm}→Ø${dExtUpperMm} / Ø${dIntMm} · ${meltPressureBar} bar`
                : `Ø${dExtMm}/${dIntMm} (Siège Ø${contactDiamMm}×${effectiveContactHeight})`}
            </span>
            <span className="text-slate-300">·</span>
            <span className="font-mono font-bold text-slate-950">T = {tempSimC} °C</span>
            <span className="text-slate-300">·</span>
            <span className={`font-semibold px-2 py-0.5 rounded border ${statusBadgeClass}`}>
              {evalResult.statusLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded border transition-colors cursor-pointer ${
                isPlaying
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-[#0B192C] text-white border-[#0B192C] hover:bg-sky-700'
              }`}
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isPlaying ? 'Pause 0→400°C' : 'Animer 0→400°C'}</span>
            </button>
            {TEMP_PRESETS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setTempSimC(t);
                }}
                className={`px-2 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                  tempSimC === t
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {t === assemblyTempC && assemblyMode === 'hotrunner_half' ? `${t}° (Neutre)` : `${t}°C`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="lz-sim-view" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: Inputs */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Architecture selector: Monobloc vs 2-Part Nozzle + Nut */}
            <div className="p-4 space-y-2.5 bg-slate-50/70">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-600" />
                <span>Architecture buse</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setArchitecture('monobloc')}
                  className={`py-2 px-2 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                    architecture === 'monobloc'
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Buse Monobloc
                </button>
                <button
                  type="button"
                  onClick={() => setArchitecture('two_part')}
                  className={`py-2 px-2 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                    architecture === 'two_part'
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  2 Parties + Jeu &amp; Écrou
                </button>
              </div>
            </div>

            {/* L & Z (with Direct L or X/Y Nozzle coordinate calculator) */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Géométrie L / Z
                </label>
                <span className="text-xs font-mono font-bold text-sky-800">
                  L/Z = {evalResult.lzRatio.toFixed(2)}
                </span>
              </div>

              {/* Mode Saisie L : Direct vs X/Y */}
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setLMode('direct')}
                  className={`py-1 font-semibold rounded transition-colors cursor-pointer ${
                    lMode === 'direct' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Saisie directe L
                </button>
                <button
                  type="button"
                  onClick={() => setLMode('xy')}
                  className={`py-1 font-semibold rounded transition-colors cursor-pointer ${
                    lMode === 'xy' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Calcul par (X, Y) buse
                </button>
              </div>

              {lMode === 'direct' ? (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="lz-dist-l" className="text-xs font-medium text-slate-700">
                      Distance L au point fixe (mm)
                    </label>
                    <input
                      id="lz-dist-l"
                      type="number"
                      min={20}
                      max={800}
                      step={5}
                      value={directLMm}
                      onChange={(e) => setDirectLMm(Math.max(20, Number(e.target.value) || 20))}
                      className="w-20 px-2 py-1 text-xs font-mono text-right bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={500}
                    step={5}
                    value={Math.min(500, directLMm)}
                    onChange={(e) => setDirectLMm(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                </div>
              ) : (
                <div className="bg-sky-50/70 border border-sky-200 rounded-md p-2.5 space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-medium text-slate-700 block mb-0.5">
                        Position X buse (mm)
                      </label>
                      <input
                        type="number"
                        step={5}
                        value={nozzleXMm}
                        onChange={(e) => setNozzleXMm(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1 font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-700 block mb-0.5">
                        Position Y buse (mm)
                      </label>
                      <input
                        type="number"
                        step={5}
                        value={nozzleYMm}
                        onChange={(e) => setNozzleYMm(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1 font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-0.5">
                        Point fixe X₀ (mm)
                      </label>
                      <input
                        type="number"
                        step={5}
                        value={anchorXMm}
                        onChange={(e) => setAnchorXMm(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1 font-mono text-slate-700 bg-white border border-slate-200 rounded"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-0.5">
                        Point fixe Y₀ (mm)
                      </label>
                      <input
                        type="number"
                        step={5}
                        value={anchorYMm}
                        onChange={(e) => setAnchorYMm(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1 font-mono text-slate-700 bg-white border border-slate-200 rounded"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-sky-200/80">
                    <span className="text-[11px] text-sky-950 font-medium">
                      L = √((X−X₀)² + (Y−Y₀)²)
                    </span>
                    <span className="font-mono font-extrabold text-sky-800">
                      {distanceLMm.toFixed(1)} mm
                    </span>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="lz-height-z" className="text-xs font-medium text-slate-700">
                    Hauteur libre Z (distributeur ↔ moule)
                  </label>
                  <input
                    id="lz-height-z"
                    type="number"
                    min={25}
                    max={500}
                    step={5}
                    value={heightZMm}
                    onChange={(e) => setHeightZMm(Math.max(25, Number(e.target.value) || 25))}
                    className="w-20 px-2 py-1 text-xs font-mono text-right bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <input
                  type="range"
                  min={40}
                  max={300}
                  step={5}
                  value={Math.min(300, heightZMm)}
                  onChange={(e) => setHeightZMm(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setLMode('direct');
                    setDirectLMm(180);
                    setHeightZMm(110);
                  }}
                  className="py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                >
                  L/Z = 1,64
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLMode('direct');
                    setDirectLMm(260);
                    setHeightZMm(110);
                  }}
                  className="py-1 text-[11px] font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded cursor-pointer"
                >
                  L/Z = 2,36
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLMode('direct');
                    setDirectLMm(340);
                    setHeightZMm(105);
                  }}
                  className="py-1 text-[11px] font-medium text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                >
                  L/Z = 3,24
                </button>
              </div>
            </div>

            {/* Hollow Nozzle Dimensions & Contact Cylinder */}
            <div className="p-4 space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 block">
                Corps buse creuse &amp; Siège moule
              </label>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-700 font-medium">
                    {architecture === 'two_part'
                      ? 'Ø ext. Partie 1 — bas distributeur (mm)'
                      : 'Ø extérieur buse (mm)'}
                  </span>
                  <input
                    type="number"
                    min={14}
                    max={90}
                    step={1}
                    value={dExtMm}
                    onChange={(e) => setDExtMm(Math.max(14, Number(e.target.value) || 14))}
                    className="w-16 px-2 py-1 text-xs font-mono text-right border border-slate-300 rounded"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {DE_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDExtMm(v)}
                      className={`py-1 text-xs font-mono rounded border cursor-pointer ${
                        dExtMm === v
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      Ø{v}
                    </button>
                  ))}
                </div>
              </div>

              {architecture === 'two_part' && (
                <div className="bg-sky-50/70 border border-sky-200 rounded-md p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-sky-950 font-semibold">
                      Ø ext. Partie 2 — haut nez (mm)
                    </span>
                    <input
                      type="number"
                      min={12}
                      max={90}
                      step={1}
                      value={dExtUpperMm}
                      onChange={(e) => setDExtUpperMm(Math.max(12, Number(e.target.value) || 12))}
                      className="w-16 px-2 py-0.5 text-xs font-mono text-right bg-white border border-sky-300 rounded"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DE_UPPER_PRESETS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setDExtUpperMm(v)}
                        className={`py-1 text-xs font-mono rounded border cursor-pointer ${
                          dExtUpperMm === v
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Ø{v}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-sky-900 mb-0.5">
                      <span>Hauteur jonction / écrou</span>
                      <span className="font-mono font-bold">
                        {evalResult.splitHeightMm.toFixed(0)} mm ({splitRatioPct}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={25}
                      max={65}
                      step={5}
                      value={splitRatioPct}
                      onChange={(e) => setSplitRatioPct(Number(e.target.value))}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-700 font-medium">Ø intérieur canal (6–24 mm)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step={1}
                    value={dIntMm}
                    onChange={(e) => setDIntMm(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 px-2 py-1 text-xs font-mono text-right border border-slate-300 rounded"
                  />
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {DI_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDIntMm(v)}
                      className={`py-1 text-[11px] font-mono rounded border cursor-pointer ${
                        dIntMm === v
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-700 font-medium">
                    Embout (siège moule) Øc (mm)
                  </span>
                  <input
                    type="number"
                    min={6}
                    max={60}
                    step={1}
                    value={contactDiamMm}
                    onChange={(e) => handleSelectContactDiam(Math.max(6, Number(e.target.value) || 6))}
                    className="w-16 px-2 py-1 text-xs font-mono text-right border border-slate-300 rounded"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {DC_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleSelectContactDiam(v)}
                      className={`py-1 text-xs font-mono rounded border cursor-pointer ${
                        contactDiamMm === v
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      Ø{v}
                    </button>
                  ))}
                </div>

                {/* Conical tip orifice inside embout (2 to 8 mm) */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-700 font-medium">
                      Trou embout en cône (2–8 mm)
                    </span>
                    <input
                      type="number"
                      min={1.5}
                      max={12}
                      step={0.5}
                      value={tipBoreDiamMm}
                      onChange={(e) => setTipBoreDiamMm(Math.max(1.5, Number(e.target.value) || 2))}
                      className="w-16 px-2 py-0.5 text-xs font-mono text-right border border-slate-300 rounded"
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {TIP_BORE_PRESETS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setTipBoreDiamMm(v)}
                        className={`py-1 text-[11px] font-mono rounded border cursor-pointer ${
                          tipBoreDiamMm === v
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Ø{v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncContactHeight}
                      onChange={(e) => {
                        setSyncContactHeight(e.target.checked);
                        if (e.target.checked) setContactHeightMm(contactDiamMm);
                      }}
                      className="rounded border-slate-300 text-sky-600"
                    />
                    <span>Hauteur embout = Øc ({effectiveContactHeight} mm)</span>
                  </label>
                  {!syncContactHeight && (
                    <input
                      type="number"
                      min={4}
                      max={80}
                      value={contactHeightMm}
                      onChange={(e) => setContactHeightMm(Math.max(4, Number(e.target.value) || 4))}
                      className="w-16 px-2 py-0.5 text-xs font-mono text-right border border-slate-300 rounded"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Materials */}
            <div className="p-4 space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 block">
                Matières (Distributeur &amp; Buse)
              </label>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-amber-900">Distributeur (barre marron)</span>
                  <span className="font-mono text-slate-500">
                    α = {evalResult.alphaManifoldMicroPerK.toFixed(1)}×10⁻⁶ K⁻¹
                  </span>
                </div>
                <select
                  value={manifoldMatId}
                  onChange={(e) => setManifoldMatId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {MATERIALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (α={(m.alphaMicroPerK ?? 12).toFixed(1)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800">
                    {architecture === 'two_part' ? 'Buse Partie 1 (corps fileté)' : 'Buse creuse (barre verticale)'}
                  </span>
                  <span className="font-mono text-slate-500">
                    E={evalResult.eNozzleGPa.toFixed(0)} GPa · Rp={evalResult.rp02NozzleAtTemp.toFixed(0)}
                  </span>
                </div>
                <select
                  value={nozzleMatId}
                  onChange={(e) => setNozzleMatId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {MATERIALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2-Part Nozzle + Clearance + Assembly Nut + Leak Torque Configurator */}
            {architecture === 'two_part' && (
              <div className="p-4 space-y-3 bg-sky-50/60">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wide text-sky-900 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-700" />
                    <span>Serrage Écrou, Jeu &amp; Pression</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setRadialClearanceMm(
                        Math.ceil((evalResult.recommendedMinClearanceMm + 0.05) * 100) / 100
                      )
                    }
                    className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                  >
                    Jeu auto (≥ {evalResult.recommendedMinClearanceMm.toFixed(2)} mm)
                  </button>
                </div>

                {/* Applied Nut Torque (Variable!) */}
                <div className="bg-white border border-sky-200 rounded-md p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">Couple de serrage écrou (N·m)</span>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      step={10}
                      value={appliedTorqueNm}
                      onChange={(e) => setAppliedTorqueNm(Math.max(0, Number(e.target.value) || 0))}
                      className="w-20 px-2 py-0.5 text-xs font-mono font-bold text-right border border-slate-300 rounded"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(500, Math.ceil(((evalResult.nutTorqueResult?.torqueMaxNm ?? 750) * 1.25) / 10) * 10)}
                    step={5}
                    value={appliedTorqueNm}
                    onChange={(e) => setAppliedTorqueNm(Number(e.target.value))}
                    className="w-full accent-sky-700 cursor-pointer"
                  />
                  {evalResult.leakAnalysis && (
                    <div className="grid grid-cols-3 gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setAppliedTorqueNm(Math.round(evalResult.leakAnalysis!.torqueMinSealNm))
                        }
                        className="py-1 px-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded font-semibold cursor-pointer"
                      >
                        Seuil ({evalResult.leakAnalysis.torqueMinSealNm.toFixed(0)})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAppliedTorqueNm(
                            Math.round(evalResult.leakAnalysis!.torqueMaxVdiNm * 0.85)
                          )
                        }
                        className="py-1 px-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded font-semibold cursor-pointer"
                      >
                        85% VDI ({(evalResult.leakAnalysis.torqueMaxVdiNm * 0.85).toFixed(0)})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAppliedTorqueNm(Math.round(evalResult.leakAnalysis!.torqueMaxVdiNm))
                        }
                        className="py-1 px-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded font-semibold cursor-pointer"
                      >
                        Max ({evalResult.leakAnalysis.torqueMaxVdiNm.toFixed(0)})
                      </button>
                    </div>
                  )}
                </div>

                {/* Melt Pressure (1200 bar default) */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-800">Pression plastique canal (bar)</span>
                    <input
                      type="number"
                      min={0}
                      max={3000}
                      step={50}
                      value={meltPressureBar}
                      onChange={(e) => setMeltPressureBar(Math.max(0, Number(e.target.value) || 0))}
                      className="w-20 px-2 py-1 text-xs font-mono text-right bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {MELT_PRESSURE_PRESETS.map((pBar) => (
                      <button
                        key={pBar}
                        type="button"
                        onClick={() => setMeltPressureBar(pBar)}
                        className={`py-1 text-[11px] font-mono rounded border cursor-pointer ${
                          meltPressureBar === pBar
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {pBar}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-800">
                      Jeu / Frettage 2 parties (mm)
                      <span className="block text-[10px] font-normal text-slate-500">
                        Négatif = emmanché serré (frettage) · Positif = jeu libre
                      </span>
                    </span>
                    <input
                      type="number"
                      min={-0.6}
                      max={1.5}
                      step={0.05}
                      value={radialClearanceMm}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          setRadialClearanceMm(Math.max(-0.6, Math.min(1.5, val)));
                        }
                      }}
                      className={`w-20 px-2 py-1 text-xs font-mono font-bold text-right bg-white border rounded ${
                        radialClearanceMm < 0
                          ? 'border-indigo-400 text-indigo-900'
                          : 'border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <input
                    type="range"
                    min={-0.55}
                    max={1.2}
                    step={0.05}
                    value={Math.max(-0.55, Math.min(1.2, radialClearanceMm))}
                    onChange={(e) => setRadialClearanceMm(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                  <div className="grid grid-cols-3 gap-1 mt-1.5 text-[10.5px]">
                    {[
                      { val: -0.35, label: 'Fretté -0,35' },
                      { val: -0.2, label: 'Fretté -0,20' },
                      { val: -0.05, label: 'Serré -0,05' },
                      { val: 0.1, label: 'Jeu +0,10' },
                      { val: 0.45, label: 'Jeu +0,45' },
                      { val: 1.0, label: 'Jeu +1,00' },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setRadialClearanceMm(preset.val)}
                        className={`py-1 px-1 font-mono font-semibold rounded border cursor-pointer ${
                          Math.abs(radialClearanceMm - preset.val) < 0.01
                            ? preset.val < 0
                              ? 'bg-indigo-700 text-white border-indigo-700'
                              : 'bg-sky-700 text-white border-sky-700'
                            : preset.val < 0
                            ? 'bg-indigo-50/70 text-indigo-900 border-indigo-200 hover:bg-indigo-100'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[11px] font-medium text-slate-700 block mb-1">
                      Matière Partie 2 (Nez)
                    </span>
                    <select
                      value={upperPartMatId}
                      onChange={(e) => setUpperPartMatId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    >
                      {MATERIALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-700 block mb-1">
                      Matière Écrou assemblage
                    </span>
                    <select
                      value={nutMatId}
                      onChange={(e) => setNutMatId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    >
                      {MATERIALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="col-span-2">
                    <span className="text-[11px] font-medium text-slate-700 block mb-1">
                      Filetage écrou
                    </span>
                    <select
                      value={threadPresetId}
                      onChange={(e) => setThreadPresetId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    >
                      {NUT_THREAD_PRESETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-700 block mb-1">
                      Prise Le (mm)
                    </span>
                    <input
                      type="number"
                      min={6}
                      max={80}
                      step={2}
                      value={threadEngagementMm}
                      onChange={(e) => setThreadEngagementMm(Math.max(6, Number(e.target.value) || 6))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-700">Frottement filets μ</span>
                  <div className="flex items-center gap-1">
                    {[0.1, 0.14, 0.2].map((mu) => (
                      <button
                        key={mu}
                        type="button"
                        onClick={() => setMuNut(mu)}
                        className={`px-2 py-0.5 font-mono rounded border cursor-pointer ${
                          muNut === mu
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {mu.toFixed(2)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Thermal Regime & Assembly Strategy */}
            <div className="p-4 space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Température simulée (0 → 400 °C)
                  </label>
                  <span className="text-xs font-mono font-bold text-slate-900">{tempSimC} °C</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Curseur de test à l’instant T (visualise la dilatation et la flexion en cours).
                </p>
              </div>

              <input
                type="range"
                min={0}
                max={400}
                step={5}
                value={tempSimC}
                onChange={(e) => {
                  setIsPlaying(false);
                  setTempSimC(Number(e.target.value));
                }}
                className="w-full accent-sky-600 cursor-pointer"
              />

              <div className="grid grid-cols-3 gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTempSimC(coldRefTempC);
                  }}
                  className={`py-1 px-1.5 rounded border font-medium cursor-pointer ${
                    tempSimC === coldRefTempC
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Froid {coldRefTempC}°C
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTempSimC(evalResult.effectiveAsmTempC);
                  }}
                  className={`py-1 px-1.5 rounded border font-medium cursor-pointer ${
                    tempSimC === evalResult.effectiveAsmTempC
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Neutre {evalResult.effectiveAsmTempC}°C
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTempSimC(hotRefTempC);
                  }}
                  className={`py-1 px-1.5 rounded border font-medium cursor-pointer ${
                    tempSimC === hotRefTempC
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Chaud {hotRefTempC}°C
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAssemblyMode('hotrunner_half')}
                  className={`px-2 py-2 text-xs font-bold rounded-md border text-center cursor-pointer transition-colors ${
                    assemblyMode === 'hotrunner_half'
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  HotRunner ½ Dilatation
                </button>
                <button
                  type="button"
                  onClick={() => setAssemblyMode('competitor_cold')}
                  className={`px-2 py-2 text-xs font-bold rounded-md border text-center cursor-pointer transition-colors ${
                    assemblyMode === 'competitor_cold'
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Montage à froid ({coldRefTempC}°C)
                </button>
              </div>

              {assemblyMode === 'hotrunner_half' && (
                <div className="bg-sky-50/80 border border-sky-200 rounded-md p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-sky-950">
                      T° d’assemblage / bridage (δ = 0)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAssemblyTempC(Math.round((coldRefTempC + hotRefTempC) / 2))}
                      className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                    >
                      Auto milieu ({Math.round((coldRefTempC + hotRefTempC) / 2)}°C)
                    </button>
                  </div>
                  <p className="text-[11px] text-sky-900/80 leading-snug">
                    Température où le système est serré sans flexion (ex. ~125–170 °C selon le plastique).
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={20}
                      max={220}
                      step={5}
                      value={assemblyTempC}
                      onChange={(e) => setAssemblyTempC(Number(e.target.value))}
                      className="flex-1 accent-sky-600 cursor-pointer"
                    />
                    <span className="w-14 text-right text-xs font-mono font-bold text-sky-900">
                      {assemblyTempC} °C
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700">
                  Plage mini / maxi du cycle (références)
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-1">
                      T° froid mini (°C)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={coldRefTempC}
                      onChange={(e) => setColdRefTempC(Number(e.target.value) || 0)}
                      className="w-full px-2 py-1 font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-1">
                      T° injection / service (°C)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={400}
                      value={hotRefTempC}
                      onChange={(e) => setHotRefTempC(Number(e.target.value) || 250)}
                      className="w-full px-2 py-1 font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-700 block">
                  Liaison tête de buse (siège moule fixe)
                </span>
                <select
                  value={headSupportMode}
                  onChange={(e) => setHeadSupportMode(e.target.value as LzHeadSupportMode)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="pinned_contact">
                    Appui cylindrique court (Encastrée pied / Appuyée siège)
                  </option>
                  <option value="guided_fixed">
                    Guidage long rigide (Bi-encastrée, flexion en S)
                  </option>
                </select>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 block mb-1">
                  Coefficient de sécurité S = {safetyFactor}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1.25, 1.5, 2.0].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSafetyFactor(s)}
                      className={`py-1 text-xs font-mono rounded border cursor-pointer ${
                        safetyFactor === s
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      S = {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT MAIN PANEL */}
          <div className="lg:col-span-8 space-y-5">
            {/* Warning Banner with 1-click upgrade to 2-part nozzle */}
            {(evalResult.geometryWarning || evalResult.lzStatus === 'impossible') && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
                <div className="flex items-start gap-2.5 max-w-2xl">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    {evalResult.geometryWarning && (
                      <p className="font-semibold">{evalResult.geometryWarning}</p>
                    )}
                    {evalResult.lzStatus === 'impossible' && (
                      <p>
                        <strong>L/Z = {evalResult.lzRatio.toFixed(2)} ≥ 3,0 :</strong>{' '}
                        {evalResult.lzExplanation}
                      </p>
                    )}
                  </div>
                </div>
                {architecture === 'monobloc' && evalResult.lzStatus === 'impossible' && (
                  <button
                    type="button"
                    onClick={() => setArchitecture('two_part')}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Passer en Buse 2 parties + Jeu →
                  </button>
                )}
              </div>
            )}

            {/* 4 Key KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {/* Ratio L/Z */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <span>Rapport L / Z</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      evalResult.lzStatus === 'impossible'
                        ? 'bg-red-100 text-red-700'
                        : evalResult.lzStatus === 'two_part_ok'
                        ? 'bg-emerald-100 text-emerald-800'
                        : evalResult.lzStatus === 'hotrunner_half_ok'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {architecture === 'two_part'
                      ? '2 Parties'
                      : evalResult.lzRatio < 3
                      ? '< 3 OK'
                      : '≥ 3 KO'}
                  </span>
                </div>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
                  {evalResult.lzRatio.toFixed(2)}
                </p>
                <div className="relative h-2.5 rounded-full overflow-hidden bg-slate-200 flex">
                  <div className="h-full bg-emerald-500" style={{ width: `${(2.0 / 3.5) * 100}%` }} />
                  <div className="h-full bg-sky-500" style={{ width: `${(1.0 / 3.5) * 100}%` }} />
                  <div className="h-full bg-red-500" style={{ width: `${(0.5 / 3.5) * 100}%` }} />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-slate-950"
                    style={{ left: `calc(${lzBarPct}% - 2px)` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>0</span>
                  <span>2.0 (Conc.)</span>
                  <span>3.0 (HotRunner)</span>
                </div>
              </div>

              {/* Max Bending Stress */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Contrainte flexion σ_max
                </p>
                <p
                  className={`text-2xl font-extrabold font-mono tabular-nums ${
                    evalResult.sigmaMaxMPa > evalResult.sigmaAdmMPa
                      ? 'text-red-700'
                      : 'text-slate-950'
                  }`}
                >
                  {evalResult.sigmaMaxMPa.toFixed(1)}{' '}
                  <span className="text-xs font-medium text-slate-500">MPa</span>
                </p>
                <p className="text-xs text-slate-600 truncate" title={evalResult.criticalLocation}>
                  Zone : <strong className="text-slate-800">{evalResult.criticalLocation}</strong>
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  σ_adm = {evalResult.sigmaAdmMPa.toFixed(0)} MPa ({evalResult.utilizationPct.toFixed(0)} %)
                </p>
              </div>

              {/* Imposed Displacement & Lateral Force */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Dilatation δ(T) &amp; Effort F
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
                  {evalResult.deltaBaseMm >= 0 ? '+' : ''}
                  {evalResult.deltaBaseMm.toFixed(3)}{' '}
                  <span className="text-xs font-medium text-slate-500">mm</span>
                </p>
                <p className="text-xs text-slate-700 font-mono">
                  F = <strong>{evalResult.lateralForceN.toFixed(0)} N</strong>
                  {architecture === 'two_part' && (
                    <span className="text-emerald-700">
                      {' '}
                      (δ_eff {evalResult.effectiveDeltaMm.toFixed(2)} mm)
                    </span>
                  )}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Matage siège : {evalResult.contactBearingPressureMPa.toFixed(1)} MPa
                </p>
              </div>

              {/* HotRunner Advantage or 2-Part Sealing & Torque Summary */}
              {architecture === 'two_part' && evalResult.leakAnalysis ? (
                <div className="bg-[#0B192C] text-white border border-slate-800 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide">
                    <span className="text-sky-400">Étanchéité @ {meltPressureBar} bar</span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        evalResult.leakAnalysis.leakStatus === 'sealed'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : evalResult.leakAnalysis.leakStatus === 'tight_margin'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-red-500/25 text-red-300'
                      }`}
                    >
                      {evalResult.leakAnalysis.leakStatus === 'sealed' ||
                      evalResult.leakAnalysis.leakStatus === 'tight_margin'
                        ? 'ÉTANCHE'
                        : 'FUITE'}
                    </span>
                  </div>
                  <p
                    className={`text-2xl font-extrabold font-mono tabular-nums ${
                      evalResult.leakAnalysis.leakStatus === 'sealed'
                        ? 'text-emerald-400'
                        : evalResult.leakAnalysis.leakStatus === 'tight_margin'
                        ? 'text-amber-300'
                        : 'text-red-400'
                    }`}
                  >
                    {appliedTorqueNm}{' '}
                    <span className="text-xs font-medium text-slate-300">
                      / {evalResult.leakAnalysis.torqueMinSealNm.toFixed(0)} N·m mini
                    </span>
                  </p>
                  <p className="text-xs text-slate-200 font-mono">
                    p_eff ={' '}
                    <strong
                      className={
                        evalResult.leakAnalysis.effectiveContactPressureMPa >=
                        evalResult.leakAnalysis.requiredSealPressureMPa
                          ? 'text-emerald-300'
                          : 'text-red-300'
                      }
                    >
                      {evalResult.leakAnalysis.effectiveContactPressureMPa.toFixed(1)}
                    </strong>{' '}
                    / {evalResult.leakAnalysis.requiredSealPressureMPa.toFixed(1)} MPa
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {evalResult.leakAnalysis.isFretted
                      ? `Fretté ${radialClearanceMm.toFixed(2)} mm (+${evalResult.leakAnalysis.shrinkFitSealBonusMPa.toFixed(0)} MPa)`
                      : `Jeu +${radialClearanceMm.toFixed(2)} mm · Débit fuite ${evalResult.leakAnalysis.leakFlowCm3PerMin.toFixed(2)} cm³/m`}
                  </p>
                </div>
              ) : (
                <div className="bg-[#0B192C] text-white border border-slate-800 rounded-lg p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-400">
                    Gain ½ Dilatation HotRunner
                  </p>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                    -{Math.max(0, evalResult.stressReductionPct).toFixed(0)} %
                  </p>
                  <p className="text-xs text-slate-200 font-mono">
                    Pic {evalResult.hotrunnerPeakStressMPa.toFixed(0)} vs{' '}
                    <span className="line-through text-slate-400">
                      {evalResult.competitorHotStressMPa.toFixed(0)} MPa
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-300">
                    À {hotRefTempC}°C vs montage froid {coldRefTempC}°C
                  </p>
                </div>
              )}
            </div>

            {/* SOLIDWORKS SIMULATION STYLE INTERACTIVE VIEWER */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Simulation RDM Interactive — Dilatation Distributeur &amp; Flexion Buse
                  </h2>
                  <p className="text-xs text-slate-600">
                    {architecture === 'two_part'
                      ? `Buse 2 parties Ø${dExtMm} (bas) / Ø${dExtUpperMm} (haut) · Canal Ø${dIntMm} @ ${meltPressureBar} bar · Serrage ${appliedTorqueNm} N·m`
                      : `Liaison fixe (hachures) · Distributeur ${manifoldMaterial.shortName} · Moule fixe bleu · Siège Ø${contactDiamMm}×${effectiveContactHeight} mm + dégagement collet + cône sur Ø${dExtMm}/${dIntMm}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-600 font-medium">Amplification :</span>
                  {[15, 35, 70].map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setExaggeration(ex)}
                      className={`px-2 py-1 font-mono text-xs rounded border cursor-pointer ${
                        exaggeration === ex
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      ×{ex}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setTempSimC(assemblyMode === 'hotrunner_half' ? assemblyTempC : coldRefTempC);
                    }}
                    title="Revenir à la température neutre sans contrainte"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Neutre</span>
                  </button>
                </div>
              </div>

              <div className="p-3 sm:p-4 bg-gradient-to-b from-slate-50 to-slate-200/70">
                <svg
                  viewBox={`0 0 ${simW} ${simH}`}
                  className="w-full h-auto max-h-[456px]"
                  role="img"
                  aria-label="Simulation éléments finis de la flexion de buse par dilatation du distributeur"
                >
                  <defs>
                    <linearGradient id="swBgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F8FAFC" />
                      <stop offset="100%" stopColor="#E2E8F0" />
                    </linearGradient>
                    <linearGradient id="feaLegendGrad" x1="0" y1="1" x2="0" y2="0">
                      <stop offset="0%" stopColor="#2563EB" />
                      <stop offset="25%" stopColor="#06B6D4" />
                      <stop offset="50%" stopColor="#22C55E" />
                      <stop offset="78%" stopColor="#FACC15" />
                      <stop offset="100%" stopColor="#DC2626" />
                    </linearGradient>
                    <pattern
                      id="blueMoldHatch"
                      width="8"
                      height="8"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#93C5FD" strokeWidth="1.2" opacity="0.45" />
                    </pattern>
                    <pattern
                      id="groundHatch"
                      width="7"
                      height="7"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(-45)"
                    >
                      <rect width="7" height="7" fill="#E2E8F0" fillOpacity="0.65" />
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#94A3B8" strokeWidth="1.6" />
                    </pattern>
                  </defs>

                  <rect x="0" y="0" width={simW} height={simH} fill="url(#swBgGrad)" rx="8" />

                  {/* Fixed reference vertical line */}
                  <line
                    x1={fixedX}
                    y1={28}
                    x2={fixedX}
                    y2={clampedNozzleBottomY + manifoldHeightPx + 14}
                    stroke="#64748B"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.5"
                  />

                  {/* Neutral Undeformed Centerline Ghost */}
                  <line
                    x1={baseNozzleX}
                    y1={moldTopY - 4}
                    x2={baseNozzleX}
                    y2={clampedNozzleBottomY + manifoldHeightPx + 30}
                    stroke="#64748B"
                    strokeWidth="1.1"
                    strokeDasharray="5 4"
                  />
                  {architecture === 'two_part' ? (
                    <>
                      <rect
                        x={baseNozzleX - visualUpperHalfW}
                        y={coneBottomY}
                        width={visualUpperHalfW * 2}
                        height={Math.max(0, jointY - coneBottomY)}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <rect
                        x={baseNozzleX - visualLowerHalfW}
                        y={jointY}
                        width={visualLowerHalfW * 2}
                        height={Math.max(0, clampedNozzleBottomY - jointY)}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    </>
                  ) : (
                    <rect
                      x={baseNozzleX - visualLowerHalfW}
                      y={coneBottomY}
                      width={visualLowerHalfW * 2}
                      height={clampedNozzleBottomY - coneBottomY}
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <text
                    x={baseNozzleX}
                    y={clampedNozzleBottomY + manifoldHeightPx + 42}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#475569"
                  >
                    Position neutre ({evalResult.effectiveAsmTempC} °C)
                  </text>

                  {/* TOP BLUE MOLD PLATE ("Moule fixe") WITH FLUSH CONTACT SEAT */}
                  <g>
                    {/* Ground fixed hatches along top of mold plate */}
                    <rect
                      x={fixedX + 85}
                      y={moldTopY - 6}
                      width={simW - fixedX - 195}
                      height={6}
                      fill="url(#groundHatch)"
                    />
                    <line
                      x1={fixedX + 85}
                      y1={moldTopY}
                      x2={simW - 110}
                      y2={moldTopY}
                      stroke="#1E3A8A"
                      strokeWidth="1.6"
                    />

                    {/* Left & right halves of the blue mold plate around the seat bore */}
                    <rect
                      x={fixedX + 85}
                      y={moldTopY}
                      width={Math.max(40, baseNozzleX - visualContactHalfW - (fixedX + 85))}
                      height={seatHeightPx}
                      fill="#1D4ED8"
                      stroke="#1E3A8A"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={fixedX + 85}
                      y={moldTopY}
                      width={Math.max(40, baseNozzleX - visualContactHalfW - (fixedX + 85))}
                      height={seatHeightPx}
                      fill="url(#blueMoldHatch)"
                    />

                    <rect
                      x={baseNozzleX + visualContactHalfW}
                      y={moldTopY}
                      width={Math.max(40, simW - 110 - (baseNozzleX + visualContactHalfW))}
                      height={seatHeightPx}
                      fill="#1D4ED8"
                      stroke="#1E3A8A"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={baseNozzleX + visualContactHalfW}
                      y={moldTopY}
                      width={Math.max(40, simW - 110 - (baseNozzleX + visualContactHalfW))}
                      height={seatHeightPx}
                      fill="url(#blueMoldHatch)"
                    />

                    {/* Label directly inside the blue mold plate: "Moule fixe" */}
                    <text
                      x={fixedX + 98}
                      y={moldTopY + seatHeightPx / 2 + 4}
                      fontSize="12"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      Moule fixe
                    </text>
                    <text
                      x={baseNozzleX + visualContactHalfW + 12}
                      y={moldTopY + seatHeightPx / 2 + 4}
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#DBEAFE"
                    >
                      Embout Ø{contactDiamMm}×{effectiveContactHeight} (trou Ø{tipBoreDiamMm})
                    </text>

                    {/* Cylindrical embout flush inside the blue mold plate */}
                    <rect
                      x={baseNozzleX - visualContactHalfW}
                      y={moldTopY}
                      width={visualContactHalfW * 2}
                      height={seatHeightPx}
                      fill="#2563EB"
                      stroke="#0F172A"
                      strokeWidth="1.4"
                    />
                    {/* Narrow 2-8 mm tip orifice dashed lines continuing inside the embout */}
                    <line
                      x1={baseNozzleX - visualTipBoreHalfW}
                      y1={moldTopY}
                      x2={baseNozzleX - visualTipBoreHalfW}
                      y2={moldBottomY}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.9"
                    />
                    <line
                      x1={baseNozzleX + visualTipBoreHalfW}
                      y1={moldTopY}
                      x2={baseNozzleX + visualTipBoreHalfW}
                      y2={moldBottomY}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.9"
                    />
                  </g>

                  {/* DEFORMED HOLLOW NOZZLE: PARTIE 1 (ANCHORED TO MANIFOLD) + PARTIE 2 (UPPER TO MOLD) */}
                  {lowerSegments.map((seg, idx) => (
                    <polygon
                      key={`low-${idx}`}
                      points={seg.pts}
                      fill={seg.color}
                      stroke={seg.color}
                      strokeWidth="0.6"
                    />
                  ))}
                  {upperSegments.map((seg, idx) => (
                    <polygon
                      key={`up-${idx}`}
                      points={seg.pts}
                      fill={seg.color}
                      stroke={seg.color}
                      strokeWidth="0.6"
                    />
                  ))}

                  {/* Crisp CAD cone transition seam lines */}
                  <polygon
                    points={conePolygon}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="1.3"
                  />

                  {/* Outer CAD silhouettes */}
                  {architecture === 'two_part' && (
                    <>
                      <polyline fill="none" stroke="#0F172A" strokeWidth="1.35" points={lowerLeftPts} />
                      <polyline fill="none" stroke="#0F172A" strokeWidth="1.35" points={lowerRightPts} />
                      {/* Flat sealing shoulder at jointY */}
                      <line
                        x1={nutLowerX - visualLowerHalfW}
                        y1={jointY}
                        x2={nutLowerX + visualLowerHalfW}
                        y2={jointY}
                        stroke="#0F172A"
                        strokeWidth="1.2"
                      />
                    </>
                  )}
                  <polyline fill="none" stroke="#0F172A" strokeWidth="1.35" points={upperLeftPts} />
                  <polyline fill="none" stroke="#0F172A" strokeWidth="1.35" points={upperRightPts} />

                  {/* Internal hollow bore Øint dashed lines */}
                  {architecture === 'two_part' && (
                    <>
                      <path
                        d={innerLeftLowerPath}
                        fill="none"
                        stroke="#0F172A"
                        strokeWidth="1"
                        strokeDasharray="4 3"
                        opacity="0.72"
                      />
                      <path
                        d={innerRightLowerPath}
                        fill="none"
                        stroke="#0F172A"
                        strokeWidth="1"
                        strokeDasharray="4 3"
                        opacity="0.72"
                      />
                    </>
                  )}
                  <path
                    d={innerLeftUpperPath}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                    opacity="0.72"
                  />
                  <path
                    d={innerRightUpperPath}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="1"
                    strokeDasharray="4 3"
                    opacity="0.72"
                  />

                  {/* 2-PART ASSEMBLY NUT, RADIAL SLIP & MELT LEAK VISUALIZATION */}
                  {architecture === 'two_part' && evalResult.leakAnalysis && (
                    <g>
                      {(() => {
                        const la = evalResult.leakAnalysis!;
                        const isLeaking =
                          la.leakStatus === 'leak' ||
                          la.leakStatus === 'seepage' ||
                          la.leakStatus === 'radial_blowout';
                        const nutHalfW = visualMaxBodyHalfW + 10;
                        const nutStroke = isLeaking
                          ? '#EF4444'
                          : la.leakStatus === 'overtorque'
                          ? '#F59E0B'
                          : '#38BDF8';
                        return (
                          <>
                            {/* Slotted nut body (like real castellated locknut) */}
                            <rect
                              x={nutCenterX - nutHalfW}
                              y={nutCenterY - 14}
                              width={nutHalfW * 2}
                              height={28}
                              fill="#1E293B"
                              fillOpacity="0.93"
                              stroke={nutStroke}
                              strokeWidth="1.6"
                              rx="3"
                            />
                            {/* Bottom castellated flange ring */}
                            <rect
                              x={nutCenterX - nutHalfW - 3}
                              y={nutCenterY + 9}
                              width={(nutHalfW + 3) * 2}
                              height={6}
                              fill="#334155"
                              stroke="#0F172A"
                              strokeWidth="1"
                              rx="1.5"
                            />
                            {/* Hex/slot facets */}
                            <line
                              x1={nutCenterX - nutHalfW * 0.48}
                              y1={nutCenterY - 14}
                              x2={nutCenterX - nutHalfW * 0.48}
                              y2={nutCenterY + 14}
                              stroke="#94A3B8"
                              strokeWidth="1"
                            />
                            <line
                              x1={nutCenterX + nutHalfW * 0.48}
                              y1={nutCenterY - 14}
                              x2={nutCenterX + nutHalfW * 0.48}
                              y2={nutCenterY + 14}
                              stroke="#94A3B8"
                              strokeWidth="1"
                            />
                            {/* Sealing interface line */}
                            <line
                              x1={nutCenterX - nutHalfW}
                              y1={nutCenterY}
                              x2={nutCenterX + nutHalfW}
                              y2={nutCenterY}
                              stroke={nutStroke}
                              strokeWidth="1.4"
                              strokeDasharray="3 2"
                            />

                            {/* Visual molten plastic leak beads emerging above nut when leaking! */}
                            {isLeaking && (
                              <g>
                                <path
                                  d={`M ${nutUpperX + visualUpperHalfW - 1} ${nutCenterY - 14} Q ${nutUpperX + visualUpperHalfW + 9} ${nutCenterY - 22} ${nutCenterX + nutHalfW + 4} ${nutCenterY - 13} Q ${nutCenterX + nutHalfW + 8} ${nutCenterY - 8} ${nutCenterX + nutHalfW - 2} ${nutCenterY - 11} Z`}
                                  fill="#18181B"
                                  stroke="#EA580C"
                                  strokeWidth="1"
                                />
                                <circle
                                  cx={nutCenterX + nutHalfW + 5}
                                  cy={nutCenterY - 16}
                                  r="3.2"
                                  fill="#F97316"
                                  opacity="0.9"
                                />
                                <circle
                                  cx={nutUpperX - visualUpperHalfW - 3}
                                  cy={nutCenterY - 16}
                                  r="2.8"
                                  fill="#18181B"
                                  stroke="#EA580C"
                                  strokeWidth="0.9"
                                />
                              </g>
                            )}

                            {/* Visual inward shrink-fit arrows when fretted (jeu < 0) */}
                            {la.isFretted && (
                              <g>
                                <path
                                  d={`M ${nutCenterX - nutHalfW - 14} ${nutCenterY} L ${nutCenterX - nutHalfW - 2} ${nutCenterY}`}
                                  stroke="#4338CA"
                                  strokeWidth="2.2"
                                />
                                <polygon
                                  points={`${nutCenterX - nutHalfW - 5},${nutCenterY - 4} ${nutCenterX - nutHalfW},${nutCenterY} ${nutCenterX - nutHalfW - 5},${nutCenterY + 4}`}
                                  fill="#4338CA"
                                />
                                <path
                                  d={`M ${nutCenterX + nutHalfW + 12} ${nutCenterY} L ${nutCenterX + nutHalfW + 1} ${nutCenterY}`}
                                  stroke="#4338CA"
                                  strokeWidth="2.2"
                                />
                                <polygon
                                  points={`${nutCenterX + nutHalfW + 5},${nutCenterY - 4} ${nutCenterX + nutHalfW},${nutCenterY} ${nutCenterX + nutHalfW + 5},${nutCenterY + 4}`}
                                  fill="#4338CA"
                                />
                              </g>
                            )}

                            {/* Nut & Leak Callout on right side */}
                            <text
                              x={nutCenterX + nutHalfW + 16}
                              y={nutCenterY - 4}
                              fontSize="10"
                              fontWeight="800"
                              fill={isLeaking ? '#DC2626' : la.isFretted ? '#3730A3' : '#0369A1'}
                            >
                              {isLeaking
                                ? `FUITE PLASTIQUE (${meltPressureBar} bar)`
                                : la.leakStatus === 'overtorque'
                                ? 'SUR-SERRAGE ÉCROU'
                                : la.isFretted
                                ? `FRETTÉ (${radialClearanceMm.toFixed(2)} mm) · ÉTANCHE`
                                : `Écrou ${activeThreadPreset.label} · ÉTANCHE`}
                            </text>
                            <text
                              x={nutCenterX + nutHalfW + 16}
                              y={nutCenterY + 9}
                              fontSize="9.5"
                              fontFamily="monospace"
                              fill="#0F172A"
                            >
                              Serrage {appliedTorqueNm} N·m (seuil {la.torqueMinSealNm.toFixed(0)} N·m)
                            </text>
                            <text
                              x={nutCenterX + nutHalfW + 16}
                              y={nutCenterY + 21}
                              fontSize="9"
                              fontFamily="monospace"
                              fill="#475569"
                            >
                              {la.isFretted
                                ? `Frettage +${la.shrinkFitSealBonusMPa.toFixed(0)} MPa · p_eff=${la.effectiveContactPressureMPa.toFixed(0)} MPa`
                                : `Jeu j=+${radialClearanceMm.toFixed(2)} mm · p_eff=${la.effectiveContactPressureMPa.toFixed(0)} MPa`}
                            </text>
                          </>
                        );
                      })()}
                    </g>
                  )}

                  {/* MANIFOLD BAR (MARRON) EXPANDING FROM FIXED GROUND SUPPORT */}
                  <g>
                    <rect
                      x={fixedX}
                      y={clampedNozzleBottomY}
                      width={Math.max(
                        80,
                        baseNozzleX - fixedX + clampedBaseShiftPx + visualLowerHalfW + 18
                      )}
                      height={manifoldHeightPx}
                      fill="#795548"
                      stroke="#3E2723"
                      strokeWidth="1.5"
                      rx="2"
                    />
                    {/* Nozzle base seat in manifold — ALWAYS aligned with Partie 1 foot! */}
                    <rect
                      x={baseNozzleX + clampedBaseShiftPx - visualLowerHalfW - 6}
                      y={clampedNozzleBottomY - 4}
                      width={(visualLowerHalfW + 6) * 2}
                      height={manifoldHeightPx + 6}
                      fill="#5D4037"
                      stroke="#271914"
                      strokeWidth="1.2"
                      rx="2"
                    />

                    {/* FIXED SUPPORT ("Liaison fixe" — uniquement hachures gris nickel) AT LEFT OF MANIFOLD */}
                    <g>
                      <rect
                        x={fixedX - 16}
                        y={clampedNozzleBottomY - 10}
                        width={16}
                        height={manifoldHeightPx + 20}
                        fill="url(#groundHatch)"
                        stroke="#94A3B8"
                        strokeWidth="1"
                      />
                      <line
                        x1={fixedX}
                        y1={clampedNozzleBottomY - 10}
                        x2={fixedX}
                        y2={clampedNozzleBottomY + manifoldHeightPx + 10}
                        stroke="#64748B"
                        strokeWidth="2"
                      />
                      <text
                        x={fixedX - 22}
                        y={clampedNozzleBottomY + manifoldHeightPx / 2 - 1}
                        textAnchor="end"
                        fontSize="10"
                        fontWeight="700"
                        fill="#475569"
                      >
                        Liaison
                      </text>
                      <text
                        x={fixedX - 22}
                        y={clampedNozzleBottomY + manifoldHeightPx / 2 + 10}
                        textAnchor="end"
                        fontSize="10"
                        fontWeight="700"
                        fill="#475569"
                      >
                        fixe
                      </text>
                    </g>

                    {/* Compact label inside brown manifold bar (only when bar is wide enough) */}
                    {baseNozzleX + clampedBaseShiftPx - visualLowerHalfW - 6 - fixedX >= 84 && (
                      <text
                        x={(fixedX + baseNozzleX + clampedBaseShiftPx - visualLowerHalfW - 6) / 2}
                        y={clampedNozzleBottomY + 15.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#FFFBEB"
                      >
                        Distributeur
                      </text>
                    )}

                    {/* High-contrast dark readout below manifold bar (never white-on-white when L < 280 mm) */}
                    <text
                      x={fixedX}
                      y={clampedNozzleBottomY + manifoldHeightPx + 18}
                      textAnchor="start"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      Distributeur {manifoldMaterial.shortName} · L = {distanceLMm} mm · ΔL ={' '}
                      {evalResult.deltaBaseMm >= 0 ? '+' : ''}
                      {evalResult.deltaBaseMm.toFixed(3)} mm
                    </text>
                  </g>

                  {/* Z Height Dimension: free distance between brown manifold & blue mold */}
                  <g>
                    <line
                      x1={fixedX + 46}
                      y1={moldBottomY}
                      x2={fixedX + 46}
                      y2={clampedNozzleBottomY}
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={fixedX + 40}
                      y1={moldBottomY}
                      x2={fixedX + 52}
                      y2={moldBottomY}
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={fixedX + 40}
                      y1={clampedNozzleBottomY}
                      x2={fixedX + 52}
                      y2={clampedNozzleBottomY}
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    <rect
                      x={fixedX + 14}
                      y={(moldBottomY + clampedNozzleBottomY) / 2 - 11}
                      width="66"
                      height="22"
                      rx="4"
                      fill="white"
                      stroke="#CBD5E1"
                    />
                    <text
                      x={fixedX + 47}
                      y={(moldBottomY + clampedNozzleBottomY) / 2 + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      Z = {heightZMm}
                    </text>
                  </g>

                  {/* Callouts on right/left side of nozzle (never colliding with FEA legend) */}
                  <g>
                    <text x={baseNozzleX + visualUpperHalfW + 14} y={coneBottomY + 4} fontSize="10" fontWeight="700" fill="#0F172A">
                      {architecture === 'two_part'
                        ? `Partie 2 (${upperPartMaterial.shortName}) · Ø${dExtUpperMm}`
                        : `Cône Ø${contactDiamMm} → Ø${dExtMm}`}
                    </text>
                    <text x={baseNozzleX + visualUpperHalfW + 14} y={coneBottomY + 17} fontSize="9.5" fontFamily="monospace" fill="#475569">
                      {architecture === 'two_part'
                        ? `Cône Ø${contactDiamMm}→Ø${dExtUpperMm} · σ=${evalResult.sigmaTaperMPa.toFixed(0)} MPa`
                        : `σ_cône = ${evalResult.sigmaTaperMPa.toFixed(1)} MPa`}
                    </text>

                    {(() => {
                      const flipLeft = baseNozzleX + clampedBaseShiftPx > 465;
                      const calloutX = flipLeft
                        ? baseNozzleX + clampedBaseShiftPx - visualLowerHalfW - 14
                        : baseNozzleX + clampedBaseShiftPx + visualLowerHalfW + 14;
                      const anchor = flipLeft ? 'end' : 'start';
                      return (
                        <>
                          <text
                            x={calloutX}
                            y={clampedNozzleBottomY - 22}
                            textAnchor={anchor}
                            fontSize="10"
                            fontWeight="700"
                            fill="#0F172A"
                          >
                            {architecture === 'two_part'
                              ? `Partie 1 (${nozzleMaterial.shortName}) · Ø${dExtMm}/Ø${dIntMm}`
                              : `Corps ${nozzleMaterial.shortName} · Ø${dExtMm} / Ø${dIntMm}`}
                          </text>
                          <text
                            x={calloutX}
                            y={clampedNozzleBottomY - 9}
                            textAnchor={anchor}
                            fontSize="9.5"
                            fontFamily="monospace"
                            fill="#0F172A"
                          >
                            σ_pied = {evalResult.sigmaBaseMPa.toFixed(1)} MPa · F = {evalResult.lateralForceN.toFixed(0)} N
                          </text>
                        </>
                      );
                    })()}
                  </g>

                  {/* SOLIDWORKS FEA COLOR BAR LEGEND (RIGHT) */}
                  <g transform={`translate(${simW - 92}, 62)`}>
                    <rect x="-8" y="-22" width="92" height="275" rx="6" fill="white" fillOpacity="0.93" stroke="#CBD5E1" />
                    <text x="38" y="-8" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0F172A">
                      Von Mises (MPa)
                    </text>
                    <rect x="6" y="4" width="16" height="215" fill="url(#feaLegendGrad)" stroke="#475569" strokeWidth="0.8" />
                    {[0, 0.25, 0.5, 0.78, 1].map((r, i) => {
                      const y = 4 + (1 - r) * 215;
                      const scaleMax = hasVisibleStress
                        ? evalResult.sigmaMaxMPa
                        : Math.max(10, evalResult.sigmaAdmMPa);
                      const val = scaleMax * r;
                      return (
                        <g key={i}>
                          <line x1="22" y1={y} x2="27" y2={y} stroke="#475569" strokeWidth="1" />
                          <text x="30" y={y + 3.5} fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#1E293B">
                            {val.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x="38"
                      y="238"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill={evalResult.sigmaMaxMPa > evalResult.sigmaAdmMPa ? '#DC2626' : '#0F766E'}
                    >
                      σ_adm = {evalResult.sigmaAdmMPa.toFixed(0)} MPa
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* TWO-PART NOZZLE + CLEARANCE + MELT LEAK DIAGNOSTIC PANEL (when active) */}
            {architecture === 'two_part' && evalResult.nutTorqueResult && evalResult.leakAnalysis && (
              <section className="bg-white border border-sky-200 rounded-lg p-5 space-y-4">
                {(() => {
                  const la = evalResult.leakAnalysis!;
                  const isLeak =
                    la.leakStatus === 'leak' ||
                    la.leakStatus === 'seepage' ||
                    la.leakStatus === 'radial_blowout';
                  const bannerCls = isLeak
                    ? 'bg-red-50 border-red-300 text-red-950'
                    : la.leakStatus === 'overtorque'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : la.leakStatus === 'tight_margin'
                    ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950';

                  const barMaxNm = Math.max(
                    la.torqueMaxVdiNm * 1.25,
                    la.torqueMinSealNm * 1.15,
                    la.appliedTorqueNm * 1.1,
                    200
                  );
                  const pctOf = (v: number) => Math.max(0, Math.min(100, (v / barMaxNm) * 100));
                  const liftPct = pctOf(la.torqueLiftOffNm);
                  const sealPct = pctOf(la.torqueMinSealNm);
                  const maxVdiPct = pctOf(la.torqueMaxVdiNm);
                  const appliedPct = pctOf(la.appliedTorqueNm);

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-extrabold text-slate-950">
                            Analyse Fuite Plastique Buse 2 Parties — {meltPressureBar} bar @ {tempSimC} °C
                          </h2>
                          <p className="text-xs text-slate-600">
                            Partie 1 Ø{dExtMm} ({nozzleMaterial.shortName}) + Partie 2 Ø{dExtUpperMm} ({upperPartMaterial.shortName}) · Canal Ø{dIntMm} · Écrou {activeThreadPreset.label} ({nutMaterial.shortName})
                          </p>
                        </div>
                        {onOpenTorque && (
                          <button
                            type="button"
                            onClick={onOpenTorque}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-md cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Ouvrir Module Couple Serrage →</span>
                          </button>
                        )}
                      </div>

                      {/* Live Leak Verdict Banner */}
                      <div className={`border rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${bannerCls}`}>
                        <div className="space-y-0.5 max-w-2xl">
                          <p className="text-sm font-extrabold">{la.leakStatusLabel}</p>
                          <p className="leading-relaxed opacity-90">{la.leakExplanation}</p>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <p className="text-[11px] uppercase font-bold opacity-75">Couple mini anti-fuite</p>
                          <p className="text-xl font-extrabold">
                            {la.torqueMinSealNm.toFixed(0)} N·m
                          </p>
                          <p className="text-[11px]">
                            (Max VDI : {la.torqueMaxVdiNm.toFixed(0)} N·m)
                          </p>
                        </div>
                      </div>

                      {/* Interactive Torque Window Gauge: Lift-off -> Seepage -> Sealed -> Overtorque */}
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800">
                            Fenêtre de serrage écrou (0 → {barMaxNm.toFixed(0)} N·m)
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            Serrage actuel : {la.appliedTorqueNm.toFixed(0)} N·m
                          </span>
                        </div>
                        <div className="relative h-5 rounded-md overflow-hidden bg-slate-200 border border-slate-300">
                          {/* Lift-off red zone */}
                          <div
                            className="absolute top-0 bottom-0 left-0 bg-red-500/85"
                            style={{ width: `${liftPct}%` }}
                            title="Décollement mécanique"
                          />
                          {/* Seepage amber zone */}
                          <div
                            className="absolute top-0 bottom-0 bg-amber-400/90"
                            style={{
                              left: `${liftPct}%`,
                              width: `${Math.max(0, sealPct - liftPct)}%`,
                            }}
                            title="Suintement haute pression"
                          />
                          {/* Safe sealed green zone */}
                          {maxVdiPct > sealPct && (
                            <div
                              className="absolute top-0 bottom-0 bg-emerald-500/85"
                              style={{
                                left: `${sealPct}%`,
                                width: `${maxVdiPct - sealPct}%`,
                              }}
                              title="Zone étanche validée"
                            />
                          )}
                          {/* Overtorque danger zone */}
                          <div
                            className="absolute top-0 bottom-0 right-0 bg-rose-800/80"
                            style={{ left: `${maxVdiPct}%` }}
                            title="Sur-serrage filetage"
                          />
                          {/* Current torque needle */}
                          <div
                            className="absolute top-0 bottom-0 w-1.5 bg-slate-950 ring-2 ring-white"
                            style={{ left: `calc(${appliedPct}% - 3px)` }}
                          />
                        </div>
                        <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-slate-600">
                          <span className="text-red-700 font-semibold">
                            Décollement &lt; {la.torqueLiftOffNm.toFixed(0)} N·m
                          </span>
                          <span className="text-amber-800 font-semibold">
                            Suintement {la.torqueLiftOffNm.toFixed(0)}–{la.torqueMinSealNm.toFixed(0)} N·m
                          </span>
                          <span className="text-emerald-700 font-semibold">
                            {la.canSealWithinThreadLimit
                              ? `Étanche ${la.torqueMinSealNm.toFixed(0)}–${la.torqueMaxVdiNm.toFixed(0)} N·m`
                              : 'Seuil > Max écrou !'}
                          </span>
                        </div>
                      </div>

                      {evalResult.nutTorqueResult.gallingWarning && (
                        <div className="bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{evalResult.nutTorqueResult.gallingWarning}</span>
                        </div>
                      )}

                      {la.frettingPlasticWarning && (
                        <div className="bg-indigo-50 border border-indigo-300 rounded-md px-3.5 py-2.5 text-xs text-indigo-950 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                          <span>
                            <strong>Frettage fort ({radialClearanceMm.toFixed(2)} mm) :</strong> l’interférence dépasse la limite élastique (~0,15 mm) — sertissage plastique très étanche (p_Lamé plafonnée à {la.shrinkFitPressureMPa.toFixed(0)} MPa), mais assemblage non démontable et flexion L/Z transmise à 100 %.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                          <p className="text-slate-500 font-semibold">Précharge nette &amp; Frettage à {tempSimC} °C</p>
                          <p className="text-lg font-extrabold font-mono text-slate-950">
                            {(la.fvAtTempN / 1000).toFixed(1)} kN
                            {la.isFretted && (
                              <span className="text-xs font-bold text-indigo-700 ml-1.5">
                                (+{(la.shrinkFitAxialRetentionN / 1000).toFixed(1)} kN fret.)
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] font-mono text-slate-600">
                            Montage {(la.fvAssemblyN / 1000).toFixed(1)} kN · ΔFv_th{' '}
                            {la.deltaFvThermalN >= 0 ? '+' : ''}
                            {(la.deltaFvThermalN / 1000).toFixed(1)} kN
                          </p>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                          <p className="text-slate-500 font-semibold">Débit Fuite Poiseuille (∝ jeu³)</p>
                          <p
                            className={`text-lg font-extrabold font-mono ${
                              la.leakFlowCm3PerMin > 0.01 ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {la.leakFlowCm3PerMin.toFixed(2)} cm³/min
                          </p>
                          <p className="text-[11px] font-mono text-slate-600">
                            Fuite potentielle si décollement : {la.potentialCollarLeakCm3PerMin.toFixed(1)} cm³/min
                          </p>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                          <p className="text-slate-500 font-semibold">Portée &amp; Pression effective</p>
                          <p
                            className={`text-lg font-extrabold font-mono ${
                              la.effectiveContactPressureMPa >= la.requiredSealPressureMPa
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {la.effectiveContactPressureMPa.toFixed(1)} MPa
                          </p>
                          <p className="text-[11px] font-mono text-slate-600">
                            Seuil {la.requiredSealPressureMPa.toFixed(1)} MPa · Paroi {la.remainingSealLandMm.toFixed(2)}/{la.nominalSealLandMm.toFixed(2)} mm
                          </p>
                        </div>
                      </div>

                      {/* CLEARANCE / FRETTAGE VS LEAK & BENDING ANALYSIS TABLE & CURVE */}
                      {clearanceSweep.length > 0 && (
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-extrabold text-slate-950">
                                Analyse Fuite vs Jeu / Frettage entre les 2 parties (-0,50 mm → +1,00 mm)
                              </h3>
                              <p className="text-xs text-slate-600">
                                Comparaison loi de Poiseuille (débit ∝ jeu³) + frettage Lamé vs reprise de flexion L/Z · Cliquez une ligne pour tester ce jeu.
                              </p>
                            </div>
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-indigo-200 text-indigo-900">
                              {meltPressureBar} bar · {appliedTorqueNm} N·m · {tempSimC}°C
                            </span>
                          </div>

                          {/* Direct 3-case comparison strip answering Frettage (-0.5..-0.2) vs Jeu +0.1 vs Jeu +1.0 */}
                          {(() => {
                            const ptFret = clearanceSweep.find((c) => Math.abs(c.clearanceMm - -0.2) < 0.01);
                            const pt01 = clearanceSweep.find((c) => Math.abs(c.clearanceMm - 0.1) < 0.01);
                            const pt10 = clearanceSweep.find((c) => Math.abs(c.clearanceMm - 1.0) < 0.01);
                            const maxPot = Math.max(1, pt10?.potentialLeakCm3PerMin ?? 1);
                            return (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                                {ptFret && (
                                  <button
                                    type="button"
                                    onClick={() => setRadialClearanceMm(-0.2)}
                                    className="text-left p-3 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 space-y-1 cursor-pointer"
                                  >
                                    <div className="flex items-center justify-between font-bold text-indigo-950">
                                      <span>1. Fretté (-0,5 à -0,2 mm)</span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                        Fuite minime
                                      </span>
                                    </div>
                                    <p className="font-mono font-extrabold text-indigo-900">
                                      Débit pot. {ptFret.potentialLeakCm3PerMin.toFixed(2)} cm³/min · Seuil {ptFret.torqueMinSealNm.toFixed(0)} N·m
                                    </p>
                                    <p className="text-[11px] text-slate-600">
                                      Emmanché serré = étanchéité radiale max, mais glissement bloqué (flexion σ = {ptFret.sigmaMaxMPa.toFixed(0)} MPa).
                                    </p>
                                  </button>
                                )}
                                {pt01 && (
                                  <button
                                    type="button"
                                    onClick={() => setRadialClearanceMm(0.1)}
                                    className="text-left p-3 rounded-lg bg-white border border-sky-200 hover:border-sky-400 space-y-1 cursor-pointer"
                                  >
                                    <div className="flex items-center justify-between font-bold text-sky-950">
                                      <span>2. Jeu fin (+0,10 mm)</span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                                        Modéré
                                      </span>
                                    </div>
                                    <p className="font-mono font-extrabold text-sky-900">
                                      Débit pot. {pt01.potentialLeakCm3PerMin.toFixed(1)} cm³/min · Seuil {pt01.torqueMinSealNm.toFixed(0)} N·m
                                    </p>
                                    <p className="text-[11px] text-slate-600">
                                      Portée conservée ({pt01.remainingSealLandMm.toFixed(1)} mm) · Interstice fin freinant la fuite vs jeu 1 mm.
                                    </p>
                                  </button>
                                )}
                                {pt10 && (
                                  <button
                                    type="button"
                                    onClick={() => setRadialClearanceMm(1.0)}
                                    className="text-left p-3 rounded-lg bg-white border border-red-200 hover:border-red-400 space-y-1 cursor-pointer"
                                  >
                                    <div className="flex items-center justify-between font-bold text-red-950">
                                      <span>3. Jeu large (+1,00 mm)</span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                                        ×{pt01 && pt01.potentialLeakCm3PerMin > 0 ? Math.round(maxPot / pt01.potentialLeakCm3PerMin) : 100} fuite
                                      </span>
                                    </div>
                                    <p className="font-mono font-extrabold text-red-800">
                                      Débit pot. {pt10.potentialLeakCm3PerMin.toFixed(0)} cm³/min · Seuil {pt10.torqueMinSealNm.toFixed(0)} N·m
                                    </p>
                                    <p className="text-[11px] text-slate-600">
                                      Zéro flexion (σ = {pt10.sigmaMaxMPa.toFixed(0)} MPa), mais fuite massive en loi h³ dès suintement !
                                    </p>
                                  </button>
                                )}
                              </div>
                            );
                          })()}

                          {/* Interactive 8-Regime Clearance Sweep Table */}
                          <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                                  <th className="py-2 px-3">Jeu / Serrage</th>
                                  <th className="py-2 px-2.5 text-right">Portée reste</th>
                                  <th className="py-2 px-2.5 text-right">p_eff / req</th>
                                  <th className="py-2 px-2.5 text-right">Couple mini</th>
                                  <th className="py-2 px-2.5 text-right">Débit si fuite</th>
                                  <th className="py-2 px-2.5 text-right">σ_max flexion</th>
                                  <th className="py-2 px-3 text-right">Verdict</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                                {clearanceSweep.map((row) => {
                                  const isSelected = Math.abs(radialClearanceMm - row.clearanceMm) < 0.02;
                                  const isBad =
                                    row.leakStatus === 'leak' ||
                                    row.leakStatus === 'seepage' ||
                                    row.leakStatus === 'radial_blowout';
                                  return (
                                    <tr
                                      key={row.clearanceMm}
                                      onClick={() => setRadialClearanceMm(row.clearanceMm)}
                                      className={`cursor-pointer transition-colors ${
                                        isSelected
                                          ? 'bg-sky-50 font-bold'
                                          : 'hover:bg-slate-50'
                                      }`}
                                    >
                                      <td className="py-2 px-3 font-sans font-bold text-slate-900">
                                        {row.label}
                                      </td>
                                      <td className="py-2 px-2.5 text-right text-slate-700">
                                        {row.remainingSealLandMm.toFixed(1)} mm
                                      </td>
                                      <td className="py-2 px-2.5 text-right">
                                        <span
                                          className={
                                            row.effectiveSealPressureMPa >= row.requiredSealPressureMPa
                                              ? 'text-emerald-700 font-bold'
                                              : 'text-red-700 font-bold'
                                          }
                                        >
                                          {row.effectiveSealPressureMPa.toFixed(0)}
                                        </span>
                                        <span className="text-slate-400">
                                          /{row.requiredSealPressureMPa.toFixed(0)}
                                        </span>
                                      </td>
                                      <td className="py-2 px-2.5 text-right text-slate-800">
                                        {row.torqueMinSealNm.toFixed(0)} N·m
                                      </td>
                                      <td className="py-2 px-2.5 text-right">
                                        <span
                                          className={
                                            row.potentialLeakCm3PerMin > 25
                                              ? 'text-red-700 font-bold'
                                              : row.potentialLeakCm3PerMin < 0.5
                                              ? 'text-emerald-700 font-bold'
                                              : 'text-amber-800'
                                          }
                                        >
                                          {row.potentialLeakCm3PerMin < 1
                                            ? row.potentialLeakCm3PerMin.toFixed(2)
                                            : row.potentialLeakCm3PerMin.toFixed(0)}{' '}
                                          cm³/m
                                        </span>
                                      </td>
                                      <td
                                        className={`py-2 px-2.5 text-right ${
                                          row.sigmaMaxMPa > evalResult.sigmaAdmMPa
                                            ? 'text-red-700 font-bold'
                                            : 'text-slate-800'
                                        }`}
                                      >
                                        {row.sigmaMaxMPa.toFixed(0)} MPa
                                      </td>
                                      <td className="py-2 px-3 text-right font-sans">
                                        <span
                                          className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-bold border ${
                                            isBad
                                              ? 'bg-red-50 text-red-700 border-red-200'
                                              : row.leakStatus === 'tight_margin' ||
                                                row.leakStatus === 'overtorque'
                                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          }`}
                                        >
                                          {row.leakStatus === 'sealed'
                                            ? row.clearanceMm < 0
                                              ? 'Fretté OK'
                                              : 'Étanche'
                                            : row.leakStatus === 'tight_margin'
                                            ? 'Juste'
                                            : row.leakStatus === 'overtorque'
                                            ? 'Sur-serrage'
                                            : 'Fuite'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </section>
            )}

            {/* HALF-EXPANSION EXPLANATION */}
            <section
              id="lz-demi-dilatation"
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">
                    Principe HotRunner à demi-dilatation : pourquoi L/Z &lt; 3 au lieu de 2
                  </h2>
                  <p className="text-xs text-slate-600">
                    En assemblant le système à mi-température (~{assemblyTempC} °C), la buse travaille moitié à froid d’un côté, moitié à chaud de l’autre.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded bg-sky-50 text-sky-900 border border-sky-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>{evalResult.lzStatusLabel}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-bold text-slate-900">
                    1. À froid ({coldRefTempC} °C) · Demi-contrainte (-ΔL/2)
                  </p>
                  <p className="font-mono font-bold text-blue-700 text-sm">
                    δ = {evalResult.deltaColdMm >= 0 ? '+' : ''}
                    {evalResult.deltaColdMm.toFixed(3)} mm
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    Le distributeur est plus court qu’à l’assemblage ({assemblyTempC} °C) : la buse fléchit légèrement vers le point fixe.
                  </p>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-bold text-emerald-950">
                    2. À mi-température ({assemblyTempC} °C) · Contrainte NULLE
                  </p>
                  <p className="font-mono font-bold text-emerald-700 text-sm">δ = 0.000 mm</p>
                  <p className="text-emerald-900/80 leading-relaxed">
                    Température d’assemblage / bridage : la buse est parfaitement alignée avec le siège moule (σ = 0 MPa).
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-bold text-amber-950">
                    3. À chaud ({hotRefTempC} °C) · Demi-contrainte (+ΔL/2)
                  </p>
                  <p className="font-mono font-bold text-amber-800 text-sm">
                    δ = +{evalResult.deltaHotMm.toFixed(3)} mm (vs +{evalResult.competitorHotDeltaMm.toFixed(3)} mm conc.)
                  </p>
                  <p className="text-amber-900/80 leading-relaxed">
                    Flèche maximale divisée par 2 par rapport à un montage à froid, portant la limite de L/Z = 2 jusqu’à L/Z &lt; 3.
                  </p>
                </div>
              </div>
            </section>

            {/* 0..400°C STRESS CURVE */}
            <section
              id="lz-courbe"
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">
                    Contrainte de flexion σ_max(T) de 0 °C à 400 °C
                  </h2>
                  <p className="text-xs text-slate-600">
                    Comparaison {architecture === 'two_part' ? 'Buse 2 parties + Jeu' : 'HotRunner demi-dilatation'} vs montage standard à froid ({coldRefTempC} °C)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700">
                    <span className="w-3 h-0.5 bg-sky-600 inline-block" />{' '}
                    {architecture === 'two_part' ? 'Buse 2 parties + Jeu' : 'HotRunner ½ Dilatation'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                    <span className="w-3 h-0.5 bg-amber-600 inline-block border-b border-dashed" /> Montage froid monobloc
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                    <span className="w-3 h-0.5 bg-red-600 inline-block" /> σ_adm ({nozzleMaterial.shortName})
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-auto min-w-[540px]">
                  {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
                    const y = cPadT + cPlotH * f;
                    const val = maxChartStress * (1 - f);
                    return (
                      <g key={i}>
                        <line x1={cPadL} y1={y} x2={CW - cPadR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                        <text x={cPadL - 8} y={y + 3.5} textAnchor="end" fontSize="10" fontFamily="monospace" fill="#64748B">
                          {val.toFixed(0)} MPa
                        </text>
                      </g>
                    );
                  })}

                  {[0, 50, 100, 125, 150, 200, 250, 300, 320, 350, 400].map((t) => (
                    <g key={t}>
                      <line
                        x1={xForTemp(t)}
                        y1={cPadT}
                        x2={xForTemp(t)}
                        y2={cPadT + cPlotH}
                        stroke={t === assemblyTempC ? '#10B981' : '#F1F5F9'}
                        strokeWidth={t === assemblyTempC ? 1.5 : 1}
                        strokeDasharray={t === assemblyTempC ? '3 3' : undefined}
                      />
                      <text x={xForTemp(t)} y={CH - 10} textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#64748B">
                        {t}°
                      </text>
                    </g>
                  ))}

                  <path
                    d={curveData
                      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xForTemp(d.tempC)} ${yForStress(d.sigmaAdm)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />

                  <path
                    d={curveData
                      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xForTemp(d.tempC)} ${yForStress(d.sigmaCold)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />

                  <path
                    d={curveData
                      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xForTemp(d.tempC)} ${yForStress(d.sigmaHotrunner)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="3"
                  />

                  <line
                    x1={xForTemp(tempSimC)}
                    y1={cPadT}
                    x2={xForTemp(tempSimC)}
                    y2={cPadT + cPlotH}
                    stroke="#0F172A"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={xForTemp(tempSimC)}
                    cy={yForStress(evalResult.sigmaMaxMPa)}
                    r="5"
                    fill="#0284C7"
                    stroke="white"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </section>

            {/* MATERIAL MATRIX */}
            <section
              id="lz-matrice"
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">
                    Comparatif matières buse (L={distanceLMm} · Z={heightZMm} · Ø{dExtMm}/{dIntMm} · Siège Ø{contactDiamMm})
                  </h2>
                  <p className="text-xs text-slate-600">
                    Cliquez sur une ligne pour appliquer cette matière à la buse.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <th className="py-2.5 px-4">Matière buse</th>
                      <th className="py-2.5 px-3 text-right">E({tempSimC}°)</th>
                      <th className="py-2.5 px-3 text-right">Rp0,2({tempSimC}°)</th>
                      <th className="py-2.5 px-3 text-right">σ_max @ {tempSimC}°C</th>
                      <th className="py-2.5 px-3 text-right">σ_max @ 320°C</th>
                      <th className="py-2.5 px-3 text-right">Effort F @ {tempSimC}°C</th>
                      <th className="py-2.5 px-4 text-right">Verdict ({tempSimC}°C)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                    {matrixRows.map(({ mat, rNow, r320 }) => {
                      const active = mat.id === nozzleMatId;
                      return (
                        <tr
                          key={mat.id}
                          onClick={() => setNozzleMatId(mat.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-sky-50/90' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-sans">
                            <span className="font-bold text-slate-950">{mat.shortName}</span>
                            <span className="block text-[11px] text-slate-500">{mat.family}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">
                            {rNow.eNozzleGPa.toFixed(0)} GPa
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-800">
                            {rNow.rp02NozzleAtTemp.toFixed(0)} MPa
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-950">
                            {rNow.sigmaMaxMPa.toFixed(1)} MPa
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">
                            {r320.sigmaMaxMPa.toFixed(1)} MPa
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">
                            {rNow.lateralForceN.toFixed(0)} N
                          </td>
                          <td className="py-2.5 px-4 text-right font-sans">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                rNow.status === 'conforme'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : rNow.status === 'limite'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                              }`}
                            >
                              {rNow.statusLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
