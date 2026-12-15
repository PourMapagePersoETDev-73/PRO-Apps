import { useMemo, useState } from 'react';
import { Download, Flame, Ruler, Wrench } from 'lucide-react';
import { ComparisonMatrix } from './ComparisonMatrix';
import { DeratingChart } from './DeratingChart';
import { LameStressChart } from './LameStressChart';
import { QuickMethodGuide } from './QuickMethodGuide';
import {
  KEY_PRESSURES,
  KEY_TEMPERATURES,
  MATERIALS,
  type MaterialSpec,
} from '../../data/thermobarMaterials';
import {
  buildCustomMaterial,
  CALC_MODELS,
  type CalcModel,
  evaluatePressureResistance,
  generateComparisonCsv,
} from '../../utils/pressureCalc';

interface ThermoBarViewProps {
  onSendToDilatation?: (tempFinalC: number, lengthMm: number, label: string) => void;
  onOpenTorque?: () => void;
  onOpenBending?: () => void;
}

export function ThermoBarView({
  onSendToDilatation,
  onOpenTorque,
  onOpenBending,
}: ThermoBarViewProps) {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('acier_1_2312');
  const [pressureBar, setPressureBar] = useState<number>(1000);
  const [tempC, setTempC] = useState<number>(300);
  const [innerDiameterMm, setInnerDiameterMm] = useState<number>(20);
  const [wallThicknessMm, setWallThicknessMm] = useState<number>(6);
  const [safetyFactor, setSafetyFactor] = useState<number>(1.5);
  const [model, setModel] = useState<CalcModel>('lame_vm');

  // Custom material parameters
  const [customRp02, setCustomRp02] = useState<number>(450);
  const [customRm, setCustomRm] = useState<number>(650);
  const [customRetention300, setCustomRetention300] = useState<number>(75);

  const customMaterial = useMemo(
    () => buildCustomMaterial(customRp02, customRm, customRetention300),
    [customRp02, customRm, customRetention300]
  );

  const activeMaterial: MaterialSpec = useMemo(() => {
    if (selectedMaterialId === 'custom') return customMaterial;
    return MATERIALS.find((m) => m.id === selectedMaterialId) ?? MATERIALS[0];
  }, [selectedMaterialId, customMaterial]);

  const allMaterialsForMatrix = useMemo(
    () => (selectedMaterialId === 'custom' ? [...MATERIALS, customMaterial] : MATERIALS),
    [selectedMaterialId, customMaterial]
  );

  const evalResult = useMemo(
    () =>
      evaluatePressureResistance({
        material: activeMaterial,
        pressureBar,
        tempC,
        innerDiameterMm,
        wallThicknessMm,
        safetyFactor,
        model,
      }),
    [activeMaterial, pressureBar, tempC, innerDiameterMm, wallThicknessMm, safetyFactor, model]
  );

  const tempWarning = activeMaterial.warningAtTemp?.(tempC) ?? null;

  const handleExportCsv = () => {
    const csv = generateComparisonCsv({
      materials: allMaterialsForMatrix,
      innerDiameterMm,
      wallThicknessMm,
      safetyFactor,
      model,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thermobar_comparatif_Di${innerDiameterMm}_e${wallThicknessMm}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleApplyRecommendedThickness = () => {
    if (evalResult.eMinMm !== null) {
      const rounded = Math.ceil(evalResult.eMinMm * 2) / 2;
      setWallThicknessMm(Math.max(0.5, rounded));
    }
  };

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* ThermoBar Module Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <a
              href="#calculateur"
              className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
            >
              ThermoBar
            </a>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a
                href="#calculateur"
                className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Calculateur
              </a>
              <a
                href="#courbes"
                className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Courbes T°
              </a>
              <a
                href="#comparatif"
                className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Comparatif
              </a>
              <a
                href="#methode"
                className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Méthode
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenTorque && (
              <button
                type="button"
                onClick={onOpenTorque}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>Serrage Filetage</span>
              </button>
            )}
            {onOpenBending && (
              <button
                type="button"
                onClick={onOpenBending}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                <span>Flexion Barre</span>
              </button>
            )}
            {onSendToDilatation && (
              <button
                type="button"
                onClick={() =>
                  onSendToDilatation(
                    tempC,
                    evalResult.dExtMm,
                    `ThermoBar ${activeMaterial.shortName} (Øext ${evalResult.dExtMm.toFixed(1)} mm @ ${tempC}°C)`
                  )
                }
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dilatation Ø</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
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
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              P = {pressureBar} bar ({evalResult.pTargetMPa.toFixed(0)} MPa)
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>T = {tempC} °C</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Dᵢ = {innerDiameterMm} mm / e = {wallThicknessMm} mm (K = {evalResult.kRatio.toFixed(2)})
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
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

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Cas types :</span>
            {[
              { p: 800, t: 250, label: '800 bar · 250 °C' },
              { p: 1000, t: 300, label: '1000 bar · 300 °C' },
              { p: 1200, t: 320, label: '1200 bar · 320 °C' },
            ].map((preset) => {
              const isActive = pressureBar === preset.p && tempC === preset.t;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPressureBar(preset.p);
                    setTempC(preset.t);
                  }}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white border-blue-600 text-blue-700 font-semibold'
                      : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="calculateur" className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Panel: Parameters (360px) */}
          <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Group 1: Material */}
            <div className="p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="tb-material-select"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Matière étudiée
                </label>
                <span className="text-xs text-slate-500">{activeMaterial.family}</span>
              </div>
              <select
                id="tb-material-select"
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {MATERIALS.map((mat) => (
                  <option key={mat.id} value={mat.id}>
                    {mat.name}
                  </option>
                ))}
                <option value="custom">Matériau personnalisé (saisie libre)</option>
              </select>

              <p className="text-xs text-slate-500 leading-relaxed">
                {activeMaterial.designation} · {activeMaterial.sourceStandard}
              </p>

              <div className="pt-2 border-t border-slate-100 space-y-1 text-xs font-mono tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-sans">Température de fusion</span>
                  <span className="font-semibold text-slate-900">
                    {activeMaterial.meltingRangeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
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
              </div>

              {selectedMaterialId === 'custom' && (
                <div className="pt-2 space-y-2.5 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="tb-custom-rp02" className="block text-[11px] text-slate-500 mb-1">
                        Rp0,2 à 20 °C (MPa)
                      </label>
                      <input
                        id="tb-custom-rp02"
                        type="number"
                        min={20}
                        max={2000}
                        value={customRp02}
                        onChange={(e) => setCustomRp02(Math.max(20, Number(e.target.value) || 20))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="tb-custom-ret" className="block text-[11px] text-slate-500 mb-1">
                        Rétention 300 °C (%)
                      </label>
                      <input
                        id="tb-custom-ret"
                        type="number"
                        min={15}
                        max={100}
                        value={customRetention300}
                        onChange={(e) =>
                          setCustomRetention300(
                            Math.min(100, Math.max(15, Number(e.target.value) || 50))
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="tb-custom-rm" className="block text-[11px] text-slate-500 mb-1">
                      Rm à 20 °C (MPa)
                    </label>
                    <input
                      id="tb-custom-rm"
                      type="number"
                      min={50}
                      max={2500}
                      value={customRm}
                      onChange={(e) => setCustomRm(Math.max(50, Number(e.target.value) || 100))}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Group 2: Pressure & Temperature */}
            <div className="p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="tb-pressure-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Pression de service
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="tb-pressure-input"
                      type="number"
                      min={50}
                      max={2500}
                      step={10}
                      value={pressureBar}
                      onChange={(e) =>
                        setPressureBar(Math.max(10, Math.min(3000, Number(e.target.value) || 10)))
                      }
                      className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">bar</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Curseur pression en bars"
                  min={100}
                  max={2000}
                  step={20}
                  value={Math.min(2000, pressureBar)}
                  onChange={(e) => setPressureBar(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 pt-0.5">
                  {KEY_PRESSURES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPressureBar(p)}
                      className={`flex-1 py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        pressureBar === p
                          ? 'bg-blue-600 text-white border-blue-600 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {p} bar
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="tb-temp-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Température
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="tb-temp-input"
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
                  aria-label="Curseur température en degrés Celsius"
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
            </div>

            {/* Group 3: Geometry */}
            <div className="p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Géométrie cylindrique
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Dₑ = {evalResult.dExtMm.toFixed(1)} mm · K = {evalResult.kRatio.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tb-di-input" className="block text-xs text-slate-600 mb-1">
                    Diamètre interne Dᵢ (mm)
                  </label>
                  <input
                    id="tb-di-input"
                    type="number"
                    min={1}
                    max={1000}
                    step={0.5}
                    value={innerDiameterMm}
                    onChange={(e) => setInnerDiameterMm(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="tb-wall-input" className="block text-xs text-slate-600 mb-1">
                    Épaisseur paroi e (mm)
                  </label>
                  <input
                    id="tb-wall-input"
                    type="number"
                    min={0.5}
                    max={500}
                    step={0.5}
                    value={wallThicknessMm}
                    onChange={(e) =>
                      setWallThicknessMm(Math.max(0.5, Number(e.target.value) || 0.5))
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              {evalResult.eMinMm !== null && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500">
                    Requis :{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {evalResult.eMinMm.toFixed(2)} mm
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyRecommendedThickness}
                    className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Appliquer e_min
                  </button>
                </div>
              )}
            </div>

            {/* Group 4: Resistance Model & Safety */}
            <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="tb-model-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2"
                >
                  Modèle de résistance
                </label>
                <select
                  id="tb-model-select"
                  value={model}
                  onChange={(e) => setModel(e.target.value as CalcModel)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {CALC_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {CALC_MODELS.find((m) => m.id === model)?.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="tb-safety-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Coefficient de sécurité S
                  </label>
                  <input
                    id="tb-safety-input"
                    type="number"
                    min={1.0}
                    max={4.0}
                    step={0.05}
                    value={safetyFactor}
                    onChange={(e) =>
                      setSafetyFactor(Math.max(1.0, Math.min(5.0, Number(e.target.value) || 1.5)))
                    }
                    className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { s: 1.25, label: '1,25 (essai)' },
                    { s: 1.5, label: '1,5 (EN 13445)' },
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
            </div>
          </aside>

          {/* Right Column: KPIs & Charts */}
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Dimensionnement pression &amp; température — {activeMaterial.shortName}
              </h1>
              <p className="text-sm text-slate-600 mt-1">{activeMaterial.notes}</p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Limite élastique Rp0,2({tempC}°C)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {evalResult.rp02AtTemp.toFixed(0)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">MPa</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Rétention : {evalResult.rp02RetentionPct.toFixed(0)} % vs 20 °C (
                  {activeMaterial.curve[0].rp02} MPa)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Contrainte admissible σ_adm
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {evalResult.sigmaAdm.toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">MPa</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  σ_éq interne : {evalResult.maxInnerStressMPa.toFixed(1)} MPa (
                  {evalResult.utilizationPct.toFixed(0)} %)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Pression max admissible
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
                    {evalResult.pMaxBar.toFixed(0)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">bar</span>
                </div>
                <div
                  className={`mt-1.5 text-xs font-medium ${
                    evalResult.status === 'conforme'
                      ? 'text-emerald-700'
                      : evalResult.status === 'limite'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {evalResult.statusLabel} (cible {pressureBar} bar)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Épaisseur min requise e_min
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {evalResult.eMinMm !== null ? evalResult.eMinMm.toFixed(2) : 'Impossible'}
                  </span>
                  {evalResult.eMinMm !== null && (
                    <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">mm</span>
                  )}
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {evalResult.kMin !== null
                    ? `Ratio K_min = ${evalResult.kMin.toFixed(3)} · S_réel = ${evalResult.actualSafetyFactor.toFixed(2)}`
                    : `Plafond K→∞ : ${evalResult.pAsymptoteBar.toFixed(0)} bar`}
                </div>
              </div>
            </div>

            {(tempWarning || evalResult.isPhysicalImpossible) && (
              <div
                className={`rounded-lg border px-4 py-3 text-xs leading-relaxed ${
                  evalResult.isPhysicalImpossible
                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                    : 'bg-amber-50/70 border-amber-200 text-amber-900'
                }`}
              >
                <span className="font-semibold">
                  {evalResult.isPhysicalImpossible
                    ? '✖ Limite physique atteinte : '
                    : '▲ Vigilance métallurgique : '}
                </span>
                {evalResult.isPhysicalImpossible
                  ? `À ${tempC} °C, la contrainte admissible σ_adm = ${evalResult.sigmaAdm.toFixed(
                      1
                    )} MPa plafonne la pression maximale théorique à ${evalResult.pAsymptoteBar.toFixed(
                      0
                    )} bar même avec une paroi infinie. Pour tenir ${pressureBar} bar, il faut changer de nuance (ex. Acier 1.2312, 42CrMo4, 1.2344 ou 17-4PH) ou fretter le tube.`
                  : tempWarning}
              </div>
            )}

            <LameStressChart
              evalResult={evalResult}
              innerDiameterMm={innerDiameterMm}
              wallThicknessMm={wallThicknessMm}
              pressureBar={pressureBar}
              model={model}
            />

            <DeratingChart
              materials={MATERIALS}
              selectedMaterialId={selectedMaterialId}
              customMaterial={customMaterial}
              pressureBar={pressureBar}
              tempC={tempC}
              innerDiameterMm={innerDiameterMm}
              wallThicknessMm={wallThicknessMm}
              safetyFactor={safetyFactor}
              model={model}
            />
          </div>
        </section>

        <ComparisonMatrix
          materials={allMaterialsForMatrix}
          selectedMaterialId={selectedMaterialId}
          onSelectMaterial={(id) => setSelectedMaterialId(id)}
          innerDiameterMm={innerDiameterMm}
          wallThicknessMm={wallThicknessMm}
          safetyFactor={safetyFactor}
          model={model}
          activePressureBar={pressureBar}
        />

        <QuickMethodGuide
          material={activeMaterial}
          evalResult={evalResult}
          pressureBar={pressureBar}
          tempC={tempC}
          innerDiameterMm={innerDiameterMm}
          safetyFactor={safetyFactor}
        />
      </div>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>ThermoBar — Outil de pré-dimensionnement mécanique (Lamé · EN 13445)</span>
          <span>
            Données indicatives issues des normes EN 10028-7, EN 10083-3, EN 12449 et DIN 1.2312 — valider par note de calcul réglementaire.
          </span>
        </div>
      </footer>
    </div>
  );
}
