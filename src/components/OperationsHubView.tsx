import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Cpu,
  FileText,
  Flag,
  GitBranch,
  Layers,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Sliders,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import digitalTwinImg from '../assets/images/digital_twin_manifold_1795808512031.jpg';
import logisticsFlowImg from '../assets/images/logistics_flow_factory_1795808512591.jpg';
import { PRODUCT_FAMILY_VISUALS } from '../data/defaultOperations';
import { FluxSchemaView } from './FluxSchemaView';
import { QualityIndicatorsPanel } from './QualityIndicatorsPanel';
import type {
  OpsBoardColumn,
  OpsDataFlowDocs,
  OpsKpiConfig,
  OpsMilestone,
  OpsPartOrder,
  OpsProductFamilyKey,
  OpsProjectCard,
  OpsShipment,
  OpsStockItem,
  OpsWorkspaceState,
  PartStage,
  SavedProductStudy,
} from '../types/app';

interface OperationsHubViewProps {
  state: OpsWorkspaceState;
  studies: SavedProductStudy[];
  onChangeState: (next: OpsWorkspaceState) => void;
  onResetState: () => void;
  initialTab?: HubTab;
  tabNonce?: number;
}

export type HubTab = 'board' | 'flux_ppt' | 'milestones' | 'twin' | 'logistics' | 'kpis';

const PART_STAGES: { id: PartStage; label: string; colorClass: string }[] = [
  { id: 'to_machine', label: 'À usiner', colorClass: 'bg-slate-200 text-slate-800' },
  { id: 'cnc', label: 'Usinage CNC', colorClass: 'bg-sky-100 text-sky-900' },
  { id: 'treatment', label: 'Traitement', colorClass: 'bg-violet-100 text-violet-900' },
  { id: 'metrology', label: 'Métrologie', colorClass: 'bg-amber-100 text-amber-900' },
  { id: 'ready_assembly', label: 'Prêt assemblage', colorClass: 'bg-teal-100 text-teal-900' },
  { id: 'assembled', label: 'Assemblé', colorClass: 'bg-emerald-100 text-emerald-900' },
];

const COLUMN_COLORS = [
  '#D97706',
  '#0284C7',
  '#4338CA',
  '#7C3AED',
  '#0F766E',
  '#15803D',
  '#DC2626',
  '#334155',
];

export function OperationsHubView({
  state,
  studies,
  onChangeState,
  onResetState,
  initialTab = 'board',
  tabNonce,
}: OperationsHubViewProps) {
  const [activeTab, setActiveTab] = useState<HubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabNonce]);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'normal' | 'low'>('all');
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [columnConfigOpen, setColumnConfigOpen] = useState(false);

  // Selected project for Milestones & Digital Twin & Detail modal
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    state.projects[0]?.id ?? ''
  );
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);

  // New Column quick form
  const [newColTitle, setNewColTitle] = useState('');
  const [newColColor, setNewColColor] = useState('#0284C7');

  // New Project modal
  const [newProjModalOpen, setNewProjModalOpen] = useState(false);
  const [npTitle, setNpTitle] = useState('');
  const [npClient, setNpClient] = useState('');
  const [npFamily, setNpFamily] = useState<OpsProductFamilyKey>('optimax');
  const [npColId, setNpColId] = useState(state.columns[0]?.id ?? 'col-quote');
  const [npPriority, setNpPriority] = useState<'high' | 'normal' | 'low'>('normal');
  const [npDueDate, setNpDueDate] = useState('2026-12-18');
  const [npValueEur, setNpValueEur] = useState('16500');
  const [npResin, setNpResin] = useState('PA66');
  const [npNozzles, setNpNozzles] = useState('4');
  const [npStudyId, setNpStudyId] = useState('');

  // Digital Twin live overrides
  const [twinTempOffset, setTwinTempOffset] = useState<number>(0);
  const [twinPressureOffset, setTwinPressureOffset] = useState<number>(0);
  const [twinCycleSec, setTwinCycleSec] = useState<number>(18);

  // Logistics sub-forms
  const [logisticsProjectFilter, setLogisticsProjectFilter] = useState<string>('all');
  const [newPartName, setNewPartName] = useState('');
  const [newPartRef, setNewPartRef] = useState('');
  const [newPartMat, setNewPartMat] = useState('Inox 304L');
  const [newPartQty, setNewPartQty] = useState('2');
  const [newPartProj, setNewPartProj] = useState(state.projects[0]?.id ?? '');

  const [newStockSku, setNewStockSku] = useState('');
  const [newStockName, setNewStockName] = useState('');
  const [newStockCat, setNewStockCat] = useState('Matière première');
  const [newStockQty, setNewStockQty] = useState('10');
  const [newStockMin, setNewStockMin] = useState('5');

  const [newShipRef, setNewShipRef] = useState('');
  const [newShipCarrier, setNewShipCarrier] = useState('Geodis Express');
  const [newShipDest, setNewShipDest] = useState('');
  const [newShipDir, setNewShipDir] = useState<'outbound' | 'inbound'>('outbound');
  const [newShipProj, setNewShipProj] = useState(state.projects[0]?.id ?? '');

  // Milestone add form
  const [newMileTitle, setNewMileTitle] = useState('');
  const [newMileDate, setNewMileDate] = useState('2026-12-10');
  const [newMileOwner, setNewMileOwner] = useState('BE Thermique');

  // Custom KPI add form
  const [newKpiLabel, setNewKpiLabel] = useState('');
  const [newKpiCat, setNewKpiCat] = useState<NonNullable<OpsKpiConfig['category']>>('Production & OTD');
  const [newKpiVal, setNewKpiVal] = useState('92');
  const [newKpiTarget, setNewKpiTarget] = useState('95');
  const [newKpiUnit, setNewKpiUnit] = useState('%');

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.refCode.toLowerCase().includes(q) ||
        p.resin.toLowerCase().includes(q)
      );
    });
  }, [state.projects, search, priorityFilter]);

  const selectedProject =
    state.projects.find((p) => p.id === selectedProjectId) ?? state.projects[0];

  const detailProject =
    state.projects.find((p) => p.id === detailProjectId) ?? null;

  // Auto-computed 16 R-Project & Supply Chain KPIs
  const computedKpiValues = useMemo<Record<NonNullable<OpsKpiConfig['autoKey']>, number>>(() => {
    const allMilestones = state.projects.flatMap((p) => p.milestones);
    const doneMilestones = allMilestones.filter((m) => m.status === 'done').length;
    const lateMilestones = allMilestones.filter((m) => m.status === 'late').length;
    const milestonesDonePct = allMilestones.length
      ? (doneMilestones / allMilestones.length) * 100
      : 100;
    const otdPct = allMilestones.length
      ? Math.max(0, 100 - (lateMilestones / allMilestones.length) * 100)
      : 100;

    const readyParts = state.parts.filter(
      (pt) => pt.stage === 'ready_assembly' || pt.stage === 'assembled'
    ).length;
    const partsReadyPct = state.parts.length
      ? (readyParts / state.parts.length) * 100
      : 100;

    const lowStock = state.stock.filter((s) => s.qty <= s.minQty).length;
    const okStock = state.stock.length - lowStock;
    const stockOkPct = state.stock.length ? (okStock / state.stock.length) * 100 : 100;
    const shortageRatePct = state.stock.length
      ? (lowStock / state.stock.length) * 100
      : 0;

    const leadDays = state.projects.map((p) => {
      const start = new Date(p.startDate).getTime();
      const end = new Date(p.dueDate).getTime();
      return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    });
    const avgLeadDays = leadDays.length
      ? leadDays.reduce((a, b) => a + b, 0) / leadDays.length
      : 0;

    const pipelineEur = state.projects.reduce((acc, p) => acc + p.valueEur, 0) / 1000;

    const pointsStudy = state.projects
      .filter(
        (p) =>
          p.columnId === 'col-quote' ||
          p.columnId === 'col-study' ||
          p.columnId === 'col-cad'
      )
      .reduce((acc, p) => acc + p.nozzleCount, 0);

    const pointsLaunched = state.projects
      .filter((p) => p.columnId === 'col-mfg' || p.columnId === 'col-asm')
      .reduce((acc, p) => acc + p.nozzleCount, 0);

    const pointsToShip = state.projects
      .filter((p) => p.dataFlow.deliveryStatus !== 'delivered')
      .reduce((acc, p) => acc + p.nozzleCount, 0);

    const avgNozzles = state.projects.length
      ? state.projects.reduce((acc, p) => acc + p.nozzleCount, 0) / state.projects.length
      : 6;
    const beStudyHoursAvg = 11.5 + avgNozzles * 1.15;
    const beLoadPct = Math.min(130, Math.round((pointsStudy / 22) * 100));

    const clientIndicesAvg = state.projects.length
      ? state.projects.reduce((acc, p) => {
          if (p.dataFlow.cadStatus === 'review') return acc + 1.8;
          if (p.dataFlow.cadStatus === 'released') return acc + 1.1;
          return acc + 0.8;
        }, 0) / state.projects.length
      : 1.2;

    const preBomReady = state.projects.filter(
      (p) => p.dataFlow.bomStatus === 'released' || p.dataFlow.cadStatus !== 'pending'
    ).length;
    const prebomRatePct = state.projects.length
      ? (preBomReady / state.projects.length) * 100
      : 75;

    const chinaItems =
      state.stock.filter((s) => /chine|suzhou|yudo/i.test(`${s.location} ${s.name}`)).length +
      state.shipments.filter((s) => /chine|suzhou|portugal|italie/i.test(`${s.carrier} ${s.destination}`)).length;
    const chinaDenom = Math.max(1, state.stock.length + state.shipments.length);
    const chinaMixPct = Math.min(100, Math.max(25, Math.round((chinaItems / chinaDenom) * 100) + 20));

    const fncRatePct = Number((1.2 + lateMilestones * 0.4).toFixed(1));

    return {
      otd: otdPct,
      lead_time: avgLeadDays,
      milestones_done: milestonesDonePct,
      parts_ready: partsReadyPct,
      stock_ok: stockOkPct,
      pipeline_eur: pipelineEur,
      points_study: pointsStudy,
      points_launched: pointsLaunched,
      points_to_ship: pointsToShip,
      be_study_hours_avg: beStudyHoursAvg,
      be_load_pct: beLoadPct,
      client_indices_avg: clientIndicesAvg,
      prebom_rate_pct: prebomRatePct,
      shortage_rate_pct: shortageRatePct,
      china_mix_pct: chinaMixPct,
      fnc_rate_pct: fncRatePct,
    };
  }, [state]);

  const moveProjectToColumn = (projectId: string, nextColumnId: string) => {
    onChangeState({
      ...state,
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, columnId: nextColumnId } : p
      ),
    });
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!npTitle.trim()) return;
    const linkedStudy = studies.find((s) => s.id === npStudyId);
    const nextCode = `RUN-2026-0${52 + state.projects.length}`;
    const newCard: OpsProjectCard = {
      id: `ops-${Date.now()}`,
      refCode: nextCode,
      title: npTitle.trim(),
      client: npClient.trim() || 'Client Industriel',
      productFamily: npFamily,
      columnId: npColId,
      priority: npPriority,
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: npDueDate,
      valueEur: Math.max(1000, parseFloat(npValueEur) || 15000),
      nozzleCount: linkedStudy?.nozzleCount ?? (parseInt(npNozzles, 10) || 4),
      nozzleSeries:
        linkedStudy && linkedStudy.nozzleLetter !== '!!'
          ? linkedStudy.nozzleLetter
          : 'C',
      resin: linkedStudy?.material ?? (npResin.trim() || 'PA66'),
      targetTempC: 260,
      injectionBar: 1350,
      owner: 'A. Ottaviani',
      dataFlow: {
        quoteStatus: 'draft',
        studyStatus: linkedStudy ? 'done' : 'pending',
        cadStatus: 'pending',
        bomStatus: 'pending',
        deliveryStatus: 'pending',
      },
      milestones: [
        {
          id: `m-${Date.now()}-1`,
          title: 'J1 · Validation Devis & Commande',
          dueDate: npDueDate,
          owner: 'Commerce',
          status: 'in_progress',
        },
        {
          id: `m-${Date.now()}-2`,
          title: 'J2 · Étude & Gel CAO 3D',
          dueDate: npDueDate,
          owner: 'BE / CAO',
          status: 'pending',
        },
        {
          id: `m-${Date.now()}-3`,
          title: 'J3 · Usinage, Assemblage & Livraison',
          dueDate: npDueDate,
          owner: 'Atelier',
          status: 'pending',
        },
      ],
    };

    onChangeState({
      ...state,
      projects: [newCard, ...state.projects],
    });
    setSelectedProjectId(newCard.id);
    setNewProjModalOpen(false);
    setNpTitle('');
    setNpClient('');
    setNpStudyId('');
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    const newCol: OpsBoardColumn = {
      id: `col-${Date.now()}`,
      title: newColTitle.trim(),
      accentHex: newColColor,
      stageKind: 'engineering',
    };
    onChangeState({
      ...state,
      columns: [...state.columns, newCol],
    });
    setNewColTitle('');
  };

  const handleUpdateColumn = (colId: string, patch: Partial<OpsBoardColumn>) => {
    onChangeState({
      ...state,
      columns: state.columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)),
    });
  };

  const handleDeleteColumn = (colId: string) => {
    if (state.columns.length <= 1) return;
    const fallbackId = state.columns.find((c) => c.id !== colId)?.id ?? state.columns[0].id;
    onChangeState({
      ...state,
      columns: state.columns.filter((c) => c.id !== colId),
      projects: state.projects.map((p) =>
        p.columnId === colId ? { ...p, columnId: fallbackId } : p
      ),
    });
  };

  const handleUpdateProject = (projectId: string, patch: Partial<OpsProjectCard>) => {
    onChangeState({
      ...state,
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch } : p
      ),
    });
  };

  const handleDeleteProject = (projectId: string) => {
    onChangeState({
      ...state,
      projects: state.projects.filter((p) => p.id !== projectId),
      parts: state.parts.filter((pt) => pt.projectId !== projectId),
      shipments: state.shipments.filter((s) => s.projectId !== projectId),
    });
    if (detailProjectId === projectId) setDetailProjectId(null);
  };

  const handleUpdateDataFlow = (
    projectId: string,
    key: keyof OpsDataFlowDocs,
    val: string
  ) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;
    handleUpdateProject(projectId, {
      dataFlow: { ...target.dataFlow, [key]: val },
    });
  };

  const handleCycleMilestone = (projectId: string, milestoneId: string) => {
    const order: OpsMilestone['status'][] = ['pending', 'in_progress', 'done', 'late'];
    const proj = state.projects.find((p) => p.id === projectId);
    if (!proj) return;
    handleUpdateProject(projectId, {
      milestones: proj.milestones.map((m) => {
        if (m.id !== milestoneId) return m;
        const next = order[(order.indexOf(m.status) + 1) % order.length];
        return { ...m, status: next };
      }),
    });
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newMileTitle.trim()) return;
    const item: OpsMilestone = {
      id: `m-${Date.now()}`,
      title: newMileTitle.trim(),
      dueDate: newMileDate,
      owner: newMileOwner.trim() || 'BE',
      status: 'pending',
    };
    handleUpdateProject(selectedProject.id, {
      milestones: [...selectedProject.milestones, item],
    });
    setNewMileTitle('');
  };

  const handleAdvancePartStage = (partId: string) => {
    onChangeState({
      ...state,
      parts: state.parts.map((pt) => {
        if (pt.id !== partId) return pt;
        const idx = PART_STAGES.findIndex((s) => s.id === pt.stage);
        const next = PART_STAGES[Math.min(PART_STAGES.length - 1, idx + 1)];
        return { ...pt, stage: next.id };
      }),
    });
  };

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName.trim()) return;
    const targetProj = newPartProj || state.projects[0]?.id || '';
    const part: OpsPartOrder = {
      id: `part-${Date.now()}`,
      partRef: newPartRef.trim() || `PCS-${Math.floor(100 + Math.random() * 899)}`,
      name: newPartName.trim(),
      projectId: targetProj,
      material: newPartMat.trim() || 'Inox 304L',
      qty: Math.max(1, parseInt(newPartQty, 10) || 1),
      machine: 'Atelier CNC',
      stage: 'to_machine',
      dueDate: '2026-12-10',
    };
    onChangeState({
      ...state,
      parts: [part, ...state.parts],
    });
    setNewPartName('');
    setNewPartRef('');
  };

  const handleAdjustStock = (stockId: string, delta: number) => {
    onChangeState({
      ...state,
      stock: state.stock.map((s) =>
        s.id === stockId ? { ...s, qty: Math.max(0, s.qty + delta) } : s
      ),
    });
  };

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStockName.trim()) return;
    const item: OpsStockItem = {
      id: `stk-${Date.now()}`,
      sku: newStockSku.trim() || `ART-${Math.floor(100 + Math.random() * 899)}`,
      name: newStockName.trim(),
      category: newStockCat,
      qty: Math.max(0, parseInt(newStockQty, 10) || 0),
      minQty: Math.max(0, parseInt(newStockMin, 10) || 1),
      unit: 'pcs',
      location: 'Magasin',
    };
    onChangeState({
      ...state,
      stock: [item, ...state.stock],
    });
    setNewStockName('');
    setNewStockSku('');
  };

  const handleAdvanceShipment = (shipId: string) => {
    const order: OpsShipment['status'][] = ['preparing', 'in_transit', 'delivered'];
    onChangeState({
      ...state,
      shipments: state.shipments.map((sh) => {
        if (sh.id !== shipId) return sh;
        const next = order[(order.indexOf(sh.status) + 1) % order.length];
        return { ...sh, status: next };
      }),
    });
  };

  const handleAddShipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShipDest.trim()) return;
    const item: OpsShipment = {
      id: `shp-${Date.now()}`,
      trackingRef: newShipRef.trim() || `TRK-${Math.floor(10000 + Math.random() * 89999)}`,
      projectId: newShipProj || state.projects[0]?.id || '',
      direction: newShipDir,
      carrier: newShipCarrier.trim() || 'Geodis',
      destination: newShipDest.trim(),
      weightKg: 45,
      eta: '2026-12-08',
      status: 'preparing',
    };
    onChangeState({
      ...state,
      shipments: [item, ...state.shipments],
    });
    setNewShipDest('');
    setNewShipRef('');
  };

  const handleUpdateKpiTarget = (kpiId: string, nextTarget: number) => {
    onChangeState({
      ...state,
      kpis: state.kpis.map((k) =>
        k.id === kpiId ? { ...k, target: nextTarget } : k
      ),
    });
  };

  const handleUpdateKpiCustomVal = (kpiId: string, nextVal: number) => {
    onChangeState({
      ...state,
      kpis: state.kpis.map((k) =>
        k.id === kpiId ? { ...k, customValue: nextVal } : k
      ),
    });
  };

  const handleAddKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKpiLabel.trim()) return;
    const kpi: OpsKpiConfig = {
      id: `kpi-${Date.now()}`,
      label: newKpiLabel.trim(),
      category: newKpiCat,
      unit: newKpiUnit.trim() || '%',
      target: parseFloat(newKpiTarget) || 95,
      higherIsBetter: true,
      customValue: parseFloat(newKpiVal) || 88,
      isAutoComputed: false,
    };
    onChangeState({
      ...state,
      kpis: [...state.kpis, kpi],
    });
    setNewKpiLabel('');
  };

  const lowStockCount = state.stock.filter((s) => s.qty <= s.minQty).length;
  const visibleParts =
    logisticsProjectFilter === 'all'
      ? state.parts
      : state.parts.filter((p) => p.projectId === logisticsProjectFilter);

  // Digital Twin live calculated metrics for selectedProject
  const twinLiveTemp = (selectedProject?.targetTempC ?? 260) + twinTempOffset;
  const twinLiveBar = (selectedProject?.injectionBar ?? 1400) + twinPressureOffset;
  const twinDeltaMm = 125 * 12e-6 * (twinLiveTemp - 20);
  const twinCadencePtsH =
    ((selectedProject?.nozzleCount ?? 4) * 3600) / Math.max(4, twinCycleSec);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* High-contrast Header Banner */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-sky-400">
                Pilotage Global HotRunner · Jumeau Entreprise (Flux), Ordonnancement, Simulateur Injection &amp; KPI
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Ordonnancement, Jumeau Entreprise &amp; Simulateur Injection
              </h1>
              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                Pilotez chaque affaire de la commande au BL client : tableau Kanban paramétrable,
                jumeau numérique de l’entreprise (curseurs flux Europe/Chine &amp; PPTX), simulateur injection produit,
                fabrication pièce par pièce, stocks et 16 KPI R-Project.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-700/80">
            <div>
              <p className="text-[11px] font-medium text-slate-300">Affaires actives</p>
              <p className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">
                {state.projects.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-300">Pièces en atelier</p>
              <p className="text-xl font-bold font-mono tabular-nums text-sky-400 mt-0.5">
                {state.parts.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-300">Alertes stock</p>
              <p
                className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                  lowStockCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {lowStockCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-300">OTD · À l’heure</p>
              <p className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
                {computedKpiValues.otd.toFixed(0)}%
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 relative min-h-[160px] bg-slate-900">
          <img
            src={digitalTwinImg}
            alt="Jumeau numérique bloc chaud HotRunner"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B192C]/80 via-[#0B192C]/20 to-transparent pointer-events-none" />
        </div>
      </section>

      {/* Main Module Navigation Tabs + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1.5 bg-slate-300/70 border border-slate-300 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'board', label: 'Tableau Flux (Trello)', icon: Layers },
              { id: 'flux_ppt', label: 'Jumeau Entreprise (Flux)', icon: GitBranch },
              { id: 'milestones', label: 'Jalons & Ordo', icon: Flag },
              { id: 'twin', label: 'Simulateur Injection', icon: Cpu },
              { id: 'logistics', label: 'Logistique & Pièces', icon: Truck },
              { id: 'kpis', label: 'KPI & Paramétrage', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white shadow-sm'
                    : 'text-slate-800 hover:bg-white/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNewProjModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle affaire</span>
          </button>

          <button
            type="button"
            onClick={onResetState}
            title="Recharger les données atelier par défaut"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser démo</span>
          </button>
        </div>
      </div>

      {/* TAB 1: TRELLO-STYLE CONFIGURABLE BOARD */}
      {activeTab === 'board' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-300 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher référence, client, résine..."
                  className="w-full pl-9 pr-3 py-2 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-700"
                />
              </div>

              <select
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as 'all' | 'high' | 'normal' | 'low')
                }
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">Toutes priorités</option>
                <option value="high">Priorité haute</option>
                <option value="normal">Priorité normale</option>
                <option value="low">Priorité basse</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setColumnConfigOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                columnConfigOpen
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Paramétrer les colonnes ({state.columns.length})</span>
            </button>
          </div>

          {/* Column Configurator Drawer */}
          {columnConfigOpen && (
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-950">
                  Configuration des colonnes du flux (style Trello)
                </h2>
                <button
                  type="button"
                  onClick={() => setColumnConfigOpen(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  Fermer
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.columns.map((col) => (
                  <div
                    key={col.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-300 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={col.title}
                        onChange={(e) =>
                          handleUpdateColumn(col.id, { title: e.target.value })
                        }
                        className="flex-1 px-2.5 py-1.5 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteColumn(col.id)}
                        disabled={state.columns.length <= 1}
                        title="Supprimer cette colonne"
                        className="p-1.5 text-slate-500 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {COLUMN_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => handleUpdateColumn(col.id, { accentHex: hex })}
                          aria-label={`Couleur ${hex}`}
                          className={`w-5 h-5 rounded cursor-pointer border-2 ${
                            col.accentHex === hex
                              ? 'border-slate-950 scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddColumn}
                className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2.5"
              >
                <input
                  type="text"
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="Nom de nouvelle colonne (ex: Contrôle Métrologie)..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="color"
                  value={newColColor}
                  onChange={(e) => setNewColColor(e.target.value)}
                  className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter colonne</span>
                </button>
              </form>
            </div>
          )}

          {/* Kanban Horizontal Columns */}
          <div className="flex gap-4 overflow-x-auto pb-4 items-start">
            {state.columns.map((col, colIdx) => {
              const colCards = filteredProjects.filter((p) => p.columnId === col.id);
              const prevCol = state.columns[colIdx - 1];
              const nextCol = state.columns[colIdx + 1];
              const colTotalK =
                colCards.reduce((sum, c) => sum + c.valueEur, 0) / 1000;

              return (
                <div
                  key={col.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedProjectId) {
                      moveProjectToColumn(draggedProjectId, col.id);
                      setDraggedProjectId(null);
                    }
                  }}
                  className="w-[310px] shrink-0 bg-slate-200/80 border border-slate-300 rounded-xl overflow-hidden flex flex-col"
                >
                  {/* Column colored top strip */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: col.accentHex }} />

                  <div className="p-3.5 flex items-center justify-between border-b border-slate-300 bg-slate-100">
                    <div className="min-w-0">
                      <h2 className="text-xs font-extrabold text-slate-950 truncate">
                        {col.title}
                      </h2>
                      <p className="text-[11px] font-mono tabular-nums text-slate-700">
                        {colCards.length} dossier{colCards.length > 1 ? 's' : ''} ·{' '}
                        {colTotalK.toFixed(1)} k€
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNpColId(col.id);
                        setNewProjModalOpen(true);
                      }}
                      aria-label={`Ajouter dans ${col.title}`}
                      className="p-1.5 text-slate-700 hover:text-slate-950 bg-white border border-slate-300 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-3 space-y-3 min-h-[240px]">
                    {colCards.length === 0 ? (
                      <div className="py-10 text-center text-xs font-medium text-slate-600 border border-dashed border-slate-300 rounded-lg bg-white/40">
                        Glissez une carte ici
                      </div>
                    ) : (
                      colCards.map((card) => {
                        const visual = PRODUCT_FAMILY_VISUALS[card.productFamily];
                        const doneMiles = card.milestones.filter(
                          (m) => m.status === 'done'
                        ).length;
                        const totalMiles = Math.max(1, card.milestones.length);
                        const pct = Math.round((doneMiles / totalMiles) * 100);

                        return (
                          <article
                            key={card.id}
                            draggable
                            onDragStart={() => setDraggedProjectId(card.id)}
                            onDragEnd={() => setDraggedProjectId(null)}
                            className="bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden shadow-xs cursor-grab active:cursor-grabbing transition-colors"
                          >
                            <div
                              className="h-1 w-full"
                              style={{ backgroundColor: visual.badgeColor }}
                            />
                            <div className="p-3.5 space-y-2.5">
                              {/* Top Ref + Family */}
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-mono font-bold text-slate-800">
                                  {card.refCode} · {visual.label}
                                </span>
                                <span
                                  className={`font-bold ${
                                    card.priority === 'high'
                                      ? 'text-red-700'
                                      : card.priority === 'normal'
                                      ? 'text-amber-700'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {card.priority === 'high'
                                    ? 'Urgent'
                                    : card.priority === 'normal'
                                    ? 'Normal'
                                    : 'Bas'}
                                </span>
                              </div>

                              {/* Title + thumbnail */}
                              <div className="flex items-start gap-2.5">
                                <img
                                  src={visual.image}
                                  alt={visual.label}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-lg object-contain bg-slate-50 border border-slate-200 p-0.5 shrink-0"
                                />
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => setDetailProjectId(card.id)}
                                    className="text-left text-xs font-extrabold text-slate-950 hover:text-sky-700 leading-snug cursor-pointer"
                                  >
                                    {card.title}
                                  </button>
                                  <p className="text-[11px] font-medium text-slate-700 truncate mt-0.5">
                                    {card.client} · {card.nozzleCount} pts ({card.resin})
                                  </p>
                                </div>
                              </div>

                              {/* Data flow 5-step tracker */}
                              <div className="grid grid-cols-5 gap-1 pt-1">
                                {(
                                  [
                                    { k: 'Devis', ok: card.dataFlow.quoteStatus === 'approved' },
                                    { k: 'Étude', ok: card.dataFlow.studyStatus === 'done' },
                                    { k: 'CAO', ok: card.dataFlow.cadStatus === 'released' },
                                    { k: 'BOM', ok: card.dataFlow.bomStatus === 'released' },
                                    { k: 'BL', ok: card.dataFlow.deliveryStatus !== 'pending' },
                                  ] as const
                                ).map((step) => (
                                  <div
                                    key={step.k}
                                    className={`text-center py-0.5 rounded text-[10px] font-bold border ${
                                      step.ok
                                        ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                                        : 'bg-slate-100 border-slate-200 text-slate-600'
                                    }`}
                                  >
                                    {step.k}
                                  </div>
                                ))}
                              </div>

                              {/* Milestones Progress */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-700">
                                  <span>
                                    Jalons {doneMiles}/{card.milestones.length}
                                  </span>
                                  <span>
                                    {card.dueDate} · {(card.valueEur / 1000).toFixed(1)} k€
                                  </span>
                                </div>
                                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-sky-600"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>

                              {/* Card Controls: Move Left/Right + Open Twin + Edit */}
                              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={!prevCol}
                                    onClick={() =>
                                      prevCol && moveProjectToColumn(card.id, prevCol.id)
                                    }
                                    title={prevCol ? `Reculer vers ${prevCol.title}` : ''}
                                    className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-25 rounded border border-slate-200 cursor-pointer"
                                  >
                                    <ArrowLeft className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!nextCol}
                                    onClick={() =>
                                      nextCol && moveProjectToColumn(card.id, nextCol.id)
                                    }
                                    title={nextCol ? `Avancer vers ${nextCol.title}` : ''}
                                    className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-25 rounded border border-slate-200 cursor-pointer"
                                  >
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProjectId(card.id);
                                      setActiveTab('twin');
                                    }}
                                    className="px-2 py-1 text-[11px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded cursor-pointer"
                                  >
                                    Simu. Injection
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDetailProjectId(card.id)}
                                    className="px-2 py-1 text-[11px] font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                                  >
                                    Dossier
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MILESTONES & SCHEDULING */}
      {activeTab === 'milestones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Global Project Scheduling Gantt-like Matrix */}
          <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950">
                Ordonnancement global des affaires
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-700">
                {state.projects.length} projets suivis
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {state.projects.map((proj) => {
                const col = state.columns.find((c) => c.id === proj.columnId);
                const done = proj.milestones.filter((m) => m.status === 'done').length;
                const total = Math.max(1, proj.milestones.length);
                const pct = Math.round((done / total) * 100);
                const isSelected = selectedProject?.id === proj.id;

                return (
                  <div
                    key={proj.id}
                    onClick={() => setSelectedProjectId(proj.id)}
                    className={`py-3.5 px-3 -mx-3 rounded-lg cursor-pointer transition-colors ${
                      isSelected ? 'bg-sky-50 border border-sky-200' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-bold text-slate-700">
                          {proj.refCode} · {col?.title}
                        </p>
                        <p className="text-sm font-extrabold text-slate-950">
                          {proj.title}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums text-xs">
                        <p className="font-bold text-slate-900">
                          {proj.startDate} → {proj.dueDate}
                        </p>
                        <p className="text-slate-700">
                          {done}/{proj.milestones.length} jalons ({pct}%)
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: col?.accentHex ?? '#0284C7',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Project Milestones Manager */}
          <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
            {selectedProject ? (
              <>
                <div className="pb-3 border-b border-slate-200">
                  <p className="text-xs font-mono font-bold text-sky-800">
                    {selectedProject.refCode} · {selectedProject.client}
                  </p>
                  <h3 className="text-base font-extrabold text-slate-950 mt-0.5">
                    Jalons : {selectedProject.title}
                  </h3>
                  <p className="text-xs text-slate-700 mt-1">
                    Cliquez sur le statut d’un jalon pour le faire avancer (En attente → En cours → Validé → En retard).
                  </p>
                </div>

                <div className="space-y-2.5">
                  {selectedProject.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-300 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-950 truncate">
                          {m.title}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-700 mt-0.5">
                          {m.dueDate} · {m.owner}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCycleMilestone(selectedProject.id, m.id)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md border shrink-0 cursor-pointer ${
                          m.status === 'done'
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                            : m.status === 'in_progress'
                            ? 'bg-sky-100 border-sky-400 text-sky-900'
                            : m.status === 'late'
                            ? 'bg-red-100 border-red-400 text-red-900'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        {m.status === 'done'
                          ? 'Validé'
                          : m.status === 'in_progress'
                          ? 'En cours'
                          : m.status === 'late'
                          ? 'En retard'
                          : 'À venir'}
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddMilestone}
                  className="pt-3 border-t border-slate-200 space-y-2.5"
                >
                  <p className="text-xs font-bold text-slate-900">Ajouter un jalon</p>
                  <input
                    type="text"
                    value={newMileTitle}
                    onChange={(e) => setNewMileTitle(e.target.value)}
                    placeholder="Intitulé du jalon (ex: Essai étanchéité)..."
                    className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={newMileDate}
                      onChange={(e) => setNewMileDate(e.target.value)}
                      className="px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newMileOwner}
                      onChange={(e) => setNewMileOwner(e.target.value)}
                      placeholder="Responsable"
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    + Ajouter le jalon
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* TAB 3: SIMULATEUR INJECTION (PRODUCT + FACTORY FLOW) */}
      {activeTab === 'twin' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Controls & Telemetry Simulator */}
            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1.5">
                  Affaire Simulateur Injection active
                </label>
                <select
                  value={selectedProject?.id ?? ''}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value);
                    setTwinTempOffset(0);
                    setTwinPressureOffset(0);
                  }}
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-950 bg-slate-50 border border-slate-300 rounded-lg"
                >
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.refCode} · {p.title} ({p.client})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProject && (
                <>
                  <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-sky-700" />
                        Simulation paramètres en service
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTwinTempOffset(0);
                          setTwinPressureOffset(0);
                          setTwinCycleSec(18);
                        }}
                        className="text-[11px] font-bold text-sky-800 hover:underline cursor-pointer"
                      >
                        Consigne nominale
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">
                          Température bloc &amp; buses
                        </span>
                        <span className="font-mono font-bold text-orange-700">
                          {twinLiveTemp} °C
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        value={twinTempOffset}
                        onChange={(e) => setTwinTempOffset(Number(e.target.value))}
                        className="w-full accent-orange-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">
                          Pression matière injection
                        </span>
                        <span className="font-mono font-bold text-sky-800">
                          {twinLiveBar} bar
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-400}
                        max={400}
                        step={25}
                        value={twinPressureOffset}
                        onChange={(e) => setTwinPressureOffset(Number(e.target.value))}
                        className="w-full accent-sky-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">
                          Temps de cycle presse
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {twinCycleSec} s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={45}
                        value={twinCycleSec}
                        onChange={(e) => setTwinCycleSec(Number(e.target.value))}
                        className="w-full accent-slate-800"
                      />
                    </div>
                  </div>

                  {/* Live Digital Twin Outputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#0B192C] text-white">
                      <p className="text-[11px] text-slate-300">Dilatation buse (125 mm)</p>
                      <p className="text-xl font-bold font-mono tabular-nums text-sky-400 mt-0.5">
                        +{twinDeltaMm.toFixed(3)} mm
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0B192C] text-white">
                      <p className="text-[11px] text-slate-300">Débit théorique</p>
                      <p className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
                        {twinCadencePtsH.toFixed(0)} pcs/h
                      </p>
                    </div>
                  </div>

                  {/* Data Flow Status Editor */}
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-sky-700" />
                      Flux de données global (Devis → Livraison)
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-700">
                          Devis
                        </span>
                        <select
                          value={selectedProject.dataFlow.quoteStatus}
                          onChange={(e) =>
                            handleUpdateDataFlow(
                              selectedProject.id,
                              'quoteStatus',
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-medium"
                        >
                          <option value="draft">Brouillon</option>
                          <option value="sent">Envoyé client</option>
                          <option value="approved">Validé / Commande</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-700">
                          Étude thermique
                        </span>
                        <select
                          value={selectedProject.dataFlow.studyStatus}
                          onChange={(e) =>
                            handleUpdateDataFlow(
                              selectedProject.id,
                              'studyStatus',
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-medium"
                        >
                          <option value="pending">En cours</option>
                          <option value="done">Validée</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-700">
                          CAO 3D &amp; Plans
                        </span>
                        <select
                          value={selectedProject.dataFlow.cadStatus}
                          onChange={(e) =>
                            handleUpdateDataFlow(
                              selectedProject.id,
                              'cadStatus',
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-medium"
                        >
                          <option value="pending">À démarrer</option>
                          <option value="review">Revue client</option>
                          <option value="released">Bon pour fab</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-700">
                          Expédition / BL
                        </span>
                        <select
                          value={selectedProject.dataFlow.deliveryStatus}
                          onChange={(e) =>
                            handleUpdateDataFlow(
                              selectedProject.id,
                              'deliveryStatus',
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-medium"
                        >
                          <option value="pending">En attente</option>
                          <option value="shipped">Expédié</option>
                          <option value="delivered">Livré client</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right: Visual Digital Twin Viewport + Workshop Live Twin */}
            <div className="lg:col-span-7 space-y-5">
              {selectedProject && (
                <div className="bg-[#0B192C] text-white border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-sky-400">
                        Simulateur Injection Produit ·{' '}
                        {PRODUCT_FAMILY_VISUALS[selectedProject.productFamily].label}
                      </p>
                      <h2 className="text-lg font-bold text-white">
                        {selectedProject.refCode} — {selectedProject.nozzleCount} buses Série{' '}
                        {selectedProject.nozzleSeries} ({selectedProject.resin})
                      </h2>
                    </div>
                    <img
                      src={PRODUCT_FAMILY_VISUALS[selectedProject.productFamily].image}
                      alt={selectedProject.productFamily}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded-lg object-contain bg-white p-1"
                    />
                  </div>

                  {/* Interactive Thermal & Nozzle Twin Schematic */}
                  <svg
                    viewBox="0 0 640 215"
                    className="w-full h-52 bg-slate-950/70 rounded-xl border border-slate-800"
                    role="img"
                    aria-label="Jumeau numérique thermique du bloc chaud et des buses"
                  >
                    {/* Top Manifold Block */}
                    <rect
                      x="60"
                      y="24"
                      width="520"
                      height="52"
                      rx="6"
                      fill="#1E293B"
                      stroke={twinLiveTemp > 290 ? '#F97316' : '#38BDF8'}
                      strokeWidth="2.5"
                    />
                    {/* Hot melt runner channel */}
                    <line
                      x1="90"
                      y1="50"
                      x2="550"
                      y2="50"
                      stroke={twinLiveTemp > 275 ? '#FB923C' : '#F59E0B'}
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <text
                      x="320"
                      y="43"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#E2E8F0"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      DISTRIBUTEUR {twinLiveTemp}°C · {twinLiveBar} BAR
                    </text>

                    {/* Individual Nozzles based on project nozzleCount (up to 6 shown cleanly) */}
                    {Array.from({
                      length: Math.min(6, Math.max(2, selectedProject.nozzleCount)),
                    }).map((_, i, arr) => {
                      const span = 440;
                      const x = 100 + (i * span) / Math.max(1, arr.length - 1);
                      const zoneTemp = twinLiveTemp + (i % 2 === 0 ? 1 : -1);
                      return (
                        <g key={i}>
                          <line
                            x1={x}
                            y1="54"
                            x2={x}
                            y2="145"
                            stroke="#F59E0B"
                            strokeWidth="4"
                          />
                          <rect
                            x={x - 14}
                            y="76"
                            width="28"
                            height="64"
                            rx="3"
                            fill="#334155"
                            stroke="#94A3B8"
                            strokeWidth="1.5"
                          />
                          {/* Heater band */}
                          <rect
                            x={x - 16}
                            y="92"
                            width="32"
                            height="28"
                            rx="2"
                            fill="#EA580C"
                            fillOpacity="0.85"
                          />
                          <polygon
                            points={`${x - 8},140 ${x + 8},140 ${x},162`}
                            fill="#38BDF8"
                          />
                          <text
                            x={x}
                            y="182"
                            textAnchor="middle"
                            fontSize="10.5"
                            fill="#7DD3FC"
                            fontFamily="monospace"
                            fontWeight="700"
                          >
                            B{i + 1} · {zoneTemp}°C
                          </text>
                          <text
                            x={x}
                            y="198"
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#CBD5E1"
                            fontFamily="monospace"
                          >
                            +{twinDeltaMm.toFixed(2)}mm
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}

              {/* Workshop Digital Twin Nodes */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-950 inline-flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-700" />
                    État Flux Atelier (Temps Réel)
                  </h3>
                  <span className="text-xs font-mono text-slate-600">
                    Synchronisé avec le tableau &amp; la logistique
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    {
                      label: 'Bureau d’Études',
                      count: state.projects.filter(
                        (p) => p.columnId === 'col-quote' || p.columnId === 'col-study' || p.columnId === 'col-cad'
                      ).length,
                      unit: 'dossiers',
                      color: 'bg-sky-50 border-sky-300 text-sky-950',
                    },
                    {
                      label: 'Stock Matière',
                      count: state.stock.length,
                      unit: `${lowStockCount} alertes`,
                      color:
                        lowStockCount > 0
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-950',
                    },
                    {
                      label: 'Usinage CNC',
                      count: state.parts.filter(
                        (pt) =>
                          pt.stage === 'to_machine' ||
                          pt.stage === 'cnc' ||
                          pt.stage === 'treatment' ||
                          pt.stage === 'metrology'
                      ).length,
                      unit: 'pièces',
                      color: 'bg-violet-50 border-violet-300 text-violet-950',
                    },
                    {
                      label: 'Assemblage',
                      count: state.parts.filter(
                        (pt) => pt.stage === 'ready_assembly' || pt.stage === 'assembled'
                      ).length,
                      unit: 'prêtes',
                      color: 'bg-teal-50 border-teal-300 text-teal-950',
                    },
                    {
                      label: 'Transports',
                      count: state.shipments.filter((s) => s.status !== 'delivered').length,
                      unit: 'en cours',
                      color: 'bg-emerald-50 border-emerald-300 text-emerald-950',
                    },
                  ].map((node) => (
                    <div
                      key={node.label}
                      className={`p-3 rounded-xl border ${node.color}`}
                    >
                      <p className="text-[11px] font-bold">{node.label}</p>
                      <p className="text-2xl font-extrabold font-mono tabular-nums mt-1">
                        {node.count}
                      </p>
                      <p className="text-[11px] font-medium opacity-80">{node.unit}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LOGISTICS (PARTS MANUFACTURING, ASSEMBLY, STOCK, TRANSPORTS) */}
      {activeTab === 'logistics' && (
        <div className="space-y-6">
          {/* Illustrated Logistics Overview */}
          <div className="bg-white border border-slate-300 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-4 bg-slate-100">
              <img
                src={logisticsFlowImg}
                alt="Flux logistique usinage, assemblage, stock et transport"
                referrerPolicy="no-referrer"
                className="w-full h-44 lg:h-full object-cover"
              />
            </div>
            <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">
                  Flux Logistique : Fabrication Pièce par Pièce, Stock &amp; Transports
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 mt-1">
                  Suivez l’usinage individuel de chaque composant (bloc H13, corps Inox 304L,
                  pointeaux DLC, douilles Titane), les niveaux de stock critiques et les
                  expéditions amont/aval.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold text-slate-800">
                  Filtrer les pièces par affaire :
                </label>
                <select
                  value={logisticsProjectFilter}
                  onChange={(e) => setLogisticsProjectFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <option value="all">Toutes les affaires ({state.parts.length} pièces)</option>
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.refCode} · {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 1. Parts & Assembly Table */}
          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-950 inline-flex items-center gap-2">
                <Wrench className="w-4 h-4 text-violet-700" />
                Ordres de fabrication pièce par pièce &amp; préparation assemblage
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-700">
                {
                  visibleParts.filter(
                    (p) => p.stage === 'ready_assembly' || p.stage === 'assembled'
                  ).length
                }
                /{visibleParts.length} prêtes ou assemblées
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2.5 px-3 font-bold">Réf. Pièce</th>
                    <th className="py-2.5 px-3 font-bold">Désignation</th>
                    <th className="py-2.5 px-3 font-bold">Affaire</th>
                    <th className="py-2.5 px-3 font-bold">Matière</th>
                    <th className="py-2.5 px-3 font-bold text-right">Qté</th>
                    <th className="py-2.5 px-3 font-bold">Étape actuelle</th>
                    <th className="py-2.5 px-3 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {visibleParts.map((part) => {
                    const proj = state.projects.find((p) => p.id === part.projectId);
                    const stageMeta =
                      PART_STAGES.find((s) => s.id === part.stage) ?? PART_STAGES[0];
                    return (
                      <tr key={part.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          {part.partRef}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {part.name}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">
                          {proj?.refCode ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800">{part.material}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                          {part.qty}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-bold text-[11px] ${stageMeta.colorClass}`}
                          >
                            {stageMeta.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {part.stage !== 'assembled' && (
                              <button
                                type="button"
                                onClick={() => handleAdvancePartStage(part.id)}
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-sky-700 hover:bg-sky-800 rounded cursor-pointer"
                              >
                                Étape +
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onChangeState({
                                  ...state,
                                  parts: state.parts.filter((p) => p.id !== part.id),
                                })
                              }
                              aria-label="Supprimer pièce"
                              className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={handleAddPart}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2 pt-2"
            >
              <input
                type="text"
                value={newPartRef}
                onChange={(e) => setNewPartRef(e.target.value)}
                placeholder="Réf. (ex: NZ-304L)"
                className="px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newPartName}
                onChange={(e) => setNewPartName(e.target.value)}
                placeholder="Désignation pièce..."
                className="sm:col-span-2 px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newPartMat}
                onChange={(e) => setNewPartMat(e.target.value)}
                placeholder="Matière"
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <select
                value={newPartProj}
                onChange={(e) => setNewPartProj(e.target.value)}
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.refCode}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={newPartQty}
                  onChange={(e) => setNewPartQty(e.target.value)}
                  className="w-16 px-2 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  + Pièce
                </button>
              </div>
            </form>
          </div>

          {/* 2. Stock & 3. Shipments side-by-side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Stock */}
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-950 inline-flex items-center gap-2">
                <Boxes className="w-4 h-4 text-amber-700" />
                Stocks Matières &amp; Composants ({state.stock.length})
              </h3>

              <div className="divide-y divide-slate-200">
                {state.stock.map((item) => {
                  const isLow = item.qty <= item.minQty;
                  return (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-950 truncate">{item.name}</p>
                        <p className="text-[11px] font-mono text-slate-700">
                          {item.sku} · {item.location} · Mini {item.minQty} {item.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isLow && (
                          <span className="text-[11px] font-extrabold text-red-700">
                            Seuil!
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, -1)}
                          className="w-7 h-7 font-bold border border-slate-300 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          -
                        </button>
                        <span
                          className={`w-14 text-center font-mono font-extrabold tabular-nums ${
                            isLow ? 'text-red-700' : 'text-slate-950'
                          }`}
                        >
                          {item.qty} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, 1)}
                          className="w-7 h-7 font-bold border border-slate-300 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddStock} className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newStockSku}
                  onChange={(e) => setNewStockSku(e.target.value)}
                  placeholder="Code SKU"
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={newStockName}
                  onChange={(e) => setNewStockName(e.target.value)}
                  placeholder="Article stock..."
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  + Article
                </button>
              </form>
            </div>

            {/* Transports */}
            <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-slate-950 inline-flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-700" />
                Transports &amp; Expéditions ({state.shipments.length})
              </h3>

              <div className="divide-y divide-slate-200">
                {state.shipments.map((sh) => {
                  const proj = state.projects.find((p) => p.id === sh.projectId);
                  return (
                    <div
                      key={sh.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-950 truncate">
                          {sh.direction === 'outbound' ? 'Expédition Client' : 'Appro Amont'} ·{' '}
                          {sh.destination}
                        </p>
                        <p className="text-[11px] font-mono text-slate-700">
                          {sh.trackingRef} · {sh.carrier} · {proj?.refCode ?? ''} · ETA {sh.eta}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdvanceShipment(sh.id)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded border shrink-0 cursor-pointer ${
                          sh.status === 'delivered'
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                            : sh.status === 'in_transit'
                            ? 'bg-sky-100 border-sky-400 text-sky-900'
                            : 'bg-amber-100 border-amber-400 text-amber-900'
                        }`}
                      >
                        {sh.status === 'delivered'
                          ? 'Livré'
                          : sh.status === 'in_transit'
                          ? 'En transit'
                          : 'Préparation'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddShipment} className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={newShipDir}
                  onChange={(e) => setNewShipDir(e.target.value as 'outbound' | 'inbound')}
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="outbound">Client (Aval)</option>
                  <option value="inbound">Fournisseur (Amont)</option>
                </select>
                <input
                  type="text"
                  value={newShipDest}
                  onChange={(e) => setNewShipDest(e.target.value)}
                  placeholder="Destination / Site..."
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  + Transport
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CONFIGURABLE KPIs (GROUPED BY R-PROJECT CATEGORY) */}
      {activeTab === 'kpis' && (
        <div className="space-y-6">
          {/* Top KPI Summary Bar */}
          <div className="bg-white border border-slate-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-950">
                Tableau de Bord KPI R-Project &amp; Supply Chain ({state.kpis.length} indicateurs)
              </h2>
              <p className="text-xs text-slate-600">
                Indicateurs calculés automatiquement depuis vos dossiers, BE, Prénomenclature, Stock Chine/EU, Ordo et OTD — cibles 100 % paramétrables.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('flux_ppt')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Simuler dans Jumeau Entreprise (Flux)</span>
            </button>
          </div>

          {(
            ['Commerce', 'BE & Études', 'Supply Chain', 'Production & OTD'] as const
          ).map((cat) => {
            const catKpis = state.kpis.filter(
              (k) => (k.category ?? 'Production & OTD') === cat
            );
            if (catKpis.length === 0) return null;
            return (
              <section key={cat} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-300 pb-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    {cat} ({catKpis.length} KPI)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {catKpis.map((kpi) => {
                    const current =
                      kpi.isAutoComputed && kpi.autoKey
                        ? computedKpiValues[kpi.autoKey] ?? 0
                        : kpi.customValue ?? 0;
                    const isOk = kpi.higherIsBetter
                      ? current >= kpi.target
                      : current <= kpi.target;
                    const ratioPct = kpi.higherIsBetter
                      ? Math.min(100, Math.round((current / Math.max(0.1, kpi.target)) * 100))
                      : Math.min(100, Math.round((kpi.target / Math.max(0.1, current)) * 100));
                    const decimals =
                      kpi.unit === 'k€' ||
                      kpi.unit === 'ind.' ||
                      kpi.unit === 'h' ||
                      kpi.autoKey === 'fnc_rate_pct'
                        ? 1
                        : 0;

                    return (
                      <div
                        key={kpi.id}
                        className="bg-white border border-slate-300 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-700 leading-snug">
                              {kpi.label}
                            </p>
                            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 mt-1">
                              {current.toFixed(decimals)} {kpi.unit}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 ${
                              isOk ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isOk ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Atteint
                              </>
                            ) : (
                              <>
                                <PackageCheck className="w-3.5 h-3.5" />
                                Vigilance
                              </>
                            )}
                          </span>
                        </div>

                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${isOk ? 'bg-emerald-600' : 'bg-amber-600'}`}
                            style={{ width: `${ratioPct}%` }}
                          />
                        </div>

                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
                            <span>Cible :</span>
                            <input
                              type="number"
                              step={decimals === 1 ? '0.1' : '1'}
                              value={kpi.target}
                              onChange={(e) =>
                                handleUpdateKpiTarget(kpi.id, parseFloat(e.target.value) || 0)
                              }
                              className="w-16 px-2 py-1 text-xs font-mono font-bold text-slate-950 bg-slate-50 border border-slate-300 rounded"
                            />
                            <span>{kpi.unit}</span>
                          </label>

                          {!kpi.isAutoComputed && (
                            <label className="flex items-center gap-1 font-semibold text-slate-700">
                              <span>Val :</span>
                              <input
                                type="number"
                                step={decimals === 1 ? '0.1' : '1'}
                                value={kpi.customValue ?? 0}
                                onChange={(e) =>
                                  handleUpdateKpiCustomVal(
                                    kpi.id,
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-14 px-2 py-1 text-xs font-mono font-bold text-slate-950 bg-slate-50 border border-slate-300 rounded"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Add Custom KPI */}
          <form
            onSubmit={handleAddKpi}
            className="bg-white border border-slate-300 rounded-xl p-5 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Ajouter un indicateur KPI personnalisé
              </label>
              <input
                type="text"
                value={newKpiLabel}
                onChange={(e) => setNewKpiLabel(e.target.value)}
                placeholder="Ex: Taux de transformation Devis → Commande..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Catégorie
              </label>
              <select
                value={newKpiCat}
                onChange={(e) =>
                  setNewKpiCat(e.target.value as NonNullable<OpsKpiConfig['category']>)
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
              >
                <option value="Commerce">Commerce</option>
                <option value="BE & Études">BE &amp; Études</option>
                <option value="Supply Chain">Supply Chain</option>
                <option value="Production & OTD">Production &amp; OTD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Valeur
              </label>
              <input
                type="number"
                value={newKpiVal}
                onChange={(e) => setNewKpiVal(e.target.value)}
                className="w-20 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Cible
              </label>
              <input
                type="number"
                value={newKpiTarget}
                onChange={(e) => setNewKpiTarget(e.target.value)}
                className="w-20 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Unité
              </label>
              <input
                type="text"
                value={newKpiUnit}
                onChange={(e) => setNewKpiUnit(e.target.value)}
                className="w-16 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
            >
              + Ajouter KPI
            </button>
          </form>

          {/* Pareto 80/20, DPMO & Cp/Cpk linked to industrial studies */}
          <div className="pt-4 border-t border-slate-300">
            <QualityIndicatorsPanel />
          </div>
        </div>
      )}

      {/* TAB 6: INTERACTIVE EU / CHINA FLUX SCHEMA & MODIFIABLE PPTX EXPORT */}
      {activeTab === 'flux_ppt' && (
        <FluxSchemaView
          opsState={state}
          selectedProjectId={selectedProjectId}
          onSelectProjectId={setSelectedProjectId}
          onNavigateHubTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* NEW PROJECT MODAL */}
      {newProjModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-300 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
              <h2 className="text-base font-bold">Nouvelle affaire / dossier flux</h2>
              <button
                type="button"
                onClick={() => setNewProjModalOpen(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              {studies.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Pré-remplir depuis une étude Interactive Product (optionnel)
                  </label>
                  <select
                    value={npStudyId}
                    onChange={(e) => {
                      setNpStudyId(e.target.value);
                      const st = studies.find((s) => s.id === e.target.value);
                      if (st) {
                        setNpTitle(st.projectName);
                        setNpResin(st.material);
                        setNpNozzles(String(st.nozzleCount));
                      }
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                  >
                    <option value="">Saisie manuelle</option>
                    {studies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.projectName} ({s.material} · Buse {s.nozzleLetter})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Intitulé du projet *
                </label>
                <input
                  type="text"
                  required
                  value={npTitle}
                  onChange={(e) => setNpTitle(e.target.value)}
                  placeholder="Ex: Bloc chaud 8P Collecteur PA66"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Client
                  </label>
                  <input
                    type="text"
                    value={npClient}
                    onChange={(e) => setNpClient(e.target.value)}
                    placeholder="Ex: Plastic Omnium"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Gamme HotRunner
                  </label>
                  <select
                    value={npFamily}
                    onChange={(e) => setNpFamily(e.target.value as OpsProductFamilyKey)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="optimax">OPTIMAX</option>
                    <option value="modulflow">MODULFLOW</option>
                    <option value="stepflow">STEPFLOW</option>
                    <option value="lateral_nozzle">LATERAL NOZZLE</option>
                    <option value="bi_material">BI-MATERIAL</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Colonne initiale
                  </label>
                  <select
                    value={npColId}
                    onChange={(e) => setNpColId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {state.columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Priorité
                  </label>
                  <select
                    value={npPriority}
                    onChange={(e) =>
                      setNpPriority(e.target.value as 'high' | 'normal' | 'low')
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="high">Urgent</option>
                    <option value="normal">Normal</option>
                    <option value="low">Bas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Montant (€)
                  </label>
                  <input
                    type="number"
                    value={npValueEur}
                    onChange={(e) => setNpValueEur(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Livraison prévue
                  </label>
                  <input
                    type="date"
                    value={npDueDate}
                    onChange={(e) => setNpDueDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Résine
                  </label>
                  <input
                    type="text"
                    value={npResin}
                    onChange={(e) => setNpResin(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Nb points
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={npNozzles}
                    onChange={(e) => setNpNozzles(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewProjModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                >
                  Créer l’affaire
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT DETAIL MODAL */}
      {detailProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-300 rounded-xl w-full max-w-xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-sky-400">
                  {detailProject.refCode} · {detailProject.client}
                </p>
                <h2 className="text-base font-bold">{detailProject.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailProjectId(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-800">Colonne actuelle</span>
                  <select
                    value={detailProject.columnId}
                    onChange={(e) =>
                      moveProjectToColumn(detailProject.id, e.target.value)
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    {state.columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-800">Livraison cible</span>
                  <input
                    type="date"
                    value={detailProject.dueDate}
                    onChange={(e) =>
                      handleUpdateProject(detailProject.id, {
                        dueDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-bold text-slate-800">Notes dossier</label>
                <textarea
                  rows={3}
                  value={detailProject.notes ?? ''}
                  onChange={(e) =>
                    handleUpdateProject(detailProject.id, { notes: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleDeleteProject(detailProject.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer l’affaire</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDetailProjectId(null)}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
