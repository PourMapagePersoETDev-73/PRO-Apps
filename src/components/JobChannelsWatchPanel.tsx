import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  CHANNEL_FREQUENCY_OPTIONS,
  ChannelWatchSummary,
  JobChannelConfig,
  getChannelBadgeClasses,
  getChannelWatchStatusMeta,
} from '../data/jobChannelsData';
import { formatFrDate } from '../data/jobSearchData';

interface JobChannelsWatchPanelProps {
  summaries: ChannelWatchSummary[];
  todayIso: string;
  onMarkCheckedToday: (channelId: string) => void;
  onUpdateChannel: (channelId: string, patch: Partial<JobChannelConfig>) => void;
  onAddChannel: (channel: { name: string; url: string; checkFrequencyDays: number }) => void;
  onDeleteChannel: (channelId: string) => void;
  onFilterByChannel: (channelName: string) => void;
  onOpenOffer?: (jobId: string) => void;
  sanitizeUrl: (url: string) => string;
}

type ChannelPanelFilter = 'all' | 'due_or_never' | 'fresh';

function formatElapsedLabel(daysSince: number | null): string {
  if (daysSince === null) return 'Jamais vérifié';
  if (daysSince === 0) return "Aujourd'hui";
  if (daysSince === 1) return 'Hier (1 j)';
  return `Il y a ${daysSince} j`;
}

export function JobChannelsWatchPanel({
  summaries,
  todayIso,
  onMarkCheckedToday,
  onUpdateChannel,
  onAddChannel,
  onDeleteChannel,
  onFilterByChannel,
  onOpenOffer,
  sanitizeUrl,
}: JobChannelsWatchPanelProps) {
  const [filter, setFilter] = useState<ChannelPanelFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newFreq, setNewFreq] = useState('7');

  const kpis = useMemo(() => {
    const total = summaries.length;
    const dueCount = summaries.filter((s) => s.status === 'due').length;
    const soonCount = summaries.filter((s) => s.status === 'soon').length;
    const neverCount = summaries.filter((s) => s.status === 'never').length;
    const freshCount = summaries.filter((s) => s.status === 'fresh').length;
    const linkedOffers = summaries.reduce((acc, s) => acc + s.offerCount, 0);
    const mostRecent = [...summaries]
      .filter((s) => Boolean(s.effectiveLastCheckedDate))
      .sort((a, b) => b.effectiveLastCheckedDate.localeCompare(a.effectiveLastCheckedDate))[0];
    return {
      total,
      dueCount,
      soonCount,
      neverCount,
      freshCount,
      linkedOffers,
      mostRecent,
    };
  }, [summaries]);

  const sortedAndFiltered = useMemo(() => {
    const filtered = summaries.filter((s) => {
      if (filter === 'due_or_never') {
        return s.status === 'due' || s.status === 'soon' || s.status === 'never';
      }
      if (filter === 'fresh') {
        return s.status === 'fresh';
      }
      return true;
    });

    const rank: Record<ChannelWatchSummary['status'], number> = {
      due: 0,
      soon: 1,
      never: 2,
      fresh: 3,
    };

    return [...filtered].sort((a, b) => {
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      const da = a.daysSince ?? -1;
      const db = b.daysSince ?? -1;
      if (db !== da) return db - da;
      return b.offerCount - a.offerCount;
    });
  }, [summaries, filter]);

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    onAddChannel({
      name: trimmedName,
      url: newUrl.trim(),
      checkFrequencyDays: Math.max(1, Math.min(90, Number(newFreq) || 7)),
    });
    setNewName('');
    setNewUrl('');
    setNewFreq('7');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      {/* Header & KPIs */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600" />
              Veille des sites d’emploi & canaux de sourcing
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Chaque offre rattachée à un site met automatiquement à jour sa dernière date de consultation (la plus récente entre la date de l’annonce et votre marquage manuel).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer shrink-0 whitespace-nowrap self-start lg:self-auto"
          >
            <Plus className="w-3.5 h-3.5 text-sky-400" />
            Ajouter un site / canal
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="border border-slate-200 rounded-lg px-3 py-2.5 bg-slate-50/70">
            <div className="text-[11px] font-semibold text-slate-500">Sites suivis</div>
            <div className="text-xl font-extrabold text-slate-950 tabular-nums mt-0.5">
              {kpis.total}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {kpis.freshCount} à jour · {kpis.neverCount} jamais vus
            </div>
          </div>

          <div
            className={`border rounded-lg px-3 py-2.5 ${
              kpis.dueCount > 0
                ? 'border-rose-200 bg-rose-50/60'
                : 'border-emerald-200 bg-emerald-50/50'
            }`}
          >
            <div
              className={`text-[11px] font-semibold ${
                kpis.dueCount > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              En retard (à regarder)
            </div>
            <div
              className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                kpis.dueCount > 0 ? 'text-rose-800' : 'text-emerald-800'
              }`}
            >
              {kpis.dueCount}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              {kpis.soonCount > 0
                ? `+ ${kpis.soonCount} bientôt à revoir`
                : 'Aucune alerte imminente'}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg px-3 py-2.5 bg-slate-50/70">
            <div className="text-[11px] font-semibold text-slate-500">Offres rattachées</div>
            <div className="text-xl font-extrabold text-slate-950 tabular-nums mt-0.5">
              {kpis.linkedOffers}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Détection auto via lien / canal
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg px-3 py-2.5 bg-slate-50/70">
            <div className="text-[11px] font-semibold text-slate-500">Dernier passage</div>
            {kpis.mostRecent ? (
              <>
                <div className="text-sm font-extrabold text-slate-950 mt-1 truncate">
                  {kpis.mostRecent.config.name}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                  {formatFrDate(kpis.mostRecent.effectiveLastCheckedDate)} ·{' '}
                  {formatElapsedLabel(kpis.mostRecent.daysSince)}
                </div>
              </>
            ) : (
              <div className="text-xs font-semibold text-slate-500 mt-1.5">
                Aucune date renseignée
              </div>
            )}
          </div>
        </div>

        {/* Optional Add Custom Channel Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmitAdd}
            className="p-3.5 bg-sky-50/50 border border-sky-200 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Nom du site / jobboard
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="ex. RégionsJob, Glassdoor, Michael Page..."
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                URL directe (recherche filtrée)
              </label>
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Fréquence
              </label>
              <select
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {CHANNEL_FREQUENCY_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    Tous les {d} j
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex items-center gap-1.5">
              <button
                type="submit"
                className="flex-1 px-3 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-lg cursor-pointer whitespace-nowrap"
              >
                Ajouter
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-2 py-1.5 text-xs font-bold text-slate-600 hover:bg-white rounded-lg border border-slate-200 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        )}

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { id: 'all' as const, label: `Tous (${kpis.total})` },
              {
                id: 'due_or_never' as const,
                label: `À consulter / non vus (${kpis.dueCount + kpis.soonCount + kpis.neverCount})`,
              },
              { id: 'fresh' as const, label: `À jour (${kpis.freshCount})` },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  filter === opt.id
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate-500">
            Date de référence : <strong className="font-mono text-slate-700">{formatFrDate(todayIso)}</strong>
          </span>
        </div>
      </div>

      {/* Channels Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                <th className="py-2.5 px-3.5">Site / Canal</th>
                <th className="py-2.5 px-3">Statut & délai</th>
                <th className="py-2.5 px-3">Dernière vérif. effective</th>
                <th className="py-2.5 px-3">Marquage manuel</th>
                <th className="py-2.5 px-3">Fréquence</th>
                <th className="py-2.5 px-3 text-center">Offres liées</th>
                <th className="py-2.5 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedAndFiltered.map((row) => {
                const { config } = row;
                const meta = getChannelWatchStatusMeta(row.status);
                const badgeClass = getChannelBadgeClasses(config.name);
                const isAlreadyToday = row.effectiveLastCheckedDate === todayIso;

                return (
                  <tr
                    key={config.id}
                    className={`align-middle transition-colors hover:bg-slate-50/80 ${meta.rowClass}`}
                  >
                    {/* Channel Name & Direct URL */}
                    <td className="py-3 px-3.5 min-w-[190px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-bold rounded-md border whitespace-nowrap ${badgeClass}`}
                        >
                          {config.name}
                        </span>
                        {config.url && (
                          <a
                            href={sanitizeUrl(config.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Ouvrir ${config.name}`}
                            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-sky-700 hover:underline whitespace-nowrap"
                          >
                            Ouvrir <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {config.isCustom && (
                        <input
                          type="url"
                          value={config.url}
                          onChange={(e) =>
                            onUpdateChannel(config.id, { url: e.target.value })
                          }
                          placeholder="https://url-de-recherche..."
                          className="mt-1 w-full max-w-[220px] px-2 py-0.5 text-[11px] border border-slate-200 rounded bg-white text-slate-600"
                        />
                      )}
                    </td>

                    {/* Status & Elapsed Days */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {row.status === 'due' && <AlertTriangle className="w-3 h-3" />}
                          {row.status === 'soon' && <Clock className="w-3 h-3" />}
                          {row.status === 'fresh' && <CheckCircle2 className="w-3 h-3" />}
                          {meta.label}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-extrabold mt-1 tabular-nums ${
                          row.status === 'due'
                            ? 'text-rose-700'
                            : row.status === 'soon'
                              ? 'text-amber-700'
                              : row.status === 'fresh'
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                        }`}
                      >
                        {formatElapsedLabel(row.daysSince)}
                      </div>
                    </td>

                    {/* Effective Date & Origin */}
                    <td className="py-3 px-3 min-w-[220px]">
                      {row.effectiveLastCheckedDate ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatFrDate(row.effectiveLastCheckedDate)}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {row.effectiveOrigin === 'offer' && row.latestOffer && (
                              <button
                                type="button"
                                onClick={() => onOpenOffer?.(row.latestOffer!.jobId)}
                                className="text-left hover:text-sky-700 hover:underline cursor-pointer"
                              >
                                Annonce {row.latestOffer.entreprise} (
                                {row.latestOffer.dateField === 'dateParution'
                                  ? 'publiée'
                                  : 'ajoutée'}{' '}
                                le {formatFrDate(row.latestOffer.date)})
                              </button>
                            )}
                            {row.effectiveOrigin === 'manual' && (
                              <span>Marqué manuellement</span>
                            )}
                            {row.effectiveOrigin === 'both' && row.latestOffer && (
                              <button
                                type="button"
                                onClick={() => onOpenOffer?.(row.latestOffer!.jobId)}
                                className="text-left hover:text-sky-700 hover:underline cursor-pointer"
                              >
                                Manuel + annonce {row.latestOffer.entreprise}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Aucune annonce ni visite notée
                        </span>
                      )}
                    </td>

                    {/* Editable Manual Date */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <input
                          type="date"
                          value={config.manualLastCheckedDate}
                          onChange={(e) =>
                            onUpdateChannel(config.id, {
                              manualLastCheckedDate: e.target.value,
                            })
                          }
                          aria-label={`Date de visite manuelle ${config.name}`}
                          className="px-2 py-1 text-[11px] font-mono border border-slate-200 rounded-md bg-white focus:outline-none focus:border-sky-500"
                        />
                        {config.manualLastCheckedDate && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateChannel(config.id, { manualLastCheckedDate: '' })
                            }
                            title="Effacer la date manuelle (revenir à la date des annonces)"
                            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Frequency */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        value={config.checkFrequencyDays}
                        onChange={(e) =>
                          onUpdateChannel(config.id, {
                            checkFrequencyDays: Number(e.target.value) || 7,
                          })
                        }
                        aria-label={`Fréquence de suivi ${config.name}`}
                        className="px-2 py-1 text-[11px] font-semibold border border-slate-200 rounded-md bg-white"
                      >
                        {CHANNEL_FREQUENCY_OPTIONS.map((d) => (
                          <option key={d} value={d}>
                            Tous les {d} j
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Linked Offers */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {row.offerCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => onFilterByChannel(config.name)}
                          title={`Voir les ${row.offerCount} offre(s) ${config.name} dans le Tableau Excel`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-50 hover:text-sky-800 hover:border-sky-200 text-slate-800 border border-slate-200 rounded-md cursor-pointer tabular-nums"
                        >
                          <span>{row.offerCount}</span>
                          {row.activeOfferCount !== row.offerCount && (
                            <span className="text-[10px] font-medium text-slate-500">
                              ({row.activeOfferCount} act.)
                            </span>
                          )}
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 tabular-nums">0</span>
                      )}
                    </td>

                    {/* Quick Actions */}
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onMarkCheckedToday(config.id)}
                          disabled={isAlreadyToday}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap transition-colors ${
                            isAlreadyToday
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                              : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {isAlreadyToday ? 'Vu aujourd’hui' : 'Vérifié aujourd’hui'}
                        </button>
                        {config.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteChannel(config.id)}
                            title={`Supprimer ${config.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {sortedAndFiltered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                    Aucun site ne correspond à ce filtre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-[11px] text-slate-500 px-1 leading-relaxed">
        <strong>Astuce :</strong> dès que vous ajoutez une offre (ex. APEC avec une date publiée ou ajoutée au 18/12), la date du site est automatiquement mise à jour et le nombre de jours écoulés s’affiche ici. Si vous consultez un site sans rien retenir, cliquez simplement sur <em>« Vérifié aujourd’hui »</em>.
      </div>
    </div>
  );
}
