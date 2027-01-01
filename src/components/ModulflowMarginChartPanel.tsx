import { useMemo, useState } from 'react';
import { BarChart3, Info, RotateCcw } from 'lucide-react';

export interface ActiveScenarioFees {
  scenarioLabel: string;
  pointsPerMonth: number;
  avgPointsPerSystem: number;
  avgPricePerPointEur: number;
  materialSharePct: number;
  transportPerSystemEur: number;
  payrollMonthly: number;
  buildingMonthly: number;
  fleetMonthly: number;
  fleetCarsCount: number;
  opexCncLeasingMonthly: number;
  opexOtherMonthly: number;
  fncMonthly: number;
  totalHeadcount: number;
  globalBreakEvenPoints: number;
}

interface ModulflowSystemInputs {
  systemName: string;
  points: number;
  salePricePerPointEur: number;
  purchaseYudoEur: number;
  transportCnEur: number;
  beLaunchEur: number;
  assemblyEur: number;
  transportEuEur: number;
}

const DEFAULT_MODULFLOW_TYPE: ModulflowSystemInputs = {
  systemName: 'Modulflow 6 pts (type)',
  points: 6,
  salePricePerPointEur: 2200,
  purchaseYudoEur: 5200,
  transportCnEur: 1050,
  beLaunchEur: 1100,
  assemblyEur: 500,
  transportEuEur: 500,
};

function fmtEur(n: number): string {
  const sign = n < 0 ? '−' : '';
  return `${sign}${Math.round(Math.abs(n)).toLocaleString('fr-FR')} €`;
}

function fmtPct(n: number): string {
  return `${n.toFixed(1).replace('.', ',')} %`;
}

export function ModulflowMarginChartPanel({
  activeScenario,
}: {
  activeScenario: ActiveScenarioFees;
}) {
  const [sysInput, setSysInput] = useState<ModulflowSystemInputs>(DEFAULT_MODULFLOW_TYPE);
  const [syncWithScenarioPrice, setSyncWithScenarioPrice] = useState(false);
  const [deductIncludedLabor, setDeductIncludedLabor] = useState(true);
  const [includeFncInMargin, setIncludeFncInMargin] = useState(true);

  const effectivePoints = syncWithScenarioPrice
    ? Math.max(1, activeScenario.avgPointsPerSystem)
    : Math.max(1, sysInput.points);
  const effectivePricePerPt = syncWithScenarioPrice
    ? Math.max(0, activeScenario.avgPricePerPointEur)
    : Math.max(0, sysInput.salePricePerPointEur);

  const analysis = useMemo(() => {
    const saleTotal = effectivePoints * effectivePricePerPt;
    const directCostTotal =
      sysInput.purchaseYudoEur +
      sysInput.transportCnEur +
      sysInput.beLaunchEur +
      sysInput.assemblyEur +
      sysInput.transportEuEur;
    const margin = saleTotal - directCostTotal;
    const marginPct = saleTotal > 0 ? (margin / saleTotal) * 100 : 0;

    // Active scenario monthly systems equivalent (using effectivePoints)
    const systemsPerMonth =
      effectivePoints > 0 ? activeScenario.pointsPerMonth / effectivePoints : 0;
    const safeSystems = systemsPerMonth > 0 ? systemsPerMonth : 1;

    const rawPayrollPerSys = activeScenario.payrollMonthly / safeSystems;
    const laborAlreadyIncluded = sysInput.beLaunchEur + sysInput.assemblyEur;
    const payrollDeduction = deductIncludedLabor
      ? Math.min(rawPayrollPerSys, laborAlreadyIncluded)
      : 0;
    const residualPayrollPerSys = Math.max(0, rawPayrollPerSys - payrollDeduction);

    const buildingPerSys = activeScenario.buildingMonthly / safeSystems;
    const fleetPerSys = activeScenario.fleetMonthly / safeSystems;
    const cncPerSys = activeScenario.opexCncLeasingMonthly / safeSystems;
    const opexOtherPerSys = activeScenario.opexOtherMonthly / safeSystems;
    const fncPerSys = includeFncInMargin ? activeScenario.fncMonthly / safeSystems : 0;

    const feeLines = [
      {
        id: 'payroll',
        label: deductIncludedLabor ? 'Salaires résiduels (hors BE/Mont.)' : 'Salaires chargés complets',
        short: deductIncludedLabor ? 'Salaires* ' : 'Salaires',
        monthly: systemsPerMonth > 0 ? residualPayrollPerSys * systemsPerMonth : activeScenario.payrollMonthly,
        perSys: residualPayrollPerSys,
        color: '#4338CA',
      },
      {
        id: 'opex',
        label: 'Exploitation, Outillage, IT & Frais gén.',
        short: 'Exploit./IT',
        monthly: activeScenario.opexOtherMonthly,
        perSys: opexOtherPerSys,
        color: '#7C3AED',
      },
      {
        id: 'cnc',
        label: 'Leasing / Amort. CNC',
        short: 'CNC',
        monthly: activeScenario.opexCncLeasingMonthly,
        perSys: cncPerSys,
        color: '#A855F7',
      },
      {
        id: 'building',
        label: 'Bâtiment (loyer, énergie, taxes)',
        short: 'Bâtiment',
        monthly: activeScenario.buildingMonthly,
        perSys: buildingPerSys,
        color: '#0F766E',
      },
      {
        id: 'fleet',
        label: `Flotte auto (${activeScenario.fleetCarsCount} voitures)`,
        short: 'Flotte LLD',
        monthly: activeScenario.fleetMonthly,
        perSys: fleetPerSys,
        color: '#D97706',
      },
      ...(includeFncInMargin
        ? [
            {
              id: 'fnc',
              label: 'SAV & Non-qualité (FNC)',
              short: 'SAV / FNC',
              monthly: activeScenario.fncMonthly,
              perSys: fncPerSys,
              color: '#E11D48',
            },
          ]
        : []),
    ];

    const totalFeesPerSys = feeLines.reduce((s, l) => s + l.perSys, 0);
    const totalFeesMonthly = feeLines.reduce((s, l) => s + l.monthly, 0);
    const netBeforeTaxPerSys = margin - totalFeesPerSys;
    const netShareOfMarginPct = margin > 0 ? (netBeforeTaxPerSys / margin) * 100 : 0;

    // Break-even points/month specifically needed so that Modulflow margin absorbs ALL structural monthly fees
    const effectiveMarginPerPt = effectivePoints > 0 ? margin / effectivePoints : 0;
    const breakEvenPtsForType =
      effectiveMarginPerPt > 0 ? totalFeesMonthly / effectiveMarginPerPt : Infinity;

    // Reconciliation with global P&L (for same effectivePoints)
    const pnlPurchaseForSys = effectivePoints * activeScenario.avgPricePerPointEur * (activeScenario.materialSharePct / 100);
    const pnlTransportForSys =
      (activeScenario.transportPerSystemEur / Math.max(1, activeScenario.avgPointsPerSystem)) * effectivePoints;
    const purchaseDiffVsPnl = sysInput.purchaseYudoEur - pnlPurchaseForSys;
    const transportDiffVsPnl = sysInput.transportCnEur + sysInput.transportEuEur - pnlTransportForSys;
    const totalVarDiffVsPnl = purchaseDiffVsPnl + transportDiffVsPnl;

    return {
      saleTotal,
      directCostTotal,
      margin,
      marginPct,
      systemsPerMonth,
      laborAlreadyIncluded,
      payrollDeduction,
      feeLines,
      totalFeesPerSys,
      totalFeesMonthly,
      netBeforeTaxPerSys,
      netShareOfMarginPct,
      breakEvenPtsForType,
      pnlPurchaseForSys,
      pnlTransportForSys,
      purchaseDiffVsPnl,
      transportDiffVsPnl,
      totalVarDiffVsPnl,
    };
  }, [activeScenario, effectivePoints, effectivePricePerPt, sysInput, deductIncludedLabor, includeFncInMargin]);

  // SVG chart dimensions (full-width 4 columns, legend moved to clean HTML strip below)
  const w = 540;
  const h = 305;
  const padL = 62;
  const padR = 16;
  const padT = 24;
  const padB = 46;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const col4StackTop =
    analysis.directCostTotal + Math.max(analysis.margin, analysis.totalFeesPerSys);
  const rawMax = Math.max(analysis.saleTotal, analysis.directCostTotal + Math.max(0, analysis.margin), col4StackTop, 1000);
  // Nice round step of 2 000 €
  const yStep = rawMax <= 16000 ? 2000 : rawMax <= 28000 ? 4000 : 5000;
  const yMax = Math.ceil(rawMax / yStep) * yStep;
  const yFor = (val: number) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += yStep) ticks.push(v);

  const colCount = 4;
  const slotW = plotW / colCount;
  const barW = 76;
  const cxFor = (i: number) => padL + i * slotW + slotW / 2;

  // Detail segments (Column 3 — exact match to user's attached image, bottom → top)
  const detailSegments = [
    { label: 'Achat Modulflow Yudo', value: sysInput.purchaseYudoEur, color: '#2563EB' },
    { label: 'Transport', value: sysInput.transportCnEur, color: '#9333EA' },
    { label: 'BE / Lancement', value: sysInput.beLaunchEur, color: '#0E7490' },
    { label: 'Montage', value: sysInput.assemblyEur, color: '#64748B' },
    { label: 'Transport Europe', value: sysInput.transportEuEur, color: '#475569' },
  ];

  // Column 4 — Répartition des frais dans la marge (stacked from directCostTotal upward!)
  const marginSegments = analysis.feeLines.map((f) => ({
    label: f.short,
    value: f.perSys,
    color: f.color,
  }));

  const isLoss = analysis.netBeforeTaxPerSys < 0;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-700" />
            Système type {effectivePoints} pts ({fmtEur(effectivePricePerPt)}/pt) : Coût, Marge &amp; Répartition des frais
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Intégré avec les frais fixes de votre scénario actif :{' '}
            <strong className="text-slate-900">
              {activeScenario.pointsPerMonth} pts/mois (≈ {analysis.systemsPerMonth.toFixed(1)} syst. {effectivePoints} pts/m · {activeScenario.totalHeadcount} salariés · {activeScenario.fleetCarsCount} voitures)
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const pnlPurch = Math.round(
                effectivePoints * activeScenario.avgPricePerPointEur * (activeScenario.materialSharePct / 100)
              );
              const pnlTotTr = Math.round(
                (activeScenario.transportPerSystemEur / Math.max(1, activeScenario.avgPointsPerSystem)) *
                  effectivePoints
              );
              const cnShare = Math.round(pnlTotTr * 0.68);
              setSysInput((prev) => ({
                ...prev,
                purchaseYudoEur: pnlPurch,
                transportCnEur: cnShare,
                transportEuEur: Math.max(0, pnlTotTr - cnShare),
              }));
              setSyncWithScenarioPrice(true);
            }}
            className="px-2.5 py-1.5 text-xs font-semibold rounded border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            Aligner sur le P&amp;L global
          </button>
          <button
            type="button"
            onClick={() => {
              setSysInput(DEFAULT_MODULFLOW_TYPE);
              setSyncWithScenarioPrice(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Type 2 200 €/pt</span>
          </button>
        </div>
      </div>

      {/* Inline controls for system cost breakdown + anti-double-counting toggles */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Points / syst.</label>
            <input
              type="number"
              min={1}
              max={64}
              disabled={syncWithScenarioPrice}
              value={effectivePoints}
              onChange={(e) =>
                setSysInput((prev) => ({ ...prev, points: Math.max(1, Number(e.target.value) || 1) }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Prix €/pt</label>
            <input
              type="number"
              min={500}
              step={50}
              disabled={syncWithScenarioPrice}
              value={effectivePricePerPt}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  salePricePerPointEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-blue-700 mb-1">Achat Yudo (€)</label>
            <input
              type="number"
              min={0}
              step={100}
              value={sysInput.purchaseYudoEur}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  purchaseYudoEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-purple-700 mb-1">Transport CN (€)</label>
            <input
              type="number"
              min={0}
              step={50}
              value={sysInput.transportCnEur}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  transportCnEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-cyan-800 mb-1">BE / Lanc. (€)</label>
            <input
              type="number"
              min={0}
              step={50}
              value={sysInput.beLaunchEur}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  beLaunchEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600 mb-1">Montage (€)</label>
            <input
              type="number"
              min={0}
              step={50}
              value={sysInput.assemblyEur}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  assemblyEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-700 mb-1">Transport EU (€)</label>
            <input
              type="number"
              min={0}
              step={50}
              value={sysInput.transportEuEur}
              onChange={(e) =>
                setSysInput((prev) => ({
                  ...prev,
                  transportEuEur: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2 py-1 text-right font-mono font-bold tabular-nums bg-white border border-slate-300 rounded"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 border-t border-slate-200 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={deductIncludedLabor}
              onChange={(e) => setDeductIncludedLabor(e.target.checked)}
              className="accent-sky-700"
            />
            <span>
              Déduire <strong>BE + Montage ({fmtEur(analysis.laborAlreadyIncluded)})</strong> des salaires fixes (évite le double comptage)
            </span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={includeFncInMargin}
              onChange={(e) => setIncludeFncInMargin(e.target.checked)}
              className="accent-sky-700"
            />
            <span>Inclure SAV / FNC dans la marge</span>
          </label>
        </div>
      </div>

      {/* Reconciliation callout when Modulflow direct cost differs from global P&L */}
      {Math.abs(analysis.totalVarDiffVsPnl) >= 50 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-950 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>Pourquoi l’écart avec le Point mort global ?</strong> Sur ce système{' '}
            {effectivePoints} pts, vos coûts directs saisis ici (
            <strong>{fmtEur(sysInput.purchaseYudoEur)}</strong> achats +{' '}
            <strong>{fmtEur(sysInput.transportCnEur + sysInput.transportEuEur)}</strong> transport)
            diffèrent du P&amp;L global ({activeScenario.materialSharePct} % ={' '}
            {fmtEur(analysis.pnlPurchaseForSys)} achats + {fmtEur(analysis.pnlTransportForSys)}{' '}
            transport, base {activeScenario.avgPointsPerSystem} pts/syst.), soit{' '}
            <strong className="font-mono">
              {analysis.totalVarDiffVsPnl > 0 ? '+' : ''}
              {fmtEur(analysis.totalVarDiffVsPnl)}/syst.
            </strong>{' '}
            (achats {analysis.purchaseDiffVsPnl >= 0 ? '+' : ''}
            {fmtEur(analysis.purchaseDiffVsPnl)}, fret {analysis.transportDiffVsPnl >= 0 ? '+' : ''}
            {fmtEur(analysis.transportDiffVsPnl)}). C’est pourquoi le point mort passe de{' '}
            <strong className="font-mono">
              {Number.isFinite(activeScenario.globalBreakEvenPoints)
                ? `${Math.round(activeScenario.globalBreakEvenPoints)} pts/m`
                : '—'}
            </strong>{' '}
            (P&amp;L) à{' '}
            <strong className="font-mono">
              {Number.isFinite(analysis.breakEvenPtsForType)
                ? `${Math.ceil(analysis.breakEvenPtsForType)} pts/m`
                : '—'}
            </strong>{' '}
            (Modulflow).
          </p>
        </div>
      )}

      {/* Main split: 4-column chart (left) + Expense-in-margin table (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-6 bg-[#F4F6F8] border border-slate-200 rounded-lg p-3 space-y-2.5">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Coût système 6 pts Modulflow et répartition des frais dans la marge"
          >
            {/* Horizontal grid lines */}
            {ticks.map((val) => {
              const y = yFor(val);
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={w - padR}
                    y2={y}
                    stroke={val === 0 ? '#64748B' : '#CBD5E1'}
                    strokeWidth={val === 0 ? 1.4 : 0.9}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontFamily="monospace"
                    fill="#334155"
                  >
                    {val.toLocaleString('fr-FR')} €
                  </text>
                </g>
              );
            })}

            {/* Left Y axis spine */}
            <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748B" strokeWidth="1.4" />

            {/* Column 1: Prix de vente */}
            {(() => {
              const cx = cxFor(0);
              const yTop = yFor(analysis.saleTotal);
              const bh = Math.max(2, yFor(0) - yTop);
              return (
                <g>
                  <rect x={cx - barW / 2} y={yTop} width={barW} height={bh} fill="#0F5C6E" />
                  <text
                    x={cx}
                    y={yTop + bh / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {fmtEur(analysis.saleTotal)}
                  </text>
                  <text
                    x={cx}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#0F172A"
                  >
                    Prix de vente
                  </text>
                </g>
              );
            })()}

            {/* Column 2: Coût et marge */}
            {(() => {
              const cx = cxFor(1);
              const yCostTop = yFor(analysis.directCostTotal);
              const hCost = Math.max(2, yFor(0) - yCostTop);
              const ySaleTop = yFor(analysis.directCostTotal + Math.max(0, analysis.margin));
              const hMargin = Math.max(0, yCostTop - ySaleTop);
              return (
                <g>
                  <rect x={cx - barW / 2} y={yCostTop} width={barW} height={hCost} fill="#E06324" />
                  <text
                    x={cx}
                    y={yCostTop + hCost / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    {fmtEur(analysis.directCostTotal)}
                  </text>
                  {hMargin > 1 && (
                    <>
                      <rect x={cx - barW / 2} y={ySaleTop} width={barW} height={hMargin} fill="#127A3B" />
                      {hMargin >= 28 && (
                        <>
                          <text
                            x={cx}
                            y={ySaleTop + hMargin / 2 - 2}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="700"
                            fill="#052E16"
                          >
                            {fmtEur(analysis.margin)}
                          </text>
                          <text
                            x={cx}
                            y={ySaleTop + hMargin / 2 + 12}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="600"
                            fill="#052E16"
                          >
                            (≈ {Math.floor(analysis.marginPct)}%)
                          </text>
                        </>
                      )}
                    </>
                  )}
                  <text
                    x={cx}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#0F172A"
                  >
                    Coût et marge
                  </text>
                </g>
              );
            })()}

            {/* Column 3: Détail coût direct + Marge */}
            {(() => {
              const cx = cxFor(2);
              let acc = 0;
              return (
                <g>
                  {detailSegments.map((seg) => {
                    const yBot = yFor(acc);
                    acc += seg.value;
                    const yTop = yFor(acc);
                    const bh = Math.max(0, yBot - yTop);
                    if (bh < 0.5) return null;
                    return (
                      <g key={seg.label}>
                        <rect x={cx - barW / 2} y={yTop} width={barW} height={bh} fill={seg.color} />
                        {bh >= 13 && (
                          <text
                            x={cx}
                            y={yTop + bh / 2 + 3.5}
                            textAnchor="middle"
                            fontSize="9.4"
                            fontWeight="700"
                            fill={seg.color === '#64748B' || seg.color === '#475569' ? '#F8FAFC' : '#0B192C'}
                          >
                            {fmtEur(seg.value)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  {analysis.margin > 0 && (
                    <>
                      <rect
                        x={cx - barW / 2}
                        y={yFor(acc + analysis.margin)}
                        width={barW}
                        height={Math.max(0, yFor(acc) - yFor(acc + analysis.margin))}
                        fill="#127A3B"
                      />
                      {yFor(acc) - yFor(acc + analysis.margin) >= 18 && (
                        <text
                          x={cx}
                          y={yFor(acc + analysis.margin / 2) + 3.5}
                          textAnchor="middle"
                          fontSize="10.2"
                          fontWeight="700"
                          fill="#052E16"
                        >
                          {fmtEur(analysis.margin)}
                        </text>
                      )}
                    </>
                  )}
                  <text
                    x={cx}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#0F172A"
                  >
                    Détail
                  </text>
                </g>
              );
            })()}

            {/* Column 4: Répartition des frais du scénario actif dans la marge */}
            {(() => {
              const cx = cxFor(3);
              const yBase = yFor(0);
              const yCostTop = yFor(analysis.directCostTotal);
              const hCost = Math.max(0, yBase - yCostTop);
              let acc = analysis.directCostTotal;
              return (
                <g>
                  {/* Base direct cost (muted) */}
                  <rect
                    x={cx - barW / 2}
                    y={yCostTop}
                    width={barW}
                    height={hCost}
                    fill="#CBD5E1"
                  />
                  <text
                    x={cx}
                    y={yCostTop + hCost / 2 + 3.5}
                    textAnchor="middle"
                    fontSize="9.8"
                    fontWeight="700"
                    fill="#334155"
                  >
                    {fmtEur(analysis.directCostTotal)}
                  </text>

                  {/* Stacked structural fees inside the margin */}
                  {marginSegments.map((seg) => {
                    if (seg.value <= 0) return null;
                    const yBot = yFor(acc);
                    acc += seg.value;
                    const yTop = yFor(acc);
                    const bh = Math.max(0, yBot - yTop);
                    return (
                      <g key={seg.label}>
                        <rect
                          x={cx - barW / 2}
                          y={yTop}
                          width={barW}
                          height={bh}
                          fill={seg.color}
                          stroke="#FFFFFF"
                          strokeWidth="0.6"
                        />
                        {bh >= 13 && (
                          <text
                            x={cx}
                            y={yTop + bh / 2 + 3}
                            textAnchor="middle"
                            fontSize="8.6"
                            fontWeight="700"
                            fill="#FFFFFF"
                          >
                            {fmtEur(seg.value)}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Remaining net profit inside margin (if positive) */}
                  {analysis.netBeforeTaxPerSys > 0 && (
                    <g>
                      <rect
                        x={cx - barW / 2}
                        y={yFor(acc + analysis.netBeforeTaxPerSys)}
                        width={barW}
                        height={Math.max(0, yFor(acc) - yFor(acc + analysis.netBeforeTaxPerSys))}
                        fill="#10B981"
                      />
                      {yFor(acc) - yFor(acc + analysis.netBeforeTaxPerSys) >= 14 && (
                        <text
                          x={cx}
                          y={yFor(acc + analysis.netBeforeTaxPerSys / 2) + 3.5}
                          textAnchor="middle"
                          fontSize="9.2"
                          fontWeight="700"
                          fill="#052E16"
                        >
                          +{fmtEur(analysis.netBeforeTaxPerSys)}
                        </text>
                      )}
                    </g>
                  )}

                  {/* Dashed reference line at Prix de vente so deficit is visually unmistakable */}
                  <line
                    x1={cx - barW / 2 - 6}
                    y1={yFor(analysis.saleTotal)}
                    x2={cx + barW / 2 + 6}
                    y2={yFor(analysis.saleTotal)}
                    stroke={isLoss ? '#DC2626' : '#0F5C6E'}
                    strokeWidth="1.8"
                    strokeDasharray="4 2"
                  />
                  {isLoss && (
                    <text
                      x={cx}
                      y={yFor(acc) - 5}
                      textAnchor="middle"
                      fontSize="9.2"
                      fontWeight="800"
                      fill="#DC2626"
                    >
                      Déficit {fmtEur(analysis.netBeforeTaxPerSys)}
                    </text>
                  )}

                  <text
                    x={cx}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="10.2"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    Frais dans marge
                  </text>
                  <text
                    x={cx}
                    y={padT + plotH + 29}
                    textAnchor="middle"
                    fontSize="8.8"
                    fill="#64748B"
                  >
                    ({activeScenario.pointsPerMonth} pts/m)
                  </text>
                </g>
              );
            })()}

            {/* Bottom Title */}
            <text
              x={(padL + (w - padR)) / 2}
              y={h - 6}
              textAnchor="middle"
              fontSize="11.2"
              fontWeight="700"
              fill="#0B192C"
            >
              Système type à {effectivePricePerPt.toLocaleString('fr-FR')} €/pt : coût système {effectivePoints} pts &amp; absorption des frais
            </text>
          </svg>

          {/* Clean unclipped HTML legend below SVG */}
          <div className="border-t border-slate-200 pt-2 px-1 space-y-1.5 text-[10.5px] text-slate-700">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-slate-900">Col. 1–3 :</span>
              {[
                { label: 'Prix vente', color: '#0F5C6E' },
                { label: 'Coût total', color: '#E06324' },
                { label: 'Achat Yudo', color: '#2563EB' },
                { label: 'Transp. CN', color: '#9333EA' },
                { label: 'BE / Lanc.', color: '#0E7490' },
                { label: 'Montage', color: '#64748B' },
                { label: 'Transp. EU', color: '#475569' },
                { label: 'Marge brute', color: '#127A3B' },
              ].map((it) => (
                <span key={it.label} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: it.color }} />
                  <span>{it.label}</span>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-slate-900">Col. 4 (frais / marge) :</span>
              {[
                ...analysis.feeLines.map((f) => ({ label: f.short, color: f.color })),
                { label: 'Reste net', color: '#10B981' },
              ].map((it) => (
                <span key={it.label} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: it.color }} />
                  <span>{it.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Detailed expense distribution table inside the margin */}
        <div className="xl:col-span-6 space-y-3">
          <div className="border border-slate-200 rounded-lg overflow-hidden overflow-x-auto">
            <div className="bg-[#0B192C] text-white px-3.5 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold">
                Répartition des frais dans la marge ({fmtEur(analysis.margin)})
              </span>
              <span className="text-[11px] font-mono text-sky-300 whitespace-nowrap">
                {effectivePoints} pts / syst.
              </span>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[10.5px] uppercase tracking-wider border-b border-slate-200">
                  <th className="text-left py-2 px-3">Poste de frais</th>
                  <th className="text-right py-2 px-2 whitespace-nowrap">€/mois</th>
                  <th className="text-right py-2 px-2 whitespace-nowrap">€/syst.</th>
                  <th className="text-right py-2 px-3 whitespace-nowrap">% marge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr className="bg-emerald-50/70 font-bold text-emerald-900">
                  <td className="py-2 px-3 font-sans">Marge brute système</td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">
                    {fmtEur(analysis.margin * analysis.systemsPerMonth)}
                  </td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">{fmtEur(analysis.margin)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">100,0 %</td>
                </tr>

                {analysis.feeLines.map((line) => {
                  const pctOfMargin = analysis.margin > 0 ? (line.perSys / analysis.margin) * 100 : 0;
                  return (
                    <tr key={line.id} className="hover:bg-slate-50">
                      <td className="py-1.5 px-3 font-sans text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: line.color }}
                          />
                          <span>{line.label}</span>
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-slate-500 whitespace-nowrap">
                        {fmtEur(line.monthly)}
                      </td>
                      <td className="py-1.5 px-2 text-right font-semibold text-slate-900 whitespace-nowrap">
                        −{fmtEur(line.perSys)}
                      </td>
                      <td className="py-1.5 px-3 text-right text-slate-700 whitespace-nowrap">
                        {fmtPct(pctOfMargin)}
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
                  <td className="py-2 px-3 font-sans">Total frais imputés</td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">{fmtEur(analysis.totalFeesMonthly)}</td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">−{fmtEur(analysis.totalFeesPerSys)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    {analysis.margin > 0
                      ? fmtPct((analysis.totalFeesPerSys / analysis.margin) * 100)
                      : '—'}
                  </td>
                </tr>

                <tr
                  className={`font-extrabold ${
                    isLoss ? 'bg-rose-50 text-rose-800' : 'bg-emerald-100/80 text-emerald-900'
                  }`}
                >
                  <td className="py-2.5 px-3 font-sans">
                    {isLoss ? 'Manque à couvrir (avant IS)' : 'Reste net (avant IS)'}
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    {fmtEur(analysis.netBeforeTaxPerSys * analysis.systemsPerMonth)}
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">{fmtEur(analysis.netBeforeTaxPerSys)}</td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    {analysis.margin > 0 ? fmtPct(analysis.netShareOfMarginPct) : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Insight callout */}
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-slate-700 flex items-start gap-2">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>
                <strong>Point mort sur ce système type ({fmtEur(analysis.margin)} de marge) :</strong>{' '}
                {Number.isFinite(analysis.breakEvenPtsForType) ? (
                  <>
                    il faut vendre{' '}
                    <strong className="font-mono text-sky-900">
                      {Math.ceil(analysis.breakEvenPtsForType)} pts/mois
                    </strong>{' '}
                    (≈ {(analysis.breakEvenPtsForType / effectivePoints).toFixed(1)} syst./m) pour
                    couvrir {fmtEur(analysis.totalFeesMonthly)}/mois de frais.
                  </>
                ) : (
                  'marge négative — ajuster le prix ou les coûts directs.'
                )}
              </p>
              {deductIncludedLabor && analysis.payrollDeduction > 0 && (
                <p className="text-[11px] text-slate-600">
                  * {fmtEur(analysis.payrollDeduction)}/syst. de BE/Montage déjà comptés dans les{' '}
                  {fmtEur(analysis.directCostTotal)} de coût direct sont déduits des salaires fixes
                  pour éviter tout double comptage.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
