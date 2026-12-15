import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import type { MethodVisualKey } from '../data/methodologyData';

interface MethodologyVisualProps {
  visualKey: MethodVisualKey;
}

/* ============================================================================
 * 1. BÊTE À CORNES (APTE) — Générateur & Schéma Interactif
 * ============================================================================ */
function BeteACorneVisual() {
  const presets = [
    {
      id: 'buse',
      label: 'Buse HotRunner',
      product: 'Buse chaude HotRunner',
      who: 'Mouliste / Presse à injecter',
      what: 'Polymère fondu (250 °C)',
      goal: 'Acheminer la matière sans fuite ni point froid jusqu’à l’empreinte',
    },
    {
      id: 'banc',
      label: 'Banc Chauffe Buse',
      product: 'Banc virtuel chauffe buse',
      who: 'Ingénieur Méthodes / BE',
      what: 'Profil thermique Ø37 / Ø21',
      goal: 'Dimensionner les colliers & pas de spire avant prototypage',
    },
    {
      id: 'frettage',
      label: 'Contrôle Frettage',
      product: 'Gamme de contrôle frettage',
      who: 'Opérateur & Qualité atelier',
      what: 'Corps de buse en 2 parties',
      goal: 'Garantir une précharge étanche à 1 000 bar sans rebut',
    },
  ];

  const [product, setProduct] = useState(presets[0].product);
  const [who, setWho] = useState(presets[0].who);
  const [what, setWhat] = useState(presets[0].what);
  const [goal, setGoal] = useState(presets[0].goal);

  const applyPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    setProduct(p.product);
    setWho(p.who);
    setWhat(p.what);
    setGoal(p.goal);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-slate-600 mr-1">Exemples rapides :</span>
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 520 245" className="w-full h-auto select-none">
          {/* Connecting horns */}
          <path
            d="M 140 72 C 185 115, 220 120, 260 120 C 300 120, 335 115, 380 72"
            fill="none"
            stroke="#0284C7"
            strokeWidth={2.5}
          />
          <line x1={260} y1={142} x2={260} y2={175} stroke="#0B192C" strokeWidth={2} />

          {/* Left horn: À qui rend-il service ? */}
          <text x={112} y={20} textAnchor="middle" fill="#0369A1" fontSize="10" fontWeight="800">
            À qui rend-il service ?
          </text>
          <rect x={22} y={28} width={180} height={46} rx={10} fill="#EFF6FF" stroke="#0284C7" strokeWidth={1.6} />
          <foreignObject x={28} y={32} width={168} height={38}>
            <div className="w-full h-full flex items-center justify-center text-center text-[10.5px] font-bold text-slate-900 leading-tight px-1">
              {who || 'Utilisateur / Système client'}
            </div>
          </foreignObject>

          {/* Right horn: Sur quoi agit-il ? */}
          <text x={408} y={20} textAnchor="middle" fill="#0369A1" fontSize="10" fontWeight="800">
            Sur quoi agit-il ?
          </text>
          <rect x={318} y={28} width={180} height={46} rx={10} fill="#EFF6FF" stroke="#0284C7" strokeWidth={1.6} />
          <foreignObject x={324} y={32} width={168} height={38}>
            <div className="w-full h-full flex items-center justify-center text-center text-[10.5px] font-bold text-slate-900 leading-tight px-1">
              {what || 'Matière d’œuvre'}
            </div>
          </foreignObject>

          {/* Center ellipse: Produit / Système */}
          <ellipse cx={260} cy={120} rx={105} ry={28} fill="#0B192C" />
          <foreignObject x={165} y={96} width={190} height={48}>
            <div className="w-full h-full flex items-center justify-center text-center text-[11px] font-extrabold text-white leading-tight px-2">
              {product || 'Produit / Processus'}
            </div>
          </foreignObject>

          {/* Bottom box: Dans quel but ? */}
          <text x={260} y={170} textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="800">
            Dans quel but ? (Finalité créatrice de valeur)
          </text>
          <rect x={60} y={178} width={400} height={54} rx={10} fill="#F0FDF4" stroke="#16A34A" strokeWidth={1.6} />
          <foreignObject x={70} y={183} width={380} height={44}>
            <div className="w-full h-full flex items-center justify-center text-center text-[11px] font-bold text-emerald-950 leading-snug px-2">
              {goal || 'Finalité du besoin'}
            </div>
          </foreignObject>
        </svg>
      </div>

      {/* Interactive Form Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Produit / Processus étudié</span>
          <input
            type="text"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">À qui rend-il service ?</span>
          <input
            type="text"
            value={who}
            onChange={(e) => setWho(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Sur quoi agit-il ?</span>
          <input
            type="text"
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Dans quel but ?</span>
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
          />
        </label>
        <div className="sm:col-span-2 pt-2 border-t border-slate-200 text-slate-800 bg-white rounded-lg p-2.5 border">
          <span className="text-[11px] font-bold text-sky-800 block mb-0.5">
            Énoncé du besoin généré (NF X50-150) :
          </span>
          <p className="font-semibold leading-relaxed">
            « <strong>{product || '...'}</strong> rend service à <strong>{who || '...'}</strong> en agissant sur{' '}
            <strong>{what || '...'}</strong> pour <strong>{goal || '...'}</strong>. »
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. DIAGRAMME PIEUVRE (APTE) — Graphe des interactions & Éditeur FP / FC
 * ============================================================================ */
interface PieuvreFunc {
  id: string;
  code: string;
  type: 'FP' | 'FC';
  label: string;
  criterion: string;
}

function PieuvreVisual() {
  const [systemName, setSystemName] = useState('Buse Chaude HotRunner');
  const milieux = [
    { id: 'm1', label: 'Polymère fondu', x: 85, y: 45 },
    { id: 'm2', label: 'Moule / Empreinte', x: 415, y: 45 },
    { id: 'm3', label: 'Régulateur & THC', x: 430, y: 125 },
    { id: 'm4', label: 'Presse 1 000 bar', x: 410, y: 205 },
    { id: 'm5', label: 'Opérateur / SAV', x: 90, y: 205 },
    { id: 'm6', label: 'Normes / Sécurité', x: 68, y: 125 },
  ];

  const [functionsList, setFunctionsList] = useState<PieuvreFunc[]>([
    { id: 'f1', code: 'FP1', type: 'FP', label: 'Transférer le polymère du DI vers le moule sans figeage', criterion: 'ΔT ≤ ±20 °C' },
    { id: 'f2', code: 'FC1', type: 'FC', label: 'Résister à la pression d’injection sans fuite', criterion: '1 000 bar · jeu ≤ 0' },
    { id: 'f3', code: 'FC2', type: 'FC', label: 'Assurer une chauffe régulée sur toute la longueur', criterion: '250 °C ± 15 °C' },
    { id: 'f4', code: 'FC3', type: 'FC', label: 'Respecter l’encombrement d’alésage moule & montage', criterion: 'Tolérance H7 / Ø37' },
    { id: 'f5', code: 'FC4', type: 'FC', label: 'Garantir la sécurité thermique & électrique opérateur', criterion: 'Isolement / IEC 60812' },
  ]);

  const [newCode, setNewCode] = useState('FC5');
  const [newType, setNewType] = useState<'FP' | 'FC'>('FC');
  const [newLabel, setNewLabel] = useState('');
  const [newCrit, setNewCrit] = useState('');

  const addFunction = () => {
    if (!newLabel.trim()) return;
    setFunctionsList((prev) => [
      ...prev,
      {
        id: `f-${Date.now()}`,
        code: newCode.trim() || `${newType}${prev.length + 1}`,
        type: newType,
        label: newLabel.trim(),
        criterion: newCrit.trim() || 'À chiffrer',
      },
    ]);
    setNewCode(`${newType}${functionsList.length + 2}`);
    setNewLabel('');
    setNewCrit('');
  };

  return (
    <div className="space-y-3">
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 500 245" className="w-full h-auto select-none">
          {/* FP1 curved arc linking m1 (Polymère) -> System -> m2 (Moule) */}
          <path
            d="M 110 58 Q 250 160 390 58"
            fill="none"
            stroke="#0284C7"
            strokeWidth={2.6}
          />
          <rect x={225} y={142} width={50} height={18} rx={4} fill="#0284C7" />
          <text x={250} y={154} textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">
            FP1
          </text>

          {/* FC lines connecting center system (250, 118) to milieux */}
          {[
            { m: milieux[2], code: 'FC2', lx: 345, ly: 114 },
            { m: milieux[3], code: 'FC1', lx: 332, ly: 170 },
            { m: milieux[4], code: 'FC3', lx: 168, ly: 170 },
            { m: milieux[5], code: 'FC4', lx: 155, ly: 114 },
          ].map((fc) => (
            <g key={fc.code}>
              <line x1={250} y1={118} x2={fc.m.x} y2={fc.m.y} stroke="#64748B" strokeWidth={1.6} strokeDasharray="4 3" />
              <rect x={fc.lx - 17} y={fc.ly - 9} width={34} height={17} rx={4} fill="#F1F5F9" stroke="#64748B" />
              <text x={fc.lx} y={fc.ly + 3} textAnchor="middle" fill="#0F172A" fontSize="8.5" fontWeight="800">
                {fc.code}
              </text>
            </g>
          ))}

          {/* Center System Ellipse */}
          <ellipse cx={250} cy={118} rx={78} ry={30} fill="#0B192C" stroke="#0284C7" strokeWidth={2} />
          <foreignObject x={180} y={96} width={140} height={44}>
            <div className="w-full h-full flex items-center justify-center text-center text-[10.5px] font-extrabold text-white leading-tight px-1">
              {systemName}
            </div>
          </foreignObject>

          {/* Milieux nodes */}
          {milieux.map((m) => (
            <g key={m.id}>
              <rect x={m.x - 58} y={m.y - 16} width={116} height={32} rx={8} fill="#F8FAFC" stroke="#334155" strokeWidth={1.3} />
              <text x={m.x} y={m.y + 3.5} textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="700">
                {m.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Interactive CdCF Function Table Builder */}
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-slate-900">Cahier des Charges Fonctionnel (CdCF) associé :</span>
          <input
            type="text"
            value={systemName}
            onChange={(e) => setSystemName(e.target.value)}
            aria-label="Nom du système"
            className="px-2.5 py-1 bg-white border border-slate-300 rounded-md font-bold text-slate-900 text-xs focus:outline-none focus:border-sky-700"
          />
        </div>

        <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                <th className="px-2.5 py-1.5">Code</th>
                <th className="px-2.5 py-1.5">Fonction (Verbe d’action)</th>
                <th className="px-2.5 py-1.5">Critère &amp; Niveau</th>
                <th className="px-2 py-1.5 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {functionsList.map((f) => (
                <tr key={f.id}>
                  <td className="px-2.5 py-1.5 font-mono font-extrabold">
                    <span className={f.type === 'FP' ? 'text-sky-700' : 'text-slate-700'}>{f.code}</span>
                  </td>
                  <td className="px-2.5 py-1.5 text-slate-800">{f.label}</td>
                  <td className="px-2.5 py-1.5 font-mono font-bold text-emerald-800">{f.criterion}</td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => setFunctionsList((prev) => prev.filter((x) => x.id !== f.id))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as 'FP' | 'FC')}
            className="sm:col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-bold"
          >
            <option value="FP">FP</option>
            <option value="FC">FC</option>
          </select>
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Code"
            className="sm:col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
          />
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Verbe + fonction..."
            className="sm:col-span-4 px-2 py-1.5 bg-white border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={newCrit}
            onChange={(e) => setNewCrit(e.target.value)}
            placeholder="Critère chiffré"
            className="sm:col-span-3 px-2 py-1.5 bg-white border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            onClick={addFunction}
            className="sm:col-span-1 inline-flex items-center justify-center px-2 py-1.5 bg-[#0B192C] hover:bg-sky-700 text-white rounded-lg cursor-pointer"
            title="Ajouter fonction"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. QQOQCCP — Constructeur factuel en 7 questions
 * ============================================================================ */
function QqoqccpVisual() {
  const presets = [
    {
      id: 'fuite',
      label: 'Fuite cône buse',
      data: {
        qui: 'Client Mouliste X · Presse 4 (opérateur équipe B)',
        quoi: 'Fuite polymère PP au cône d’étanchéité embout/buse',
        ou: 'Nez de buse côté empreinte (x = 0 mm)',
        quand: 'Au redémarrage après arrêt 15 min (lot n° 24-118)',
        comment: 'Trace matière refroidie observée au démontage moule',
        combien: '6 buses sur 120 (5 % du lot · coût SAV 4 200 €)',
        pourquoi: 'Supprimer risque arrêt ligne client & sécuriser précharge',
      },
    },
    {
      id: 'cnc',
      label: 'Dérive CNC Ø21',
      data: {
        qui: 'Régleur Tour CNC 2 · Contrôleur métrologie',
        quoi: 'Alésage Ø21 H7 hors tolérance supérieure (+0,028 mm)',
        ou: 'Poste Tournage Méry · Emmanchement frettage',
        quand: 'À partir de la 18e pièce du poste de nuit',
        comment: 'Mesure tampon Entre/N’entre pas + comparateur alésage',
        combien: '11 corps à retoucher / trier (~1 150 €)',
        pourquoi: 'Éviter jeu positif après frettage à chaud',
      },
    },
  ];

  const [values, setValues] = useState(presets[0].data);

  const axes: { key: keyof typeof values; letter: string; title: string; hint: string }[] = [
    { key: 'qui', letter: 'Q', title: 'Qui ?', hint: 'Acteurs, client, équipe, poste' },
    { key: 'quoi', letter: 'Q', title: 'Quoi ?', hint: 'Objet, défaut, phénomène exact' },
    { key: 'ou', letter: 'O', title: 'Où ?', hint: 'Zone pièce, machine, atelier' },
    { key: 'quand', letter: 'Q', title: 'Quand ?', hint: 'Moment, fréquence, n° de lot' },
    { key: 'comment', letter: 'C', title: 'Comment ?', hint: 'Circonstances, mode de détection' },
    { key: 'combien', letter: 'C', title: 'Combien ?', hint: 'Quantité, %, impact € / heures' },
    { key: 'pourquoi', letter: 'P', title: 'Pourquoi ?', hint: 'Enjeu, finalité de résolution' },
  ];

  const filledCount = axes.filter((a) => values[a.key].trim().length > 2).length;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600">Cas types :</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setValues(p.data)}
              className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setValues({ qui: '', quoi: '', ou: '', quand: '', comment: '', combien: '', pourquoi: '' })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Vider</span>
          </button>
        </div>

        <span
          className={`font-mono font-extrabold px-2.5 py-1 rounded-md border ${
            filledCount === 7
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-amber-50 text-amber-800 border-amber-300'
          }`}
        >
          Complétude : {filledCount} / 7 axes
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
        {axes.map((ax) => (
          <div key={ax.key} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 px-3 py-2">
            <div className="sm:col-span-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#0B192C] text-white font-mono font-extrabold flex items-center justify-center shrink-0">
                {ax.letter}
              </span>
              <div>
                <p className="font-extrabold text-slate-900">{ax.title}</p>
                <p className="text-[10px] text-slate-500">{ax.hint}</p>
              </div>
            </div>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={values[ax.key]}
                onChange={(e) => setValues((prev) => ({ ...prev, [ax.key]: e.target.value }))}
                placeholder={`Renseigner factuellement : ${ax.hint}...`}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-sky-700"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. AMDEC (IEC 60812) — Simulateur IPR + Matrice Criticité + Tableau Live
 * ============================================================================ */
interface AmdecRow {
  id: string;
  organe: string;
  mode: string;
  effet: string;
  cause: string;
  g: number;
  o: number;
  d: number;
  action: string;
}

function AmdecVisual() {
  const [o, setO] = useState(5);
  const [g, setG] = useState(5);
  const [d, setD] = useState(5);

  const ipr = o * g * d;
  const gRuleTriggered = g >= 9;

  const status =
    ipr > 100 || gRuleTriggered
      ? {
          label: 'INACCEPTABLE · CRITIQUE',
          border: 'border-red-500',
          text: 'text-red-700',
          bg: 'bg-red-50/70',
          advice: 'Action corrective urgente : modifier conception, Poka-Yoke ou capteur diagnostic.',
        }
      : ipr >= 50
      ? {
          label: 'RISQUE MOYEN · À SURVEILLER',
          border: 'border-amber-500',
          text: 'text-amber-700',
          bg: 'bg-amber-50/70',
          advice: 'Surveillance accrue ou maintenance préventive légère à planifier.',
        }
      : {
          label: 'NÉGLIGEABLE · ACCEPTABLE',
          border: 'border-emerald-500',
          text: 'text-emerald-700',
          bg: 'bg-emerald-50/70',
          advice: 'Aucune action immédiate : maintenance corrective tolérée.',
        };

  // Matrice de criticité Fréquence x Gravité (IEC 60812)
  // Fréquence rows (top to bottom): 6 levels mapped from Occurrence (1-10)
  const freqLevels = [
    { id: 'frequent', label: 'Fréquent', oRange: [9, 10], oSet: 9 },
    { id: 'probable', label: 'Probable', oRange: [7, 8], oSet: 7 },
    { id: 'occasionnel', label: 'Occasionnel', oRange: [5, 6], oSet: 5 },
    { id: 'rare', label: 'Rare', oRange: [3, 4], oSet: 4 },
    { id: 'improbable', label: 'Improbable', oRange: [2, 2], oSet: 2 },
    { id: 'invraisemblable', label: 'Invraisemblable', oRange: [1, 1], oSet: 1 },
  ];

  // Gravité cols (3 columns): Insignifiant (1-3), Marginal (4-7), Critique (8-10)
  const gravCols = [
    { id: 'insignifiant', label: 'Insignifiant', gRange: [1, 3], gSet: 2 },
    { id: 'marginal', label: 'Marginal', gRange: [4, 7], gSet: 5 },
    { id: 'critique', label: 'Critique', gRange: [8, 10], gSet: 9 },
  ];

  const matrixCellLabel: Record<string, Record<string, 'Négligeable' | 'Acceptable' | 'Indésirable' | 'Inacceptable'>> = {
    frequent: { insignifiant: 'Acceptable', marginal: 'Inacceptable', critique: 'Inacceptable' },
    probable: { insignifiant: 'Acceptable', marginal: 'Indésirable', critique: 'Inacceptable' },
    occasionnel: { insignifiant: 'Acceptable', marginal: 'Indésirable', critique: 'Inacceptable' },
    rare: { insignifiant: 'Négligeable', marginal: 'Acceptable', critique: 'Indésirable' },
    improbable: { insignifiant: 'Négligeable', marginal: 'Négligeable', critique: 'Acceptable' },
    invraisemblable: { insignifiant: 'Négligeable', marginal: 'Négligeable', critique: 'Négligeable' },
  };

  const cellColors: Record<string, string> = {
    Négligeable: 'bg-emerald-500 text-white',
    Acceptable: 'bg-yellow-300 text-slate-950',
    Indésirable: 'bg-orange-400 text-slate-950',
    Inacceptable: 'bg-red-600 text-white',
  };

  // Interactive AMDEC mini-builder table
  const [rows, setRows] = useState<AmdecRow[]>([
    {
      id: 'r1',
      organe: 'Collier tête CC90',
      mode: 'Surchauffe arrière (>295 °C)',
      effet: 'Cramage polymère / coupure',
      cause: 'THC à 23 % + pont th. moule',
      g: 8,
      o: 6,
      d: 5,
      action: 'Passer en CC50 (THC centré)',
    },
    {
      id: 'r2',
      organe: 'Frettage corps 2 parties',
      mode: 'Jeu positif (+0,1 mm)',
      effet: 'Fuite matière à 1 000 bar',
      cause: 'Dérive alésage Ø21 CNC',
      g: 9,
      o: 3,
      d: 5,
      action: 'Tampon H7 + presse contrôlée',
    },
    {
      id: 'r3',
      organe: 'Thermocouple type J',
      mode: 'Mauvais contact puits',
      effet: 'Sous-évaluation consigne PID',
      cause: 'Jeu mécanique / vibration',
      g: 7,
      o: 4,
      d: 6,
      action: 'Ressort pression + test 1re pièce',
    },
  ]);

  const [newOrgane, setNewOrgane] = useState('');
  const [newMode, setNewMode] = useState('');
  const [newAction, setNewAction] = useState('');

  const addAmdecRow = () => {
    if (!newOrgane.trim() || !newMode.trim()) return;
    setRows((prev) => [
      ...prev,
      {
        id: `r-${Date.now()}`,
        organe: newOrgane.trim(),
        mode: newMode.trim(),
        effet: 'Arrêt / Non-conformité',
        cause: 'Cause à vérifier (5M)',
        g,
        o,
        d,
        action: newAction.trim() || 'Action préventive à définir',
      },
    ]);
    setNewOrgane('');
    setNewMode('');
    setNewAction('');
  };

  const updateRowScore = (id: string, field: 'g' | 'o' | 'd', delta: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, [field]: Math.max(1, Math.min(10, r[field] + delta)) } : r
      )
    );
  };

  return (
    <div className="space-y-4 text-xs">
      {/* PART A: Simulateur de criticité IPR = O x G x D */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-extrabold text-slate-950 text-sm">
            1. Simulateur de criticité AMDEC (IPR = O × G × D)
          </h4>
          <span className="text-[11px] font-mono font-bold text-slate-500">IEC 60812 · Score 1 à 1 000</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Sliders */}
          <div className="lg:col-span-7 space-y-3.5">
            {[
              { lbl: 'Occurrence (O)', val: o, set: setO, minLbl: '1 - Rare', maxLbl: '10 - Permanent' },
              { lbl: 'Gravité (G)', val: g, set: setG, minLbl: '1 - Mineure', maxLbl: '10 - Catastrophique' },
              { lbl: 'Non-Détection (D)', val: d, set: setD, minLbl: '1 - Sûre', maxLbl: '10 - Impossible' },
            ].map((s) => (
              <div key={s.lbl} className="space-y-1">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>{s.lbl}</span>
                  <span className="font-mono text-sm font-extrabold text-slate-950">{s.val}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-[#0B192C] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>{s.minLbl}</span>
                  <span>{s.maxLbl}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Large SCORE IPR box */}
          <div className={`lg:col-span-5 p-4 rounded-xl border-2 text-center space-y-1.5 ${status.border} ${status.bg}`}>
            <p className="text-[11px] font-extrabold tracking-wide text-slate-600 uppercase">SCORE IPR</p>
            <p className="text-4xl font-black font-mono tabular-nums text-slate-950">{ipr}</p>
            <p className={`text-xs font-extrabold ${status.text}`}>{status.label}</p>
            <p className="text-[11px] font-mono text-slate-600">
              IPR = {o} × {g} × {d}
            </p>
            {gRuleTriggered && (
              <p className="text-[11px] font-bold text-red-800 bg-red-100 border border-red-300 rounded-md px-2 py-1 mt-1">
                Règle d’or : Gravité ≥ 9 → traitement immédiat obligatoire même si IPR &lt; 100 !
              </p>
            )}
          </div>
        </div>

        {/* 3 Threshold Interpretive Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <div
            className={`p-3 rounded-xl border transition-all ${
              ipr < 50 && !gRuleTriggered
                ? 'border-emerald-500 bg-emerald-50/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-800 mb-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Risque négligeable</span>
            </div>
            <p className="text-[11px] text-slate-700 leading-snug">
              <strong>IPR &lt; 50 :</strong> Aucune action immédiate. Maintenance corrective tolérée.
            </p>
          </div>
          <div
            className={`p-3 rounded-xl border transition-all ${
              ipr >= 50 && ipr <= 100 && !gRuleTriggered
                ? 'border-amber-500 bg-amber-50/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5 font-extrabold text-amber-800 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Risque moyen</span>
            </div>
            <p className="text-[11px] text-slate-700 leading-snug">
              <strong>IPR de 50 à 100 :</strong> Surveillance accrue ou préventif léger à planifier.
            </p>
          </div>
          <div
            className={`p-3 rounded-xl border transition-all ${
              ipr > 100 || gRuleTriggered
                ? 'border-red-500 bg-red-50/70'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5 font-extrabold text-red-800 mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Risque critique</span>
            </div>
            <p className="text-[11px] text-slate-700 leading-snug">
              <strong>IPR &gt; 100 (ou G ≥ 9) :</strong> Action urgente, Poka-Yoke ou capteurs de diagnostic.
            </p>
          </div>
        </div>
      </div>

      {/* PART B: Matrice de Criticité Fréquence × Gravité (IEC 60812) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-extrabold text-slate-950 text-sm">
            2. Matrice de Criticité IEC 60812 (Fréquence × Gravité)
          </h4>
          <span className="text-[11px] text-slate-600">
            Cliquez sur une cellule pour synchroniser O et G avec le simulateur
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-extrabold">
                <th className="border border-slate-300 px-2.5 py-2 text-left">Fréquence (O) \ Gravité (G)</th>
                {gravCols.map((gc) => (
                  <th key={gc.id} className="border border-slate-300 px-3 py-2">
                    {gc.label}{' '}
                    <span className="font-mono font-normal text-slate-500">
                      (G {gc.gRange[0]}–{gc.gRange[1]})
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {freqLevels.map((fl) => (
                <tr key={fl.id}>
                  <td className="border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-left font-bold text-slate-900">
                    {fl.label}{' '}
                    <span className="font-mono font-normal text-slate-500">
                      (O {fl.oRange[0]}
                      {fl.oRange[1] !== fl.oRange[0] ? `–${fl.oRange[1]}` : ''})
                    </span>
                  </td>
                  {gravCols.map((gc) => {
                    const lbl = matrixCellLabel[fl.id][gc.id];
                    const isCurrent =
                      o >= fl.oRange[0] &&
                      o <= fl.oRange[1] &&
                      g >= gc.gRange[0] &&
                      g <= gc.gRange[1];
                    return (
                      <td
                        key={`${fl.id}-${gc.id}`}
                        onClick={() => {
                          setO(fl.oSet);
                          setG(gc.gSet);
                        }}
                        className={`border border-slate-300 px-3 py-2 font-extrabold cursor-pointer transition-all ${
                          cellColors[lbl]
                        } ${isCurrent ? 'ring-3 ring-[#0B192C] ring-inset scale-[1.01]' : 'opacity-90 hover:opacity-100'}`}
                      >
                        {lbl} {isCurrent ? '●' : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PART C: Constructeur de tableau AMDEC en direct */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-extrabold text-slate-950">
            3. Constructeur de tableau AMDEC en direct (ajustez G, O, D ou ajoutez une ligne)
          </h4>
        </div>

        <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
                <th className="px-2.5 py-2">Organe / Opération</th>
                <th className="px-2.5 py-2">Mode &amp; Effet</th>
                <th className="px-2 py-2 text-center">G</th>
                <th className="px-2 py-2 text-center">O</th>
                <th className="px-2 py-2 text-center">D</th>
                <th className="px-2.5 py-2 text-center">IPR</th>
                <th className="px-2.5 py-2">Action corrective</th>
                <th className="px-2 py-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const rowIpr = r.g * r.o * r.d;
                return (
                  <tr key={r.id}>
                    <td className="px-2.5 py-2 font-bold text-slate-900">{r.organe}</td>
                    <td className="px-2.5 py-2 text-slate-700">
                      <div className="font-semibold text-slate-900">{r.mode}</div>
                      <div className="text-[10px] text-slate-500">{r.effet}</div>
                    </td>
                    {(['g', 'o', 'd'] as const).map((field) => (
                      <td key={field} className="px-1.5 py-2 text-center font-mono">
                        <div className="inline-flex items-center gap-1 border border-slate-200 rounded px-1 py-0.5 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateRowScore(r.id, field, -1)}
                            className="px-1 font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="font-bold w-4 text-center">{r[field]}</span>
                          <button
                            type="button"
                            onClick={() => updateRowScore(r.id, field, 1)}
                            className="px-1 font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                    ))}
                    <td className="px-2.5 py-2 text-center font-mono font-black">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          rowIpr > 100 || r.g >= 9
                            ? 'bg-red-100 text-red-800'
                            : rowIpr >= 50
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {rowIpr}
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-slate-800">{r.action}</td>
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Supprimer ligne"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add custom row using current O, G, D from simulator */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={newOrgane}
            onChange={(e) => setNewOrgane(e.target.value)}
            placeholder="Organe / Opération..."
            className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={newMode}
            onChange={(e) => setNewMode(e.target.value)}
            placeholder="Mode de défaillance..."
            className="sm:col-span-4 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            value={newAction}
            onChange={(e) => setNewAction(e.target.value)}
            placeholder="Action recommandée..."
            className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            onClick={addAmdecRow}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#0B192C] hover:bg-sky-700 text-white font-bold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter (IPR {ipr})</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. KRALJIC — Matrice Interactive
 * ============================================================================ */
function KraljicInteractiveVisual() {
  const items = [
    { id: 'colliers', name: 'Colliers Multizone Zoppas', risk: 78, impact: 84, note: 'Technicité élevée · double source recommandée' },
    { id: 'acier', name: 'Acier 1.2344 / 1.2312 (Usiné CN)', risk: 64, impact: 76, note: 'Délai transport Chine vs EU · stock tampon' },
    { id: 'joints', name: 'Connecteurs / Joints FKM', risk: 74, impact: 28, note: 'Faible coût unitaire mais bloquant (Goulot)' },
    { id: 'ebauches', name: 'Ébauches Buse Standard B/C', risk: 26, impact: 72, note: 'Effet de levier · mise en concurrence volume' },
    { id: 'visserie', name: 'Visserie & Goupilles Std', risk: 18, impact: 18, note: 'Achat simple · Kanban / commande ouverte' },
  ];

  const [selectedId, setSelectedId] = useState<string>('colliers');
  const [customRisk, setCustomRisk] = useState<number>(78);
  const [customImpact, setCustomImpact] = useState<number>(84);

  const selectItem = (id: string) => {
    const found = items.find((i) => i.id === id);
    if (!found) return;
    setSelectedId(id);
    setCustomRisk(found.risk);
    setCustomImpact(found.impact);
  };

  const quadrant =
    customImpact >= 50 && customRisk >= 50
      ? { label: 'Stratégique', color: 'text-red-700', action: 'Partenariat long terme, double source, audit capabilité' }
      : customImpact >= 50 && customRisk < 50
      ? { label: 'Effet de Levier', color: 'text-sky-700', action: 'Appels d’offres, négociation prix/volume, contrats courts' }
      : customImpact < 50 && customRisk >= 50
      ? { label: 'Goulot (Critique)', color: 'text-amber-700', action: 'Stock de sécurité obligatoire, chercher composant alternatif' }
      : { label: 'Achat Simple', color: 'text-emerald-700', action: 'Automatiser ERP / Kanban, réduire coût administratif' };

  const w = 440;
  const h = 250;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const sx = (r: number) => padL + (r / 100) * pw;
  const sy = (im: number) => padT + (1 - im / 100) * ph;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[360px] h-auto select-none">
          <rect x={padL} y={padT} width={pw / 2} height={ph / 2} fill="#EFF6FF" />
          <rect x={padL + pw / 2} y={padT} width={pw / 2} height={ph / 2} fill="#FEF2F2" />
          <rect x={padL} y={padT + ph / 2} width={pw / 2} height={ph / 2} fill="#ECFDF5" />
          <rect x={padL + pw / 2} y={padT + ph / 2} width={pw / 2} height={ph / 2} fill="#FFFBEB" />

          <text x={padL + 10} y={padT + 16} fill="#1D4ED8" fontSize="10" fontWeight="800">EFFET DE LEVIER</text>
          <text x={padL + pw / 2 + 10} y={padT + 16} fill="#B91C1C" fontSize="10" fontWeight="800">STRATÉGIQUES</text>
          <text x={padL + 10} y={padT + ph / 2 + 16} fill="#047857" fontSize="10" fontWeight="800">ACHATS SIMPLES</text>
          <text x={padL + pw / 2 + 10} y={padT + ph / 2 + 16} fill="#B45309" fontSize="10" fontWeight="800">GOULOTS / CRITIQUES</text>

          <line x1={padL + pw / 2} y1={padT} x2={padL + pw / 2} y2={padT + ph} stroke="#94A3B8" strokeDasharray="4 3" />
          <line x1={padL} y1={padT + ph / 2} x2={padL + pw} y2={padT + ph / 2} stroke="#94A3B8" strokeDasharray="4 3" />
          <rect x={padL} y={padT} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1.2} />

          <text x={padL + pw / 2} y={h - 8} textAnchor="middle" fill="#334155" fontSize="10" fontWeight="700">
            Risque d’approvisionnement / Délai marché →
          </text>
          <text
            x={14}
            y={padT + ph / 2}
            textAnchor="middle"
            fill="#334155"
            fontSize="10"
            fontWeight="700"
            transform={`rotate(-90 14 ${padT + ph / 2})`}
          >
            Impact financier →
          </text>

          {items.map((it) => {
            const active = it.id === selectedId;
            const cx = active ? sx(customRisk) : sx(it.risk);
            const cy = active ? sy(customImpact) : sy(it.impact);
            return (
              <g key={it.id} className="cursor-pointer" onClick={() => selectItem(it.id)}>
                <circle cx={cx} cy={cy} r={active ? 7 : 5} fill={active ? '#0B192C' : '#64748B'} stroke="#FFFFFF" strokeWidth={1.6} />
                <text x={cx} y={cy - 10} textAnchor="middle" fill={active ? '#0B192C' : '#475569'} fontSize="8.5" fontWeight={active ? '800' : '600'}>
                  {it.name.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Risque approvisionnement</span>
            <span className="font-mono tabular-nums">{customRisk}%</span>
          </div>
          <input type="range" min={5} max={95} value={customRisk} onChange={(e) => setCustomRisk(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Impact financier</span>
            <span className="font-mono tabular-nums">{customImpact}%</span>
          </div>
          <input type="range" min={5} max={95} value={customImpact} onChange={(e) => setCustomImpact(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="sm:col-span-2 pt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span className={`font-extrabold ${quadrant.color}`}>Quadrant : {quadrant.label}</span>
          <span className="text-slate-700">{quadrant.action}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. ANOVA — Test F de Fisher Interactif
 * ============================================================================ */
function AnovaInteractiveVisual() {
  const [shiftUm, setShiftUm] = useState<number>(16);
  const [noiseUm, setNoiseUm] = useState<number>(7);

  const stats = useMemo(() => {
    const n = 8;
    const k = 3;
    const baseOffsets = [-0.6, -0.2, 0.4, 0.1, -0.4, 0.5, 0.3, -0.1];
    const groups = [
      { label: 'CNC 1 (Méry)', meanTarget: 0 },
      { label: 'CNC 2 (Sous-trait. B)', meanTarget: shiftUm },
      { label: 'CNC 3 (Portugal)', meanTarget: 2 },
    ].map((g) => {
      const vals = baseOffsets.map((z) => g.meanTarget + z * noiseUm * 1.4);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      return { ...g, vals, mean, min, max };
    });

    const grandMean = groups.reduce((acc, g) => acc + g.mean, 0) / k;
    const scInter = groups.reduce((acc, g) => acc + n * (g.mean - grandMean) ** 2, 0);
    const scIntra = groups.reduce((acc, g) => acc + g.vals.reduce((s, v) => s + (v - g.mean) ** 2, 0), 0);
    const cmInter = scInter / (k - 1);
    const cmIntra = Math.max(0.5, scIntra / (k * (n - 1)));
    const fRatio = cmInter / cmIntra;
    const significant = fRatio >= 3.47;
    const pApprox = fRatio > 10 ? '< 0,001' : fRatio > 5.8 ? '< 0,01' : fRatio >= 3.47 ? '< 0,05' : '> 0,05';

    return { groups, fRatio, significant, pApprox };
  }, [shiftUm, noiseUm]);

  const w = 440;
  const h = 215;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const sy = (um: number) => padT + (1 - (um + 25) / 60) * ph;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[360px] h-auto select-none">
          {[-20, -10, 0, 10, 20, 30].map((tk) => (
            <g key={`anv-y-${tk}`}>
              <line x1={padL} y1={sy(tk)} x2={padL + pw} y2={sy(tk)} stroke={tk === 0 ? '#64748B' : '#E2E8F0'} strokeDasharray={tk === 0 ? '4 3' : undefined} />
              <text x={padL - 6} y={sy(tk) + 3.5} textAnchor="end" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                {tk >= 0 ? `+${tk}` : tk} µm
              </text>
            </g>
          ))}

          {stats.groups.map((g, idx) => {
            const cx = padL + ((idx + 0.5) / 3) * pw;
            const yTop = sy(g.max);
            const yBot = sy(g.min);
            const yMean = sy(g.mean);
            const color = idx === 1 && stats.significant ? '#DC2626' : '#0284C7';
            return (
              <g key={g.label}>
                <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke={color} strokeWidth={2} />
                <line x1={cx - 12} y1={yTop} x2={cx + 12} y2={yTop} stroke={color} strokeWidth={1.6} />
                <line x1={cx - 12} y1={yBot} x2={cx + 12} y2={yBot} stroke={color} strokeWidth={1.6} />
                <rect
                  x={cx - 20}
                  y={sy(g.mean + noiseUm * 0.55)}
                  width={40}
                  height={Math.max(8, sy(g.mean - noiseUm * 0.55) - sy(g.mean + noiseUm * 0.55))}
                  fill={color}
                  fillOpacity={0.2}
                  stroke={color}
                  strokeWidth={1.6}
                  rx={3}
                />
                <circle cx={cx} cy={yMean} r={4.5} fill={color} />
                <text x={cx} y={yMean - 10} textAnchor="middle" fill={color} fontSize="9.5" fontFamily="monospace" fontWeight="800">
                  μ={g.mean.toFixed(1)} µm
                </text>
                <text x={cx} y={h - 10} textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="700">
                  {g.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Décalage moyen CNC 2 (Inter)</span>
            <span className="font-mono tabular-nums">+{shiftUm} µm</span>
          </div>
          <input type="range" min={0} max={28} value={shiftUm} onChange={(e) => setShiftUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Dispersion machine σ (Intra)</span>
            <span className="font-mono tabular-nums">{noiseUm} µm</span>
          </div>
          <input type="range" min={2} max={18} value={noiseUm} onChange={(e) => setNoiseUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="sm:col-span-2 pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
          <span className="font-bold text-slate-900">
            F = {stats.fRatio.toFixed(2)} (F_crit = 3,47) · p {stats.pApprox}
          </span>
          <span className={`font-sans font-extrabold ${stats.significant ? 'text-red-700' : 'text-emerald-700'}`}>
            {stats.significant ? 'Écart réel prouvé (machine à corriger)' : 'Pas d’écart significatif (bruit normal)'}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. APS — Évaluateur de maturité + Périmètre IN/OUT
 * ============================================================================ */
function ApsVisual() {
  const [scores, setScores] = useState<number[]>([85, 75, 90, 70, 80]);
  const [scopeIn, setScopeIn] = useState('Usinage & Frettage corps buse B Ø37');
  const [scopeOut, setScopeOut] = useState('Moule client & Presse à injecter');
  const axes = ['Faits & Mesures', 'QQOQCCP', 'Périmètre IN/OUT', 'Risques initiaux', 'Gains chiffrés'];
  const cx = 135;
  const cy = 110;
  const maxR = 72;

  const polygonPts = scores
    .map((val, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
      const r = (val / 100) * maxR;
      return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
    })
    .join(' ');

  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white border border-slate-200 rounded-xl p-3 items-center">
        <div className="sm:col-span-6">
          <svg viewBox="0 0 270 220" className="w-full h-auto select-none">
            {[25, 50, 75, 100].map((lvl) => {
              const pts = axes
                .map((_, i) => {
                  const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
                  const r = (lvl / 100) * maxR;
                  return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
                })
                .join(' ');
              return <polygon key={lvl} points={pts} fill="none" stroke="#E2E8F0" strokeWidth={1} />;
            })}
            {axes.map((lbl, i) => {
              const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
              const lx = cx + (maxR + 18) * Math.cos(ang);
              const ly = cy + (maxR + 14) * Math.sin(ang);
              return (
                <g key={lbl}>
                  <line x1={cx} y1={cy} x2={cx + maxR * Math.cos(ang)} y2={cy + maxR * Math.sin(ang)} stroke="#CBD5E1" />
                  <text x={lx} y={ly + 3} textAnchor="middle" fill="#334155" fontSize="8.5" fontWeight="700">{lbl}</text>
                </g>
              );
            })}
            <polygon points={polygonPts} fill="#0284C7" fillOpacity={0.22} stroke="#0284C7" strokeWidth={2} />
            <text x={cx} y={cy + 4} textAnchor="middle" fill="#0B192C" fontSize="12" fontFamily="monospace" fontWeight="800">{avg}%</text>
          </svg>
        </div>

        <div className="sm:col-span-6 space-y-2 text-xs">
          {axes.map((ax, i) => (
            <div key={ax} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>{ax}</span>
                <span className="font-mono tabular-nums">{scores[i]}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={scores[i]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setScores((prev) => prev.map((p, idx) => (idx === i ? v : p)));
                }}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>
          ))}
          <p className="text-[11px] font-bold text-slate-800 pt-1">
            {avg >= 75 ? 'APS solide : prêt pour BPM / AMDEC / ANOVA.' : 'APS incomplet : complétez d’abord le terrain (QQOQCCP).'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <label className="space-y-1">
          <span className="font-bold text-emerald-800 block">Périmètre IN (Inclus dans l’étude)</span>
          <input type="text" value={scopeIn} onChange={(e) => setScopeIn(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-slate-700 block">Périmètre OUT (Exclu)</span>
          <input type="text" value={scopeOut} onChange={(e) => setScopeOut(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. BPM — Swimlanes Interactifs & Comparateur Avant/Après Automatisation
 * ============================================================================ */
function BpmVisual() {
  const [highlightLane, setHighlightLane] = useState<number>(1);
  const [automated, setAutomated] = useState<boolean>(true);
  const lanes = [
    { name: 'BE / CAO', task: 'Modèle SolidWorks + Nomenclature', time: automated ? '3 h' : '4,5 h', gain: 'Passerelle auto Access' },
    { name: 'Méthodes / ERP', task: 'Gamme Cegid PMI + Contrôles', time: automated ? '1,5 h' : '3,5 h', gain: automated ? 'Zéro ressaisie (-35% délai)' : 'Ressaisie manuelle risquée' },
    { name: 'Atelier CNC', task: 'Usinage + Auto-contrôle 1ère pièce', time: '6 h', gain: 'Tampon H7 + Fiche suiveuse' },
    { name: 'Qualité / Expéd.', task: 'Test final & Validation OTD', time: '1 h', gain: automated ? 'OTD > 96%' : 'OTD ~ 84%' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-700">Cliquez sur un couloir pour inspecter la transition :</span>
        <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setAutomated(false)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer ${!automated ? 'bg-amber-600 text-white' : 'text-slate-700'}`}
          >
            Processus AS-IS (Ressaisies)
          </button>
          <button
            type="button"
            onClick={() => setAutomated(true)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer ${automated ? 'bg-[#0B192C] text-white' : 'text-slate-700'}`}
          >
            Processus TO-BE (BPM Optimisé)
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 460 190" className="w-full min-w-[380px] h-auto select-none">
          {lanes.map((ln, idx) => {
            const y = 12 + idx * 43;
            const active = highlightLane === idx;
            const bx = 98 + idx * 78;
            return (
              <g key={ln.name} className="cursor-pointer" onClick={() => setHighlightLane(idx)}>
                <rect x={6} y={y} width={448} height={38} rx={4} fill={active ? '#EFF6FF' : '#F8FAFC'} stroke={active ? '#0284C7' : '#CBD5E1'} />
                <text x={14} y={y + 23} fill="#0B192C" fontSize="9.5" fontWeight="800">{ln.name}</text>
                <line x1={88} y1={y} x2={88} y2={y + 38} stroke="#CBD5E1" />
                <rect x={bx} y={y + 6} width={108} height={26} rx={4} fill={active ? '#0B192C' : '#FFFFFF'} stroke={active ? '#0B192C' : '#0284C7'} strokeWidth={1.4} />
                <text x={bx + 54} y={y + 22} textAnchor="middle" fill={active ? '#FFFFFF' : '#0B192C'} fontSize="8.5" fontWeight="700">
                  {ln.time} · Étape {idx + 1}
                </text>
                {idx < lanes.length - 1 && (
                  <path d={`M ${bx + 54} ${y + 32} L ${bx + 54} ${y + 43} L ${bx + 78} ${y + 43}`} fill="none" stroke={automated ? '#0284C7' : '#D97706'} strokeWidth={1.5} strokeDasharray="3 2" />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2">
        <span><strong>{lanes[highlightLane].name} :</strong> {lanes[highlightLane].task}</span>
        <span className={`font-mono font-bold ${automated ? 'text-emerald-700' : 'text-amber-700'}`}>{lanes[highlightLane].gain}</span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. MSP — Capabilité Cp / Cpk Interactif
 * ============================================================================ */
function MspVisual() {
  const [offsetUm, setOffsetUm] = useState(6);
  const [sigmaUm, setSigmaUm] = useState(5);
  const tolHalf = 25;
  const cp = (2 * tolHalf) / (6 * sigmaUm);
  const cpk = Math.min((tolHalf - Math.abs(offsetUm)) / (3 * sigmaUm), (tolHalf + Math.abs(offsetUm)) / (3 * sigmaUm));

  const w = 440;
  const h = 165;
  const sx = (u: number) => 220 + (u / 40) * 180;
  const curve = useMemo(() => {
    const pts: string[] = [];
    for (let u = -38; u <= 38; u += 1.5) {
      const z = (u - offsetUm) / sigmaUm;
      const pdf = Math.exp(-0.5 * z * z);
      const y = 138 - pdf * 105;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${sx(u).toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [offsetUm, sigmaUm]);

  return (
    <div className="space-y-3">
      <div className="bg-white border border-slate-200 rounded-xl p-2">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
          <rect x={sx(-tolHalf)} y={18} width={sx(tolHalf) - sx(-tolHalf)} height={120} fill="#10B981" fillOpacity={0.08} />
          <line x1={sx(-tolHalf)} y1={18} x2={sx(-tolHalf)} y2={138} stroke="#DC2626" strokeDasharray="4 3" strokeWidth={1.6} />
          <line x1={sx(tolHalf)} y1={18} x2={sx(tolHalf)} y2={138} stroke="#DC2626" strokeDasharray="4 3" strokeWidth={1.6} />
          <line x1={sx(0)} y1={18} x2={sx(0)} y2={138} stroke="#94A3B8" strokeDasharray="2 2" />
          <path d={curve} fill="none" stroke="#0284C7" strokeWidth={2.5} />
          <text x={sx(-tolHalf)} y={154} textAnchor="middle" fill="#DC2626" fontSize="9.5" fontFamily="monospace">TI (-25µm)</text>
          <text x={sx(tolHalf)} y={154} textAnchor="middle" fill="#DC2626" fontSize="9.5" fontFamily="monospace">TS (+25µm)</text>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div>
          <div className="flex justify-between font-bold text-slate-700">
            <span>Décentrage μ</span>
            <span className="font-mono">{offsetUm >= 0 ? `+${offsetUm}` : offsetUm} µm</span>
          </div>
          <input type="range" min={-18} max={18} value={offsetUm} onChange={(e) => setOffsetUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div>
          <div className="flex justify-between font-bold text-slate-700">
            <span>Dispersion σ</span>
            <span className="font-mono">{sigmaUm} µm</span>
          </div>
          <input type="range" min={3} max={12} value={sigmaUm} onChange={(e) => setSigmaUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="col-span-2 flex justify-between font-mono tabular-nums pt-1 border-t border-slate-200">
          <span>Cp = <strong>{cp.toFixed(2)}</strong> · Cpk = <strong>{cpk.toFixed(2)}</strong></span>
          <span className={`font-sans font-extrabold ${cpk >= 1.33 ? 'text-emerald-700' : 'text-red-700'}`}>
            {cpk >= 1.33 ? 'Capable (Cpk ≥ 1,33)' : 'Non capable (< 1,33)'}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 10. VSM — Calculateur interactif VA / Attentes
 * ============================================================================ */
function VsmVisual() {
  const [nvaWaitMatiere, setNvaWaitMatiere] = useState(48);
  const [nvaWaitCnc, setNvaWaitCnc] = useState(18);
  const [nvaWaitTt, setNvaWaitTt] = useState(72);
  const [nvaWaitCtrl, setNvaWaitCtrl] = useState(12);

  const stages = [
    { name: 'Attente matière', vaH: 0, nvaH: nvaWaitMatiere, setNva: setNvaWaitMatiere, max: 72 },
    { name: 'Usinage CNC', vaH: 1.5, nvaH: nvaWaitCnc, setNva: setNvaWaitCnc, max: 48 },
    { name: 'Traitement Therm.', vaH: 0.5, nvaH: nvaWaitTt, setNva: setNvaWaitTt, max: 96 },
    { name: 'Montage & Contrôle', vaH: 0.4, nvaH: nvaWaitCtrl, setNva: setNvaWaitCtrl, max: 36 },
  ];

  const totalVa = stages.reduce((s, a) => s + a.vaH, 0);
  const totalNva = stages.reduce((s, a) => s + a.nvaH, 0);
  const eff = ((totalVa / Math.max(0.1, totalVa + totalNva)) * 100).toFixed(1);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setNvaWaitMatiere(48);
            setNvaWaitCnc(18);
            setNvaWaitTt(72);
            setNvaWaitCtrl(12);
          }}
          className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
        >
          VSM Actuelle (152 h)
        </button>
        <button
          type="button"
          onClick={() => {
            setNvaWaitMatiere(8);
            setNvaWaitCnc(4);
            setNvaWaitTt(18);
            setNvaWaitCtrl(2);
          }}
          className="px-2.5 py-1 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-md cursor-pointer"
        >
          VSM Future Kanban (34 h)
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <svg viewBox="0 0 440 130" className="w-full h-auto select-none">
          {stages.map((st, idx) => {
            const x = 14 + idx * 106;
            return (
              <g key={st.name}>
                <rect x={x} y={10} width={92} height={36} rx={4} fill="#F8FAFC" stroke="#0B192C" />
                <text x={x + 46} y={32} textAnchor="middle" fill="#0B192C" fontSize="9" fontWeight="700">{st.name}</text>
                <rect x={x} y={70} width={92} height={18} fill="#FEE2E2" stroke="#EF4444" />
                <text x={x + 46} y={82} textAnchor="middle" fill="#991B1B" fontSize="8.5" fontFamily="monospace">
                  Attente {st.nvaH}h
                </text>
                <rect x={x} y={90} width={92} height={18} fill="#DCFCE7" stroke="#16A34A" />
                <text x={x + 46} y={102} textAnchor="middle" fill="#166534" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                  VA {st.vaH}h
                </text>
              </g>
            );
          })}
        </svg>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
          {stages.map((st) => (
            <div key={`sl-${st.name}`} className="space-y-0.5">
              <div className="flex justify-between text-[10px] font-bold text-slate-700">
                <span className="truncate">{st.name}</span>
                <span className="font-mono">{st.nvaH}h</span>
              </div>
              <input
                type="range"
                min={0}
                max={st.max}
                value={st.nvaH}
                onChange={(e) => st.setNva(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-between font-mono tabular-nums pt-1 border-t border-slate-200">
          <span>VA totale : <strong>{totalVa.toFixed(1)} h</strong> · Attentes : <strong>{totalNva} h</strong> ({((totalVa + totalNva) / 8).toFixed(1)} jours)</span>
          <span className="text-sky-800 font-extrabold">Efficience flux : {eff} %</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11. PARETO — Classement 80/20 interactif
 * ============================================================================ */
function ParetoVisual() {
  const [items, setItems] = useState([
    { id: 'p1', label: 'Frettage / Jeu', count: 44 },
    { id: 'p2', label: 'Dérive CNC Ø', count: 32 },
    { id: 'p3', label: 'Surchauffe collier', count: 14 },
    { id: 'p4', label: 'Câblage THC', count: 6 },
    { id: 'p5', label: 'Divers', count: 4 },
  ]);

  const sorted = useMemo(() => [...items].sort((a, b) => b.count - a.count), [items]);
  const total = Math.max(1, sorted.reduce((s, x) => s + x.count, 0));
  const maxVal = Math.max(10, sorted[0]?.count ?? 50);

  let cumPct = 0;

  return (
    <div className="space-y-3 text-xs">
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 440 165" className="w-full h-auto select-none">
          <line x1={42} y1={18} x2={42} y2={130} stroke="#CBD5E1" />
          <line x1={42} y1={130} x2={416} y2={130} stroke="#CBD5E1" />
          <line x1={42} y1={130 - 0.8 * 105} x2={416} y2={130 - 0.8 * 105} stroke="#DC2626" strokeDasharray="4 3" />
          <text x={414} y={130 - 0.8 * 105 - 4} textAnchor="end" fill="#DC2626" fontSize="9" fontWeight="700">Seuil 80%</text>
          {sorted.map((c, i) => {
            const bx = 56 + i * 72;
            const pct = (c.count / total) * 100;
            const bh = (c.count / maxVal) * 100;
            const prevCum = cumPct;
            cumPct += pct;
            const cy = 130 - (cumPct / 100) * 105;
            const py = 130 - (prevCum / 100) * 105;
            const isClassA = prevCum < 80;
            return (
              <g key={c.id}>
                <rect x={bx} y={130 - bh} width={44} height={bh} fill={isClassA ? '#0284C7' : '#94A3B8'} rx={2} />
                <text x={bx + 22} y={125 - bh} textAnchor="middle" fill="#0B192C" fontSize="9" fontFamily="monospace" fontWeight="700">
                  {pct.toFixed(0)}%
                </text>
                <text x={bx + 22} y={145} textAnchor="middle" fill="#334155" fontSize="8.2" fontWeight="600">
                  {c.label}
                </text>
                {i > 0 && <line x1={bx - 72 + 22} y1={py} x2={bx + 22} y2={cy} stroke="#F59E0B" strokeWidth={2} />}
                <circle cx={bx + 22} cy={cy} r={3.5} fill="#F59E0B" />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
        {items.map((it) => (
          <div key={`ed-${it.id}`} className="space-y-1">
            <span className="font-bold text-[10.5px] text-slate-800 block truncate">{it.label}</span>
            <input
              type="number"
              min={0}
              max={500}
              value={it.count}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value));
                setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, count: v } : x)));
              }}
              className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-xs"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 12. ISHIKAWA 5M + Constructeur 5 POURQUOI
 * ============================================================================ */
function IshikawaVisual() {
  const branches = [
    { id: 'matiere', label: 'Matière', x: 95, top: true, cause: 'Lot résine / Acier', whys: ['Fuite sur cône de buse', 'État de surface cône rayé', 'Lot acier avec inclusions dures', 'Changement nuance fournisseur sans essai', 'Absence de contrôle certificat matière 3.1 à réception'] },
    { id: 'machine', label: 'Machine', x: 205, top: true, cause: 'Jeu broche / CNC', whys: ['Alésage Ø21 hors tolérance', 'Ovalisation de 0,025 mm', 'Jeu radial sur porte-outil profond', 'Porte-pince usé au-delà de 3 000 h', 'Pas de contrôle périodique faux-rond en GMAO'] },
    { id: 'methode', label: 'Méthode', x: 315, top: true, cause: 'Cote contrôle abs.', whys: ['Fuite entre corps 2 parties à 1 000 bar', 'Précharge de frettage nulle à chaud', 'Cote L_CB mesurée seulement après montage', 'La gamme n’impose pas le tampon H7 avant frettage', 'AMDEC Processus non mise à jour après passage 2 parties'] },
    { id: 'milieu', label: 'Milieu', x: 145, top: false, cause: 'T° moule / Pont th.', whys: ['Figeage matière en bout de buse', 'Température nez < 205 °C', 'Perte thermique de 46 W vers moule à 20 °C', 'Collier CC90 positionné trop en retrait', 'Pas d’isolant ni centrage THC prévu au BE'] },
    { id: 'mo', label: 'Main-d’œuvre', x: 265, top: false, cause: 'Montage / Serrage', whys: ['Thermocouple décroché en production', 'Montage incomplet en fond de puits', 'Opérateur sans jauge de profondeur', 'Consigne écrite ambiguë au poste', 'Absence de détrompeur / gabarit 5S'] },
  ];

  const [selectedBranchId, setSelectedBranchId] = useState('methode');
  const activeBranch = branches.find((b) => b.id === selectedBranchId) ?? branches[2];
  const [whys, setWhys] = useState<string[]>(activeBranch.whys);

  const selectBranch = (id: string) => {
    const found = branches.find((b) => b.id === id);
    if (!found) return;
    setSelectedBranchId(id);
    setWhys(found.whys);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 440 165" className="w-full h-auto select-none">
          <line x1={25} y1={82} x2={355} y2={82} stroke="#0B192C" strokeWidth={2.4} />
          <polygon points="355,66 425,82 355,98" fill="#FEE2E2" stroke="#DC2626" strokeWidth={1.5} />
          <text x={386} y={85} textAnchor="middle" fill="#991B1B" fontSize="9.5" fontWeight="800">DÉFAUT</text>
          {branches.map((b) => {
            const active = b.id === selectedBranchId;
            return (
              <g key={b.label} className="cursor-pointer" onClick={() => selectBranch(b.id)}>
                <line x1={b.x} y1={b.top ? 22 : 142} x2={b.x + 28} y2={82} stroke={active ? '#DC2626' : '#0284C7'} strokeWidth={active ? 2.8 : 1.8} />
                <text x={b.x} y={b.top ? 15 : 156} textAnchor="middle" fill={active ? '#DC2626' : '#0B192C'} fontSize="9.5" fontWeight="800">
                  {b.label}
                </text>
                <text x={b.x + 8} y={b.top ? 46 : 124} textAnchor="middle" fill="#475569" fontSize="8">
                  {b.cause}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive 5 Pourquoi Builder */}
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-slate-900">
            Chaîne des 5 Pourquoi — Branche « {activeBranch.label} » (cliquez sur le 5M ci-dessus)
          </span>
        </div>
        <div className="space-y-1.5">
          {whys.map((wText, idx) => (
            <div key={`why-${idx}`} className="flex items-center gap-2">
              <span className="px-2 py-1 rounded bg-[#0B192C] text-white font-mono font-bold text-[10px] shrink-0">
                {idx === 4 ? 'RACINE' : `P${idx + 1}`}
              </span>
              <input
                type="text"
                value={wText}
                onChange={(e) => {
                  const val = e.target.value;
                  setWhys((prev) => prev.map((item, i) => (i === idx ? val : item)));
                }}
                className={`w-full px-2.5 py-1 rounded border text-xs ${
                  idx === 4
                    ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-950'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 13. SMED & 5S — Convertisseur Interne -> Externe en direct
 * ============================================================================ */
function SmedVisual() {
  const [tasks, setTasks] = useState([
    { id: 't1', label: 'Chercher outils & plans au poste (5S)', mins: 12, external: true },
    { id: 't2', label: 'Pré-régler porte-outils sur banc extérieur', mins: 11, external: true },
    { id: 't3', label: 'Bridage / Débridage mors sur broche', mins: 14, external: false },
    { id: 't4', label: 'Calibration zéro-point & 1ère pièce', mins: 8, external: true },
  ]);

  const totalMin = tasks.reduce((s, t) => s + t.mins, 0);
  const internalMin = tasks.filter((t) => !t.external).reduce((s, t) => s + t.mins, 0);
  const externalMin = totalMin - internalMin;
  const gainPct = Math.round(((totalMin - internalMin) / totalMin) * 100);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
      <div className="space-y-1">
        <div className="flex justify-between font-bold text-slate-700">
          <span>Avant SMED (Tout en interne · Machine arrêtée)</span>
          <span className="font-mono text-red-700">{totalMin} min d’arrêt</span>
        </div>
        <div className="h-5 w-full rounded bg-red-100 border border-red-300 flex items-center px-2 text-[10px] font-mono text-red-900">
          {totalMin} min internes (100 % arrêt machine)
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between font-bold text-slate-700">
          <span>Après SMED + 5S (Arrêt machine = {internalMin} min)</span>
          <span className="font-mono text-emerald-700">−{gainPct} % temps d’arrêt</span>
        </div>
        <div className="h-5 w-full flex gap-1">
          {internalMin > 0 && (
            <div
              className="rounded bg-emerald-600 text-white flex items-center justify-center text-[10px] font-mono font-bold truncate px-1"
              style={{ width: `${(internalMin / totalMin) * 100}%` }}
            >
              {internalMin}m Interne
            </div>
          )}
          {externalMin > 0 && (
            <div
              className="rounded bg-sky-100 border border-sky-300 text-sky-900 flex items-center justify-center text-[10px] font-mono truncate px-1"
              style={{ width: `${(externalMin / totalMin) * 100}%` }}
            >
              {externalMin}m Externe (temps masqué)
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-1.5">
        <p className="font-bold text-slate-800">Cliquez pour basculer chaque tâche entre Interne et Externe :</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {tasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, external: !x.external } : x)))
              }
              className={`px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                t.external
                  ? 'bg-sky-50 border-sky-300 text-sky-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <span className="font-medium truncate">{t.label}</span>
              <span className="font-mono font-extrabold shrink-0">
                {t.mins}m · {t.external ? 'EXTERNE' : 'INTERNE'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 14. DOE — Plan d'expériences 2^3 interactif & Calcul d'effets
 * ============================================================================ */
function DoeVisual() {
  const presets = [
    {
      id: 'chauffe',
      label: 'Chauffe buse (ΔT °C)',
      targetGoal: 'min' as const,
      unit: '°C',
      yName: 'Écart ΔT (°C)',
      fA: { name: 'Pas de spire', low: '12 mm', high: '5 mm' },
      fB: { name: 'Position THC', low: '23 %', high: '50 %' },
      fC: { name: 'Isolant moule', low: 'Sans', high: 'Avec' },
      responses: [68, 44, 38, 22, 54, 31, 27, 14],
    },
    {
      id: 'cnc',
      label: 'Usinage CNC (Ra µm)',
      targetGoal: 'min' as const,
      unit: 'µm',
      yName: 'Rugosité Ra (µm)',
      fA: { name: 'Vitesse coupe', low: '140 m/min', high: '210 m/min' },
      fB: { name: 'Avance f', low: '0,18 mm', high: '0,08 mm' },
      fC: { name: 'Arrosage centre', low: 'Ext.', high: 'Centre 40 bar' },
      responses: [2.4, 1.9, 1.3, 1.0, 2.0, 1.6, 1.1, 0.75],
    },
  ];

  const [goal, setGoal] = useState<'min' | 'max'>('min');
  const [unit, setUnit] = useState('°C');
  const [yName, setYName] = useState(presets[0].yName);
  const [fA, setFA] = useState(presets[0].fA);
  const [fB, setFB] = useState(presets[0].fB);
  const [fC, setFC] = useState(presets[0].fC);
  const [responses, setResponses] = useState<number[]>(presets[0].responses);

  const matrix = [
    [-1, -1, -1],
    [1, -1, -1],
    [-1, 1, -1],
    [1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [-1, 1, 1],
    [1, 1, 1],
  ];

  const loadPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    setGoal(p.targetGoal);
    setUnit(p.unit);
    setYName(p.yName);
    setFA(p.fA);
    setFB(p.fB);
    setFC(p.fC);
    setResponses(p.responses);
  };

  const calcEffect = (colIdx: number) => {
    let sumPos = 0;
    let sumNeg = 0;
    matrix.forEach((row, rIdx) => {
      const val = responses[rIdx] ?? 0;
      if (row[colIdx] === 1) sumPos += val;
      else sumNeg += val;
    });
    return sumPos / 4 - sumNeg / 4;
  };

  const effA = calcEffect(0);
  const effB = calcEffect(1);
  const effC = calcEffect(2);
  const maxAbs = Math.max(1, Math.abs(effA), Math.abs(effB), Math.abs(effC));

  const bestLevel = (eff: number, f: { low: string; high: string }) => {
    const wantHigh = goal === 'min' ? eff < 0 : eff > 0;
    return wantHigh ? `+1 (${f.high})` : `−1 (${f.low})`;
  };

  const bestResponse =
    goal === 'min' ? Math.min(...responses) : Math.max(...responses);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600">Cas DOE 2³ :</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPreset(p.id)}
              className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setGoal('min')}
            className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer ${
              goal === 'min' ? 'bg-[#0B192C] text-white' : 'text-slate-700'
            }`}
          >
            Minimiser Y
          </button>
          <button
            type="button"
            onClick={() => setGoal('max')}
            className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer ${
              goal === 'max' ? 'bg-[#0B192C] text-white' : 'text-slate-700'
            }`}
          >
            Maximiser Y
          </button>
        </div>
      </div>

      {/* Orthogonal 2^3 Matrix Table */}
      <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
        <table className="w-full text-center border-collapse text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
              <th className="px-2.5 py-2">Essai</th>
              <th className="px-2.5 py-2">A : {fA.name}</th>
              <th className="px-2.5 py-2">B : {fB.name}</th>
              <th className="px-2.5 py-2">C : {fC.name}</th>
              <th className="px-2.5 py-2 text-sky-900">Mesure Y ({yName})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.map((row, idx) => {
              const yVal = responses[idx];
              const isBest = yVal === bestResponse;
              return (
                <tr key={`doe-r-${idx}`} className={isBest ? 'bg-emerald-50/80' : undefined}>
                  <td className="px-2.5 py-1.5 font-mono font-extrabold text-slate-700">#{idx + 1}</td>
                  <td className="px-2.5 py-1.5 font-mono">
                    {row[0] === -1 ? `−1 (${fA.low})` : `+1 (${fA.high})`}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono">
                    {row[1] === -1 ? `−1 (${fB.low})` : `+1 (${fB.high})`}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono">
                    {row[2] === -1 ? `−1 (${fC.low})` : `+1 (${fC.high})`}
                  </td>
                  <td className="px-2.5 py-1.5">
                    <input
                      type="number"
                      step="0.1"
                      value={yVal}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setResponses((prev) => prev.map((x, i) => (i === idx ? val : x)));
                      }}
                      className="w-20 px-2 py-1 text-center font-mono font-bold bg-white border border-slate-300 rounded focus:outline-none focus:border-sky-700"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Factor Impacts & Optimal Setting */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
        <p className="font-extrabold text-slate-950">Effets principaux calculés (passage −1 → +1) :</p>
        <div className="space-y-2">
          {[
            { code: 'A', f: fA, eff: effA },
            { code: 'B', f: fB, eff: effB },
            { code: 'C', f: fC, eff: effC },
          ].map((item) => (
            <div key={item.code} className="grid grid-cols-12 items-center gap-2">
              <span className="col-span-4 font-bold text-slate-800 truncate">
                {item.code} · {item.f.name}
              </span>
              <div className="col-span-5 h-3.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${
                    (goal === 'min' ? item.eff < 0 : item.eff > 0) ? 'bg-emerald-600' : 'bg-sky-600'
                  }`}
                  style={{ width: `${Math.max(8, (Math.abs(item.eff) / maxAbs) * 100)}%` }}
                />
              </div>
              <span className="col-span-3 text-right font-mono font-bold text-slate-900">
                {item.eff >= 0 ? `+${item.eff.toFixed(1)}` : item.eff.toFixed(1)} {unit}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
          <span className="font-extrabold">Combinaison optimale recommandée :</span>
          <span className="font-mono font-bold">
            A={bestLevel(effA, fA)} · B={bestLevel(effB, fB)} · C={bestLevel(effC, fC)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 15. ÉQUIPE PROJET & RACI — Sélecteur & Constructeur Matrice RACI
 * ============================================================================ */
type RaciRole = '' | 'R' | 'A' | 'C' | 'I';

function EquipeRaciVisual() {
  const roles = ['BE / Conception', 'Méthodes', 'Atelier / Régleur', 'Qualité', 'Direction'];
  const [tasks, setTasks] = useState<{ id: string; label: string; cells: RaciRole[] }[]>([
    { id: 't1', label: '1. Cadrage APS & Bête à cornes', cells: ['C', 'R', 'C', 'C', 'A'] },
    { id: 't2', label: '2. Plans & Tolérances fonctionnelles', cells: ['R', 'C', 'C', 'I', 'A'] },
    { id: 't3', label: '3. Gamme usinage & Montage CNC', cells: ['I', 'R', 'R', 'C', 'A'] },
    { id: 't4', label: '4. Contrôle 1re pièce & Capabilité MSP', cells: ['I', 'C', 'R', 'R', 'A'] },
    { id: 't5', label: '5. Validation lancement série', cells: ['C', 'R', 'I', 'C', 'A'] },
  ]);

  const [newTask, setNewTask] = useState('');
  const cycleOrder: RaciRole[] = ['', 'R', 'A', 'C', 'I'];

  const cycleCell = (taskId: string, colIdx: number) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const curr = t.cells[colIdx];
        const next = cycleOrder[(cycleOrder.indexOf(curr) + 1) % cycleOrder.length];
        return { ...t, cells: t.cells.map((c, idx) => (idx === colIdx ? next : c)) };
      })
    );
  };

  const badgeStyle: Record<RaciRole, string> = {
    '': 'bg-slate-50 text-slate-400 border-slate-200',
    R: 'bg-sky-600 text-white border-sky-700',
    A: 'bg-[#0B192C] text-white border-[#0B192C]',
    C: 'bg-amber-100 text-amber-900 border-amber-300',
    I: 'bg-slate-200 text-slate-800 border-slate-300',
  };

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks((prev) => [
      ...prev,
      { id: `rt-${Date.now()}`, label: newTask.trim(), cells: ['I', 'R', 'C', 'C', 'A'] },
    ]);
    setNewTask('');
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
        <span>
          <strong>R</strong> = Réalise · <strong>A</strong> = Approuve (1 seul/ligne) · <strong>C</strong> = Consulté · <strong>I</strong> = Informé
        </span>
        <span className="text-slate-500">Cliquez sur une case pour changer le rôle</span>
      </div>

      <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
        <table className="w-full text-center border-collapse text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-extrabold border-b border-slate-200">
              <th className="px-3 py-2 text-left">Livrable / Étape projet</th>
              {roles.map((r) => (
                <th key={r} className="px-2 py-2 whitespace-nowrap">{r}</th>
              ))}
              <th className="px-2.5 py-2">Règle d’or</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((t) => {
              const aCount = t.cells.filter((c) => c === 'A').length;
              const rCount = t.cells.filter((c) => c === 'R').length;
              const isValid = aCount === 1 && rCount >= 1;
              const errorMsg =
                aCount === 0
                  ? 'Aucun A'
                  : aCount > 1
                  ? `${aCount} A (max 1)`
                  : 'Aucun R';

              return (
                <tr key={t.id}>
                  <td className="px-3 py-2 text-left font-bold text-slate-900">{t.label}</td>
                  {t.cells.map((cell, cIdx) => (
                    <td key={`${t.id}-c${cIdx}`} className="px-1.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => cycleCell(t.id, cIdx)}
                        className={`w-9 h-7 rounded border font-mono font-extrabold cursor-pointer transition-colors ${badgeStyle[cell]}`}
                      >
                        {cell || '—'}
                      </button>
                    </td>
                  ))}
                  <td className="px-2.5 py-2">
                    {isValid ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                        <CheckCircle2 className="w-3 h-3" /> OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">
                        <AlertTriangle className="w-3 h-3" /> {errorMsg}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addTask();
          }}
          placeholder="Ajouter une étape ou un livrable projet..."
          className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
        />
        <button
          type="button"
          onClick={addTask}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0B192C] hover:bg-sky-700 text-white font-bold rounded-lg cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 16. SÉCURITÉ (ISO 12100 & LOTO) — Évaluateur Risque & Consignation
 * ============================================================================ */
function SecuriteRisquesVisual() {
  const presets = [
    { id: 'therm', label: 'Brûlure buse 280 °C', grav: 3, exp: 3, evit: 2 },
    { id: 'proj', label: 'Projection 1 000 bar', grav: 4, exp: 2, evit: 3 },
    { id: 'cnc', label: 'Zone broche CNC / Réglage', grav: 4, exp: 3, evit: 2 },
  ];

  const [grav, setGrav] = useState(3); // 1 Mineure .. 4 Irréversible / Mortelle
  const [exp, setExp] = useState(3); // 1 Rare .. 4 Fréquent
  const [evit, setEvit] = useState(2); // 1 Facile .. 3 Difficile/Impossible
  const [barrierLevel, setBarrierLevel] = useState<1 | 2 | 3>(2);
  const [lotoChecks, setLotoChecks] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
    3: false,
    4: false,
  });

  const baseScore = grav * exp * evit; // 1..48
  const reductionFactor = barrierLevel === 1 ? 0.2 : barrierLevel === 2 ? 0.45 : 0.85;
  const residualScore = Math.max(1, Math.round(baseScore * reductionFactor));

  const riskBadge =
    residualScore >= 16
      ? { label: 'RISQUE INACCEPTABLE (Arrêt / Action immédiate)', cls: 'bg-red-100 text-red-900 border-red-400' }
      : residualScore >= 8
      ? { label: 'RISQUE ÉLEVÉ (Protection collective + LOTO requis)', cls: 'bg-amber-100 text-amber-900 border-amber-400' }
      : { label: 'RISQUE MAÎTRISÉ (Vigilance & EPI maintenus)', cls: 'bg-emerald-100 text-emerald-900 border-emerald-400' };

  const lotoSteps = [
    '1. Séparer toutes les sources d’énergie (électrique, air, hydraulique, chauffe)',
    '2. Condamner par cadenas individuel + étiquette nominative',
    '3. Dissiper énergies résiduelles (purge pression + refroidissement < 50 °C)',
    '4. Vérifier l’absence de tension / pression (VAT / manomètre à 0)',
    '5. Délimiter la zone et valider avant redémarrage',
  ];

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-slate-600">Situations types :</span>
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setGrav(p.grav);
              setExp(p.exp);
              setEvit(p.evit);
            }}
            className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-white border border-slate-200 rounded-xl">
        <div>
          <div className="flex justify-between font-bold text-slate-800">
            <span>Gravité blessure</span>
            <span className="font-mono">{grav}/4</span>
          </div>
          <input type="range" min={1} max={4} value={grav} onChange={(e) => setGrav(Number(e.target.value))} className="w-full accent-[#0B192C] cursor-pointer" />
          <p className="text-[10px] text-slate-500">1: Soins légers · 4: Irréversible</p>
        </div>
        <div>
          <div className="flex justify-between font-bold text-slate-800">
            <span>Fréquence exposition</span>
            <span className="font-mono">{exp}/4</span>
          </div>
          <input type="range" min={1} max={4} value={exp} onChange={(e) => setExp(Number(e.target.value))} className="w-full accent-[#0B192C] cursor-pointer" />
          <p className="text-[10px] text-slate-500">1: Annuel · 4: À chaque cycle</p>
        </div>
        <div>
          <div className="flex justify-between font-bold text-slate-800">
            <span>Évitement possible</span>
            <span className="font-mono">{evit}/3</span>
          </div>
          <input type="range" min={1} max={3} value={evit} onChange={(e) => setEvit(Number(e.target.value))} className="w-full accent-[#0B192C] cursor-pointer" />
          <p className="text-[10px] text-slate-500">1: Facile · 3: Impossible</p>
        </div>
      </div>

      {/* Hierarchy of prevention selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {[
          { lvl: 1 as const, title: 'Niveau 1 · Supprimer à la source', desc: 'T° < 50 °C, énergie coupée, bridage hors zone (−80 % risque)' },
          { lvl: 2 as const, title: 'Niveau 2 · Protection collective & LOTO', desc: 'Carter asservi, écran pare-projection, cadenas (−55 %)' },
          { lvl: 3 as const, title: 'Niveau 3 · EPI & Consignes seules', desc: 'Gants, visière, affiche (insuffisant si gravité forte : −15 %)' },
        ].map((b) => (
          <button
            key={b.lvl}
            type="button"
            onClick={() => setBarrierLevel(b.lvl)}
            className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
              barrierLevel === b.lvl
                ? 'bg-[#0B192C] text-white border-[#0B192C]'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-white'
            }`}
          >
            <p className="font-extrabold text-[11.5px]">{b.title}</p>
            <p className={`text-[10.5px] mt-0.5 ${barrierLevel === b.lvl ? 'text-slate-300' : 'text-slate-600'}`}>
              {b.desc}
            </p>
          </button>
        ))}
      </div>

      <div className={`p-3 rounded-xl border font-bold flex flex-wrap items-center justify-between gap-2 ${riskBadge.cls}`}>
        <span>{riskBadge.label}</span>
        <span className="font-mono">
          Score brut : {baseScore}/48 → Résiduel : {residualScore}/48
        </span>
      </div>

      {/* LOTO 5-step checklist */}
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
        <p className="font-extrabold text-slate-900">Checklist Consignation LOTO avant intervention :</p>
        {lotoSteps.map((st, idx) => (
          <label key={`loto-${idx}`} className="flex items-center gap-2 cursor-pointer select-none text-slate-800">
            <input
              type="checkbox"
              checked={Boolean(lotoChecks[idx])}
              onChange={() => setLotoChecks((prev) => ({ ...prev, [idx]: !prev[idx] }))}
              className="rounded border-slate-300 text-emerald-700"
            />
            <span className={lotoChecks[idx] ? 'line-through text-slate-500' : ''}>{st}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function MethodologyVisual({ visualKey }: MethodologyVisualProps) {
  switch (visualKey) {
    case 'bete_a_corne':
      return <BeteACorneVisual />;
    case 'pieuvre':
      return <PieuvreVisual />;
    case 'qqoqccp':
      return <QqoqccpVisual />;
    case 'amdec':
      return <AmdecVisual />;
    case 'kraljic':
      return <KraljicInteractiveVisual />;
    case 'anova':
      return <AnovaInteractiveVisual />;
    case 'aps':
      return <ApsVisual />;
    case 'bpm':
      return <BpmVisual />;
    case 'msp':
      return <MspVisual />;
    case 'vsm':
      return <VsmVisual />;
    case 'pareto':
      return <ParetoVisual />;
    case 'ishikawa':
      return <IshikawaVisual />;
    case 'smed':
      return <SmedVisual />;
    case 'doe':
      return <DoeVisual />;
    case 'equipe_raci':
      return <EquipeRaciVisual />;
    case 'securite_risques':
      return <SecuriteRisquesVisual />;
  }
}
