import { useMemo, useState } from 'react';
import { Download, Flame, Gauge, Ruler, Wrench } from 'lucide-react';
import { KEY_TEMPERATURES, MATERIALS, type MaterialSpec } from '../../data/thermobarMaterials';
import {
  BENDING_LOAD_CASES,
  type BendingLoadCase,
  evaluateTubeBending,
  type TubeBendingResult,
} from '../../utils/torqueAndBendingCalc';

interface TubeBendingViewProps {
  onSendToDilatation?: (tempFinalC: number, lengthMm: number, label: string) => void;
  onOpenThermoBar?: () => void;
  onOpenTorque?: () => void;
  onOpenLzBending?: () => void;
}

const CHART_CURVE_MAT_IDS = [
  'acier_1_2344',
  'acier_1_2312',
  'inox_17_4ph',
  'inox_304l',
  'cube2',
  'peek_30gf',
];

export function TubeBendingView({
  onSendToDilatation,
  onOpenThermoBar,
  onOpenTorque,
  onOpenLzBending,
}: TubeBendingViewProps) {
  const [selectedMatId, setSelectedMatId] = useState<string>('acier_1_2312');
  const [dExtMm, setDExtMm] = useState<number>(42);
  const [dIntMm, setDIntMm] = useState<number>(16);
  const [lengthMm, setLengthMm] = useState<number>(180);
  const [forceN, setForceN] = useState<number>(4500);
  const [tempC, setTempC] = useState<number>(320);
  const [loadCase, setLoadCase] = useState<BendingLoadCase>('cantilever_end');
  const [safetyFactor, setSafetyFactor] = useState<number>(1.5);
  const [matrixMetric, setMatrixMetric] = useState<'force' | 'deflection'>('force');

  const activeMaterial: MaterialSpec = useMemo(
    () => MATERIALS.find((m) => m.id === selectedMatId) ?? MATERIALS[0],
    [selectedMatId]
  );

  const activeCaseSpec = useMemo(
    () => BENDING_LOAD_CASES.find((c) => c.id === loadCase) ?? BENDING_LOAD_CASES[0],
    [loadCase]
  );

  const evalResult: TubeBendingResult = useMemo(
    () =>
      evaluateTubeBending({
        material: activeMaterial,
        dExtMm,
        dIntMm,
        lengthMm,
        forceN,
        tempC,
        loadCase,
        safetyFactor,
      }),
    [activeMaterial, dExtMm, dIntMm, lengthMm, forceN, tempC, loadCase, safetyFactor]
  );

  const tempWarning = activeMaterial.warningAtTemp?.(tempC) ?? null;

  // Temperature curve data (20..400 °C) for F_max(T)
  const chartTemps = [20, 100, 150, 200, 250, 300, 320, 350, 400];
  const chartSeries = useMemo(() => {
    const ids = Array.from(new Set([selectedMatId, ...CHART_CURVE_MAT_IDS]));
    return ids
      .map((id) => MATERIALS.find((m) => m.id === id))
      .filter((m): m is MaterialSpec => Boolean(m))
      .map((mat) => ({
        material: mat,
        points: chartTemps.map((t) => {
          const r = evaluateTubeBending({
            material: mat,
            dExtMm,
            dIntMm,
            lengthMm,
            forceN,
            tempC: t,
            loadCase,
            safetyFactor,
          });
          return { tempC: t, forceMaxN: r.forceMaxN };
        }),
      }));
  }, [selectedMatId, dExtMm, dIntMm, lengthMm, forceN, loadCase, safetyFactor]);

  const chartMaxForce = useMemo(() => {
    const allVals = chartSeries.flatMap((s) => s.points.map((p) => p.forceMaxN));
    const maxV = Math.max(500, forceN * 1.1, ...allVals);
    return Math.ceil(maxV / 500) * 500;
  }, [chartSeries, forceN]);

  const handleExportCsv = () => {
    const header = [
      'Matiere',
      'D_ext_mm',
      'D_int_mm',
      'Portee_L_mm',
      'Cas_charge',
      'F_max_250C_N',
      'Fleche_250C_mm',
      'F_max_300C_N',
      'Fleche_300C_mm',
      'F_max_320C_N',
      'Fleche_320C_mm',
    ].join(';');

    const rows = MATERIALS.map((mat) => {
      const r250 = evaluateTubeBending({
        material: mat,
        dExtMm,
        dIntMm,
        lengthMm,
        forceN,
        tempC: 250,
        loadCase,
        safetyFactor,
      });
      const r300 = evaluateTubeBending({
        material: mat,
        dExtMm,
        dIntMm,
        lengthMm,
        forceN,
        tempC: 300,
        loadCase,
        safetyFactor,
      });
      const r320 = evaluateTubeBending({
        material: mat,
        dExtMm,
        dIntMm,
        lengthMm,
        forceN,
        tempC: 320,
        loadCase,
        safetyFactor,
      });
      return [
        mat.shortName,
        dExtMm,
        dIntMm,
        lengthMm,
        activeCaseSpec.shortLabel,
        r250.forceMaxN.toFixed(0),
        r250.deflectionMm.toFixed(3),
        r300.forceMaxN.toFixed(0),
        r300.deflectionMm.toFixed(3),
        r320.forceMaxN.toFixed(0),
        r320.deflectionMm.toFixed(3),
      ].join(';');
    });

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_flexion_Dext${dExtMm}_Dint${dIntMm}_L${lengthMm}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart geometry
  const W = 720;
  const H = 260;
  const padL = 62;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xForTemp = (t: number) => padL + ((t - 20) / (400 - 20)) * plotW;
  const yForForce = (v: number) => padT + plotH - (v / chartMaxForce) * plotH;

  // Cross-section SVG radii
  const outerR = 52;
  const innerR = dIntMm > 0 && dIntMm < dExtMm ? (dIntMm / dExtMm) * outerR : 0;

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <Ruler className="w-5 h-5 text-indigo-600" />
              <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
                Flexion Barre &amp; Tube
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a href="#flexion-calc" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Calculateur RDM
              </a>
              <a href="#flexion-courbe" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Courbe T°
              </a>
              <a href="#flexion-matrice" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Comparatif matières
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
            {onOpenLzBending && (
              <button
                type="button"
                onClick={onOpenLzBending}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>L/Z &amp; ΔL</span>
              </button>
            )}
            {onOpenTorque && (
              <button
                type="button"
                onClick={onOpenTorque}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>Serrage Filetage</span>
              </button>
            )}
            {onSendToDilatation && (
              <button
                type="button"
                onClick={() =>
                  onSendToDilatation(
                    tempC,
                    lengthMm,
                    `Barre ${activeMaterial.shortName} (Ø${dExtMm}/${dIntMm} · L=${lengthMm} mm)`
                  )
                }
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Dilatation L</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            <span className="font-bold text-slate-950">{activeMaterial.shortName}</span>
            <span className="text-slate-300">·</span>
            <span>
              Øe {dExtMm} / Øi {dIntMm} mm (e = {evalResult.wallMm.toFixed(1)} mm)
            </span>
            <span className="text-slate-300">·</span>
            <span>L = {lengthMm} mm</span>
            <span className="text-slate-300">·</span>
            <span>T = {tempC} °C</span>
            <span className="text-slate-300">·</span>
            <span>E(T) = {evalResult.eModulusAtTempGPa.toFixed(0)} GPa</span>
            <span className="text-slate-300">·</span>
            <span
              className={`font-bold ${
                evalResult.status === 'conforme'
                  ? 'text-emerald-700'
                  : evalResult.status === 'limite'
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {evalResult.statusLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Cas types :</span>
            {[
              {
                label: 'Tube Ø42/Ø16 · 1.2312 · 320 °C',
                mat: 'acier_1_2312',
                de: 42,
                di: 16,
                l: 180,
                f: 4500,
                t: 320,
              },
              {
                label: 'Tube Ø36/Ø14 · 304L · 250 °C',
                mat: 'inox_304l',
                de: 36,
                di: 14,
                l: 160,
                f: 1800,
                t: 250,
              },
              {
                label: 'Barre Ø30/Ø0 · 1.2344 · 320 °C',
                mat: 'acier_1_2344',
                de: 30,
                di: 0,
                l: 150,
                f: 8000,
                t: 320,
              },
            ].map((p) => {
              const active =
                selectedMatId === p.mat && dExtMm === p.de && dIntMm === p.di && tempC === p.t;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setSelectedMatId(p.mat);
                    setDExtMm(p.de);
                    setDIntMm(p.di);
                    setLengthMm(p.l);
                    setForceN(p.f);
                    setTempC(p.t);
                  }}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border-indigo-600 text-indigo-700 font-semibold'
                      : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="flexion-calc" className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Panel (360px) */}
          <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Group 1: Material */}
            <div className="p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="bend-mat-select"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Matière barre / tube
                </label>
                <span className="text-xs text-slate-500">{activeMaterial.family}</span>
              </div>

              <select
                id="bend-mat-select"
                value={selectedMatId}
                onChange={(e) => setSelectedMatId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                {MATERIALS.map((mat) => (
                  <option key={mat.id} value={mat.id}>
                    {mat.name}
                  </option>
                ))}
              </select>

              <div className="pt-2 border-t border-slate-100 space-y-1 text-xs font-mono tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-sans">Température de fusion</span>
                  <span className="font-semibold text-slate-900">
                    {activeMaterial.meltingRangeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-sans">Plage d’utilisation</span>
                  <span
                    className={`font-semibold ${
                      tempC > activeMaterial.maxServiceTempC || tempC < activeMaterial.minServiceTempC
                        ? 'text-amber-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {activeMaterial.serviceRangeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-sans">Rp0,2({tempC} °C) / E({tempC} °C)</span>
                  <span className="font-semibold text-indigo-700">
                    {evalResult.rp02AtTemp.toFixed(0)} MPa / {evalResult.eModulusAtTempGPa.toFixed(0)} GPa
                  </span>
                </div>
              </div>
            </div>

            {/* Group 2: Section Ø_ext / Ø_int & Length */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Section tubulaire / pleine
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {dIntMm === 0
                    ? 'Barre pleine'
                    : `Paroi e = ${evalResult.wallMm.toFixed(1)} mm`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bend-dext" className="block text-xs text-slate-600 mb-1">
                    Ø extérieur D_ext (mm)
                  </label>
                  <input
                    id="bend-dext"
                    type="number"
                    min={4}
                    max={500}
                    step={1}
                    value={dExtMm}
                    onChange={(e) => setDExtMm(Math.max(4, Number(e.target.value) || 4))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="bend-dint" className="text-xs text-slate-600">
                      Ø intérieur D_int (mm)
                    </label>
                    <button
                      type="button"
                      onClick={() => setDIntMm(0)}
                      className="text-[10px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                    >
                      Pleine (0)
                    </button>
                  </div>
                  <input
                    id="bend-dint"
                    type="number"
                    min={0}
                    max={495}
                    step={0.5}
                    value={dIntMm}
                    onChange={(e) => setDIntMm(Math.max(0, Number(e.target.value) || 0))}
                    className={`w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border rounded bg-white ${
                      evalResult.invalidGeometry ? 'border-rose-500 bg-rose-50' : 'border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="bend-length" className="text-xs text-slate-600">
                    Portée / Bras de levier L (mm)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    W_el = {evalResult.sectionModulusWelMm3.toFixed(0)} mm³
                  </span>
                </div>
                <input
                  id="bend-length"
                  type="number"
                  min={10}
                  max={3000}
                  step={10}
                  value={lengthMm}
                  onChange={(e) => setLengthMm(Math.max(10, Number(e.target.value) || 10))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                />
              </div>
            </div>

            {/* Group 3: Load Case, Force & Temperature */}
            <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="bend-case"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Configuration d’appuis
                </label>
                <select
                  id="bend-case"
                  value={loadCase}
                  onChange={(e) => setLoadCase(e.target.value as BendingLoadCase)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  {BENDING_LOAD_CASES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {activeCaseSpec.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bend-force"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Effort appliqué F
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="bend-force"
                      type="number"
                      min={10}
                      max={200000}
                      step={100}
                      value={forceN}
                      onChange={(e) => setForceN(Math.max(10, Number(e.target.value) || 10))}
                      className="w-24 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">N</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Curseur effort F"
                  min={100}
                  max={Math.max(20000, Math.round(evalResult.forceMaxN * 1.5))}
                  step={100}
                  value={forceN}
                  onChange={(e) => setForceN(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                  <span>{(forceN / 9.80665).toFixed(0)} kgf</span>
                  <button
                    type="button"
                    onClick={() => setForceN(Math.max(10, Math.floor(evalResult.forceMaxN)))}
                    className="text-indigo-700 font-semibold hover:underline cursor-pointer"
                  >
                    Caler sur F_max ({evalResult.forceMaxN.toFixed(0)} N)
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bend-temp"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Température
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="bend-temp"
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
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {[20, ...KEY_TEMPERATURES].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTempC(t)}
                      className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        tempC === t
                          ? 'bg-indigo-600 text-white border-indigo-600 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {t} °C
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Group 4: Safety Factor */}
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="bend-safety"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Coefficient de sécurité S
                </label>
                <input
                  id="bend-safety"
                  type="number"
                  min={1.0}
                  max={4.0}
                  step={0.05}
                  value={safetyFactor}
                  onChange={(e) =>
                    setSafetyFactor(Math.max(1.0, Math.min(4.0, Number(e.target.value) || 1.5)))
                  }
                  className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { s: 1.25, label: '1,25 (essai)' },
                  { s: 1.5, label: '1,5 (standard)' },
                  { s: 2.0, label: '2,0 (cyclique)' },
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
          </aside>

          {/* Right Panel: KPIs + SVG Beam + Thermal Chart */}
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Flexion barre / tube Ø{dExtMm} / Ø{dIntMm} mm — {activeMaterial.shortName} à {tempC} °C
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Calcul RDM à chaud avec détarage simultané de la limite élastique Rp0,2(T) et du module
                d’Young E(T) pour la géométrie annulaire (Ø_ext = {dExtMm} mm, Ø_int = {dIntMm} mm).
              </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Effort max admissible F_max
                </div>
                <div className="mt-2 flex items-baseline">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      evalResult.status === 'conforme'
                        ? 'text-emerald-700'
                        : evalResult.status === 'limite'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {evalResult.forceMaxN.toFixed(0)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">N</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {evalResult.forceMaxKgf.toFixed(0)} kgf · M_adm = {evalResult.momentAdmNm.toFixed(0)} N·m
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Contrainte flexion σ_f ({forceN} N)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {evalResult.sigmaBendingMPa.toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">MPa</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  σ_adm = {evalResult.sigmaAdmMPa.toFixed(1)} MPa ({evalResult.utilizationPct.toFixed(0)} %)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Flèche maximale f({tempC} °C)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-indigo-700">
                    {evalResult.deflectionMm.toFixed(3)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">mm</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Ratio L/{Math.min(9999, evalResult.spanRatio).toFixed(0)} · à F_max :{' '}
                  {evalResult.deflectionAtMaxForceMm.toFixed(3)} mm
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Inertie I_z &amp; Module E({tempC} °C)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {(evalResult.inertiaIzMm4 / 1000).toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">cm⁴</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  E = {evalResult.eModulusAtTempGPa.toFixed(0)} GPa · S_réel ={' '}
                  {evalResult.actualSafetyFactor.toFixed(2)}
                </div>
              </div>
            </div>

            {(evalResult.invalidGeometry || tempWarning) && (
              <div
                className={`rounded-lg border px-4 py-3 text-xs leading-relaxed ${
                  evalResult.invalidGeometry
                    ? 'bg-rose-50/80 border-rose-200 text-rose-900'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900'
                }`}
              >
                <span className="font-bold">
                  {evalResult.invalidGeometry ? '✖ Géométrie invalide : ' : '▲ Vigilance thermique : '}
                </span>
                {evalResult.invalidGeometry
                  ? `Le diamètre intérieur (Ø${dIntMm} mm) doit être strictement inférieur au diamètre extérieur (Ø${dExtMm} mm).`
                  : tempWarning}
              </div>
            )}

            {/* Beam & Section Diagrams */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Schéma mécanique ({activeCaseSpec.shortLabel}) &amp; section Ø{dExtMm} / Ø{dIntMm} mm
                  </h2>
                  <p className="text-xs text-slate-500">
                    M_max = {evalResult.momentMaxNm.toFixed(1)} N·m · Aire section S ={' '}
                    {evalResult.areaMm2.toFixed(0)} mm² · Module W_el ={' '}
                    {evalResult.sectionModulusWelMm3.toFixed(0)} mm³
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
                {/* Beam diagram */}
                <div className="xl:col-span-7 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <svg viewBox="0 0 420 155" className="w-full h-auto" role="img" aria-label="Schéma poutre en flexion">
                    {/* Supports */}
                    {loadCase === 'cantilever_end' && (
                      <>
                        <rect x="44" y="34" width="14" height="72" fill="#475569" />
                        {[40, 52, 64, 76, 88, 100].map((y) => (
                          <line key={y} x1="34" y1={y + 6} x2="44" y2={y} stroke="#475569" strokeWidth="1.2" />
                        ))}
                        <path
                          d="M 58 70 Q 210 72 364 102"
                          fill="none"
                          stroke="#4F46E5"
                          strokeWidth="7"
                          strokeOpacity="0.28"
                        />
                        <path
                          d="M 58 70 Q 210 72 364 102"
                          fill="none"
                          stroke="#4338CA"
                          strokeWidth="2.2"
                        />
                        <line x1="58" y1="70" x2="364" y2="70" stroke="#94A3B8" strokeDasharray="4 3" />
                        {/* Force at tip */}
                        <line x1="364" y1="30" x2="364" y2="92" stroke="#DC2626" strokeWidth="2.2" />
                        <polygon points="364,96 359,86 369,86" fill="#DC2626" />
                        <text x="352" y="24" textAnchor="end" fontSize="11" fontWeight="700" fill="#DC2626" fontFamily="monospace">
                          F = {forceN} N
                        </text>
                        <text x="364" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338CA" fontFamily="monospace">
                          f = {evalResult.deflectionMm.toFixed(3)} mm
                        </text>
                      </>
                    )}

                    {(loadCase === 'simply_supported_center' ||
                      loadCase === 'simply_supported_uniform') && (
                      <>
                        <polygon points="56,76 46,96 66,96" fill="#475569" />
                        <polygon points="364,76 354,96 374,96" fill="#475569" />
                        <line x1="56" y1="70" x2="364" y2="70" stroke="#94A3B8" strokeDasharray="4 3" />
                        <path
                          d="M 56 70 Q 210 112 364 70"
                          fill="none"
                          stroke="#4F46E5"
                          strokeWidth="7"
                          strokeOpacity="0.28"
                        />
                        <path
                          d="M 56 70 Q 210 112 364 70"
                          fill="none"
                          stroke="#4338CA"
                          strokeWidth="2.2"
                        />
                        {loadCase === 'simply_supported_center' ? (
                          <>
                            <line x1="210" y1="24" x2="210" y2="82" stroke="#DC2626" strokeWidth="2.2" />
                            <polygon points="210,86 205,76 215,76" fill="#DC2626" />
                            <text x="210" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC2626" fontFamily="monospace">
                              F = {forceN} N (en L/2)
                            </text>
                          </>
                        ) : (
                          <>
                            {[90, 130, 170, 210, 250, 290, 330].map((x) => (
                              <g key={x}>
                                <line x1={x} y1="32" x2={x} y2="62" stroke="#DC2626" strokeWidth="1.5" />
                                <polygon points={`${x},66 ${x - 3},58 ${x + 3},58`} fill="#DC2626" />
                              </g>
                            ))}
                            <line x1="90" y1="32" x2="330" y2="32" stroke="#DC2626" strokeWidth="1.8" />
                            <text x="210" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC2626" fontFamily="monospace">
                              F total = {forceN} N réparti
                            </text>
                          </>
                        )}
                        <text x="210" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338CA" fontFamily="monospace">
                          f_max = {evalResult.deflectionMm.toFixed(3)} mm
                        </text>
                      </>
                    )}

                    {loadCase === 'fixed_both_center' && (
                      <>
                        <rect x="42" y="34" width="14" height="72" fill="#475569" />
                        <rect x="364" y="34" width="14" height="72" fill="#475569" />
                        <line x1="56" y1="70" x2="364" y2="70" stroke="#94A3B8" strokeDasharray="4 3" />
                        <path
                          d="M 56 70 C 125 70, 150 98, 210 98 C 270 98, 295 70, 364 70"
                          fill="none"
                          stroke="#4F46E5"
                          strokeWidth="7"
                          strokeOpacity="0.28"
                        />
                        <path
                          d="M 56 70 C 125 70, 150 98, 210 98 C 270 98, 295 70, 364 70"
                          fill="none"
                          stroke="#4338CA"
                          strokeWidth="2.2"
                        />
                        <line x1="210" y1="24" x2="210" y2="88" stroke="#DC2626" strokeWidth="2.2" />
                        <polygon points="210,92 205,82 215,82" fill="#DC2626" />
                        <text x="210" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC2626" fontFamily="monospace">
                          F = {forceN} N (bi-encastré)
                        </text>
                        <text x="210" y="116" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338CA" fontFamily="monospace">
                          f_max = {evalResult.deflectionMm.toFixed(3)} mm
                        </text>
                      </>
                    )}

                    {/* Span L */}
                    <line x1="56" y1="140" x2="364" y2="140" stroke="#0F172A" strokeWidth="1" />
                    <line x1="56" y1="135" x2="56" y2="145" stroke="#0F172A" strokeWidth="1" />
                    <line x1="364" y1="135" x2="364" y2="145" stroke="#0F172A" strokeWidth="1" />
                    <text x="210" y="136" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A" fontFamily="monospace">
                      Portée L = {lengthMm} mm
                    </text>
                  </svg>
                </div>

                {/* Tube / Bar cross section */}
                <div className="xl:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-center">
                  <svg viewBox="0 0 220 155" className="w-full max-w-[230px] h-auto" role="img" aria-label="Section Ø extérieur et Ø intérieur">
                    <circle
                      cx="110"
                      cy="76"
                      r={outerR}
                      fill={activeMaterial.color}
                      fillOpacity="0.22"
                      stroke={activeMaterial.color}
                      strokeWidth="2"
                    />
                    {innerR > 0 && (
                      <circle
                        cx="110"
                        cy="76"
                        r={innerR}
                        fill="#F8FAFC"
                        stroke="#334155"
                        strokeWidth="1.5"
                      />
                    )}
                    {/* Neutral axis */}
                    <line x1="34" y1="76" x2="186" y2="76" stroke="#64748B" strokeDasharray="3 3" strokeWidth="1" />
                    <text x="110" y="16" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A" fontFamily="monospace">
                      Øext = {dExtMm} mm
                    </text>
                    <text x="110" y="146" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155" fontFamily="monospace">
                      {dIntMm > 0 ? `Øint = ${dIntMm} mm · e = ${evalResult.wallMm.toFixed(1)} mm` : 'Barre pleine (Øint = 0)'}
                    </text>
                  </svg>
                </div>
              </div>
            </div>

            {/* Temperature Derating Chart */}
            <div id="flexion-courbe" className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Effort maximal admissible F_max(T) entre 20 °C et 400 °C
                  </h2>
                  <p className="text-xs text-slate-500">
                    Section Ø{dExtMm} / Ø{dIntMm} mm · Portée L = {lengthMm} mm · S = {safetyFactor.toFixed(2)}.
                    La ligne pointillée rouge indique la charge appliquée ({forceN} N).
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-indigo-700 font-semibold">
                  {activeMaterial.shortName} ({tempC} °C) : F_max = {evalResult.forceMaxN.toFixed(0)} N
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
                        s.material.id === selectedMatId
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
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const val = chartMaxForce * frac;
                    const y = yForForce(val);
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

                  {/* Target force line */}
                  <line
                    x1={padL}
                    y1={yForForce(forceN)}
                    x2={W - padR}
                    y2={yForForce(forceN)}
                    stroke="#DC2626"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={padL + 6}
                    y={yForForce(forceN) - 5}
                    fontSize="10"
                    fontWeight="700"
                    fill="#DC2626"
                    fontFamily="monospace"
                  >
                    F_appliqué = {forceN} N
                  </text>

                  {/* Curves */}
                  {chartSeries.map((s) => {
                    const dPath = s.points
                      .map(
                        (pt, idx) =>
                          `${idx === 0 ? 'M' : 'L'} ${xForTemp(pt.tempC).toFixed(1)} ${yForForce(
                            pt.forceMaxN
                          ).toFixed(1)}`
                      )
                      .join(' ');
                    const isSelected = s.material.id === selectedMatId;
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
                    cy={yForForce(evalResult.forceMaxN)}
                    r="4.5"
                    fill={activeMaterial.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Material Matrix */}
        <section id="flexion-matrice" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Matrice comparative flexion multi-matières (250 °C · 300 °C · 320 °C)
              </h2>
              <p className="text-xs text-slate-500">
                Ø_ext = {dExtMm} mm / Ø_int = {dIntMm} mm · L = {lengthMm} mm · Charge cible = {forceN} N.
                Cliquez sur une matière pour la charger.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setMatrixMetric('force')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  matrixMetric === 'force'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Effort max F_max (N)
              </button>
              <button
                type="button"
                onClick={() => setMatrixMetric('deflection')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  matrixMetric === 'deflection'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Flèche à {forceN} N (mm)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Matière</th>
                  <th className="py-3 px-3">Fusion</th>
                  <th className="py-3 px-3">Plage service</th>
                  <th className="py-3 px-3 text-right">E(20 °C)</th>
                  <th className="py-3 px-3 text-right">250 °C</th>
                  <th className="py-3 px-3 text-right">300 °C</th>
                  <th className="py-3 px-3 text-right">320 °C</th>
                  <th className="py-3 px-4">Statut à {tempC} °C</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {MATERIALS.map((mat) => {
                  const evalAt = (t: number) =>
                    evaluateTubeBending({
                      material: mat,
                      dExtMm,
                      dIntMm,
                      lengthMm,
                      forceN,
                      tempC: t,
                      loadCase,
                      safetyFactor,
                    });
                  const r250 = evalAt(250);
                  const r300 = evalAt(300);
                  const r320 = evalAt(320);
                  const rNow = evalAt(tempC);
                  const isActive = mat.id === selectedMatId;

                  const fmt = (r: TubeBendingResult) =>
                    matrixMetric === 'force'
                      ? `${r.forceMaxN.toFixed(0)} N`
                      : `${r.deflectionMm.toFixed(3)} mm`;

                  return (
                    <tr
                      key={mat.id}
                      onClick={() => setSelectedMatId(mat.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: mat.color }}
                          />
                          <span>{mat.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-600">
                        {mat.meltingRangeLabel}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-600">
                        {mat.serviceRangeLabel}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {mat.e20GPa} GPa
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {fmt(r250)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {fmt(r300)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-indigo-700">
                        {fmt(r320)}
                      </td>
                      <td
                        className={`py-3 px-4 font-semibold ${
                          rNow.status === 'conforme'
                            ? 'text-emerald-700'
                            : rNow.status === 'limite'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {rNow.statusLabel}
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
