import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Check,
  CheckCircle2,
  Flame,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ALL_MATERIALS,
  EASYTIP_MATERIALS,
  ENERGY_KEYS,
  LANG_PACKS,
  MATERIAL_SPECS,
  NOZZLE_DIMENSIONS,
  PRODUCT_FAMILIES,
  PRODUCT_OPTIONS,
  REGULATION_KEYS,
  VISCOSITY_MAP,
  determineNozzleAndClass,
} from '../data/interactiveProductData';
import { NOZZLE_BODY_DIAMETER, RATE_TABLE_FLOW } from '../data/hotrunnerXlsmMatrix';
import { XlsmRecapSheet } from './XlsmRecapSheet';
import type {
  EnergyKey,
  ModelerPreset,
  RegulationKey,
  SavedProductStudy,
} from '../types/app';

interface InteractiveProductViewProps {
  initialStudy: SavedProductStudy | null;
  savedStudies: SavedProductStudy[];
  onSaveStudy: (study: SavedProductStudy) => void;
  onSendToModeler: (preset: ModelerPreset) => void;
  onSendToDilatation: (tempFinalC: number, label: string) => void;
}

export function InteractiveProductView({
  initialStudy,
  savedStudies,
  onSaveStudy,
  onSendToModeler,
  onSendToDilatation,
}: InteractiveProductViewProps) {
  const [lang, setLang] = useState<string>('🇫🇷 Français');
  const t = LANG_PACKS[lang] ?? LANG_PACKS['🇫🇷 Français'];

  // Form state mirroring Interactive_Product_Possibility_-_v5.6
  const [material, setMaterial] = useState<string>('...');
  const [mode, setMode] = useState<'total' | 'unit'>('total');
  const [totalVolStr, setTotalVolStr] = useState<string>('');
  const [nbNozzlesStr, setNbNozzlesStr] = useState<string>('');
  const [unitVolStr, setUnitVolStr] = useState<string>('');
  const [energyIdx, setEnergyIdx] = useState<number>(0); // 0 = '...'
  const [regIdx, setRegIdx] = useState<number>(0); // 0 = '...'

  // Step 5 (Choose your Range + Options)
  const [viewStage, setViewStage] = useState<'input' | 'range'>('input');
  const [selectedRangeId, setSelectedRangeId] = useState<string>('optimax');
  const [selectedOptions, setSelectedOptions] = useState<string[]>(['heater-coil']);
  const [projectName, setProjectName] = useState<string>('');
  const [saveNotice, setSaveNotice] = useState<string>('');

  useEffect(() => {
    if (!initialStudy) return;
    setMaterial(initialStudy.material);
    setMode(initialStudy.mode);
    if (initialStudy.mode === 'total') {
      setTotalVolStr(String(initialStudy.totalVolume ?? initialStudy.unitVolume * initialStudy.nozzleCount));
      setNbNozzlesStr(String(initialStudy.nozzleCount));
      setUnitVolStr('');
    } else {
      setUnitVolStr(String(initialStudy.unitVolume));
      setNbNozzlesStr(String(initialStudy.nozzleCount));
      setTotalVolStr('');
    }
    const eIndex = ENERGY_KEYS.indexOf(initialStudy.energyKey);
    setEnergyIdx(eIndex >= 0 ? eIndex + 1 : 0);
    const rIndex = REGULATION_KEYS.indexOf(initialStudy.regulationKey);
    setRegIdx(rIndex >= 0 ? rIndex + 1 : 0);
    setSelectedRangeId(initialStudy.selectedRangeId);
    setSelectedOptions(initialStudy.selectedOptions);
    setProjectName(initialStudy.projectName);
    setViewStage('input');
  }, [initialStudy]);

  const tipFamily: 'EASYTIP' | 'TECHTIP' | null = useMemo(() => {
    if (material === '...') return null;
    return (EASYTIP_MATERIALS as readonly string[]).includes(material)
      ? 'EASYTIP'
      : 'TECHTIP';
  }, [material]);

  const viscosity = VISCOSITY_MAP[material] ?? 'LOW';
  const matSpec = MATERIAL_SPECS[material];

  const computedUnitVolume = useMemo(() => {
    const parseNum = (s: string) => {
      const n = parseFloat(s.replace(',', '.'));
      return Number.isFinite(n) ? n : 0;
    };
    if (mode === 'total') {
      const v = parseNum(totalVolStr);
      const n = parseNum(nbNozzlesStr);
      return n > 0 && v > 0 ? v / n : 0;
    }
    const u = parseNum(unitVolStr);
    return u > 0 ? u : 0;
  }, [mode, totalVolStr, nbNozzlesStr, unitVolStr]);

  const nozzleInfo = useMemo(
    () => determineNozzleAndClass(computedUnitVolume, viscosity),
    [computedUnitVolume, viscosity]
  );

  const step1Done = material !== '...';
  const step2Done = step1Done && computedUnitVolume > 0;
  const step3Done = step2Done && energyIdx > 0;
  const step4Done = step3Done && regIdx > 0;

  const isOutOfRange =
    computedUnitVolume > 0 &&
    (nozzleInfo.letter === '!!' ||
      computedUnitVolume < nozzleInfo.minBound ||
      computedUnitVolume > nozzleInfo.maxBound);

  const energyKey: EnergyKey = ENERGY_KEYS[Math.max(0, energyIdx - 1)] ?? 'no_energy';
  const regKey: RegulationKey = REGULATION_KEYS[Math.max(0, regIdx - 1)] ?? 'monozone';

  const compatibleFamilies = useMemo(() => {
    return PRODUCT_FAMILIES.map((fam) => {
      const matchesEnergy = fam.supportedEnergies.includes(energyKey);
      const matchesReg = fam.supportedRegulations.includes(regKey);
      const matchesNozzle =
        nozzleInfo.letter === '!!' || fam.supportedNozzles.includes(nozzleInfo.letter);
      return {
        ...fam,
        isRecommended: matchesEnergy && matchesReg && matchesNozzle,
      };
    }).sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended));
  }, [energyKey, regKey, nozzleInfo.letter]);

  const activeFamily =
    compatibleFamilies.find((f) => f.id === selectedRangeId) ?? compatibleFamilies[0];

  const handleReset = () => {
    setMaterial('...');
    setMode('total');
    setTotalVolStr('');
    setNbNozzlesStr('');
    setUnitVolStr('');
    setEnergyIdx(0);
    setRegIdx(0);
    setViewStage('input');
    setProjectName('');
    setSaveNotice('');
  };

  const handleLoadExample = () => {
    setMaterial('PA66');
    setMode('total');
    setTotalVolStr('1480');
    setNbNozzlesStr('4');
    setEnergyIdx(1);
    setRegIdx(2);
    setViewStage('input');
    setProjectName('Étude Capot PA66 — 4 buses');
  };

  const handleGoToRange = () => {
    const firstRec = compatibleFamilies.find((f) => f.isRecommended) ?? compatibleFamilies[0];
    if (firstRec) setSelectedRangeId(firstRec.id);
    setViewStage('range');
  };

  const handleToggleOption = (optId: string) => {
    setSelectedOptions((prev) =>
      prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
    );
  };

  const handleSaveCurrentStudy = () => {
    if (!step4Done) return;
    const parsedNozzles = Math.max(1, Math.round(parseFloat(nbNozzlesStr.replace(',', '.')) || 4));
    const study: SavedProductStudy = {
      id: `study-${Date.now()}`,
      projectName:
        projectName.trim() || `${material} · Buse ${nozzleInfo.letter} (${computedUnitVolume.toFixed(0)} cm³/pt)`,
      material,
      tipFamily: tipFamily ?? 'EASYTIP',
      viscosity,
      mode,
      totalVolume: mode === 'total' ? parseFloat(totalVolStr.replace(',', '.')) || 0 : undefined,
      nozzleCount: parsedNozzles,
      unitVolume: Number(computedUnitVolume.toFixed(2)),
      energyKey,
      regulationKey: regKey,
      nozzleLetter: nozzleInfo.letter,
      nozzleClass: nozzleInfo.cls,
      selectedRangeId: activeFamily?.id ?? 'optimax',
      selectedOptions,
      createdAt: new Date().toISOString(),
    };
    onSaveStudy(study);
    setSaveNotice('Étude enregistrée dans votre espace HotRunner.');
    window.setTimeout(() => setSaveNotice(''), 3500);
  };

  const validNozzleFor3D: 'A' | 'B' | 'C' | 'D' =
    nozzleInfo.letter === '!!' ? 'C' : nozzleInfo.letter;
  const parsedNozzleCount = Math.max(1, Math.round(parseFloat(nbNozzlesStr.replace(',', '.')) || 4));
  const closestDrops: 1 | 2 | 4 | 8 =
    parsedNozzleCount <= 1 ? 1 : parsedNozzleCount <= 2 ? 2 : parsedNozzleCount <= 4 ? 4 : 8;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Interactive Product Possibility · Port Web du classeur XLSM / Python
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            {viewStage === 'input' ? t.input_t : t.choose_range}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewStage === 'input' && (
            <button
              type="button"
              onClick={handleLoadExample}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Exemple PA66</span>
            </button>
          )}

          <label className="sr-only" htmlFor="ip-lang-select">
            {t.lang}
          </label>
          <select
            id="ip-lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          >
            {Object.keys(LANG_PACKS).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.btn_reset}</span>
          </button>
        </div>
      </div>

      {viewStage === 'input' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: 4 Progressive Steps */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {/* STEP 1: Material */}
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="ip-material"
                  className={`text-sm font-bold ${
                    step1Done ? 'text-sky-700' : 'text-red-600'
                  }`}
                >
                  {t.mat_title}
                </label>
                {step1Done && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Validé
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  id="ip-material"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="flex-1 min-w-[220px] px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                >
                  <option value="...">...</option>
                  <optgroup label="EASYTIP (Polyoléfines & Élastomères)">
                    {EASYTIP_MATERIALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="TECHTIP (Polymères Techniques)">
                    {ALL_MATERIALS.filter(
                      (m) => !(EASYTIP_MATERIALS as readonly string[]).includes(m)
                    ).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </optgroup>
                </select>

                {tipFamily && (
                  <div
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold text-white tracking-wide ${
                      tipFamily === 'EASYTIP' ? 'bg-emerald-600' : 'bg-amber-600'
                    }`}
                  >
                    {tipFamily}
                  </div>
                )}
              </div>

              {step1Done && matSpec && (
                <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                  <span>
                    Viscosité :{' '}
                    <strong className="font-mono text-slate-900">{viscosity}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    T° matière :{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {matSpec.meltTempC[0]}–{matSpec.meltTempC[1]} °C
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    T° moule :{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {matSpec.moldTempC[0]}–{matSpec.moldTempC[1]} °C
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Retrait :{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {matSpec.shrinkagePct}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* STEP 2: Injection Data */}
            <div
              className={`p-6 space-y-4 transition-opacity ${
                step1Done ? 'opacity-100' : 'opacity-45 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-bold text-sky-700">{t.data_title}</span>
                {step2Done && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Validé
                  </span>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8 space-y-3">
                  {/* Row 1: Total Vol */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 w-28 cursor-pointer">
                      <input
                        type="radio"
                        name="ip-vol-mode"
                        checked={mode === 'total'}
                        onChange={() => setMode('total')}
                        className="text-sky-600 focus:ring-sky-500"
                      />
                      <span>{t.mode_total}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      disabled={mode !== 'total'}
                      value={totalVolStr}
                      onChange={(e) => setTotalVolStr(e.target.value)}
                      placeholder="1200"
                      className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md disabled:bg-slate-200 disabled:text-slate-400"
                    />
                    <span className="text-xs text-slate-500">cm³</span>

                    <span className="text-xs text-slate-600 ml-1">{t.nb_lab}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={mode !== 'total'}
                      value={nbNozzlesStr}
                      onChange={(e) => setNbNozzlesStr(e.target.value)}
                      placeholder="4"
                      className="w-16 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md disabled:bg-slate-200 disabled:text-slate-400"
                    />
                    <span className="text-xs text-slate-500">pts</span>
                  </div>

                  {/* Row 2: Unit Vol */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 w-28 cursor-pointer">
                      <input
                        type="radio"
                        name="ip-vol-mode"
                        checked={mode === 'unit'}
                        onChange={() => setMode('unit')}
                        className="text-sky-600 focus:ring-sky-500"
                      />
                      <span>{t.mode_unit}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      disabled={mode !== 'unit'}
                      value={unitVolStr}
                      onChange={(e) => setUnitVolStr(e.target.value)}
                      placeholder="300"
                      className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md disabled:bg-slate-200 disabled:text-slate-400"
                    />
                    <span className="text-xs text-slate-500">cm³/pt</span>
                  </div>
                </div>

                {/* Result box */}
                <div className="sm:col-span-4 flex items-center justify-end gap-2.5">
                  <div
                    className={`px-4 py-3 rounded-lg text-center min-w-[120px] transition-colors ${
                      computedUnitVolume <= 0
                        ? 'bg-slate-200 text-slate-600'
                        : isOutOfRange
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wider opacity-85">
                      Vol / point
                    </p>
                    <p className="text-lg font-bold font-mono tabular-nums">
                      {computedUnitVolume > 0 ? computedUnitVolume.toFixed(2) : '--'}
                    </p>
                    <p className="text-[11px] font-mono opacity-90">cm³/pt</p>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 3: Type of Energy */}
            <div
              className={`p-6 space-y-3 transition-opacity ${
                step2Done ? 'opacity-100' : 'opacity-45 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="ip-energy"
                  className={`text-sm font-bold ${
                    step3Done ? 'text-sky-700' : 'text-red-600'
                  }`}
                >
                  {t.eng_title}
                </label>
                {step3Done && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Validé
                  </span>
                )}
              </div>

              <select
                id="ip-energy"
                value={energyIdx}
                onChange={(e) => setEnergyIdx(Number(e.target.value))}
                className="w-full sm:w-80 px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
              >
                {t.eng_list.map((label, idx) => (
                  <option key={label} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* STEP 4: Regulation */}
            <div
              className={`p-6 space-y-3 transition-opacity ${
                step3Done ? 'opacity-100' : 'opacity-45 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="ip-regulation"
                  className={`text-sm font-bold ${
                    step4Done ? 'text-sky-700' : 'text-red-600'
                  }`}
                >
                  {t.reg_title}
                </label>
                {step4Done && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Prêt
                  </span>
                )}
              </div>

              <select
                id="ip-regulation"
                value={regIdx}
                onChange={(e) => setRegIdx(Number(e.target.value))}
                className="w-full sm:w-80 px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
              >
                {t.reg_list.map((label, idx) => (
                  <option key={label} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right Column: Live Nozzle Score Bar & Actions */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Moteur de règles viscosité ({viscosity})
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  {t.nozzle_type}
                </h2>
              </div>

              {isOutOfRange ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-red-800">
                      {t.out_of_range}
                    </p>
                    <p className="text-xs text-amber-900 font-mono tabular-nums">
                      Plage autorisée ({viscosity}) : {nozzleInfo.minBound}–
                      {nozzleInfo.maxBound} cm³/pt · Saisi :{' '}
                      {computedUnitVolume.toFixed(2)} cm³
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-3">
                  {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                    const isSelected = step2Done && nozzleInfo.letter === letter;
                    return (
                      <div
                        key={letter}
                        className={`h-24 rounded-xl flex flex-col items-center justify-center transition-all border ${
                          isSelected
                            ? 'bg-orange-500 border-orange-600 text-white shadow-sm'
                            : 'bg-slate-800 border-slate-900 text-slate-300'
                        }`}
                      >
                        <span
                          className={`font-bold font-display leading-none ${
                            isSelected ? 'text-4xl' : 'text-2xl'
                          }`}
                        >
                          {letter}
                        </span>
                        {isSelected && (
                          <span className="text-[11px] font-mono mt-1 opacity-95">
                            Classe {nozzleInfo.cls}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {step2Done && !isOutOfRange && nozzleInfo.letter !== '!!' && (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Désignation</span>
                    <span className="font-semibold text-slate-900">
                      {NOZZLE_DIMENSIONS[nozzleInfo.letter].label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ø Canal / Ø Corps (Choix)</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      Ø{NOZZLE_DIMENSIONS[nozzleInfo.letter].boreMm} mm /{' '}
                      {NOZZLE_BODY_DIAMETER[nozzleInfo.letter]}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Débit max reco ({viscosity})</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {viscosity === 'LOW'
                        ? RATE_TABLE_FLOW[nozzleInfo.letter].lowFlow
                        : RATE_TABLE_FLOW[nozzleInfo.letter].highFlow}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Longueurs standards</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {NOZZLE_DIMENSIONS[nozzleInfo.letter].stdLengthsMm.join(' · ')} mm
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  disabled={!step4Done || isOutOfRange}
                  onClick={handleGoToRange}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {t.btn_ok}
                </button>

                {step2Done && !isOutOfRange && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToModeler({
                          nozzleLetter: validNozzleFor3D,
                          drops: closestDrops,
                          energyKey,
                          materialName: material,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Box className="w-4 h-4 text-teal-700" />
                      <span>Voir en 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSendToDilatation(
                          matSpec ? Math.round((matSpec.meltTempC[0] + matSpec.meltTempC[1]) / 2) : 250,
                          `Buse Série ${validNozzleFor3D} (${material})`
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Flame className="w-4 h-4 text-orange-600" />
                      <span>Calcul ΔL</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Saved studies quick list */}
            {savedStudies.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-700">
                  Études récentes ({savedStudies.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {savedStudies.slice(0, 4).map((st) => (
                    <div
                      key={st.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {st.projectName}
                        </p>
                        <p className="text-slate-500 font-mono tabular-nums">
                          {st.material} · {st.unitVolume} cm³ · Buse {st.nozzleLetter}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMaterial(st.material);
                          setMode(st.mode);
                          if (st.mode === 'total') {
                            setTotalVolStr(String(st.totalVolume ?? st.unitVolume * st.nozzleCount));
                            setNbNozzlesStr(String(st.nozzleCount));
                          } else {
                            setUnitVolStr(String(st.unitVolume));
                            setNbNozzlesStr(String(st.nozzleCount));
                          }
                          setEnergyIdx(ENERGY_KEYS.indexOf(st.energyKey) + 1);
                          setRegIdx(REGULATION_KEYS.indexOf(st.regulationKey) + 1);
                          setProjectName(st.projectName);
                          setSelectedRangeId(st.selectedRangeId);
                          setSelectedOptions(st.selectedOptions);
                        }}
                        className="text-sky-700 font-semibold hover:underline shrink-0 cursor-pointer"
                      >
                        Charger
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* STEP 5: Choose your Range + Options Configurator */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <button
                type="button"
                onClick={() => setViewStage('input')}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Modifier les données
              </button>
              <span className="text-slate-300">|</span>
              <span>
                Matière : <strong>{material}</strong> ({tipFamily})
              </span>
              <span>
                Vol/pt :{' '}
                <strong className="font-mono tabular-nums">
                  {computedUnitVolume.toFixed(2)} cm³
                </strong>
              </span>
              <span>
                Énergie : <strong>{t.eng_list[energyIdx]}</strong>
              </span>
              <span>
                Régulation : <strong>{t.reg_list[regIdx]}</strong>
              </span>
              <span>
                Buse :{' '}
                <strong className="font-mono text-sky-700">
                  {nozzleInfo.letter} (Classe {nozzleInfo.cls})
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Family list */}
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-950">
                Gammes HotRunner compatibles
              </h2>
              <div className="space-y-3">
                {compatibleFamilies.map((fam) => {
                  const selected = fam.id === activeFamily?.id;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => setSelectedRangeId(fam.id)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3.5 ${
                        selected
                          ? 'bg-white border-sky-600 ring-2 ring-sky-600/20 shadow-xs'
                          : 'bg-white border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {fam.imageUrl && (
                        <img
                          src={fam.imageUrl}
                          alt={fam.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 rounded-lg object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-extrabold text-slate-950">
                            {fam.name}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              fam.isRecommended ? 'text-emerald-700' : 'text-slate-600'
                            }`}
                          >
                            {fam.isRecommended ? 'Compatible' : 'Alternative'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-sky-800 mt-0.5">
                          {fam.tagline}
                        </p>
                        <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                          {fam.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detail & Options + Save */}
            {activeFamily && (
              <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-6 space-y-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                  <div className="flex items-start gap-4">
                    {activeFamily.imageUrl && (
                      <img
                        src={activeFamily.imageUrl}
                        alt={activeFamily.name}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 rounded-xl object-contain bg-slate-50 border border-slate-300 p-1.5 shrink-0"
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-slate-600">
                        Fiche technique configuration
                      </p>
                      <h3 className="text-2xl font-extrabold text-slate-950 mt-0.5">
                        {activeFamily.name} — Série {nozzleInfo.letter}
                      </h3>
                      <p className="text-xs font-medium text-slate-700 mt-1">
                        Seuil : {activeFamily.gateStyle}
                        {activeFamily.maxPressureBar > 0
                          ? ` · Pression pilotage max ${activeFamily.maxPressureBar} bar`
                          : ' · Sans énergie auxiliaire'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToModeler({
                          nozzleLetter: validNozzleFor3D,
                          drops: closestDrops,
                          energyKey,
                          materialName: material,
                        })
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <Box className="w-4 h-4" />
                      <span>Générer dans Modélisateur 3D</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800">
                    Points clés de la gamme
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {activeFamily.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Full XLSM Calculation & Technical Matrix */}
                <XlsmRecapSheet
                  rangeId={activeFamily.id}
                  material={material}
                  tipFamily={tipFamily ?? 'EASYTIP'}
                  viscosity={viscosity}
                  unitVolume={computedUnitVolume}
                  energyKey={energyKey}
                  regulationKey={regKey}
                />

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800">
                    Options techniques & métallurgie
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PRODUCT_OPTIONS.map((opt) => {
                      const active = selectedOptions.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleToggleOption(opt.id)}
                          className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-600 bg-sky-50/60'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {opt.label}
                            </span>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] ${
                                active
                                  ? 'bg-sky-600 border-sky-600 text-white'
                                  : 'border-slate-300'
                              }`}
                            >
                              {active ? '✓' : ''}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {opt.detail}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Nom du projet / moule pour sauvegarde..."
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrentStudy}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Enregistrer l’étude</span>
                  </button>
                </div>

                {saveNotice && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {saveNotice}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
