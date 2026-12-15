import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Circle,
  CircleDot,
  Flame,
  Layers,
  RotateCcw,
  Ruler,
  Save,
  Trash2,
} from 'lucide-react';
import thermalGaugeImg from '../assets/images/thermal_precision_gauge_1795808512453.jpg';
import type { DilatationGeometryType, SavedDilatationRecord } from '../types/app';

interface MetalSpec {
  id: string;
  name: string;
  shortName: string;
  alpha: number; // K^-1
  youngGpa: number; // GPa
  poisson: number;
  yieldMpa: number; // Re0.2 indicative MPa
  note: string;
}

const METALS: MetalSpec[] = [
  {
    id: 'acier',
    name: 'Acier (Outillage / P20 / H13)',
    shortName: 'Acier P20/H13',
    alpha: 12e-6,
    youngGpa: 210,
    poisson: 0.3,
    yieldMpa: 850,
    note: 'Coefficient standard outillage (12,0 × 10⁻⁶ K⁻¹ · E = 210 GPa)',
  },
  {
    id: 'inox304l',
    name: 'Inox 304L (1.4307 · Austénitique)',
    shortName: 'Inox 304L',
    alpha: 16.5e-6,
    youngGpa: 193,
    poisson: 0.29,
    yieldMpa: 210,
    note: 'Inox austénitique 304L — forte dilatation (16,5 × 10⁻⁶ K⁻¹ · Re0,2 ≈ 210 MPa)',
  },
  {
    id: 'inox',
    name: 'Acier Inox 1.2316 / 1.2083',
    shortName: 'Inox 1.2316',
    alpha: 10.5e-6,
    youngGpa: 205,
    poisson: 0.29,
    yieldMpa: 750,
    note: 'Inox martensitique moules corrosifs / PVC / médical (10,5 × 10⁻⁶ K⁻¹)',
  },
  {
    id: 'titane',
    name: 'Titane (Ti-6Al-4V)',
    shortName: 'Titane',
    alpha: 8.6e-6,
    youngGpa: 114,
    poisson: 0.34,
    yieldMpa: 880,
    note: 'Faible dilatation & faible conductivité (8,6 × 10⁻⁶ K⁻¹ · E = 114 GPa)',
  },
  {
    id: 'cube2',
    name: 'Cuivre-Béryllium (CuBe2)',
    shortName: 'CuBe2',
    alpha: 17.8e-6,
    youngGpa: 130,
    poisson: 0.3,
    yieldMpa: 900,
    note: 'Pointes de buses haute conductivité thermique (17,8 × 10⁻⁶ K⁻¹)',
  },
  {
    id: 'alu7075',
    name: 'Aluminium 7075',
    shortName: 'Alu 7075',
    alpha: 23.2e-6,
    youngGpa: 71,
    poisson: 0.33,
    yieldMpa: 460,
    note: 'Moules prototypes & plaques porte-empreintes (23,2 × 10⁻⁶ K⁻¹)',
  },
  {
    id: 'carbure',
    name: 'Carbure de Tungstène',
    shortName: 'Carbure',
    alpha: 5.2e-6,
    youngGpa: 600,
    poisson: 0.22,
    yieldMpa: 1500,
    note: 'Inserts anti-abrasion et pointeaux spéciaux (5,2 × 10⁻⁶ K⁻¹ · E = 600 GPa)',
  },
  {
    id: 'custom',
    name: 'Alliage personnalisé (α libre)',
    shortName: 'Perso',
    alpha: 11e-6,
    youngGpa: 200,
    poisson: 0.3,
    yieldMpa: 500,
    note: 'Saisissez votre propre coefficient en 10⁻⁶ K⁻¹',
  },
];

const GEOMETRY_TABS: {
  id: DilatationGeometryType;
  label: string;
  short: string;
}[] = [
  { id: 'length', label: 'Barre (L₀)', short: 'Barre' },
  { id: 'bore', label: 'Alésage (Ø int.)', short: 'Alésage' },
  { id: 'shaft', label: 'Arbre (Ø ext.)', short: 'Arbre' },
  { id: 'fit', label: 'Ajustement Arbre / Alésage', short: 'Jeu Ø' },
];

interface DilatationViewProps {
  initialPreset: { tempFinalC: number; label: string; lengthMm?: number } | null;
  records: SavedDilatationRecord[];
  onSaveRecord: (rec: SavedDilatationRecord) => void;
  onDeleteRecord: (id: string) => void;
}

function parseNum(s: string): number {
  return parseFloat(s.replace(',', '.'));
}

export function DilatationView({
  initialPreset,
  records,
  onSaveRecord,
  onDeleteRecord,
}: DilatationViewProps) {
  const [geometryType, setGeometryType] = useState<DilatationGeometryType>('length');

  // Single-part inputs (length / bore / shaft)
  const [metalId, setMetalId] = useState<string>('acier');
  const [customAlphaMicro, setCustomAlphaMicro] = useState<string>('11.5');
  const [dimStr, setDimStr] = useState<string>('125');
  const [tempInitStr, setTempInitStr] = useState<string>('20');
  const [tempFinalStr, setTempFinalStr] = useState<string>('260');
  const [labelStr, setLabelStr] = useState<string>('');
  const [savedToast, setSavedToast] = useState(false);

  // Fit mode inputs (Alésage + Arbre)
  const [boreMetalId, setBoreMetalId] = useState<string>('acier');
  const [boreCustomAlphaMicro, setBoreCustomAlphaMicro] = useState<string>('12.0');
  const [boreDiamStr, setBoreDiamStr] = useState<string>('47.000');
  const [boreTiStr, setBoreTiStr] = useState<string>('20');
  const [boreTfStr, setBoreTfStr] = useState<string>('200');

  const [shaftMetalId, setShaftMetalId] = useState<string>('inox304l');
  const [shaftCustomAlphaMicro, setShaftCustomAlphaMicro] = useState<string>('16.5');
  const [shaftDiamStr, setShaftDiamStr] = useState<string>('46.970');
  const [shaftTiStr, setShaftTiStr] = useState<string>('20');
  const [shaftTfStr, setShaftTfStr] = useState<string>('200');

  // Housing wall geometry for interference (serrage) Lamé contact pressure
  const [housingMode, setHousingMode] = useState<'massive' | 'ring'>('massive');
  const [housingOuterDiamStr, setHousingOuterDiamStr] = useState<string>('80');

  useEffect(() => {
    if (!initialPreset) return;
    setGeometryType('length');
    if (typeof initialPreset.lengthMm === 'number' && initialPreset.lengthMm > 0) {
      setDimStr(String(initialPreset.lengthMm));
    }
    setTempFinalStr(String(initialPreset.tempFinalC));
    setLabelStr(initialPreset.label);
  }, [initialPreset]);

  const activeMetal = METALS.find((m) => m.id === metalId) ?? METALS[0];
  const activeAlpha =
    metalId === 'custom'
      ? (parseNum(customAlphaMicro) || 0) * 1e-6
      : activeMetal.alpha;

  const boreMetal = METALS.find((m) => m.id === boreMetalId) ?? METALS[0];
  const shaftMetal = METALS.find((m) => m.id === shaftMetalId) ?? METALS[1];
  const boreAlpha =
    boreMetalId === 'custom'
      ? (parseNum(boreCustomAlphaMicro) || 0) * 1e-6
      : boreMetal.alpha;
  const shaftAlpha =
    shaftMetalId === 'custom'
      ? (parseNum(shaftCustomAlphaMicro) || 0) * 1e-6
      : shaftMetal.alpha;

  // Single part computation (L0 or Ø0)
  const parsedSingle = useMemo(() => {
    const D0 = parseNum(dimStr);
    const Ti = parseNum(tempInitStr);
    const Tf = parseNum(tempFinalStr);
    const valid =
      Number.isFinite(D0) &&
      D0 > 0 &&
      Number.isFinite(Ti) &&
      Number.isFinite(Tf) &&
      Number.isFinite(activeAlpha) &&
      activeAlpha > 0;
    if (!valid) {
      return { valid: false as const };
    }
    const deltaT = Tf - Ti;
    const deltaMm = D0 * activeAlpha * deltaT;
    const deltaMicrons = deltaMm * 1000;
    const finalMm = D0 + deltaMm;
    return {
      valid: true as const,
      D0,
      Ti,
      Tf,
      deltaT,
      deltaMm,
      deltaMicrons,
      finalMm,
    };
  }, [dimStr, tempInitStr, tempFinalStr, activeAlpha]);

  // Fit mode computation (Bore vs Shaft + Two-Material Analysis + Serrage / Lamé Mechanics)
  const parsedFit = useMemo(() => {
    const boreD0 = parseNum(boreDiamStr);
    const boreTi = parseNum(boreTiStr);
    const boreTf = parseNum(boreTfStr);
    const shaftD0 = parseNum(shaftDiamStr);
    const shaftTi = parseNum(shaftTiStr);
    const shaftTf = parseNum(shaftTfStr);
    const outerD = parseNum(housingOuterDiamStr);

    const valid =
      Number.isFinite(boreD0) &&
      boreD0 > 0 &&
      Number.isFinite(shaftD0) &&
      shaftD0 > 0 &&
      Number.isFinite(boreTi) &&
      Number.isFinite(boreTf) &&
      Number.isFinite(shaftTi) &&
      Number.isFinite(shaftTf) &&
      Number.isFinite(boreAlpha) &&
      boreAlpha > 0 &&
      Number.isFinite(shaftAlpha) &&
      shaftAlpha > 0;

    if (!valid) return { valid: false as const };

    const boreDeltaT = boreTf - boreTi;
    const shaftDeltaT = shaftTf - shaftTi;
    const boreDeltaMm = boreD0 * boreAlpha * boreDeltaT;
    const shaftDeltaMm = shaftD0 * shaftAlpha * shaftDeltaT;
    const boreFinalMm = boreD0 + boreDeltaMm;
    const shaftFinalMm = shaftD0 + shaftDeltaMm;

    const clearanceInitMm = boreD0 - shaftD0;
    const clearanceFinalMm = boreFinalMm - shaftFinalMm;
    const clearanceDeltaMm = clearanceFinalMm - clearanceInitMm;

    const serrageInitMm = clearanceInitMm < 0 ? -clearanceInitMm : 0;
    const serrageFinalMm = clearanceFinalMm < 0 ? -clearanceFinalMm : 0;

    const alphaDiff = boreAlpha - shaftAlpha; // >0 => alésage se dilate plus vite
    const materialsDifferent =
      boreMetalId !== shaftMetalId || Math.abs(alphaDiff) > 1e-9;

    // Uniform temperature transition T* (assuming both start at boreTi and heat/cool together)
    const rateDiffMmPerK = boreD0 * boreAlpha - shaftD0 * shaftAlpha;
    const uniformTransitionTempC =
      Math.abs(rateDiffMmPerK) > 1e-9
        ? boreTi + (shaftD0 - boreD0) / rateDiffMmPerK
        : null;

    // Uniform temperature sweep when both share the same temperature
    const sweepTemps = [20, 80, 150, 200, 250, 300];
    const uniformSweep = sweepTemps.map((t) => {
      const bD = boreD0 * (1 + boreAlpha * (t - boreTi));
      const sD = shaftD0 * (1 + shaftAlpha * (t - boreTi));
      return {
        tempC: t,
        clearanceMm: bD - sD,
      };
    });

    // Bore temperature needed to mount/dismount cleanly over shaftFinalMm (+0 and +20 µm)
    const boreTempZeroC =
      boreTi + (shaftFinalMm / boreD0 - 1) / boreAlpha;
    const boreTempMount20C =
      boreTi + ((shaftFinalMm + 0.02) / boreD0 - 1) / boreAlpha;
    const boreTempColdMount20C =
      boreTi + ((shaftD0 + 0.02) / boreD0 - 1) / boreAlpha;

    // Lamé interference-fit mechanics when serrage is present (final state, or initial if >0)
    const activeSerrageMm = serrageFinalMm > 0 ? serrageFinalMm : serrageInitMm;
    const activeDiamMm = serrageFinalMm > 0 ? shaftFinalMm : shaftD0;
    const ringValid =
      housingMode === 'massive' ||
      (Number.isFinite(outerD) && outerD > activeDiamMm + 0.1);
    const kLame =
      housingMode === 'massive' || !ringValid
        ? 1
        : (outerD * outerD + activeDiamMm * activeDiamMm) /
          (outerD * outerD - activeDiamMm * activeDiamMm);

    const boreCompFactor = (kLame + boreMetal.poisson) / (boreMetal.youngGpa * 1000);
    const shaftCompFactor = (1 - shaftMetal.poisson) / (shaftMetal.youngGpa * 1000);
    const totalCompliance = boreCompFactor + shaftCompFactor; // mm^2/N

    const contactPressureMpa =
      activeSerrageMm > 0 && totalCompliance > 0
        ? activeSerrageMm / (activeDiamMm * totalCompliance)
        : 0;
    const boreHoopStressMpa = contactPressureMpa * kLame;
    const boreVonMisesMpa =
      contactPressureMpa * Math.sqrt(kLame * kLame + kLame + 1);
    const boreElasticExpandMm = contactPressureMpa * activeDiamMm * boreCompFactor;
    const shaftElasticCompressMm = contactPressureMpa * activeDiamMm * shaftCompFactor;
    const plasticRisk = boreVonMisesMpa > boreMetal.yieldMpa;

    return {
      valid: true as const,
      boreD0,
      boreTi,
      boreTf,
      boreDeltaT,
      boreDeltaMm,
      boreFinalMm,
      shaftD0,
      shaftTi,
      shaftTf,
      shaftDeltaT,
      shaftDeltaMm,
      shaftFinalMm,
      clearanceInitMm,
      clearanceFinalMm,
      clearanceDeltaMm,
      serrageInitMm,
      serrageFinalMm,
      alphaDiff,
      materialsDifferent,
      rateDiffMmPerK,
      uniformTransitionTempC,
      uniformSweep,
      boreTempZeroC,
      boreTempMount20C,
      boreTempColdMount20C,
      ringValid,
      kLame,
      activeSerrageMm,
      contactPressureMpa,
      boreHoopStressMpa,
      boreVonMisesMpa,
      boreElasticExpandMm,
      shaftElasticCompressMm,
      plasticRisk,
    };
  }, [
    boreDiamStr,
    boreTiStr,
    boreTfStr,
    shaftDiamStr,
    shaftTiStr,
    shaftTfStr,
    boreAlpha,
    shaftAlpha,
    boreMetalId,
    shaftMetalId,
    boreMetal.poisson,
    boreMetal.youngGpa,
    boreMetal.yieldMpa,
    shaftMetal.poisson,
    shaftMetal.youngGpa,
    housingMode,
    housingOuterDiamStr,
  ]);

  const handleGeometrySwitch = (nextType: DilatationGeometryType) => {
    setGeometryType(nextType);
    if (nextType === 'length' && (dimStr === '47' || dimStr === '27')) {
      setDimStr('125');
    } else if (nextType === 'bore' && dimStr === '125') {
      setDimStr('47');
    } else if (nextType === 'shaft' && dimStr === '125') {
      setDimStr('27');
    }
  };

  const handleSwapTemps = () => {
    setTempInitStr(tempFinalStr);
    setTempFinalStr(tempInitStr);
  };

  const handleApplyFitPreset = (
    preset: '304l-steel' | 'nozzle-plate' | 'shrink-fit'
  ) => {
    if (preset === '304l-steel') {
      setBoreMetalId('acier');
      setBoreDiamStr('47.000');
      setBoreTiStr('20');
      setBoreTfStr('200');
      setShaftMetalId('inox304l');
      setShaftDiamStr('46.970');
      setShaftTiStr('20');
      setShaftTfStr('200');
      setHousingMode('massive');
    } else if (preset === 'nozzle-plate') {
      setBoreMetalId('acier');
      setBoreDiamStr('47.000');
      setBoreTiStr('20');
      setBoreTfStr('80');
      setShaftMetalId('inox');
      setShaftDiamStr('46.960');
      setShaftTiStr('20');
      setShaftTfStr('250');
      setHousingMode('massive');
    } else {
      setBoreMetalId('acier');
      setBoreDiamStr('37.000');
      setBoreTiStr('20');
      setBoreTfStr('20');
      setShaftMetalId('inox304l');
      setShaftDiamStr('37.030');
      setShaftTiStr('20');
      setShaftTfStr('20');
      setHousingMode('ring');
      setHousingOuterDiamStr('75');
    }
  };

  const handleSetInitialClearanceUm = (targetClearanceUm: number) => {
    const boreD0 = parseNum(boreDiamStr);
    if (!Number.isFinite(boreD0) || boreD0 <= 0) return;
    setShaftDiamStr((boreD0 - targetClearanceUm / 1000).toFixed(3));
  };

  const handleSave = () => {
    if (geometryType === 'fit') {
      if (!parsedFit.valid) return;
      onSaveRecord({
        id: `dil-${Date.now()}`,
        label:
          labelStr.trim() ||
          `Ajustement Ø${parsedFit.boreD0.toFixed(2)} (${boreMetal.shortName}/${shaftMetal.shortName})`,
        metalId: `${boreMetalId}/${shaftMetalId}`,
        metalName: `${boreMetal.shortName} / ${shaftMetal.shortName}`,
        alpha: shaftAlpha,
        lengthMm: parsedFit.boreD0,
        tempInitialC: parsedFit.shaftTi,
        tempFinalC: parsedFit.shaftTf,
        deltaLCm: parsedFit.clearanceDeltaMm / 10,
        deltaLMm: parsedFit.clearanceDeltaMm,
        finalLengthMm: parsedFit.clearanceFinalMm,
        geometryType: 'fit',
        clearanceFinalMm: parsedFit.clearanceFinalMm,
        createdAt: new Date().toISOString(),
      });
    } else {
      if (!parsedSingle.valid) return;
      const prefix =
        geometryType === 'bore'
          ? 'Alésage Ø'
          : geometryType === 'shaft'
          ? 'Arbre Ø'
          : 'Barre L₀';
      onSaveRecord({
        id: `dil-${Date.now()}`,
        label:
          labelStr.trim() ||
          `${activeMetal.shortName} · ${prefix} ${parsedSingle.D0} mm (${parsedSingle.Ti}→${parsedSingle.Tf}°C)`,
        metalId,
        metalName: activeMetal.shortName,
        alpha: activeAlpha,
        lengthMm: parsedSingle.D0,
        tempInitialC: parsedSingle.Ti,
        tempFinalC: parsedSingle.Tf,
        deltaLCm: parsedSingle.deltaMm / 10,
        deltaLMm: parsedSingle.deltaMm,
        finalLengthMm: parsedSingle.finalMm,
        geometryType,
        createdAt: new Date().toISOString(),
      });
    }
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  const handleReset = () => {
    setMetalId('acier');
    setDimStr(geometryType === 'bore' ? '47' : geometryType === 'shaft' ? '27' : '125');
    setTempInitStr('20');
    setTempFinalStr('260');
    setLabelStr('');
    handleApplyFitPreset('304l-steel');
  };

  const visualDeltaPx = parsedSingle.valid
    ? Math.max(-48, Math.min(56, (parsedSingle.deltaMm / Math.max(parsedSingle.D0, 1)) * 12000))
    : 0;

  // Radial amplification for circular bore/shaft SVG
  const radialDeltaPx = parsedSingle.valid
    ? Math.max(-14, Math.min(18, (parsedSingle.deltaMm / Math.max(parsedSingle.D0, 1)) * 4200))
    : 0;

  // Labels depending on geometry & deltaT sign
  const isDiameter = geometryType === 'bore' || geometryType === 'shaft';
  const sym0 = isDiameter ? 'Ø₀' : 'L₀';
  const symF = isDiameter ? 'Øf' : 'Lf';
  const deltaSym = isDiameter ? 'ΔØ' : 'ΔL';

  const singleDeltaTitle = parsedSingle.valid
    ? parsedSingle.deltaT < 0
      ? `Contraction ${deltaSym}`
      : parsedSingle.deltaT > 0
      ? `Dilatation ${deltaSym}`
      : `Variation ${deltaSym}`
    : `Variation ${deltaSym}`;

  const singleFinalTitle =
    geometryType === 'bore'
      ? `Alésage final ${symF}`
      : geometryType === 'shaft'
      ? `Arbre final ${symF}`
      : `Longueur finale ${symF}`;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* High-Contrast Illustrated Header */}
      <div className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-orange-400">
              Calculateur de Dilatation Thermique · Barre, Alésage, Arbre &amp; Serrage Lamé
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Dilatation Thermique Outillage &amp; Ajustements
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Comparez Acier, Inox 304L, Inox 1.2316, Titane, CuBe2, Alu 7075 et Carbure sur barre
              ou diamètre, puis simulez les jeux et serrages de frettage entre 2 matériaux différents.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser les valeurs</span>
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 relative min-h-[140px] bg-slate-900">
          <img
            src={thermalGaugeImg}
            alt="Contrôle dilatation alésage et arbre au comparateur"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B192C]/75 via-[#0B192C]/20 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* Geometry Mode Selector */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-300/80 border border-slate-300 rounded-xl overflow-x-auto max-w-full sm:w-fit">
        {GEOMETRY_TABS.map((tab) => {
          const active = geometryType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleGeometrySwitch(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B192C] text-white shadow-xs'
                  : 'text-slate-800 hover:bg-white/75'
              }`}
            >
              {tab.id === 'length' && <Ruler className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-sky-700'}`} />}
              {tab.id === 'bore' && <CircleDot className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-sky-700'}`} />}
              {tab.id === 'shaft' && <Circle className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-sky-700'}`} />}
              {tab.id === 'fit' && <Layers className={`w-3.5 h-3.5 ${active ? 'text-orange-400' : 'text-orange-700'}`} />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 sm:p-6 space-y-5 shadow-xs">
          {geometryType !== 'fit' ? (
            <>
              <div>
                <label
                  htmlFor="dil-metal"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Métal / Alliage
                </label>
                <select
                  id="dil-metal"
                  value={metalId}
                  onChange={(e) => setMetalId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                >
                  {METALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.id !== 'custom' ? `(α = ${(m.alpha * 1e6).toFixed(1)})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5">{activeMetal.note}</p>
              </div>

              {metalId === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Coefficient α (× 10⁻⁶ K⁻¹)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={customAlphaMicro}
                    onChange={(e) => setCustomAlphaMicro(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="dil-dim"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {geometryType === 'bore'
                    ? 'Diamètre initial alésage Ø₀ (mm)'
                    : geometryType === 'shaft'
                    ? 'Diamètre initial arbre Ø₀ (mm)'
                    : 'Longueur initiale barre L₀ (mm)'}
                </label>
                <input
                  id="dil-dim"
                  type="text"
                  inputMode="decimal"
                  value={dimStr}
                  onChange={(e) => setDimStr(e.target.value)}
                  placeholder={geometryType === 'length' ? '125' : '47'}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                />
                {geometryType === 'bore' && (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Un alésage se dilate vers l’extérieur comme la matière pleine : lorsque la température augmente, son diamètre intérieur augmente.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Plage thermique (Initial → Final)
                  </span>
                  <button
                    type="button"
                    onClick={handleSwapTemps}
                    title="Inverser température initiale et finale"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>Inverser Ti ↔ Tf</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="dil-ti"
                      className="block text-xs font-medium text-slate-600 mb-1.5"
                    >
                      Température initiale (°C)
                    </label>
                    <input
                      id="dil-ti"
                      type="text"
                      inputMode="decimal"
                      value={tempInitStr}
                      onChange={(e) => setTempInitStr(e.target.value)}
                      placeholder="20"
                      className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dil-tf"
                      className="block text-xs font-medium text-slate-600 mb-1.5"
                    >
                      Température finale (°C)
                    </label>
                    <input
                      id="dil-tf"
                      type="text"
                      inputMode="decimal"
                      value={tempFinalStr}
                      onChange={(e) => setTempFinalStr(e.target.value)}
                      placeholder="260"
                      className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* FIT MODE INPUTS: Bore + Shaft */
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-800">
                  Cas rapides atelier (2 matériaux &amp; frettage)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyFitPreset('304l-steel')}
                    className="px-2.5 py-1 text-[11px] font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-md cursor-pointer"
                  >
                    304L dans Acier P20
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyFitPreset('nozzle-plate')}
                    className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    Buse / Plaque moule
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyFitPreset('shrink-fit')}
                    className="px-2.5 py-1 text-[11px] font-semibold text-orange-800 bg-orange-50 hover:bg-orange-100 rounded-md cursor-pointer"
                  >
                    Frettage / Serrage 30 µm
                  </button>
                </div>
              </div>

              {/* Bore Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    1. Alésage (Logement / Bague)
                  </p>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    α = {(boreAlpha * 1e6).toFixed(1)} · E = {boreMetal.youngGpa} GPa
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <select
                      value={boreMetalId}
                      onChange={(e) => setBoreMetalId(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                    >
                      {METALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.id !== 'custom' ? `(α = ${(m.alpha * 1e6).toFixed(1)})` : ''}
                        </option>
                      ))}
                    </select>
                    {boreMetalId === 'custom' && (
                      <div className="mt-2 flex items-center gap-2">
                        <label className="text-[11px] text-slate-600 shrink-0">
                          α alésage (10⁻⁶ K⁻¹)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={boreCustomAlphaMicro}
                          onChange={(e) => setBoreCustomAlphaMicro(e.target.value)}
                          className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Ø Alésage initial (mm)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={boreDiamStr}
                      onChange={(e) => setBoreDiamStr(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Ti (°C)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={boreTiStr}
                        onChange={(e) => setBoreTiStr(e.target.value)}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Tf (°C)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={boreTfStr}
                        onChange={(e) => setBoreTfStr(e.target.value)}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Shaft Box */}
              <div className="p-4 rounded-xl bg-sky-50/40 border border-sky-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    2. Arbre (Buse / Axe / Insert)
                  </p>
                  <span className="text-[11px] font-mono tabular-nums text-sky-800">
                    α = {(shaftAlpha * 1e6).toFixed(1)} · E = {shaftMetal.youngGpa} GPa
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <select
                      value={shaftMetalId}
                      onChange={(e) => setShaftMetalId(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                    >
                      {METALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.id !== 'custom' ? `(α = ${(m.alpha * 1e6).toFixed(1)})` : ''}
                        </option>
                      ))}
                    </select>
                    {shaftMetalId === 'custom' && (
                      <div className="mt-2 flex items-center gap-2">
                        <label className="text-[11px] text-slate-600 shrink-0">
                          α arbre (10⁻⁶ K⁻¹)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={shaftCustomAlphaMicro}
                          onChange={(e) => setShaftCustomAlphaMicro(e.target.value)}
                          className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Ø Arbre initial (mm)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={shaftDiamStr}
                      onChange={(e) => setShaftDiamStr(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Ti (°C)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={shaftTiStr}
                        onChange={(e) => setShaftTiStr(e.target.value)}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Tf (°C)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={shaftTfStr}
                        onChange={(e) => setShaftTfStr(e.target.value)}
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Initial Fit / Serrage buttons */}
                <div className="pt-2 border-t border-sky-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700">
                      Réglage rapide jeu / serrage initial :
                    </span>
                    {parsedFit.valid && (
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          parsedFit.clearanceInitMm < 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {parsedFit.clearanceInitMm < 0
                          ? `Serrage S₀ = ${parsedFit.serrageInitMm * 1000 >= 0 ? (parsedFit.serrageInitMm * 1000).toFixed(1) : '0'} µm`
                          : `Jeu J₀ = +${(parsedFit.clearanceInitMm * 1000).toFixed(1)} µm`}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Serrage 40 µm', um: -40 },
                      { label: 'Serrage 20 µm', um: -20 },
                      { label: 'Juste 0 µm', um: 0 },
                      { label: 'Jeu +20 µm', um: 20 },
                      { label: 'Jeu +40 µm', um: 40 },
                    ].map((opt) => (
                      <button
                        key={opt.um}
                        type="button"
                        onClick={() => handleSetInitialClearanceUm(opt.um)}
                        className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border cursor-pointer transition-colors ${
                          opt.um < 0
                            ? 'bg-red-50/70 border-red-200 text-red-800 hover:bg-red-100'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Housing Envelope for Serrage Mechanics */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="text-xs font-bold text-slate-800">
                  Enveloppe extérieure de l’alésage (calcul de serrage)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHousingMode('massive')}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                      housingMode === 'massive'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Plaque massive (D_ext ≫ Ø)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHousingMode('ring')}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                      housingMode === 'ring'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Bague / Douille (D_ext)
                  </button>
                </div>
                {housingMode === 'ring' && (
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-[11px] text-slate-600">
                      Diamètre extérieur bague D_ext (mm)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={housingOuterDiamStr}
                      onChange={(e) => setHousingOuterDiamStr(e.target.value)}
                      className="w-28 px-2.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <input
              type="text"
              value={labelStr}
              onChange={(e) => setLabelStr(e.target.value)}
              placeholder={
                geometryType === 'bore'
                  ? 'Libellé (ex: Alésage logement buse Ø47)...'
                  : geometryType === 'shaft'
                  ? 'Libellé (ex: Arbre corps buse Ø27)...'
                  : geometryType === 'fit'
                  ? 'Libellé (ex: Jeu buse / logement H7/g6)...'
                  : 'Libellé du calcul (ex: Buse L=125 mm)...'
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              disabled={geometryType === 'fit' ? !parsedFit.valid : !parsedSingle.valid}
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer dans l’historique</span>
            </button>
            {savedToast && (
              <p className="text-xs font-semibold text-emerald-700">
                Calcul enregistré.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Results & Schematics */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
            {geometryType !== 'fit' ? (
              parsedSingle.valid ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-slate-900 text-white">
                      <p className="text-xs text-slate-400">{singleDeltaTitle}</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-sky-400 mt-1">
                        {parsedSingle.deltaMm >= 0 ? '+' : ''}
                        {parsedSingle.deltaMm.toFixed(4)} mm
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-300 mt-0.5">
                        {parsedSingle.deltaMicrons >= 0 ? '+' : ''}
                        {parsedSingle.deltaMicrons.toFixed(1)} µm
                        {isDiameter && ` (rayon ${(parsedSingle.deltaMicrons / 2).toFixed(1)} µm)`}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs text-slate-500">{singleFinalTitle}</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {parsedSingle.finalMm.toFixed(4)} mm
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                        {sym0} = {parsedSingle.D0.toFixed(3)} mm
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs text-slate-500">Écart thermique ΔT</p>
                      <p
                        className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                          parsedSingle.deltaT < 0 ? 'text-sky-700' : 'text-orange-600'
                        }`}
                      >
                        {parsedSingle.deltaT >= 0 ? '+' : ''}
                        {parsedSingle.deltaT.toFixed(1)} °C
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                        α = {(activeAlpha * 1e6).toFixed(2)} × 10⁻⁶ K⁻¹
                      </p>
                    </div>
                  </div>

                  {/* Schematic: Linear bar OR Circular Bore/Shaft cross-section */}
                  {geometryType === 'length' ? (
                    <div className="bg-blueprint-grid border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-600 shrink-0" />
                          Schéma comparatif barre (amplifié pour lisibilité)
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {parsedSingle.Ti}°C → {parsedSingle.Tf}°C
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 560 120"
                        className="w-full h-24 sm:h-28"
                        role="img"
                        aria-label="Schéma comparatif barre entre état initial et état final"
                      >
                        <line
                          x1="36"
                          y1="14"
                          x2="36"
                          y2="108"
                          stroke="#0F172A"
                          strokeWidth="2.5"
                        />
                        <text x="24" y="116" fontSize="10" fill="#64748B" fontFamily="monospace">
                          0
                        </text>

                        <rect x="36" y="24" width="360" height="24" rx="3" fill="#64748B" />
                        <text x="46" y="40" fontSize="11" fill="#FFFFFF" fontWeight="600">
                          État initial ({parsedSingle.Ti} °C) · L₀ = {parsedSingle.D0} mm
                        </text>

                        <rect
                          x="36"
                          y="62"
                          width={
                            visualDeltaPx >= 0
                              ? 360
                              : Math.max(230, 360 + visualDeltaPx)
                          }
                          height="24"
                          rx="3"
                          fill="#0284C7"
                        />
                        {visualDeltaPx > 0 && (
                          <rect
                            x="396"
                            y="62"
                            width={visualDeltaPx}
                            height="24"
                            rx="2"
                            fill="#EA580C"
                          />
                        )}
                        {visualDeltaPx < 0 && (
                          <rect
                            x={36 + Math.max(230, 360 + visualDeltaPx)}
                            y="62"
                            width={396 - (36 + Math.max(230, 360 + visualDeltaPx))}
                            height="24"
                            rx="2"
                            fill="#FFEDD5"
                            stroke="#EA580C"
                            strokeWidth="1.5"
                            strokeDasharray="3 2"
                          />
                        )}
                        <text x="46" y="78" fontSize="11" fill="#FFFFFF" fontWeight="600">
                          État final ({parsedSingle.Tf} °C) · Lf = {parsedSingle.finalMm.toFixed(3)} mm
                        </text>

                        <line
                          x1="396"
                          y1="18"
                          x2="396"
                          y2="98"
                          stroke="#64748B"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={Math.min(460, 404 + Math.max(0, visualDeltaPx))}
                          y="78"
                          fontSize="11"
                          fill="#EA580C"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          ΔL {parsedSingle.deltaMm >= 0 ? '+' : ''}
                          {parsedSingle.deltaMm.toFixed(4)} mm
                        </text>
                      </svg>
                    </div>
                  ) : (
                    <div className="bg-blueprint-grid border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-600 shrink-0" />
                          Coupe radiale {geometryType === 'bore' ? 'Alésage (trou)' : 'Arbre (barre cylindrique)'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {parsedSingle.Ti}°C → {parsedSingle.Tf}°C
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 560 175"
                        className="w-full h-40 sm:h-44"
                        role="img"
                        aria-label="Coupe radiale alésage ou arbre"
                      >
                        {geometryType === 'bore' ? (
                          <>
                            {/* Outer machined plate */}
                            <rect
                              x="44"
                              y="14"
                              width="156"
                              height="146"
                              rx="8"
                              fill="#CBD5E1"
                              stroke="#475569"
                              strokeWidth="2"
                            />
                            {/* Final bore hole */}
                            <circle
                              cx="122"
                              cy="87"
                              r={42 + radialDeltaPx}
                              fill="#F8FAFC"
                              stroke="#0284C7"
                              strokeWidth="2.5"
                            />
                            {/* Initial bore hole dashed reference */}
                            <circle
                              cx="122"
                              cy="87"
                              r={42}
                              fill="none"
                              stroke="#EA580C"
                              strokeWidth="1.5"
                              strokeDasharray="4 3"
                            />
                          </>
                        ) : (
                          <>
                            {/* Solid shaft final circle */}
                            <circle
                              cx="122"
                              cy="87"
                              r={46 + radialDeltaPx}
                              fill={radialDeltaPx >= 0 ? '#0284C7' : '#0369A1'}
                              fillOpacity="0.22"
                              stroke="#0284C7"
                              strokeWidth="2.5"
                            />
                            {/* Initial shaft dashed reference */}
                            <circle
                              cx="122"
                              cy="87"
                              r={46}
                              fill="#94A3B8"
                              fillOpacity="0.25"
                              stroke="#EA580C"
                              strokeWidth="1.5"
                              strokeDasharray="4 3"
                            />
                          </>
                        )}

                        {/* Crosshairs */}
                        <line x1="60" y1="87" x2="184" y2="87" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="122" y1="24" x2="122" y2="150" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />

                        {/* Text Legend on right */}
                        <text x="236" y="42" fontSize="12" fill="#0F172A" fontWeight="700">
                          {geometryType === 'bore' ? 'Alésage intérieur' : 'Arbre plein'} · {activeMetal.shortName}
                        </text>
                        <line x1="236" y1="68" x2="262" y2="68" stroke="#EA580C" strokeWidth="2" strokeDasharray="4 3" />
                        <text x="272" y="72" fontSize="11.5" fill="#475569" fontFamily="monospace">
                          Initial ({parsedSingle.Ti}°C) : Ø₀ = {parsedSingle.D0.toFixed(3)} mm
                        </text>

                        <line x1="236" y1="98" x2="262" y2="98" stroke="#0284C7" strokeWidth="3" />
                        <text x="272" y="102" fontSize="11.5" fill="#0F172A" fontWeight="700" fontFamily="monospace">
                          Final ({parsedSingle.Tf}°C) : Øf = {parsedSingle.finalMm.toFixed(4)} mm
                        </text>

                        <text x="236" y="136" fontSize="12" fill="#EA580C" fontWeight="700" fontFamily="monospace">
                          ΔØ = {parsedSingle.deltaMm >= 0 ? '+' : ''}
                          {parsedSingle.deltaMm.toFixed(4)} mm ({parsedSingle.deltaMicrons >= 0 ? '+' : ''}
                          {parsedSingle.deltaMicrons.toFixed(1)} µm)
                        </text>
                      </svg>
                    </div>
                  )}

                  {/* Multi-alloy comparison table */}
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-bold text-slate-700">
                      Comparatif multi-alliages pour {sym0} = {parsedSingle.D0} mm et ΔT = {parsedSingle.deltaT} °C
                    </h2>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <th className="py-2 px-3 font-semibold">Alliage</th>
                            <th className="py-2 px-3 font-semibold text-right">α (10⁻⁶/K)</th>
                            <th className="py-2 px-3 font-semibold text-right">{deltaSym} (mm)</th>
                            <th className="py-2 px-3 font-semibold text-right">{deltaSym} (µm)</th>
                            <th className="py-2 px-3 font-semibold text-right">{symF} (mm)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {METALS.filter((m) => m.id !== 'custom').map((m) => {
                            const dMm = parsedSingle.D0 * m.alpha * parsedSingle.deltaT;
                            const isCurrent = m.id === metalId;
                            return (
                              <tr
                                key={m.id}
                                className={isCurrent ? 'bg-sky-50/70 font-semibold' : ''}
                              >
                                <td className="py-2 px-3 text-slate-900">{m.name}</td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                                  {(m.alpha * 1e6).toFixed(1)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                                  {dMm >= 0 ? '+' : ''}
                                  {dMm.toFixed(4)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                                  {dMm >= 0 ? '+' : ''}
                                  {(dMm * 1000).toFixed(1)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                                  {(parsedSingle.D0 + dMm).toFixed(4)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-red-600 font-medium">
                  Erreur : saisissez des valeurs numériques valides ({sym0} &gt; 0).
                </p>
              )
            ) : parsedFit.valid ? (
              /* FIT MODE RESULTS */
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900 text-white">
                    <p className="text-xs text-slate-400">
                      {parsedFit.clearanceFinalMm >= 0
                        ? 'Jeu diamétral final Jf'
                        : 'Serrage diamétral final Sf'}
                    </p>
                    <p
                      className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                        parsedFit.clearanceFinalMm > 0.005
                          ? 'text-emerald-400'
                          : parsedFit.clearanceFinalMm >= 0
                          ? 'text-amber-300'
                          : 'text-red-400'
                      }`}
                    >
                      {parsedFit.clearanceFinalMm >= 0
                        ? `+${(parsedFit.clearanceFinalMm * 1000).toFixed(1)} µm`
                        : `${(parsedFit.serrageFinalMm * 1000).toFixed(1)} µm`}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-300 mt-0.5">
                      {parsedFit.clearanceFinalMm > 0.005
                        ? 'Jeu libre'
                        : parsedFit.clearanceFinalMm >= 0
                        ? 'Jeu juste / glissant'
                        : 'Serrage / Frettage'}{' '}
                      ·{' '}
                      {parsedFit.clearanceFinalMm >= 0
                        ? `+${parsedFit.clearanceFinalMm.toFixed(4)}`
                        : `-${parsedFit.serrageFinalMm.toFixed(4)}`}{' '}
                      mm
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">
                      Alésage final ({boreMetal.shortName})
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {parsedFit.boreFinalMm.toFixed(4)} mm
                    </p>
                    <p className="text-xs font-mono tabular-nums text-sky-700 mt-0.5">
                      ΔØ {parsedFit.boreDeltaMm >= 0 ? '+' : ''}
                      {(parsedFit.boreDeltaMm * 1000).toFixed(1)} µm
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">
                      Arbre final ({shaftMetal.shortName})
                    </p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {parsedFit.shaftFinalMm.toFixed(4)} mm
                    </p>
                    <p className="text-xs font-mono tabular-nums text-orange-600 mt-0.5">
                      ΔØ {parsedFit.shaftDeltaMm >= 0 ? '+' : ''}
                      {(parsedFit.shaftDeltaMm * 1000).toFixed(1)} µm
                    </p>
                  </div>
                </div>

                {/* Two-Material Differential Comparison */}
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    parsedFit.materialsDifferent
                      ? 'bg-sky-50/60 border-sky-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {parsedFit.materialsDifferent
                          ? `2 matériaux différents : ${boreMetal.shortName} (alésage) vs ${shaftMetal.shortName} (arbre)`
                          : `Matériau identique : ${boreMetal.shortName}`}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                      Δα = {parsedFit.alphaDiff >= 0 ? '+' : ''}
                      {(parsedFit.alphaDiff * 1e6).toFixed(2)} × 10⁻⁶ K⁻¹
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {!parsedFit.materialsDifferent ? (
                      <>
                        Les deux pièces ont le même coefficient de dilatation (α ={' '}
                        {(boreAlpha * 1e6).toFixed(1)} × 10⁻⁶ K⁻¹). À température uniforme,
                        le jeu reste quasi constant ; seul un écart thermique entre alésage
                        et arbre modifie le serrage.
                      </>
                    ) : parsedFit.alphaDiff < 0 ? (
                      <>
                        <strong>L’arbre ({shaftMetal.shortName}) se dilate plus vite</strong>{' '}
                        que l’alésage ({boreMetal.shortName}). Si l’ensemble chauffe, le jeu
                        diminue de{' '}
                        <span className="font-mono font-semibold">
                          {Math.abs(parsedFit.rateDiffMmPerK * 1000).toFixed(2)} µm/°C
                        </span>
                        {parsedFit.uniformTransitionTempC !== null && (
                          <>
                            {' '}
                            et bascule vers le <strong>serrage / coincement</strong> à{' '}
                            <span className="font-mono font-bold text-red-700">
                              T* ≈ {parsedFit.uniformTransitionTempC.toFixed(1)} °C
                            </span>
                            .
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <strong>L’alésage ({boreMetal.shortName}) se dilate plus vite</strong>{' '}
                        que l’arbre ({shaftMetal.shortName}). Si l’ensemble chauffe, le jeu
                        augmente de{' '}
                        <span className="font-mono font-semibold">
                          +{(parsedFit.rateDiffMmPerK * 1000).toFixed(2)} µm/°C
                        </span>
                        {parsedFit.uniformTransitionTempC !== null &&
                          parsedFit.clearanceInitMm < 0 && (
                            <>
                              {' '}
                              (perte totale du serrage de frettage à{' '}
                              <span className="font-mono font-bold text-amber-800">
                                T* ≈ {parsedFit.uniformTransitionTempC.toFixed(1)} °C
                              </span>
                              ).
                            </>
                          )}
                      </>
                    )}
                  </p>

                  {/* Uniform Temperature Behavior Grid */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-600">
                      Évolution à température uniforme (si alésage et arbre sont à la même T°) :
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {parsedFit.uniformSweep.map((pt) => {
                        const um = pt.clearanceMm * 1000;
                        const isTight = pt.clearanceMm < 0;
                        return (
                          <div
                            key={pt.tempC}
                            className={`px-2 py-1.5 rounded-lg border text-center ${
                              isTight
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : 'bg-white border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="text-[10px] font-mono text-slate-500">
                              {pt.tempC} °C
                            </div>
                            <div
                              className={`text-[11px] font-mono tabular-nums font-bold ${
                                isTight ? 'text-red-700' : 'text-emerald-700'
                              }`}
                            >
                              {isTight
                                ? `S ${(-um).toFixed(0)}µm`
                                : `J +${um.toFixed(0)}µm`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Serrage / Frettage Mechanical Analysis */}
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    parsedFit.serrageFinalMm > 0 || parsedFit.serrageInitMm > 0
                      ? 'bg-orange-50/50 border-orange-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Prise en compte du serrage (Frettage &amp; Contraintes Lamé)
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-600">
                      {housingMode === 'massive'
                        ? 'Plaque massive (KL = 1,00)'
                        : parsedFit.ringValid
                        ? `Bague D_ext ${housingOuterDiamStr} mm (KL = ${parsedFit.kLame.toFixed(2)})`
                        : 'D_ext bague invalide'}
                    </span>
                  </div>

                  {parsedFit.activeSerrageMm > 0 ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 bg-white rounded-lg border border-orange-200/80">
                          <p className="text-[11px] text-slate-500">
                            Pression radiale de contact p
                          </p>
                          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                            {parsedFit.contactPressureMpa.toFixed(1)} MPa
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500">
                            Pour serrage {(parsedFit.activeSerrageMm * 1000).toFixed(1)} µm
                          </p>
                        </div>

                        <div className="p-3 bg-white rounded-lg border border-orange-200/80">
                          <p className="text-[11px] text-slate-500">
                            Contrainte Von Mises alésage
                          </p>
                          <p
                            className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                              parsedFit.plasticRisk ? 'text-red-700' : 'text-slate-900'
                            }`}
                          >
                            {parsedFit.boreVonMisesMpa.toFixed(1)} MPa
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500">
                            Re0,2 {boreMetal.shortName} ≈ {boreMetal.yieldMpa} MPa
                          </p>
                        </div>

                        <div className="p-3 bg-white rounded-lg border border-orange-200/80">
                          <p className="text-[11px] text-slate-500">
                            Chauffage alésage montage (+20 µm)
                          </p>
                          <p className="text-lg font-bold font-mono tabular-nums text-sky-800 mt-0.5">
                            {parsedFit.boreTempMount20C.toFixed(0)} °C
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500">
                            Jeu nul à {parsedFit.boreTempZeroC.toFixed(0)} °C
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 space-y-1">
                        <p>
                          Répartition élastique du serrage : l’alésage ({boreMetal.shortName})
                          s’ouvre de{' '}
                          <span className="font-mono font-semibold">
                            +{(parsedFit.boreElasticExpandMm * 1000).toFixed(1)} µm
                          </span>{' '}
                          et l’arbre ({shaftMetal.shortName}) se comprime de{' '}
                          <span className="font-mono font-semibold">
                            -{(parsedFit.shaftElasticCompressMm * 1000).toFixed(1)} µm
                          </span>
                          .
                        </p>
                        {parsedFit.plasticRisk && (
                          <p className="font-semibold text-red-700">
                            Attention : la contrainte calculée ({parsedFit.boreVonMisesMpa.toFixed(0)} MPa) dépasse la limite élastique indicative de {boreMetal.shortName} ({boreMetal.yieldMpa} MPa) — risque de déformation permanente ou fissuration.
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-600">
                      Aucun serrage détecté sur cet ajustement (jeu positif de{' '}
                      <span className="font-mono font-semibold text-emerald-700">
                        +{(parsedFit.clearanceFinalMm * 1000).toFixed(1)} µm
                      </span>
                      ). Saisissez un Ø arbre supérieur à Ø alésage (ou sélectionnez un
                      raccourci <em>Serrage</em>) pour calculer la pression de frettage, la
                      contrainte Lamé et la température de montage.
                    </p>
                  )}
                </div>

                {/* Fit Concentric SVG Schematic */}
                <div className="bg-blueprint-grid border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-sky-700 shrink-0" />
                      Schéma d’ajustement Arbre / Alésage en état final
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {parsedFit.clearanceInitMm >= 0
                        ? `J₀ = +${(parsedFit.clearanceInitMm * 1000).toFixed(1)} µm`
                        : `S₀ = ${(parsedFit.serrageInitMm * 1000).toFixed(1)} µm`}{' '}
                      →{' '}
                      {parsedFit.clearanceFinalMm >= 0
                        ? `Jf = +${(parsedFit.clearanceFinalMm * 1000).toFixed(1)} µm`
                        : `Sf = ${(parsedFit.serrageFinalMm * 1000).toFixed(1)} µm`}
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 560 175"
                    className="w-full h-40 sm:h-44"
                    role="img"
                    aria-label="Schéma concentrique d'ajustement arbre dans alésage"
                  >
                    {/* Outer plate block */}
                    <rect
                      x="44"
                      y="14"
                      width="156"
                      height="146"
                      rx="8"
                      fill="#CBD5E1"
                      stroke="#475569"
                      strokeWidth="2"
                    />
                    {/* Bore hole */}
                    <circle
                      cx="122"
                      cy="87"
                      r="52"
                      fill="#FFFFFF"
                      stroke="#0284C7"
                      strokeWidth="2.5"
                    />
                    {/* Shaft radius dynamically scaled relative to bore */}
                    {(() => {
                      const gapVis = Math.max(
                        -12,
                        Math.min(14, parsedFit.clearanceFinalMm * 140)
                      );
                      const shaftR = 52 - gapVis;
                      const isInterference = parsedFit.clearanceFinalMm < 0;
                      return (
                        <circle
                          cx="122"
                          cy="87"
                          r={shaftR}
                          fill={isInterference ? '#EF4444' : '#0EA5E9'}
                          fillOpacity={isInterference ? '0.32' : '0.28'}
                          stroke={isInterference ? '#DC2626' : '#0369A1'}
                          strokeWidth="2"
                        />
                      );
                    })()}
                    <line x1="60" y1="87" x2="184" y2="87" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1="122" y1="24" x2="122" y2="150" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />

                    <text x="236" y="42" fontSize="12" fill="#0F172A" fontWeight="700">
                      Bilan d’ajustement en service
                    </text>
                    <text x="236" y="70" fontSize="11.5" fill="#475569" fontFamily="monospace">
                      Alésage ({boreMetal.shortName}, {parsedFit.boreTf}°C) : {parsedFit.boreFinalMm.toFixed(4)} mm
                    </text>
                    <text x="236" y="96" fontSize="11.5" fill="#475569" fontFamily="monospace">
                      Arbre ({shaftMetal.shortName}, {parsedFit.shaftTf}°C) : {parsedFit.shaftFinalMm.toFixed(4)} mm
                    </text>
                    <text
                      x="236"
                      y="130"
                      fontSize="12.5"
                      fill={parsedFit.clearanceFinalMm >= 0 ? '#059669' : '#DC2626'}
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {parsedFit.clearanceFinalMm >= 0
                        ? `Jeu Jf = +${parsedFit.clearanceFinalMm.toFixed(4)} mm (+${(parsedFit.clearanceFinalMm * 1000).toFixed(1)} µm)`
                        : `Serrage Sf = ${parsedFit.serrageFinalMm.toFixed(4)} mm (${(parsedFit.serrageFinalMm * 1000).toFixed(1)} µm)`}
                    </text>
                  </svg>
                </div>

                {/* Fit Summary Table */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-3 font-semibold">Élément</th>
                        <th className="py-2 px-3 font-semibold text-right">Initial (mm)</th>
                        <th className="py-2 px-3 font-semibold text-right">Final (mm)</th>
                        <th className="py-2 px-3 font-semibold text-right">Variation (µm)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          Alésage ({boreMetal.shortName} · α {(boreAlpha * 1e6).toFixed(1)} · {parsedFit.boreTi}→{parsedFit.boreTf}°C)
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {parsedFit.boreD0.toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                          {parsedFit.boreFinalMm.toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-700">
                          {parsedFit.boreDeltaMm >= 0 ? '+' : ''}
                          {(parsedFit.boreDeltaMm * 1000).toFixed(1)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          Arbre ({shaftMetal.shortName} · α {(shaftAlpha * 1e6).toFixed(1)} · {parsedFit.shaftTi}→{parsedFit.shaftTf}°C)
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {parsedFit.shaftD0.toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                          {parsedFit.shaftFinalMm.toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-orange-600">
                          {parsedFit.shaftDeltaMm >= 0 ? '+' : ''}
                          {(parsedFit.shaftDeltaMm * 1000).toFixed(1)}
                        </td>
                      </tr>
                      <tr className="bg-slate-50/80 font-semibold">
                        <td className="py-2 px-3 text-slate-900">
                          {parsedFit.clearanceFinalMm >= 0
                            ? 'Jeu diamétral (Alésage − Arbre)'
                            : 'Bilan diamétral (négatif = serrage)'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {parsedFit.clearanceInitMm.toFixed(4)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono tabular-nums ${
                            parsedFit.clearanceFinalMm >= 0 ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {parsedFit.clearanceFinalMm.toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                          {parsedFit.clearanceDeltaMm >= 0 ? '+' : ''}
                          {(parsedFit.clearanceDeltaMm * 1000).toFixed(1)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-sm text-red-600 font-medium">
                Erreur : saisissez des diamètres strictement positifs et des températures valides.
              </p>
            )}
          </div>

          {/* Saved History */}
          {records.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-slate-800">
                Historique des calculs enregistrés ({records.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {rec.label}
                      </p>
                      <p className="text-slate-500 font-mono tabular-nums">
                        {rec.metalName} ·{' '}
                        {rec.geometryType === 'bore'
                          ? `Alésage Ø ${rec.lengthMm}`
                          : rec.geometryType === 'shaft'
                          ? `Arbre Ø ${rec.lengthMm}`
                          : rec.geometryType === 'fit'
                          ? `Ajustement Ø ${rec.lengthMm}`
                          : `L₀ ${rec.lengthMm}`}{' '}
                        mm · {rec.tempInitialC}→{rec.tempFinalC}°C
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-bold tabular-nums text-sky-700">
                        {rec.geometryType === 'fit' && rec.clearanceFinalMm !== undefined
                          ? `Jf ${rec.clearanceFinalMm >= 0 ? '+' : ''}${rec.clearanceFinalMm.toFixed(4)} mm`
                          : `${rec.deltaLMm >= 0 ? '+' : ''}${rec.deltaLMm.toFixed(4)} mm`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label="Supprimer le calcul"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
