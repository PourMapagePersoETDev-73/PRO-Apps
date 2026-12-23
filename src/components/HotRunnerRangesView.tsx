import { useMemo, useState } from 'react';
import { ArrowRight, Flame, Layers, Ruler } from 'lucide-react';
import {
  NOZZLE_ENVELOPE_SPECS,
  PRODUCT_FAMILIES,
  type ProductFamilySpec,
} from '../data/interactiveProductData';
import { GammeDetailModal } from './GammeDetailModal';

interface HotRunnerRangesViewProps {
  onOpenInteractiveProduct: () => void;
  onSendPlateToDilatation: (lengthMm: number, label: string) => void;
}

export function HotRunnerRangesView({
  onOpenInteractiveProduct,
  onSendPlateToDilatation,
}: HotRunnerRangesViewProps) {
  const [selectedGamme, setSelectedGamme] = useState<ProductFamilySpec | null>(null);
  const [filterTip, setFilterTip] = useState<'all' | 'EASYTIP' | 'TECHTIP' | 'VALVE'>('all');

  const filteredFamilies = useMemo(() => {
    if (filterTip === 'all') return PRODUCT_FAMILIES;
    return PRODUCT_FAMILIES.filter((fam) => {
      if (filterTip === 'EASYTIP') return fam.supportedTips.some((t) => /easy/i.test(t));
      if (filterTip === 'TECHTIP') return fam.supportedTips.some((t) => /tech/i.test(t));
      return fam.plateVariants.some((v) => /valve|obtur|hydrau|pneu|élec/i.test(v.energyLabel + ' ' + v.label));
    });
  }, [filterTip]);

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <section className="bg-[#0B192C] text-white border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-sky-400">
            Pro Injection · Fiches techniques constructeurs HotRunner
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Gammes HotRunner · Plaques, épaisseurs &amp; options
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Consultez les hauteurs de plaques, bloc chaud (manifold), logement, vérins, entraxes
            minimums et encombrements de buses compatibles pour chaque gamme.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenInteractiveProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Ouvrir Interactive Product</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/80 border border-slate-300 rounded-xl">
          {(
            [
              { id: 'all', label: `Toutes les gammes (${PRODUCT_FAMILIES.length})` },
              { id: 'EASYTIP', label: 'EASYTIP' },
              { id: 'TECHTIP', label: 'TECHTIP' },
              { id: 'VALVE', label: 'Obturation / Valve' },
            ] as const
          ).map((tab) => {
            const active = filterTip === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTip(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-slate-600">
          Cliquez sur une gamme pour ouvrir son configurateur détaillé de plaques et options.
        </p>
      </div>

      {/* Product Family Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFamilies.map((prod) => {
          const baseVariant = prod.plateVariants[0];
          return (
            <button
              key={prod.id}
              type="button"
              onClick={() => setSelectedGamme(prod)}
              className="group bg-white border border-slate-300 hover:border-sky-600 rounded-2xl overflow-hidden text-left transition-all shadow-xs flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: prod.accentColor }} />
                <div className="h-44 bg-[#07111F] overflow-hidden border-b border-slate-200 relative">
                  <img
                    src={prod.realisticImageUrl}
                    alt={`Gamme HotRunner ${prod.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                    <span className="text-base font-extrabold text-white tracking-tight">
                      {prod.name}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-sky-300">
                      Séries {prod.supportedNozzles.join(' / ')}
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-xs font-bold text-sky-800">{prod.tagline}</p>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {prod.description}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-700 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                      <Layers className="w-3.5 h-3.5 text-sky-700" />
                      {prod.plateSummary}
                    </span>
                    {baseVariant && (
                      <span>Entraxe min {baseVariant.minPitchMm}</span>
                    )}
                    {baseVariant && <span>{baseVariant.pressureBar}</span>}
                  </div>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-sky-800 group-hover:bg-sky-50 transition-colors">
                <span>Ouvrir plaques, épaisseurs &amp; options</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Comparative Plate Matrix */}
      <section className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
            <Ruler className="w-4 h-4 text-sky-700" />
            <span>Comparatif rapide des encombrements de plaques (mm)</span>
          </h2>
          <span className="text-[11px] font-mono text-slate-600 tabular-nums">
            {PRODUCT_FAMILIES.reduce((acc, p) => acc + p.plateVariants.length, 0)} variantes
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
                <th className="py-2.5 px-4">Gamme</th>
                <th className="py-2.5 px-3">Variante</th>
                <th className="py-2.5 px-3 text-right">Total plaques</th>
                <th className="py-2.5 px-3 text-right">Bloc chaud</th>
                <th className="py-2.5 px-3 text-right">Logement</th>
                <th className="py-2.5 px-3 text-right">Vérin</th>
                <th className="py-2.5 px-3">Entraxe min</th>
                <th className="py-2.5 px-3">Pression</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredFamilies.flatMap((fam) =>
                fam.plateVariants.map((variant, idx) => (
                  <tr
                    key={`${fam.id}-${variant.id}`}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-extrabold text-slate-950 whitespace-nowrap">
                      {idx === 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedGamme(fam)}
                          className="hover:text-sky-700 cursor-pointer"
                        >
                          {fam.name}
                        </button>
                      ) : (
                        <span className="text-slate-400 font-medium">{fam.name}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{variant.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-extrabold text-[#0B192C] tabular-nums">
                      {variant.totalPlateMm} mm
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {variant.manifoldMm} mm
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {variant.housingMm} mm
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {variant.cylinderMm} mm
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700 tabular-nums">
                      {variant.minPitchMm}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700 tabular-nums">
                      {variant.pressureBar}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onSendPlateToDilatation(
                            variant.totalPlateMm,
                            `${fam.name} (${variant.label} · ${variant.totalPlateMm} mm)`
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 cursor-pointer"
                      >
                        <Flame className="w-3 h-3" />
                        <span>ΔL</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Nozzle Envelopes Reference Table */}
      <section className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-100 border-b border-slate-300">
          <h2 className="text-sm font-extrabold text-slate-950">
            Synthèse des encombrements de buses (Séries A à D)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
                <th className="py-2.5 px-4">Série</th>
                <th className="py-2.5 px-3">Classe</th>
                <th className="py-2.5 px-3">Ø Corps</th>
                <th className="py-2.5 px-3">Ø Pointe</th>
                <th className="py-2.5 px-3">Ø Logement</th>
                <th className="py-2.5 px-3">Ø Pointeau</th>
                <th className="py-2.5 px-3">Seuils STD</th>
                <th className="py-2.5 px-4">Dép. Pointe / Aiguille</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {NOZZLE_ENVELOPE_SPECS.map((n) => (
                <tr key={n.letter} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-extrabold text-[#0B192C]">Série {n.letter}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{n.classLabel}</td>
                  <td className="py-2.5 px-3 text-slate-800">{n.bodyDiamMm}</td>
                  <td className="py-2.5 px-3 text-slate-800">{n.tipDiamMm}</td>
                  <td className="py-2.5 px-3 text-slate-800">{n.housingDiamMm}</td>
                  <td className="py-2.5 px-3 text-slate-800">{n.needleDiamMm}</td>
                  <td className="py-2.5 px-3 text-slate-800">{n.stdGatesMm}</td>
                  <td className="py-2.5 px-4 text-slate-800">
                    {n.tipOverlengthMm} / {n.needleOverlengthMm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <GammeDetailModal
        family={selectedGamme}
        onClose={() => setSelectedGamme(null)}
        onOpenInteractiveProduct={onOpenInteractiveProduct}
        onSendPlateToDilatation={onSendPlateToDilatation}
      />
    </div>
  );
}
