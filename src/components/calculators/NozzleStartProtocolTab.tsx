import { useMemo, useState } from 'react';
import { ArrowRight, Eye, Flame } from 'lucide-react';
import { PROTOCOL_CBMOX_DRILLINGS, type BandConfigInput } from '../../data/nozzleHeatingBenchData';
import { simulateStartingProtocolRetrospective } from '../../utils/nozzleHeatingSolver';

interface NozzleStartProtocolTabProps {
  setpointC: number;
  onLoadConfigToBench: (cfg: {
    bodyLengthMm: number;
    heatingMode: 'multizone' | 'monozone';
    bands: BandConfigInput[];
    gapsBetweenMm: number[];
    tipOffsetMm: number;
    showHoles: boolean;
  }) => void;
}

export function NozzleStartProtocolTab({
  setpointC,
  onLoadConfigToBench,
}: NozzleStartProtocolTabProps) {
  const [zMm, setZMm] = useState<156 | 260 | 520 | 832>(520);
  const [nozzleClass, setNozzleClass] = useState<'A_B' | 'C'>('A_B');
  const [heatingMode, setHeatingMode] = useState<'multizone' | 'monozone'>('multizone');
  const [thcStrategy, setThcStrategy] = useState<'access_x1_21' | 'centered_50' | 'xhaut_20'>(
    'access_x1_21'
  );
  const [plasticFlowEnabled, setPlasticFlowEnabled] = useState<boolean>(false);
  const [showTruePhysics, setShowTruePhysics] = useState<boolean>(true);

  const retro = useMemo(
    () =>
      simulateStartingProtocolRetrospective({
        zMm,
        nozzleClass,
        heatingMode,
        thcStrategy,
        plasticFlowEnabled,
        setpointC,
      }),
    [zMm, nozzleClass, heatingMode, thcStrategy, plasticFlowEnabled, setpointC]
  );

  const protoRef = useMemo(
    () => PROTOCOL_CBMOX_DRILLINGS.find((p) => p.zMm === zMm) ?? PROTOCOL_CBMOX_DRILLINGS[2],
    [zMm]
  );

  // SVG chart dimensions
  const w = 840;
  const h = 250;
  const pl = 48;
  const pr = 22;
  const pt = 22;
  const pb = 34;
  const pw = w - pl - pr;
  const ph = h - pt - pb;

  const yLo = Math.min(200, Math.floor((Math.min(retro.trueContinuousMinC, setpointC - 35) - 5) / 10) * 10);
  const yHi = Math.max(305, Math.ceil((Math.max(retro.trueContinuousMaxC, setpointC + 45) + 8) / 10) * 10);
  const sx = (x: number) => pl + (x / Math.max(1, retro.bodyLengthMm)) * pw;
  const sy = (t: number) => pt + (1 - (t - yLo) / Math.max(1, yHi - yLo)) * ph;

  // Polyline joining ONLY the fixed X1..X18 drillings (what the initial protocol measured)
  const sortedStations = [...retro.stationReadings].sort((a, b) => a.xMm - b.xMm);
  const holesOnlyPath = sortedStations
    .map((s, i) => {
      const t = plasticFlowEnabled ? s.flowHoleTempC : s.dryHoleTempC;
      return `${i === 0 ? 'M' : 'L'} ${sx(s.xMm).toFixed(1)} ${sy(t).toFixed(1)}`;
    })
    .join(' ');

  const trueContinuousPath = retro.simResult.profile
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.xMm).toFixed(1)} ${sy(p.tempC).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-950">
              Protocole de Départ Rétrospectif : Ce que les Essais Initiaux (X1..X18 &amp; BDDsimple) auraient donné
            </h2>
            <p className="text-xs text-slate-600 max-w-4xl">
              Maintenant que les phénomènes réels (pont thermique Embout, réservoir calorifique PIC, biais X1TC=−21 mm sur H90, advection matière) sont modélisés,
              comparez ce que voyaient uniquement les perçages fixes de <span className="font-mono font-bold">Protocole1-PositionsTHC</span> face à la réalité physique continue révélée en Acte 2.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onLoadConfigToBench({
                bodyLengthMm: retro.bodyLengthMm,
                heatingMode: retro.heatingMode,
                bands: retro.configUsed.bands,
                gapsBetweenMm: retro.configUsed.gapsBetweenMm,
                tipOffsetMm: retro.configUsed.tipOffsetMm,
                showHoles: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Charger ce scénario sur le Banc</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Selector bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="space-y-1">
            <span className="block text-[11px] font-bold text-slate-700">Buse Protocole 1</span>
            <div className="grid grid-cols-4 gap-1">
              {([156, 260, 520, 832] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZMm(z)}
                  className={`py-1.5 text-xs font-mono font-bold rounded-md border cursor-pointer ${
                    zMm === z
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-800 border-slate-300'
                  }`}
                >
                  Z{z}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-bold text-slate-700">Règle Access BDDsimple</span>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setNozzleClass('A_B')}
                className={`py-1.5 text-xs font-bold rounded-md border cursor-pointer ${
                  nozzleClass === 'A_B'
                    ? 'bg-[#0B192C] text-white border-[#0B192C]'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                Buse A/B (H50)
              </button>
              <button
                type="button"
                onClick={() => setNozzleClass('C')}
                className={`py-1.5 text-xs font-bold rounded-md border cursor-pointer ${
                  nozzleClass === 'C'
                    ? 'bg-red-700 text-white border-red-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                Buse C (H90!)
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-bold text-slate-700">Technologie testée</span>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setHeatingMode('multizone')}
                className={`py-1.5 text-xs font-bold rounded-md border cursor-pointer ${
                  heatingMode === 'multizone'
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                Multizone
              </button>
              <button
                type="button"
                onClick={() => setHeatingMode('monozone')}
                className={`py-1.5 text-xs font-bold rounded-md border cursor-pointer ${
                  heatingMode === 'monozone'
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'bg-white text-slate-800 border-slate-300'
                }`}
              >
                Spirale 817019
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">Position THC testée</label>
            <select
              value={thcStrategy}
              onChange={(e) =>
                setThcStrategy(e.target.value as 'access_x1_21' | 'centered_50' | 'xhaut_20')
              }
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
            >
              <option value="access_x1_21">Access BDD (X1TC=−21 mm)</option>
              <option value="centered_50">Centré (50 % H)</option>
              <option value="xhaut_20">Xhaut (20 % H · piège PIC)</option>
            </select>
          </div>

          <div className="space-y-1 flex flex-col justify-between">
            <span className="block text-[11px] font-bold text-slate-700">Condition &amp; Affichage</span>
            <div className="flex flex-col gap-1 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={plasticFlowEnabled}
                  onChange={() => setPlasticFlowEnabled((v) => !v)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Flux plastique (vs banc sec)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-sky-900">
                <input
                  type="checkbox"
                  checked={showTruePhysics}
                  onChange={() => setShowTruePhysics((v) => !v)}
                  className="rounded border-slate-300 text-sky-700"
                />
                <span>Révéler courbe continue + PIC</span>
              </label>
            </div>
          </div>
        </div>

        {/* Comparison KPIs: Apparent Holes vs Reality */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-600" />
              <span>Vue Trous X1..X{retro.stationReadings.length} Seuls</span>
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-slate-950">
              {retro.holesOnlyMinC}–{retro.holesOnlyMaxC} °C
            </p>
            <p className="text-[11px] font-mono text-slate-600">
              Amp. apparente {retro.holesOnlyAmpC} °C · {retro.protocolVerdictApparent}
            </p>
          </div>

          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-orange-600" />
              <span>Réalité Continue + PIC Interne</span>
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-sky-900">
              {retro.trueContinuousMinC}–{retro.trueContinuousMaxC} °C
            </p>
            <p className="text-[11px] font-mono text-sky-800">
              Amp. réelle {retro.trueContinuousAmpC} °C · {retro.postActe2VerdictReal}
            </p>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-amber-950">Angle Mort Entre Trous / PIC</p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-amber-800">
              +{retro.hiddenPicDeltaC.toFixed(1)} °C pic / −{retro.blindColdValleyDeltaC.toFixed(1)} °C froid
            </p>
            <p className="text-[11px] text-amber-900">
              Écart manqué entre les perçages fixes Protocole 1
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-slate-600">Configuration Access Baseline</p>
            <p className="text-sm font-extrabold font-mono text-slate-950 truncate">
              {heatingMode === 'monozone'
                ? 'Spirale 4×5 / 70 / 2×7 mm'
                : retro.configUsed.bands.map((b) => `H${b.heightMm}(${b.thcPosPct}%)`).join(' + ')}
            </p>
            <p className="text-[11px] text-slate-600 truncate">{protoRef.accessBaselineDesc}</p>
          </div>
        </div>

        {/* SVG Chart comparing Fixed Holes Polyline vs True Continuous Physics */}
        <div className="space-y-2">
          <div className="w-full overflow-x-auto border border-slate-200 rounded-xl p-3 bg-white">
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[620px] h-auto">
              <rect
                x={pl}
                y={sy(setpointC + 20)}
                width={pw}
                height={Math.max(2, sy(setpointC - 20) - sy(setpointC + 20))}
                fill="#10B981"
                fillOpacity={0.09}
              />
              {[-40, -20, 0, 20, 40, 60].map((d) => {
                const tv = setpointC + d;
                if (tv < yLo || tv > yHi) return null;
                const py = sy(tv);
                const isTol = Math.abs(d) === 20;
                return (
                  <g key={`pr-y-${d}`}>
                    <line
                      x1={pl}
                      y1={py}
                      x2={pl + pw}
                      y2={py}
                      stroke={isTol ? '#EF4444' : d === 0 ? '#64748B' : '#E2E8F0'}
                      strokeDasharray={isTol ? '5 4' : d === 0 ? '3 3' : undefined}
                      strokeWidth={isTol ? 1.4 : 1}
                    />
                    <text x={pl - 8} y={py + 4} textAnchor="end" fill="#64748B" fontSize="10" fontFamily="monospace">
                      {tv}°
                    </text>
                  </g>
                );
              })}

              {/* True physical 1D profile */}
              {showTruePhysics && (
                <path d={trueContinuousPath} fill="none" stroke="#EA580C" strokeWidth={2.5} />
              )}

              {/* Holes-only polyline (what Protocole 1 alone saw) */}
              <path
                d={holesOnlyPath}
                fill="none"
                stroke="#0F172A"
                strokeWidth={2}
                strokeDasharray="5 4"
              />

              {/* Station dots */}
              {sortedStations.map((s) => {
                const t = plasticFlowEnabled ? s.flowHoleTempC : s.dryHoleTempC;
                return (
                  <g key={`st-${s.holeName}`}>
                    <circle
                      cx={sx(s.xMm)}
                      cy={sy(t)}
                      r={s.isRegulated ? 5 : 3.5}
                      fill={s.isRegulated ? '#10B981' : '#0F172A'}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                    />
                    <text
                      x={sx(s.xMm)}
                      y={h - 10}
                      textAnchor="middle"
                      fill={s.isRegulated ? '#047857' : '#64748B'}
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight={s.isRegulated ? '700' : '400'}
                    >
                      {s.holeName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-900 inline-block" />
              Mesures seules aux trous fixes X1..X{retro.stationReadings.length} (Protocole 1)
            </span>
            {showTruePhysics && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-orange-700">
                <span className="w-4 h-0.5 bg-orange-600 inline-block" />
                Vérité physique continue + pics internes (Acte 2 / Solveur)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              Trou de régulation THC (vert sur plan Protocole 1)
            </span>
          </div>
        </div>

        {/* 2 columns: Would Have Found vs Would Have Missed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
            <h3 className="text-sm font-extrabold text-emerald-950">
              Ce que les essais seuls du Protocole de départ auraient trouvé immédiatement
            </h3>
            <ul className="space-y-2 text-xs text-slate-800 list-disc pl-4">
              {retro.wouldHaveFound.map((txt, i) => (
                <li key={`found-${i}`}>{txt}</li>
              ))}
            </ul>
          </div>

          <div className="p-5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
            <h3 className="text-sm font-extrabold text-amber-950">
              Ce que le Protocole de départ aurait manqué ou masqué sans l’Acte 2
            </h3>
            <ul className="space-y-2 text-xs text-slate-800 list-disc pl-4">
              {retro.wouldHaveMissed.map((txt, i) => (
                <li key={`missed-${i}`}>{txt}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
