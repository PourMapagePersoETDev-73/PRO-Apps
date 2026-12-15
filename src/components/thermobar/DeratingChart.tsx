import { KEY_TEMPERATURES, type MaterialSpec } from '../../data/thermobarMaterials';
import {
  type CalcModel,
  evaluatePressureResistance,
  interpolateRp02,
} from '../../utils/pressureCalc';

interface DeratingChartProps {
  materials: MaterialSpec[];
  selectedMaterialId: string;
  customMaterial: MaterialSpec;
  pressureBar: number;
  tempC: number;
  innerDiameterMm: number;
  wallThicknessMm: number;
  safetyFactor: number;
  model: CalcModel;
}

const REFERENCE_IDS = ['cuivre_recuit', 'acier_1_2312', 'inox_304l', 'peek_30gf'];

export function DeratingChart({
  materials,
  selectedMaterialId,
  customMaterial,
  pressureBar,
  tempC,
  innerDiameterMm,
  wallThicknessMm,
  safetyFactor,
  model,
}: DeratingChartProps) {
  const activeMaterial =
    selectedMaterialId === 'custom'
      ? customMaterial
      : materials.find((m) => m.id === selectedMaterialId) ?? materials[0];

  // Always show the 4 key benchmark curves + selected material if outside that set
  const displayedMaterials: MaterialSpec[] = REFERENCE_IDS.map((id) =>
    materials.find((m) => m.id === id)
  ).filter((m): m is MaterialSpec => Boolean(m));

  if (!displayedMaterials.some((m) => m.id === activeMaterial.id)) {
    displayedMaterials.push(activeMaterial);
  }

  const temps = [20, 60, 100, 150, 200, 250, 300, 320, 350, 400];
  const width = 760;
  const height = 270;
  const padL = 54;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const series = displayedMaterials.map((mat) => {
    const pts = temps.map((t) => {
      const res = evaluatePressureResistance({
        material: mat,
        pressureBar,
        tempC: t,
        innerDiameterMm,
        wallThicknessMm,
        safetyFactor,
        model,
      });
      return { t, pMaxBar: res.pMaxBar };
    });
    return { mat, pts };
  });

  const maxP = Math.max(
    1400,
    pressureBar * 1.15,
    ...series.flatMap((s) => s.pts.map((p) => p.pMaxBar))
  );
  const yCeiling = Math.ceil(maxP / 500) * 500;

  const toX = (t: number) => padL + ((t - 20) / (400 - 20)) * plotW;
  const toY = (p: number) => padT + (1 - Math.max(0, p) / yCeiling) * plotH;

  const activeEval = evaluatePressureResistance({
    material: activeMaterial,
    pressureBar,
    tempC,
    innerDiameterMm,
    wallThicknessMm,
    safetyFactor,
    model,
  });

  return (
    <section id="courbes" className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Courbe de détarage thermique — Pression admissible P_adm(T)
          </h2>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
            Chute de la pression maximale admissible entre 20 °C et 400 °C pour Dᵢ = {innerDiameterMm} mm, e = {wallThicknessMm} mm
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {displayedMaterials.map((mat) => {
            const isSel = mat.id === activeMaterial.id;
            return (
              <span
                key={mat.id}
                className={`inline-flex items-center gap-1.5 ${
                  isSel ? 'font-bold text-slate-950' : 'text-slate-600'
                }`}
              >
                <span
                  className="w-3 h-0.5 inline-block"
                  style={{
                    backgroundColor: mat.color,
                    height: isSel ? '3px' : '2px',
                  }}
                />
                {mat.shortName}
              </span>
            );
          })}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto border border-slate-200 rounded-lg bg-white"
        role="img"
        aria-label="Courbe de détarage en température des matériaux"
      >
        {/* Target 800-1200 bar band */}
        <rect
          x={padL}
          y={toY(1200)}
          width={plotW}
          height={Math.max(2, toY(800) - toY(1200))}
          fill="#EFF6FF"
          opacity={0.75}
        />
        <text
          x={width - padR - 6}
          y={toY(1000) - 6}
          textAnchor="end"
          className="fill-blue-700 font-mono text-[10px] font-semibold"
        >
          Plage cible 800–1200 bar
        </text>

        {/* Horizontal grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const val = yCeiling * f;
          const y = toY(val);
          return (
            <g key={f}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#E2E8F0" strokeWidth={1} />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {val.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Key vertical markers 250 / 300 / 320 */}
        {KEY_TEMPERATURES.map((kt) => {
          const x = toX(kt);
          return (
            <g key={kt}>
              <line
                x1={x}
                x2={x}
                y1={padT}
                y2={height - padB}
                stroke="#CBD5E1"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={x}
                y={padT - 6}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {kt}°C
              </text>
            </g>
          );
        })}

        {/* Active temperature line */}
        <line
          x1={toX(tempC)}
          x2={toX(tempC)}
          y1={padT}
          y2={height - padB}
          stroke="#0F172A"
          strokeWidth={1.3}
        />

        {/* P_service dashed line */}
        {pressureBar <= yCeiling && (
          <g>
            <line
              x1={padL}
              x2={width - padR}
              y1={toY(pressureBar)}
              y2={toY(pressureBar)}
              stroke="#E11D48"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <text
              x={padL + 6}
              y={toY(pressureBar) - 6}
              className="fill-rose-700 font-mono text-[10px] font-bold"
            >
              P_service = {pressureBar} bar
            </text>
          </g>
        )}

        {/* Material curves */}
        {series.map(({ mat, pts }) => {
          const isSel = mat.id === activeMaterial.id;
          const d = pts
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.t).toFixed(1)} ${toY(pt.pMaxBar).toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={mat.id}
              d={d}
              fill="none"
              stroke={mat.color}
              strokeWidth={isSel ? 2.8 : 1.5}
              strokeDasharray={isSel ? undefined : '4 3'}
              opacity={isSel ? 1 : 0.85}
            />
          );
        })}

        {/* Active dot */}
        <circle
          cx={toX(tempC)}
          cy={toY(activeEval.pMaxBar)}
          r={4.5}
          fill={activeMaterial.color}
          stroke="#FFFFFF"
          strokeWidth={1.8}
        />

        {/* X axis ticks */}
        {[20, 100, 150, 200, 250, 300, 320, 350, 400].map((t) => (
          <text
            key={t}
            x={toX(t)}
            y={height - 12}
            textAnchor="middle"
            className={`font-mono text-[10px] ${
              t === tempC ? 'fill-slate-950 font-bold' : 'fill-slate-500'
            }`}
          >
            {t}°
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600 pt-1">
        <span>
          Point inspecté : <strong className="text-slate-950">{tempC} °C</strong> ·{' '}
          {activeMaterial.shortName} : Rp0,2 ={' '}
          <strong className="text-slate-950">{interpolateRp02(activeMaterial, tempC).toFixed(0)} MPa</strong> ·{' '}
          P_adm ={' '}
          <strong className={activeEval.pMaxBar >= pressureBar ? 'text-emerald-700' : 'text-rose-700'}>
            {activeEval.pMaxBar.toFixed(0)} bar
          </strong>
        </span>
        <span>
          Plafond asymptotique (K → ∞) :{' '}
          <strong className="text-slate-950">
            {activeEval.pAsymptoteBar > 99999 ? '∞' : `${activeEval.pAsymptoteBar.toFixed(0)} bar`}
          </strong>
        </span>
      </div>
    </section>
  );
}
