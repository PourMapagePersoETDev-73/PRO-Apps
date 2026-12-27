import { Plus, Trash2 } from 'lucide-react';
import type {
  BrainstormingItem,
  BudgetResourceRow,
  Mission1K2025State,
} from '../data/mission1K2025Data';

export function K2025GanttBoard({
  k2025Gantt,
}: {
  k2025Gantt: Mission1K2025State['k2025Gantt'];
}) {
  const months = ['Mai 2025', 'Juin 2025', 'Juil. 2025', 'Août 2025', 'Sept. 2025', 'Oct. 2025'];
  const streamClass: Record<Mission1K2025State['k2025Gantt']['tasks'][number]['stream'], string> = {
    Technique: 'bg-[#0B192C]',
    'Fab. & Flux': 'bg-[#0F5C6E]',
    Marketing: 'bg-amber-700',
    'Salon K2025': 'bg-[#D95D1E]',
  };

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
        <table className="w-full text-[11px] border-collapse min-w-[760px]">
          <thead>
            <tr className="text-white">
              <th className="bg-[#0F5C6E] py-2 px-3 text-left font-bold w-80">
                Lot · Tâche K2025 · Pilote
              </th>
              {months.map((m, i) => (
                <th
                  key={m}
                  className={`py-2 px-2 text-center font-bold text-[10px] border-l border-slate-700 ${
                    i === 5 ? 'bg-[#D95D1E]' : 'bg-[#0B192C]'
                  }`}
                >
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {k2025Gantt.tasks.map((task, idx) => (
              <tr key={task.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                <td className="py-2 px-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B192C] leading-snug">{task.label}</span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {task.stream} · {task.owner}
                  </p>
                </td>
                <td colSpan={6} className="p-0 relative h-9">
                  <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                    {months.map((m) => (
                      <div key={m} className="border-l border-slate-100 h-full" />
                    ))}
                  </div>
                  <div
                    className={`absolute top-2 bottom-2 rounded ${streamClass[task.stream]} text-white text-[9px] font-bold flex items-center justify-center px-1.5 whitespace-nowrap overflow-hidden shadow-xs`}
                    style={{
                      left: `${(task.startMonth / 6) * 100}%`,
                      width: `${Math.max(7, (task.durationMonths / 6) * 100)}%`,
                    }}
                    title={`${task.label} (${task.owner})`}
                  >
                    {task.milestoneLabel ?? ''}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-slate-600 font-semibold">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0B192C]" /> Technique
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F5C6E]" /> Fab. &amp; Flux
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-700" /> Marketing / Goodies
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D95D1E]" /> Salon K2025 (Oct.)
          </span>
        </div>
        <span className="text-slate-600 italic">{k2025Gantt.note}</span>
      </div>
      <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] px-3 py-2 text-[11px] font-bold text-amber-900">
        {k2025Gantt.todoNote}
      </div>
    </div>
  );
}

export function BrainstormingBoard({
  brainstorming,
  editMode,
  onChange,
}: {
  brainstorming: Mission1K2025State['brainstorming'];
  editMode: boolean;
  onChange: (next: Mission1K2025State['brainstorming']) => void;
}) {
  const statusStyle: Record<BrainstormingItem['status'], string> = {
    Retenue: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    'En parallèle': 'text-sky-800 bg-sky-50 border-sky-200',
    Écartée: 'text-rose-800 bg-rose-50 border-rose-200',
    'À compléter': 'text-amber-800 bg-amber-50 border-amber-300',
  };

  const addItem = () => {
    onChange({
      ...brainstorming,
      items: [
        ...brainstorming.items,
        {
          id: `bs-${Date.now()}`,
          axis: 'Produit / Architecture',
          idea: 'Nouvelle piste à documenter...',
          origin: 'À préciser',
          status: 'À compléter',
          impact: 'À quantifier',
        },
      ],
    });
  };

  const updateItem = (id: string, patch: Partial<BrainstormingItem>) => {
    onChange({
      ...brainstorming,
      items: brainstorming.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      ...brainstorming,
      items: brainstorming.items.filter((it) => it.id !== id),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-700 leading-relaxed max-w-3xl">
          {brainstorming.sessionNote}
        </p>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F5C6E] hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter une piste</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-[#0F5C6E] text-white text-[11px]">
              <th className="py-2 px-3 text-left w-40">Axe</th>
              <th className="py-2 px-3 text-left">Piste / Idée étudiée</th>
              <th className="py-2 px-3 text-left w-32">Origine</th>
              <th className="py-2 px-3 text-center w-28">Statut</th>
              <th className="py-2 px-3 text-left w-52">Impact / Raison</th>
              {editMode && <th className="w-8" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {brainstorming.items.map((it) => (
              <tr key={it.id} className={it.status === 'À compléter' ? 'bg-amber-50/40' : 'bg-white'}>
                <td className="py-2 px-3 font-bold text-[#0B192C] text-[11px]">
                  {editMode ? (
                    <select
                      value={it.axis}
                      onChange={(e) =>
                        updateItem(it.id, { axis: e.target.value as BrainstormingItem['axis'] })
                      }
                      className="w-full text-[11px] border border-amber-400 rounded px-1 py-0.5 bg-white"
                    >
                      <option>Produit / Architecture</option>
                      <option>Gamme / Diamètres</option>
                      <option>Logistique / Délai</option>
                      <option>Budget / Salon K2025</option>
                    </select>
                  ) : (
                    it.axis
                  )}
                </td>
                <td className="py-2 px-3 text-slate-800">
                  {editMode ? (
                    <input
                      type="text"
                      value={it.idea}
                      onChange={(e) => updateItem(it.id, { idea: e.target.value })}
                      className="w-full text-xs border border-amber-400 rounded px-1.5 py-0.5 bg-white"
                    />
                  ) : (
                    it.idea
                  )}
                </td>
                <td className="py-2 px-3 text-[11px] text-slate-600">
                  {editMode ? (
                    <input
                      type="text"
                      value={it.origin}
                      onChange={(e) => updateItem(it.id, { origin: e.target.value })}
                      className="w-full text-[11px] border border-amber-400 rounded px-1 py-0.5 bg-white"
                    />
                  ) : (
                    it.origin
                  )}
                </td>
                <td className="py-2 px-3 text-center">
                  <select
                    value={it.status}
                    onChange={(e) =>
                      updateItem(it.id, { status: e.target.value as BrainstormingItem['status'] })
                    }
                    className={`text-[10px] font-extrabold rounded border px-1.5 py-0.5 cursor-pointer ${statusStyle[it.status]}`}
                  >
                    <option>Retenue</option>
                    <option>En parallèle</option>
                    <option>Écartée</option>
                    <option>À compléter</option>
                  </select>
                </td>
                <td className="py-2 px-3 text-[11px] text-slate-700">
                  {editMode ? (
                    <input
                      type="text"
                      value={it.impact}
                      onChange={(e) => updateItem(it.id, { impact: e.target.value })}
                      className="w-full text-[11px] border border-amber-400 rounded px-1 py-0.5 bg-white"
                    />
                  ) : (
                    it.impact
                  )}
                </td>
                {editMode && (
                  <td className="py-2 px-1 text-center">
                    <button
                      type="button"
                      onClick={() => removeItem(it.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Supprimer piste"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FiveWhysBoard({
  fiveWhys,
  editMode,
  onChange,
}: {
  fiveWhys: Mission1K2025State['fiveWhys'];
  editMode: boolean;
  onChange: (next: Mission1K2025State['fiveWhys']) => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {fiveWhys.chains.map((chain, ci) => (
        <div
          key={chain.id}
          className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-xs"
        >
          <p className="text-xs font-extrabold text-[#0F5C6E]">{chain.title}</p>
          <div className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-[11px] font-semibold text-[#0B192C]">
            Constat : {chain.symptom}
          </div>
          <ol className="space-y-1.5">
            {chain.whys.map((w, wi) => (
              <li key={wi} className="flex items-start gap-2 text-[11px]">
                <span className="w-5 h-5 rounded-full bg-[#0B192C] text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {wi + 1}
                </span>
                {editMode ? (
                  <input
                    type="text"
                    value={w}
                    onChange={(e) => {
                      const chains = [...fiveWhys.chains];
                      const whys = [...chain.whys];
                      whys[wi] = e.target.value;
                      chains[ci] = { ...chain, whys };
                      onChange({ chains });
                    }}
                    className="w-full text-[11px] border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                  />
                ) : (
                  <span
                    className={`leading-snug ${
                      w.includes('À compléter') ? 'text-[#D95D1E] font-semibold' : 'text-slate-700'
                    }`}
                  >
                    {w}
                  </span>
                )}
              </li>
            ))}
          </ol>
          <div className="rounded-lg bg-[#FFF4E8] border border-amber-300 px-3 py-2 text-[11px] space-y-1">
            <p className="text-amber-950">
              <strong>Cause racine :</strong> {chain.rootCause}
            </p>
            <p className="text-emerald-900">
              <strong>Contre-mesure :</strong> {chain.countermeasure}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function QqoqccpBoard({
  qqoqccp,
  editMode,
  onChange,
}: {
  qqoqccp: Mission1K2025State['qqoqccp'];
  editMode: boolean;
  onChange: (next: Mission1K2025State['qqoqccp']) => void;
}) {
  const updateCell = (
    rowIdx: number,
    field: 'partsAndBuild' | 'marketingAndDocs' | 'goodiesAndStand',
    value: string
  ) => {
    const rows = [...qqoqccp.rows];
    rows[rowIdx] = { ...rows[rowIdx], [field]: value };
    onChange({ ...qqoqccp, rows });
  };

  return (
    <div className="space-y-2.5">
      <p className="text-[11px] text-slate-700">{qqoqccp.objective}</p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-[11px] border-collapse min-w-[740px]">
          <thead>
            <tr className="bg-[#0F5C6E] text-white">
              <th className="py-2 px-3 text-left w-36">Question</th>
              <th className="py-2 px-3 text-left">1 · Fab. pièces &amp; montage démo</th>
              <th className="py-2 px-3 text-left">2 · Marketing, brochures &amp; impressions</th>
              <th className="py-2 px-3 text-left">3 · Goodies, stand &amp; formation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {qqoqccp.rows.map((r, ri) => (
              <tr key={r.id} className={ri % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                <td className="py-2 px-3 font-extrabold text-[#0B192C] align-top">
                  {r.label}
                </td>
                {(['partsAndBuild', 'marketingAndDocs', 'goodiesAndStand'] as const).map((field) => (
                  <td key={field} className="py-2 px-3 text-slate-700 align-top">
                    {editMode ? (
                      <textarea
                        rows={2}
                        value={r[field]}
                        onChange={(e) => updateCell(ri, field, e.target.value)}
                        className="w-full text-[11px] border border-amber-400 rounded p-1 bg-amber-50/30"
                      />
                    ) : (
                      <span
                        className={
                          r[field].toLowerCase().includes('à compléter')
                            ? 'leading-snug'
                            : 'leading-snug'
                        }
                      >
                        {r[field]}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BudgetSobreBoard({
  budget,
  editMode,
  onChange,
}: {
  budget: Mission1K2025State['budget'];
  editMode: boolean;
  onChange: (next: Mission1K2025State['budget']) => void;
}) {
  const ownerBadge: Record<BudgetResourceRow['owner'], string> = {
    'Groupe Yudo': 'bg-sky-100 text-sky-900 border-sky-200',
    'Interne FR': 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Externe: 'bg-slate-100 text-slate-800 border-slate-300',
    'À confirmer': 'bg-amber-100 text-amber-900 border-amber-300',
  };

  const updateRow = (idx: number, patch: Partial<BudgetResourceRow>) => {
    const rows = [...budget.rows];
    rows[idx] = { ...rows[idx], ...patch };
    onChange({ ...budget, rows });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-[#0B192C] text-white px-3.5 py-2.5 text-xs leading-relaxed">
        <strong className="text-amber-400">Stratégie budget : </strong>
        {budget.principle}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-[11px] border-collapse min-w-[660px]">
          <thead>
            <tr className="bg-[#0F5C6E] text-white">
              <th className="py-2 px-3 text-left">Poste</th>
              <th className="py-2 px-3 text-center w-32">Prise en charge</th>
              <th className="py-2 px-3 text-center w-44">Montant / Estimation</th>
              <th className="py-2 px-3 text-left">Justificatif / Levier sobriété</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {budget.rows.map((row, idx) => (
              <tr key={row.id} className={row.isPending ? 'bg-[#FFF4E8]/70' : 'bg-white'}>
                <td className="py-2 px-3 font-bold text-[#0B192C]">{row.item}</td>
                <td className="py-2 px-3 text-center">
                  {editMode ? (
                    <select
                      value={row.owner}
                      onChange={(e) =>
                        updateRow(idx, { owner: e.target.value as BudgetResourceRow['owner'] })
                      }
                      className="text-[10px] font-bold border border-amber-400 rounded px-1 py-0.5 bg-white"
                    >
                      <option>Groupe Yudo</option>
                      <option>Interne FR</option>
                      <option>Externe</option>
                      <option>À confirmer</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap ${ownerBadge[row.owner]}`}
                    >
                      {row.owner}
                    </span>
                  )}
                </td>
                <td className="py-2 px-3 text-center font-mono">
                  {editMode ? (
                    <input
                      type="text"
                      value={row.amountEur}
                      onChange={(e) =>
                        updateRow(idx, { amountEur: e.target.value, isPending: false })
                      }
                      className="w-full text-center text-[11px] border border-amber-400 rounded px-1.5 py-0.5 bg-white"
                    />
                  ) : (
                    <span className={row.isPending ? 'text-[#D95D1E] font-bold' : 'text-slate-800 font-semibold'}>
                      {row.amountEur}
                    </span>
                  )}
                </td>
                <td className="py-2 px-3 text-slate-600">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] px-3 py-2 text-[11px] font-bold text-amber-900">
        {budget.todoNote}
      </div>
    </div>
  );
}
