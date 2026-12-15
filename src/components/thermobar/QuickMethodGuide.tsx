import type { MaterialSpec } from '../../data/thermobarMaterials';
import type { PressureEvalResult } from '../../utils/pressureCalc';

interface QuickMethodGuideProps {
  material: MaterialSpec;
  evalResult: PressureEvalResult;
  pressureBar: number;
  tempC: number;
  innerDiameterMm: number;
  safetyFactor: number;
}

export function QuickMethodGuide({
  material,
  evalResult,
  pressureBar,
  tempC,
  innerDiameterMm,
  safetyFactor,
}: QuickMethodGuideProps) {
  const ratio =
    evalResult.sigmaAdm > 0 ? (Math.sqrt(3) * evalResult.pTargetMPa) / evalResult.sigmaAdm : 9.99;

  return (
    <section id="methode" className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Comment calculer facilement en 4 étapes (800 à 1200 bars en température)
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          Entre 800 et 1200 bars (80 à 120 MPa), la formule classique de Barlow en paroi mince (P·D / 2e) sous-estime fortement la contrainte interne. La méthode exacte de Lamé tient en quatre opérations simples, illustrées ci-dessous avec vos valeurs actives ({material.shortName} à {tempC} °C).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
        {/* Step 1 */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <p className="font-mono font-bold text-blue-700">01. Conversion &amp; Détarage T°</p>
            <p className="font-bold text-slate-900">Convertir en MPa et abattre Rp0,2(T)</p>
            <p className="text-slate-600 leading-relaxed">
              Retenir <strong>10 bar = 1 MPa</strong>. Ne jamais utiliser la limite élastique à 20 °C : prendre Rp0,2(T) puis diviser par S.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded p-2.5 font-mono tabular-nums space-y-0.5 text-[11px]">
            <p>P = {pressureBar} bar = {evalResult.pTargetMPa.toFixed(0)} MPa</p>
            <p>Rp0,2({tempC}°C) = {evalResult.rp02AtTemp.toFixed(0)} MPa</p>
            <p className="font-bold text-blue-700">
              σ_adm = {evalResult.rp02AtTemp.toFixed(0)} / {safetyFactor} = {evalResult.sigmaAdm.toFixed(1)} MPa
            </p>
          </div>
        </div>

        {/* Step 2 */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <p className="font-mono font-bold text-blue-700">02. Test d’impossibilité (Asymptote)</p>
            <p className="font-bold text-slate-900">Vérifier si la matière peut tenir</p>
            <p className="text-slate-600 leading-relaxed">
              Même avec un mur infini (K → ∞), la contrainte en peau interne vaut au moins √3 · P (1,732 · P). Si σ_adm ≤ 1,732 · P, c’est impossible sans frettage.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded p-2.5 font-mono tabular-nums space-y-0.5 text-[11px]">
            <p>1,732 × {evalResult.pTargetMPa.toFixed(0)} = {(1.732 * evalResult.pTargetMPa).toFixed(1)} MPa</p>
            <p>Ratio √3·P / σ_adm = {ratio.toFixed(2)}</p>
            <p className={`font-bold ${ratio < 1 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {ratio < 1 ? '● < 1 : Matière admissible' : '✖ ≥ 1 : Plafond dépassé'}
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <p className="font-mono font-bold text-blue-700">03. Formule directe de Lamé</p>
            <p className="font-bold text-slate-900">Calculer K_min = Dₑ / Dᵢ</p>
            <p className="text-slate-600 leading-relaxed">
              Le rapport de diamètres K = Dₑ / Dᵢ fixe directement l’épaisseur minimale requise e_min = Dᵢ · (K − 1) / 2.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded p-2.5 font-mono tabular-nums space-y-0.5 text-[11px]">
            <p>K_min = 1 / √(1 − √3·P / σ_adm)</p>
            <p>K_min = {evalResult.kMin !== null ? evalResult.kMin.toFixed(3) : 'Impossible'}</p>
            <p className="font-bold text-blue-700">
              e_min (Dᵢ={innerDiameterMm}) ={' '}
              {evalResult.eMinMm !== null ? `${evalResult.eMinMm.toFixed(2)} mm` : '—'}
            </p>
          </div>
        </div>

        {/* Step 4 */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <p className="font-mono font-bold text-blue-700">04. Règles métier 250–320 °C</p>
            <p className="font-bold text-slate-900">Points de vigilance métallurgiques</p>
            <ul className="text-slate-600 space-y-1 leading-snug list-disc pl-4">
              <li>Cuivre recuit : fluage dès 200 °C, inutilisable seul à 1000 bar.</li>
              <li>PEEK 30GF : Tg = 143 °C, fusion à 343 °C (plage ≤ 250 °C).</li>
              <li>Inox 304L/316L recuit : limité à ~480–550 bar en paroi épaisse.</li>
              <li>Duplex 2205 : limité à 250 °C ; 1.2312 / 42CrMo4 / 1.2344 / 17-4PH optimaux.</li>
            </ul>
          </div>
          <div className="bg-white border border-slate-200 rounded p-2.5 text-[11px] text-slate-700 font-medium">
            Règle rapide atelier : pour 1000 bar (100 MPa), viser{' '}
            <strong className="font-mono text-slate-950">Rp0,2(T) ≥ 300 MPa</strong> (avec S = 1,5 et K ≤ 1,7).
          </div>
        </div>
      </div>
    </section>
  );
}
