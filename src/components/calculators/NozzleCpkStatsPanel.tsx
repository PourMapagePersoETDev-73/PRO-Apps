import { useMemo, useState } from 'react';
import {
  HISTORICAL_PARC_DEMAND,
  PHOTOS_SPACING_TIERS,
  REPEATABILITY_SERIES,
  type ParcHorizonSummary,
} from '../../data/nozzleHeatingBenchData';
import {
  computeNozzleCpkMetrics,
  computeParcCpkComparison,
  getToleranceDeltaC,
  type BenchSimResult,
  type SupplierType,
  type ToleranceProfileId,
} from '../../utils/nozzleHeatingSolver';
import { classifyCpCpkScenario, CpkGaugeSvg } from '../QualityIndicatorsPanel';

interface NozzleCpkStatsPanelProps {
  simResult: BenchSimResult;
  setpointC: number;
  toleranceProfile: ToleranceProfileId;
  supplier: SupplierType;
  plasticFlowEnabled: boolean;
  excessTape3M: boolean;
  bagueThermalBridge: boolean;
  protectiveTube: boolean;
  onApplyRulePolicy: (policy: 'strict_40_60_80' | 'direction_final' | 'technical_max' | 'legacy_std') => void;
}

export function NozzleCpkStatsPanel({
  simResult,
  setpointC,
  toleranceProfile,
  supplier,
  plasticFlowEnabled,
  excessTape3M,
  bagueThermalBridge,
  protectiveTube,
  onApplyRulePolicy,
}: NozzleCpkStatsPanelProps) {
  const [parcHorizon, setParcHorizon] = useState<ParcHorizonSummary['id']>('10y');
  const [evalFlowing, setEvalFlowing] = useState<boolean>(plasticFlowEnabled);

  const tolDelta = getToleranceDeltaC(toleranceProfile);

  const currentCpk = useMemo(
    () =>
      computeNozzleCpkMetrics(simResult, setpointC, tolDelta, supplier, {
        excessTape3M,
        bagueThermalBridge,
        protectiveTube,
      }),
    [simResult, setpointC, tolDelta, supplier, excessTape3M, bagueThermalBridge, protectiveTube]
  );

  const policyMatrix = useMemo(
    () => computeParcCpkComparison(parcHorizon, setpointC, tolDelta, supplier, evalFlowing),
    [parcHorizon, setpointC, tolDelta, supplier, evalFlowing]
  );

  const selectedParc = useMemo(
    () => HISTORICAL_PARC_DEMAND.find((p) => p.id === parcHorizon) ?? HISTORICAL_PARC_DEMAND[2],
    [parcHorizon]
  );

  // Bell curve SVG dimensions
  const w = 780;
  const h = 230;
  const pl = 44;
  const pr = 22;
  const pt = 22;
  const pb = 34;
  const pw = w - pl - pr;
  const ph = h - pt - pb;

  const tLo = setpointC - 55;
  const tHi = setpointC + 65;
  const maxDens = Math.max(0.01, ...currentCpk.bellCurve.map((p) => p.density));
  const sx = (t: number) => pl + ((t - tLo) / (tHi - tLo)) * pw;
  const sy = (d: number) => pt + (1 - d / (maxDens * 1.15)) * ph;

  const bellPath = currentCpk.bellCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.tempC).toFixed(1)} ${sy(p.density).toFixed(1)}`)
    .join(' ');
  const bellAreaPath =
    bellPath +
    ` L ${sx(currentCpk.bellCurve[currentCpk.bellCurve.length - 1]?.tempC ?? tHi).toFixed(1)} ${(pt + ph).toFixed(1)}` +
    ` L ${sx(currentCpk.bellCurve[0]?.tempC ?? tLo).toFixed(1)} ${(pt + ph).toFixed(1)} Z`;

  const formatCpkBadge = (val: number) => {
    if (val >= 1.33) return 'text-emerald-700 font-extrabold';
    if (val >= 1.0) return 'text-amber-700 font-extrabold';
    return 'text-red-700 font-extrabold';
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip: Current Bench Capability */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-950">
              Capabilité Statistique C_p / C_pk &amp; Dispersion Réelle (135 essais HotRunner)
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Croisement de la variance spatiale 1D sur la buse actuelle (<span className="font-mono">L_CB = {simResult.bodyLengthMm.toFixed(1)} mm</span>),
              de la répétabilité empirique Zoppas/Acim mesurée sur les essais répétés (<span className="font-mono">54–57</span> &amp; <span className="font-mono">59–62</span> : <span className="font-mono">σ_répét ≈ 3,9–4,3 °C</span>)
              et de la pondération historique du parc sur 1, 4 et 10 ans.
            </p>
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <span className="text-[11px] font-bold text-slate-500 block">Verdict Statistique Actif</span>
            <span className={`text-sm ${formatCpkBadge(currentCpk.cpk)}`}>
              {currentCpk.capabilityStatus}
            </span>
          </div>
        </div>

        {/* Visual Cpk Gauge + Active Cp vs Cpk Diagnostic */}
        {(() => {
          const activeSc = classifyCpCpkScenario(currentCpk.cp, currentCpk.cpk);
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="md:col-span-4">
                <CpkGaugeSvg cpk={currentCpk.cpk} />
              </div>
              <div className="md:col-span-8 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-1 rounded text-[11px] font-extrabold text-white ${activeSc.badgeBg}`}>
                    {activeSc.title}
                  </span>
                  <span className="font-mono font-bold text-slate-700">
                    Cp = {currentCpk.cp.toFixed(2).replace('.', ',')} · Cpk = {currentCpk.cpk.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <p className="text-slate-800 leading-relaxed">
                  <strong>Diagnostic :</strong> {activeSc.interpretation}
                </p>
                <p className="text-slate-800">
                  <strong>Action recommandée :</strong>{' '}
                  <span className={`font-extrabold ${activeSc.textColor}`}>{activeSc.action}</span>
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="p-2 bg-white border border-slate-200 rounded-lg">
                    <span className="font-mono font-extrabold text-emerald-700 block">1,33</span>
                    <span className="text-[10px] text-slate-600">Seuil industrie</span>
                  </div>
                  <div className="p-2 bg-white border border-slate-200 rounded-lg">
                    <span className="font-mono font-extrabold text-sky-800 block">1,67</span>
                    <span className="text-[10px] text-slate-600">Auto / Bon</span>
                  </div>
                  <div className="p-2 bg-white border border-slate-200 rounded-lg">
                    <span className="font-mono font-extrabold text-indigo-800 block">2,00</span>
                    <span className="text-[10px] text-slate-600">Classe mondiale</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">C_pk Uniformité Axiale</p>
            <p className={`text-2xl font-mono tabular-nums mt-1 ${formatCpkBadge(currentCpk.cpk)}`}>
              {currentCpk.cpk.toFixed(2)}
            </p>
            <p className="text-[11px] font-mono text-slate-600 tabular-nums">
              C_p = {currentCpk.cp.toFixed(2)} · σ_tot = {currentCpk.sigmaTotalC.toFixed(1)} °C
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">C_pk Banc Sec vs Flux</p>
            <p className="text-lg font-extrabold font-mono tabular-nums text-slate-950 mt-1">
              {currentCpk.cpkDryBench.toFixed(2)} →{' '}
              <span className="text-emerald-700">{currentCpk.cpkFlowing.toFixed(2)}</span>
            </p>
            <p className="text-[11px] text-slate-600">
              Advection matière : +{(currentCpk.cpkFlowing - currentCpk.cpkDryBench).toFixed(2)} C_pk
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">C_pk Pic Interne (PIC)</p>
            <p className={`text-2xl font-mono tabular-nums mt-1 ${formatCpkBadge(currentCpk.cpkPic)}`}>
              {currentCpk.cpkPic.toFixed(2)}
            </p>
            <p className="text-[11px] font-mono text-slate-600 tabular-nums">
              PIC {currentCpk.estimatedPicC} °C / max {setpointC + 25} °C
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">C_pk Montée 250 °C</p>
            <p className={`text-2xl font-mono tabular-nums mt-1 ${formatCpkBadge(currentCpk.cpkHeatup)}`}>
              {currentCpk.cpkHeatup.toFixed(2)}
            </p>
            <p className="text-[11px] font-mono text-slate-600 tabular-nums">
              {simResult.heatUpTimeMin} min / USL 15,5 min
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">Taux Hors-Tolérance</p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-slate-950 mt-1">
              {currentCpk.outOfSpecPct.toFixed(1)} %
            </p>
            <p className="text-[11px] font-mono text-slate-600 tabular-nums">
              {currentCpk.ppmOutOfSpec.toLocaleString('fr-FR')} PPM
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] font-bold text-slate-500">Répétabilité Empirique</p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-sky-800 mt-1">
              σ = {currentCpk.sigmaRepeatC.toFixed(1)} °C
            </p>
            <p className="text-[11px] font-mono text-slate-600 tabular-nums">
              Spatial {currentCpk.sigmaSpatialC.toFixed(1)}° · Mont. {currentCpk.sigmaMountC.toFixed(1)}°
            </p>
          </div>
        </div>

        {/* Bell curve SVG vs LSL / USL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-2">
          <div className="lg:col-span-8 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-900">
                Distribution Thermique Globale (μ = {currentCpk.meanTempC} °C, σ_tot = {currentCpk.sigmaTotalC} °C) vs Tolérances [{currentCpk.lslC} ; {currentCpk.uslC} °C]
              </span>
              <span className="font-mono text-slate-500">LSL = {currentCpk.lslC}° · USL = {currentCpk.uslC}°</span>
            </div>
            <div className="w-full overflow-x-auto border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[540px] h-auto">
                {/* Green tolerance window */}
                <rect
                  x={sx(currentCpk.lslC)}
                  y={pt}
                  width={Math.max(2, sx(currentCpk.uslC) - sx(currentCpk.lslC))}
                  height={ph}
                  fill="#10B981"
                  fillOpacity={0.11}
                />
                {/* X grid */}
                {[-40, -20, -15, 0, 15, 20, 40].map((d) => {
                  const tv = setpointC + d;
                  const px = sx(tv);
                  const isSpec = tv === currentCpk.lslC || tv === currentCpk.uslC;
                  return (
                    <g key={`cpk-tick-${d}`}>
                      <line
                        x1={px}
                        y1={pt}
                        x2={px}
                        y2={pt + ph}
                        stroke={isSpec ? '#DC2626' : d === 0 ? '#0F172A' : '#E2E8F0'}
                        strokeDasharray={isSpec ? '5 3' : d === 0 ? '2 2' : undefined}
                        strokeWidth={isSpec ? 1.6 : 1}
                      />
                      <text
                        x={px}
                        y={h - 10}
                        textAnchor="middle"
                        fill={isSpec ? '#B91C1C' : '#64748B'}
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight={isSpec ? '700' : '400'}
                      >
                        {tv}°
                      </text>
                    </g>
                  );
                })}
                {/* Bell area & stroke */}
                <path d={bellAreaPath} fill="#0284C7" fillOpacity={0.18} />
                <path d={bellPath} fill="none" stroke="#0284C7" strokeWidth={2.5} />
                {/* Mean & PIC marker */}
                <line
                  x1={sx(currentCpk.meanTempC)}
                  y1={pt}
                  x2={sx(currentCpk.meanTempC)}
                  y2={pt + ph}
                  stroke="#0284C7"
                  strokeWidth={1.8}
                />
                {currentCpk.estimatedPicC <= tHi && (
                  <g>
                    <line
                      x1={sx(currentCpk.estimatedPicC)}
                      y1={pt + 16}
                      x2={sx(currentCpk.estimatedPicC)}
                      y2={pt + ph}
                      stroke="#EA580C"
                      strokeWidth={1.8}
                      strokeDasharray="3 2"
                    />
                    <text
                      x={sx(currentCpk.estimatedPicC)}
                      y={pt + 12}
                      textAnchor="middle"
                      fill="#C2410C"
                      fontSize="9.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      PIC {currentCpk.estimatedPicC}°
                    </text>
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Variance breakdown */}
          <div className="lg:col-span-4 space-y-2.5 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <h3 className="font-extrabold text-slate-950">Décomposition de la Variance (ANOVA)</h3>
            {[
              {
                label: 'Hétérogénéité axiale (gaps / embout)',
                val: currentCpk.sigmaSpatialC,
                pct: Math.round((Math.pow(currentCpk.sigmaSpatialC, 2) / Math.pow(currentCpk.sigmaTotalC, 2)) * 100),
                color: 'bg-sky-600',
              },
              {
                label: 'Répétabilité intrinsèque colliers (54–62)',
                val: currentCpk.sigmaRepeatC,
                pct: Math.round((Math.pow(currentCpk.sigmaRepeatC, 2) / Math.pow(currentCpk.sigmaTotalC, 2)) * 100),
                color: 'bg-amber-600',
              },
              {
                label: 'Montage / Bague DI / Scotch 3M',
                val: currentCpk.sigmaMountC,
                pct: Math.round((Math.pow(currentCpk.sigmaMountC, 2) / Math.pow(currentCpk.sigmaTotalC, 2)) * 100),
                color: 'bg-slate-600',
              },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between font-mono tabular-nums text-[11px]">
                  <span className="font-sans font-semibold text-slate-700">{item.label}</span>
                  <span className="font-bold text-slate-900">
                    σ={item.val.toFixed(1)}° ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color}`} style={{ width: `${Math.min(100, item.pct)}%` }} />
                </div>
              </div>
            ))}
            <p className="text-[11px] text-slate-600 pt-1 leading-relaxed">
              Avec ±20 °C, même un profil spatial parfaitement plat (σ_spatial=0) plafonne à{' '}
              <strong className="font-mono">C_pk ≈ 1,62</strong> à cause de σ_répét = {currentCpk.sigmaRepeatC} °C.
              En tolérance stricte ±15 °C (PA66), la marge tombe sous <strong className="font-mono">1,10</strong> : d’où la règle resserrée <span className="font-mono">40–60 / 60–80</span> de <span className="font-mono">Photos.pdf</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Comparative Policy Matrix weighted by Parc 1y / 4y / 10y */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-950">
              Comparatif C_pk par Stratégie d’Espacement &amp; Pondération Parc Historique (ResumeCB)
            </h2>
            <p className="text-xs text-slate-600">
              Pondération réelle sur les volumes multi-zones de <span className="font-mono">ResumeCB_629eb6d5.pdf</span> ({selectedParc.label}, longueur moyenne <span className="font-mono">{selectedParc.avgLengthMm} mm</span>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-300 rounded-lg">
              {HISTORICAL_PARC_DEMAND.map((hItem) => (
                <button
                  key={hItem.id}
                  type="button"
                  onClick={() => setParcHorizon(hItem.id)}
                  className={`px-3 py-1 text-xs font-bold rounded-md whitespace-nowrap cursor-pointer ${
                    parcHorizon === hItem.id
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {hItem.id === '1y' ? '1 an (2 358)' : hItem.id === '4y' ? '4 ans (5 163)' : '10 ans (5 834)'}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={evalFlowing}
                onChange={() => setEvalFlowing((v) => !v)}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span>Flux plastique actif</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3">Règle / Politique d’espacement</th>
                <th className="py-2.5 px-3 text-right">Z156</th>
                <th className="py-2.5 px-3 text-right">Z260</th>
                <th className="py-2.5 px-3 text-right">Z520</th>
                <th className="py-2.5 px-3 text-right">Z832</th>
                <th className="py-2.5 px-3 text-right">C_pk Parc Pondéré</th>
                <th className="py-2.5 px-3 text-right">C_pk PIC</th>
                <th className="py-2.5 px-3 text-right">Chauffe moy.</th>
                <th className="py-2.5 px-3 text-right">PPM Hors-Spec</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {policyMatrix.map((row) => (
                <tr key={row.policyId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">
                    {row.policyId !== 'monozone' ? (
                      <button
                        type="button"
                        onClick={() => onApplyRulePolicy(row.policyId as 'strict_40_60_80' | 'direction_final' | 'technical_max' | 'legacy_std')}
                        className="text-left hover:text-sky-700 hover:underline cursor-pointer"
                      >
                        {row.label}
                      </button>
                    ) : (
                      row.label
                    )}
                  </td>
                  <td className={`py-2.5 px-3 text-right ${formatCpkBadge(row.cpkZ156)}`}>{row.cpkZ156.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right ${formatCpkBadge(row.cpkZ260)}`}>{row.cpkZ260.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right ${formatCpkBadge(row.cpkZ520)}`}>{row.cpkZ520.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right ${formatCpkBadge(row.cpkZ832)}`}>{row.cpkZ832.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right bg-slate-50 ${formatCpkBadge(row.weightedCpk)}`}>
                    {row.weightedCpk.toFixed(2)}
                  </td>
                  <td className={`py-2.5 px-3 text-right ${formatCpkBadge(row.picRiskCpk)}`}>{row.picRiskCpk.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right text-slate-700">{row.avgHeatupMin.toFixed(1)} min</td>
                  <td className="py-2.5 px-3 text-right text-slate-700">{row.weightedPpm.toLocaleString('fr-FR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 2 CAD Spacing tiers from Photos.pdf */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {PHOTOS_SPACING_TIERS.map((tier) => (
            <div key={tier.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="font-extrabold text-slate-950">{tier.name}</p>
                <button
                  type="button"
                  onClick={() => onApplyRulePolicy(tier.id)}
                  className="text-[11px] font-bold text-sky-800 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Appliquer sur le banc →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-slate-700 pt-1">
                <span>1 seul collier : <strong>{tier.singleCollarToDiMm}</strong></span>
                <span>Tête → CC2 : <strong>{tier.headToNextMm}</strong></span>
                <span>Entre 2 colliers : <strong>{tier.betweenBandsMm}</strong></span>
                <span>Dernier → DI : <strong>{tier.lastBandToDiMm}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Empirical Repeatability & DoE Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-4 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-950">
            Répétabilité Empirique Mesurée (Essais 1–5 &amp; 54–62)
          </h3>
          <div className="space-y-3">
            {REPEATABILITY_SERIES.map((rep) => (
              <div key={rep.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{rep.label}</span>
                  <span className="font-mono font-extrabold text-sky-800 tabular-nums">
                    μ={rep.meanC.toFixed(1)} °C · σ={rep.stdDevC.toFixed(2)} °C
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                  Valeurs [{rep.trials.join(', ')}] : <strong>{rep.valuesC.join(' · ')} °C</strong> (étendue {rep.rangeC} °C · montée {rep.warmupRangeMin})
                </div>
                <p className="text-[11px] text-slate-600">{rep.insight}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-4 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-950">
            Audit Nombre d’Essais : 135 Essais Réalisés vs Plan d’Expériences (DoE) Optimisé
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            La campagne réelle a totalisé <strong>135 essais</strong> (Acte 1 : 52 exploratoires + Acte 2 : 75 factoriels sur Z520/Z832 + 7 Techtip), dont une redondance forte sur la matrice Z520 (`H_tête × H_corps × Espacement × Position THC`).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                  <th className="py-2 px-2.5">Phase</th>
                  <th className="py-2 px-2.5 text-right">Réalisés</th>
                  <th className="py-2 px-2.5 text-right">DoE Taguchi/RSM</th>
                  <th className="py-2 px-2.5">Apport décisif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="py-2 px-2.5 font-sans font-semibold">Z156 Tête + Répétabilité</td>
                  <td className="py-2 px-2.5 text-right">17</td>
                  <td className="py-2 px-2.5 text-right text-emerald-700 font-bold">8</td>
                  <td className="py-2 px-2.5 font-sans text-slate-600">Condamne CC90 tête (307 °C), mesure σ=4,0 °C</td>
                </tr>
                <tr>
                  <td className="py-2 px-2.5 font-sans font-semibold">Z260 + Monozone</td>
                  <td className="py-2 px-2.5 text-right">11</td>
                  <td className="py-2 px-2.5 text-right text-emerald-700 font-bold">4</td>
                  <td className="py-2 px-2.5 font-sans text-slate-600">Valide Z260 CC50+50 et limite spirale</td>
                </tr>
                <tr>
                  <td className="py-2 px-2.5 font-sans font-semibold">Z520 DoE complet (THC/Gap)</td>
                  <td className="py-2 px-2.5 text-right">66</td>
                  <td className="py-2 px-2.5 text-right text-emerald-700 font-bold">14</td>
                  <td className="py-2 px-2.5 font-sans text-slate-600">Révèle PIC 336 °C (Xhaut) &amp; écart max 140–160 mm</td>
                </tr>
                <tr>
                  <td className="py-2 px-2.5 font-sans font-semibold">Z832 + Techtip (3 zones)</td>
                  <td className="py-2 px-2.5 text-right">41</td>
                  <td className="py-2 px-2.5 text-right text-emerald-700 font-bold">8</td>
                  <td className="py-2 px-2.5 font-sans text-slate-600">Prouve 3 zones &gt;591,5 mm + règle 80/100/100</td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-2 px-2.5 font-sans">TOTAL CAMPAGNE</td>
                  <td className="py-2 px-2.5 text-right">135</td>
                  <td className="py-2 px-2.5 text-right text-emerald-700">34 (-75 %)</td>
                  <td className="py-2 px-2.5 font-sans text-slate-800">34 essais suffisent avec modèle 1D + 4 répétitions</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
