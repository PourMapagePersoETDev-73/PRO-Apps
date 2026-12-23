import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  Layers,
  Scissors,
  Sparkles,
  Target,
} from 'lucide-react';
import type { BuiltinRouteId } from '../types/app';

export type DoeMatrixType = 'L4' | 'L8' | 'L9';

interface FactorDef {
  code: string;
  name: string;
  levels: string[]; // 2 levels for L4/L8, 3 levels for L9
}

interface DoePreset {
  id: string;
  label: string;
  studyRef: string;
  matrixType: DoeMatrixType;
  goal: 'min' | 'max';
  yName: string;
  unit: string;
  note: string;
  linkedRoute?: BuiltinRouteId;
  linkedLabel?: string;
  factors: FactorDef[];
  responses: number[];
}

// Standard orthogonal Taguchi arrays (0-indexed level codes)
const ORTHOGONAL_MATRICES: Record<DoeMatrixType, number[][]> = {
  // L4 (2^3) — 4 runs, 3 factors, 2 levels (no interactions separated)
  L4: [
    [0, 0, 0],
    [0, 1, 1],
    [1, 0, 1],
    [1, 1, 0],
  ],
  // L8 / Full 2^3 — 8 runs, 3 factors, 2 levels (captures main effects + AB/AC/BC interactions)
  L8: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ],
  // L9 (3^4) — 9 runs, 4 factors, 3 levels (instead of 81 full-factorial runs!)
  L9: [
    [0, 0, 0, 0],
    [0, 1, 1, 1],
    [0, 2, 2, 2],
    [1, 0, 1, 2],
    [1, 1, 2, 0],
    [1, 2, 0, 1],
    [2, 0, 2, 1],
    [2, 1, 0, 2],
    [2, 2, 1, 0],
  ],
};

const MATRIX_GUIDE: {
  id: DoeMatrixType;
  title: string;
  factorsText: string;
  levelsText: string;
  runs: number;
  fullRuns: number;
  whenToUse: string;
  verdict: string;
}[] = [
  {
    id: 'L4',
    title: 'Taguchi L4 (Criblage)',
    factorsText: '3 facteurs max',
    levelsText: '2 niveaux (Bas / Haut)',
    runs: 4,
    fullRuns: 8,
    whenToUse: 'Dégrossir très vite si le temps d’essai ou le budget est très court (pas d’interactions isolées).',
    verdict: 'On garde en pré-test',
  },
  {
    id: 'L8',
    title: 'Plan 2³ / L8 (Complet)',
    factorsText: '3 facteurs',
    levelsText: '2 niveaux (−1 / +1)',
    runs: 8,
    fullRuns: 8,
    whenToUse: 'Recommandé pour mesurer à la fois les effets principaux ET les interactions (ex. A×B).',
    verdict: 'Référence recommandée',
  },
  {
    id: 'L9',
    title: 'Taguchi L9 (3⁴)',
    factorsText: '4 facteurs max',
    levelsText: '3 niveaux (Bas / Moy / Haut)',
    runs: 9,
    fullRuns: 81,
    whenToUse: 'Détecter les effets courbes / optimums intermédiaires en remplaçant 81 essais par seulement 9 !',
    verdict: 'Gain massif (−89 %)',
  },
];

const DOE_PRESETS: DoePreset[] = [
  {
    id: 'colliers_l8',
    label: 'Colliers chauffants (L8 · 2³)',
    studyRef: 'sit-6 · Banc Chauffe Buse',
    matrixType: 'L8',
    goal: 'min',
    yName: 'Écart ΔT',
    unit: '°C',
    note: 'Exemple pédagogique inspiré des paramètres clés du CR HotRunner 2020 (objectif : ΔT minimal pour tenir ±20 °C).',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe Buse',
    factors: [
      { code: 'A', name: 'Pas / Gap', levels: ['120 mm', '60 mm'] },
      { code: 'B', name: 'Position THC', levels: ['Décentré', 'Centré (50 %)'] },
      { code: 'C', name: 'Isolant / Bague', levels: ['Pont therm.', 'Isolé'] },
    ],
    responses: [68, 44, 38, 22, 54, 31, 27, 14],
  },
  {
    id: 'colliers_l9',
    label: 'Colliers Z520 (Taguchi L9 · 4 fact.)',
    studyRef: 'sit-6 · 66 essais réduits à 9',
    matrixType: 'L9',
    goal: 'min',
    yName: 'Écart ΔTmax',
    unit: '°C',
    note: 'Modélise les 4 facteurs testés sur Z520 (H_tête × H_corps × Espacement × Position THC) en 9 essais orthogonaux au lieu de 3⁴ = 81.',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe Buse',
    factors: [
      { code: 'A', name: 'Collier tête', levels: ['H50', 'H70', 'H90'] },
      { code: 'B', name: 'Collier corps', levels: ['H130', 'H210', 'H330'] },
      { code: 'C', name: 'Espacement', levels: ['60 mm', '100 mm', '140 mm'] },
      { code: 'D', name: 'Position THC', levels: ['Bas (X1)', 'Centre', 'Haut (PIC)'] },
    ],
    responses: [26, 19, 34, 24, 21, 31, 41, 33, 28],
  },
  {
    id: 'recu_l4',
    label: 'Reçu de buse 2P · CNC (L4)',
    studyRef: 'sit-5 · Tour embarreur NTJ',
    matrixType: 'L4',
    goal: 'min',
    yName: 'Rugosité Ra',
    unit: 'µm',
    note: 'Exemple de criblage rapide L4 pour qualifier l’emmanchement serré Ø46 mm sur tour embarreur NTJ en seulement 4 essais.',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Fiche Reçu de buse 2P',
    factors: [
      { code: 'A', name: 'Vitesse coupe', levels: ['140 m/min', '210 m/min'] },
      { code: 'B', name: 'Avance f', levels: ['0,18 mm', '0,08 mm'] },
      { code: 'C', name: 'Arrosage', levels: ['Extérieur', 'Centre 40 bar'] },
    ],
    responses: [2.4, 1.3, 1.9, 0.85],
  },
  {
    id: 'goulotte_l4',
    label: 'Goulotte 3 mm GOv3 (L4)',
    studyRef: 'sit-8 · FEA 600 N',
    matrixType: 'L4',
    goal: 'min',
    yName: 'Contrainte Von Mises',
    unit: '×10⁸ Pa',
    note: 'Illustration du choix GOv3 (3 mm, 9,27×10⁸ Pa) vs ancienne 4 mm (16,4×10⁸ Pa) : la géométrie du pied d’appui domine l’épaisseur brute.',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Fiche Goulotte',
    factors: [
      { code: 'A', name: 'Épaisseur tôle', levels: ['3 mm', '4 mm'] },
      { code: 'B', name: 'Forme pied/pli', levels: ['Vif (ancien)', 'Arrondi GOv3'] },
      { code: 'C', name: 'Ouverture côtés', levels: ['Fermée', 'Ouverte câbl.'] },
    ],
    responses: [16.4, 9.3, 14.1, 10.2],
  },
];

const KEEP_OR_DROP_AUDIT = [
  {
    phase: 'Z156 · Collier tête & répétabilité',
    realCount: 17,
    keepCount: 8,
    status: 'keep' as const,
    reason: 'Essentiel : condamne CC90 tête (pic 307–310 °C) et mesure σ_répét ≈ 4,0 °C (essais 54–57).',
  },
  {
    phase: 'Z260 · Monozone / transition',
    realCount: 11,
    keepCount: 4,
    status: 'keep' as const,
    reason: 'Valide le seuil 1→2 zones (102,5 → 111,5 mm) et la limite spirale.',
  },
  {
    phase: 'Z520 · Matrice H_tête × H_corps × Gap × THC',
    realCount: 66,
    keepCount: 14,
    status: 'trim' as const,
    reason: 'Forte redondance (dont essais Acte 1 non maîtrisés) : un Taguchi L9 + 5 essais de confirmation suffit pour révéler PIC 336 °C (Xhaut) et gap max 140–160 mm.',
  },
  {
    phase: 'Z832 + Techtip · 3 zones',
    realCount: 41,
    keepCount: 8,
    status: 'trim' as const,
    reason: 'Conserver uniquement les points extrêmes prouvant 3 zones > 591,5 mm + la règle 80/100/100.',
  },
];

const CASE_PARALLELS = [
  {
    study: 'Colliers chauffants (sit-6)',
    historical: '135 essais (1 facteur à la fois après échec Acte 1)',
    taguchiGain: '34 essais (−75 %) avec Taguchi L9 + répétitions R&R',
    takeaway: 'On garde les répétitions σ (4,0 °C) et le centrage THC ; on élimine les combinaisons redondantes Z520.',
  },
  {
    study: 'Reçu de buse 2P (sit-5)',
    historical: '3 concepts comparés + FEA + vote 6/6 (0 défaut / 3 ans)',
    taguchiGain: 'L4 rapide (4 essais) pour qualifier la rugosité & l’emmanchement NTJ',
    takeaway: 'Détermine quel paramètre machine (vitesse, avance, arrosage) tient le jeu 0,10–0,30 mm.',
  },
  {
    study: 'Goulotte 3 mm GOv3 (sit-8)',
    historical: 'Simulation FEA SolidWorks (600 N) levant le veto anti-3 mm',
    taguchiGain: 'L4 numérique (4 simulations) isolant l’effet forme du pli vs épaisseur',
    takeaway: 'Prouve objectivement que la concentration de contrainte venait de la géométrie locale.',
  },
  {
    study: 'SAV Pologne 1 000 bar (sit-3)',
    historical: '6 mois de remplacements identiques avant diagnostic 304L vs 1.2312',
    taguchiGain: 'L4 matière × frettage × joint dès la semaine 1 (Plan B chiffré)',
    takeaway: 'Sépare rapidement l’effet nuance d’acier de l’effet géométrie 2 parties.',
  },
];

function computeTaguchiSn(y: number, goal: 'min' | 'max'): number {
  const safe = Math.max(0.001, Math.abs(y));
  // Standard Taguchi S/N ratio (dB) — HIGHER is always better
  return goal === 'min'
    ? -10 * Math.log10(safe * safe)
    : -10 * Math.log10(1 / (safe * safe));
}

export function TaguchiDoePanel({
  onNavigate,
}: {
  onNavigate?: (route: BuiltinRouteId) => void;
}) {
  const [presetId, setPresetId] = useState<string>('colliers_l8');
  const activePreset =
    DOE_PRESETS.find((p) => p.id === presetId) ?? DOE_PRESETS[0];

  const [matrixType, setMatrixType] = useState<DoeMatrixType>(activePreset.matrixType);
  const [goal, setGoal] = useState<'min' | 'max'>(activePreset.goal);
  const [factors, setFactors] = useState<FactorDef[]>(activePreset.factors);
  const [responses, setResponses] = useState<number[]>(activePreset.responses);
  const [yName, setYName] = useState<string>(activePreset.yName);
  const [unit, setUnit] = useState<string>(activePreset.unit);

  const matrix = ORTHOGONAL_MATRICES[matrixType];

  const loadPreset = (id: string) => {
    const found = DOE_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(id);
    setMatrixType(found.matrixType);
    setGoal(found.goal);
    setFactors(found.factors);
    setResponses([...found.responses]);
    setYName(found.yName);
    setUnit(found.unit);
  };

  // Main effects & Taguchi S/N analysis per factor level
  const analysis = useMemo(() => {
    const snValues = responses.map((y) => computeTaguchiSn(y, goal));
    const factorStats = factors.map((factor, colIdx) => {
      const levelCount = matrixType === 'L9' ? 3 : 2;
      const means: number[] = [];
      const snMeans: number[] = [];
      for (let lv = 0; lv < levelCount; lv++) {
        let sumY = 0;
        let sumSn = 0;
        let n = 0;
        matrix.forEach((row, rIdx) => {
          if (row[colIdx] === lv) {
            sumY += responses[rIdx] ?? 0;
            sumSn += snValues[rIdx] ?? 0;
            n++;
          }
        });
        means.push(n > 0 ? sumY / n : 0);
        snMeans.push(n > 0 ? sumSn / n : 0);
      }
      const deltaY = Math.max(...means) - Math.min(...means);
      let bestLevelIdx = 0;
      for (let i = 1; i < means.length; i++) {
        if (goal === 'min' ? means[i] < means[bestLevelIdx] : means[i] > means[bestLevelIdx]) {
          bestLevelIdx = i;
        }
      }
      return { factor, means, snMeans, deltaY, bestLevelIdx };
    });

    // Interaction A×B for L8 (full 2^3)
    let interactionAB = 0;
    if (matrixType === 'L8') {
      let sameSum = 0;
      let diffSum = 0;
      matrix.forEach((row, rIdx) => {
        if (row[0] === row[1]) sameSum += responses[rIdx] ?? 0;
        else diffSum += responses[rIdx] ?? 0;
      });
      interactionAB = sameSum / 4 - diffSum / 4;
    }

    const maxDelta = Math.max(0.1, ...factorStats.map((s) => s.deltaY));
    const ranked = [...factorStats].sort((a, b) => b.deltaY - a.deltaY);
    const bestRunY = goal === 'min' ? Math.min(...responses) : Math.max(...responses);

    return { snValues, factorStats, maxDelta, ranked, interactionAB, bestRunY };
  }, [factors, matrix, matrixType, responses, goal]);

  const totalReal = KEEP_OR_DROP_AUDIT.reduce((s, r) => s + r.realCount, 0);
  const totalKeep = KEEP_OR_DROP_AUDIT.reduce((s, r) => s + r.keepCount, 0);

  return (
    <div className="space-y-5 text-xs">
      {/* 1. Guide: Which orthogonal array to choose? */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {MATRIX_GUIDE.map((mg) => {
          const isCurrent = matrixType === mg.id;
          const savedPct = Math.round(((mg.fullRuns - mg.runs) / mg.fullRuns) * 100);
          return (
            <div
              key={mg.id}
              className={`p-3.5 rounded-xl border space-y-1.5 transition-colors ${
                isCurrent
                  ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                  : 'bg-white border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-950">{mg.title}</span>
                <span className="px-2 py-0.5 text-[10px] font-mono font-extrabold rounded bg-slate-900 text-white">
                  {mg.runs} essais
                </span>
              </div>
              <p className="text-[11px] font-semibold text-indigo-900">
                {mg.factorsText} · {mg.levelsText}
                {savedPct > 0 ? ` (vs ${mg.fullRuns} complets · −${savedPct} %)` : ' (plan complet)'}
              </p>
              <p className="text-[11px] text-slate-700 leading-snug">{mg.whenToUse}</p>
              <p className="text-[10.5px] font-extrabold text-emerald-800 pt-1">
                ✓ {mg.verdict}
              </p>
            </div>
          );
        })}
      </div>

      {/* 2. Study Presets Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600 mr-1">Charger un de vos cas :</span>
          {DOE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPreset(p.id)}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                p.id === presetId
                  ? 'bg-indigo-700 text-white border-indigo-800 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50 hover:border-indigo-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setGoal('min')}
            className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer ${
              goal === 'min' ? 'bg-[#0B192C] text-white' : 'text-slate-700'
            }`}
          >
            Minimiser Y
          </button>
          <button
            type="button"
            onClick={() => setGoal('max')}
            className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer ${
              goal === 'max' ? 'bg-[#0B192C] text-white' : 'text-slate-700'
            }`}
          >
            Maximiser Y
          </button>
        </div>
      </div>

      {/* 3. Interactive Orthogonal Matrix Table */}
      <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
        <div className="bg-[#1E1B4B] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-indigo-300" />
              <span>
                Matrice Orthogonale Taguchi {matrixType} — {activePreset.studyRef}
              </span>
            </h3>
            <p className="text-[11px] text-indigo-200">{activePreset.note}</p>
          </div>
          {activePreset.linkedRoute && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(activePreset.linkedRoute!)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-indigo-950 bg-white hover:bg-indigo-50 rounded-lg shrink-0 cursor-pointer"
            >
              <span>{activePreset.linkedLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 font-extrabold text-slate-800">
                <th className="py-2 px-2.5">Essai</th>
                {factors.map((f) => (
                  <th key={f.code} className="py-2 px-2.5">
                    {f.code} · {f.name}
                  </th>
                ))}
                <th className="py-2 px-2.5 text-sky-900">
                  Réponse Y ({yName} · {unit})
                </th>
                <th className="py-2 px-2.5 text-indigo-900">Ratio S/N (dB)</th>
                <th className="py-2 px-2.5">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row, rIdx) => {
                const yVal = responses[rIdx] ?? 0;
                const isBest = yVal === analysis.bestRunY;
                const snVal = analysis.snValues[rIdx] ?? 0;
                return (
                  <tr
                    key={`${matrixType}-r-${rIdx}`}
                    className={isBest ? 'bg-emerald-50/90 font-semibold' : 'hover:bg-slate-50'}
                  >
                    <td className="py-1.5 px-2.5 font-mono font-extrabold text-slate-700">
                      #{rIdx + 1}
                    </td>
                    {factors.map((f, cIdx) => {
                      const lv = row[cIdx] ?? 0;
                      const levelCode = matrixType === 'L9' ? lv + 1 : lv === 0 ? '−1' : '+1';
                      return (
                        <td key={`${f.code}-${rIdx}`} className="py-1.5 px-2 font-mono text-slate-800">
                          <span className="font-bold text-slate-500 mr-1">{levelCode}</span>
                          <span className="font-sans">({f.levels[lv]})</span>
                        </td>
                      );
                    })}
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        step="any"
                        value={yVal}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setResponses((prev) => prev.map((x, idx) => (idx === rIdx ? next : x)));
                        }}
                        className="w-20 px-2 py-1 text-center font-mono font-bold bg-white border border-slate-300 rounded focus:outline-none focus:border-indigo-700"
                      />
                    </td>
                    <td className="py-1.5 px-2 font-mono tabular-nums text-indigo-900 font-bold">
                      {snVal.toFixed(1).replace('.', ',')}
                    </td>
                    <td className="py-1.5 px-2">
                      {isBest ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          Meilleur
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Comparé</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Factor Effects Ranking + Optimal Setting */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-extrabold text-slate-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-700" />
              <span>Hiérarchie des facteurs influents (écart Delta ΔY)</span>
            </h4>
            {matrixType === 'L8' && (
              <span className="text-[11px] font-mono font-bold text-slate-700">
                Interaction A×B : {analysis.interactionAB >= 0 ? '+' : ''}
                {analysis.interactionAB.toFixed(2).replace('.', ',')} {unit}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {analysis.ranked.map((item, rankIdx) => (
              <div key={item.factor.code} className="grid grid-cols-12 items-center gap-2">
                <span className="col-span-4 sm:col-span-3 font-bold text-slate-900 truncate">
                  #{rankIdx + 1} · {item.factor.code} {item.factor.name}
                </span>
                <div className="col-span-4 sm:col-span-5 h-3.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${rankIdx === 0 ? 'bg-indigo-700' : rankIdx === 1 ? 'bg-sky-600' : 'bg-slate-400'}`}
                    style={{ width: `${Math.max(8, (item.deltaY / analysis.maxDelta) * 100)}%` }}
                  />
                </div>
                <span className="col-span-4 text-right font-mono font-bold text-slate-800 truncate">
                  Δ={item.deltaY.toFixed(1).replace('.', ',')} {unit} →{' '}
                  <span className="text-emerald-800">{item.factor.levels[item.bestLevelIdx]}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex flex-wrap items-center justify-between gap-2 text-emerald-950">
            <span className="font-extrabold flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-700" />
              <span>Réglage optimal recommandé (à valider par 1 essai de confirmation) :</span>
            </span>
            <span className="font-mono font-extrabold text-[11.5px]">
              {analysis.factorStats
                .map((s) => `${s.factor.code}=${s.factor.levels[s.bestLevelIdx]}`)
                .join(' · ')}
            </span>
          </div>
        </div>
      </div>

      {/* 4. WHICH TRIALS DO WE KEEP? (Real 135 HotRunner trials -> 34 optimal) */}
      <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-950">
                Quels essais on garde, lesquels on élimine ? (Audit réel 135 → 34 essais · −75 %)
              </h3>
              <p className="text-[11px] text-slate-600">
                Tri concret de votre campagne HotRunner (Acte 1 + Acte 2 + Techtip) avec une approche Taguchi / RSM.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-extrabold text-emerald-800">
            {totalReal} réalisés → {totalKeep} gardés (−{Math.round(((totalReal - totalKeep) / totalReal) * 100)} %)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                <th className="py-2 px-3">Phase de la campagne</th>
                <th className="py-2 px-2 text-center">Réalisés</th>
                <th className="py-2 px-2 text-center">On garde</th>
                <th className="py-2 px-2 text-center">Décision</th>
                <th className="py-2 px-3">Pourquoi ?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {KEEP_OR_DROP_AUDIT.map((row) => (
                <tr key={row.phase} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-bold text-slate-950">{row.phase}</td>
                  <td className="py-2 px-2 text-center font-mono">{row.realCount}</td>
                  <td className="py-2 px-2 text-center font-mono font-extrabold text-emerald-800">
                    {row.keepCount}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        row.status === 'keep'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {row.status === 'keep' ? 'À garder' : 'À condenser'}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-700">{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Parallel with ALL 4 user studies */}
      <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-800" />
          <h3 className="text-sm font-extrabold text-slate-950">
            Plans d’expérience (Taguchi) en parallèle avec vos 4 cas d’étude
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                <th className="py-2 px-3">Votre cas</th>
                <th className="py-2 px-3">Fait historiquement</th>
                <th className="py-2 px-3">Apport Taguchi / DoE</th>
                <th className="py-2 px-3">Ce qu’on retient</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {CASE_PARALLELS.map((cp) => (
                <tr key={cp.study} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-extrabold text-slate-950 whitespace-nowrap">{cp.study}</td>
                  <td className="py-2 px-3 text-slate-700">{cp.historical}</td>
                  <td className="py-2 px-3 font-bold text-indigo-900">{cp.taguchiGain}</td>
                  <td className="py-2 px-3 text-slate-700">{cp.takeaway}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
