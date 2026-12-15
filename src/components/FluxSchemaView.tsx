import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Gauge,
  GitBranch,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Table2,
} from 'lucide-react';
import {
  computeEnterpriseTwin,
  computeStudyCrossAnalysis,
  DEFAULT_ENTERPRISE_TWIN_INPUT,
  DEFAULT_FLUX_CUSTOM_TEXTS,
  DEFAULT_FLUX_EDGES,
  DEFAULT_FLUX_NODES,
  FLUX_LANES,
  FLUX_SCENARIOS,
  RPROJECT_SCREEN_MAPS,
  VALIDATION_LOOPS,
  type BeOfficeId,
  type ClientDestinationId,
  type DiClassId,
  type EnterpriseTwinInput,
  type EnterpriseTwinNodeLoad,
  type FluxCustomTexts,
  type FluxNode,
  type FluxScenarioId,
  type StudyCrossInput,
  type ValidationLoopSpec,
} from '../data/defaultFluxSchema';
import type { OpsProjectCard, OpsWorkspaceState } from '../types/app';
import { exportFluxSchemaToPptx } from '../utils/exportFluxPptx';

const STORAGE_KEY_FLUX_NODES = 'hotrunner_flux_schema_nodes_v2';
const STORAGE_KEY_ENTERPRISE_INPUT = 'hotrunner_enterprise_twin_v2';
const STORAGE_KEY_FLUX_TEXTS = 'hotrunner_flux_custom_texts_v1';
const STORAGE_KEY_FLUX_LOOPS = 'hotrunner_flux_loops_v1';

const STAGE_HEADERS = [
  '1. Commande',
  '2. Tri BE',
  '3. Étude BE',
  '4. Clients',
  '5. Pré-Nomencl. & Achat',
  '6. Pôle Lancement',
  '7. Montage',
  '8. Expédition → Client',
];

interface NodeRectPx {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FluxSchemaViewProps {
  opsState: OpsWorkspaceState;
  selectedProjectId: string;
  onSelectProjectId: (projectId: string) => void;
  onNavigateHubTab: (tab: 'board' | 'milestones' | 'twin' | 'logistics' | 'kpis') => void;
}

function inferDiClassFromProject(proj: OpsProjectCard): DiClassId {
  if (proj.productFamily === 'bi_material') return 'BIMAT';
  if (proj.productFamily === 'stepflow' || proj.productFamily === 'lateral_nozzle') return 'CL3';
  if (proj.nozzleCount >= 6) return 'CL2';
  return 'CL1';
}

function getNodeLiveBadge(
  nodeId: string,
  proj: OpsProjectCard | undefined,
  opsState: OpsWorkspaceState
): { text: string; tone: 'ok' | 'warn' | 'idle' } | null {
  if (!proj) return null;
  if (nodeId === 'cmd-eu' || nodeId === 'cmd-cn') {
    return proj.dataFlow.quoteStatus === 'approved'
      ? { text: 'Cde OK', tone: 'ok' }
      : { text: 'Offre', tone: 'warn' };
  }
  if (nodeId === 'resp-be' || nodeId === 'be-fr' || nodeId === 'be-cn') {
    return proj.dataFlow.studyStatus === 'done'
      ? { text: 'Étude OK', tone: 'ok' }
      : { text: 'En étude', tone: 'warn' };
  }
  if (nodeId === 'client-loop') {
    if (proj.dataFlow.cadStatus === 'released') return { text: 'Validé', tone: 'ok' };
    if (proj.dataFlow.cadStatus === 'review') return { text: 'Att. retour', tone: 'warn' };
    return { text: 'Ind 0', tone: 'idle' };
  }
  if (nodeId === 'prenomencl' || nodeId === 'achats-fourn') {
    const lowStock = opsState.stock.filter((s) => s.qty <= s.minQty).length;
    if (proj.dataFlow.bomStatus === 'released') {
      return lowStock > 0
        ? { text: `${lowStock} manquants`, tone: 'warn' }
        : { text: 'BOM OK', tone: 'ok' };
    }
    return { text: 'Prélancement', tone: 'idle' };
  }
  if (nodeId === 'pole-lancement') {
    return proj.columnId === 'col-mfg' || proj.columnId === 'col-asm' || proj.columnId === 'col-deliv'
      ? { text: 'Lancé', tone: 'ok' }
      : { text: 'Pré-lancement', tone: 'warn' };
  }
  if (nodeId === 'montage-eu' || nodeId === 'montage-suzhou') {
    const projParts = opsState.parts.filter((pt) => pt.projectId === proj.id);
    if (projParts.length === 0) return { text: `${opsState.parts.length} pcs`, tone: 'idle' };
    const ready = projParts.filter(
      (pt) => pt.stage === 'ready_assembly' || pt.stage === 'assembled'
    ).length;
    return ready === projParts.length
      ? { text: 'Prêt', tone: 'ok' }
      : { text: `${ready}/${projParts.length} pcs`, tone: 'warn' };
  }
  if (nodeId === 'expe-chine' || nodeId === 'expe-client') {
    if (proj.dataFlow.deliveryStatus === 'delivered') return { text: 'Livré', tone: 'ok' };
    if (proj.dataFlow.deliveryStatus === 'shipped') return { text: 'En transit', tone: 'warn' };
    return { text: proj.dueDate, tone: 'idle' };
  }
  return null;
}

export function FluxSchemaView({
  opsState,
  selectedProjectId,
  onSelectProjectId,
  onNavigateHubTab,
}: FluxSchemaViewProps) {
  const [nodes, setNodes] = useState<FluxNode[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_FLUX_NODES);
      if (raw) {
        const parsed = JSON.parse(raw) as FluxNode[];
        if (Array.isArray(parsed) && parsed.length === DEFAULT_FLUX_NODES.length) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FLUX_NODES;
  });

  const [activeScenario, setActiveScenario] = useState<FluxScenarioId>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('resp-be');
  const [selectedLoopId, setSelectedLoopId] = useState<string>('b3');
  const [editPhrasesMode, setEditPhrasesMode] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const [fluxTexts, setFluxTexts] = useState<FluxCustomTexts>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_FLUX_TEXTS);
      if (raw) {
        return { ...DEFAULT_FLUX_CUSTOM_TEXTS, ...(JSON.parse(raw) as Partial<FluxCustomTexts>) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_FLUX_CUSTOM_TEXTS;
  });

  const [validationLoops, setValidationLoops] = useState<ValidationLoopSpec[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_FLUX_LOOPS);
      if (raw) {
        const parsed = JSON.parse(raw) as ValidationLoopSpec[];
        if (Array.isArray(parsed) && parsed.length === VALIDATION_LOOPS.length) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return VALIDATION_LOOPS;
  });

  // Jumeau Numérique de l'Entreprise (Le Flux) — Interactive Sliders & Direct Inputs
  const [enterpriseInput, setEnterpriseInput] = useState<EnterpriseTwinInput>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ENTERPRISE_INPUT);
      if (raw) {
        return {
          ...DEFAULT_ENTERPRISE_TWIN_INPUT,
          ...(JSON.parse(raw) as Partial<EnterpriseTwinInput>),
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_ENTERPRISE_TWIN_INPUT;
  });
  const enterpriseResult = useMemo(
    () => computeEnterpriseTwin(enterpriseInput),
    [enterpriseInput]
  );

  // Connected Digital Twin Study Time Cross-Analysis State
  const connectedProject = useMemo(
    () => opsState.projects.find((p) => p.id === selectedProjectId) ?? opsState.projects[0],
    [opsState.projects, selectedProjectId]
  );

  const [studyInput, setStudyInput] = useState<StudyCrossInput>(() => ({
    nozzleCount: connectedProject?.nozzleCount ?? 8,
    diClass: connectedProject ? inferDiClassFromProject(connectedProject) : 'CL2',
    beOffice: 'BE_FR',
    clientIterations: 1,
    scenario: 'china_suzhou',
    destination: 'Portugal',
    earlyPreBom: true,
  }));

  // Sync studyInput when user selects a different live project from the Digital Twin
  const handlePickProject = (nextProjId: string) => {
    onSelectProjectId(nextProjId);
    const p = opsState.projects.find((item) => item.id === nextProjId);
    if (!p) return;
    setStudyInput((prev) => ({
      ...prev,
      nozzleCount: p.nozzleCount,
      diClass: inferDiClassFromProject(p),
      clientIterations: p.dataFlow.cadStatus === 'released' ? 1 : p.dataFlow.cadStatus === 'review' ? 2 : 1,
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FLUX_NODES, JSON.stringify(nodes));
    } catch {
      // ignore
    }
  }, [nodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ENTERPRISE_INPUT, JSON.stringify(enterpriseInput));
    } catch {
      // ignore
    }
  }, [enterpriseInput]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FLUX_TEXTS, JSON.stringify(fluxTexts));
    } catch {
      // ignore
    }
  }, [fluxTexts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FLUX_LOOPS, JSON.stringify(validationLoops));
    } catch {
      // ignore
    }
  }, [validationLoops]);

  const studyResult = useMemo(() => computeStudyCrossAnalysis(studyInput), [studyInput]);

  // Live Digital Twin Summary Metrics
  const twinSummary = useMemo(() => {
    const lowStockAlerts = opsState.stock.filter((s) => s.qty <= s.minQty).length;
    const activeShipments = opsState.shipments.filter((s) => s.status !== 'delivered').length;
    const allMiles = opsState.projects.flatMap((p) => p.milestones);
    const lateMiles = allMiles.filter((m) => m.status === 'late').length;
    const otdPct = allMiles.length
      ? Math.max(0, 100 - (lateMiles / allMiles.length) * 100)
      : 100;
    const partsInCnc = opsState.parts.filter(
      (pt) => pt.stage !== 'assembled'
    ).length;
    const beProjects = opsState.projects.filter(
      (p) => p.columnId === 'col-quote' || p.columnId === 'col-study' || p.columnId === 'col-cad'
    ).length;
    return {
      activeProjects: opsState.projects.length,
      beProjects,
      partsInShop: opsState.parts.length,
      partsInCnc,
      lowStockAlerts,
      activeShipments,
      otdPct,
    };
  }, [opsState]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId]
  );

  const selectedLoop = useMemo(
    () => validationLoops.find((l) => l.id === selectedLoopId) ?? validationLoops[0],
    [validationLoops, selectedLoopId]
  );

  const handleUpdateSelectedNode = (patch: Partial<FluxNode>) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      prev.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n))
    );
  };

  const handleUpdateFluxText = <K extends keyof FluxCustomTexts>(
    key: K,
    value: FluxCustomTexts[K]
  ) => {
    setFluxTexts((prev) => ({ ...prev, [key]: value }));
  };

  const handleUpdateSelectedLoop = (patch: Partial<ValidationLoopSpec>) => {
    if (!selectedLoop) return;
    setValidationLoops((prev) =>
      prev.map((l) => (l.id === selectedLoop.id ? { ...l, ...patch } : l))
    );
  };

  const handleResetSchema = () => {
    setNodes(DEFAULT_FLUX_NODES);
    setFluxTexts(DEFAULT_FLUX_CUSTOM_TEXTS);
    setValidationLoops(VALIDATION_LOOPS);
    setActiveScenario('all');
    setSelectedNodeId('resp-be');
    setEnterpriseInput(DEFAULT_ENTERPRISE_TWIN_INPUT);
    localStorage.removeItem(STORAGE_KEY_FLUX_NODES);
    localStorage.removeItem(STORAGE_KEY_ENTERPRISE_INPUT);
    localStorage.removeItem(STORAGE_KEY_FLUX_TEXTS);
    localStorage.removeItem(STORAGE_KEY_FLUX_LOOPS);
    setExportMessage('Schéma, phrases, nb de points et curseurs du Jumeau Entreprise réinitialisés.');
    window.setTimeout(() => setExportMessage(null), 3000);
  };

  const handleExportPptx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const scenarioLabel =
        activeScenario === 'all'
          ? 'Tous les flux Europe & Chine'
          : FLUX_SCENARIOS.find((s) => s.id === activeScenario)?.label ?? 'Global';
      const selectedProjectLabel = connectedProject
        ? `${connectedProject.refCode} · ${connectedProject.title}`
        : 'Simulation Standard';
      await exportFluxSchemaToPptx({
        lanes: FLUX_LANES,
        nodes,
        edges: DEFAULT_FLUX_EDGES,
        validationLoops,
        scenarios: FLUX_SCENARIOS,
        screenMaps: RPROJECT_SCREEN_MAPS,
        activeScenarioLabel: scenarioLabel,
        selectedProjectLabel,
        studyInput,
        studyResult,
        enterpriseTwin: {
          input: enterpriseInput,
          result: enterpriseResult,
        },
        customTexts: fluxTexts,
        twinSummary: {
          activeProjects: twinSummary.activeProjects,
          partsInShop: twinSummary.partsInShop,
          lowStockAlerts: twinSummary.lowStockAlerts,
          activeShipments: twinSummary.activeShipments,
          otdPct: twinSummary.otdPct,
        },
      });
      setExportMessage(
        'PowerPoint expert (5 diapositives 100 % modifiables avec Jumeau Entreprise & graphique BE) téléchargé.'
      );
      window.setTimeout(() => setExportMessage(null), 5000);
    } finally {
      setIsExporting(false);
    }
  };

  // SVG Layout geometry (1340 x 696)
  const svgW = 1340;
  const laneLabelX = 12;
  const laneLabelW = 152;
  const canvasX = 176;
  const colW = 132;
  const colStep = 144;
  const laneHeights = [108, 108, 76, 108, 108, 108];
  const laneGap = 8;

  const { laneTops, svgH, nodeRects } = useMemo(() => {
    const tops: number[] = [];
    let yCur = 42;
    FLUX_LANES.forEach((_, idx) => {
      tops.push(yCur);
      yCur += (laneHeights[idx] ?? 108) + laneGap;
    });

    const rects: Record<string, NodeRectPx> = {};
    nodes.forEach((node) => {
      const laneIdx = FLUX_LANES.findIndex((l) => l.id === node.laneId);
      if (laneIdx === -1) return;
      const ly = tops[laneIdx];
      const lh = laneHeights[laneIdx] ?? 108;

      const siblings = nodes.filter(
        (n) => n.laneId === node.laneId && n.col === node.col
      );
      const hasTwo =
        siblings.length > 1 ||
        nodes.some((n) => n.laneId === node.laneId && (n.rowOffset ?? 0) > 0);

      const x = canvasX + node.col * colStep;
      const w = colW;
      const padY = 6;
      let y = ly + padY;
      let h = lh - padY * 2;

      if (hasTwo && siblings.length > 1) {
        const subH = (lh - padY * 3) / 2;
        y = ly + padY + (node.rowOffset ?? 0) * (subH + padY);
        h = subH;
      } else if (hasTwo && lh > 90) {
        h = Math.round(lh * 0.72);
        y = Math.round(ly + (lh - h) / 2);
      }

      rects[node.id] = { x, y, w, h };
    });

    return { laneTops: tops, svgH: yCur + 8, nodeRects: rects };
  }, [nodes]);

  const nodeLoadById = useMemo(() => {
    const map: Record<EnterpriseTwinNodeLoad['id'], EnterpriseTwinNodeLoad> = {
      suppliers_cn: enterpriseResult.nodeLoads[0],
      transport_cn: enterpriseResult.nodeLoads[1],
      suppliers_eu: enterpriseResult.nodeLoads[2],
      be: enterpriseResult.nodeLoads[3],
      client_loop: enterpriseResult.nodeLoads[4],
      suzhou: enterpriseResult.nodeLoads[5],
      europe_shop: enterpriseResult.nodeLoads[6],
      logistics: enterpriseResult.nodeLoads[7],
    };
    return map;
  }, [enterpriseResult]);

  const pointMatrixCols = [2, 4, 8, 16, 24];

  const statusColors = (status: EnterpriseTwinNodeLoad['status']) =>
    status === 'sature'
      ? { bg: '#FEE2E2', stroke: '#DC2626', text: '#991B1B', badge: 'SATURÉ' }
      : status === 'tendu'
      ? { bg: '#FEF3C7', stroke: '#D97706', text: '#92400E', badge: 'TENDU' }
      : { bg: '#DCFCE7', stroke: '#059669', text: '#065F46', badge: 'FLUIDE' };

  return (
    <div className="space-y-6">
      {/* ENTERPRISE DIGITAL TWIN HEADER & PPTX EXPORT BAR */}
      <div className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-sky-700 shrink-0" />
              {editPhrasesMode ? (
                <input
                  type="text"
                  value={fluxTexts.headerTitle}
                  onChange={(e) => handleUpdateFluxText('headerTitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-sm sm:text-base font-extrabold text-slate-950 bg-slate-50 border border-sky-400 rounded-md"
                />
              ) : (
                <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
                  {fluxTexts.headerTitle}
                </h2>
              )}
            </div>
            {editPhrasesMode ? (
              <textarea
                rows={2}
                value={fluxTexts.headerSubtitle}
                onChange={(e) => handleUpdateFluxText('headerSubtitle', e.target.value)}
                className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
              />
            ) : (
              <p className="text-xs text-slate-600 max-w-4xl">{fluxTexts.headerSubtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditPhrasesMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                editPhrasesMode
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-700'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
            >
              {editPhrasesMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              <span>{editPhrasesMode ? 'Terminer édition' : 'Modifier les phrases'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPptx}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span>
                {isExporting
                  ? 'Génération PPTX (5 slides)...'
                  : 'Exporter PowerPoint (.pptx modifiable · 5 slides)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleResetSchema}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          </div>
        </div>

        {/* Connected Live Project & Workshop Telemetry Strip */}
        <div className="pt-3 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
            <label className="text-xs font-bold text-slate-800 whitespace-nowrap">
              Affaire active (R-Project) :
            </label>
            <select
              value={connectedProject?.id ?? ''}
              onChange={(e) => handlePickProject(e.target.value)}
              className="flex-1 min-w-[220px] px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
            >
              {opsState.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.refCode} · {p.title} ({p.nozzleCount} pts · {p.client})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">En étude BE</div>
              <div className="font-mono font-extrabold text-indigo-700 tabular-nums">
                {twinSummary.beProjects}/{twinSummary.activeProjects} aff.
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Pièces atelier</div>
              <div className="font-mono font-extrabold text-sky-700 tabular-nums">
                {twinSummary.partsInCnc} / {twinSummary.partsInShop} pcs
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Stock &amp; Appro</div>
              <div
                className={`font-mono font-extrabold tabular-nums ${
                  twinSummary.lowStockAlerts > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {twinSummary.lowStockAlerts} alerte{twinSummary.lowStockAlerts > 1 ? 's' : ''}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Transports</div>
              <div className="font-mono font-extrabold text-teal-700 tabular-nums">
                {twinSummary.activeShipments} en cours
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">OTD Réel</div>
              <div className="font-mono font-extrabold text-emerald-700 tabular-nums">
                {twinSummary.otdPct.toFixed(0)} %
              </div>
            </div>
          </div>
        </div>
      </div>

      {exportMessage && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* SECTION A1: JUMEAU NUMÉRIQUE DE L'ENTREPRISE — CURSEURS DE SIMULATION & KPI LIVE */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex-1 space-y-1">
            {editPhrasesMode ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={fluxTexts.simTitle}
                  onChange={(e) => handleUpdateFluxText('simTitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-sky-400 rounded-md"
                />
                <input
                  type="text"
                  value={fluxTexts.simSubtitle}
                  onChange={(e) => handleUpdateFluxText('simSubtitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
                />
              </div>
            ) : (
              <>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-700" />
                  <span>{fluxTexts.simTitle}</span>
                </h3>
                <p className="text-xs text-slate-600">{fluxTexts.simSubtitle}</p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEnterpriseInput(DEFAULT_ENTERPRISE_TWIN_INPUT)}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
            >
              Nominal (165 pts)
            </button>
            <button
              type="button"
              onClick={() =>
                setEnterpriseInput({
                  ...DEFAULT_ENTERPRISE_TWIN_INPUT,
                  ordersPointsPerMonth: 265,
                  avgClientIndices: 2.0,
                  earlyPreBomPct: 55,
                  supplierServicePct: 82,
                })
              }
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer"
            >
              Pic Charge (265 pts)
            </button>
            <button
              type="button"
              onClick={() =>
                setEnterpriseInput({
                  ...DEFAULT_ENTERPRISE_TWIN_INPUT,
                  ordersPointsPerMonth: 210,
                  chinaSharePct: 80,
                  beEngineersCount: 6,
                  earlyPreBomPct: 90,
                  workshopCapacityPct: 110,
                })
              }
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 cursor-pointer"
            >
              Urgence Chine (80% Suzhou)
            </button>
          </div>
        </div>

        {/* Sliders + Direct Editable Number Inputs & Bottleneck Alert */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Interactive Sliders + Direct Inputs (7 cols) */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            {/* Curseur 1: Nb de points par mois (directement modifiable) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">1. Nb de points / mois (Cde)</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={10}
                    max={600}
                    step={1}
                    value={enterpriseInput.ordersPointsPerMonth}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          ordersPointsPerMonth: Math.max(10, Math.min(600, val)),
                        }));
                      }
                    }}
                    className="w-16 px-1.5 py-0.5 text-right font-mono font-extrabold text-sky-900 bg-white border border-sky-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-sky-800">pts</span>
                </div>
              </div>
              <input
                type="range"
                min={20}
                max={400}
                step={5}
                value={Math.min(400, enterpriseInput.ordersPointsPerMonth)}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, ordersPointsPerMonth: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            {/* Curseur 2 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">2. Part Routage Chine / Suzhou</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={enterpriseInput.chinaSharePct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          chinaSharePct: Math.max(0, Math.min(100, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-amber-800 bg-white border border-amber-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-amber-700">% CN</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={enterpriseInput.chinaSharePct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, chinaSharePct: Number(e.target.value) }))
                }
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {/* Curseur 3 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">3. Effectif Tech Pro BE (FR + CN)</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    step={1}
                    value={enterpriseInput.beEngineersCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          beEngineersCount: Math.max(1, Math.min(20, val)),
                        }));
                      }
                    }}
                    className="w-12 px-1.5 py-0.5 text-right font-mono font-extrabold text-indigo-900 bg-white border border-indigo-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-indigo-800">pers.</span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={Math.min(12, enterpriseInput.beEngineersCount)}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, beEngineersCount: Number(e.target.value) }))
                }
                className="w-full accent-indigo-700 cursor-pointer"
              />
            </div>

            {/* Curseur 4 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">4. Boucles Indices Client moy.</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    value={enterpriseInput.avgClientIndices}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          avgClientIndices: Math.max(0, Math.min(5, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-orange-800 bg-white border border-orange-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-orange-700">ind.</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={3}
                step={0.2}
                value={Math.min(3, enterpriseInput.avgClientIndices)}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, avgClientIndices: Number(e.target.value) }))
                }
                className="w-full accent-orange-600 cursor-pointer"
              />
            </div>

            {/* Curseur 5 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">5. Prénomenclature Anticipée</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={enterpriseInput.earlyPreBomPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          earlyPreBomPct: Math.max(0, Math.min(100, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-violet-900 bg-white border border-violet-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-violet-800">%</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={enterpriseInput.earlyPreBomPct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, earlyPreBomPct: Number(e.target.value) }))
                }
                className="w-full accent-violet-700 cursor-pointer"
              />
            </div>

            {/* Curseur 6 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">6. Taux Service Fournisseurs</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={40}
                    max={100}
                    step={1}
                    value={enterpriseInput.supplierServicePct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          supplierServicePct: Math.max(40, Math.min(100, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-teal-900 bg-white border border-teal-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-teal-800">%</span>
                </div>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                step={2}
                value={Math.max(60, enterpriseInput.supplierServicePct)}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, supplierServicePct: Number(e.target.value) }))
                }
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            {/* Curseur 7 */}
            <div className="space-y-1 pt-1 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  7. Capacité Atelier (CN + FR + PT)
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={50}
                    max={180}
                    step={5}
                    value={enterpriseInput.workshopCapacityPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          workshopCapacityPct: Math.max(50, Math.min(180, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-emerald-900 bg-white border border-emerald-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-emerald-800">%</span>
                </div>
              </div>
              <input
                type="range"
                min={60}
                max={140}
                step={5}
                value={Math.max(60, Math.min(140, enterpriseInput.workshopCapacityPct))}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, workshopCapacityPct: Number(e.target.value) }))
                }
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            {/* Curseur 8: Appro Fournisseurs Chine */}
            <div className="space-y-1 pt-1 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">8. Délai Appro Chine (local)</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={30}
                    step={1}
                    value={enterpriseInput.chinaSupplierLeadDays}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          chinaSupplierLeadDays: Math.max(1, Math.min(30, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-amber-900 bg-white border border-amber-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-amber-800">j</span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                step={1}
                value={Math.min(15, enterpriseInput.chinaSupplierLeadDays)}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, chinaSupplierLeadDays: Number(e.target.value) }))
                }
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {/* Curseur 9: Appro Fournisseurs Europe (2 à 6 mois) */}
            <div className="space-y-1 pt-1 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800">9. Délai Appro Europe (FR/UE)</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={12}
                    step={0.5}
                    value={enterpriseInput.europeSupplierLeadMonths}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setEnterpriseInput((p) => ({
                          ...p,
                          europeSupplierLeadMonths: Math.max(1, Math.min(12, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-indigo-900 bg-white border border-indigo-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-bold text-indigo-800">mois</span>
                </div>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                step={0.5}
                value={Math.max(2, Math.min(6, enterpriseInput.europeSupplierLeadMonths))}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({
                    ...p,
                    europeSupplierLeadMonths: Number(e.target.value),
                  }))
                }
                className="w-full accent-indigo-700 cursor-pointer"
              />
            </div>

            {/* Sélecteur 10: Transport Chine -> Europe */}
            <div className="space-y-1.5 pt-1 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">10. Transport Chine → Europe</span>
                <span className="font-mono font-extrabold text-sky-800 tabular-nums">
                  {enterpriseResult.chinaTransitDays} j · {enterpriseResult.transportCostPerSystemEur} €/sys
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'sea', label: 'Mer 35 j' },
                    { id: 'mixed', label: 'Mixte 18 j' },
                    { id: 'air', label: 'Air 6 j' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      setEnterpriseInput((p) => ({ ...p, chinaTransportMode: mode.id }))
                    }
                    className={`py-1 text-[11px] font-bold rounded border transition-colors cursor-pointer ${
                      enterpriseInput.chinaTransportMode === mode.id
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottleneck Detector + 12 Live KPIs Cockpit (5 cols) */}
          <div className="xl:col-span-5 space-y-3">
            {/* Bottleneck Detector Card */}
            <div
              className={`rounded-xl border p-3.5 space-y-1.5 ${
                enterpriseResult.bottleneckLoadPct >= 98
                  ? 'bg-red-50 border-red-300 text-red-950'
                  : enterpriseResult.bottleneckLoadPct >= 82
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5">
                  {enterpriseResult.bottleneckLoadPct >= 82 ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <Gauge className="w-4 h-4 shrink-0" />
                  )}
                  Goulot principal détecté : {enterpriseResult.bottleneckName}
                </span>
                <span className="font-mono text-sm font-black tabular-nums">
                  {enterpriseResult.bottleneckLoadPct} %
                </span>
              </div>
              <p className="text-[11px] font-medium opacity-90">
                Action recommandée : {enterpriseResult.bottleneckAdvice}
              </p>
            </div>

            {/* 12 Live R-Project KPIs Compact Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: 'Pts Commandés / mois', val: `${enterpriseResult.pointsCdeMonth} pts`, tone: 'text-sky-900', bg: 'bg-sky-50 border-sky-200' },
                { label: 'Appro+Transit CN', val: `${enterpriseInput.chinaSupplierLeadDays}j + ${enterpriseResult.chinaTransitDays}j`, tone: 'text-amber-900', bg: 'bg-amber-50 border-amber-200' },
                { label: 'Appro Europe (FR)', val: `${enterpriseInput.europeSupplierLeadMonths.toFixed(1)} mois`, tone: 'text-indigo-900', bg: 'bg-indigo-50 border-indigo-200' },
                { label: 'Coût Transport moy.', val: `${enterpriseResult.transportCostPerSystemEur} €/sys`, tone: 'text-teal-900', bg: 'bg-teal-50 border-teal-200' },
                { label: 'Charge BE (FR+CN)', val: `${enterpriseResult.beLoadPct} %`, tone: enterpriseResult.beLoadPct >= 98 ? 'text-red-800' : 'text-indigo-950', bg: 'bg-white border-slate-200' },
                { label: 'Étude moy. / syst.', val: `${enterpriseResult.beHoursPerSystem} h`, tone: 'text-slate-950', bg: 'bg-white border-slate-200' },
                { label: 'Manquants Appros', val: `${enterpriseResult.shortageRatePct} %`, tone: enterpriseResult.shortageRatePct > 8 ? 'text-amber-800' : 'text-emerald-800', bg: 'bg-white border-slate-200' },
                { label: 'Gain Prénomenc.', val: `-${enterpriseResult.preBomGainDays} j`, tone: 'text-violet-900', bg: 'bg-white border-slate-200' },
                { label: 'Charge Suzhou (CN)', val: `${enterpriseResult.suzhouLoadPct} %`, tone: enterpriseResult.suzhouLoadPct >= 98 ? 'text-red-800' : 'text-amber-900', bg: 'bg-white border-slate-200' },
                { label: 'Charge Montage FR/PT', val: `${enterpriseResult.europeAssemblyLoadPct} %`, tone: enterpriseResult.europeAssemblyLoadPct >= 98 ? 'text-red-800' : 'text-teal-900', bg: 'bg-white border-slate-200' },
                { label: 'Cycle Pondéré Global', val: `${enterpriseResult.avgEndToEndDays} j`, tone: 'text-slate-950', bg: 'bg-white border-slate-200' },
                { label: 'OTD Projeté · FNC', val: `${enterpriseResult.projectedOtdPct}% · ${enterpriseResult.fncRiskPct}%`, tone: enterpriseResult.projectedOtdPct >= 90 ? 'text-emerald-800' : 'text-amber-800', bg: 'bg-emerald-50/70 border-emerald-200' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`px-2.5 py-2 rounded-lg border ${kpi.bg}`}
                >
                  <div className="text-[10px] font-semibold text-slate-600 truncate">
                    {kpi.label}
                  </div>
                  <div className={`text-sm font-extrabold font-mono tabular-nums mt-0.5 ${kpi.tone}`}>
                    {kpi.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION A2: BEAU DESSIN ISOMÉTRIQUE DU FLUX ENTREPRISE (DOUBLE APPRO CN/EU + TRANSPORT + TIER 1 INJECTION) */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex-1 space-y-1">
            {editPhrasesMode ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={fluxTexts.isoTitle}
                  onChange={(e) => handleUpdateFluxText('isoTitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-amber-400 rounded-md"
                />
                <input
                  type="text"
                  value={fluxTexts.isoSubtitle}
                  onChange={(e) => handleUpdateFluxText('isoSubtitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
                />
              </div>
            ) : (
              <>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{fluxTexts.isoTitle}</span>
                </h3>
                <p className="text-xs text-slate-600">{fluxTexts.isoSubtitle}</p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setEditPhrasesMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
              editPhrasesMode
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
            }`}
          >
            {editPhrasesMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
            <span>{editPhrasesMode ? 'Valider les textes' : 'Modifier phrases & libellés'}</span>
          </button>
        </div>

        {/* INLINE ISOMETRIC TEXTS & PHRASES EDITOR */}
        {editPhrasesMode && (
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-3 text-xs">
            <div className="font-extrabold text-amber-950">
              Édition libre des phrases du schéma isométrique &amp; libellés :
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">
                  Bandeau jaune haut (Flux Physiques)
                </label>
                <input
                  type="text"
                  value={fluxTexts.topPhysicalArrow}
                  onChange={(e) => handleUpdateFluxText('topPhysicalArrow', e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-amber-300 rounded font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">
                  Bandeau bleu bas (Flux d’Informations)
                </label>
                <input
                  type="text"
                  value={fluxTexts.bottomInfoArrow}
                  onChange={(e) => handleUpdateFluxText('bottomInfoArrow', e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-sky-300 rounded font-bold text-slate-900"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Fournisseurs Chine (Titre)</label>
                <input
                  type="text"
                  value={fluxTexts.cnSupplierTitle}
                  onChange={(e) => handleUpdateFluxText('cnSupplierTitle', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.cnSupplierSubtitle}
                  onChange={(e) => handleUpdateFluxText('cnSupplierSubtitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Fournisseurs Europe (Titre)</label>
                <input
                  type="text"
                  value={fluxTexts.euSupplierTitle}
                  onChange={(e) => handleUpdateFluxText('euSupplierTitle', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.euSupplierSubtitle}
                  onChange={(e) => handleUpdateFluxText('euSupplierSubtitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Centre &amp; Mouliste</label>
                <input
                  type="text"
                  value={fluxTexts.centerTitle}
                  onChange={(e) => handleUpdateFluxText('centerTitle', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.moldmakerTitle}
                  onChange={(e) => handleUpdateFluxText('moldmakerTitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
                <input
                  type="text"
                  value={fluxTexts.moldmakerSubtitle}
                  onChange={(e) => handleUpdateFluxText('moldmakerSubtitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">TIER 1 Usine Injection</label>
                <input
                  type="text"
                  value={fluxTexts.tier1Title}
                  onChange={(e) => handleUpdateFluxText('tier1Title', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.tier1Subtitle}
                  onChange={(e) => handleUpdateFluxText('tier1Subtitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
                <input
                  type="text"
                  value={fluxTexts.tier1Clients}
                  onChange={(e) => handleUpdateFluxText('tier1Clients', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Transport CN→EU &amp; Tag</label>
                <input
                  type="text"
                  value={fluxTexts.cnTransportTitle}
                  onChange={(e) => handleUpdateFluxText('cnTransportTitle', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.cnTransportImpactTag}
                  onChange={(e) => handleUpdateFluxText('cnTransportImpactTag', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Transport Route EU</label>
                <input
                  type="text"
                  value={fluxTexts.euTransportTitle}
                  onChange={(e) => handleUpdateFluxText('euTransportTitle', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold"
                />
                <input
                  type="text"
                  value={fluxTexts.euTransportSubtitle}
                  onChange={(e) => handleUpdateFluxText('euTransportSubtitle', e.target.value)}
                  className="w-full mt-1 px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Flèche HotRunner ↔ Mouliste</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="text"
                    value={fluxTexts.arrowExpeLine1}
                    onChange={(e) => handleUpdateFluxText('arrowExpeLine1', e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                  />
                  <input
                    type="text"
                    value={fluxTexts.arrowExpeLine2}
                    onChange={(e) => handleUpdateFluxText('arrowExpeLine2', e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                  />
                </div>
                <label className="block font-bold text-slate-700 mt-1 mb-0.5">Flèche Mouliste ↔ TIER 1</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="text"
                    value={fluxTexts.arrowSavLine1}
                    onChange={(e) => handleUpdateFluxText('arrowSavLine1', e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                  />
                  <input
                    type="text"
                    value={fluxTexts.arrowSavLine2}
                    onChange={(e) => handleUpdateFluxText('arrowSavLine2', e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-0.5">Légende flux bilatéraux</label>
                <textarea
                  rows={3}
                  value={fluxTexts.bilateralLegend}
                  onChange={(e) => handleUpdateFluxText('bilateralLegend', e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Crisp Vector Isometric Supply Chain Illustration */}
        <div className="border border-slate-200 rounded-xl bg-gradient-to-b from-slate-50/80 to-white p-2 sm:p-3 overflow-x-auto">
          <svg
            viewBox="0 0 1380 524"
            className="min-w-[1100px] w-full h-auto select-none"
            role="img"
            aria-label="Dessin isométrique du flux global HotRunner : Fournisseurs Chinois et Européens, Transport, HotRunner, Mouliste et Usine Plastique Injection TIER 1"
          >
            <defs>
              <linearGradient id="isoTopPhysical" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id="isoBottomInfo" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#E0F2FE" />
              </linearGradient>
              <linearGradient id="isoFloorPad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F1F5F9" />
                <stop offset="100%" stopColor="#E2E8F0" />
              </linearGradient>
              <filter id="isoShadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.12" />
              </filter>
            </defs>

            {/* TOP GIANT YELLOW ARROW: FLUX PHYSIQUES -> (Auto-wrapping inside arrow) */}
            <g>
              <path
                d="M 24 14 L 1285 14 L 1285 4 L 1352 32 L 1285 60 L 1285 50 L 24 50 Z"
                fill="url(#isoTopPhysical)"
                stroke="#CA8A04"
                strokeWidth="1.8"
              />
              <foreignObject x="36" y="15" width="1240" height="34">
                <div className="w-full h-full flex items-center justify-center text-center text-[12.5px] font-extrabold text-[#713F12] tracking-wide leading-tight px-2">
                  {fluxTexts.topPhysicalArrow}
                </div>
              </foreignObject>
            </g>

            {/* BRANCHE HAUTE GAUCHE: FOURNISSEURS CHINOIS (APPRO ~2 J) */}
            <g onClick={() => onNavigateHubTab('logistics')} className="cursor-pointer">
              <polygon points="36,164 118,130 200,164 118,198" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.3" />
              <g filter="url(#isoShadow)">
                <polygon points="74,138 120,117 164,136 118,157" fill="#FDE68A" stroke="#D97706" strokeWidth="1" />
                <polygon points="74,138 118,157 118,184 74,165" fill="#F59E0B" />
                <polygon points="118,157 164,136 164,163 118,184" fill="#B45309" />
                <polygon points="84,156 106,166 106,178 84,168" fill="#78350F" />
              </g>
              <text x="118" y="216" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400E">
                {fluxTexts.cnSupplierTitle}
              </text>
              <text x="118" y="230" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                {fluxTexts.cnSupplierSubtitle}
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.suppliers_cn.status);
                return (
                  <g>
                    <rect x="44" y="74" width="148" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="118" y="90" textAnchor="middle" fontSize="10" fontWeight="800" fill={c.text}>
                      Appro {enterpriseInput.chinaSupplierLeadDays} j · Charge {nodeLoadById.suppliers_cn.loadPct}%
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* ARROW CN SUPPLIERS -> TRANSPORT CN */}
            <path
              d="M 206 161 L 222 151 L 222 157 L 242 157 L 242 151 L 258 161 L 242 171 L 242 165 L 222 165 L 222 171 Z"
              fill="#F97316"
              stroke="#9A3412"
              strokeWidth="1"
            />

            {/* NOEUD TRANSPORT CHINE -> EUROPE (POIDS MAJEUR DÉLAI & COÛT) */}
            <g onClick={() => onNavigateHubTab('logistics')} className="cursor-pointer">
              <polygon points="264,164 358,126 452,164 358,202" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1.4" />
              <g filter="url(#isoShadow)">
                <polygon points="300,158 364,132 418,154 354,180" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1" />
                <polygon points="300,158 354,180 354,192 300,170" fill="#075985" />
                <polygon points="354,180 418,154 418,166 354,192" fill="#0C4A6E" />
                <rect x="328" y="138" width="18" height="10" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.7" />
                <rect x="348" y="134" width="18" height="10" fill="#EA580C" stroke="#7C2D12" strokeWidth="0.7" />
                <rect x="340" y="148" width="18" height="10" fill="#059669" stroke="#064E3B" strokeWidth="0.7" />
                <rect x="360" y="144" width="18" height="10" fill="#EAB308" stroke="#713F12" strokeWidth="0.7" />
                <polygon points="378,122 404,114 396,126 412,132 382,130" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.8" />
              </g>
              <text x="358" y="216" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0369A1">
                {fluxTexts.cnTransportTitle}
              </text>
              <text x="358" y="230" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                Mer {enterpriseResult.chinaTransitDays}j / Air · {enterpriseResult.transportCostPerSystemEur} €/sys ({fluxTexts.cnTransportImpactTag})
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.transport_cn.status);
                return (
                  <g>
                    <rect x="276" y="74" width="164" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="358" y="90" textAnchor="middle" fontSize="10" fontWeight="800" fill={c.text}>
                      Transit {enterpriseResult.chinaTransitDays} j · {nodeLoadById.transport_cn.loadPct}% · {c.badge}
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* BRANCHE BASSE GAUCHE: FOURNISSEURS EUROPÉENS / FRANCE (APPRO 2 À 6 MOIS) */}
            <g onClick={() => onNavigateHubTab('logistics')} className="cursor-pointer">
              <polygon points="36,344 128,304 220,344 128,384" fill="url(#isoFloorPad)" stroke="#6366F1" strokeWidth="1.3" />
              <g filter="url(#isoShadow)">
                <polygon points="150,256 160,252 160,304 150,308" fill="#475569" />
                <polygon points="160,252 168,256 168,308 160,304" fill="#334155" />
                <polygon points="174,264 184,260 184,310 174,314" fill="#475569" />
                <polygon points="184,260 192,264 192,314 184,310" fill="#334155" />
                <polygon points="68,320 128,292 184,316 124,344" fill="#6366F1" stroke="#4338CA" strokeWidth="1" />
                <polygon points="68,320 124,344 124,370 68,346" fill="#4F46E5" />
                <polygon points="124,344 184,316 184,342 124,370" fill="#3730A3" />
              </g>
              <text x="128" y="400" textAnchor="middle" fontSize="12" fontWeight="800" fill="#312E81">
                {fluxTexts.euSupplierTitle}
              </text>
              <text x="128" y="414" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                {fluxTexts.euSupplierSubtitle}
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.suppliers_eu.status);
                return (
                  <g>
                    <rect x="34" y="256" width="188" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="128" y="272" textAnchor="middle" fontSize="10" fontWeight="800" fill={c.text}>
                      Appro {enterpriseInput.europeSupplierLeadMonths.toFixed(1)} mois (2–6 m) · {c.badge}
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* TRANSPORT ROUTE EUROPE -> HOTRUNNER */}
            <g>
              <polygon points="274,344 358,310 442,344 358,378" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.1" />
              <polygon points="318,338 366,316 382,323 334,345" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
              <polygon points="318,338 334,345 334,358 318,351" fill="#CBD5E1" />
              <polygon points="334,345 382,323 382,336 334,358" fill="#94A3B8" />
              <polygon points="370,324 386,331 386,343 370,336" fill="#2563EB" />
              <text x="358" y="396" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1E293B">
                {fluxTexts.euTransportTitle}
              </text>
              <text x="358" y="410" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                {fluxTexts.euTransportSubtitle}
              </text>
            </g>
            <path
              d="M 224 344 L 238 334 L 238 340 L 256 340 L 256 334 L 270 344 L 256 354 L 256 348 L 238 348 L 238 354 Z"
              fill="#F97316"
              stroke="#9A3412"
              strokeWidth="1"
            />

            {/* CONVERGENCE ARROWS INTO HOTRUNNER CENTER (CLEAN NON-OVERLAPPING LABELS) */}
            <path
              d="M 462 168 L 542 228 L 535 235 L 556 238 L 549 218 L 544 224 L 466 164 Z"
              fill="#F97316"
              stroke="#9A3412"
              strokeWidth="0.9"
            />
            <path
              d="M 454 342 L 542 286 L 547 292 L 555 273 L 534 275 L 539 281 L 450 336 Z"
              fill="#F97316"
              stroke="#9A3412"
              strokeWidth="0.9"
            />
            <rect x="468" y="148" width="84" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.94" stroke="#0284C7" strokeWidth="0.8" />
            <text x="510" y="160" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#0369A1">
              Flux CN ({enterpriseInput.chinaSharePct}%)
            </text>
            <rect x="468" y="340" width="84" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.94" stroke="#4338CA" strokeWidth="0.8" />
            <text x="510" y="352" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#3730A3">
              Flux EU ({100 - enterpriseInput.chinaSharePct}%)
            </text>

            {/* CENTER HERO: ENTREPRISE HOTRUNNER (BE FR/CN + SUZHOU + LANCEMENT FR/PT) */}
            <g onClick={() => onNavigateHubTab('board')} className="cursor-pointer">
              <polygon
                points="558,258 672,200 786,258 672,318"
                fill="#EFF6FF"
                stroke="#2563EB"
                strokeWidth="1.7"
              />
              <g filter="url(#isoShadow)">
                <polygon points="610,188 672,157 734,188 672,219" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
                <polygon points="610,188 672,219 672,265 610,234" fill="#0F766E" />
                <polygon points="672,219 734,188 734,234 672,265" fill="#0B192C" />
                <line x1="610" y1="203" x2="672" y2="234" stroke="#5EEAD4" strokeWidth="1.5" />
                <line x1="672" y1="234" x2="734" y2="203" stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="610" y1="218" x2="672" y2="249" stroke="#5EEAD4" strokeWidth="1.5" />
                <line x1="672" y1="249" x2="734" y2="218" stroke="#38BDF8" strokeWidth="1.5" />
                <polygon points="596,231 628,247 628,265 596,249" fill="#F97316" />
                <polygon points="628,247 644,239 644,257 628,265" fill="#EA580C" />
                <polygon points="654,275 714,245 728,252 668,282" fill="#FFFFFF" stroke="#334155" strokeWidth="1" />
                <polygon points="654,275 668,282 668,298 654,291" fill="#E2E8F0" />
                <polygon points="668,282 728,252 728,268 668,298" fill="#CBD5E1" />
                <polygon points="716,249 732,257 732,271 716,263" fill="#DC2626" />
              </g>
              <text x="672" y="352" textAnchor="middle" fontSize="14" fontWeight="900" fill="#DC2626">
                {fluxTexts.centerTitle}
              </text>
              <text x="672" y="369" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E293B">
                {enterpriseResult.pointsCdeMonth} pts/m · BE FR/CN {enterpriseResult.beLoadPct}% · Suzhou {enterpriseResult.suzhouLoadPct}% · FR/PT {enterpriseResult.europeAssemblyLoadPct}%
              </text>
              {(() => {
                const cBe = statusColors(nodeLoadById.be.status);
                const cSz = statusColors(nodeLoadById.suzhou.status);
                const cEu = statusColors(nodeLoadById.europe_shop.status);
                return (
                  <g>
                    <rect x="550" y="76" width="84" height="24" rx="5" fill={cBe.bg} stroke={cBe.stroke} strokeWidth="1.3" />
                    <text x="592" y="92" textAnchor="middle" fontSize="10" fontWeight="800" fill={cBe.text}>
                      BE {nodeLoadById.be.loadPct}%
                    </text>
                    <rect x="639" y="76" width="86" height="24" rx="5" fill={cSz.bg} stroke={cSz.stroke} strokeWidth="1.3" />
                    <text x="682" y="92" textAnchor="middle" fontSize="10" fontWeight="800" fill={cSz.text}>
                      Suzhou {nodeLoadById.suzhou.loadPct}%
                    </text>
                    <rect x="730" y="76" width="82" height="24" rx="5" fill={cEu.bg} stroke={cEu.stroke} strokeWidth="1.3" />
                    <text x="771" y="92" textAnchor="middle" fontSize="10" fontWeight="800" fill={cEu.text}>
                      FR/PT {nodeLoadById.europe_shop.loadPct}%
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* BIDIRECTIONAL ARROW HOTRUNNER <-> MOULISTE */}
            <g>
              <path
                d="M 796 258 L 814 244 L 814 253 L 838 253 L 838 244 L 856 258 L 838 272 L 838 263 L 814 263 L 814 272 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="826" y="226" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                {fluxTexts.arrowExpeLine1}
              </text>
              <text x="826" y="236" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                {fluxTexts.arrowExpeLine2}
              </text>
            </g>

            {/* MOULISTE (FR / IT / PT) */}
            <g onClick={() => onNavigateHubTab('milestones')} className="cursor-pointer">
              <polygon points="866,258 954,214 1042,258 954,302" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
              <g filter="url(#isoShadow)">
                <polygon points="910,200 966,172 1018,198 962,226" fill="#93C5FD" stroke="#2563EB" strokeWidth="1" />
                <polygon points="910,200 962,226 962,264 910,238" fill="#3B82F6" />
                <polygon points="962,226 1018,198 1018,236 962,264" fill="#1D4ED8" />
                <polygon points="922,206 950,220 950,231 922,217" fill="#DC2626" />
                <text x="936" y="221" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFFFFF">
                  MOULE
                </text>
                <rect x="896" y="260" width="16" height="9" rx="2" fill="#0F766E" />
                <rect x="918" y="270" width="16" height="9" rx="2" fill="#EAB308" />
              </g>
              <text x="954" y="352" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                {fluxTexts.moldmakerTitle}
              </text>
              <text x="954" y="368" textAnchor="middle" fontSize="10.2" fontWeight="600" fill="#475569">
                {fluxTexts.moldmakerSubtitle}
              </text>
              <text x="954" y="382" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B45309">
                Moy. indices client : {enterpriseInput.avgClientIndices.toFixed(1)} ind.
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.logistics.status);
                return (
                  <g>
                    <rect x="884" y="76" width="140" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="954" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c.text}>
                      Cycle {enterpriseResult.avgEndToEndDays} j · {c.badge}
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* BIDIRECTIONAL ARROW MOULISTE <-> TIER 1 */}
            <g>
              <path
                d="M 1050 258 L 1068 244 L 1068 253 L 1094 253 L 1094 244 L 1112 258 L 1094 272 L 1094 263 L 1068 263 L 1068 272 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="1081" y="226" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                {fluxTexts.arrowSavLine1}
              </text>
              <text x="1081" y="236" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                {fluxTexts.arrowSavLine2}
              </text>
            </g>

            {/* FAR RIGHT: TIER 1 / ÉQUIPEMENTIER RANG 1 — USINE D'INJECTION PLASTIQUE */}
            <g onClick={() => onNavigateHubTab('kpis')} className="cursor-pointer">
              <polygon points="1120,258 1234,204 1348,258 1234,312" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
              <g filter="url(#isoShadow)">
                <rect x="1152" y="158" width="16" height="58" rx="4" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
                <ellipse cx="1160" cy="158" rx="8" ry="3.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
                <rect x="1174" y="150" width="16" height="62" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
                <ellipse cx="1182" cy="150" rx="8" ry="3.5" fill="#E2E8F0" stroke="#475569" strokeWidth="0.9" />

                <polygon points="1168,208 1234,176 1306,210 1240,242" fill="#6EE7B7" stroke="#047857" strokeWidth="1.1" />
                <polygon points="1188,198 1218,184 1218,172 1188,186" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
                <polygon points="1220,214 1250,200 1250,188 1220,202" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
                <polygon points="1168,208 1240,242 1240,278 1168,244" fill="#10B981" />
                <polygon points="1240,242 1306,210 1306,246 1240,278" fill="#047857" />
                <polygon points="1176,230 1192,238 1192,254 1176,246" fill="#064E3B" />
                <polygon points="1198,240 1214,248 1214,264 1198,256" fill="#064E3B" />
                <polygon points="1220,250 1234,257 1234,273 1220,266" fill="#064E3B" />
                <polygon points="1252,242 1272,232 1272,246 1252,256" fill="#D1FAE5" />
                <polygon points="1280,228 1298,219 1298,233 1280,242" fill="#D1FAE5" />
                <polygon points="1246,274 1286,254 1298,260 1258,280" fill="#FFFFFF" stroke="#334155" strokeWidth="0.9" />
                <polygon points="1246,274 1258,280 1258,290 1246,284" fill="#CBD5E1" />
                <polygon points="1288,256 1302,262 1302,272 1288,266" fill="#0284C7" />
              </g>

              <text x="1234" y="352" textAnchor="middle" fontSize="13" fontWeight="900" fill="#065F46">
                {fluxTexts.tier1Title}
              </text>
              <text x="1234" y="369" textAnchor="middle" fontSize="10.2" fontWeight="700" fill="#334155">
                {fluxTexts.tier1Subtitle}
              </text>
              <text x="1234" y="382" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748B">
                {fluxTexts.tier1Clients}
              </text>

              <g>
                <rect
                  x="1162"
                  y="76"
                  width="144"
                  height="24"
                  rx="5"
                  fill={enterpriseResult.projectedOtdPct >= 90 ? '#DCFCE7' : '#FEF3C7'}
                  stroke={enterpriseResult.projectedOtdPct >= 90 ? '#059669' : '#D97706'}
                  strokeWidth="1.4"
                />
                <text
                  x="1234"
                  y="92"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="800"
                  fill={enterpriseResult.projectedOtdPct >= 90 ? '#065F46' : '#92400E'}
                >
                  OTD {enterpriseResult.projectedOtdPct}% · FNC {enterpriseResult.fncRiskPct}%
                </text>
              </g>
            </g>

            {/* LEGEND FOR ORANGE DOUBLE ARROW */}
            <g>
              <path
                d="M 415 438 L 427 430 L 427 435 L 453 435 L 453 430 L 465 438 L 453 446 L 453 441 L 427 441 L 427 446 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1"
              />
              <text x="475" y="442" fontSize="11" fontWeight="700" fill="#334155">
                {fluxTexts.bilateralLegend}
              </text>
            </g>

            {/* BOTTOM GIANT SKY-BLUE ARROW: <- FLUX D'INFORMATIONS (Auto-wrapping inside arrow) */}
            <g>
              <path
                d="M 1352 464 L 90 464 L 90 452 L 24 482 L 90 512 L 90 500 L 1352 500 Z"
                fill="url(#isoBottomInfo)"
                stroke="#0284C7"
                strokeWidth="1.8"
              />
              <foreignObject x="96" y="465" width="1244" height="34">
                <div className="w-full h-full flex items-center justify-center text-center text-[12.5px] font-extrabold text-[#0C4A6E] tracking-wide leading-tight px-2">
                  {fluxTexts.bottomInfoArrow}
                </div>
              </foreignObject>
            </g>
          </svg>
        </div>
      </section>

      {/* SECTION B: CARTOGRAPHIE OPÉRATIONNELLE R-PROJECT & BOUCLES DE VALIDATION */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex-1">
            {editPhrasesMode ? (
              <input
                type="text"
                value={fluxTexts.section3Title}
                onChange={(e) => handleUpdateFluxText('section3Title', e.target.value)}
                className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-indigo-400 rounded-md"
              />
            ) : (
              <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-700" />
                <span>{fluxTexts.section3Title}</span>
              </h3>
            )}
            <p className="text-xs text-slate-600 mt-0.5">
              Les pastilles sur chaque bloc reflètent en temps réel l’avancement de l’affaire connectée ({connectedProject?.refCode}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tous les flux' },
                { id: 'europe', label: '100% Europe' },
                { id: 'china_suzhou', label: 'Chine Suzhou → FR / IT / PT' },
                { id: 'mixed', label: 'Mixte Chine + EU' },
              ] as const
            ).map((sc) => {
              const active = activeScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScenario(sc.id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Swimlane SVG */}
        <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/40 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="min-w-[1160px] w-full h-auto select-none"
            role="img"
            aria-label="Schéma opérationnel R-Project avec boucles de validation BE, Prénomenclature, Lancement France et Montage Suzhou"
          >
            <defs>
              {DEFAULT_FLUX_EDGES.map((edge) => (
                <marker
                  key={`m-${edge.id}`}
                  id={`arrow-${edge.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill={`#${edge.colorHex}`} />
                </marker>
              ))}
              {DEFAULT_FLUX_EDGES.filter((e) => e.bidirectional).map((edge) => (
                <marker
                  key={`ms-${edge.id}`}
                  id={`arrow-start-${edge.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="1"
                  refY="4"
                  orient="auto"
                >
                  <path d="M7,1 L0,4 L7,7 Z" fill={`#${edge.colorHex}`} />
                </marker>
              ))}
            </defs>

            {STAGE_HEADERS.map((lbl, idx) => {
              const cx = canvasX + idx * colStep;
              return (
                <g key={lbl}>
                  <rect x={cx} y={8} width={colW} height={24} rx={6} fill="#E2E8F0" />
                  <text
                    x={cx + colW / 2}
                    y={24}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#1E293B"
                  >
                    {lbl}
                  </text>
                </g>
              );
            })}

            {FLUX_LANES.map((lane, idx) => {
              const ly = laneTops[idx];
              const lh = laneHeights[idx] ?? 108;
              return (
                <g key={lane.id}>
                  <rect
                    x={canvasX - 8}
                    y={ly}
                    width={svgW - canvasX}
                    height={lh}
                    rx={8}
                    fill={`#${lane.bgHex}`}
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                  <rect
                    x={laneLabelX}
                    y={ly}
                    width={laneLabelW}
                    height={lh}
                    rx={8}
                    fill={`#${lane.accentHex}`}
                  />
                  <text
                    x={laneLabelX + laneLabelW / 2}
                    y={ly + lh / 2 - 5}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {lane.label}
                  </text>
                  <text
                    x={laneLabelX + laneLabelW / 2}
                    y={ly + lh / 2 + 12}
                    textAnchor="middle"
                    fontSize="9.2"
                    fontWeight="500"
                    fill="#E2E8F0"
                  >
                    {lane.sublabel}
                  </text>
                </g>
              );
            })}

            {DEFAULT_FLUX_EDGES.map((edge) => {
              const fromRect = nodeRects[edge.from];
              const toRect = nodeRects[edge.to];
              if (!fromRect || !toRect) return null;

              const isActive =
                activeScenario === 'all' || edge.scenarios.includes(activeScenario);
              const sameCol = Math.abs(fromRect.x - toRect.x) < 4;

              let dPath = '';
              let labelX = 0;
              let labelY = 0;

              if (sameCol) {
                const x1 = fromRect.x + fromRect.w / 2;
                const y1 = fromRect.y + fromRect.h;
                const x2 = toRect.x + toRect.w / 2;
                const y2 = toRect.y;
                dPath = `M ${x1} ${y1} L ${x2} ${y2}`;
                labelX = (x1 + x2) / 2;
                labelY = (y1 + y2) / 2;
              } else {
                const x1 = fromRect.x + fromRect.w;
                const y1 = fromRect.y + fromRect.h / 2;
                const x2 = toRect.x;
                const y2 = toRect.y + toRect.h / 2;
                const mx = (x1 + x2) / 2;
                dPath = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                labelX = mx;
                labelY = (y1 + y2) / 2;
              }

              return (
                <g key={edge.id} opacity={isActive ? 1 : 0.16}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke={`#${edge.colorHex}`}
                    strokeWidth={edge.isValidationLoop ? 2.4 : isActive ? 2 : 1.2}
                    strokeDasharray={edge.dashed ? '5,4' : undefined}
                    markerEnd={`url(#arrow-${edge.id})`}
                    markerStart={
                      edge.bidirectional ? `url(#arrow-start-${edge.id})` : undefined
                    }
                  />
                  {edge.label && (
                    <g>
                      <rect
                        x={labelX - 30}
                        y={labelY - 8}
                        width={60}
                        height={15}
                        rx={3}
                        fill="#FFFFFF"
                        fillOpacity="0.95"
                        stroke={`#${edge.colorHex}`}
                        strokeOpacity="0.45"
                        strokeWidth="0.8"
                      />
                      <text
                        x={labelX}
                        y={labelY + 3}
                        textAnchor="middle"
                        fontSize="8.1"
                        fontWeight="700"
                        fill={`#${edge.colorHex}`}
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {nodes.map((node) => {
              const rect = nodeRects[node.id];
              if (!rect) return null;
              const isActive =
                activeScenario === 'all' || node.scenarios.includes(activeScenario);
              const isSelected = selectedNode?.id === node.id;
              const liveBadge = getNodeLiveBadge(node.id, connectedProject, opsState);

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                  opacity={isActive ? 1 : 0.25}
                >
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.w}
                    height={rect.h}
                    rx={7}
                    fill={`#${node.fillHex}`}
                    stroke={isSelected ? '#0B192C' : `#${node.borderHex}`}
                    strokeWidth={isSelected ? 2.8 : 1.5}
                  />
                  <foreignObject
                    x={rect.x + 4}
                    y={rect.y + 3}
                    width={rect.w - 8}
                    height={rect.h - 6}
                  >
                    <div className="w-full h-full flex flex-col items-center justify-center text-center leading-tight px-0.5">
                      <div className="text-[10px] font-extrabold text-slate-950 line-clamp-2">
                        {node.title}
                      </div>
                      <div
                        className="text-[8.3px] font-bold mt-0.5 truncate max-w-full"
                        style={{ color: `#${node.borderHex}` }}
                      >
                        {node.actor}
                      </div>
                      {liveBadge ? (
                        <div
                          className={`text-[7.8px] font-mono font-bold mt-0.5 truncate max-w-full ${
                            liveBadge.tone === 'ok'
                              ? 'text-emerald-800'
                              : liveBadge.tone === 'warn'
                              ? 'text-amber-800'
                              : 'text-slate-600'
                          }`}
                        >
                          ● {liveBadge.text} · {node.durationHint}
                        </div>
                      ) : (
                        <div className="text-[8px] text-slate-600 truncate max-w-full">
                          {node.durationHint}
                        </div>
                      )}
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Validation Loops B1..B5 Strip */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
              Boucles de Validation &amp; Points de Contrôle BE / Supply Chain (B1 → B5)
            </h4>
            <span className="text-[11px] text-slate-500">
              Cliquez sur une boucle pour voir son impact temps BE &amp; parade R-Project
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            {validationLoops.map((lp) => {
              const active = selectedLoop.id === lp.id;
              return (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => setSelectedLoopId(lp.id)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-50 border-amber-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-amber-900">{lp.code}</span>
                    <span className="font-mono text-[11px] text-red-700">
                      +{lp.studyTimeImpactHours}h / +{lp.calendarDaysImpact}j
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-950 mt-1 leading-snug">
                    {lp.title}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">
                    {lp.fromActor} ↔ {lp.toActor}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3 text-xs">
            {editPhrasesMode && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pb-2.5 border-b border-amber-200">
                <div className="md:col-span-4">
                  <label className="block font-bold text-amber-950 mb-0.5">
                    Titre de la boucle ({selectedLoop.code})
                  </label>
                  <input
                    type="text"
                    value={selectedLoop.title}
                    onChange={(e) => handleUpdateSelectedLoop({ title: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-amber-300 rounded font-bold text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-0.5">Acteur amont</label>
                  <input
                    type="text"
                    value={selectedLoop.fromActor}
                    onChange={(e) => handleUpdateSelectedLoop({ fromActor: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-0.5">Acteur aval</label>
                  <input
                    type="text"
                    value={selectedLoop.toActor}
                    onChange={(e) => handleUpdateSelectedLoop({ toActor: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-red-800 mb-0.5">+ h BE</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    value={selectedLoop.studyTimeImpactHours}
                    onChange={(e) =>
                      handleUpdateSelectedLoop({
                        studyTimeImpactHours: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2 py-1 bg-white border border-red-300 rounded font-mono text-red-800"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-red-800 mb-0.5">+ j cal.</label>
                  <input
                    type="number"
                    step={1}
                    min={0}
                    value={selectedLoop.calendarDaysImpact}
                    onChange={(e) =>
                      handleUpdateSelectedLoop({
                        calendarDaysImpact: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2 py-1 bg-white border border-red-300 rounded font-mono text-red-800"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <span className="font-bold text-amber-950 block">Déclencheur R-Project ({selectedLoop.code}) :</span>
                {editPhrasesMode ? (
                  <input
                    type="text"
                    value={selectedLoop.rProjectTrigger}
                    onChange={(e) => handleUpdateSelectedLoop({ rProjectTrigger: e.target.value })}
                    className="w-full mt-1 px-2 py-1 bg-white border border-amber-300 rounded font-mono text-slate-900"
                  />
                ) : (
                  <span className="font-mono text-slate-800">{selectedLoop.rProjectTrigger}</span>
                )}
              </div>
              <div>
                <span className="font-bold text-red-800 block">Risque de blocage :</span>
                {editPhrasesMode ? (
                  <input
                    type="text"
                    value={selectedLoop.blockingRisk}
                    onChange={(e) => handleUpdateSelectedLoop({ blockingRisk: e.target.value })}
                    className="w-full mt-1 px-2 py-1 bg-white border border-red-300 rounded text-slate-900"
                  />
                ) : (
                  <span className="text-slate-800">{selectedLoop.blockingRisk}</span>
                )}
              </div>
              <div>
                <span className="font-bold text-emerald-900 block">Parade experte :</span>
                {editPhrasesMode ? (
                  <input
                    type="text"
                    value={selectedLoop.mitigation}
                    onChange={(e) => handleUpdateSelectedLoop({ mitigation: e.target.value })}
                    className="w-full mt-1 px-2 py-1 bg-white border border-emerald-300 rounded text-slate-900 font-medium"
                  />
                ) : (
                  <span className="text-slate-900 font-medium">{selectedLoop.mitigation}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: CROISEMENT TEMPS D'ÉTUDE BE × BOUCLES VALIDATION × CHEMIN CRITIQUE */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex-1 space-y-1">
            {editPhrasesMode ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={fluxTexts.section4Title}
                  onChange={(e) => handleUpdateFluxText('section4Title', e.target.value)}
                  className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-sky-400 rounded-md"
                />
                <input
                  type="text"
                  value={fluxTexts.section4Subtitle}
                  onChange={(e) => handleUpdateFluxText('section4Subtitle', e.target.value)}
                  className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
                />
              </div>
            ) : (
              <>
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-700" />
                  <span>{fluxTexts.section4Title}</span>
                </h3>
                <p className="text-xs text-slate-600">{fluxTexts.section4Subtitle}</p>
              </>
            )}
          </div>
          <span className="text-xs font-mono font-bold text-sky-800 shrink-0">
            Synchronisé sur {studyInput.nozzleCount} pts · {studyInput.diClass}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Simulator Controls (4 cols) */}
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-slate-800">Nombre de points (buses)</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={64}
                    step={1}
                    value={studyInput.nozzleCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setStudyInput((prev) => ({
                          ...prev,
                          nozzleCount: Math.max(1, Math.min(64, val)),
                        }));
                      }
                    }}
                    className="w-14 px-1.5 py-0.5 text-right font-mono font-extrabold text-sky-900 bg-white border border-sky-300 rounded tabular-nums"
                  />
                  <span className="font-mono font-extrabold text-sky-800">pts</span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={32}
                value={Math.min(32, studyInput.nozzleCount)}
                onChange={(e) =>
                  setStudyInput((prev) => ({ ...prev, nozzleCount: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Classe DI</label>
                <select
                  value={studyInput.diClass}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      diClass: e.target.value as DiClassId,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="CL1">CL1 Standard</option>
                  <option value="CL2">CL2 Multi-zones</option>
                  <option value="CL3">CL3 Complexe / VG</option>
                  <option value="BIMAT">Bimatière / Dilat.</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tri Responsable BE</label>
                <select
                  value={studyInput.beOffice}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      beOffice: e.target.value as BeOfficeId,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="BE_FR">BE France</option>
                  <option value="BE_CN">BE Chine</option>
                  <option value="BE_MIX">Mixte BE FR + CN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Boucles allers-retours Client (Indices)
              </label>
              <div className="grid grid-cols-4 gap-1">
                {[0, 1, 2, 3].map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() =>
                      setStudyInput((prev) => ({ ...prev, clientIterations: it }))
                    }
                    className={`py-1.5 font-mono font-bold rounded border cursor-pointer ${
                      studyInput.clientIterations === it
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {it === 0 ? 'Ind 0' : it === 1 ? 'Ind A' : it === 2 ? 'Ind B' : 'Ind C'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Route Lancement</label>
                <select
                  value={studyInput.scenario}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      scenario: e.target.value as Exclude<FluxScenarioId, 'all'>,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="europe">100% Europe</option>
                  <option value="china_suzhou">Montage Suzhou</option>
                  <option value="mixed">Mixte Chine + EU</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Destination Client</label>
                <select
                  value={studyInput.destination}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      destination: e.target.value as ClientDestinationId,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="France">France</option>
                  <option value="Italie">Italie</option>
                  <option value="Portugal">Portugal</option>
                  <option value="Chine / Asie">Chine / Asie</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-violet-50 border border-violet-200 cursor-pointer">
              <div>
                <span className="font-bold text-violet-950 block">
                  Prénomenclature anticipée (dès Ind A)
                </span>
                <span className="text-[11px] text-violet-800">
                  Lance les achats fournisseurs en parallèle des retours client
                </span>
              </div>
              <input
                type="checkbox"
                checked={studyInput.earlyPreBom}
                onChange={(e) =>
                  setStudyInput((prev) => ({ ...prev, earlyPreBom: e.target.checked }))
                }
                className="w-4 h-4 accent-violet-700"
              />
            </label>
          </div>

          {/* Right: Live Engineering Hours, Critical Path & Cross-Matrix (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[11px] font-semibold text-indigo-900">Temps d’étude BE total</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-indigo-950 mt-0.5">
                  {studyResult.totalBeHours.toFixed(1)} h
                </div>
                <div className="text-[11px] text-indigo-800 font-mono">
                  {studyResult.beEngineerWeekLoadPct}% d’1 semaine (39h)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-semibold text-amber-900">Surcoût Boucles Client</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-amber-950 mt-0.5">
                  +{studyResult.iterationReworkHours.toFixed(1)} h
                </div>
                <div className="text-[11px] text-amber-800 font-mono">
                  +{studyResult.clientWaitDays} j d’attente retour
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200">
                <div className="text-[11px] font-semibold text-violet-900">Gain Prénomenclature</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-violet-950 mt-0.5">
                  -{studyResult.earlyPreBomOverlapDaysSaved} j
                </div>
                <div className="text-[11px] text-violet-800">
                  {studyInput.earlyPreBom ? 'Recouvrement actif' : 'Mode séquentiel'}
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border ${
                  studyResult.otdStatus === 'optimal'
                    ? 'bg-emerald-50 border-emerald-300'
                    : studyResult.otdStatus === 'vigilance'
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-red-50 border-red-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-800">Chemin Critique Global</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                  {studyResult.totalLeadTimeDays} j
                </div>
                <div className="text-[11px] font-mono text-slate-700">
                  ≈ {(studyResult.totalLeadTimeDays / 5).toFixed(1)} sem. ({studyInput.destination})
                </div>
              </div>
            </div>

            {/* Visual Critical Path Gantt Bar */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-slate-900">
                  Décomposition Chemin Critique Bout-en-Bout ({studyResult.totalLeadTimeDays} jours ouvrés)
                </span>
                <span
                  className={`font-bold flex items-center gap-1 ${
                    studyResult.otdStatus === 'optimal'
                      ? 'text-emerald-700'
                      : studyResult.otdStatus === 'vigilance'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {studyResult.otdStatus !== 'optimal' && (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  )}
                  {studyResult.otdComment}
                </span>
              </div>

              <div className="h-7 rounded-lg overflow-hidden flex border border-slate-300 bg-white">
                {studyResult.criticalPathBreakdown.map((seg) => {
                  const pct = (seg.days / Math.max(1, studyResult.totalLeadTimeDays)) * 100;
                  return (
                    <div
                      key={seg.step}
                      title={`${seg.step} : ${seg.days} j (${seg.owner})`}
                      className="h-full flex items-center justify-center text-[10px] font-mono font-bold text-white px-1 truncate border-r border-white/30"
                      style={{ width: `${pct}%`, backgroundColor: seg.colorHex }}
                    >
                      {seg.days}j
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                {studyResult.criticalPathBreakdown.map((seg) => (
                  <div key={seg.step} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.colorHex }}
                    />
                    <span className="font-semibold text-slate-800 truncate">{seg.step}</span>
                    <span className="font-mono font-bold text-slate-950 ml-auto">
                      {seg.days}j
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cross Matrix: Nb Points × Client Validation Indices */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900">
                  Matrice Croisée : Temps d’Étude BE (h) &amp; Délai Total (j) selon Nb Points × Indice Client
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Classe {studyInput.diClass} · {studyInput.beOffice}
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                      <th className="py-2 px-2.5 font-bold">Boucle Validation</th>
                      {pointMatrixCols.map((pts) => (
                        <th key={pts} className="py-2 px-2.5 font-bold text-right font-mono">
                          {pts} pts
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[0, 1, 2, 3].map((iter) => {
                      const label =
                        iter === 0
                          ? 'Ind 0 (direct)'
                          : iter === 1
                          ? 'Ind A (1 retour)'
                          : iter === 2
                          ? 'Ind B (2 retours)'
                          : 'Ind C (3 retours)';
                      return (
                        <tr key={iter} className="hover:bg-slate-50">
                          <td className="py-2 px-2.5 font-bold text-slate-900">{label}</td>
                          {pointMatrixCols.map((pts) => {
                            const cell = computeStudyCrossAnalysis({
                              ...studyInput,
                              nozzleCount: pts,
                              clientIterations: iter,
                            });
                            const isCurrent =
                              studyInput.clientIterations === iter &&
                              Math.abs(studyInput.nozzleCount - pts) <=
                                (pts <= 4 ? 1 : pts <= 8 ? 2 : 4);
                            return (
                              <td
                                key={pts}
                                className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                                  isCurrent
                                    ? 'bg-sky-100 font-extrabold text-sky-950'
                                    : 'text-slate-700'
                                }`}
                              >
                                <div>{cell.totalBeHours.toFixed(1)} h</div>
                                <div className="text-[10px] text-slate-500">
                                  {cell.totalLeadTimeDays} j
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: ÉDITEUR DE BLOC + SCÉNARIOS & CARTOGRAPHIE ÉCRANS R-PROJECT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-extrabold text-slate-950">
                Personnaliser le bloc sélectionné
              </h3>
            </div>
            {selectedNode && (
              <button
                type="button"
                onClick={() => onNavigateHubTab(selectedNode.linkedHubTab)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
              >
                <span>Ouvrir module lié</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>

          {selectedNode && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Titre du bloc
                </label>
                <input
                  type="text"
                  value={selectedNode.title}
                  onChange={(e) => handleUpdateSelectedNode({ title: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-bold text-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Acteur / Service
                  </label>
                  <input
                    type="text"
                    value={selectedNode.actor}
                    onChange={(e) => handleUpdateSelectedNode({ actor: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Délai / Jalon type
                  </label>
                  <input
                    type="text"
                    value={selectedNode.durationHint}
                    onChange={(e) =>
                      handleUpdateSelectedNode({ durationHint: e.target.value })
                    }
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Écran R-Project / Outil associé
                </label>
                <input
                  type="text"
                  value={selectedNode.toolScreen}
                  onChange={(e) =>
                    handleUpdateSelectedNode({ toolScreen: e.target.value })
                  }
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Règle de validation / Gate
                </label>
                <input
                  type="text"
                  value={selectedNode.validationRule}
                  onChange={(e) =>
                    handleUpdateSelectedNode({ validationRule: e.target.value })
                  }
                  className="w-full px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-md text-amber-950 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Actions clés
                </label>
                <textarea
                  rows={2}
                  value={selectedNode.details}
                  onChange={(e) => handleUpdateSelectedNode({ details: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-800 leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Table2 className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-extrabold text-slate-950">
                Scénarios de Lancement France &amp; Expéditions Chine / Suzhou / Europe
              </h3>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2 px-2.5 font-bold">Scénario</th>
                    <th className="py-2 px-2.5 font-bold">Tri BE</th>
                    <th className="py-2 px-2.5 font-bold">Montage</th>
                    <th className="py-2 px-2.5 font-bold">Expédition → Client</th>
                    <th className="py-2 px-2.5 font-bold text-right">Délai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {FLUX_SCENARIOS.map((sc) => (
                    <tr
                      key={sc.id}
                      onClick={() => {
                        setActiveScenario(sc.id);
                        if (sc.id !== 'all') {
                          setStudyInput((prev) => ({ ...prev, scenario: sc.id as Exclude<FluxScenarioId, 'all'> }));
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        activeScenario === sc.id ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-2.5 font-bold text-slate-950">
                        <div>{sc.label}</div>
                        <div className="text-[11px] font-mono text-sky-700">
                          {sc.rProjectFlag}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-slate-700">{sc.beOwner}</td>
                      <td className="py-2 px-2.5 text-slate-700">{sc.assemblySite}</td>
                      <td className="py-2 px-2.5 font-medium text-emerald-800">
                        {sc.shippingRoute}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-bold text-slate-900">
                        {sc.leadTimeWeeks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-950">
              Correspondance Écrans R-Project 2018 &amp; CEGID V16
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2 px-2.5 font-bold">Étape du flux</th>
                    <th className="py-2 px-2.5 font-bold">Écran R-Project</th>
                    <th className="py-2 px-2.5 font-bold">Champs clés</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {RPROJECT_SCREEN_MAPS.map((row) => (
                    <tr key={row.flowStage} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-bold text-slate-900">
                        {row.flowStage}
                      </td>
                      <td className="py-2 px-2.5 font-semibold text-sky-800">
                        {row.moduleName}
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">{row.keyFields}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
