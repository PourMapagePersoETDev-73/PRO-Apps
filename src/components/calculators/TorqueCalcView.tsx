import { useMemo, useState } from 'react';
import { ArrowLeftRight, Download, Flame, Gauge, Ruler, Wrench } from 'lucide-react';
import { KEY_TEMPERATURES, MATERIALS, type MaterialSpec } from '../../data/thermobarMaterials';
import {
  evaluateThreadTorque,
  ISO_THREAD_PRESETS,
  type ThreadTorqueResult,
} from '../../utils/torqueAndBendingCalc';

interface TorqueCalcViewProps {
  onSendToDilatation?: (tempFinalC: number, lengthMm: number, label: string) => void;
  onOpenThermoBar?: () => void;
  onOpenBending?: () => void;
}

const CHART_CURVE_MAT_IDS = [
  'acier_1_2344',
  'acier_1_2312',
  'inox_17_4ph',
  'inox_304l',
  'cube2',
  'cuivre_recuit',
];

export function TorqueCalcView({
  onSendToDilatation,
  onOpenThermoBar,
  onOpenBending,
}: TorqueCalcViewProps) {
  const [threadPresetId, setThreadPresetId] = useState<string>('m36x1.5');
  const [diameterMm, setDiameterMm] = useState<number>(36);
  const [pitchMm, setPitchMm] = useState<number>(1.5);
  const [dkmMm, setDkmMm] = useState<number>(46.8);
  const [engagementMm, setEngagementMm] = useState<number>(36);

  const [maleMatId, setMaleMatId] = useState<string>('inox_304l');
  const [femaleMatId, setFemaleMatId] = useState<string>('inox_304l');

  const [tempC, setTempC] = useState<number>(320);
  const [muThread, setMuThread] = useState<number>(0.14);
  const [muHead, setMuHead] = useState<number>(0.14);
  const [safetyFactor, setSafetyFactor] = useState<number>(1.11);
  const [matrixMetric, setMatrixMetric] = useState<'torque' | 'preload'>('torque');

  const maleMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === maleMatId) ?? MATERIALS[4],
    [maleMatId]
  );

  const femaleMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === femaleMatId) ?? MATERIALS[4],
    [femaleMatId]
  );

  const applyThreadPreset = (id: string) => {
    setThreadPresetId(id);
    if (id === 'custom') return;
    const found = ISO_THREAD_PRESETS.find((t) => t.id === id);
    if (found) {
      setDiameterMm(found.diameterMm);
      setPitchMm(found.pitchMm);
      setDkmMm(found.defaultDkmMm);
      setEngagementMm(found.diameterMm);
    }
  };

  const evalResult: ThreadTorqueResult = useMemo(
    () =>
      evaluateThreadTorque({
        diameterMm,
        pitchMm,
        maleMaterial,
        femaleMaterial,
        tempC,
        muThread,
        muHead,
        dkmMm,
        engagementMm,
        safetyFactor,
      }),
    [
      diameterMm,
      pitchMm,
      maleMaterial,
      femaleMaterial,
      tempC,
      muThread,
      muHead,
      dkmMm,
      engagementMm,
      safetyFactor,
    ]
  );

  // Temperature derating chart data (20..400 °C) evaluating Material A (curve) screwed into active Female Material B
  const chartTemps = [20, 100, 150, 200, 250, 300, 320, 350, 400];
  const chartSeries = useMemo(() => {
    const ids = Array.from(new Set([maleMatId, ...CHART_CURVE_MAT_IDS]));
    return ids
      .map((id) => MATERIALS.find((m) => m.id === id))
      .filter((m): m is MaterialSpec => Boolean(m))
      .map((mat) => ({
        material: mat,
        points: chartTemps.map((t) => {
          const r = evaluateThreadTorque({
            diameterMm,
            pitchMm,
            maleMaterial: mat,
            femaleMaterial,
            tempC: t,
            muThread,
            muHead,
            dkmMm,
            engagementMm,
            safetyFactor,
          });
          return { tempC: t, torqueNm: r.torqueMaxNm };
        }),
      }));
  }, [maleMatId, diameterMm, pitchMm, femaleMaterial, muThread, muHead, dkmMm, engagementMm, safetyFactor]);

  const chartMaxTorque = useMemo(() => {
    const allVals = chartSeries.flatMap((s) => s.points.map((p) => p.torqueNm));
    const maxV = Math.max(100, ...allVals);
    return Math.ceil(maxV / 100) * 100;
  }, [chartSeries]);

  const handleExportCsv = () => {
    const header = [
      'Matiere_Male_A',
      'Matiere_Femelle_B',
      'Filetage',
      'Couple_250C_Nm',
      'Precharge_250C_kN',
      'Couple_300C_Nm',
      'Precharge_300C_kN',
      'Couple_320C_Nm',
      'Precharge_320C_kN',
      'Limitant_320C',
    ].join(';');

    const rows = MATERIALS.map((matA) => {
      const r250 = evaluateThreadTorque({
        diameterMm,
        pitchMm,
        maleMaterial: matA,
        femaleMaterial,
        tempC: 250,
        muThread,
        muHead,
        dkmMm,
        engagementMm,
        safetyFactor,
      });
      const r300 = evaluateThreadTorque({
        diameterMm,
        pitchMm,
        maleMaterial: matA,
        femaleMaterial,
        tempC: 300,
        muThread,
        muHead,
        dkmMm,
        engagementMm,
        safetyFactor,
      });
      const r320 = evaluateThreadTorque({
        diameterMm,
        pitchMm,
        maleMaterial: matA,
        femaleMaterial,
        tempC: 320,
        muThread,
        muHead,
        dkmMm,
        engagementMm,
        safetyFactor,
      });
      return [
        matA.shortName,
        femaleMaterial.shortName,
        `M${diameterMm}x${pitchMm}`,
        r250.torqueMaxNm.toFixed(1),
        (r250.fvMaxN / 1000).toFixed(1),
        r300.torqueMaxNm.toFixed(1),
        (r300.fvMaxN / 1000).toFixed(1),
        r320.torqueMaxNm.toFixed(1),
        (r320.fvMaxN / 1000).toFixed(1),
        r320.limitingSide === 'male' ? 'Male' : 'Femelle',
      ].join(';');
    });

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_couple_serrage_M${diameterMm}x${pitchMm}_${femaleMaterial.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Torque distribution %
  const totalTorqueSafe = Math.max(0.01, evalResult.torqueMaxNm);
  const pctPitch = (evalResult.torquePitchNm / totalTorqueSafe) * 100;
  const pctThread = (evalResult.torqueThreadFrictionNm / totalTorqueSafe) * 100;
  const pctHead = (evalResult.torqueHeadFrictionNm / totalTorqueSafe) * 100;

  // Chart geometry
  const W = 720;
  const H = 260;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xForTemp = (t: number) => padL + ((t - 20) / (400 - 20)) * plotW;
  const yForTorque = (v: number) => padT + plotH - (v / chartMaxTorque) * plotH;

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <Wrench className="w-5 h-5 text-blue-600" />
              <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
                Serrage Filetages
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a href="#serrage-calc" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Calculateur VDI 2230
              </a>
              <a href="#serrage-courbe" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Courbe T°
              </a>
              <a href="#serrage-matrice" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Comparatif couples
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenThermoBar && (
              <button
                type="button"
                onClick={onOpenThermoBar}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5 text-blue-600" />
                <span>ThermoBar</span>
              </button>
            )}
            {onOpenBending && (
              <button
                type="button"
                onClick={onOpenBending}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5 text-indigo-600" />
                <span>Flexion Barre</span>
              </button>
            )}
            {onSendToDilatation && (
              <button
                type="button"
                onClick={() =>
                  onSendToDilatation(
                    tempC,
                    engagementMm,
                    `Filetage M${diameterMm}×${pitchMm} (${maleMaterial.shortName} / ${femaleMaterial.shortName})`
                  )
                }
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Dilatation</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry & Quick Case Presets Strip */}
      <div className="bg-slate-100/90 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
            <span className="font-bold text-slate-950">
              M{diameterMm} × {pitchMm.toFixed(2)}
            </span>
            <span className="text-slate-300">·</span>
            <span>
              {maleMaterial.shortName} / {femaleMaterial.shortName}
            </span>
            <span className="text-slate-300">·</span>
            <span>T = {tempC} °C</span>
            <span className="text-slate-300">·</span>
            <span>μ = {muThread.toFixed(2)}</span>
            <span className="text-slate-300">·</span>
            <span className="font-bold text-blue-700">
              Couple max = {evalResult.torqueMaxNm.toFixed(0)} N·m ({(evalResult.fvMaxN / 1000).toFixed(1)} kN)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Cas types :</span>
            {[
              {
                label: 'M36×1.5 · 304L/304L · 320 °C',
                preset: 'm36x1.5',
                male: 'inox_304l',
                female: 'inox_304l',
                t: 320,
              },
              {
                label: 'M36×1.5 · 304L/1.2312 · 320 °C',
                preset: 'm36x1.5',
                male: 'inox_304l',
                female: 'acier_1_2312',
                t: 320,
              },
              {
                label: 'M24×1.5 · 1.2344/1.2312 · 300 °C',
                preset: 'm24x1.5',
                male: 'acier_1_2344',
                female: 'acier_1_2312',
                t: 300,
              },
              {
                label: 'M20×1.5 · 1.2312/1.2312 · 250 °C',
                preset: 'm20x1.5',
                male: 'acier_1_2312',
                female: 'acier_1_2312',
                t: 250,
              },
            ].map((item) => {
              const active =
                threadPresetId === item.preset &&
                maleMatId === item.male &&
                femaleMatId === item.female &&
                tempC === item.t;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    applyThreadPreset(item.preset);
                    setMaleMatId(item.male);
                    setFemaleMatId(item.female);
                    setTempC(item.t);
                  }}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border-blue-600 text-blue-700 font-semibold'
                      : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="serrage-calc" className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Panel (360px) */}
          <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Group 1: Thread Geometry */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="torque-thread-preset"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Filetage ISO (M × Pas)
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  As = {evalResult.stressAreaMm2.toFixed(0)} mm²
                </span>
              </div>

              <select
                id="torque-thread-preset"
                value={threadPresetId}
                onChange={(e) => applyThreadPreset(e.target.value)}
                className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {ISO_THREAD_PRESETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
                <option value="custom">Dimension libre (saisie D &amp; Pas)</option>
              </select>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="torque-d-input" className="block text-[11px] text-slate-600 mb-1">
                    Diamètre nominal D (mm)
                  </label>
                  <input
                    id="torque-d-input"
                    type="number"
                    min={4}
                    max={120}
                    step={1}
                    value={diameterMm}
                    onChange={(e) => {
                      setThreadPresetId('custom');
                      const val = Math.max(4, Number(e.target.value) || 4);
                      setDiameterMm(val);
                      setDkmMm(Number((val * 1.3).toFixed(1)));
                    }}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="torque-p-input" className="block text-[11px] text-slate-600 mb-1">
                    Pas filetage p (mm)
                  </label>
                  <input
                    id="torque-p-input"
                    type="number"
                    min={0.4}
                    max={8}
                    step={0.25}
                    value={pitchMm}
                    onChange={(e) => {
                      setThreadPresetId('custom');
                      setPitchMm(Math.max(0.4, Number(e.target.value) || 0.5));
                    }}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="torque-dkm-input" className="block text-[11px] text-slate-600 mb-1">
                    Ø moyen appui D_Km (mm)
                  </label>
                  <input
                    id="torque-dkm-input"
                    type="number"
                    min={5}
                    max={160}
                    step={0.5}
                    value={dkmMm}
                    onChange={(e) => setDkmMm(Math.max(5, Number(e.target.value) || 10))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="torque-le-input" className="block text-[11px] text-slate-600 mb-1">
                    Implantation L_e (mm)
                  </label>
                  <input
                    id="torque-le-input"
                    type="number"
                    min={3}
                    max={200}
                    step={1}
                    value={engagementMm}
                    onChange={(e) => setEngagementMm(Math.max(3, Number(e.target.value) || 10))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums pt-0.5">
                <span>
                  d₂ = {evalResult.d2Mm.toFixed(2)} · d₃ = {evalResult.d3Mm.toFixed(2)} mm
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEngagementMm(diameterMm)}
                    className="px-1.5 py-0.5 border border-slate-200 rounded bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  >
                    1×D
                  </button>
                  <button
                    type="button"
                    onClick={() => setEngagementMm(Math.round(diameterMm * 1.5))}
                    className="px-1.5 py-0.5 border border-slate-200 rounded bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  >
                    1,5×D
                  </button>
                </div>
              </div>
            </div>

            {/* Group 2: Two Materials (Male A + Female B) */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Couple de matières (A dans B)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMaleMatId(femaleMatId);
                    setFemaleMatId(maleMatId);
                  }}
                  title="Inverser matière mâle et femelle"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Inverser</span>
                </button>
              </div>

              {/* Male A */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="torque-male-mat" className="font-semibold text-slate-800">
                    Matière A · Filetage mâle (Vis / Buse)
                  </label>
                  <span className="font-mono tabular-nums text-blue-700 font-semibold">
                    Rp0,2 = {evalResult.rp02MaleAtTemp.toFixed(0)} MPa
                  </span>
                </div>
                <select
                  id="torque-male-mat"
                  value={maleMatId}
                  onChange={(e) => setMaleMatId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {MATERIALS.map((mat) => (
                    <option key={mat.id} value={mat.id}>
                      {mat.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>Fusion : {maleMaterial.meltingRangeLabel}</span>
                  <span>Plage : {maleMaterial.serviceRangeLabel}</span>
                </div>
              </div>

              {/* Female B */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="torque-female-mat" className="font-semibold text-slate-800">
                    Matière B · Taraudage femelle (Bloc)
                  </label>
                  <span className="font-mono tabular-nums text-indigo-700 font-semibold">
                    Rp0,2 = {evalResult.rp02FemaleAtTemp.toFixed(0)} MPa
                  </span>
                </div>
                <select
                  id="torque-female-mat"
                  value={femaleMatId}
                  onChange={(e) => setFemaleMatId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {MATERIALS.map((mat) => (
                    <option key={mat.id} value={mat.id}>
                      {mat.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>Fusion : {femaleMaterial.meltingRangeLabel}</span>
                  <span>Plage : {femaleMaterial.serviceRangeLabel}</span>
                </div>
              </div>
            </div>

            {/* Group 3: Temperature */}
            <div className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="torque-temp-input"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Température de service
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="torque-temp-input"
                    type="number"
                    min={20}
                    max={400}
                    step={5}
                    value={tempC}
                    onChange={(e) =>
                      setTempC(Math.max(20, Math.min(400, Number(e.target.value) || 20)))
                    }
                    className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                  />
                  <span className="text-xs font-mono text-slate-500">°C</span>
                </div>
              </div>
              <input
                type="range"
                aria-label="Curseur température"
                min={20}
                max={400}
                step={5}
                value={tempC}
                onChange={(e) => setTempC(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {[20, ...KEY_TEMPERATURES].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTempC(t)}
                    className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                      tempC === t
                        ? 'bg-blue-600 text-white border-blue-600 font-medium'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {t} °C
                  </button>
                ))}
              </div>
            </div>

            {/* Group 4: Friction & Safety */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Frottement (μ_G filet · μ_K appui)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="torque-mug" className="block text-[11px] text-slate-600 mb-1">
                      μ_G filets
                    </label>
                    <input
                      id="torque-mug"
                      type="number"
                      min={0.05}
                      max={0.5}
                      step={0.01}
                      value={muThread}
                      onChange={(e) =>
                        setMuThread(Math.max(0.05, Math.min(0.5, Number(e.target.value) || 0.14)))
                      }
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="torque-muk" className="block text-[11px] text-slate-600 mb-1">
                      μ_K sous tête
                    </label>
                    <input
                      id="torque-muk"
                      type="number"
                      min={0.05}
                      max={0.5}
                      step={0.01}
                      value={muHead}
                      onChange={(e) =>
                        setMuHead(Math.max(0.05, Math.min(0.5, Number(e.target.value) || 0.14)))
                      }
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { mu: 0.1, label: '0,10 Graisse HT Cu/MoS₂' },
                    { mu: 0.14, label: '0,14 Lubrifié standard' },
                    { mu: 0.2, label: '0,20 Acier sec' },
                    { mu: 0.28, label: '0,28 Inox non graissé' },
                  ].map((opt) => (
                    <button
                      key={opt.mu}
                      type="button"
                      onClick={() => {
                        setMuThread(opt.mu);
                        setMuHead(opt.mu);
                      }}
                      className={`py-1 px-2 text-[11px] font-mono rounded border transition-colors cursor-pointer text-left truncate ${
                        Math.abs(muThread - opt.mu) < 0.005 && Math.abs(muHead - opt.mu) < 0.005
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="torque-safety"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Coefficient de sécurité S
                  </label>
                  <input
                    id="torque-safety"
                    type="number"
                    min={1.0}
                    max={4.0}
                    step={0.05}
                    value={safetyFactor}
                    onChange={(e) =>
                      setSafetyFactor(Math.max(1.0, Math.min(4.0, Number(e.target.value) || 1.11)))
                    }
                    className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { s: 1.11, label: '1,11 (90% VDI)' },
                    { s: 1.25, label: '1,25 (80%)' },
                    { s: 1.5, label: '1,50 (EN)' },
                  ].map((opt) => (
                    <button
                      key={opt.s}
                      type="button"
                      onClick={() => setSafetyFactor(opt.s)}
                      className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        Math.abs(safetyFactor - opt.s) < 0.01
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Panel: KPIs + Visuals */}
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Couple de serrage maximal M{diameterMm}×{pitchMm.toFixed(2)} — {maleMaterial.shortName} dans{' '}
                {femaleMaterial.shortName} à {tempC} °C
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Calcul selon VDI 2230 (contrainte combinée traction + torsion dans le noyau d_s) et tenue
                au cisaillement d’arrachement du taraudage femelle sur L_e = {engagementMm} mm.
              </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Couple de serrage max M_A,max
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-blue-700">
                    {evalResult.torqueMaxNm.toFixed(0)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">N·m</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {(evalResult.torqueMaxNm / 9.80665).toFixed(1)} m·kgf · μ={muThread.toFixed(2)}/{muHead.toFixed(2)}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Précharge axiale max F_v,max
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {(evalResult.fvMaxN / 1000).toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">kN</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Soit {(evalResult.fvMaxN / 9806.65).toFixed(2)} tonnes-force
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Élément limitant en premier
                </div>
                <div className="mt-2 text-base font-bold text-slate-900 leading-snug">
                  {evalResult.limitingLabel}
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Mâle {(evalResult.fvMaxMaleN / 1000).toFixed(1)} kN · Femelle{' '}
                  {(evalResult.fvMaxFemaleN / 1000).toFixed(1)} kN
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Contrainte Von Mises σ_VM
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {evalResult.sigmaVmAtMaxMPa.toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">MPa</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  σ_z = {evalResult.sigmaAxialAtMaxMPa.toFixed(1)} · τ = {evalResult.tauTorsionAtMaxMPa.toFixed(1)} MPa
                </div>
              </div>
            </div>

            {evalResult.gallingWarning && (
              <div className="rounded-lg border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 leading-relaxed">
                <span className="font-bold">▲ Alerte assemblage &amp; température : </span>
                {evalResult.gallingWarning}
              </div>
            )}

            {/* Schematic + Torque Breakdown */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Schéma d’assemblage fileté &amp; répartition du couple ({evalResult.torqueMaxNm.toFixed(0)} N·m)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Comparaison directe entre la capacité en traction/torsion de la vis (Mâle A) et le
                    cisaillement des filets du bloc (Femelle B).
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  σ_adm(Mâle) = {evalResult.sigmaAdmMale.toFixed(1)} MPa · τ_adm(Femelle) ={' '}
                  {evalResult.tauAdmFemale.toFixed(1)} MPa
                </span>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
                {/* Technical CAD Cross-Section + Wrench & Clamping Diagram */}
                <div className="xl:col-span-6 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <svg
                    viewBox="-6 0 510 285"
                    className="w-full h-auto"
                    role="img"
                    aria-label="Schéma technique serrage de 2 pièces avec couple, frottement tête, serrage pièce A et fixation pièce B"
                  >
                    <defs>
                      <pattern
                        id="hatch-piece-a"
                        width="8"
                        height="8"
                        patternTransform="rotate(45 0 0)"
                        patternUnits="userSpaceOnUse"
                      >
                        <rect width="8" height="8" fill="#E0F2FE" />
                        <line x1="0" y1="0" x2="0" y2="8" stroke="#64748B" strokeWidth="1.1" />
                      </pattern>
                      <pattern
                        id="hatch-piece-b"
                        width="8"
                        height="8"
                        patternTransform="rotate(-45 0 0)"
                        patternUnits="userSpaceOnUse"
                      >
                        <rect width="8" height="8" fill="#E2E8F0" />
                        <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="1.1" />
                      </pattern>
                      <linearGradient id="bolt-steel" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#E2E8F0" />
                        <stop offset="45%" stopColor="#FFFFFF" />
                        <stop offset="100%" stopColor="#CBD5E1" />
                      </linearGradient>
                    </defs>

                    {/* Wrench silhouette gripping hex head on the right */}
                    <path
                      d="M 275 56 L 340 44 C 345 43 348 46 349 51 C 350 56 347 59 342 60 L 275 68 Z"
                      fill="#E2E8F0"
                      stroke="#475569"
                      strokeWidth="1.3"
                    />
                    <path
                      d="M 284 48 L 300 44 L 302 68 L 284 72 Z"
                      fill="#CBD5E1"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                    {/* Applied Force arrow on wrench */}
                    <line x1="364" y1="50" x2="344" y2="52" stroke="#DC2626" strokeWidth="2" />
                    <polygon points="340,52 349,48 349,56" fill="#DC2626" />
                    <text x="369" y="54" fontSize="10" fontWeight="700" fill="#DC2626">
                      Force clé
                    </text>

                    {/* 3D Curved Ribbon Torque Arrow at Top */}
                    <path
                      d="M 218 22 C 218 11 274 11 274 24 C 274 32 257 36 240 36 L 240 41 L 226 33 L 240 25 L 240 30 C 254 30 264 27 264 23 C 264 17 224 17 224 23 Z"
                      fill="#EFF6FF"
                      stroke="#1D4ED8"
                      strokeWidth="1.4"
                    />
                    <text
                      x="284"
                      y="25"
                      fontSize="11"
                      fontWeight="800"
                      fill="#1D4ED8"
                      fontFamily="monospace"
                    >
                      Couple : {evalResult.torqueMaxNm.toFixed(0)} N·m
                    </text>

                    {/* Piece A (Upper clamped part) */}
                    <rect
                      x="148"
                      y="86"
                      width="196"
                      height="60"
                      fill="url(#hatch-piece-a)"
                      stroke="#334155"
                      strokeWidth="1.5"
                    />
                    {/* Clearance bore in Piece A */}
                    <rect x="218" y="86" width="56" height="60" fill="#FFFFFF" stroke="#334155" strokeWidth="1.2" />

                    {/* Piece B (Lower tapped block) */}
                    <rect
                      x="148"
                      y="146"
                      width="196"
                      height="104"
                      fill="url(#hatch-piece-b)"
                      stroke="#334155"
                      strokeWidth="1.5"
                    />
                    {/* Blind tapped hole cavity + drill cone */}
                    <path
                      d="M 222 146 L 270 146 L 270 226 L 246 239 L 222 226 Z"
                      fill="#FFFFFF"
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    {/* Strong joint interface line A/B */}
                    <line x1="145" y1="146" x2="347" y2="146" stroke="#0F172A" strokeWidth="2.2" />

                    {/* Bolt Hex Head & Flange Collar */}
                    <rect
                      x="214"
                      y="52"
                      width="64"
                      height="25"
                      rx="2"
                      fill="url(#bolt-steel)"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <line x1="230" y1="52" x2="230" y2="77" stroke="#475569" strokeWidth="1.1" />
                    <line x1="262" y1="52" x2="262" y2="77" stroke="#475569" strokeWidth="1.1" />
                    {/* Washer / Flange */}
                    <rect
                      x="200"
                      y="77"
                      width="92"
                      height="8"
                      rx="1"
                      fill="#E2E8F0"
                      stroke="#0F172A"
                      strokeWidth="1.4"
                    />

                    {/* Under-head friction zone highlight (Amber = mu_K) */}
                    <line x1="200" y1="86" x2="218" y2="86" stroke="#D97706" strokeWidth="3.5" />
                    <line x1="274" y1="86" x2="292" y2="86" stroke="#D97706" strokeWidth="3.5" />

                    {/* Bolt Shank */}
                    <rect
                      x="224"
                      y="85"
                      width="44"
                      height="133"
                      fill="url(#bolt-steel)"
                      stroke="#1D4ED8"
                      strokeWidth="1.5"
                    />
                    {/* Chamfered bolt tip */}
                    <polygon
                      points="224,218 268,218 263,225 229,225"
                      fill="#CBD5E1"
                      stroke="#1D4ED8"
                      strokeWidth="1.3"
                    />

                    {/* Engaged Threads in Piece B (Blue = mu_G) */}
                    {[152, 161, 170, 179, 188, 197, 206, 215].map((y) => (
                      <g key={y} stroke="#2563EB" strokeWidth="1.5">
                        <line x1="220" y1={y} x2="227" y2={y + 4} />
                        <line x1="265" y1={y + 4} x2="272" y2={y} />
                      </g>
                    ))}

                    {/* Center axis */}
                    <line
                      x1="246"
                      y1="44"
                      x2="246"
                      y2="248"
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeDasharray="6 3 1.5 3"
                    />

                    {/* Axial Tension Arrows inside bolt (F_v) */}
                    <line x1="246" y1="118" x2="246" y2="95" stroke="#059669" strokeWidth="2.2" />
                    <polygon points="246,90 241,99 251,99" fill="#059669" />
                    <line x1="246" y1="176" x2="246" y2="200" stroke="#059669" strokeWidth="2.2" />
                    <polygon points="246,205 241,196 251,196" fill="#059669" />

                    {/* Clamping Force on joint arrows compressing A onto B */}
                    <line x1="172" y1="100" x2="172" y2="136" stroke="#059669" strokeWidth="2.2" />
                    <polygon points="172,141 167,132 177,132" fill="#059669" />
                    <line x1="172" y1="186" x2="172" y2="156" stroke="#059669" strokeWidth="2.2" />
                    <polygon points="172,151 167,160 177,160" fill="#059669" />

                    {/* Badges A & B inside blocks */}
                    <rect x="307" y="106" width="22" height="20" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
                    <text x="318" y="120" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F172A">
                      A
                    </text>

                    <rect x="307" y="185" width="22" height="20" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
                    <text x="318" y="199" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F172A">
                      B
                    </text>

                    {/* Left Callouts (matching Image 2) */}
                    {/* 1. Underhead friction */}
                    <polyline points="205,86 138,56 126,56" fill="none" stroke="#B45309" strokeWidth="1.2" />
                    <circle cx="205" cy="86" r="2.2" fill="#B45309" />
                    <text x="122" y="54" textAnchor="end" fontSize="10" fontWeight="700" fill="#B45309">
                      Frottement tête (μ_K)
                    </text>
                    <text x="122" y="66" textAnchor="end" fontSize="9.5" fill="#475569" fontFamily="monospace">
                      μ_K={muHead.toFixed(2)} · D_Km={dkmMm}mm
                    </text>

                    {/* 2. Clamping of part A */}
                    <polyline points="172,118 134,118 126,118" fill="none" stroke="#047857" strokeWidth="1.2" />
                    <text x="122" y="114" textAnchor="end" fontSize="10" fontWeight="700" fill="#047857">
                      Serrage pièce A
                    </text>
                    <text x="122" y="127" textAnchor="end" fontSize="9.5" fontWeight="700" fill="#0F172A" fontFamily="monospace">
                      F_v = {(evalResult.fvMaxN / 1000).toFixed(1)} kN
                    </text>

                    {/* 3. Fixation vis dans la pièce B */}
                    <polyline points="223,184 140,184 126,184" fill="none" stroke="#1D4ED8" strokeWidth="1.2" />
                    <circle cx="223" cy="184" r="2.2" fill="#1D4ED8" />
                    <text x="122" y="180" textAnchor="end" fontSize="10" fontWeight="700" fill="#1D4ED8">
                      Fixation dans pièce B
                    </text>
                    <text x="122" y="193" textAnchor="end" fontSize="9.5" fill="#475569" fontFamily="monospace">
                      μ_G={muThread.toFixed(2)} · L_e={engagementMm}mm
                    </text>

                    {/* Right Callouts */}
                    {/* Vis / Mâle A */}
                    <polyline points="268,108 358,108" fill="none" stroke="#0F172A" strokeWidth="1.2" />
                    <circle cx="268" cy="108" r="2.2" fill="#0F172A" />
                    <text x="364" y="105" fontSize="10" fontWeight="700" fill="#0F172A">
                      Vis / Buse (Mâle A)
                    </text>
                    <text x="364" y="118" fontSize="9.5" fontWeight="700" fill="#1D4ED8" fontFamily="monospace">
                      M{diameterMm}×{pitchMm.toFixed(2)} · {maleMaterial.shortName}
                    </text>

                    {/* Bloc B + L_e engagement dimension */}
                    <line x1="355" y1="146" x2="355" y2="218" stroke="#0F172A" strokeWidth="1.2" />
                    <line x1="349" y1="146" x2="361" y2="146" stroke="#0F172A" strokeWidth="1.2" />
                    <line x1="349" y1="218" x2="361" y2="218" stroke="#0F172A" strokeWidth="1.2" />
                    <text x="365" y="178" fontSize="10" fontWeight="700" fill="#0F172A">
                      Bloc taraudé B
                    </text>
                    <text x="365" y="191" fontSize="9.5" fontWeight="700" fill="#4338CA" fontFamily="monospace">
                      {femaleMaterial.shortName}
                    </text>
                    <text x="365" y="204" fontSize="9.5" fill="#475569" fontFamily="monospace">
                      L_e = {engagementMm} mm
                    </text>

                    {/* Bottom title matching image 2 */}
                    <text
                      x="246"
                      y="272"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#0F172A"
                    >
                      Serrage de 2 pièces · Précharge joint vs frottements tête &amp; filets
                    </text>
                  </svg>
                </div>

                {/* Torque repartition & capacity bars */}
                <div className="xl:col-span-6 space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Répartition du couple de serrage VDI 2230</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        Total = {evalResult.torqueMaxNm.toFixed(1)} N·m (100 %)
                      </span>
                    </div>
                    <div className="h-6 w-full rounded overflow-hidden flex border border-slate-300 font-mono text-[11px] font-bold text-white">
                      <div
                        className="bg-emerald-600 flex items-center justify-center overflow-hidden"
                        style={{ width: `${pctPitch}%` }}
                        title={`Couple utile du pas : ${evalResult.torquePitchNm.toFixed(1)} N·m`}
                      >
                        {pctPitch > 11 ? `${pctPitch.toFixed(0)}%` : ''}
                      </div>
                      <div
                        className="bg-blue-600 flex items-center justify-center overflow-hidden"
                        style={{ width: `${pctThread}%` }}
                        title={`Frottement filets : ${evalResult.torqueThreadFrictionNm.toFixed(1)} N·m`}
                      >
                        {pctThread > 12 ? `${pctThread.toFixed(0)}%` : ''}
                      </div>
                      <div
                        className="bg-amber-600 flex items-center justify-center overflow-hidden"
                        style={{ width: `${pctHead}%` }}
                        title={`Frottement sous tête / appui : ${evalResult.torqueHeadFrictionNm.toFixed(1)} N·m`}
                      >
                        {pctHead > 12 ? `${pctHead.toFixed(0)}%` : ''}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs font-mono tabular-nums">
                      <div className="bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5">
                        <span className="text-emerald-800 font-sans font-semibold block">
                          1. Pas utile (précharge)
                        </span>
                        <span className="text-slate-900 font-bold">
                          {evalResult.torquePitchNm.toFixed(1)} N·m ({pctPitch.toFixed(0)} %)
                        </span>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded px-2.5 py-1.5">
                        <span className="text-blue-800 font-sans font-semibold block">
                          2. Frottement filets (μ_G)
                        </span>
                        <span className="text-slate-900 font-bold">
                          {evalResult.torqueThreadFrictionNm.toFixed(1)} N·m ({pctThread.toFixed(0)} %)
                        </span>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                        <span className="text-amber-800 font-sans font-semibold block">
                          3. Frottement appui (μ_K)
                        </span>
                        <span className="text-slate-900 font-bold">
                          {evalResult.torqueHeadFrictionNm.toFixed(1)} N·m ({pctHead.toFixed(0)} %)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Male vs Female comparison */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        Capacité axiale Mâle A ({maleMaterial.shortName})
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {(evalResult.fvMaxMaleN / 1000).toFixed(1)} kN{' '}
                        {evalResult.limitingSide === 'male' ? '← LIMITANT' : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        Capacité cisaillement Femelle B ({femaleMaterial.shortName}, L_e={engagementMm} mm)
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {(evalResult.fvMaxFemaleN / 1000).toFixed(1)} kN{' '}
                        {evalResult.limitingSide === 'female' ? '← LIMITANT' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Temperature Derating Curve */}
            <div id="serrage-courbe" className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Courbe de couple max admissible selon la température (20–400 °C)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Filetage M{diameterMm}×{pitchMm.toFixed(2)} : variation de la Matière A dans un bloc
                    femelle en {femaleMaterial.shortName} (L_e = {engagementMm} mm).
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                  Point actif ({tempC} °C) : {evalResult.torqueMaxNm.toFixed(0)} N·m
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                {chartSeries.map((s) => (
                  <div key={s.material.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{ backgroundColor: s.material.color }}
                    />
                    <span
                      className={
                        s.material.id === maleMatId
                          ? 'font-bold text-slate-950'
                          : 'text-slate-600'
                      }
                    >
                      {s.material.shortName}
                    </span>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[540px] h-auto">
                  {/* Horizontal grid */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const val = chartMaxTorque * frac;
                    const y = yForTorque(val);
                    return (
                      <g key={frac}>
                        <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                        <text
                          x={padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="10"
                          fill="#64748B"
                          fontFamily="monospace"
                        >
                          {val.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Key vertical temp markers */}
                  {[250, 300, 320].map((t) => (
                    <g key={t}>
                      <line
                        x1={xForTemp(t)}
                        y1={padT}
                        x2={xForTemp(t)}
                        y2={H - padB}
                        stroke="#CBD5E1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={xForTemp(t)}
                        y={H - padB + 14}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#475569"
                        fontFamily="monospace"
                      >
                        {t}°C
                      </text>
                    </g>
                  ))}

                  {[20, 100, 200, 400].map((t) => (
                    <text
                      key={t}
                      x={xForTemp(t)}
                      y={H - padB + 14}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748B"
                      fontFamily="monospace"
                    >
                      {t}°C
                    </text>
                  ))}

                  {/* Curves */}
                  {chartSeries.map((s) => {
                    const dPath = s.points
                      .map(
                        (pt, idx) =>
                          `${idx === 0 ? 'M' : 'L'} ${xForTemp(pt.tempC).toFixed(1)} ${yForTorque(
                            pt.torqueNm
                          ).toFixed(1)}`
                      )
                      .join(' ');
                    const isSelected = s.material.id === maleMatId;
                    return (
                      <path
                        key={s.material.id}
                        d={dPath}
                        fill="none"
                        stroke={s.material.color}
                        strokeWidth={isSelected ? 2.8 : 1.5}
                        strokeOpacity={isSelected ? 1 : 0.6}
                      />
                    );
                  })}

                  {/* Active point */}
                  <line
                    x1={xForTemp(tempC)}
                    y1={padT}
                    x2={xForTemp(tempC)}
                    y2={H - padB}
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={xForTemp(tempC)}
                    cy={yForTorque(evalResult.torqueMaxNm)}
                    r="4.5"
                    fill={maleMaterial.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Material Comparison Matrix (250 / 300 / 320 °C) */}
        <section id="serrage-matrice" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Matrice comparative couples de serrage (250 °C · 300 °C · 320 °C)
              </h2>
              <p className="text-xs text-slate-500">
                M{diameterMm}×{pitchMm.toFixed(2)} (μ = {muThread.toFixed(2)}/{muHead.toFixed(2)}, S ={' '}
                {safetyFactor.toFixed(2)}) · Taraudage femelle B fixé sur{' '}
                <strong className="text-slate-800">{femaleMaterial.shortName}</strong>. Cliquez sur une ligne
                pour l’appliquer en Matière A.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setMatrixMetric('torque')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  matrixMetric === 'torque'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Couple max (N·m)
              </button>
              <button
                type="button"
                onClick={() => setMatrixMetric('preload')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  matrixMetric === 'preload'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Précharge F_v (kN)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Matière A (Filet mâle)</th>
                  <th className="py-3 px-3">Fusion</th>
                  <th className="py-3 px-3">Plage service</th>
                  <th className="py-3 px-3 text-right">20 °C</th>
                  <th className="py-3 px-3 text-right">250 °C</th>
                  <th className="py-3 px-3 text-right">300 °C</th>
                  <th className="py-3 px-3 text-right">320 °C</th>
                  <th className="py-3 px-4">Limitant à {tempC} °C</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {MATERIALS.map((matA) => {
                  const evalAt = (t: number) =>
                    evaluateThreadTorque({
                      diameterMm,
                      pitchMm,
                      maleMaterial: matA,
                      femaleMaterial,
                      tempC: t,
                      muThread,
                      muHead,
                      dkmMm,
                      engagementMm,
                      safetyFactor,
                    });
                  const r20 = evalAt(20);
                  const r250 = evalAt(250);
                  const r300 = evalAt(300);
                  const r320 = evalAt(320);
                  const rNow = evalAt(tempC);
                  const isActive = matA.id === maleMatId;

                  const fmt = (r: ThreadTorqueResult) =>
                    matrixMetric === 'torque'
                      ? `${r.torqueMaxNm.toFixed(0)} N·m`
                      : `${(r.fvMaxN / 1000).toFixed(1)} kN`;

                  return (
                    <tr
                      key={matA.id}
                      onClick={() => setMaleMatId(matA.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: matA.color }}
                          />
                          <span>{matA.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-600">
                        {matA.meltingRangeLabel}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-600">
                        {matA.serviceRangeLabel}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {fmt(r20)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {fmt(r250)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {fmt(r300)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-blue-700">
                        {fmt(r320)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {rNow.limitingSide === 'male' ? 'Filet mâle' : `Bloc ${femaleMaterial.shortName}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
