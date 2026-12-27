import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Download,
  Factory,
  RotateCcw,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { FactoryCostCalculatorPanel } from './FactoryCostCalculatorPanel';

interface TeamPoleInput {
  id: 'be' | 'prod' | 'supply' | 'admin';
  label: string;
  headcount: number;
  avgGrossMonthlyEur: number;
}

interface CompanyFinanceState {
  viewPeriod: 'monthly' | 'annual';
  systemsPerMonth: number;
  avgPricePerSystemEur: number;
  materialSharePct: number;
  transportPerSystemEur: number;
  fncWarrantyPct: number;
  employerChargesPct: number;
  teams: TeamPoleInput[];
  buildingAreaM2: number;
  buildingRentMonthlyEur: number;
  buildingEnergyMonthlyEur: number;
  buildingTaxesMaintMonthlyEur: number;
  opexCncLeasingMonthlyEur: number;
  opexToolingMaintMonthlyEur: number;
  opexSoftwareItMonthlyEur: number;
  opexTravelGeneralMonthlyEur: number;
  corporateTaxPct: number;
}

const STORAGE_KEY = 'hotrunner_company_finance_v1';

const DEFAULT_FINANCE_STATE: CompanyFinanceState = {
  viewPeriod: 'monthly',
  systemsPerMonth: 28,
  avgPricePerSystemEur: 14500,
  materialSharePct: 36,
  transportPerSystemEur: 780,
  fncWarrantyPct: 1.8,
  employerChargesPct: 44,
  teams: [
    { id: 'be', label: 'BE France / Chine & R&D', headcount: 5, avgGrossMonthlyEur: 3600 },
    { id: 'prod', label: 'Atelier CNC, Usinage & Montage', headcount: 14, avgGrossMonthlyEur: 2650 },
    { id: 'supply', label: 'Supply Chain, Achats & Qualité', headcount: 5, avgGrossMonthlyEur: 2950 },
    { id: 'admin', label: 'Commerce, Méthodes & Direction', headcount: 4, avgGrossMonthlyEur: 4300 },
  ],
  buildingAreaM2: 2200,
  buildingRentMonthlyEur: 14500,
  buildingEnergyMonthlyEur: 4800,
  buildingTaxesMaintMonthlyEur: 2900,
  opexCncLeasingMonthlyEur: 18500,
  opexToolingMaintMonthlyEur: 6400,
  opexSoftwareItMonthlyEur: 3800,
  opexTravelGeneralMonthlyEur: 5200,
  corporateTaxPct: 25,
};

function loadFinanceState(): CompanyFinanceState {
  if (typeof window === 'undefined') return DEFAULT_FINANCE_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FINANCE_STATE;
    const parsed = JSON.parse(raw) as Partial<CompanyFinanceState>;
    return {
      ...DEFAULT_FINANCE_STATE,
      ...parsed,
      teams:
        Array.isArray(parsed.teams) && parsed.teams.length === 4
          ? parsed.teams
          : DEFAULT_FINANCE_STATE.teams,
    };
  } catch {
    return DEFAULT_FINANCE_STATE;
  }
}

function fmtEur(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}${Math.round(Math.abs(n)).toLocaleString('fr-FR')} €`;
}

function fmtCompactEur(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)} M€`;
  if (abs >= 10_000) return `${sign}${(abs / 1_000).toFixed(1)} k€`;
  return `${sign}${Math.round(abs).toLocaleString('fr-FR')} €`;
}

export function CompanyManagementView() {
  const [state, setState] = useState<CompanyFinanceState>(loadFinanceState);
  const [activeTab, setActiveTab] = useState<'pnl' | 'factory_cost'>('pnl');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const updateState = (patch: Partial<CompanyFinanceState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const updateTeam = (id: TeamPoleInput['id'], patch: Partial<TeamPoleInput>) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const mult = state.viewPeriod === 'annual' ? 12 : 1;
  const periodLabel = state.viewPeriod === 'annual' ? '/ an' : '/ mois';

  const metrics = useMemo(() => {
    const revenueMonthly = state.systemsPerMonth * state.avgPricePerSystemEur;
    const materialsMonthly = revenueMonthly * (state.materialSharePct / 100);
    const transportMonthly = state.systemsPerMonth * state.transportPerSystemEur;
    const fncMonthly = revenueMonthly * (state.fncWarrantyPct / 100);
    const variableCostsMonthly = materialsMonthly + transportMonthly + fncMonthly;

    const grossMarginMonthly = revenueMonthly - variableCostsMonthly;
    const grossMarginPct = revenueMonthly > 0 ? (grossMarginMonthly / revenueMonthly) * 100 : 0;

    // Payroll
    const chargeCoef = 1 + state.employerChargesPct / 100;
    const teamBreakdown = state.teams.map((t) => {
      const gross = t.headcount * t.avgGrossMonthlyEur;
      const loaded = gross * chargeCoef;
      return { ...t, gross, loaded };
    });
    const totalHeadcount = state.teams.reduce((s, t) => s + t.headcount, 0);
    const payrollMonthly = teamBreakdown.reduce((s, t) => s + t.loaded, 0);

    // Building
    const buildingMonthly =
      state.buildingRentMonthlyEur +
      state.buildingEnergyMonthlyEur +
      state.buildingTaxesMaintMonthlyEur;

    // Operating expenses (OPEX)
    const opexExclDeprMonthly =
      state.opexToolingMaintMonthlyEur +
      state.opexSoftwareItMonthlyEur +
      state.opexTravelGeneralMonthlyEur;
    const cncDeprMonthly = state.opexCncLeasingMonthlyEur;
    const totalOpexMonthly = opexExclDeprMonthly + cncDeprMonthly;

    // Fixed costs (for Break-Even)
    const fixedCostsMonthly = payrollMonthly + buildingMonthly + totalOpexMonthly;

    // EBITDA (EBE) = Gross Margin - Payroll - Building - Cash OPEX
    const ebitdaMonthly =
      grossMarginMonthly - payrollMonthly - buildingMonthly - opexExclDeprMonthly;
    const ebitdaPct = revenueMonthly > 0 ? (ebitdaMonthly / revenueMonthly) * 100 : 0;

    // Operating Income (EBIT) before tax = EBE - CNC amortissement/leasing
    const ebitMonthly = ebitdaMonthly - cncDeprMonthly;
    const taxMonthly = ebitMonthly > 0 ? ebitMonthly * (state.corporateTaxPct / 100) : 0;
    const netProfitMonthly = ebitMonthly - taxMonthly;
    const netMarginPct = revenueMonthly > 0 ? (netProfitMonthly / revenueMonthly) * 100 : 0;

    // Break-even (Point mort)
    const unitContribution =
      state.systemsPerMonth > 0
        ? grossMarginMonthly / state.systemsPerMonth
        : state.avgPricePerSystemEur * (1 - state.materialSharePct / 100);
    const breakEvenSystems =
      unitContribution > 0 ? fixedCostsMonthly / unitContribution : Infinity;
    const breakEvenRevenueMonthly =
      Number.isFinite(breakEvenSystems)
        ? breakEvenSystems * state.avgPricePerSystemEur
        : Infinity;
    const safetyMarginPct =
      revenueMonthly > 0 && Number.isFinite(breakEvenRevenueMonthly)
        ? ((revenueMonthly - breakEvenRevenueMonthly) / revenueMonthly) * 100
        : -100;

    // Productivity per employee & cost per m2
    const revenuePerEmployeeAnnual =
      totalHeadcount > 0 ? (revenueMonthly * 12) / totalHeadcount : 0;
    const buildingCostPerM2Annual =
      state.buildingAreaM2 > 0 ? (buildingMonthly * 12) / state.buildingAreaM2 : 0;

    return {
      revenueMonthly,
      materialsMonthly,
      transportMonthly,
      fncMonthly,
      variableCostsMonthly,
      grossMarginMonthly,
      grossMarginPct,
      teamBreakdown,
      totalHeadcount,
      payrollMonthly,
      buildingMonthly,
      opexExclDeprMonthly,
      cncDeprMonthly,
      totalOpexMonthly,
      fixedCostsMonthly,
      ebitdaMonthly,
      ebitdaPct,
      ebitMonthly,
      taxMonthly,
      netProfitMonthly,
      netMarginPct,
      unitContribution,
      breakEvenSystems,
      breakEvenRevenueMonthly,
      safetyMarginPct,
      revenuePerEmployeeAnnual,
      buildingCostPerM2Annual,
    };
  }, [state]);

  // Waterfall steps (scaled by mult)
  const waterfallSteps = useMemo(() => {
    const rev = metrics.revenueMonthly * mult;
    const mat = metrics.materialsMonthly * mult;
    const trp = metrics.transportMonthly * mult;
    const fnc = metrics.fncMonthly * mult;
    const mb = metrics.grossMarginMonthly * mult;
    const sal = metrics.payrollMonthly * mult;
    const bat = metrics.buildingMonthly * mult;
    const opex = metrics.totalOpexMonthly * mult;
    const tax = metrics.taxMonthly * mult;
    const net = metrics.netProfitMonthly * mult;

    const maxVal = Math.max(rev, 1);
    return [
      { id: 'rev', label: 'Chiffre d’Affaires', start: 0, end: rev, delta: rev, kind: 'total' as const, maxVal },
      { id: 'mat', label: 'Matières & Achats', start: rev - mat, end: rev, delta: -mat, kind: 'cost' as const, maxVal },
      { id: 'trp', label: 'Transport CN/EU', start: rev - mat - trp, end: rev - mat, delta: -trp, kind: 'cost' as const, maxVal },
      { id: 'fnc', label: 'SAV / FNC', start: mb, end: mb + fnc, delta: -fnc, kind: 'cost' as const, maxVal },
      { id: 'mb', label: 'Marge Brute', start: 0, end: mb, delta: mb, kind: 'subtotal' as const, maxVal },
      { id: 'sal', label: 'Charge Salariale', start: mb - sal, end: mb, delta: -sal, kind: 'cost' as const, maxVal },
      { id: 'bat', label: 'Coût Bâtiment', start: mb - sal - bat, end: mb - sal, delta: -bat, kind: 'cost' as const, maxVal },
      { id: 'opex', label: 'Exploit. & CNC', start: mb - sal - bat - opex, end: mb - sal - bat, delta: -opex, kind: 'cost' as const, maxVal },
      { id: 'tax', label: 'Impôt IS', start: net, end: net + tax, delta: -tax, kind: 'cost' as const, maxVal },
      { id: 'net', label: 'Résultat Net', start: Math.min(0, net), end: Math.max(0, net), delta: net, kind: net >= 0 ? ('profit' as const) : ('loss' as const), maxVal },
    ];
  }, [metrics, mult]);

  // Sensitivity Levers (annual net impact)
  const sensitivityLevers = useMemo(() => {
    const taxKeep = 1 - state.corporateTaxPct / 100;
    const pricePlus5 = metrics.revenueMonthly * 0.05 * 12 * taxKeep;
    const volPlus10 = metrics.unitContribution * (state.systemsPerMonth * 0.1) * 12 * taxKeep;
    const transportMinus25 = metrics.transportMonthly * 0.25 * 12 * taxKeep;
    const fncMinus50 = metrics.fncMonthly * 0.5 * 12 * taxKeep;
    const energyMinus15 = state.buildingEnergyMonthlyEur * 0.15 * 12 * taxKeep;
    return [
      { label: 'Prix vente moyen +5 %', deltaAnnual: pricePlus5, hint: 'Valorisation techno G4+ / BE' },
      { label: 'Volume livré +10 %', deltaAnnual: volPlus10, hint: 'Capacité Suzhou + Méry' },
      { label: 'Fret & Transport -25 %', deltaAnnual: transportMinus25, hint: 'Consolidation maritime CN→EU' },
      { label: 'Non-qualité / FNC -50 %', deltaAnnual: fncMinus50, hint: 'Standards CAO + contrôle amont' },
      { label: 'Énergie bâtiment -15 %', deltaAnnual: energyMinus15, hint: 'Récup. chaleur & compresseurs' },
    ];
  }, [metrics, state.corporateTaxPct, state.systemsPerMonth, state.buildingEnergyMonthlyEur]);

  const applyPreset = (id: 'nominal' | 'growth' | 'freight_crisis' | 'lean') => {
    if (id === 'nominal') {
      setState((prev) => ({ ...DEFAULT_FINANCE_STATE, viewPeriod: prev.viewPeriod }));
    } else if (id === 'growth') {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        systemsPerMonth: 35,
        transportPerSystemEur: 720,
        fncWarrantyPct: 1.5,
      }));
    } else if (id === 'freight_crisis') {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        systemsPerMonth: 26,
        materialSharePct: 39,
        transportPerSystemEur: 1850,
        buildingEnergyMonthlyEur: 6200,
      }));
    } else {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        systemsPerMonth: 30,
        avgPricePerSystemEur: 15100,
        materialSharePct: 34,
        transportPerSystemEur: 580,
        fncWarrantyPct: 0.9,
        buildingEnergyMonthlyEur: 3900,
      }));
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Poste', 'Mensuel (EUR)', 'Annuel (EUR)', 'Part du CA (%)'],
      ['Chiffre d affaires', metrics.revenueMonthly.toFixed(0), (metrics.revenueMonthly * 12).toFixed(0), '100.0'],
      ['Achats Matieres & Composants', (-metrics.materialsMonthly).toFixed(0), (-metrics.materialsMonthly * 12).toFixed(0), (-state.materialSharePct).toFixed(1)],
      ['Transport Chine / Europe', (-metrics.transportMonthly).toFixed(0), (-metrics.transportMonthly * 12).toFixed(0), (metrics.revenueMonthly ? (-metrics.transportMonthly / metrics.revenueMonthly) * 100 : 0).toFixed(1)],
      ['SAV & Non-Qualite FNC', (-metrics.fncMonthly).toFixed(0), (-metrics.fncMonthly * 12).toFixed(0), (-state.fncWarrantyPct).toFixed(1)],
      ['Marge Brute', metrics.grossMarginMonthly.toFixed(0), (metrics.grossMarginMonthly * 12).toFixed(0), metrics.grossMarginPct.toFixed(1)],
      ['Charge Salariale Totale', (-metrics.payrollMonthly).toFixed(0), (-metrics.payrollMonthly * 12).toFixed(0), (metrics.revenueMonthly ? (-metrics.payrollMonthly / metrics.revenueMonthly) * 100 : 0).toFixed(1)],
      ['Cout Batiment (Loyer + Energie + Taxes)', (-metrics.buildingMonthly).toFixed(0), (-metrics.buildingMonthly * 12).toFixed(0), (metrics.revenueMonthly ? (-metrics.buildingMonthly / metrics.revenueMonthly) * 100 : 0).toFixed(1)],
      ['Cout Exploitation & CNC', (-metrics.totalOpexMonthly).toFixed(0), (-metrics.totalOpexMonthly * 12).toFixed(0), (metrics.revenueMonthly ? (-metrics.totalOpexMonthly / metrics.revenueMonthly) * 100 : 0).toFixed(1)],
      ['EBE (EBITDA)', metrics.ebitdaMonthly.toFixed(0), (metrics.ebitdaMonthly * 12).toFixed(0), metrics.ebitdaPct.toFixed(1)],
      ['Resultat Net apres IS', metrics.netProfitMonthly.toFixed(0), (metrics.netProfitMonthly * 12).toFixed(0), metrics.netMarginPct.toFixed(1)],
    ];
    const csv = rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_gestion_rentabilite_${state.systemsPerMonth}sys.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Break-Even SVG Coordinates
  const beW = 540;
  const beH = 230;
  const bePadL = 56;
  const bePadR = 20;
  const bePadT = 18;
  const bePadB = 34;
  const bePlotW = beW - bePadL - bePadR;
  const bePlotH = beH - bePadT - bePadB;
  const maxSysAxis = Math.max(45, Math.ceil(state.systemsPerMonth * 1.45 / 5) * 5);
  const maxRevAxis = Math.max(
    maxSysAxis * state.avgPricePerSystemEur,
    metrics.fixedCostsMonthly * 1.4,
    100000
  );
  const xForSys = (s: number) => bePadL + (Math.min(maxSysAxis, s) / maxSysAxis) * bePlotW;
  const yForEur = (eur: number) => bePadT + bePlotH - (Math.min(maxRevAxis, eur) / maxRevAxis) * bePlotH;
  const unitVarCost =
    state.avgPricePerSystemEur * ((state.materialSharePct + state.fncWarrantyPct) / 100) +
    state.transportPerSystemEur;
  const totalCostAtMaxSys = metrics.fixedCostsMonthly + unitVarCost * maxSysAxis;

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <TrendingUp className="w-5 h-5 text-sky-700 shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 truncate">
              Gestion d’Entreprise &amp; Rentabilité Dynamique
            </h1>
          </div>

          {activeTab === 'pnl' && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md">
              <button
                type="button"
                onClick={() => updateState({ viewPeriod: 'monthly' })}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  state.viewPeriod === 'monthly'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => updateState({ viewPeriod: 'annual' })}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  state.viewPeriod === 'annual'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Annuel (×12)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setState(DEFAULT_FINANCE_STATE)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </button>
          </div>
          )}
        </div>

        {/* Module Sub-Tabs */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 border-t border-slate-100 flex flex-wrap items-center gap-2 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('pnl')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'pnl'
                ? 'bg-[#0B192C] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Compte de résultat &amp; Rentabilité</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('factory_cost')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'factory_cost'
                ? 'bg-sky-700 text-white'
                : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Prix de revient usine &amp; Taux horaire (CSV)</span>
          </button>
        </div>
      </div>

      {activeTab === 'factory_cost' ? (
        <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
          <FactoryCostCalculatorPanel />
        </div>
      ) : (
      <>
      {/* Scenario Strip */}
      <div className="bg-slate-100/90 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
            <span className="font-bold text-slate-950">
              {metrics.totalHeadcount} salariés
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{fmtIntSpace(state.buildingAreaM2)} m² bâtiment</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>CA {fmtCompactEur(metrics.revenueMonthly * 12)}/an</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className={`font-bold ${
                metrics.netProfitMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              Résultat net {metrics.netMarginPct.toFixed(1)} %
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Scénarios :</span>
            {[
              { id: 'nominal', label: 'Nominal (28 syst./m)' },
              { id: 'growth', label: 'Croissance +25 % (35 syst./m)' },
              { id: 'freight_crisis', label: 'Tension Fret & Énergie' },
              { id: 'lean', label: 'Plan Rentabilité Indus.' },
            ].map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => applyPreset(sc.id as Parameters<typeof applyPreset>[0])}
                className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 bg-white/80 hover:bg-white hover:border-slate-300 text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Layout: Left Controls + Right Dynamic Analytics */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col xl:flex-row gap-6 items-start">
          {/* LEFT CONTROLS (380px) */}
          <aside className="w-full xl:w-[390px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* 1. Activité & Coûts Variables */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-sky-700" />
                  1. Activité, Matière &amp; Transport
                </h2>
                <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                  CA {fmtCompactEur(metrics.revenueMonthly)}/m
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">Systèmes livrés / mois</span>
                  <span className="font-mono font-bold text-sky-800 tabular-nums">
                    {state.systemsPerMonth} syst./mois
                  </span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={55}
                  step={1}
                  value={state.systemsPerMonth}
                  onChange={(e) => updateState({ systemsPerMonth: Number(e.target.value) })}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">Prix vente moyen / système</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {fmtEur(state.avgPricePerSystemEur)}
                  </span>
                </div>
                <input
                  type="range"
                  min={7000}
                  max={28000}
                  step={250}
                  value={state.avgPricePerSystemEur}
                  onChange={(e) => updateState({ avgPricePerSystemEur: Number(e.target.value) })}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Matières &amp; Achats (% CA)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={65}
                    step={1}
                    value={state.materialSharePct}
                    onChange={(e) =>
                      updateState({
                        materialSharePct: Math.max(5, Math.min(80, Number(e.target.value) || 35)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Transport CN/EU (€/sys)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={4000}
                    step={50}
                    value={state.transportPerSystemEur}
                    onChange={(e) =>
                      updateState({
                        transportPerSystemEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">Coût SAV &amp; Non-Qualité (FNC)</span>
                  <span className="font-mono font-bold text-amber-800 tabular-nums">
                    {state.fncWarrantyPct.toFixed(1)} % CA
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={6.0}
                  step={0.1}
                  value={state.fncWarrantyPct}
                  onChange={(e) => updateState({ fncWarrantyPct: Number(e.target.value) })}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            </div>

            {/* 2. Charge Salariale */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-700" />
                  2. Charge Salariale ({metrics.totalHeadcount} pers.)
                </h2>
                <span className="text-xs font-mono font-bold text-indigo-800 tabular-nums">
                  {fmtCompactEur(metrics.payrollMonthly)}/m
                </span>
              </div>

              <div className="space-y-2.5">
                {metrics.teamBreakdown.map((team) => (
                  <div
                    key={team.id}
                    className="grid grid-cols-12 gap-2 items-center text-xs bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
                  >
                    <div className="col-span-6 truncate font-medium text-slate-800" title={team.label}>
                      {team.label}
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        aria-label={`Effectif ${team.label}`}
                        min={0}
                        max={100}
                        value={team.headcount}
                        onChange={(e) =>
                          updateTeam(team.id, {
                            headcount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-1.5 py-0.5 text-right font-mono font-bold tabular-nums border border-slate-300 rounded bg-white"
                      />
                      <span className="text-[10px] text-slate-400">p</span>
                    </div>
                    <div className="col-span-3 text-right font-mono text-[11px] font-bold text-slate-700 tabular-nums">
                      {fmtCompactEur(team.loaded)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Charges patronales moyennes</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    +{state.employerChargesPct} %
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={55}
                  step={1}
                  value={state.employerChargesPct}
                  onChange={(e) => updateState({ employerChargesPct: Number(e.target.value) })}
                  className="w-full accent-indigo-700 cursor-pointer"
                />
              </div>
            </div>

            {/* 3. Coût Bâtiment */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-teal-700" />
                  3. Coût Bâtiment ({fmtIntSpace(state.buildingAreaM2)} m²)
                </h2>
                <span className="text-xs font-mono font-bold text-teal-800 tabular-nums">
                  {fmtCompactEur(metrics.buildingMonthly)}/m
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Loyer / Amort. (€/m)</label>
                  <input
                    type="number"
                    min={0}
                    step={250}
                    value={state.buildingRentMonthlyEur}
                    onChange={(e) =>
                      updateState({ buildingRentMonthlyEur: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Énergie &amp; Fluides (€/m)</label>
                  <input
                    type="number"
                    min={0}
                    step={200}
                    value={state.buildingEnergyMonthlyEur}
                    onChange={(e) =>
                      updateState({ buildingEnergyMonthlyEur: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Taxes &amp; Assur. (€/m)</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={state.buildingTaxesMaintMonthlyEur}
                    onChange={(e) =>
                      updateState({
                        buildingTaxesMaintMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Surface utile (m²)</label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={state.buildingAreaM2}
                    onChange={(e) =>
                      updateState({ buildingAreaM2: Math.max(100, Number(e.target.value) || 100) })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-semibold tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>

            {/* 4. Coûts d'Exploitation */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-violet-700" />
                  4. Coût Exploitation &amp; Parc CNC
                </h2>
                <span className="text-xs font-mono font-bold text-violet-800 tabular-nums">
                  {fmtCompactEur(metrics.totalOpexMonthly)}/m
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Leasing / Amort. CNC</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={state.opexCncLeasingMonthlyEur}
                    onChange={(e) =>
                      updateState({
                        opexCncLeasingMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Outillage &amp; Maint.</label>
                  <input
                    type="number"
                    min={0}
                    step={200}
                    value={state.opexToolingMaintMonthlyEur}
                    onChange={(e) =>
                      updateState({
                        opexToolingMaintMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">CAO / ERP &amp; IT</label>
                  <input
                    type="number"
                    min={0}
                    step={200}
                    value={state.opexSoftwareItMonthlyEur}
                    onChange={(e) =>
                      updateState({
                        opexSoftwareItMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Frais gén. &amp; Dépl.</label>
                  <input
                    type="number"
                    min={0}
                    step={200}
                    value={state.opexTravelGeneralMonthlyEur}
                    onChange={(e) =>
                      updateState({
                        opexTravelGeneralMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT ANALYTICS WORKSPACE */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* 4 Executive KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  Chiffre d’Affaires ({state.viewPeriod === 'annual' ? 'Annuel' : 'Mensuel'})
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-950">
                    {fmtCompactEur(metrics.revenueMonthly * mult)}
                  </span>
                  <span className="text-xs font-mono text-slate-400">{periodLabel}</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {fmtCompactEur(metrics.revenuePerEmployeeAnnual)} / salarié / an
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  Marge Brute (après achats &amp; fret)
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-mono font-bold tabular-nums text-sky-700">
                    {fmtCompactEur(metrics.grossMarginMonthly * mult)}
                  </span>
                  <span className="text-xs font-mono font-bold text-sky-800">
                    {metrics.grossMarginPct.toFixed(1)} %
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {fmtEur(metrics.unitContribution)} marge / système
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  EBE (EBITDA)
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      metrics.ebitdaMonthly >= 0 ? 'text-slate-950' : 'text-rose-700'
                    }`}
                  >
                    {fmtCompactEur(metrics.ebitdaMonthly * mult)}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {metrics.ebitdaPct.toFixed(1)} %
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Salaires : {((metrics.payrollMonthly / Math.max(1, metrics.revenueMonthly)) * 100).toFixed(1)} % CA
                </div>
              </div>

              <div
                className={`border rounded-lg p-4 ${
                  metrics.netProfitMonthly >= 0
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : 'bg-rose-50/60 border-rose-300'
                }`}
              >
                <div
                  className={`text-xs font-semibold ${
                    metrics.netProfitMonthly >= 0 ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  Résultat Net (après IS {state.corporateTaxPct} %)
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      metrics.netProfitMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {fmtCompactEur(metrics.netProfitMonthly * mult)}
                  </span>
                  <span
                    className={`text-xs font-mono font-bold ${
                      metrics.netProfitMonthly >= 0 ? 'text-emerald-800' : 'text-rose-800'
                    }`}
                  >
                    {metrics.netMarginPct.toFixed(1)} %
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-700">
                  Point mort :{' '}
                  {Number.isFinite(metrics.breakEvenSystems)
                    ? `${metrics.breakEvenSystems.toFixed(1)} syst./m`
                    : 'Impossible'}
                </div>
              </div>
            </div>

            {/* P&L Waterfall Chart + Cost Breakdown */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Cascade de Rentabilité P&amp;L Dynamique ({state.viewPeriod === 'annual' ? 'Annuel' : 'Mensuel'})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Du chiffre d’affaires au résultat net : chaque barre réagit en direct aux curseurs.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  Bâtiment : {fmtEur(metrics.buildingCostPerM2Annual)}/m²/an
                </span>
              </div>

              {/* Stacked 100% Revenue Allocation Bar */}
              <div className="space-y-2">
                <div className="h-7 w-full rounded overflow-hidden flex border border-slate-200 bg-slate-100">
                  {[
                    { label: 'Matières & Fret', val: metrics.materialsMonthly + metrics.transportMonthly + metrics.fncMonthly, color: '#64748B' },
                    { label: 'Salaires', val: metrics.payrollMonthly, color: '#4338CA' },
                    { label: 'Bâtiment', val: metrics.buildingMonthly, color: '#0F766E' },
                    { label: 'Exploitation', val: metrics.totalOpexMonthly, color: '#7C3AED' },
                    { label: 'Impôt IS', val: metrics.taxMonthly, color: '#D97706' },
                    { label: 'Résultat Net', val: Math.max(0, metrics.netProfitMonthly), color: '#059669' },
                  ].map((seg) => {
                    const totalPool =
                      metrics.revenueMonthly > 0
                        ? Math.max(
                            metrics.revenueMonthly,
                            metrics.variableCostsMonthly + metrics.fixedCostsMonthly
                          )
                        : 1;
                    const wPct = Math.max(0, (seg.val / totalPool) * 100);
                    if (wPct < 0.5) return null;
                    return (
                      <div
                        key={seg.label}
                        title={`${seg.label} : ${fmtCompactEur(seg.val * mult)} (${((seg.val / Math.max(1, metrics.revenueMonthly)) * 100).toFixed(1)} % CA)`}
                        style={{ width: `${wPct}%`, backgroundColor: seg.color }}
                        className="h-full transition-all duration-300"
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-mono tabular-nums text-slate-600">
                  {[
                    { label: 'Achats + Fret + FNC', pct: (metrics.variableCostsMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#64748B' },
                    { label: 'Masse salariale', pct: (metrics.payrollMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#4338CA' },
                    { label: 'Bâtiment', pct: (metrics.buildingMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#0F766E' },
                    { label: 'Exploitation & CNC', pct: (metrics.totalOpexMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#7C3AED' },
                    { label: 'Résultat Net', pct: metrics.netMarginPct, color: '#059669' },
                  ].map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: item.color }} />
                      <span>{item.label}</span>
                      <strong className="text-slate-900">{item.pct.toFixed(1)} %</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* SVG Waterfall */}
              <div className="overflow-x-auto">
                <svg viewBox="0 0 820 230" className="w-full min-w-[660px] h-auto select-none">
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = 22 + (1 - frac) * 165;
                    return (
                      <line
                        key={frac}
                        x1={20}
                        y1={y}
                        x2={805}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                    );
                  })}
                  {waterfallSteps.map((step, idx) => {
                    const colW = 76;
                    const x = 24 + idx * colW;
                    const barW = 54;
                    const yTop = 22 + (1 - Math.max(0, step.end) / step.maxVal) * 165;
                    const yBot = 22 + (1 - Math.max(0, step.start) / step.maxVal) * 165;
                    const barH = Math.max(4, Math.abs(yBot - yTop));

                    const fill =
                      step.kind === 'total'
                        ? '#0F172A'
                        : step.kind === 'subtotal'
                          ? '#0284C7'
                          : step.kind === 'profit'
                            ? '#059669'
                            : step.kind === 'loss'
                              ? '#DC2626'
                              : '#EF4444';

                    return (
                      <g key={step.id}>
                        <rect
                          x={x}
                          y={Math.min(yTop, yBot)}
                          width={barW}
                          height={barH}
                          rx={3}
                          fill={fill}
                          opacity={step.kind === 'cost' ? 0.85 : 0.95}
                        />
                        <text
                          x={x + barW / 2}
                          y={Math.min(yTop, yBot) - 6}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          fontFamily="monospace"
                          fill={step.delta < 0 ? '#991B1B' : '#0F172A'}
                        >
                          {fmtCompactEur(step.delta)}
                        </text>
                        <text
                          x={x + barW / 2}
                          y={204}
                          textAnchor="middle"
                          fontSize="8.8"
                          fontWeight="600"
                          fill="#475569"
                        >
                          {step.label.split(' ')[0]}
                        </text>
                        <text
                          x={x + barW / 2}
                          y={216}
                          textAnchor="middle"
                          fontSize="8.3"
                          fill="#64748B"
                        >
                          {step.label.split(' ').slice(1).join(' ')}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Bottom 2-Col: Break-Even Curve + Sensitivity Levers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Break-Even SVG */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Seuil de Rentabilité (Point Mort mensuel)
                    </h3>
                    <p className="text-xs text-slate-500">
                      {Number.isFinite(metrics.breakEvenSystems)
                        ? `Point mort à ${metrics.breakEvenSystems.toFixed(1)} syst./mois (${fmtCompactEur(
                            metrics.breakEvenRevenueMonthly
                          )}) · Marge sécurité ${metrics.safetyMarginPct.toFixed(1)} %`
                        : 'Contribution unitaire négative — ajuster le prix ou les coûts variables.'}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <svg viewBox={`0 0 ${beW} ${beH}`} className="w-full min-w-[420px] h-auto select-none">
                    {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                      const val = maxRevAxis * f;
                      const y = yForEur(val);
                      return (
                        <g key={f}>
                          <line x1={bePadL} y1={y} x2={beW - bePadR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                          <text
                            x={bePadL - 6}
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9.5"
                            fontFamily="monospace"
                            fill="#64748B"
                          >
                            {Math.round(val / 1000)}k
                          </text>
                        </g>
                      );
                    })}

                    {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                      const s = Math.round(maxSysAxis * f);
                      const x = xForSys(s);
                      return (
                        <text
                          key={f}
                          x={x}
                          y={beH - bePadB + 15}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="monospace"
                          fill="#64748B"
                        >
                          {s} sys
                        </text>
                      );
                    })}

                    {/* Fixed costs line */}
                    <line
                      x1={xForSys(0)}
                      y1={yForEur(metrics.fixedCostsMonthly)}
                      x2={xForSys(maxSysAxis)}
                      y2={yForEur(metrics.fixedCostsMonthly)}
                      stroke="#94A3B8"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={bePadL + 6}
                      y={yForEur(metrics.fixedCostsMonthly) - 5}
                      fontSize="9"
                      fontFamily="monospace"
                      fill="#475569"
                    >
                      Coûts fixes ({fmtCompactEur(metrics.fixedCostsMonthly)}/m)
                    </text>

                    {/* Total costs line */}
                    <line
                      x1={xForSys(0)}
                      y1={yForEur(metrics.fixedCostsMonthly)}
                      x2={xForSys(maxSysAxis)}
                      y2={yForEur(totalCostAtMaxSys)}
                      stroke="#DC2626"
                      strokeWidth="2.2"
                    />

                    {/* Revenue line */}
                    <line
                      x1={xForSys(0)}
                      y1={yForEur(0)}
                      x2={xForSys(maxSysAxis)}
                      y2={yForEur(maxSysAxis * state.avgPricePerSystemEur)}
                      stroke="#059669"
                      strokeWidth="2.4"
                    />

                    {/* Break-Even Point */}
                    {Number.isFinite(metrics.breakEvenSystems) &&
                      metrics.breakEvenSystems <= maxSysAxis && (
                        <g>
                          <line
                            x1={xForSys(metrics.breakEvenSystems)}
                            y1={yForEur(metrics.breakEvenRevenueMonthly)}
                            x2={xForSys(metrics.breakEvenSystems)}
                            y2={beH - bePadB}
                            stroke="#D97706"
                            strokeWidth="1.4"
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={xForSys(metrics.breakEvenSystems)}
                            cy={yForEur(metrics.breakEvenRevenueMonthly)}
                            r="5"
                            fill="#D97706"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                        </g>
                      )}

                    {/* Current Activity Marker */}
                    <line
                      x1={xForSys(state.systemsPerMonth)}
                      y1={bePadT}
                      x2={xForSys(state.systemsPerMonth)}
                      y2={beH - bePadB}
                      stroke="#0284C7"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <circle
                      cx={xForSys(state.systemsPerMonth)}
                      cy={yForEur(metrics.revenueMonthly)}
                      r="5"
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>

                <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Chiffre d’Affaires
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-red-600 inline-block" /> Coûts totaux
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> Point mort ({Number.isFinite(metrics.breakEvenSystems) ? metrics.breakEvenSystems.toFixed(1) : '—'} sys)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> Actuel ({state.systemsPerMonth} sys)
                  </span>
                </div>
              </div>

              {/* Sensitivity Levers */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Leviers d’Amélioration Rentabilité (Impact Net / an)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gain net annuel estimé après IS ({state.corporateTaxPct} %) sur la base actuelle.
                  </p>
                </div>

                <div className="divide-y divide-slate-200">
                  {sensitivityLevers.map((lev) => (
                    <div key={lev.label} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {lev.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{lev.hint}</div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                        +{fmtCompactEur(lev.deltaAnnual)}/an
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}

function fmtIntSpace(n: number): string {
  return Math.round(n).toLocaleString('fr-FR');
}
