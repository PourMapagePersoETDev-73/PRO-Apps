import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Car,
  Download,
  Factory,
  Plus,
  RotateCcw,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { FactoryCostCalculatorPanel } from './FactoryCostCalculatorPanel';
import { ModulflowMarginChartPanel } from './ModulflowMarginChartPanel';
import { SavedScenariosBar, type ScenarioCompareColumn } from './SavedScenariosBar';

interface SalaryCategoryInput {
  id: string;
  label: string;
  headcount: number;
  grossAnnualEur: number;
  employerChargesPct: number;
}

interface CompanyFinanceState {
  viewPeriod: 'monthly' | 'annual';
  pointsPerMonth: number;
  avgPointsPerSystem: number;
  avgPricePerPointEur: number;
  materialSharePct: number;
  transportPerSystemEur: number;
  fncWarrantyPct: number;
  categories: SalaryCategoryInput[];
  buildingAreaM2: number;
  buildingRentMonthlyEur: number;
  buildingEnergyMonthlyEur: number;
  buildingTaxesMaintMonthlyEur: number;
  fleetCarsCount: number;
  fleetCostPerCarMonthlyEur: number;
  opexCncLeasingMonthlyEur: number;
  opexToolingMaintMonthlyEur: number;
  opexSoftwareItMonthlyEur: number;
  opexTravelGeneralMonthlyEur: number;
  corporateTaxPct: number;
}

const STORAGE_KEY = 'hotrunner_company_finance_v2';
const SCENARIOS_STORAGE_KEY = 'hotrunner_company_finance_scenarios_v1';

const DEFAULT_FINANCE_STATE: CompanyFinanceState = {
  viewPeriod: 'monthly',
  pointsPerMonth: 180,
  avgPointsPerSystem: 6,
  avgPricePerPointEur: 2200,
  materialSharePct: 36,
  transportPerSystemEur: 1200,
  fncWarrantyPct: 1.8,
  categories: [
    { id: 'dirigeant', label: 'Dirigeant', headcount: 1, grossAnnualEur: 72000, employerChargesPct: 45 },
    { id: 'cadre', label: 'Cadre', headcount: 6, grossAnnualEur: 55000, employerChargesPct: 45 },
    { id: 'technicien', label: 'Technicien', headcount: 10, grossAnnualEur: 35000, employerChargesPct: 35 },
    { id: 'operateur', label: 'Opérateur / Employé', headcount: 5, grossAnnualEur: 26400, employerChargesPct: 25 },
  ],
  buildingAreaM2: 2200,
  buildingRentMonthlyEur: 14500,
  buildingEnergyMonthlyEur: 4800,
  buildingTaxesMaintMonthlyEur: 2900,
  fleetCarsCount: 9,
  fleetCostPerCarMonthlyEur: 1000,
  opexCncLeasingMonthlyEur: 18500,
  opexToolingMaintMonthlyEur: 6400,
  opexSoftwareItMonthlyEur: 3800,
  opexTravelGeneralMonthlyEur: 5200,
  corporateTaxPct: 25,
};

function computeFinanceMetrics(state: CompanyFinanceState) {
  const ptsPerMonth = Math.max(0, state.pointsPerMonth);
  const avgPtsPerSys = Math.max(1, state.avgPointsPerSystem || 6);
  const systemsPerMonth = ptsPerMonth / avgPtsPerSys;
  const avgPricePerSystemEur = state.avgPricePerPointEur * avgPtsPerSys;
  const transportPerPointEur = state.transportPerSystemEur / avgPtsPerSys;

  const revenueMonthly = ptsPerMonth * state.avgPricePerPointEur;
  const materialsMonthly = revenueMonthly * (state.materialSharePct / 100);
  const transportMonthly = systemsPerMonth * state.transportPerSystemEur;
  const fncMonthly = revenueMonthly * (state.fncWarrantyPct / 100);
  const variableCostsMonthly = materialsMonthly + transportMonthly + fncMonthly;

  const grossMarginMonthly = revenueMonthly - variableCostsMonthly;
  const grossMarginPct = revenueMonthly > 0 ? (grossMarginMonthly / revenueMonthly) * 100 : 0;

  // Payroll by socio-professional category
  const categoryBreakdown = state.categories.map((cat) => {
    const grossMonthlyPerPers = Math.max(0, cat.grossAnnualEur) / 12;
    const loadedPerPers = grossMonthlyPerPers * (1 + Math.max(0, cat.employerChargesPct) / 100);
    const grossMonthly = Math.max(0, cat.headcount) * grossMonthlyPerPers;
    const loadedMonthly = Math.max(0, cat.headcount) * loadedPerPers;
    return {
      ...cat,
      grossMonthlyPerPers,
      loadedPerPers,
      grossMonthly,
      loadedMonthly,
    };
  });
  const totalHeadcount = state.categories.reduce((s, c) => s + Math.max(0, c.headcount), 0);
  const payrollMonthly = categoryBreakdown.reduce((s, c) => s + c.loadedMonthly, 0);

  // Building
  const buildingMonthly =
    Math.max(0, state.buildingRentMonthlyEur) +
    Math.max(0, state.buildingEnergyMonthlyEur) +
    Math.max(0, state.buildingTaxesMaintMonthlyEur);

  // Fleet vehicles
  const fleetMonthly =
    Math.max(0, state.fleetCarsCount) * Math.max(0, state.fleetCostPerCarMonthlyEur);

  // Operating expenses (OPEX)
  const opexExclDeprMonthly =
    Math.max(0, state.opexToolingMaintMonthlyEur) +
    Math.max(0, state.opexSoftwareItMonthlyEur) +
    Math.max(0, state.opexTravelGeneralMonthlyEur);
  const cncDeprMonthly = Math.max(0, state.opexCncLeasingMonthlyEur);
  const totalOpexMonthly = opexExclDeprMonthly + cncDeprMonthly;

  // Fixed costs (for Break-Even)
  const fixedCostsMonthly = payrollMonthly + buildingMonthly + fleetMonthly + totalOpexMonthly;

  // EBITDA (EBE) = Gross Margin - Payroll - Building - Fleet - Cash OPEX
  const ebitdaMonthly =
    grossMarginMonthly - payrollMonthly - buildingMonthly - fleetMonthly - opexExclDeprMonthly;
  const ebitdaPct = revenueMonthly > 0 ? (ebitdaMonthly / revenueMonthly) * 100 : 0;

  // Operating Income (EBIT) before tax = EBE - CNC amortissement/leasing
  const ebitMonthly = ebitdaMonthly - cncDeprMonthly;
  const taxMonthly = ebitMonthly > 0 ? ebitMonthly * (state.corporateTaxPct / 100) : 0;
  const netProfitMonthly = ebitMonthly - taxMonthly;
  const netMarginPct = revenueMonthly > 0 ? (netProfitMonthly / revenueMonthly) * 100 : 0;

  // Per-point unit economics (core industry KPI)
  const unitVarCostPerPoint =
    state.avgPricePerPointEur * ((state.materialSharePct + state.fncWarrantyPct) / 100) +
    transportPerPointEur;
  const unitContributionPerPoint = state.avgPricePerPointEur - unitVarCostPerPoint;
  const fixedCostPerPoint = ptsPerMonth > 0 ? fixedCostsMonthly / ptsPerMonth : 0;
  const fullCostPerPoint = unitVarCostPerPoint + fixedCostPerPoint;
  const fleetCostPerPoint = ptsPerMonth > 0 ? fleetMonthly / ptsPerMonth : 0;
  const payrollCostPerPoint = ptsPerMonth > 0 ? payrollMonthly / ptsPerMonth : 0;
  const buildingCostPerPoint = ptsPerMonth > 0 ? buildingMonthly / ptsPerMonth : 0;
  const opexCostPerPoint = ptsPerMonth > 0 ? totalOpexMonthly / ptsPerMonth : 0;

  // Break-even (Point mort in points/month and systems/month)
  const breakEvenPoints =
    unitContributionPerPoint > 0 ? fixedCostsMonthly / unitContributionPerPoint : Infinity;
  const breakEvenSystems = Number.isFinite(breakEvenPoints) ? breakEvenPoints / avgPtsPerSys : Infinity;
  const breakEvenRevenueMonthly = Number.isFinite(breakEvenPoints)
    ? breakEvenPoints * state.avgPricePerPointEur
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
    ptsPerMonth,
    avgPtsPerSys,
    systemsPerMonth,
    avgPricePerSystemEur,
    transportPerPointEur,
    revenueMonthly,
    materialsMonthly,
    transportMonthly,
    fncMonthly,
    variableCostsMonthly,
    grossMarginMonthly,
    grossMarginPct,
    categoryBreakdown,
    totalHeadcount,
    payrollMonthly,
    buildingMonthly,
    fleetMonthly,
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
    unitVarCostPerPoint,
    unitContributionPerPoint,
    fixedCostPerPoint,
    fullCostPerPoint,
    fleetCostPerPoint,
    payrollCostPerPoint,
    buildingCostPerPoint,
    opexCostPerPoint,
    breakEvenPoints,
    breakEvenSystems,
    breakEvenRevenueMonthly,
    safetyMarginPct,
    revenuePerEmployeeAnnual,
    buildingCostPerM2Annual,
  };
}

function loadFinanceState(): CompanyFinanceState {
  if (typeof window === 'undefined') return DEFAULT_FINANCE_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FINANCE_STATE;
    const parsed = JSON.parse(raw) as Partial<CompanyFinanceState>;
    return {
      ...DEFAULT_FINANCE_STATE,
      ...parsed,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_FINANCE_STATE.categories,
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

function fmtIntSpace(n: number): string {
  return Math.round(n).toLocaleString('fr-FR');
}

const COMPARE_COLUMNS: ScenarioCompareColumn[] = [
  { key: 'pts', label: 'Points/m', align: 'right' },
  { key: 'price', label: '€/pt vente', align: 'right' },
  { key: 'fullCost', label: 'Coût/pt', align: 'right' },
  { key: 'hc', label: 'Eff.', align: 'right' },
  { key: 'fleet', label: 'Flotte/m', align: 'right' },
  { key: 'revAn', label: 'CA / an', align: 'right' },
  { key: 'netAn', label: 'Net / an', align: 'right' },
  { key: 'be', label: 'Pt mort', align: 'right' },
];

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

  const updateCategory = (id: string, patch: Partial<SalaryCategoryInput>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCategory = () => {
    const id = `cat-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { id, label: 'Nouvelle catégorie', headcount: 1, grossAnnualEur: 35000, employerChargesPct: 35 },
      ],
    }));
  };

  const removeCategory = (id: string) => {
    setState((prev) => {
      if (prev.categories.length <= 1) return prev;
      return { ...prev, categories: prev.categories.filter((c) => c.id !== id) };
    });
  };

  const mult = state.viewPeriod === 'annual' ? 12 : 1;
  const periodLabel = state.viewPeriod === 'annual' ? '/ an' : '/ mois';

  const metrics = useMemo(() => computeFinanceMetrics(state), [state]);

  // Waterfall steps (scaled by mult)
  const waterfallSteps = useMemo(() => {
    const rev = metrics.revenueMonthly * mult;
    const mat = metrics.materialsMonthly * mult;
    const trp = metrics.transportMonthly * mult;
    const fnc = metrics.fncMonthly * mult;
    const mb = metrics.grossMarginMonthly * mult;
    const sal = metrics.payrollMonthly * mult;
    const bat = metrics.buildingMonthly * mult;
    const flt = metrics.fleetMonthly * mult;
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
      { id: 'sal', label: 'Salaires chargés', start: mb - sal, end: mb, delta: -sal, kind: 'cost' as const, maxVal },
      { id: 'bat', label: 'Bâtiment', start: mb - sal - bat, end: mb - sal, delta: -bat, kind: 'cost' as const, maxVal },
      { id: 'flt', label: 'Flotte auto', start: mb - sal - bat - flt, end: mb - sal - bat, delta: -flt, kind: 'cost' as const, maxVal },
      { id: 'opex', label: 'Exploit. CNC', start: mb - sal - bat - flt - opex, end: mb - sal - bat - flt, delta: -opex, kind: 'cost' as const, maxVal },
      { id: 'tax', label: 'Impôt IS', start: net, end: net + tax, delta: -tax, kind: 'cost' as const, maxVal },
      { id: 'net', label: 'Résultat Net', start: Math.min(0, net), end: Math.max(0, net), delta: net, kind: net >= 0 ? ('profit' as const) : ('loss' as const), maxVal },
    ];
  }, [metrics, mult]);

  // Sensitivity Levers (annual net impact)
  const sensitivityLevers = useMemo(() => {
    const taxKeep = 1 - state.corporateTaxPct / 100;
    const pricePlus100 = state.pointsPerMonth * 100 * 12 * taxKeep;
    const volPlus10 = metrics.unitContributionPerPoint * (state.pointsPerMonth * 0.1) * 12 * taxKeep;
    const transportMinus25 = metrics.transportMonthly * 0.25 * 12 * taxKeep;
    const fleetMinus2 = Math.min(state.fleetCarsCount, 2) * state.fleetCostPerCarMonthlyEur * 12 * taxKeep;
    const fncMinus50 = metrics.fncMonthly * 0.5 * 12 * taxKeep;
    const energyMinus15 = state.buildingEnergyMonthlyEur * 0.15 * 12 * taxKeep;
    return [
      { label: 'Prix vente +100 € / point', deltaAnnual: pricePlus100, hint: `Sur ${state.pointsPerMonth} pts/mois` },
      { label: 'Volume livré +10 % (pts/m)', deltaAnnual: volPlus10, hint: `+${Math.round(state.pointsPerMonth * 0.1)} points/mois` },
      { label: 'Fret & Transport -25 %', deltaAnnual: transportMinus25, hint: 'Envoi direct Chine → client' },
      { label: 'Flotte auto : -2 voitures', deltaAnnual: fleetMinus2, hint: `${fmtEur(state.fleetCostPerCarMonthlyEur)}/mois / véhicule` },
      { label: 'Non-qualité / FNC -50 %', deltaAnnual: fncMinus50, hint: 'Standards CAO + contrôle amont' },
      { label: 'Énergie bâtiment -15 %', deltaAnnual: energyMinus15, hint: 'Récup. chaleur & compresseurs' },
    ];
  }, [
    metrics,
    state.corporateTaxPct,
    state.pointsPerMonth,
    state.fleetCarsCount,
    state.fleetCostPerCarMonthlyEur,
    state.buildingEnergyMonthlyEur,
  ]);

  const applyPreset = (
    id: 'nominal' | 'runipsys_2025' | 'k2025' | 'growth' | 'freight_crisis'
  ) => {
    if (id === 'nominal') {
      setState((prev) => ({ ...DEFAULT_FINANCE_STATE, viewPeriod: prev.viewPeriod }));
    } else if (id === 'runipsys_2025') {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        pointsPerMonth: 144,
        avgPricePerPointEur: 2200,
        materialSharePct: 36,
        transportPerSystemEur: 2000,
        fleetCarsCount: 9,
        fleetCostPerCarMonthlyEur: 1000,
        categories: [
          { id: 'dirigeant', label: 'Dirigeant', headcount: 1, grossAnnualEur: 72000, employerChargesPct: 45 },
          { id: 'cadre', label: 'Cadre', headcount: 8, grossAnnualEur: 55000, employerChargesPct: 45 },
          { id: 'technicien', label: 'Technicien', headcount: 14, grossAnnualEur: 35000, employerChargesPct: 35 },
          { id: 'operateur', label: 'Opérateur / Employé', headcount: 9, grossAnnualEur: 26400, employerChargesPct: 25 },
        ],
      }));
    } else if (id === 'k2025') {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        pointsPerMonth: 210,
        avgPricePerPointEur: 1800,
        materialSharePct: 32,
        transportPerSystemEur: 1500,
        fncWarrantyPct: 1.2,
        fleetCarsCount: 8,
      }));
    } else if (id === 'growth') {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        pointsPerMonth: 225,
        transportPerSystemEur: 1100,
        fncWarrantyPct: 1.5,
        fleetCarsCount: 10,
      }));
    } else {
      setState((prev) => ({
        ...DEFAULT_FINANCE_STATE,
        viewPeriod: prev.viewPeriod,
        pointsPerMonth: 150,
        materialSharePct: 39,
        transportPerSystemEur: 2000,
        buildingEnergyMonthlyEur: 6200,
        fleetCarsCount: 8,
      }));
    }
  };

  const handleExportCsv = () => {
    const revDenom = metrics.revenueMonthly || 1;
    const ptsDenom = metrics.ptsPerMonth || 1;
    const rows = [
      ['Indicateur', 'Valeur'],
      ['Points d injection / mois', String(state.pointsPerMonth)],
      ['Points moyens / systeme', String(state.avgPointsPerSystem)],
      ['Systemes equivalents / mois', metrics.systemsPerMonth.toFixed(1)],
      ['Prix de vente moyen (EUR / point)', String(state.avgPricePerPointEur)],
      ['Cout de revient complet (EUR / point)', metrics.fullCostPerPoint.toFixed(0)],
      ['Point mort (points / mois)', Number.isFinite(metrics.breakEvenPoints) ? metrics.breakEvenPoints.toFixed(1) : 'N/A'],
      [''],
      ['Poste', 'Mensuel (EUR)', 'Annuel (EUR)', 'EUR / point', 'Part du CA (%)'],
      ['Chiffre d affaires', metrics.revenueMonthly.toFixed(0), (metrics.revenueMonthly * 12).toFixed(0), state.avgPricePerPointEur.toFixed(0), '100.0'],
      ['Achats Matieres & Composants', (-metrics.materialsMonthly).toFixed(0), (-metrics.materialsMonthly * 12).toFixed(0), (-metrics.materialsMonthly / ptsDenom).toFixed(0), (-state.materialSharePct).toFixed(1)],
      ['Transport Chine / Europe', (-metrics.transportMonthly).toFixed(0), (-metrics.transportMonthly * 12).toFixed(0), (-metrics.transportPerPointEur).toFixed(0), ((-metrics.transportMonthly / revDenom) * 100).toFixed(1)],
      ['SAV & Non-Qualite FNC', (-metrics.fncMonthly).toFixed(0), (-metrics.fncMonthly * 12).toFixed(0), (-metrics.fncMonthly / ptsDenom).toFixed(0), (-state.fncWarrantyPct).toFixed(1)],
      ['Marge Brute', metrics.grossMarginMonthly.toFixed(0), (metrics.grossMarginMonthly * 12).toFixed(0), metrics.unitContributionPerPoint.toFixed(0), metrics.grossMarginPct.toFixed(1)],
      ['Charge Salariale Totale (categories)', (-metrics.payrollMonthly).toFixed(0), (-metrics.payrollMonthly * 12).toFixed(0), (-metrics.payrollCostPerPoint).toFixed(0), ((-metrics.payrollMonthly / revDenom) * 100).toFixed(1)],
      ['Cout Batiment (Loyer + Energie + Taxes)', (-metrics.buildingMonthly).toFixed(0), (-metrics.buildingMonthly * 12).toFixed(0), (-metrics.buildingCostPerPoint).toFixed(0), ((-metrics.buildingMonthly / revDenom) * 100).toFixed(1)],
      [`Flotte Vehicules (${state.fleetCarsCount} voitures x ${state.fleetCostPerCarMonthlyEur} EUR/m)`, (-metrics.fleetMonthly).toFixed(0), (-metrics.fleetMonthly * 12).toFixed(0), (-metrics.fleetCostPerPoint).toFixed(0), ((-metrics.fleetMonthly / revDenom) * 100).toFixed(1)],
      ['Cout Exploitation & CNC', (-metrics.totalOpexMonthly).toFixed(0), (-metrics.totalOpexMonthly * 12).toFixed(0), (-metrics.opexCostPerPoint).toFixed(0), ((-metrics.totalOpexMonthly / revDenom) * 100).toFixed(1)],
      ['EBE (EBITDA)', metrics.ebitdaMonthly.toFixed(0), (metrics.ebitdaMonthly * 12).toFixed(0), (metrics.ebitdaMonthly / ptsDenom).toFixed(0), metrics.ebitdaPct.toFixed(1)],
      ['Resultat Net apres IS', metrics.netProfitMonthly.toFixed(0), (metrics.netProfitMonthly * 12).toFixed(0), (metrics.netProfitMonthly / ptsDenom).toFixed(0), metrics.netMarginPct.toFixed(1)],
      [''],
      ['Categorie salariale', 'Effectif', 'Brut annuel (EUR)', 'Charges (%)', 'Cout charge / mois (EUR)'],
      ...metrics.categoryBreakdown.map((c) => [
        c.label,
        String(c.headcount),
        String(c.grossAnnualEur),
        `${c.employerChargesPct}%`,
        c.loadedMonthly.toFixed(0),
      ]),
    ];
    const csv = `\uFEFF${rows.map((r) => r.join(';')).join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_rentabilite_${state.pointsPerMonth}pts.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Break-Even SVG Coordinates (X-axis in points/month)
  const beW = 540;
  const beH = 230;
  const bePadL = 56;
  const bePadR = 20;
  const bePadT = 18;
  const bePadB = 34;
  const bePlotW = beW - bePadL - bePadR;
  const bePlotH = beH - bePadT - bePadB;
  const maxPtsAxis = Math.max(
    260,
    Math.ceil(
      (Math.max(
        state.pointsPerMonth,
        Number.isFinite(metrics.breakEvenPoints) ? metrics.breakEvenPoints * 1.15 : 0
      ) *
        1.35) /
        20
    ) * 20
  );
  const maxRevAxis = Math.max(
    maxPtsAxis * state.avgPricePerPointEur,
    metrics.fixedCostsMonthly * 1.4,
    100000
  );
  const xForPts = (p: number) => bePadL + (Math.min(maxPtsAxis, Math.max(0, p)) / maxPtsAxis) * bePlotW;
  const yForEur = (eur: number) =>
    bePadT + bePlotH - (Math.min(maxRevAxis, Math.max(0, eur)) / maxRevAxis) * bePlotH;
  const totalCostAtMaxPts = metrics.fixedCostsMonthly + metrics.unitVarCostPerPoint * maxPtsAxis;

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
          {/* Preset Scenarios & Live Summary Strip */}
          <div className="bg-slate-100/90 border-b border-slate-200">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
                <span className="font-bold text-sky-900">
                  {state.pointsPerMonth} pts/mois
                </span>
                <span className="text-slate-400">
                  (≈ {metrics.systemsPerMonth.toFixed(1)} syst.)
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-bold text-slate-950">
                  {metrics.totalHeadcount} salariés
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{state.fleetCarsCount} voitures ({fmtCompactEur(metrics.fleetMonthly)}/m)</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>Coût {fmtEur(metrics.fullCostPerPoint)}/pt</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className={`font-bold ${
                    metrics.netProfitMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  Net {metrics.netMarginPct.toFixed(1)} %
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 mr-1">Modèles :</span>
                {[
                  { id: 'nominal', label: 'Nominal (180 pts/m)' },
                  { id: 'runipsys_2025', label: 'Runipsys 2025 (144 pts · 32p)' },
                  { id: 'k2025', label: 'Cible K2025 (1 800 €/pt)' },
                  { id: 'growth', label: 'Croissance (225 pts/m)' },
                  { id: 'freight_crisis', label: 'Tension Fret' },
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

          {/* Main Layout */}
          <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
            {/* Saved Scenarios Manager */}
            <SavedScenariosBar<CompanyFinanceState>
              storageKey={SCENARIOS_STORAGE_KEY}
              currentState={state}
              onLoad={setState}
              exportFilePrefix="gestion-entreprise-hotrunner"
              compareColumns={COMPARE_COLUMNS}
              formatMetrics={(data) => {
                const m = computeFinanceMetrics(data);
                return {
                  pts: `${data.pointsPerMonth}`,
                  price: fmtEur(data.avgPricePerPointEur),
                  fullCost: fmtEur(m.fullCostPerPoint),
                  hc: `${m.totalHeadcount}`,
                  fleet: fmtCompactEur(m.fleetMonthly),
                  revAn: fmtCompactEur(m.revenueMonthly * 12),
                  netAn: fmtCompactEur(m.netProfitMonthly * 12),
                  be: Number.isFinite(m.breakEvenPoints) ? `${m.breakEvenPoints.toFixed(0)} pts` : '—',
                };
              }}
            />

            <div className="flex flex-col xl:flex-row gap-6 items-start">
              {/* LEFT CONTROLS (410px) */}
              <aside className="w-full xl:w-[410px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {/* 1. Activité en Points d'injection & Coûts Variables */}
                <div className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-sky-700" />
                      1. Activité (Points), Matière &amp; Fret
                    </h2>
                    <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                      CA {fmtCompactEur(metrics.revenueMonthly)}/m
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-700 font-semibold">Points d’injection / mois</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={2000}
                          step={6}
                          value={state.pointsPerMonth}
                          onChange={(e) =>
                            updateState({
                              pointsPerMonth: Math.max(0, Math.round(Number(e.target.value) || 0)),
                            })
                          }
                          className="w-20 px-2 py-0.5 text-right font-mono font-bold text-sky-900 tabular-nums border border-sky-300 bg-sky-50 rounded"
                        />
                        <span className="text-[11px] font-mono text-slate-500">pts</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={400}
                      step={5}
                      value={Math.min(400, state.pointsPerMonth)}
                      onChange={(e) => updateState({ pointsPerMonth: Number(e.target.value) })}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>≈ {metrics.systemsPerMonth.toFixed(1)} systèmes / mois</span>
                      <span>{(state.pointsPerMonth * 12).toLocaleString('fr-FR')} pts / an</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-700 font-medium">Prix vente moyen / point</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={500}
                          max={6000}
                          step={50}
                          value={state.avgPricePerPointEur}
                          onChange={(e) =>
                            updateState({
                              avgPricePerPointEur: Math.max(100, Number(e.target.value) || 100),
                            })
                          }
                          className="w-20 px-2 py-0.5 text-right font-mono font-bold text-slate-900 tabular-nums border border-slate-300 rounded"
                        />
                        <span className="text-[11px] font-mono text-slate-500">€/pt</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1200}
                      max={4000}
                      step={50}
                      value={Math.min(4000, Math.max(1200, state.avgPricePerPointEur))}
                      onChange={(e) => updateState({ avgPricePerPointEur: Number(e.target.value) })}
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>Soit {fmtEur(metrics.avgPricePerSystemEur)} / syst.</span>
                      <span>Base {state.avgPointsPerSystem} pts/syst.</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Pts / syst.
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={64}
                        step={1}
                        value={state.avgPointsPerSystem}
                        onChange={(e) =>
                          updateState({
                            avgPointsPerSystem: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full px-2 py-1.5 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Achats (% CA)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={80}
                        step={1}
                        value={state.materialSharePct}
                        onChange={(e) =>
                          updateState({
                            materialSharePct: Math.max(5, Math.min(80, Number(e.target.value) || 35)),
                          })
                        }
                        className="w-full px-2 py-1.5 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Fret (€/syst.)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={6000}
                        step={100}
                        value={state.transportPerSystemEur}
                        onChange={(e) =>
                          updateState({
                            transportPerSystemEur: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 text-right text-xs font-mono font-bold tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums -mt-1.5 text-right">
                    Fret ≈ {fmtEur(metrics.transportPerPointEur)} / point
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">SAV &amp; Non-Qualité (FNC)</span>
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

                {/* 2. Charge Salariale par Catégories */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-700" />
                      2. Salaires par Catégories ({metrics.totalHeadcount} p.)
                    </h2>
                    <span className="text-xs font-mono font-bold text-indigo-800 tabular-nums">
                      {fmtCompactEur(metrics.payrollMonthly)}/m
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-1.5 text-[10px] font-semibold text-slate-500 px-1">
                    <span className="col-span-4">Catégorie</span>
                    <span className="col-span-2 text-center">Eff.</span>
                    <span className="col-span-3 text-right">Brut/an (€)</span>
                    <span className="col-span-2 text-center">Ch. %</span>
                    <span className="col-span-1" />
                  </div>

                  <div className="space-y-2">
                    {metrics.categoryBreakdown.map((cat) => (
                      <div
                        key={cat.id}
                        className="bg-slate-50 border border-slate-200 rounded-md p-2 space-y-1"
                      >
                        <div className="grid grid-cols-12 gap-1.5 items-center text-xs">
                          <input
                            type="text"
                            aria-label="Nom catégorie"
                            value={cat.label}
                            onChange={(e) => updateCategory(cat.id, { label: e.target.value })}
                            className="col-span-4 px-1.5 py-1 font-semibold text-slate-900 bg-white border border-slate-300 rounded text-[11px]"
                          />
                          <input
                            type="number"
                            aria-label={`Effectif ${cat.label}`}
                            min={0}
                            max={200}
                            value={cat.headcount}
                            onChange={(e) =>
                              updateCategory(cat.id, {
                                headcount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                              })
                            }
                            className="col-span-2 px-1 py-1 text-center font-mono font-bold tabular-nums border border-slate-300 rounded bg-white text-[11px]"
                          />
                          <input
                            type="number"
                            aria-label={`Salaire brut annuel ${cat.label}`}
                            min={0}
                            step={1000}
                            value={cat.grossAnnualEur}
                            onChange={(e) =>
                              updateCategory(cat.id, {
                                grossAnnualEur: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="col-span-3 px-1.5 py-1 text-right font-mono font-bold tabular-nums border border-slate-300 rounded bg-white text-[11px]"
                          />
                          <input
                            type="number"
                            aria-label={`Charges patronales ${cat.label}`}
                            min={0}
                            max={100}
                            step={1}
                            value={cat.employerChargesPct}
                            onChange={(e) =>
                              updateCategory(cat.id, {
                                employerChargesPct: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="col-span-2 px-1 py-1 text-center font-mono font-semibold tabular-nums border border-slate-300 rounded bg-white text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => removeCategory(cat.id)}
                            disabled={state.categories.length <= 1}
                            aria-label={`Supprimer ${cat.label}`}
                            className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-500 px-0.5">
                          <span>Brut {fmtEur(cat.grossMonthlyPerPers)}/m · Chargé {fmtEur(cat.loadedPerPers)}/m</span>
                          <span className="font-bold text-slate-700">{fmtCompactEur(cat.loadedMonthly)}/m</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={addCategory}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Ajouter une catégorie</span>
                    </button>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {fmtEur(metrics.payrollCostPerPoint)} / point
                    </span>
                  </div>
                </div>

                {/* 3. Flotte Véhicules (LLD / Leasing) */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-amber-700" />
                      3. Flotte Véhicules (Location LLD)
                    </h2>
                    <span className="text-xs font-mono font-bold text-amber-800 tabular-nums">
                      {fmtCompactEur(metrics.fleetMonthly)}/m
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Nombre de voitures
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={1}
                        value={state.fleetCarsCount}
                        onChange={(e) =>
                          updateState({
                            fleetCarsCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-right font-mono font-bold tabular-nums border border-amber-300 bg-amber-50 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Coût / voiture (€/mois)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        step={50}
                        value={state.fleetCostPerCarMonthlyEur}
                        onChange={(e) =>
                          updateState({
                            fleetCostPerCarMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-right font-mono font-bold tabular-nums border border-amber-300 bg-amber-50 rounded"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                    <span>{fmtEur(metrics.fleetMonthly * 12)} / an</span>
                    <span>{fmtEur(metrics.fleetCostPerPoint)} / point</span>
                  </div>
                </div>

                {/* 4. Coût Bâtiment */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-teal-700" />
                      4. Coût Bâtiment ({fmtIntSpace(state.buildingAreaM2)} m²)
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

                {/* 5. Coûts d'Exploitation */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Factory className="w-3.5 h-3.5 text-violet-700" />
                      5. Exploitation &amp; Parc CNC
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
                      {fmtEur(state.avgPricePerPointEur)}/pt · {state.pointsPerMonth} pts/m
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
                      {fmtEur(metrics.unitContributionPerPoint)} / point
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-medium text-slate-500">
                      Coût de revient complet / point
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span
                        className={`text-2xl font-mono font-bold tabular-nums ${
                          metrics.fullCostPerPoint <= state.avgPricePerPointEur
                            ? 'text-slate-950'
                            : 'text-rose-700'
                        }`}
                      >
                        {fmtEur(metrics.fullCostPerPoint)}
                      </span>
                      <span className="text-xs font-mono text-slate-500">/ pt</span>
                    </div>
                    <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                      Fixes {fmtEur(metrics.fixedCostPerPoint)}/pt (flotte {fmtEur(metrics.fleetCostPerPoint)})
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
                      {Number.isFinite(metrics.breakEvenPoints)
                        ? `${metrics.breakEvenPoints.toFixed(0)} pts/m (${metrics.breakEvenSystems.toFixed(1)} sys)`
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
                        EBE (EBITDA) : <strong className="text-slate-900 font-mono">{fmtCompactEur(metrics.ebitdaMonthly * mult)}</strong> ({metrics.ebitdaPct.toFixed(1)} % CA) · Flotte incluse ({state.fleetCarsCount} voitures)
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      CA/sal. : {fmtCompactEur(metrics.revenuePerEmployeeAnnual)}/an · Bât. {fmtEur(metrics.buildingCostPerM2Annual)}/m²/an
                    </span>
                  </div>

                  {/* Stacked 100% Revenue Allocation Bar */}
                  <div className="space-y-2">
                    <div className="h-7 w-full rounded overflow-hidden flex border border-slate-200 bg-slate-100">
                      {[
                        { label: 'Matières & Fret', val: metrics.materialsMonthly + metrics.transportMonthly + metrics.fncMonthly, color: '#64748B' },
                        { label: 'Salaires chargés', val: metrics.payrollMonthly, color: '#4338CA' },
                        { label: 'Bâtiment', val: metrics.buildingMonthly, color: '#0F766E' },
                        { label: 'Flotte auto', val: metrics.fleetMonthly, color: '#B45309' },
                        { label: 'Exploitation CNC', val: metrics.totalOpexMonthly, color: '#7C3AED' },
                        { label: 'Impôt IS', val: metrics.taxMonthly, color: '#EAB308' },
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
                        { label: 'Salaires', pct: (metrics.payrollMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#4338CA' },
                        { label: 'Bâtiment', pct: (metrics.buildingMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#0F766E' },
                        { label: `Flotte (${state.fleetCarsCount})`, pct: (metrics.fleetMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#B45309' },
                        { label: 'Exploit. CNC', pct: (metrics.totalOpexMonthly / Math.max(1, metrics.revenueMonthly)) * 100, color: '#7C3AED' },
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
                    <svg viewBox="0 0 880 230" className="w-full min-w-[720px] h-auto select-none">
                      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = 22 + (1 - frac) * 165;
                        return (
                          <line
                            key={frac}
                            x1={16}
                            y1={y}
                            x2={866}
                            y2={y}
                            stroke="#E2E8F0"
                            strokeWidth="1"
                          />
                        );
                      })}
                      {waterfallSteps.map((step, idx) => {
                        const colW = 76;
                        const x = 22 + idx * colW;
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
                                  : step.id === 'flt'
                                    ? '#D97706'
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
                              fontSize="9.3"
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
                              fontSize="8.6"
                              fontWeight="600"
                              fill="#475569"
                            >
                              {step.label.split(' ')[0]}
                            </text>
                            <text
                              x={x + barW / 2}
                              y={216}
                              textAnchor="middle"
                              fontSize="8.1"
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

                {/* Système type Modulflow 6 pts : Coût, Marge & Répartition des frais */}
                <ModulflowMarginChartPanel
                  activeScenario={{
                    scenarioLabel: 'Scénario actif',
                    pointsPerMonth: state.pointsPerMonth,
                    avgPointsPerSystem: state.avgPointsPerSystem,
                    avgPricePerPointEur: state.avgPricePerPointEur,
                    materialSharePct: state.materialSharePct,
                    transportPerSystemEur: state.transportPerSystemEur,
                    payrollMonthly: metrics.payrollMonthly,
                    buildingMonthly: metrics.buildingMonthly,
                    fleetMonthly: metrics.fleetMonthly,
                    fleetCarsCount: state.fleetCarsCount,
                    opexCncLeasingMonthly: metrics.cncDeprMonthly,
                    opexOtherMonthly: metrics.opexExclDeprMonthly,
                    fncMonthly: metrics.fncMonthly,
                    totalHeadcount: metrics.totalHeadcount,
                    globalBreakEvenPoints: metrics.breakEvenPoints,
                  }}
                />

                {/* Bottom 2-Col: Break-Even Curve + Sensitivity Levers */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Break-Even SVG */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Seuil de Rentabilité (Point Mort en points / mois)
                        </h3>
                        <p className="text-xs text-slate-500">
                          {Number.isFinite(metrics.breakEvenPoints)
                            ? `Point mort à ${metrics.breakEvenPoints.toFixed(0)} pts/mois (≈ ${metrics.breakEvenSystems.toFixed(
                                1
                              )} syst. · ${fmtCompactEur(
                                metrics.breakEvenRevenueMonthly
                              )}) · Marge sécurité ${metrics.safetyMarginPct.toFixed(1)} %`
                            : 'Contribution par point négative — ajuster le prix ou les coûts variables.'}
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
                          const p = Math.round(maxPtsAxis * f);
                          const x = xForPts(p);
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
                              {p} pts
                            </text>
                          );
                        })}

                        {/* Fixed costs line */}
                        <line
                          x1={xForPts(0)}
                          y1={yForEur(metrics.fixedCostsMonthly)}
                          x2={xForPts(maxPtsAxis)}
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
                          x1={xForPts(0)}
                          y1={yForEur(metrics.fixedCostsMonthly)}
                          x2={xForPts(maxPtsAxis)}
                          y2={yForEur(totalCostAtMaxPts)}
                          stroke="#DC2626"
                          strokeWidth="2.2"
                        />

                        {/* Revenue line */}
                        <line
                          x1={xForPts(0)}
                          y1={yForEur(0)}
                          x2={xForPts(maxPtsAxis)}
                          y2={yForEur(maxPtsAxis * state.avgPricePerPointEur)}
                          stroke="#059669"
                          strokeWidth="2.4"
                        />

                        {/* Break-Even Point */}
                        {Number.isFinite(metrics.breakEvenPoints) &&
                          metrics.breakEvenPoints <= maxPtsAxis && (
                            <g>
                              <line
                                x1={xForPts(metrics.breakEvenPoints)}
                                y1={yForEur(metrics.breakEvenRevenueMonthly)}
                                x2={xForPts(metrics.breakEvenPoints)}
                                y2={beH - bePadB}
                                stroke="#D97706"
                                strokeWidth="1.4"
                                strokeDasharray="3 3"
                              />
                              <circle
                                cx={xForPts(metrics.breakEvenPoints)}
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
                          x1={xForPts(state.pointsPerMonth)}
                          y1={bePadT}
                          x2={xForPts(state.pointsPerMonth)}
                          y2={beH - bePadB}
                          stroke="#0284C7"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        <circle
                          cx={xForPts(state.pointsPerMonth)}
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
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> Point mort ({Number.isFinite(metrics.breakEvenPoints) ? `${metrics.breakEvenPoints.toFixed(0)} pts` : '—'})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> Actuel ({state.pointsPerMonth} pts)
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
