import { useEffect, useState } from 'react';
import { ArrowRight, Flame, Layers, X } from 'lucide-react';
import {
  NOZZLE_ENVELOPE_SPECS,
  PRODUCT_OPTIONS,
  RUNFLOW_NOZZLE_SPECS,
  RUNFLOW_TIP_TECHS,
  type ProductFamilySpec,
} from '../data/interactiveProductData';
import { HotRunnerLogo } from './HotRunnerLogo';

interface GammeDetailModalProps {
  family: ProductFamilySpec | null;
  onClose: () => void;
  onOpenInteractiveProduct: () => void;
  onSendPlateToDilatation: (lengthMm: number, label: string) => void;
}

export function GammeDetailModal({
  family,
  onClose,
  onOpenInteractiveProduct,
  onSendPlateToDilatation,
}: GammeDetailModalProps) {
  const [variantIdx, setVariantIdx] = useState(0);
  const [withFlowDriver, setWithFlowDriver] = useState(false);
  const [viewMode, setViewMode] = useState<'realistic' | 'cad'>('realistic');

  useEffect(() => {
    setVariantIdx(0);
    setWithFlowDriver(false);
    setViewMode('realistic');
  }, [family?.id]);

  if (!family) return null;

  const activeVariant = family.plateVariants[variantIdx] ?? family.plateVariants[0];
  const supportsFdOnVariant = Boolean(activeVariant.totalPlateFdMm && activeVariant.cylinderFdMm);
  const activeTotalMm =
    withFlowDriver && activeVariant.totalPlateFdMm
      ? activeVariant.totalPlateFdMm
      : activeVariant.totalPlateMm;
  const activeCylinderMm =
    withFlowDriver && activeVariant.cylinderFdMm
      ? activeVariant.cylinderFdMm
      : activeVariant.cylinderMm;

  const compatibleNozzles = NOZZLE_ENVELOPE_SPECS.filter((n) =>
    family.supportedNozzles.includes(n.letter)
  );

  // Proportional bar ratios for mold plate stack-up visual
  const maxRefMm = Math.max(activeTotalMm, activeVariant.housingMm + activeCylinderMm, 1);
  const cylinderPct = Math.round((activeCylinderMm / maxRefMm) * 100);
  const housingPct = Math.round((activeVariant.housingMm / maxRefMm) * 100);
  const manifoldPct = Math.round((activeVariant.manifoldMm / maxRefMm) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gamme-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-300 rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent + Header */}
        <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: family.accentColor }} />
        <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-sky-400">
              Fiche technique intégration moule · {family.tagline}
            </p>
            <h2
              id="gamme-detail-title"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate"
            >
              {family.name} — Plaques, Épaisseurs &amp; Options
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center bg-white rounded-md px-2 py-1">
              <HotRunnerLogo size="md" />
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fiche"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 bg-[#F4F7FB]">
          {/* Top 2-Column Overview: Realistic / CAD Render + Plate Stack Configurator */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Visual Preview (Realistic Studio vs CAD Plan) */}
            <div className="lg:col-span-5 bg-[#07111F] border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">
                  {viewMode === 'realistic' ? 'Rendu industriel réaliste' : 'Plan CAO HotRunner'}
                </span>
                {family.imageUrl && (
                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-md border border-slate-700">
                    <button
                      type="button"
                      onClick={() => setViewMode('realistic')}
                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        viewMode === 'realistic'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Réaliste
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('cad')}
                      className={`px-2 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        viewMode === 'cad'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Plan CAO
                    </button>
                  </div>
                )}
              </div>

              <div
                className={`flex-1 flex items-center justify-center min-h-[220px] ${
                  viewMode === 'cad' ? 'bg-white p-4' : 'bg-[#07111F]'
                }`}
              >
                <img
                  src={viewMode === 'realistic' ? family.realisticImageUrl : family.imageUrl}
                  alt={`${family.name} HotRunner`}
                  referrerPolicy="no-referrer"
                  className={
                    viewMode === 'realistic'
                      ? 'w-full h-full max-h-[250px] object-cover'
                      : 'max-h-[210px] w-auto object-contain'
                  }
                />
              </div>

              <div className="px-4 py-3 bg-[#0B192C] border-t border-slate-800 text-xs text-slate-200 leading-relaxed">
                {family.description}
              </div>
            </div>

            {/* Right: Plate Stack-Up & Thickness Configurator */}
            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-700" />
                    <span>Empilage plaques &amp; encombrements moule (mm)</span>
                  </h3>

                  {supportsFdOnVariant && (
                    <button
                      type="button"
                      onClick={() => setWithFlowDriver((v) => !v)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        withFlowDriver
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {withFlowDriver ? 'Flow Driver actif (+10 mm)' : '+ Option Flow Driver (+10 mm)'}
                    </button>
                  )}
                </div>

                {/* Variant Selector Buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {family.plateVariants.map((variant, idx) => {
                    const active = idx === variantIdx;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setVariantIdx(idx)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0B192C] text-white border-[#0B192C]'
                            : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {variant.label}
                      </button>
                    );
                  })}
                </div>

                {/* Key Plate Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="bg-[#0B192C] text-white rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-sky-300">Épaisseur totale</p>
                    <p className="text-xl font-extrabold font-mono tabular-nums mt-0.5">
                      {activeTotalMm} mm
                    </p>
                  </div>
                  <div className="bg-slate-100 border border-slate-300 rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-slate-600">Bloc chaud (Manifold)</p>
                    <p className="text-xl font-extrabold text-slate-950 font-mono tabular-nums mt-0.5">
                      {activeVariant.manifoldMm} mm
                    </p>
                  </div>
                  <div className="bg-slate-100 border border-slate-300 rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-slate-600">Logement (Housing)</p>
                    <p className="text-xl font-extrabold text-slate-950 font-mono tabular-nums mt-0.5">
                      {activeVariant.housingMm} mm
                    </p>
                  </div>
                  <div className="bg-slate-100 border border-slate-300 rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-slate-600">Épaisseur vérin</p>
                    <p className="text-xl font-extrabold text-slate-950 font-mono tabular-nums mt-0.5">
                      {activeCylinderMm} mm
                    </p>
                  </div>
                </div>

                {/* Visual Plate Stack-Up Diagram */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span>Schéma proportionnel des hauteurs de plaques</span>
                    <span className="font-mono tabular-nums">
                      Entraxe min : {activeVariant.minPitchMm} · Pression : {activeVariant.pressureBar}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-700 font-semibold shrink-0">
                        Total plaques moule
                      </span>
                      <div className="flex-1 bg-slate-200 rounded h-5 overflow-hidden">
                        <div
                          className="h-full bg-[#0B192C] text-white text-[11px] font-mono font-bold px-2 flex items-center justify-end"
                          style={{ width: '100%' }}
                        >
                          {activeTotalMm} mm
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-700 font-semibold shrink-0">
                        Vérin d’obturation
                      </span>
                      <div className="flex-1 bg-slate-200 rounded h-5 overflow-hidden">
                        <div
                          className="h-full bg-sky-700 text-white text-[11px] font-mono font-bold px-2 flex items-center justify-end"
                          style={{ width: `${Math.min(100, Math.max(22, cylinderPct))}%` }}
                        >
                          {activeCylinderMm} mm
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-700 font-semibold shrink-0">
                        Logement (Housing)
                      </span>
                      <div className="flex-1 bg-slate-200 rounded h-5 overflow-hidden">
                        <div
                          className="h-full bg-amber-600 text-white text-[11px] font-mono font-bold px-2 flex items-center justify-end"
                          style={{ width: `${Math.min(100, Math.max(22, housingPct))}%` }}
                        >
                          {activeVariant.housingMm} mm
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-700 font-semibold shrink-0">
                        Bloc chaud (Manifold)
                      </span>
                      <div className="flex-1 bg-slate-200 rounded h-5 overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 text-white text-[11px] font-mono font-bold px-2 flex items-center justify-end"
                          style={{ width: `${Math.min(100, Math.max(22, manifoldPct))}%` }}
                        >
                          {activeVariant.manifoldMm} mm
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <span className="text-xs font-medium text-slate-600">
                  Classe {activeVariant.nozzleClass} · {activeVariant.energyLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSendPlateToDilatation(
                      activeTotalMm,
                      `${family.name} (${activeVariant.label} · ${activeTotalMm} mm)`
                    );
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Calculer dilatation sur {activeTotalMm} mm</span>
                </button>
              </div>
            </div>
          </div>

          {/* Options & System Compatibilities + Nozzle Envelopes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Options & Compatibilities */}
            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-300">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Options &amp; compatibilités {family.name}
                </h3>
              </div>
              <div className="divide-y divide-slate-200">
                {family.compatibilityRows.map((row) => (
                  <div key={row.feature} className="px-4 py-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-950">{row.feature}</span>
                      <span className="text-xs font-bold text-sky-800 whitespace-nowrap shrink-0">
                        {row.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{row.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Compatible Nozzle Envelopes Table (or RUNFLOW RF08-RF22 Matrix) */}
            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl overflow-hidden flex flex-col justify-between">
              {family.id === 'runflow' ? (
                <>
                  <div>
                    <div className="px-4 py-3 bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-950">
                        Matrice buses RUNFLOW v3.1 (RF08 à RF22 · Valve &amp; Open)
                      </h3>
                      <span className="text-[11px] font-semibold text-slate-600">
                        Vérin RHC40 · 40–60 bar
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
                            <th className="py-2.5 px-3">Buse</th>
                            <th className="py-2.5 px-3">Canal / Log.</th>
                            <th className="py-2.5 px-3">Aiguille</th>
                            <th className="py-2.5 px-3">Valve Mini A</th>
                            <th className="py-2.5 px-3">Entraxe B / C</th>
                            <th className="py-2.5 px-3">Open A / B</th>
                            <th className="py-2.5 px-3">Seuils Valve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                          {RUNFLOW_NOZZLE_SPECS.map((row) => (
                            <tr key={row.type} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-extrabold text-[#0B192C]">
                                {row.type}
                                <span className="block text-[10px] font-sans font-medium text-slate-500">
                                  {row.cylinderType}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">
                                Ø{row.channelMm} / {row.housingDiaMm}
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">Ø {row.needleDiaMm} mm</td>
                              <td className="py-2.5 px-3 text-slate-900 font-bold">
                                {row.valveThicknessMiniAMm} mm
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">
                                {row.cylinderPitchMiniBMm} / {row.cylinderPitchMiniCMm} mm
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">
                                {row.openThicknessMiniAMm
                                  ? `${row.openThicknessMiniAMm} / ${row.openNozzlePitchBMm} mm`
                                  : 'Valve only'}
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">{row.valveGates} mm</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 space-y-2">
                    <p className="text-[11px] font-bold text-slate-700">
                      3 technologies de pointes RUNFLOW disponibles :
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      {RUNFLOW_TIP_TECHS.map((tip) => (
                        <div
                          key={tip.id}
                          className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-0.5"
                        >
                          <p className="font-bold text-slate-950">{tip.name}</p>
                          <p className="text-[11px] font-semibold text-sky-800">{tip.target}</p>
                          <p className="text-[11px] text-slate-600 leading-snug">{tip.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="px-4 py-3 bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-950">
                        Encombrements buses compatibles (Séries {family.supportedNozzles.join(' / ')})
                      </h3>
                      <span className="text-[11px] font-semibold text-slate-600">
                        Pointes : {family.supportedTips.join(' · ')}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
                            <th className="py-2.5 px-3">Buse</th>
                            <th className="py-2.5 px-3">Ø Corps</th>
                            <th className="py-2.5 px-3">Ø Pointe</th>
                            <th className="py-2.5 px-3">Ø Logement</th>
                            <th className="py-2.5 px-3">Ø Pointeau</th>
                            <th className="py-2.5 px-3">Seuils STD</th>
                            <th className="py-2.5 px-3">Dép. Pointe / Aig.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                          {compatibleNozzles.map((row) => (
                            <tr key={row.letter} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-extrabold text-[#0B192C]">
                                Série {row.letter}
                                <span className="block text-[10px] font-sans font-medium text-slate-500">
                                  {row.classLabel}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-800">{row.bodyDiamMm}</td>
                              <td className="py-2.5 px-3 text-slate-800">{row.tipDiamMm}</td>
                              <td className="py-2.5 px-3 text-slate-800">{row.housingDiamMm}</td>
                              <td className="py-2.5 px-3 text-slate-800">{row.needleDiamMm}</td>
                              <td className="py-2.5 px-3 text-slate-800">{row.stdGatesMm}</td>
                              <td className="py-2.5 px-3 text-slate-800">
                                {row.tipOverlengthMm} / {row.needleOverlengthMm}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-200">
                    <p className="text-[11px] font-bold text-slate-700 mb-1.5">
                      Équipements &amp; options disponibles sur cette gamme :
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-700">
                      {PRODUCT_OPTIONS.slice(0, 4).map((opt) => (
                        <div key={opt.id} className="truncate">
                          <span className="font-bold text-slate-900">{opt.label}</span>
                          <span className="text-slate-500"> · {opt.category}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 bg-white border-t border-slate-300 flex flex-wrap items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInteractiveProduct();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Dimensionner une étude dans Interactive Product</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
