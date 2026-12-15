import { useMemo, useState } from 'react';
import { Compass, Layers, Ruler } from 'lucide-react';
import {
  ALL_MATERIALS,
  EASYTIP_MATERIALS,
  ENERGY_KEYS,
  REGULATION_KEYS,
  VISCOSITY_MAP,
} from '../data/interactiveProductData';
import {
  STEPFLOW_VARIANTS,
  evaluateClientAngle,
  lookupXlsmTechnicalSpec,
  type FlowDriverChoice,
  type StepflowVariant,
  type XlsmSpecLookup,
  type XlsmSystemCode,
} from '../data/hotrunnerXlsmMatrix';
import type { EnergyKey, RegulationKey, ViscosityLevel } from '../types/app';

interface XlsmRecapSheetProps {
  rangeId: string;
  material: string;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  viscosity: ViscosityLevel;
  unitVolume: number;
  energyKey: EnergyKey;
  regulationKey: RegulationKey;
}

function SpecRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 px-3 text-xs border-b border-slate-100 last:border-b-0">
      <span className="text-slate-600">{label}</span>
      <span
        className={`font-mono tabular-nums text-right ${
          highlight ? 'font-bold text-sky-700' : 'font-semibold text-slate-900'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function SpecMatrixGrid({
  spec,
  viscosity,
  colorexOverride,
  flowDriverOverride,
  transferNozzle,
}: {
  spec: XlsmSpecLookup;
  viscosity: ViscosityLevel;
  colorexOverride?: string;
  flowDriverOverride?: string;
  transferNozzle?: string;
}) {
  const recommendedFlow =
    viscosity === 'LOW' ? spec.flowRateLowCm3s : spec.flowRateHighCm3s;
  const maxShot = viscosity === 'LOW' ? spec.maxShotLowCm3 : spec.maxShotHighCm3;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Column A: Dimensions plaques & seuils */}
      <div className="border border-slate-200 rounded-xl bg-slate-50/50 overflow-hidden">
        <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
          Encombrement &amp; Cotes Plaques
        </div>
        <div className="bg-white">
          <SpecRow label="N° CutOut (Table XLSM)" value={spec.cutOutNumber} highlight />
          <SpecRow label="Classe / Type de buse" value={`Classe ${spec.nozzleClass} · Série ${spec.nozzleLetter}`} />
          <SpecRow label="Épaisseur distributeur" value={spec.manifoldThickness} />
          <SpecRow label="Logement distributeur" value={spec.manifoldHousing} />
          <SpecRow label="Épaisseur totale plateau" value={spec.totalPlateThickness} highlight />
          <SpecRow label="Épaisseur vérin" value={spec.cylinderThickness} />
          <SpecRow label="Entraxe min. entre 2 buses" value={spec.minCentreDistance} />
          <SpecRow label="Pression de pilotage" value={spec.pressure} />
          {transferNozzle && (
            <SpecRow label="Buse de transfert" value={transferNozzle} highlight />
          )}
        </div>
      </div>

      {/* Column B: Cotes buse, seuils & options */}
      <div className="border border-slate-200 rounded-xl bg-slate-50/50 overflow-hidden">
        <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
          Usinage Buse &amp; Seuils
        </div>
        <div className="bg-white">
          <SpecRow label="Ø Corps de buse (Choix)" value={spec.nozzleBodyDiam} />
          <SpecRow label="Ø Logement buse" value={spec.nozzleHousingDiam} />
          <SpecRow label="Ø Pointe buse" value={spec.nozzleTipDiam} />
          <SpecRow label="Ø Buses STD / Canal block" value={`${spec.nozzlesStdDiam} / ${spec.manifoldStdDiam} mm`} />
          <SpecRow label="Ø Seuils STD" value={`${spec.stdGatesDiam} mm`} />
          <SpecRow label="Ø Obturateur (Needle)" value={spec.needleDiam} />
          <SpecRow label="Sur-longueur pointe / obturateur" value={`${spec.nozzleTipOverlength} / ${spec.needleOverlength}`} />
          <SpecRow label="ND (Non-Émergent)" value={spec.ndNonEmerging} />
          <SpecRow label="COLOREX (Buse-Bloc)" value={colorexOverride ?? spec.colorexGates} />
          <SpecRow label="Flow Driver" value={flowDriverOverride ?? spec.flowDriverPossibility} />
          {spec.progressiveGate !== '-' && (
            <SpecRow label="Progressive Gate (Flow Driver)" value={spec.progressiveGate} highlight />
          )}
          <SpecRow
            label={`Débit max reco (${viscosity})`}
            value={`${recommendedFlow} · Max ${maxShot}`}
          />
        </div>
      </div>
    </div>
  );
}

export function XlsmRecapSheet({
  rangeId,
  material,
  tipFamily,
  viscosity,
  unitVolume,
  energyKey,
  regulationKey,
}: XlsmRecapSheetProps) {
  const [flowDriverWish, setFlowDriverWish] = useState<FlowDriverChoice>('NO');
  const [stepflowVariant, setStepflowVariant] = useState<StepflowVariant>('OPTIMAX');
  const [angleInput, setAngleInput] = useState<string>('45');

  // Lateral Nozzle second column (can use different material/volume or mirror straight)
  const [lateralVolStr, setLateralVolStr] = useState<string>(String(Math.round(unitVolume)));
  const [lateralSystem, setLateralSystem] = useState<'OPTIMAX' | 'MODULFLOW'>('OPTIMAX');

  // Bi-Material dual system state
  const [sys1Type, setSys1Type] = useState<'OPTIMAX' | 'MODULFLOW' | 'CANALFLOW'>('OPTIMAX');
  const [sys2Type, setSys2Type] = useState<'OPTIMAX' | 'MODULFLOW' | 'CANALFLOW'>('MODULFLOW');
  const [sys2Mat, setSys2Mat] = useState<string>('TPE');
  const [sys2VolStr, setSys2VolStr] = useState<string>('120');
  const [sys2Energy, setSys2Energy] = useState<EnergyKey>('hydraulic_lp');
  const [sys2Reg, setSys2Reg] = useState<RegulationKey>('multizone');
  const [sys2Fd, setSys2Fd] = useState<FlowDriverChoice>('NO');

  const transferNozzle = regulationKey === 'multizone' ? 'Ø57 mm' : 'Ø47 mm';

  // Primary spec for OPTIMAX, MODULFLOW, STEPFLOW, or Straight column
  const primarySystemCode: XlsmSystemCode =
    rangeId === 'modulflow'
      ? 'MODULFLOW'
      : rangeId === 'stepflow'
      ? stepflowVariant === 'MODULFLOW'
        ? 'MODULFLOW'
        : 'OPTIMAX'
      : rangeId === 'lateral-nozzle'
      ? lateralSystem
      : rangeId === 'bi-material'
      ? sys1Type
      : 'OPTIMAX';

  const primarySpec = useMemo(
    () =>
      lookupXlsmTechnicalSpec({
        systemCode: primarySystemCode,
        tipFamily,
        unitVolume,
        viscosity,
        energyKey,
        regulationKey,
        flowDriverWish,
        stepflowVariant: rangeId === 'stepflow' ? stepflowVariant : undefined,
        forceClassOne: rangeId === 'bi-material' && sys1Type !== 'MODULFLOW',
      }),
    [
      primarySystemCode,
      tipFamily,
      unitVolume,
      viscosity,
      energyKey,
      regulationKey,
      flowDriverWish,
      rangeId,
      stepflowVariant,
      sys1Type,
    ]
  );

  // Lateral Nozzle calculation
  const parsedLateralVol = parseFloat(lateralVolStr.replace(',', '.')) || unitVolume;
  const lateralSpec = useMemo(
    () =>
      lookupXlsmTechnicalSpec({
        systemCode: lateralSystem,
        tipFamily,
        unitVolume: parsedLateralVol,
        viscosity,
        energyKey,
        regulationKey,
        flowDriverWish,
        forceClassOne: true,
      }),
    [lateralSystem, tipFamily, parsedLateralVol, viscosity, energyKey, regulationKey, flowDriverWish]
  );

  const angleNumber = angleInput.trim() === '' ? null : parseFloat(angleInput.replace(',', '.'));
  const angleResult = evaluateClientAngle(angleNumber, tipFamily);

  // Bi-Material System 2 calculation
  const sys2Tip: 'EASYTIP' | 'TECHTIP' =
    sys2Type === 'CANALFLOW'
      ? 'TECHTIP'
      : (EASYTIP_MATERIALS as readonly string[]).includes(sys2Mat)
      ? 'EASYTIP'
      : 'TECHTIP';
  const sys2Viscosity: ViscosityLevel = VISCOSITY_MAP[sys2Mat] ?? 'LOW';
  const parsedSys2Vol = parseFloat(sys2VolStr.replace(',', '.')) || 0;

  const sys2Spec = useMemo(
    () =>
      lookupXlsmTechnicalSpec({
        systemCode: sys2Type,
        tipFamily: sys2Tip,
        unitVolume: parsedSys2Vol,
        viscosity: sys2Viscosity,
        energyKey: sys2Energy,
        regulationKey: sys2Reg,
        flowDriverWish: sys2Fd,
        forceClassOne: sys2Type !== 'MODULFLOW',
      }),
    [sys2Type, sys2Tip, parsedSys2Vol, sys2Viscosity, sys2Energy, sys2Reg, sys2Fd]
  );

  const parseMm = (txt: string) => {
    const m = txt.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  };

  const biMatMaxHousing = Math.max(
    parseMm(primarySpec.manifoldHousing),
    parseMm(sys2Spec.manifoldHousing)
  );
  const biMatMaxTotalPlate = Math.max(
    parseMm(primarySpec.totalPlateThickness),
    parseMm(sys2Spec.totalPlateThickness)
  );

  return (
    <div className="space-y-5 pt-3 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-sky-700" />
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Recap Data XLSM — Calculs Matrices HotRunner
          </h4>
        </div>

        {/* Flow Driver Wish selector (common to OPTIMAX / MODULFLOW / STEPFLOW / BI-MAT) */}
        {rangeId !== 'bi-material' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600 font-medium">Flow Driver souhaité :</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['NO', 'YES', 'NC'] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setFlowDriverWish(choice)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    flowDriverWish === choice
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {choice === 'YES' ? 'OUI (+10 mm)' : choice === 'NO' ? 'NON' : 'NC'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* STEPFLOW variant selector */}
      {rangeId === 'stepflow' && (
        <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200 space-y-2.5">
          <p className="text-xs font-bold text-slate-800">
            Variante de système STEPFLOW (Stack Mold)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STEPFLOW_VARIANTS.map((v) => {
              const active = stepflowVariant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setStepflowVariant(v.id)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border-sky-600 ring-1 ring-sky-600'
                      : 'bg-white/70 border-slate-200 hover:bg-white'
                  }`}
                >
                  <span className="block text-[11px] font-bold text-slate-900">
                    {v.id}
                  </span>
                  <span className="block text-[11px] font-mono text-sky-700 mt-0.5">
                    {v.id === 'MODULFLOW' && flowDriverWish === 'YES'
                      ? v.withFdThickness
                      : v.baseThickness}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LATERAL NOZZLE angle calculator + Straight vs Lateral */}
      {rangeId === 'lateral-nozzle' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 space-y-1.5">
              <label
                htmlFor="ln-angle"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-800"
              >
                <Compass className="w-4 h-4 text-sky-700" />
                <span>Calculateur Angle Client (°) · {tipFamily}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="ln-angle"
                  type="text"
                  inputMode="decimal"
                  value={angleInput}
                  onChange={(e) => setAngleInput(e.target.value)}
                  placeholder="Ex: 45"
                  className="w-28 px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                />
                <span className="text-xs text-slate-500">degrés</span>
              </div>
            </div>

            <div className="sm:col-span-4 space-y-1.5">
              <label className="block text-xs font-bold text-slate-800">
                Système porteur &amp; Vol. Latéral
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={lateralSystem}
                  onChange={(e) => setLateralSystem(e.target.value as 'OPTIMAX' | 'MODULFLOW')}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                >
                  <option value="OPTIMAX">OPTIMAX</option>
                  <option value="MODULFLOW">MODULFLOW</option>
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lateralVolStr}
                  onChange={(e) => setLateralVolStr(e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                />
                <span className="text-[11px] text-slate-500">cm³</span>
              </div>
            </div>

            <div className="sm:col-span-3 flex sm:justify-end">
              <div
                className={`px-3.5 py-2 rounded-lg border text-center w-full sm:w-auto ${
                  angleResult.tone === 'ok'
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : angleResult.tone === 'special'
                    ? 'bg-amber-600 border-amber-700 text-white'
                    : angleResult.tone === 'error'
                    ? 'bg-red-600 border-red-700 text-white'
                    : 'bg-slate-200 border-slate-300 text-slate-700'
                }`}
              >
                <span className="block text-[10px] uppercase opacity-85">
                  Proposition Calc
                </span>
                <span className="text-xs font-bold">{angleResult.proposition}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-900">
                  Buses Droites (Straight Nozzles)
                </h5>
                <span className="text-xs font-mono font-bold text-sky-700">
                  Série {primarySpec.nozzleLetter} (Cl.{primarySpec.nozzleClass})
                </span>
              </div>
              <SpecMatrixGrid
                spec={primarySpec}
                viscosity={viscosity}
                colorexOverride="NOT POSSIBLE"
                flowDriverOverride="ON NOZZLE B"
              />
            </div>

            <div className="border border-sky-200 rounded-xl p-4 space-y-3 bg-sky-50/25">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-900">
                  Buses Latérales (45° - 60° - 90°)
                </h5>
                <span className="text-xs font-mono font-bold text-sky-700">
                  Série {lateralSpec.nozzleLetter} (Cl.{lateralSpec.nozzleClass})
                </span>
              </div>
              <SpecMatrixGrid
                spec={lateralSpec}
                viscosity={viscosity}
                colorexOverride="NOT POSSIBLE"
                flowDriverOverride="ON NOZZLE B"
                transferNozzle={transferNozzle}
              />
            </div>
          </div>
        </div>
      )}

      {/* BI-MATERIAL dual configurator */}
      {rangeId === 'bi-material' && (
        <div className="space-y-4">
          {/* Combined envelope summary matching BiMaterial!T31 and T32 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-900 text-white">
              <p className="text-[11px] text-slate-400">Enveloppe Logement (T31)</p>
              <p className="text-xl font-bold font-mono tabular-nums text-sky-400 mt-0.5">
                {biMatMaxHousing > 0 ? `${biMatMaxHousing} mm` : '-'}
              </p>
              <p className="text-[11px] text-slate-400">MAX(Système 1, Système 2)</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 text-white">
              <p className="text-[11px] text-slate-400">Épaisseur Totale Plateau (T32)</p>
              <p className="text-xl font-bold font-mono tabular-nums text-orange-400 mt-0.5">
                {biMatMaxTotalPlate > 0 ? `${biMatMaxTotalPlate} mm` : '-'}
              </p>
              <p className="text-[11px] text-slate-400">MAX(Plateau 1, Plateau 2)</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500">Combinaison active</p>
              <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-sky-700" />
                <span>
                  {sys1Type} + {sys2Type}
                </span>
              </p>
              <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                {material} ({primarySpec.nozzleLetter}) / {sys2Mat} ({sys2Spec.nozzleLetter})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* System 1 */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-slate-900">Système 1</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {material} · {unitVolume.toFixed(1)} cm³
                  </span>
                </div>
                <select
                  value={sys1Type}
                  onChange={(e) =>
                    setSys1Type(e.target.value as 'OPTIMAX' | 'MODULFLOW' | 'CANALFLOW')
                  }
                  className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                >
                  <option value="OPTIMAX">OPTIMAX</option>
                  <option value="MODULFLOW">MODULFLOW</option>
                  <option value="CANALFLOW">CANALFLOW (Sans obt.)</option>
                </select>
              </div>
              <SpecMatrixGrid spec={primarySpec} viscosity={viscosity} />
            </div>

            {/* System 2 */}
            <div className="border border-sky-200 rounded-xl p-4 space-y-3 bg-sky-50/20">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-100">
                <span className="text-xs font-bold text-slate-900">Système 2</span>
                <select
                  value={sys2Type}
                  onChange={(e) =>
                    setSys2Type(e.target.value as 'OPTIMAX' | 'MODULFLOW' | 'CANALFLOW')
                  }
                  className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                >
                  <option value="OPTIMAX">OPTIMAX</option>
                  <option value="MODULFLOW">MODULFLOW</option>
                  <option value="CANALFLOW">CANALFLOW (Sans obt.)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Matière 2
                  </label>
                  <select
                    value={sys2Mat}
                    onChange={(e) => setSys2Mat(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    {ALL_MATERIALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Vol/pt (cm³)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={sys2VolStr}
                    onChange={(e) => setSys2VolStr(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Énergie 2
                  </label>
                  <select
                    value={sys2Type === 'CANALFLOW' ? 'no_energy' : sys2Energy}
                    disabled={sys2Type === 'CANALFLOW'}
                    onChange={(e) => setSys2Energy(e.target.value as EnergyKey)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  >
                    {ENERGY_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k === 'hydraulic_hp'
                          ? 'Hyd. HP'
                          : k === 'hydraulic_lp'
                          ? 'Hyd. BP'
                          : k === 'pneumatic'
                          ? 'Pneumatique'
                          : 'Sans énergie'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Régul. / FD
                  </label>
                  <div className="flex gap-1">
                    <select
                      value={sys2Reg}
                      onChange={(e) => setSys2Reg(e.target.value as RegulationKey)}
                      className="w-full px-1.5 py-1.5 text-[11px] border border-slate-300 rounded-md bg-white"
                    >
                      {REGULATION_KEYS.map((r) => (
                        <option key={r} value={r}>
                          {r === 'monozone' ? 'Mono' : 'Multi'}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sys2Fd}
                      onChange={(e) => setSys2Fd(e.target.value as FlowDriverChoice)}
                      className="px-1.5 py-1.5 text-[11px] border border-slate-300 rounded-md bg-white"
                    >
                      <option value="NO">FD:Non</option>
                      <option value="YES">FD:Oui</option>
                    </select>
                  </div>
                </div>
              </div>

              <SpecMatrixGrid
                spec={sys2Spec}
                viscosity={sys2Viscosity}
                colorexOverride={sys2Type === 'CANALFLOW' ? '-' : 'NOT POSSIBLE'}
                flowDriverOverride={sys2Type === 'CANALFLOW' ? '-' : 'ON NOZZLE B'}
                transferNozzle={sys2Reg === 'multizone' ? 'Ø57 mm' : 'Ø47 mm'}
              />
            </div>
          </div>
        </div>
      )}

      {/* Standard single-sheet render for OPTIMAX, MODULFLOW, STEPFLOW */}
      {rangeId !== 'lateral-nozzle' && rangeId !== 'bi-material' && (
        <SpecMatrixGrid
          spec={primarySpec}
          viscosity={viscosity}
          colorexOverride={
            rangeId === 'stepflow' ? 'Please contact rheological Department' : undefined
          }
          transferNozzle={rangeId === 'stepflow' ? transferNozzle : undefined}
        />
      )}
    </div>
  );
}
