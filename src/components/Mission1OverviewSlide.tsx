import type { Dispatch, SetStateAction } from 'react';
import type { Mission1K2025State } from '../data/mission1K2025Data';

interface Mission1OverviewBodyProps {
  state: Mission1K2025State;
  setState: Dispatch<SetStateAction<Mission1K2025State>>;
  editMode: boolean;
}

const MONTHS = ['Mai 2025', 'Juin 2025', 'Juil. 2025', 'Août 2025', 'Sept. 2025', 'Oct. 2025'];

function Mission1GovernanceDiagram({ org }: { org: Mission1K2025State['mission']['org'] }) {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 430 430"
        className="w-full max-w-[430px] h-auto select-none"
        role="img"
        aria-label="Schéma de travail et responsabilités"
      >
        <defs>
          <marker
            id="m1-arrow-dark-end"
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3.5"
            orient="auto"
          >
            <path d="M0,0 L7,3.5 L0,7 z" fill="#0B192C" />
          </marker>
          <marker
            id="m1-arrow-dark-start"
            markerWidth="7"
            markerHeight="7"
            refX="2"
            refY="3.5"
            orient="auto"
          >
            <path d="M7,0 L0,3.5 L7,7 z" fill="#0B192C" />
          </marker>
          <marker
            id="m1-arrow-orange"
            markerWidth="7"
            markerHeight="7"
            refX="4.5"
            refY="3.5"
            orient="auto"
          >
            <path d="M0,0.4 L7,3.5 L0,6.6 z" fill="#E66424" />
          </marker>
          <marker
            id="m1-arrow-orange-start"
            markerWidth="7"
            markerHeight="7"
            refX="2.5"
            refY="3.5"
            orient="auto"
          >
            <path d="M7,0.4 L0,3.5 L7,6.6 z" fill="#E66424" />
          </marker>
        </defs>

        {/* Top executive hierarchy: Paul (CEO Groupe Yudo) -> Jin (DG Runipsys Europe) */}
        <rect x="115" y="4" width="200" height="28" rx="6" fill="#2A4B7C" />
        <text
          x="215"
          y="22"
          textAnchor="middle"
          fontSize="10.8"
          fontWeight="700"
          fill="#FFFFFF"
        >
          {org.bossSub}
        </text>
        <line
          x1="215"
          y1="32"
          x2="215"
          y2="46"
          stroke="#0B192C"
          strokeWidth="2.2"
          markerEnd="url(#m1-arrow-dark-end)"
        />
        <rect x="18" y="48" width="394" height="32" rx="7" fill="#0B192C" />
        <text
          x="215"
          y="68"
          textAnchor="middle"
          fontSize="11.2"
          fontWeight="700"
          fill="#FFFFFF"
        >
          {org.boss}
        </text>

        {/* Bidirectional curved orange flow arrows connecting the 4 circles */}
        <path
          d="M 152 146 Q 215 130 278 146"
          fill="none"
          stroke="#E66424"
          strokeWidth="4.2"
          markerStart="url(#m1-arrow-orange-start)"
          markerEnd="url(#m1-arrow-orange)"
        />
        <path
          d="M 358 216 Q 372 250 358 282"
          fill="none"
          stroke="#E66424"
          strokeWidth="4.2"
          markerStart="url(#m1-arrow-orange-start)"
          markerEnd="url(#m1-arrow-orange)"
        />
        <path
          d="M 278 352 Q 215 368 152 352"
          fill="none"
          stroke="#E66424"
          strokeWidth="4.2"
          markerStart="url(#m1-arrow-orange-start)"
          markerEnd="url(#m1-arrow-orange)"
        />
        <path
          d="M 72 282 Q 58 250 72 216"
          fill="none"
          stroke="#E66424"
          strokeWidth="4.2"
          markerStart="url(#m1-arrow-orange-start)"
          markerEnd="url(#m1-arrow-orange)"
        />

        {/* 4 Orange-ringed white circles */}
        {/* Top-left: Chine (Wenqing & ZhaoZhao) */}
        <circle cx="88" cy="158" r="72" fill="#FFFFFF" stroke="#D95D1E" strokeWidth="2.8" />
        <foreignObject x="26" y="102" width="124" height="112">
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 leading-tight">
            <span className="text-[13px] font-extrabold text-[#D95D1E] mb-1">Chine</span>
            <span className="text-[10px] text-slate-800 whitespace-pre-line">{org.china}</span>
          </div>
        </foreignObject>

        {/* Top-right: Appui France */}
        <circle cx="342" cy="158" r="72" fill="#FFFFFF" stroke="#D95D1E" strokeWidth="2.8" />
        <foreignObject x="280" y="100" width="124" height="116">
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 leading-tight">
            <span className="text-[13px] font-extrabold text-[#D95D1E] mb-1">Appui France</span>
            <span className="text-[10px] text-slate-800">{org.france}</span>
          </div>
        </foreignObject>

        {/* Bottom-left: Chine (Sean / Yudo Suzhou) */}
        <circle cx="88" cy="336" r="72" fill="#FFFFFF" stroke="#D95D1E" strokeWidth="2.8" />
        <foreignObject x="26" y="280" width="124" height="112">
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 leading-tight">
            <span className="text-[13px] font-extrabold text-[#D95D1E] mb-1">Chine</span>
            <span className="text-[10.5px] text-slate-800">{org.factory}</span>
          </div>
        </foreignObject>

        {/* Bottom-right: Corée du Sud */}
        <circle cx="342" cy="336" r="72" fill="#FFFFFF" stroke="#D95D1E" strokeWidth="2.8" />
        <foreignObject x="280" y="280" width="124" height="112">
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 leading-tight">
            <span className="text-[13px] font-extrabold text-[#D95D1E] mb-1">Corée du Sud</span>
            <span className="text-[10.5px] text-slate-800">{org.korea}</span>
          </div>
        </foreignObject>

        {/* Vertical double-headed arrow: Jin <-> Center Alberto */}
        <line
          x1="215"
          y1="82"
          x2="215"
          y2="211"
          stroke="#0B192C"
          strokeWidth="2.2"
          markerStart="url(#m1-arrow-dark-start)"
          markerEnd="url(#m1-arrow-dark-end)"
        />
        <text x="206" y="95" textAnchor="end" fontSize="9.6" fontWeight="600" fill="#1E293B">
          présentation des choix
        </text>
        <text x="224" y="95" textAnchor="start" fontSize="9.6" fontWeight="600" fill="#1E293B">
          coordination
        </text>

        {/* Diagonal double-headed arrows: Center Alberto <-> 4 circles */}
        <line
          x1="151"
          y1="217"
          x2="132"
          y2="201"
          stroke="#0B192C"
          strokeWidth="2"
          markerStart="url(#m1-arrow-dark-start)"
          markerEnd="url(#m1-arrow-dark-end)"
        />
        <line
          x1="279"
          y1="217"
          x2="298"
          y2="201"
          stroke="#0B192C"
          strokeWidth="2"
          markerStart="url(#m1-arrow-dark-start)"
          markerEnd="url(#m1-arrow-dark-end)"
        />
        <line
          x1="151"
          y1="281"
          x2="132"
          y2="299"
          stroke="#0B192C"
          strokeWidth="2"
          markerStart="url(#m1-arrow-dark-start)"
          markerEnd="url(#m1-arrow-dark-end)"
        />
        <line
          x1="279"
          y1="281"
          x2="298"
          y2="299"
          stroke="#0B192C"
          strokeWidth="2"
          markerStart="url(#m1-arrow-dark-start)"
          markerEnd="url(#m1-arrow-dark-end)"
        />

        {/* Center orange rounded box: Moi · Alberto */}
        <rect x="136" y="218" width="158" height="62" rx="10" fill="#E66424" />
        <foreignObject x="142" y="220" width="146" height="58">
          <div className="w-full h-full flex flex-col items-center justify-center text-center leading-tight text-white">
            <span className="text-[11px] font-extrabold">{org.lead} ·</span>
            <span className="text-[10.5px] font-bold">{org.leadSub}</span>
          </div>
        </foreignObject>
      </svg>
      <p className="text-[11px] italic text-slate-600 mt-0.5">
        Schéma de travail et responsabilités
      </p>
    </div>
  );
}

function Mission1CompactGantt({
  tasks,
}: {
  tasks: Mission1K2025State['mission']['compactGantt'];
}) {
  const toneBg = (tone: 'navy' | 'teal' | 'orange') =>
    tone === 'navy' ? 'bg-[#0B192C]' : tone === 'teal' ? 'bg-[#1D5E6B]' : 'bg-[#C24F12]';

  // 8 oct. 2025 line sits inside month index 5 (Oct. 2025), at ~25% of the month column
  const oct8LinePct = ((5 + 0.25) / 6) * 100;

  return (
    <div>
      <div className="rounded-lg border border-slate-300 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header row */}
            <div className="grid grid-cols-12 text-[10.5px] font-bold text-white">
              <div className="col-span-5 bg-[#0B192C] px-2.5 py-1.5 border-r border-slate-700">
                Tâche · pilote
              </div>
              <div className="col-span-7 grid grid-cols-6">
                {MONTHS.map((m, i) => (
                  <div
                    key={m}
                    className={`py-1.5 text-center border-r last:border-r-0 border-slate-700/70 ${
                      i === 5 ? 'bg-[#D95D1E]' : 'bg-[#0B192C]'
                    }`}
                  >
                    {m}
                  </div>
                ))}
              </div>
            </div>

            {/* Rows */}
            <div className="relative divide-y divide-slate-200/90">
              {tasks.map((task, idx) => {
                const leftPct = Math.max(0, Math.min(100, (task.startMonth / 6) * 100));
                const widthPct = Math.max(3, Math.min(100 - leftPct, (task.durationMonths / 6) * 100));
                return (
                  <div
                    key={task.id}
                    className={`grid grid-cols-12 items-center text-[10px] ${
                      idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'
                    }`}
                  >
                    <div className="col-span-5 px-2.5 py-1.5 flex items-center justify-between gap-2 border-r border-slate-200 min-w-0">
                      <span className="font-bold text-[#0B192C] leading-tight">
                        {task.label}
                      </span>
                      <span className="text-[9.5px] text-slate-600 text-right leading-tight shrink-0 max-w-[105px]">
                        {task.owner}
                      </span>
                    </div>
                    <div className="col-span-7 relative h-7 flex items-center">
                      {/* Month grid lines */}
                      <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                        {MONTHS.map((m) => (
                          <div key={m} className="border-r last:border-r-0 border-slate-200/70 h-full" />
                        ))}
                      </div>
                      {/* Dashed 8 oct line */}
                      <div
                        style={{ left: `${oct8LinePct}%` }}
                        className="absolute top-0 bottom-0 border-l border-dashed border-[#D95D1E]/75 pointer-events-none z-10"
                      />
                      {/* Bar */}
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`relative z-20 h-4 rounded-xs ${toneBg(task.tone)} flex items-center justify-center`}
                        title={`${task.label} — ${task.owner}`}
                      >
                        {task.barLabel && (
                          <span className="text-[8.5px] font-bold text-white whitespace-nowrap px-0.5 leading-none">
                            {task.barLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <p className="text-[11px] italic text-slate-600 text-center mt-1.5">
        Planning et étapes clés de la mission
      </p>
    </div>
  );
}

export function Mission1OverviewBody({
  state,
  setState,
  editMode,
}: Mission1OverviewBodyProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* LEFT COLUMN (7.5 / 12 ≈ 7 cols): Context table + Compact 6-month Gantt */}
      <div className="lg:col-span-7 flex flex-col gap-3.5 min-w-0">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#0F5C6E] text-white">
                <th className="py-2 px-3 text-left w-28 font-bold">Rubrique</th>
                <th className="py-2 px-3 text-left font-bold">Contenu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.mission.rows.map((r, idx) => (
                <tr key={r.id}>
                  <td className="py-1.5 px-3 font-bold text-[#0B192C] align-top bg-slate-50/50">
                    {r.label}
                  </td>
                  <td className="py-1.5 px-3 text-slate-800 leading-snug">
                    {editMode ? (
                      <textarea
                        rows={2}
                        value={r.value}
                        onChange={(e) => {
                          const rows = [...state.mission.rows];
                          rows[idx] = { ...r, value: e.target.value };
                          setState((prev) => ({
                            ...prev,
                            mission: { ...prev.mission, rows },
                          }));
                        }}
                        className="w-full text-xs border border-amber-400 rounded p-1 bg-amber-50/40"
                      />
                    ) : (
                      r.value
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Mission1CompactGantt tasks={state.mission.compactGantt} />
      </div>

      {/* RIGHT COLUMN (5 / 12): Governance circle diagram + Budget sobre callout */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-3 min-w-0">
        <Mission1GovernanceDiagram org={state.mission.org} />

        {/* Editable Orange Budget Sobre Box */}
        <div className="rounded-md border-2 border-dashed border-[#D95D1E] bg-[#FFF4E8] px-3.5 py-2.5 text-xs text-[#C2410C] font-medium leading-snug">
          {editMode ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={state.mission.todoBudgetVolume}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    mission: { ...prev.mission, todoBudgetVolume: e.target.value },
                  }))
                }
                className="w-full text-xs border border-amber-400 rounded p-1.5 bg-white text-slate-900"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  placeholder="Budget (€)"
                  value={state.mission.budgetEur}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      mission: { ...prev.mission, budgetEur: e.target.value },
                    }))
                  }
                  className="px-2 py-1 rounded bg-white border border-amber-400 text-[11px] text-slate-900"
                />
                <input
                  type="text"
                  placeholder="Syst./an"
                  value={state.mission.annualSystems}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      mission: { ...prev.mission, annualSystems: e.target.value },
                    }))
                  }
                  className="px-2 py-1 rounded bg-white border border-amber-400 text-[11px] text-slate-900"
                />
                <input
                  type="text"
                  placeholder="Points/an"
                  value={state.mission.annualPoints}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      mission: { ...prev.mission, annualPoints: e.target.value },
                    }))
                  }
                  className="px-2 py-1 rounded bg-white border border-amber-400 text-[11px] text-slate-900"
                />
              </div>
            </div>
          ) : (
            <p>{state.mission.todoBudgetVolume}</p>
          )}
        </div>
      </div>
    </div>
  );
}
