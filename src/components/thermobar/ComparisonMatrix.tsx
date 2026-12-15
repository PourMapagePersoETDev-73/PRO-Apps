import { useState } from 'react';
import { KEY_PRESSURES, KEY_TEMPERATURES, type MaterialSpec } from '../../data/thermobarMaterials';
import { type CalcModel, evaluatePressureResistance } from '../../utils/pressureCalc';

interface ComparisonMatrixProps {
  materials: MaterialSpec[];
  selectedMaterialId: string;
  onSelectMaterial: (id: string) => void;
  innerDiameterMm: number;
  wallThicknessMm: number;
  safetyFactor: number;
  model: CalcModel;
  activePressureBar: number;
}

type MatrixMetric = 'pmax' | 'emin' | 'sreal';

export function ComparisonMatrix({
  materials,
  selectedMaterialId,
  onSelectMaterial,
  innerDiameterMm,
  wallThicknessMm,
  safetyFactor,
  model,
  activePressureBar,
}: ComparisonMatrixProps) {
  const [targetPressure, setTargetPressure] = useState<number>(
    KEY_PRESSURES.includes(activePressureBar as 800 | 1000 | 1200) ? activePressureBar : 1000
  );
  const [metric, setMetric] = useState<MatrixMetric>('pmax');

  return (
    <section id="comparatif" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Matrice comparative multi-matières (250 °C · 300 °C · 320 °C)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            Comparaison directe pour Dᵢ = {innerDiameterMm} mm, paroi e = {wallThicknessMm} mm (S = {safetyFactor}). Cliquez sur une ligne pour la charger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {KEY_PRESSURES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTargetPressure(p)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  targetPressure === p
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {p} bar
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {(
              [
                { id: 'pmax', label: 'P_max admissible' },
                { id: 'emin', label: 'Épaisseur min e_min' },
                { id: 'sreal', label: 'Sécurité S_réel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  metric === opt.id
                    ? 'bg-white text-blue-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
              <th className="py-3 px-4">Matière</th>
              <th className="py-3 px-3">Temp. fusion</th>
              <th className="py-3 px-3">Plage utilisation</th>
              <th className="py-3 px-3 text-right">Rp0,2 (20°C)</th>
              {KEY_TEMPERATURES.map((t) => (
                <th key={t} className="py-3 px-3 text-right">
                  {t} °C
                </th>
              ))}
              <th className="py-3 px-4 text-right">Statut @ {targetPressure} bar / 300°C</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {materials.map((mat) => {
              const isSelected = mat.id === selectedMaterialId;
              const evals = KEY_TEMPERATURES.map((t) =>
                evaluatePressureResistance({
                  material: mat,
                  pressureBar: targetPressure,
                  tempC: t,
                  innerDiameterMm,
                  wallThicknessMm,
                  safetyFactor,
                  model,
                })
              );
              const eval300 = evals[1]; // 300 °C
              const outOfServiceAt300 = 300 > mat.maxServiceTempC;

              return (
                <tr
                  key={mat.id}
                  onClick={() => onSelectMaterial(mat.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: mat.color }}
                      />
                      <div>
                        <p className="font-bold text-slate-950">{mat.shortName}</p>
                        <p className="text-[11px] text-slate-500">{mat.family}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700">
                    {mat.meltingRangeLabel}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700">
                    {mat.serviceRangeLabel}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                    {mat.curve[0]?.rp02} MPa
                  </td>
                  {evals.map((ev, idx) => {
                    const isOk = ev.pMaxBar >= targetPressure && !ev.isPhysicalImpossible;
                    return (
                      <td key={KEY_TEMPERATURES[idx]} className="py-3 px-3 text-right font-mono tabular-nums">
                        {metric === 'pmax' && (
                          <div>
                            <span className={`font-bold ${isOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {ev.pMaxBar.toFixed(0)} bar
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              Rp0,2 = {ev.rp02AtTemp.toFixed(0)} MPa
                            </span>
                          </div>
                        )}
                        {metric === 'emin' && (
                          <div>
                            <span className={`font-bold ${isOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {ev.eMinMm !== null ? `${ev.eMinMm.toFixed(2)} mm` : 'Impossible'}
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              Rp0,2 = {ev.rp02AtTemp.toFixed(0)} MPa
                            </span>
                          </div>
                        )}
                        {metric === 'sreal' && (
                          <div>
                            <span
                              className={`font-bold ${
                                ev.actualSafetyFactor >= safetyFactor ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {ev.actualSafetyFactor.toFixed(2)}
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              σ_éq = {ev.maxInnerStressMPa.toFixed(0)} MPa
                            </span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {eval300.isPhysicalImpossible ? (
                      <span className="text-rose-700 font-bold">
                        ✖ Plafond {eval300.pAsymptoteBar.toFixed(0)} bar
                      </span>
                    ) : eval300.pMaxBar >= targetPressure ? (
                      <span className={outOfServiceAt300 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                        {outOfServiceAt300 ? '▲ Hors plage T°' : `● OK (e_min ${eval300.eMinMm?.toFixed(1)} mm)`}
                      </span>
                    ) : (
                      <span className="text-amber-800 font-bold">
                        ▲ e_min {eval300.eMinMm?.toFixed(1)} mm
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
