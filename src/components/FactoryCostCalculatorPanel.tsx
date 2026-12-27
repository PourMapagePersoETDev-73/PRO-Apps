import { useEffect, useMemo, useState } from 'react';
import { Calculator, Car, Download, FileSpreadsheet, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';
import { SavedScenariosBar, type ScenarioCompareColumn } from './SavedScenariosBar';

interface LaborCategoryRow {
  id: string;
  name: string;
  headcount: number;
  grossMonthlyEur: number;
  employerChargesPct: number;
}

interface FixedCostRow {
  id: string;
  label: string;
  monthlyEur: number;
}

interface FactoryCostState {
  hoursPerYearPerPerson: number;
  salaryMonthsPerYear: number;
  otherCostPerPersonMonthly: number;
  pointsPerMonth: number;
  fleetCarsCount: number;
  fleetCostPerCarMonthlyEur: number;
  selectedCategoryId: string;
  calcHours: number;
  calcPeople: number;
  categories: LaborCategoryRow[];
  fixedCosts: FixedCostRow[];
}

const STORAGE_KEY = 'hotrunner_factory_cost_calc_v2';
const SCENARIOS_STORAGE_KEY = 'hotrunner_factory_cost_scenarios_v1';
const SOURCE_CSV_URL = '/assets/aistudio/Calculateur_prix_de_revient_usine_-_Usine_f7b2636e.csv';

const DEFAULT_FACTORY_COST_STATE: FactoryCostState = {
  hoursPerYearPerPerson: 1500,
  salaryMonthsPerYear: 12,
  otherCostPerPersonMonthly: 200,
  pointsPerMonth: 150,
  fleetCarsCount: 0,
  fleetCostPerCarMonthlyEur: 1000,
  selectedCategoryId: 'technicien',
  calcHours: 8,
  calcPeople: 1,
  categories: [
    { id: 'dirigeant', name: 'Dirigeant', headcount: 1, grossMonthlyEur: 6000, employerChargesPct: 45 },
    { id: 'cadre', name: 'Cadre', headcount: 5, grossMonthlyEur: 5000, employerChargesPct: 45 },
    { id: 'technicien', name: 'Technicien', headcount: 4, grossMonthlyEur: 2800, employerChargesPct: 35 },
    { id: 'operateur', name: 'Opérateur', headcount: 2, grossMonthlyEur: 2200, employerChargesPct: 25 },
  ],
  fixedCosts: [
    { id: 'rent', label: 'Location bâtiment', monthlyEur: 10000 },
    { id: 'energy', label: 'Énergie', monthlyEur: 0 },
    { id: 'machines', label: 'Machines (amortissement, leasing)', monthlyEur: 0 },
    { id: 'maintenance', label: 'Maintenance', monthlyEur: 0 },
    { id: 'insurance', label: 'Assurances', monthlyEur: 0 },
    { id: 'others', label: 'Autres (logiciels, comptabilité…)', monthlyEur: 0 },
  ],
};

const RUNIPSYS_PRESET_STATE: FactoryCostState = {
  ...DEFAULT_FACTORY_COST_STATE,
  pointsPerMonth: 144,
  fleetCarsCount: 9,
  fleetCostPerCarMonthlyEur: 1000,
  categories: [
    { id: 'dirigeant', name: 'Dirigeant', headcount: 1, grossMonthlyEur: 6000, employerChargesPct: 45 },
    { id: 'cadre', name: 'Cadre', headcount: 6, grossMonthlyEur: Math.round(55000 / 12), employerChargesPct: 45 },
    { id: 'technicien', name: 'Technicien', headcount: 10, grossMonthlyEur: Math.round(35000 / 12), employerChargesPct: 35 },
    { id: 'operateur', name: 'Opérateur', headcount: 5, grossMonthlyEur: 2200, employerChargesPct: 25 },
  ],
};

function computeFactoryCost(state: FactoryCostState) {
  const hYear = Math.max(1, state.hoursPerYearPerPerson || 1);
  const monthsSal = Math.max(1, state.salaryMonthsPerYear || 1);
  const otherPers = Math.max(0, state.otherCostPerPersonMonthly || 0);
  const ptsPerMonth = Math.max(0, state.pointsPerMonth || 0);
  const fleetMonthly =
    Math.max(0, state.fleetCarsCount || 0) * Math.max(0, state.fleetCostPerCarMonthlyEur || 0);

  const totalHeadcount = state.categories.reduce((s, c) => s + Math.max(0, c.headcount), 0);
  const baseFixedMonthly = state.fixedCosts.reduce((s, f) => s + Math.max(0, f.monthlyEur), 0);
  const totalFixedMonthly = baseFixedMonthly + fleetMonthly;
  const totalFixedAnnual = totalFixedMonthly * 12;
  const totalHoursYear = totalHeadcount * hYear;
  const totalHoursMonth = totalHoursYear / 12;
  const fixedCostPerWorkedHour = totalHoursYear > 0 ? totalFixedAnnual / totalHoursYear : 0;

  const rows = state.categories.map((c) => {
    const hc = Math.max(0, c.headcount);
    const gross = Math.max(0, c.grossMonthlyEur);
    const charges = Math.max(0, c.employerChargesPct);
    const companyCostPerPersonMonthly = gross * (1 + charges / 100) + otherPers;
    const totalCategoryMonthly = companyCostPerPersonMonthly * hc;
    const hourlySalaryCost = (companyCostPerPersonMonthly * monthsSal) / hYear;
    const cost8h = hourlySalaryCost * 8;
    const hourlyFullCost = hourlySalaryCost + fixedCostPerWorkedHour;
    return {
      ...c,
      grossAnnualEur: gross * monthsSal,
      companyCostPerPersonMonthly,
      totalCategoryMonthly,
      hourlySalaryCost,
      cost8h,
      hourlyFullCost,
    };
  });

  const totalPayrollMonthly = rows.reduce((s, r) => s + r.totalCategoryMonthly, 0);
  const totalPayrollAnnual = totalPayrollMonthly * monthsSal;
  const totalCostMonthly = totalPayrollMonthly + totalFixedMonthly;
  const totalCostAnnual = totalPayrollAnnual + totalFixedAnnual;
  const avgHourlyCost = totalHoursYear > 0 ? totalCostAnnual / totalHoursYear : 0;

  const costPerPointMonthly = ptsPerMonth > 0 ? totalCostMonthly / ptsPerMonth : 0;
  const payrollPerPointMonthly = ptsPerMonth > 0 ? totalPayrollMonthly / ptsPerMonth : 0;
  const fixedPerPointMonthly = ptsPerMonth > 0 ? totalFixedMonthly / ptsPerMonth : 0;
  const fleetPerPointMonthly = ptsPerMonth > 0 ? fleetMonthly / ptsPerMonth : 0;
  const hoursPerPoint = ptsPerMonth > 0 ? totalHoursMonth / ptsPerMonth : 0;

  const activeRow =
    rows.find((r) => r.id === state.selectedCategoryId) ?? rows[0] ?? null;
  const hours = Math.max(0, state.calcHours);
  const people = Math.max(0, state.calcPeople);
  const simSalaryCost = activeRow ? activeRow.hourlySalaryCost * hours * people : 0;
  const simFullCost = activeRow ? activeRow.hourlyFullCost * hours * people : 0;
  const simFixedShare = simFullCost - simSalaryCost;

  return {
    rows,
    totalHeadcount,
    totalHoursYear,
    totalPayrollMonthly,
    baseFixedMonthly,
    fleetMonthly,
    totalFixedMonthly,
    totalCostMonthly,
    totalCostAnnual,
    fixedCostPerWorkedHour,
    avgHourlyCost,
    costPerPointMonthly,
    payrollPerPointMonthly,
    fixedPerPointMonthly,
    fleetPerPointMonthly,
    hoursPerPoint,
    activeRow,
    simSalaryCost,
    simFullCost,
    simFixedShare,
  };
}

function loadFactoryCostState(): FactoryCostState {
  if (typeof window === 'undefined') return DEFAULT_FACTORY_COST_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FACTORY_COST_STATE;
    const parsed = JSON.parse(raw) as Partial<FactoryCostState>;
    return {
      ...DEFAULT_FACTORY_COST_STATE,
      ...parsed,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : DEFAULT_FACTORY_COST_STATE.categories,
      fixedCosts:
        Array.isArray(parsed.fixedCosts) && parsed.fixedCosts.length > 0
          ? parsed.fixedCosts
          : DEFAULT_FACTORY_COST_STATE.fixedCosts,
    };
  } catch {
    return DEFAULT_FACTORY_COST_STATE;
  }
}

function fmtEur(n: number, decimals = 0): string {
  return `${n.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} €`;
}

const COMPARE_COLUMNS: ScenarioCompareColumn[] = [
  { key: 'pts', label: 'Points/m', align: 'right' },
  { key: 'hc', label: 'Eff.', align: 'right' },
  { key: 'fleet', label: 'Flotte/m', align: 'right' },
  { key: 'totalM', label: 'Total/m', align: 'right' },
  { key: 'avgH', label: '€/h moy.', align: 'right' },
  { key: 'perPt', label: '€/point', align: 'right' },
];

export function FactoryCostCalculatorPanel() {
  const [state, setState] = useState<FactoryCostState>(loadFactoryCostState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const computed = useMemo(() => computeFactoryCost(state), [state]);

  const updateCategory = (id: string, patch: Partial<LaborCategoryRow>) => {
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
        { id, name: 'Nouvelle catégorie', headcount: 1, grossMonthlyEur: 2917, employerChargesPct: 35 },
      ],
    }));
  };

  const removeCategory = (id: string) => {
    setState((prev) => {
      if (prev.categories.length <= 1) return prev;
      const next = prev.categories.filter((c) => c.id !== id);
      return {
        ...prev,
        categories: next,
        selectedCategoryId: prev.selectedCategoryId === id ? next[0].id : prev.selectedCategoryId,
      };
    });
  };

  const updateFixedCost = (id: string, patch: Partial<FixedCostRow>) => {
    setState((prev) => ({
      ...prev,
      fixedCosts: prev.fixedCosts.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleExportCsv = () => {
    const sep = ';';
    const lines: string[] = [
      `Prix de revient usine${sep}`,
      `Points produits / mois${sep}${state.pointsPerMonth}`,
      `Coût total par mois${sep}${Math.round(computed.totalCostMonthly)} €`,
      `Coût total par an${sep}${Math.round(computed.totalCostAnnual)} €`,
      `Coût moyen par heure travaillée${sep}${computed.avgHourlyCost.toFixed(2).replace('.', ',')} €`,
      `Coût structure par point (hors achats matières)${sep}${Math.round(computed.costPerPointMonthly)} €`,
      '',
      `Calculateur : catégorie${sep}${computed.activeRow?.name ?? ''}`,
      `Nombre d'heures${sep}${state.calcHours}`,
      `Nombre de personnes${sep}${state.calcPeople}`,
      `Coût salarial${sep}${Math.round(computed.simSalaryCost)} €`,
      `Coût complet (avec location, flotte et frais)${sep}${Math.round(computed.simFullCost)} €`,
      '',
      `Heures travaillées / an / personne${sep}${state.hoursPerYearPerPerson}`,
      `Mois de salaire par an${sep}${state.salaryMonthsPerYear}`,
      `Autres frais / personne / mois${sep}${state.otherCostPerPersonMonthly} €`,
      `Flotte véhicules${sep}${state.fleetCarsCount} voitures x ${state.fleetCostPerCarMonthlyEur} € = ${Math.round(computed.fleetMonthly)} €/mois`,
      '',
      [
        'Catégorie',
        'Effectif',
        'Brut / an',
        'Brut / mois',
        'Charges patronales (%)',
        'Coût entreprise / pers. / mois',
        'Total catégorie / mois',
        'Coût horaire',
        'Coût 8 h',
        'Coût horaire complet',
      ].join(sep),
      ...computed.rows.map((r) =>
        [
          r.name,
          r.headcount,
          Math.round(r.grossAnnualEur),
          Math.round(r.grossMonthlyEur),
          `${r.employerChargesPct}%`,
          Math.round(r.companyCostPerPersonMonthly),
          Math.round(r.totalCategoryMonthly),
          r.hourlySalaryCost.toFixed(2).replace('.', ','),
          Math.round(r.cost8h),
          r.hourlyFullCost.toFixed(2).replace('.', ','),
        ].join(sep)
      ),
      ['Total', computed.totalHeadcount, '', '', '', '', Math.round(computed.totalPayrollMonthly), '', '', ''].join(sep),
      '',
      ['Frais fixes', '€ / mois'].join(sep),
      ...state.fixedCosts.map((f) => [f.label, Math.round(f.monthlyEur)].join(sep)),
      [`Location flotte véhicules (${state.fleetCarsCount} voitures x ${state.fleetCostPerCarMonthlyEur} €)`, Math.round(computed.fleetMonthly)].join(sep),
      ['Total frais fixes', Math.round(computed.totalFixedMonthly)].join(sep),
    ];

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prix-de-revient-usine-${state.pointsPerMonth}pts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar & Source CSV */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Modèle importé : Calculateur prix de revient usine (CSV)</span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-950">
            Taux horaire &amp; coût complet par point / catégorie
          </h2>
          <p className="text-xs text-slate-600">
            Cellules jaunes modifiables (Brut / an ou Brut / mois synchronisés). Sauvegarde automatique et scénarios enregistrables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={assetUrl(SOURCE_CSV_URL)}
            download="Calculateur_prix_de_revient_usine.csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>CSV source</span>
          </a>
          <button
            type="button"
            onClick={() => setState(RUNIPSYS_PRESET_STATE)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Car className="w-3.5 h-3.5" />
            <span>Runipsys (9 voit. · 144 pts)</span>
          </button>
          <button
            type="button"
            onClick={() => setState(DEFAULT_FACTORY_COST_STATE)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Valeurs CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* Saved Scenarios Manager */}
      <SavedScenariosBar<FactoryCostState>
        storageKey={SCENARIOS_STORAGE_KEY}
        currentState={state}
        onLoad={setState}
        exportFilePrefix="prix-revient-usine"
        compareColumns={COMPARE_COLUMNS}
        placeholder="Nom du scénario (ex. 144 pts · 9 voitures · Cadres 55k)"
        formatMetrics={(data) => {
          const c = computeFactoryCost(data);
          return {
            pts: `${data.pointsPerMonth}`,
            hc: `${c.totalHeadcount}`,
            fleet: fmtEur(c.fleetMonthly),
            totalM: fmtEur(c.totalCostMonthly),
            avgH: fmtEur(c.avgHourlyCost, 2),
            perPt: fmtEur(c.costPerPointMonthly),
          };
        }}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Coût total / mois</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-950">
            {fmtEur(computed.totalCostMonthly)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Sal. {fmtEur(computed.totalPayrollMonthly)} · Fixes {fmtEur(computed.totalFixedMonthly)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Coût total / an</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-950">
            {fmtEur(computed.totalCostAnnual)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {computed.totalHoursYear.toLocaleString('fr-FR')} h/an · {computed.totalHeadcount} pers.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Coût moyen / heure</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-sky-800">
            {fmtEur(computed.avgHourlyCost, 2)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Dont fixes : {fmtEur(computed.fixedCostPerWorkedHour, 2)}/h
          </p>
        </div>

        <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold text-sky-900">Coût structure / point</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-sky-900">
            {fmtEur(computed.costPerPointMonthly)}
          </p>
          <p className="text-[11px] text-sky-800/80 tabular-nums">
            Sal. {fmtEur(computed.payrollPerPointMonthly)} · Fixes {fmtEur(computed.fixedPerPointMonthly)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Points / mois</p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-slate-950">
            {state.pointsPerMonth} pts
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {computed.hoursPerPoint.toFixed(1)} h dispo / point · Flotte {fmtEur(computed.fleetPerPointMonthly)}/pt
          </p>
        </div>
      </div>

      {/* Quick Cost Calculator + General Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-bold text-slate-950">
                Calculateur rapide d’une intervention ou d’un temps passé
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Catégorie</span>
                <select
                  value={computed.activeRow?.id ?? ''}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, selectedCategoryId: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg focus:outline-none focus:border-sky-600"
                >
                  {computed.rows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Nombre d’heures</span>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={state.calcHours}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, calcHours: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Nombre de personnes</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={state.calcPeople}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, calcPeople: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-600">Coût salarial seul</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
                {fmtEur(computed.simSalaryCost)}
              </p>
              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                {computed.activeRow ? `${fmtEur(computed.activeRow.hourlySalaryCost, 2)}/h × ${state.calcHours} h × ${state.calcPeople}` : ''}
              </p>
            </div>

            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3">
              <p className="text-xs text-sky-900 font-semibold">
                Coût complet (avec location, flotte &amp; frais)
              </p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-sky-900">
                {fmtEur(computed.simFullCost)}
              </p>
              <p className="text-[11px] font-mono text-sky-800/80 tabular-nums">
                Dont frais fixes : +{fmtEur(computed.simFixedShare)} ({fmtEur(computed.fixedCostPerWorkedHour, 2)}/h)
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-950">Hypothèses générales</h3>
          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-4 text-xs">
              <span className="font-semibold text-sky-900">Nombre de points / mois (unité métier)</span>
              <input
                type="number"
                min={0}
                step={6}
                value={state.pointsPerMonth}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    pointsPerMonth: Math.max(0, Math.round(Number(e.target.value) || 0)),
                  }))
                }
                className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-sky-900 bg-sky-50 border border-sky-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-xs">
              <span className="font-semibold text-slate-700">Heures travaillées / an / personne</span>
              <input
                type="number"
                min={100}
                step={50}
                value={state.hoursPerYearPerPerson}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    hoursPerYearPerPerson: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-xs">
              <span className="font-semibold text-slate-700">Mois de salaire par an</span>
              <input
                type="number"
                min={1}
                max={16}
                step={0.5}
                value={state.salaryMonthsPerYear}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    salaryMonthsPerYear: Math.max(1, Number(e.target.value) || 12),
                  }))
                }
                className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-xs">
              <span className="font-semibold text-slate-700">Autres frais / personne / mois (€)</span>
              <input
                type="number"
                min={0}
                step={25}
                value={state.otherCostPerPersonMonthly}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    otherCostPerPersonMonthly: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            Coût entreprise = brut × (1 + charges %) + autres frais. Le coût par point inclut uniquement la structure (hors achats matières et transport).
          </p>
        </div>
      </div>

      {/* Category Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-950">
            Grille salariale &amp; taux horaires par catégorie
          </h3>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter une catégorie</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[1040px]">
            <thead>
              <tr className="bg-[#0B192C] text-white text-left">
                <th className="py-2.5 px-3">Catégorie</th>
                <th className="py-2.5 px-2 text-center w-20">Effectif</th>
                <th className="py-2.5 px-2 text-right w-28">Brut / an</th>
                <th className="py-2.5 px-2 text-right w-28">Brut / mois</th>
                <th className="py-2.5 px-2 text-center w-20">Charges %</th>
                <th className="py-2.5 px-3 text-right">Coût ent. / p.</th>
                <th className="py-2.5 px-3 text-right">Total / mois</th>
                <th className="py-2.5 px-3 text-right">Coût / h</th>
                <th className="py-2.5 px-3 text-right">Coût 8 h</th>
                <th className="py-2.5 px-3 text-right bg-sky-900">Coût / h complet</th>
                <th className="py-2.5 px-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 tabular-nums">
              {computed.rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={r.name}
                      onChange={(e) => updateCategory(r.id, { name: e.target.value })}
                      className="w-full px-2 py-1 font-semibold text-slate-900 bg-amber-50 border border-amber-300/80 rounded focus:outline-none focus:border-sky-600"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={r.headcount}
                      onChange={(e) =>
                        updateCategory(r.id, { headcount: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-2 py-1 text-center font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded focus:outline-none focus:border-sky-600"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={Math.round(r.grossAnnualEur)}
                      onChange={(e) =>
                        updateCategory(r.id, {
                          grossMonthlyEur: Math.max(
                            0,
                            (Number(e.target.value) || 0) / Math.max(1, state.salaryMonthsPerYear)
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded focus:outline-none focus:border-sky-600"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={Math.round(r.grossMonthlyEur)}
                      onChange={(e) =>
                        updateCategory(r.id, {
                          grossMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded focus:outline-none focus:border-sky-600"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={r.employerChargesPct}
                      onChange={(e) =>
                        updateCategory(r.id, {
                          employerChargesPct: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1 text-center font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded focus:outline-none focus:border-sky-600"
                    />
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-800">
                    {fmtEur(r.companyCostPerPersonMonthly)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-slate-950">
                    {fmtEur(r.totalCategoryMonthly)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-800">
                    {fmtEur(r.hourlySalaryCost, 2)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-800">
                    {fmtEur(r.cost8h)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-extrabold text-sky-900 bg-sky-50/70">
                    {fmtEur(r.hourlyFullCost, 2)}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeCategory(r.id)}
                      disabled={computed.rows.length <= 1}
                      aria-label={`Supprimer ${r.name}`}
                      className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-extrabold text-slate-950">
                <td className="py-2.5 px-3">Total</td>
                <td className="py-2.5 px-2 text-center font-mono">{computed.totalHeadcount}</td>
                <td colSpan={4} />
                <td className="py-2.5 px-3 text-right font-mono">
                  {fmtEur(computed.totalPayrollMonthly)}
                </td>
                <td colSpan={2} />
                <td className="py-2.5 px-3 text-right font-mono text-sky-900 bg-sky-100/70">
                  {fmtEur(computed.avgHourlyCost, 2)} moy.
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Fixed Costs Table + Dedicated Fleet Vehicles Line */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-950">
            Frais fixes mensuels (€ / mois)
          </h3>
          <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
            Quote-part par heure travaillée : {fmtEur(computed.fixedCostPerWorkedHour, 2)} / h
          </span>
        </div>

        {/* Fleet vehicles row */}
        <div className="px-5 py-3 bg-amber-50/50 border-b border-amber-200/70 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-amber-950">
            <Car className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Location flotte véhicules (LLD / leasing)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={0}
              max={50}
              step={1}
              value={state.fleetCarsCount}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  fleetCarsCount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                }))
              }
              aria-label="Nombre de voitures"
              className="w-16 px-2 py-1 text-center font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded tabular-nums"
            />
            <span className="text-slate-600">voitures ×</span>
            <input
              type="number"
              min={0}
              step={50}
              value={state.fleetCostPerCarMonthlyEur}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  fleetCostPerCarMonthlyEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              aria-label="Coût mensuel par voiture"
              className="w-24 px-2 py-1 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300 rounded tabular-nums"
            />
            <span className="text-slate-600">€/m =</span>
            <span className="font-mono font-extrabold text-amber-950 min-w-[82px] text-right tabular-nums">
              {fmtEur(computed.fleetMonthly)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="divide-y divide-slate-200">
            {state.fixedCosts.slice(0, Math.ceil(state.fixedCosts.length / 2)).map((f) => (
              <label
                key={f.id}
                className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <span className="font-medium text-slate-800">{f.label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={f.monthlyEur}
                    onChange={(e) =>
                      updateFixedCost(f.id, { monthlyEur: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded tabular-nums focus:outline-none focus:border-sky-600"
                  />
                  <span className="text-slate-500">€</span>
                </div>
              </label>
            ))}
          </div>
          <div className="divide-y divide-slate-200">
            {state.fixedCosts.slice(Math.ceil(state.fixedCosts.length / 2)).map((f) => (
              <label
                key={f.id}
                className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <span className="font-medium text-slate-800">{f.label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={f.monthlyEur}
                    onChange={(e) =>
                      updateFixedCost(f.id, { monthlyEur: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-28 px-2.5 py-1.5 text-right font-mono font-bold text-slate-900 bg-amber-50 border border-amber-300/80 rounded tabular-nums focus:outline-none focus:border-sky-600"
                  />
                  <span className="text-slate-500">€</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs font-extrabold text-slate-950 tabular-nums">
          <span>Total frais fixes / mois (dont flotte {fmtEur(computed.fleetMonthly)})</span>
          <span className="font-mono text-sm">
            {fmtEur(computed.totalFixedMonthly)} / mois ({fmtEur(computed.totalFixedMonthly * 12)} / an)
          </span>
        </div>
      </div>
    </div>
  );
}
