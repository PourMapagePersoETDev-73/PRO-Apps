import { useEffect, useState } from 'react';
import {
  Award,
  Building2,
  Calculator,
  CheckCircle2,
  Cpu,
  Factory,
  Globe,
  Layers,
  ShieldCheck,
  TrendingDown,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  FACTORY_MERY_HISTORY,
  FACTORY_PRODUCT_FAMILIES,
  FACTORY_TRANSFORMATION_TIMELINE,
} from '../data/cvProfileData';
import { assetUrl } from '../utils/assetUrl';
import { HotRunnerLogo } from './HotRunnerLogo';
import { RunipsysTrajectoryView } from './RunipsysTrajectoryView';

export type CompanyTabId = 'energy' | 'group' | 'machines' | 'g4' | 'trajectory';

interface CompanyAndEnergyViewProps {
  initialTab?: CompanyTabId;
  tabNonce?: number;
  onOpenInteractiveProduct: () => void;
  onOpenDilatation: () => void;
}

interface MachineCell {
  id: string;
  name: string;
  role: string;
  specialty: string;
  image: string;
  highlights: string[];
}

const MACHINE_CELLS: MachineCell[] = [
  {
    id: 'super-ntj',
    name: 'SUPER NTJ',
    role: 'Tournage Buses Classe 1',
    specialty: 'Usinage bi-broche / bi-tourelle des corps de buses séries A, B et C.',
    image: assetUrl('/assets/hotrunner/company/machine_super_ntj.jpg'),
    highlights: ['Concentricité canaux matière', 'Filetages & portées étanches', 'Séries Classe 1'],
  },
  {
    id: 'wt-150',
    name: 'WT-150',
    role: 'Tournage Axes & Mécanismes',
    specialty: 'Production automatisée des axes de leviers, pistons et mécanismes Optimax.',
    image: assetUrl('/assets/hotrunner/company/machine_wt150.jpg'),
    highlights: ['Axes haute répétabilité', 'Ravitailleur barres', 'Contrôle dimensionnel série'],
  },
  {
    id: 'ntj-100',
    name: 'NTJ-100',
    role: 'Bagues Thermiques & Buses Cl.2',
    specialty: 'Usinage haute finesse des bagues thermiques et buses compactes Classe 2.',
    image: assetUrl('/assets/hotrunner/company/machine_ntj100.jpg'),
    highlights: ['Tolérances serrage réduit', 'Buses Modulflow Cl.2', 'Composants micro-entraxes'],
  },
  {
    id: 'wia-200',
    name: 'Hyundai WIA E200MA',
    role: 'Tournage-Fraisage Pièces Spécifiques',
    specialty: 'Réalisation de pièces spéciales, douilles indexées et raccords sur-mesure.',
    image: assetUrl('/assets/hotrunner/company/machine_wia200.jpg'),
    highlights: ['Axe C & outils tournants', 'Pièces prototypes & spéciales', 'Indexation mécanique'],
  },
  {
    id: 'high-precision',
    name: 'Zone Haute Précision (Schaublin / S&T)',
    role: 'Rectification Cylindrique',
    specialty: 'Rectification micrométrique des pointeaux, chemises et portées d’étanchéité.',
    image: assetUrl('/assets/hotrunner/company/machine_schaublin_st.jpg'),
    highlights: ['Jeux fonctionnels µm', 'État de surface miroir Ra', 'Aciers traités & carbure'],
  },
  {
    id: 'dvm-3021',
    name: 'Eumach DVM-3021',
    role: 'Fraisage Distributeurs (Manifolds)',
    specialty: 'Usinage grande capacité des blocs distributeurs, logements et plaques moule.',
    image: assetUrl('/assets/hotrunner/company/machine_dvm3021.jpg'),
    highlights: ['Blocs grands formats auto', 'Perçages profonds équilibrés', 'Usinage 3D poches chauffe'],
  },
];

type GlobalRegion = 'Toutes' | 'Europe' | 'Amérique du Nord' | 'Asie';

interface GlobalOffice {
  country: string;
  region: Exclude<GlobalRegion, 'Toutes'>;
  role: string;
  contact: string;
  detail: string;
}

const GLOBAL_OFFICES: GlobalOffice[] = [
  {
    country: 'France · Méry (F-73, Savoie)',
    region: 'Europe',
    role: 'Siège Social, R&D, Rhéologie & Production',
    contact: 'François Guihard · Laurent Carron · Hélène Gaidon',
    detail: 'Entre Genève et Lyon · Direction technique, assemblage Plug & Play et SAV central.',
  },
  {
    country: 'Allemagne',
    region: 'Europe',
    role: 'Filiale commerciale & Support moulistes DACH',
    contact: 'Daniel Prstačić · Jürgen Röder',
    detail: 'Proximité directe constructeurs et outilleurs automobiles allemands.',
  },
  {
    country: 'Italie',
    region: 'Europe',
    role: 'Bureau commercial & Application technique',
    contact: 'Fulvio Serra',
    detail: 'Suivi projets injection automobile, électroménager et packaging technique.',
  },
  {
    country: 'Espagne & Portugal (Ibérie)',
    region: 'Europe',
    role: 'Bureau commercial Ibérie',
    contact: 'Javier Bravo',
    detail: 'Support projets rang 1 automobile et transformation plastique péninsule ibérique.',
  },
  {
    country: 'Slovaquie & Europe Centrale',
    region: 'Europe',
    role: 'Support technique & Commercial CE',
    contact: 'Dusan Bartunek',
    detail: 'Accompagnement sites de production automobile d’Europe centrale.',
  },
  {
    country: 'USA & Canada (Windsor / ON)',
    region: 'Amérique du Nord',
    role: 'HotRunner North America',
    contact: 'John Roland',
    detail: 'Coordination programmes OEM américains, pièces détachées et mise en route.',
  },
  {
    country: 'Chine (Wuhan)',
    region: 'Asie',
    role: 'HotRunner Asia',
    contact: 'Chao Li · Wang Hui',
    detail: 'Support industriel, assemblage et déploiement local sur projets internationaux.',
  },
];

const AUTOMOTIVE_REFS = [
  { domain: 'Éclairage & Optique', parts: 'Glaces PMMA/PC bi-matière, boîtiers projecteurs, guides lumière' },
  { domain: 'Extérieur & Boucliers', parts: 'Pare-chocs séquentiels multi-buses, calandres, spoilers, passages de roue' },
  { domain: 'Intérieur Habitacle', parts: 'Panneaux de porte, consoles centrales, planches de bord, aérateurs' },
  { domain: 'Sous-capot & Technique', parts: 'Collecteurs PA66-GF, bacs batterie, pièces techniques faible gauchissement' },
];

const G4_IMPROVEMENTS = [
  {
    title: 'Étanchéité PTFE 08 > 1 000 000 cycles',
    metric: '> 1M cycles sans fuite',
    beforeAfter: 'Ancienne génération : fuite entre 10 000 et 140 000 cycles',
    detail: 'Nouveau guidage et garniture polymère haute tenue éliminant les suintements matière sur longues séries.',
  },
  {
    title: 'Douille d’entrée renforcée (Ø 39 → Ø 46 mm)',
    metric: 'Ø 46 mm renforcé',
    beforeAfter: 'Ancienne douille : Ø 39 mm',
    detail: 'Renforcement structurel du corps central pour résister aux impacts haute vitesse de buse presse.',
  },
  {
    title: 'Levier Optimax & axes céramique',
    metric: 'Sans lubrification',
    beforeAfter: 'Cinématique révisée G4+',
    detail: 'Stabilité thermique accrue des vérins déportés (162,5 mm / 190,5 mm) sans besoin de circuit de refroidissement.',
  },
  {
    title: 'Buse Ø 22,8 mm & Flow Control / Flow Driver',
    metric: 'Équilibrage dynamique',
    beforeAfter: 'Ajustement course individuel',
    detail: 'Contrôle précis de l’ouverture et équilibrage multi-empreintes sans retoucher les canaux du moule.',
  },
];

export function CompanyAndEnergyView({
  initialTab = 'energy',
  tabNonce,
  onOpenInteractiveProduct,
  onOpenDilatation,
}: CompanyAndEnergyViewProps) {
  const [activeTab, setActiveTab] = useState<CompanyTabId>(initialTab);
  const [regionFilter, setRegionFilter] = useState<GlobalRegion>('Toutes');

  // Electric vs Hydraulic Interactive Comparator State (Defaults anchored on PDF 15/12/2022)
  const [nozzleCount, setNozzleCount] = useState<number>(8);
  const [elecPricePerKwh, setElecPricePerKwh] = useState<number>(0.15);
  const [daysPerYear, setDaysPerYear] = useState<number>(365);
  const [horizonYears, setHorizonYears] = useState<number>(5);
  const [elecExtraCostPerNozzle, setElecExtraCostPerNozzle] = useState<number>(2000);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabNonce]);

  // Measured constants from HotRunner benchmark (15/12/2022, cycle 60s: 5s open / 55s closed, 950 bar)
  const HYD_KWH_PER_NOZZLE_24H = 1.16;
  const ELEC_KWH_PER_NOZZLE_24H = 0.24;
  const DIFF_KWH_PER_NOZZLE_24H = HYD_KWH_PER_NOZZLE_24H - ELEC_KWH_PER_NOZZLE_24H; // 0.92 kWh
  const PCT_DIFF = Math.round((DIFF_KWH_PER_NOZZLE_24H / HYD_KWH_PER_NOZZLE_24H) * 100); // 79%

  const safeNozzles = Math.max(1, nozzleCount);
  const safeDays = Math.max(1, Math.min(365, daysPerYear));
  const safeYears = Math.max(1, horizonYears);
  const safePrice = Math.max(0.01, elecPricePerKwh);

  const hydKwhHorizon = HYD_KWH_PER_NOZZLE_24H * safeNozzles * safeDays * safeYears;
  const elecKwhHorizon = ELEC_KWH_PER_NOZZLE_24H * safeNozzles * safeDays * safeYears;
  const savedKwhHorizon = hydKwhHorizon - elecKwhHorizon;

  const hydCostHorizon = hydKwhHorizon * safePrice;
  const elecCostHorizon = elecKwhHorizon * safePrice;
  const energySavingsEur = savedKwhHorizon * safePrice;

  const extraCapexTotal = safeNozzles * elecExtraCostPerNozzle;
  const netBalanceEur = energySavingsEur - extraCapexTotal;
  const annualSavingsEur = DIFF_KWH_PER_NOZZLE_24H * safeNozzles * safeDays * safePrice;
  const paybackYears = annualSavingsEur > 0 ? extraCapexTotal / annualSavingsEur : Infinity;

  // Single-nozzle PDF reference values (365 days, 5 years)
  const singleNozzle1YrKwh = DIFF_KWH_PER_NOZZLE_24H * 365; // 335.8 kWh
  const singleNozzle5YrKwh = singleNozzle1YrKwh * 5; // 1679 kWh

  const filteredOffices =
    regionFilter === 'Toutes'
      ? GLOBAL_OFFICES
      : GLOBAL_OFFICES.filter((o) => o.region === regionFilter);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* High-contrast Header */}
      <div className="bg-[#0B192C] text-white rounded-2xl border border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="bg-white rounded-lg px-3 py-1.5 shrink-0 hidden sm:block">
            <HotRunnerLogo size="lg" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-sky-400">
              Dossier Industriel &amp; Énergétique · Méry (Savoie) · ISO 9001 : 2015
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Groupe HotRunner, Atelier CNC &amp; Comparatif Énergie
            </h1>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-700 rounded-xl overflow-x-auto shrink-0">
          {(
            [
              { id: 'energy', label: 'Élec vs Hydraulique', icon: Zap },
              { id: 'group', label: 'Groupe & Monde', icon: Globe },
              { id: 'machines', label: 'Machines & Atelier', icon: Factory },
              { id: 'g4', label: 'Innovations G4+ & SAV', icon: Award },
              { id: 'trajectory', label: 'Trajectoire & Mur', icon: TrendingDown },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: ELECTRIC VS HYDRAULIC COMPETITOR COMPARISON */}
      {activeTab === 'energy' && (
        <div className="space-y-6">
          {/* Reference Benchmark Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
              <p className="text-xs font-bold text-slate-600">Hydraulique HotRunner (mesuré)</p>
              <p className="text-2xl font-extrabold text-[#0B192C] font-mono tabular-nums mt-1">
                1,16 <span className="text-sm font-bold text-slate-600">kWh / buse / 24h</span>
              </p>
              <p className="text-[11px] font-medium text-slate-600 mt-1">
                Centrale + électrovanne (26,31–27,47 kWh/24h mesurés)
              </p>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
              <p className="text-xs font-bold text-slate-600">Actionneur Électrique Concurrence</p>
              <p className="text-2xl font-extrabold text-sky-700 font-mono tabular-nums mt-1">
                0,24 <span className="text-sm font-bold text-slate-600">kWh / buse / 24h</span>
              </p>
              <p className="text-[11px] font-medium text-slate-600 mt-1">
                Cycle 60 s (5 s ouvert / 55 s fermé) à 950 bar
              </p>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl p-4 shadow-xs">
              <p className="text-xs font-bold text-slate-600">Écart conso mesuré (-79 %)</p>
              <p className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
                -0,92 <span className="text-sm font-bold text-slate-600">kWh / buse / 24h</span>
              </p>
              <p className="text-[11px] font-medium text-slate-600 mt-1">
                Soit {singleNozzle1YrKwh.toFixed(1)} kWh/an · {singleNozzle5YrKwh.toFixed(0)} kWh / 5 ans / buse
              </p>
            </div>

            <div className="bg-[#0B192C] text-white rounded-xl p-4 shadow-xs">
              <p className="text-xs font-bold text-amber-300">Verdict ROI sur {horizonYears} ans</p>
              <p
                className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
                  netBalanceEur >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {netBalanceEur >= 0 ? '+' : ''}
                {netBalanceEur.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €
              </p>
              <p className="text-[11px] font-medium text-slate-300 mt-1">
                Amortissement réel :{' '}
                <strong className="text-white font-mono">
                  {Number.isFinite(paybackYears) ? `${paybackYears.toFixed(1)} ans` : '—'}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Parameters */}
            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-5 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-sky-700" />
                  <span>Simulateur TCO / ROI Électrique vs Hydraulique</span>
                </h2>
                <span className="text-[11px] font-mono font-bold text-slate-600">
                  Étude 15/12/2022
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between font-bold text-slate-800 mb-1">
                    <label htmlFor="roi-nozzles">Nombre de buses du moule</label>
                    <span className="font-mono text-sky-800">{safeNozzles} buses</span>
                  </div>
                  <input
                    id="roi-nozzles"
                    type="range"
                    min={1}
                    max={48}
                    value={safeNozzles}
                    onChange={(e) => setNozzleCount(Number(e.target.value))}
                    className="w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-800 mb-1">
                    <label htmlFor="roi-price">Prix du kWh électrique (€/kWh)</label>
                    <span className="font-mono text-sky-800">{safePrice.toFixed(2)} €/kWh</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="roi-price"
                      type="number"
                      step="0.01"
                      min="0.05"
                      max="1.00"
                      value={elecPricePerKwh}
                      onChange={(e) => setElecPricePerKwh(Number(e.target.value) || 0.11)}
                      className="w-28 px-2.5 py-1.5 font-mono font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setElecPricePerKwh(0.11)}
                      className={`px-2.5 py-1.5 font-bold rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                        Math.abs(elecPricePerKwh - 0.11) < 0.005
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      0,11 € (Réf. 2022)
                    </button>
                    <button
                      type="button"
                      onClick={() => setElecPricePerKwh(0.15)}
                      className={`px-2.5 py-1.5 font-bold rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                        Math.abs(elecPricePerKwh - 0.15) < 0.005
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      0,15 € (Industrie)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="roi-days" className="block font-bold text-slate-800 mb-1">
                      Jours prod / an
                    </label>
                    <input
                      id="roi-days"
                      type="number"
                      min={50}
                      max={365}
                      value={daysPerYear}
                      onChange={(e) => setDaysPerYear(Number(e.target.value) || 365)}
                      className="w-full px-3 py-1.5 font-mono font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="roi-years" className="block font-bold text-slate-800 mb-1">
                      Durée d’amortissement (ans)
                    </label>
                    <input
                      id="roi-years"
                      type="number"
                      min={1}
                      max={15}
                      value={horizonYears}
                      onChange={(e) => setHorizonYears(Number(e.target.value) || 5)}
                      className="w-full px-3 py-1.5 font-mono font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-800 mb-1">
                    <label htmlFor="roi-capex">Surcoût actionneur électrique / point (€)</label>
                    <span className="font-mono text-amber-800">
                      {elecExtraCostPerNozzle.toLocaleString('fr-FR')} € / buse
                    </span>
                  </div>
                  <input
                    id="roi-capex"
                    type="range"
                    min={500}
                    max={4000}
                    step={100}
                    value={elecExtraCostPerNozzle}
                    onChange={(e) => setElecExtraCostPerNozzle(Number(e.target.value))}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-600 mt-1">
                    Surcoût investissement total sur {safeNozzles} points :{' '}
                    <strong className="font-mono text-slate-950">
                      +{extraCapexTotal.toLocaleString('fr-FR')} €
                    </strong>
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 text-xs text-amber-950 space-y-1">
                <p className="font-extrabold">Conclusion technique &amp; économique HotRunner :</p>
                <p className="leading-relaxed">
                  Bien que l’actionneur électrique réduise la consommation d’actionnement de{' '}
                  <strong>{PCT_DIFF} %</strong> (0,24 vs 1,16 kWh/buse/24h), l’économie d’électricité
                  sur 1 point en 5 ans (<strong>184,69 €</strong> à 0,11 €/kWh ou{' '}
                  <strong>251,85 €</strong> à 0,15 €/kWh) reste très inférieure au surcoût d’achat
                  (~2 000 €/point) — amortissement réel en{' '}
                  <strong className="font-mono">
                    {Number.isFinite(paybackYears) ? `${paybackYears.toFixed(1)} ans` : '—'}
                  </strong>.
                </p>
              </div>
            </div>

            {/* Right: Visual Comparison + Complete Table */}
            <div className="lg:col-span-7 space-y-5">
              {/* Visual Bar Chart Comparison */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Comparaison énergétique &amp; financière sur {safeYears} ans ({safeNozzles} buses · {safeDays} j/an)
                  </h2>
                  <span className="text-xs font-mono font-bold text-slate-700">
                    Tarif : {safePrice.toFixed(2)} €/kWh
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-bold text-slate-800 mb-1">
                      <span>Hydraulique HotRunner (centrale + électrovannes)</span>
                      <span className="font-mono tabular-nums">
                        {hydKwhHorizon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} kWh ·{' '}
                        {hydCostHorizon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €
                      </span>
                    </div>
                    <div className="w-full h-6 bg-slate-200 rounded-md overflow-hidden">
                      <div
                        className="h-full bg-[#0B192C] text-white font-mono text-[11px] font-bold px-2.5 flex items-center justify-end"
                        style={{ width: '100%' }}
                      >
                        100 % (1,16 kWh/buse/24h)
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-bold text-slate-800 mb-1">
                      <span>Actionneur Électrique Concurrence (MODULFLOW ELECTRIC)</span>
                      <span className="font-mono tabular-nums text-sky-800">
                        {elecKwhHorizon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} kWh ·{' '}
                        {elecCostHorizon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €
                      </span>
                    </div>
                    <div className="w-full h-6 bg-slate-200 rounded-md overflow-hidden">
                      <div
                        className="h-full bg-sky-600 text-white font-mono text-[11px] font-bold px-2.5 flex items-center"
                        style={{ width: '21%' }}
                      >
                        21 % (0,24)
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <p className="text-[11px] font-bold text-emerald-900">Gain kWh cumulé</p>
                      <p className="text-lg font-extrabold font-mono tabular-nums text-emerald-800 mt-0.5">
                        {savedKwhHorizon.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} kWh
                      </p>
                    </div>
                    <div className="bg-sky-50 border border-sky-200 rounded-lg p-3">
                      <p className="text-[11px] font-bold text-sky-900">Gain facture élec ({safeYears} ans)</p>
                      <p className="text-lg font-extrabold font-mono tabular-nums text-sky-800 mt-0.5">
                        {energySavingsEur.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €
                      </p>
                    </div>
                    <div className="bg-slate-100 border border-slate-300 rounded-lg p-3">
                      <p className="text-[11px] font-bold text-slate-700">Surcoût équipement élec</p>
                      <p className="text-lg font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                        +{extraCapexTotal.toLocaleString('fr-FR')} €
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Exact PDF Reference Table (1 Nozzle Baseline) */}
              <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Données de référence mesurées sur banc (1 buse · Emporia · 15/12/2022)
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-600">
                    Cycle 60 s (5 s ouv. / 55 s ferm.) · 950 bar
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
                        <th className="py-2.5 px-4">Indicateur (par buse)</th>
                        <th className="py-2.5 px-3 text-right">Hydraulique HotRunner</th>
                        <th className="py-2.5 px-3 text-right">Électrique Concurrence</th>
                        <th className="py-2.5 px-4 text-right">Écart / Gain</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Conso 24 heures</td>
                        <td className="py-2.5 px-3 text-right text-slate-900">1,16 kWh</td>
                        <td className="py-2.5 px-3 text-right text-sky-800">0,24 kWh</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">-0,92 kWh (-79 %)</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Conso 1 an (365 j)</td>
                        <td className="py-2.5 px-3 text-right text-slate-900">423,4 kWh</td>
                        <td className="py-2.5 px-3 text-right text-sky-800">87,6 kWh</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">-335,8 kWh</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Conso 5 ans</td>
                        <td className="py-2.5 px-3 text-right text-slate-900">2 117,0 kWh</td>
                        <td className="py-2.5 px-3 text-right text-sky-800">438,0 kWh</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">-1 679,0 kWh</td>
                      </tr>
                      <tr className="hover:bg-slate-50 bg-slate-50/70">
                        <td className="py-2.5 px-4 font-sans font-bold text-slate-950">Coût élec 5 ans @ 0,11 €/kWh</td>
                        <td className="py-2.5 px-3 text-right text-slate-900">232,87 €</td>
                        <td className="py-2.5 px-3 text-right text-sky-800">48,18 €</td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-emerald-700">184,69 € / buse</td>
                      </tr>
                      <tr className="hover:bg-slate-50 bg-slate-50/70">
                        <td className="py-2.5 px-4 font-sans font-bold text-slate-950">Coût élec 5 ans @ 0,15 €/kWh</td>
                        <td className="py-2.5 px-3 text-right text-slate-900">317,55 €</td>
                        <td className="py-2.5 px-3 text-right text-sky-800">65,70 €</td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-emerald-700">251,85 € / buse</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPANY PROFILE, GLOBAL PRESENCE & REFERENCES */}
      {activeTab === 'group' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs flex flex-col">
              <img
                src={assetUrl('/assets/hotrunner/company/mery_hq.jpg')}
                alt="Siège social HotRunner à Méry (Savoie, France)"
                referrerPolicy="no-referrer"
                className="w-full h-56 object-cover border-b border-slate-200"
              />
              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-800 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      Siège Social · F-73420 Méry (Alpes françaises)
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      ISO 9001 : 2015
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Site historique créé en <strong>1994</strong> (jusqu’à <strong>73 salariés</strong>,{' '}
                    <strong>≈12 M€ CA</strong>, <strong>≈3 200 points/an</strong>), organisé autour de
                    4 pôles à Méry puis déployé en gouvernance partagée Europe–Chine (3 ateliers d’assemblage
                    FR, IT 2025, PT).
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <p className="font-bold text-slate-950">4 Pôles Méry (2000–2020)</p>
                    <p className="text-slate-600">Commerce/SAV · BE · Prod · Achats</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <p className="font-bold text-slate-950">Chaîne Numérique</p>
                    <p className="text-slate-600">SolidWorks → Access 52 tables → Cegid</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Global Presence */}
            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Présence Mondiale &amp; Équipes Locales (Europe · Amérique du Nord · Asie)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Interlocuteurs directs commerciaux, études et support technique sur 3 continents.
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 overflow-x-auto">
                  {(['Toutes', 'Europe', 'Amérique du Nord', 'Asie'] as GlobalRegion[]).map(
                    (reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegionFilter(reg)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          regionFilter === reg
                            ? 'bg-[#0B192C] text-white'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {reg}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredOffices.map((office) => (
                  <div
                    key={office.country}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-950">{office.country}</p>
                      <span className="text-[10px] font-bold text-sky-800">{office.region}</span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-700">{office.role}</p>
                    <p className="text-[11px] font-semibold text-sky-900">{office.contact}</p>
                    <p className="text-[11px] text-slate-600 leading-snug">{office.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Automotive & Industrial Applications */}
          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-950">
                Domaines d’application &amp; références constructeurs / équipementiers rang 1
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenInteractiveProduct}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Dimensionner un projet →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {AUTOMOTIVE_REFS.map((ref) => (
                <div
                  key={ref.domain}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-[#0B192C] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                    <span>{ref.domain}</span>
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">{ref.parts}</p>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {FACTORY_MERY_HISTORY.oemEcosystem.map((line) => (
                <p key={line} className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-800">
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* Complete HotRunner Product Portfolio */}
          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <h2 className="text-sm font-extrabold text-slate-950">
                Gammes Produits, Solutions d’Ingénierie &amp; Services Associés
              </h2>
              <span className="text-xs text-slate-600">
                Conception à chaud · Demi-dilatation L/Z · Moldflow
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {FACTORY_PRODUCT_FAMILIES.map((item) => (
                <div
                  key={item.family}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-[#0B192C]">{item.family}</p>
                  <p className="text-[11px] text-slate-700 leading-relaxed">{item.specs}</p>
                  <p className="text-[11px] font-semibold text-sky-800 pt-1 border-t border-slate-200/70">
                    Valeur client : {item.customerValue}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Industrial Transformation Europe-China Timeline & Digital Chain */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
              <h2 className="text-sm font-extrabold text-slate-950 pb-2 border-b border-slate-200">
                Chronologie de la Transformation Industrielle (2008 – mars 2026)
              </h2>
              <div className="space-y-3">
                {FACTORY_TRANSFORMATION_TIMELINE.map((phase) => (
                  <div
                    key={phase.period}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1"
                  >
                    <p className="font-mono font-extrabold text-sky-800">{phase.period}</p>
                    <p className="text-slate-900 font-semibold leading-snug">{phase.events}</p>
                    <p className="text-slate-600 leading-snug">
                      <strong>Impact opérationnel :</strong> {phase.operationalImpact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
              <h2 className="text-sm font-extrabold text-slate-950 pb-2 border-b border-slate-200">
                Organisation Méry &amp; Chaîne Numérique CAO → ERP
              </h2>
              <div className="space-y-2 text-xs">
                <p className="font-bold text-slate-900">4 pôles historiques centralisés à Méry :</p>
                <ul className="space-y-1 text-slate-700">
                  {FACTORY_MERY_HISTORY.fourPoles.map((pole) => (
                    <li key={pole}>{pole}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2 text-xs pt-3 border-t border-slate-200">
                <p className="font-bold text-slate-900">Continuité numérique sans ressaisie :</p>
                <ul className="space-y-1.5 text-slate-700">
                  {FACTORY_MERY_HISTORY.digitalChainFacts.map((fact) => (
                    <li key={fact} className="leading-snug">
                      • {fact}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERNAL MANUFACTURING MEANS / CNC WORKSHOP */}
      {activeTab === 'machines' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-slate-950">
                Parc d’Usinage Interne HotRunner Méry (73) — Production Maîtrisée de A à Z
              </h2>
              <p className="text-xs text-slate-700">
                Tournage bi-broche, fraisage distributeurs grande capacité, perçage profond et rectification cylindrique haute précision intégrés.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDilatation}
              className="px-3.5 py-2 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Calculer tolérances / dilatations atelier →
            </button>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs shadow-xs">
            <div className="space-y-1.5">
              <p className="font-extrabold text-[#0B192C]">Fraisage &amp; Perçage Profond (Distributeurs)</p>
              <ul className="space-y-1 text-slate-700">
                {FACTORY_MERY_HISTORY.cncFullInventory.milling.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-[#0B192C]">Tournage CNC &amp; Rectification Précision</p>
              <ul className="space-y-1 text-slate-700">
                {FACTORY_MERY_HISTORY.cncFullInventory.turningAndGrinding.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="font-extrabold text-[#0B192C]">Ateliers Montage, Essais &amp; SAV</p>
              <ul className="space-y-1 text-slate-700">
                {FACTORY_MERY_HISTORY.cncFullInventory.workshops.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {MACHINE_CELLS.map((cell) => (
              <article
                key={cell.id}
                className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="h-52 bg-slate-100 border-b border-slate-200 overflow-hidden flex items-center justify-center">
                    <img
                      src={cell.image}
                      alt={cell.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div>
                      <p className="text-[11px] font-bold text-sky-800">{cell.role}</p>
                      <h3 className="text-base font-extrabold text-slate-950">{cell.name}</h3>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{cell.specialty}</p>
                  </div>
                </div>
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 space-y-1">
                  {cell.highlights.map((h) => (
                    <p key={h} className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Wrench className="w-3 h-3 text-sky-700 shrink-0" />
                      <span>{h}</span>
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: G4+ IMPROVEMENTS & ENGINEERING SERVICES */}
      {activeTab === 'g4' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {G4_IMPROVEMENTS.map((item) => (
              <div
                key={item.title}
                className="bg-white border border-slate-300 rounded-xl p-5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-slate-950">{item.title}</h3>
                  <span className="text-[11px] font-mono font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                    {item.metric}
                  </span>
                </div>
                <p className="text-xs font-semibold text-amber-800">{item.beforeAfter}</p>
                <p className="text-xs text-slate-700 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-2 shadow-xs">
              <p className="text-xs font-extrabold text-[#0B192C] flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-700" />
                <span>Ingénierie &amp; Études CAO 3D</span>
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                Conception complète du système chaud intégré dans votre empreinte (plaques, passages d’huile/air, câblage, plans STEP 3D &amp; côtes de dilatation).
              </p>
            </div>
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-2 shadow-xs">
              <p className="text-xs font-extrabold text-[#0B192C] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-700" />
                <span>Simulation Rhéologique (Moldflow)</span>
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                Analyse de remplissage séquentiel, lignes de soudure, chutes de pression et équilibrage thermique avant lancement en usinage.
              </p>
            </div>
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-2 shadow-xs">
              <p className="text-xs font-extrabold text-[#0B192C] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-700" />
                <span>Service Client &amp; Pièces de Rechange</span>
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                Stock permanent des composants critiques (colliers, thermocouples, pointeaux, joints PTFE 08, pointes) et assistance technique sur presse.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TRAJECTOIRE RUNIPSYS (BATEAU & VOITURE VERS LE MUR) */}
      {activeTab === 'trajectory' && <RunipsysTrajectoryView />}
    </div>
  );
}
