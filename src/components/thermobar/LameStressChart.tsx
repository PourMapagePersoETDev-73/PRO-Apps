import { useState } from 'react';
import type { CalcModel, PressureEvalResult } from '../../utils/pressureCalc';

interface LameStressChartProps {
  evalResult: PressureEvalResult;
  innerDiameterMm: number;
  wallThicknessMm: number;
  pressureBar: number;
  model: CalcModel;
}

export function LameStressChart({
  evalResult,
  innerDiameterMm,
  wallThicknessMm,
  pressureBar,
  model,
}: LameStressChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number>(0);

  const profile = evalResult.radialProfile;
  const activePoint = profile[Math.min(hoverIdx, Math.max(0, profile.length - 1))] ?? profile[0];
  const ri = innerDiameterMm / 2;
  const re = ri + wallThicknessMm;

  // Chart dimensions
  const width = 460;
  const height = 220;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allY = [
    ...profile.map((p) => p.sigmaVmMPa),
    ...profile.map((p) => p.sigmaThetaMPa),
    ...profile.map((p) => p.sigmaRadialMPa),
    evalResult.sigmaAdm,
    evalResult.barlowStressMPa,
    0,
  ];
  const minY = Math.min(...allY) - 20;
  const maxY = Math.max(...allY) + 30;
  const ySpan = maxY - minY || 1;

  const toX = (r: number) => {
    const ratio = re > ri ? (r - ri) / (re - ri) : 0;
    return padL + ratio * plotW;
  };
  const toY = (val: number) => padT + (1 - (val - minY) / ySpan) * plotH;

  const buildPath = (getter: (p: (typeof profile)[number]) => number) =>
    profile
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.rMm).toFixed(1)} ${toY(getter(p)).toFixed(1)}`)
      .join(' ');

  const zeroY = toY(0);
  const admY = toY(evalResult.sigmaAdm);
  const barlowY = toY(evalResult.barlowStressMPa);

  // Cylinder cross-section SVG (left side)
  const cx = 86;
  const cy = 84;
  const outerR = 54;
  const innerR = Math.max(18, Math.min(44, outerR / Math.max(1.08, evalResult.kRatio)));
  const activeRatio = re > ri ? (activePoint.rMm - ri) / (re - ri) : 0;
  const activeR = innerR + activeRatio * (outerR - innerR);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Distribution radiale des contraintes dans la paroi (Lamé)
          </h2>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
            Du rayon interne rᵢ = {ri.toFixed(1)} mm jusqu’au rayon externe rₑ = {re.toFixed(1)} mm (K = {evalResult.kRatio.toFixed(2)})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5 text-blue-700">
            <span className="w-3 h-0.5 bg-blue-600 inline-block" /> σ_VM
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> σ_θ (cercle)
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" /> σ_r (radiale)
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-600 inline-block" /> σ_adm
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left: Cylinder cross-section diagram + interactive radius inspector */}
        <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
          <div className="flex justify-center">
            <svg width={172} height={168} viewBox="0 0 172 168" aria-label="Coupe cylindre sous pression">
              {/* Outer wall */}
              <circle cx={cx} cy={cy} r={outerR} className="fill-slate-200 stroke-slate-700" strokeWidth={1.8} />
              {/* Inner bore pressurized */}
              <circle cx={cx} cy={cy} r={innerR} className="fill-sky-50 stroke-blue-700" strokeWidth={1.8} />
              {/* Explored radius ring */}
              <circle
                cx={cx}
                cy={cy}
                r={activeR}
                fill="none"
                stroke="#0284C7"
                strokeWidth={1.5}
                strokeDasharray="3 2"
              />
              {/* Pressure readout inside bore */}
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                className="fill-slate-900 font-mono text-[11px] font-bold"
              >
                {pressureBar} bar
              </text>
              {/* Outer diameter label */}
              <text
                x={cx}
                y={156}
                textAnchor="middle"
                className="fill-slate-600 font-mono text-[11px]"
              >
                Dₑ = {evalResult.dExtMm.toFixed(1)} mm
              </text>
            </svg>
          </div>

          <div className="space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-sans">r exploré</span>
              <span className="font-bold text-slate-900">{activePoint.rMm.toFixed(2)} mm</span>
            </div>
            <input
              type="range"
              aria-label="Rayon exploré dans la paroi"
              min={0}
              max={Math.max(0, profile.length - 1)}
              value={hoverIdx}
              onChange={(e) => setHoverIdx(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="pt-1 border-t border-slate-200 space-y-1">
              <div className="flex justify-between">
                <span className="text-blue-700">σ_VM</span>
                <span className="font-bold text-slate-900">{activePoint.sigmaVmMPa.toFixed(1)} MPa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-700">σ_θ (tang.)</span>
                <span className="font-bold text-slate-900">{activePoint.sigmaThetaMPa.toFixed(1)} MPa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-700">σ_r (rad.)</span>
                <span className="font-bold text-slate-900">{activePoint.sigmaRadialMPa.toFixed(1)} MPa</span>
              </div>
              <div className="flex justify-between text-slate-500 pt-0.5 border-t border-slate-200">
                <span>Barlow mince</span>
                <span>{evalResult.barlowStressMPa.toFixed(1)} MPa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Radial Stress SVG Plot */}
        <div className="md:col-span-8">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto border border-slate-200 rounded-lg bg-white"
            role="img"
            aria-label="Courbe des contraintes radiales de Lamé"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = minY + frac * ySpan;
              const y = toY(val);
              return (
                <g key={frac}>
                  <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#E2E8F0" strokeWidth={1} />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[9px]"
                  >
                    {val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Zero axis */}
            <line x1={padL} x2={width - padR} y1={zeroY} y2={zeroY} stroke="#94A3B8" strokeWidth={1} />

            {/* Sigma adm dashed line */}
            {admY >= padT - 4 && admY <= height - padB + 4 && (
              <g>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={admY}
                  y2={admY}
                  stroke="#E11D48"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
                <text x={padL + 6} y={Math.max(padT + 10, admY - 5)} className="fill-rose-700 font-mono text-[9px] font-bold">
                  σ_adm = {evalResult.sigmaAdm.toFixed(1)} MPa
                </text>
              </g>
            )}

            {/* Barlow reference horizontal line */}
            {barlowY >= padT && barlowY <= height - padB && (
              <g>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={barlowY}
                  y2={barlowY}
                  stroke="#64748B"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
                <text
                  x={width - padR - 4}
                  y={barlowY - 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[9px]"
                >
                  Barlow mince ({evalResult.barlowStressMPa.toFixed(0)} MPa)
                </text>
              </g>
            )}

            {/* Curves */}
            <path d={buildPath((p) => p.sigmaRadialMPa)} fill="none" stroke="#D97706" strokeWidth={2} />
            <path d={buildPath((p) => p.sigmaThetaMPa)} fill="none" stroke="#059669" strokeWidth={2} />
            <path
              d={buildPath((p) =>
                model === 'lame_tresca' ? p.sigmaThetaMPa - p.sigmaRadialMPa : p.sigmaVmMPa
              )}
              fill="none"
              stroke="#2563EB"
              strokeWidth={2.4}
            />

            {/* Active radius cursor */}
            <line
              x1={toX(activePoint.rMm)}
              x2={toX(activePoint.rMm)}
              y1={padT}
              y2={height - padB}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle
              cx={toX(activePoint.rMm)}
              cy={toY(
                model === 'lame_tresca'
                  ? activePoint.sigmaThetaMPa - activePoint.sigmaRadialMPa
                  : activePoint.sigmaVmMPa
              )}
              r={4}
              fill="#2563EB"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />

            {/* X axis labels */}
            <text x={padL} y={height - 10} className="fill-slate-600 font-mono text-[9px]">
              Peau interne (rᵢ = {ri.toFixed(1)} mm)
            </text>
            <text x={(padL + width - padR) / 2} y={height - 10} textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">
              Épaisseur e = {wallThicknessMm.toFixed(1)} mm
            </text>
            <text x={width - padR} y={height - 10} textAnchor="end" className="fill-slate-600 font-mono text-[9px]">
              Peau externe (rₑ = {re.toFixed(1)} mm)
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
