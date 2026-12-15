import PptxGenJS from 'pptxgenjs';
import {
  computeStudyCrossAnalysis,
  type EnterpriseTwinInput,
  type EnterpriseTwinResult,
  type FluxCustomTexts,
  type FluxEdge,
  type FluxLane,
  type FluxNode,
  type FluxScenarioMeta,
  type RProjectScreenMap,
  type StudyCrossInput,
  type StudyCrossResult,
  type ValidationLoopSpec,
} from '../data/defaultFluxSchema';

export interface ExportFluxPptxParams {
  lanes: FluxLane[];
  nodes: FluxNode[];
  edges: FluxEdge[];
  validationLoops: ValidationLoopSpec[];
  scenarios: FluxScenarioMeta[];
  screenMaps: RProjectScreenMap[];
  activeScenarioLabel: string;
  selectedProjectLabel: string;
  studyInput: StudyCrossInput;
  studyResult: StudyCrossResult;
  enterpriseTwin?: {
    input: EnterpriseTwinInput;
    result: EnterpriseTwinResult;
  };
  customTexts?: FluxCustomTexts;
  twinSummary: {
    activeProjects: number;
    partsInShop: number;
    lowStockAlerts: number;
    activeShipments: number;
    otdPct: number;
  };
}

interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function exportFluxSchemaToPptx({
  lanes,
  nodes,
  edges,
  validationLoops,
  scenarios,
  screenMaps,
  activeScenarioLabel,
  selectedProjectLabel,
  studyInput,
  studyResult,
  enterpriseTwin,
  customTexts,
  twinSummary,
}: ExportFluxPptxParams): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
  pptx.author = 'HotRunner · A. Ottaviani / A. Chakroun';
  pptx.company = 'HotRunner Systems';
  pptx.subject = 'Flux Global Supply Chain, Suivi BE, Boucles Validation & Jumeau Numérique';
  pptx.title = 'HotRunner — Schéma Flux Global & Temps d’Étude BE (Modifiable)';

  const dateStr = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const addHeader = (
    slide: PptxGenJS.Slide,
    title: string,
    subtitle: string,
    pageNum: string
  ) => {
    slide.background = { color: 'F8FAFC' };
    slide.addShape('rect', {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.64,
      fill: { color: '0B192C' },
      line: { color: '0B192C', width: 0 },
    });
    slide.addText(title, {
      x: 0.28,
      y: 0.08,
      w: 11.4,
      h: 0.3,
      fontSize: 15,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Calibri',
    });
    slide.addText(subtitle, {
      x: 0.28,
      y: 0.36,
      w: 11.4,
      h: 0.22,
      fontSize: 9.5,
      color: '93C5FD',
      fontFace: 'Calibri',
    });
    slide.addText(pageNum, {
      x: 12.1,
      y: 0.16,
      w: 1.0,
      h: 0.32,
      fontSize: 10,
      bold: true,
      color: 'E2E8F0',
      align: 'right',
      fontFace: 'Calibri',
    });
  };

  // =========================================================================
  // SLIDE 1: ARCHITECTURE SUPPLY CHAIN GLOBALE (APPROS CN/EU + TRANSPORT <-> HOTRUNNER <-> TIER 1 INJECTION)
  // =========================================================================
  const s1 = pptx.addSlide();
  addHeader(
    s1,
    'HotRunner — Architecture Supply Chain Globale : Double Flux Chine / Europe & TIER 1 Injection',
    `R-Project 2018 ↔ CEGID V16 ↔ Jumeau Numérique · Affaire focus : ${selectedProjectLabel} · ${dateStr}`,
    '1 / 5'
  );

  // Top Macro Arrow: FLUX PHYSIQUES
  s1.addText(
    customTexts?.topPhysicalArrow ??
      'FLUX PHYSIQUES (Appros Chine ~2 j + Transport CN→EU & Appros Europe 2–6 mois · Montage · Mouliste · Usine Injection TIER 1)',
    {
    shape: 'rightArrow',
    x: 0.45,
    y: 0.86,
    w: 12.43,
    h: 0.56,
    fill: { color: 'FEF9C3' },
    line: { color: 'CA8A04', width: 1.4 },
    align: 'center',
    valign: 'middle',
    fontSize: 10.5,
    bold: true,
    color: '713F12',
    fontFace: 'Calibri',
  });

  // 5 Multi-tier Network Pillars
  const tiers = [
    {
      badge: 'Fournisseurs Chinois + EU',
      badgeColor: 'D97706',
      fill: 'FFFBEB',
      border: 'B45309',
      title: '2 Filières d’Approvisionnement',
      items:
        '• Chine (YUDO Suzhou) : Appro ~2 j\n• Europe (France / UE) : Appro 2 à 6 mois\n• Aciers 1.2312 / 304L, résistances\n• Prénomenclature anticipée dès Ind A',
    },
    {
      badge: 'Transport & Transit CN→EU',
      badgeColor: '0284C7',
      fill: 'F0F9FF',
      border: '0369A1',
      title: 'Poids Délai & Coût Transport',
      items:
        '• Maritime CN→EU : ~35 j (coût modéré)\n• Mixte : ~18 j / Aérien urgence : ~6 j\n• Route Europe : 2–4 j (coût faible)\n• Arbitrage OTD vs coût logistique',
    },
    {
      badge: customTexts?.centerTitle ?? 'ENTREPRISE · HotRunner',
      badgeColor: '0B192C',
      fill: 'DBEAFE',
      border: '1D4ED8',
      title: 'Cœur Ingénierie & Indus.',
      items:
        '• Commerce EU & Chine\n• Resp. BE (Tri) → BE FR / BE CN\n• Pôle Lancement FR & Achats\n• Usinage & Montage FR · Suzhou · PT',
    },
    {
      badge: customTexts?.moldmakerTitle ?? 'Mouliste (Outilleur)',
      badgeColor: '2563EB',
      fill: 'EFF6FF',
      border: '1D4ED8',
      title: `Moulistes (${customTexts?.moldmakerSubtitle ?? 'FR / IT / PT'})`,
      items:
        '• France, Portugal, Italie, EU\n• Échanges Indices 0/A/B/C\n• Envoi Plaque Moule RSI\n• Intégration bloc chaud & essais',
    },
    {
      badge: customTexts?.tier1Title ?? 'TIER 1 · Équipementier Rang 1',
      badgeColor: '059669',
      fill: 'ECFDF5',
      border: '047857',
      title: customTexts?.tier1Subtitle ?? 'Usine Plastique Injection → OEM',
      items:
        `• ${customTexts?.tier1Clients ?? 'OP Mobility, Forvia, Valeo, Stellantis'}\n• Presses injection & silos résine\n• Cahier des charges matière / bar\n• Production série, OTD & SAV`,
    },
  ];

  const tierX0 = 0.4;
  const tierW = 2.15;
  const tierStep = 2.59;
  const tierY = 1.66;
  const tierH = 3.55;

  tiers.forEach((t, idx) => {
    const tx = tierX0 + idx * tierStep;

    s1.addText(t.badge, {
      shape: 'roundRect',
      rectRadius: 0.08,
      x: tx,
      y: tierY,
      w: tierW,
      h: 0.36,
      fill: { color: t.badgeColor },
      line: { color: t.badgeColor, width: 1 },
      align: 'center',
      valign: 'middle',
      fontSize: 9.5,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Calibri',
    });

    s1.addText(
      [
        { text: `${t.title}\n\n`, options: { bold: true, fontSize: 10.5, color: '0F172A' } },
        { text: t.items, options: { fontSize: 9, color: '1E293B' } },
      ],
      {
        shape: 'roundRect',
        rectRadius: 0.06,
        x: tx,
        y: tierY + 0.44,
        w: tierW,
        h: tierH - 0.44,
        fill: { color: t.fill },
        line: { color: t.border, width: idx === 2 ? 2.2 : 1.3 },
        align: 'left',
        valign: 'top',
        fontFace: 'Calibri',
        margin: [8, 9, 8, 9],
      }
    );

    if (idx < tiers.length - 1) {
      s1.addShape('line', {
        x: tx + tierW + 0.03,
        y: tierY + 1.95,
        w: 0.38,
        h: 0.01,
        line: {
          color: 'EA580C',
          width: 2.6,
          beginArrowType: 'triangle',
          endArrowType: 'triangle',
        },
      });
      s1.addText('Phys.\nInfo.\nFin.', {
        x: tx + tierW + 0.01,
        y: tierY + 1.38,
        w: 0.42,
        h: 0.5,
        fontSize: 6.5,
        bold: true,
        color: 'C2410C',
        align: 'center',
        fontFace: 'Calibri',
      });
    }
  });

  // Bottom Macro Arrow: FLUX D'INFORMATIONS (Right -> Left via flipH)
  s1.addText(
    "FLUX D'INFORMATIONS, COMMANDES & BOUCLES BE (Cde Client → Indices 0/A/B → Prénomenclature → Achats CEGID)",
    {
      shape: 'rightArrow',
      flipH: true,
      x: 0.45,
      y: 5.45,
      w: 12.43,
      h: 0.56,
      fill: { color: 'E0F2FE' },
      line: { color: '0284C7', width: 1.4 },
      align: 'center',
      valign: 'middle',
      fontSize: 10.5,
      bold: true,
      color: '0C4A6E',
      fontFace: 'Calibri',
    }
  );

  // Live Enterprise Digital Twin Strip on Slide 1
  const kpiCardsS1 = enterpriseTwin
    ? [
        {
          label: 'Flux Commande / Lancé',
          val: `${enterpriseTwin.result.pointsCdeMonth} / ${enterpriseTwin.result.pointsLaunchedMonth} pts`,
          c: '0B192C',
        },
        {
          label: 'Charge BE (FR + CN)',
          val: `${enterpriseTwin.result.beLoadPct}% (${enterpriseTwin.input.beEngineersCount} Tech)`,
          c: enterpriseTwin.result.beLoadPct >= 98 ? 'DC2626' : '1D4ED8',
        },
        {
          label: 'Mix Suzhou / Manquants',
          val: `${enterpriseTwin.input.chinaSharePct}% CN · ${enterpriseTwin.result.shortageRatePct}%`,
          c: 'D97706',
        },
        {
          label: 'Cycle & Goulot',
          val: `${enterpriseTwin.result.avgEndToEndDays} j (${enterpriseTwin.result.bottleneckLoadPct}%)`,
          c: '0F766E',
        },
        {
          label: 'OTD Projeté Entreprise',
          val: `${enterpriseTwin.result.projectedOtdPct.toFixed(1)} %`,
          c: enterpriseTwin.result.projectedOtdPct >= 90 ? '15803D' : 'D97706',
        },
      ]
    : [
        { label: 'Affaires actives', val: `${twinSummary.activeProjects} dossiers`, c: '0B192C' },
        { label: 'Pièces atelier / CNC', val: `${twinSummary.partsInShop} pièces`, c: '1D4ED8' },
        { label: 'Alertes Stock Mini', val: `${twinSummary.lowStockAlerts} alertes`, c: 'D97706' },
        { label: 'Transports actifs', val: `${twinSummary.activeShipments} flux`, c: '0F766E' },
        { label: 'OTD Délai Client', val: `${twinSummary.otdPct.toFixed(0)} %`, c: '15803D' },
      ];
  kpiCardsS1.forEach((k, i) => {
    const kx = 0.45 + i * 2.52;
    s1.addText(
      [
        { text: `${k.label}\n`, options: { fontSize: 8.5, color: '475569' } },
        { text: k.val, options: { fontSize: 11.5, bold: true, color: k.c } },
      ],
      {
        shape: 'roundRect',
        rectRadius: 0.06,
        x: kx,
        y: 6.22,
        w: 2.35,
        h: 0.78,
        fill: { color: 'FFFFFF' },
        line: { color: 'CBD5E1', width: 1 },
        align: 'center',
        valign: 'middle',
        fontFace: 'Calibri',
      }
    );
  });

  // =========================================================================
  // SLIDE 2: SWIMLANE FLOWCHART R-PROJECT (AVEC BOUCLES DE VALIDATION)
  // =========================================================================
  const s2 = pptx.addSlide();
  addHeader(
    s2,
    'Cartographie Opérationnelle R-Project : Tri BE, Boucles Validation, Lancement FR & Montage Suzhou',
    `Vue active : ${activeScenarioLabel} · Tous les blocs et flèches sont modifiables sous PowerPoint`,
    '2 / 5'
  );

  const stageHeaders = [
    '1. Commande',
    '2. Tri BE',
    '3. Étude BE',
    '4. Clients',
    '5. Pré-Nomencl. & Achat',
    '6. Pôle Lancement',
    '7. Montage',
    '8. Expédition → Client',
  ];

  const laneLabelX = 0.18;
  const laneLabelW = 1.44;
  const canvasX = 1.7;
  const colW = 1.32;
  const colStep = 1.43;

  stageHeaders.forEach((lbl, idx) => {
    const cx = canvasX + idx * colStep;
    s2.addText(lbl, {
      x: cx,
      y: 0.7,
      w: colW,
      h: 0.22,
      align: 'center',
      fontSize: 8.5,
      bold: true,
      color: '334155',
      fontFace: 'Calibri',
      fill: { color: 'E2E8F0' },
      shape: 'roundRect',
      rectRadius: 0.08,
    });
  });

  const laneHeights = [1.06, 1.06, 0.74, 1.06, 1.06, 1.06];
  const laneGap = 0.045;
  const laneTops: number[] = [];
  let cursorY = 0.96;
  lanes.forEach((_, idx) => {
    laneTops.push(cursorY);
    cursorY += (laneHeights[idx] ?? 1.04) + laneGap;
  });

  lanes.forEach((lane, idx) => {
    const ly = laneTops[idx];
    const lh = laneHeights[idx] ?? 1.04;

    s2.addShape('roundRect', {
      x: canvasX - 0.05,
      y: ly,
      w: 11.5,
      h: lh,
      rectRadius: 0.04,
      fill: { color: lane.bgHex },
      line: { color: 'CBD5E1', width: 0.75 },
    });

    s2.addText(
      [
        { text: `${lane.label}\n`, options: { bold: true, fontSize: 9.2, color: 'FFFFFF' } },
        { text: lane.sublabel, options: { fontSize: 7.2, color: 'E2E8F0' } },
      ],
      {
        shape: 'roundRect',
        rectRadius: 0.06,
        x: laneLabelX,
        y: ly,
        w: laneLabelW,
        h: lh,
        fill: { color: lane.accentHex },
        line: { color: lane.accentHex, width: 0.75 },
        align: 'center',
        valign: 'middle',
        fontFace: 'Calibri',
        margin: [2, 4, 2, 4],
      }
    );
  });

  const nodeBoxes: Record<string, BoxRect> = {};

  nodes.forEach((node) => {
    const laneIdx = lanes.findIndex((l) => l.id === node.laneId);
    if (laneIdx === -1) return;
    const ly = laneTops[laneIdx];
    const lh = laneHeights[laneIdx] ?? 1.04;

    const siblingsInSameCell = nodes.filter(
      (n) => n.laneId === node.laneId && n.col === node.col
    );
    const hasTwoInLane =
      siblingsInSameCell.length > 1 ||
      nodes.some((n) => n.laneId === node.laneId && (n.rowOffset ?? 0) > 0);

    const x = canvasX + node.col * colStep;
    const w = colW;
    const padY = 0.045;
    let y = ly + padY;
    let h = lh - padY * 2;

    if (hasTwoInLane && siblingsInSameCell.length > 1) {
      const subH = (lh - padY * 3) / 2;
      const offsetIdx = node.rowOffset ?? 0;
      y = ly + padY + offsetIdx * (subH + padY);
      h = subH;
    } else if (hasTwoInLane && lh > 0.9) {
      h = lh * 0.72;
      y = ly + (lh - h) / 2;
    }

    nodeBoxes[node.id] = { x, y, w, h };

    s2.addText(
      [
        {
          text: `${node.title}\n`,
          options: { bold: true, fontSize: 8.3, color: '0F172A' },
        },
        {
          text: `${node.actor} · ${node.durationHint}\n`,
          options: { bold: true, fontSize: 6.7, color: node.borderHex },
        },
        {
          text: `${node.toolScreen}`,
          options: { fontSize: 6.2, color: '475569', italic: true },
        },
      ],
      {
        shape: 'roundRect',
        rectRadius: 0.07,
        x,
        y,
        w,
        h,
        fill: { color: node.fillHex },
        line: { color: node.borderHex, width: 1.4 },
        align: 'center',
        valign: 'middle',
        fontFace: 'Calibri',
        margin: [2, 3, 2, 3],
      }
    );
  });

  edges.forEach((edge) => {
    const fromBox = nodeBoxes[edge.from];
    const toBox = nodeBoxes[edge.to];
    if (!fromBox || !toBox) return;

    const sameCol = Math.abs(fromBox.x - toBox.x) < 0.05;
    let x1: number;
    let y1: number;
    let x2: number;
    let y2: number;

    if (sameCol) {
      x1 = fromBox.x + fromBox.w / 2;
      y1 = fromBox.y + fromBox.h;
      x2 = toBox.x + toBox.w / 2;
      y2 = toBox.y;
    } else {
      x1 = fromBox.x + fromBox.w;
      y1 = fromBox.y + fromBox.h / 2;
      x2 = toBox.x;
      y2 = toBox.y + toBox.h / 2;
    }

    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);

    s2.addShape('line', {
      x: minX,
      y: minY,
      w: Math.max(0.01, dx),
      h: Math.max(0.01, dy),
      flipH: x2 < x1,
      flipV: y2 < y1,
      line: {
        color: edge.colorHex,
        width: 1.6,
        dashType: edge.dashed ? 'dash' : 'solid',
        beginArrowType: edge.bidirectional ? 'triangle' : 'none',
        endArrowType: 'triangle',
      },
    });

    if (edge.label) {
      const lx = (x1 + x2) / 2 - 0.36;
      const ly = (y1 + y2) / 2 - 0.1;
      s2.addText(edge.label, {
        x: lx,
        y: ly,
        w: 0.72,
        h: 0.18,
        fontSize: 6.2,
        bold: true,
        color: edge.colorHex,
        fill: { color: 'FFFFFF', transparency: 10 },
        align: 'center',
        valign: 'middle',
        fontFace: 'Calibri',
      });
    }
  });

  s2.addText(
    'Boucles de validation : B1 Données BE ↔ Commerce · B2 Tech Pro ↔ Vérificateur · B3 BE ↔ Client (Ind 0/A/B/C) · B4 Prénomenclature ↔ Appro/Dotation · B5 Ordo / Ctrl OK / FNC.',
    {
      x: 0.2,
      y: 7.22,
      w: 12.9,
      h: 0.22,
      fontSize: 8.2,
      color: '475569',
      fontFace: 'Calibri',
    }
  );

  // =========================================================================
  // SLIDE 3: CROISEMENT TEMPS D'ÉTUDE BE × BOUCLES VALIDATION × DÉLAI GLOBAL
  // =========================================================================
  const s3 = pptx.addSlide();
  addHeader(
    s3,
    "Croisement Temps d'Étude BE × Nb Points × Boucles Validation & Chemin Critique",
    `Simulation connectée (${studyInput.nozzleCount} pts · ${studyInput.diClass} · ${studyInput.beOffice} · ${studyInput.clientIterations} allers-retours Ind.) — Graphique & tableaux natifs`,
    '3 / 5'
  );

  // Native editable PowerPoint Bar Chart: Study Hours across Points & Validation Loops
  const pointBuckets = [2, 4, 8, 16, 24];
  const chartData = [0, 1, 2].map((iterCount) => ({
    name: iterCount === 0 ? 'Ind 0 (0 boucle)' : iterCount === 1 ? 'Ind A (1 boucle)' : 'Ind B (2 boucles)',
    labels: pointBuckets.map((p) => `${p} pts`),
    values: pointBuckets.map(
      (p) =>
        computeStudyCrossAnalysis({
          ...studyInput,
          nozzleCount: p,
          clientIterations: iterCount,
        }).totalBeHours
    ),
  }));

  s3.addChart(pptx.ChartType.bar, chartData, {
    x: 0.35,
    y: 0.9,
    w: 6.3,
    h: 3.35,
    barDir: 'col',
    barGrouping: 'clustered',
    chartColors: ['1D4ED8', 'D97706', 'DC2626'],
    showLegend: true,
    legendPos: 'b',
    showTitle: true,
    title: `Temps d'étude BE (heures) selon Nb Points & Boucles Indices (${studyInput.diClass})`,
    titleFontSize: 10.5,
    valAxisTitle: 'Heures BE totales',
    showValAxisTitle: true,
    valAxisTitleFontSize: 9,
    catAxisLabelFontSize: 9,
    valAxisLabelFontSize: 8.5,
    dataLabelFormatCode: '#,##0.0',
    showValue: true,
    dataLabelFontSize: 7.5,
  });

  // Right: Current Affaire Critical Path Table
  const cpRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Phase du Chemin Critique', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Responsable', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Durée (j)', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF', align: 'right' } },
      { text: 'Gain Recouv.', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF', align: 'right' } },
    ],
    ...studyResult.criticalPathBreakdown.map((step, idx) => {
      const bg = idx % 2 === 0 ? 'FFFFFF' : 'F1F5F9';
      return [
        { text: step.step, options: { bold: true, fill: { color: bg }, color: '0F172A' } },
        { text: step.owner, options: { fill: { color: bg }, color: '334155' } },
        { text: `${step.days} j`, options: { fill: { color: bg }, color: '0F172A', bold: true, align: 'right' as const } },
        {
          text: step.parallelGainDays > 0 ? `-${step.parallelGainDays} j` : '—',
          options: {
            fill: { color: bg },
            color: step.parallelGainDays > 0 ? '059669' : '94A3B8',
            bold: step.parallelGainDays > 0,
            align: 'right' as const,
          },
        },
      ];
    }),
    [
      { text: 'TOTAL CHEMIN CRITIQUE', options: { bold: true, fill: { color: 'DBEAFE' }, color: '1E3A8A' } },
      { text: `${studyInput.destination}`, options: { bold: true, fill: { color: 'DBEAFE' }, color: '1E3A8A' } },
      {
        text: `${studyResult.totalLeadTimeDays} j ouvrés`,
        options: { bold: true, fill: { color: 'DBEAFE' }, color: '1E3A8A', align: 'right' as const },
      },
      {
        text: `-${studyResult.earlyPreBomOverlapDaysSaved} j`,
        options: { bold: true, fill: { color: 'DCFCE7' }, color: '15803D', align: 'right' as const },
      },
    ],
  ];

  s3.addTable(cpRows, {
    x: 6.85,
    y: 0.9,
    w: 6.13,
    colW: [2.45, 1.65, 1.0, 1.03],
    fontSize: 8.8,
    fontFace: 'Calibri',
    border: { type: 'solid', pt: 0.75, color: 'CBD5E1' },
    valign: 'middle',
    margin: [4, 5, 4, 5],
  });

  // Bottom KPI cards for Study Hours Breakdown
  const studyCards = [
    {
      title: 'Charge BE Totale',
      val: `${studyResult.totalBeHours.toFixed(1)} h`,
      sub: `${studyResult.beEngineerWeekLoadPct}% d’une semaine Tech Pro (39h)`,
      fill: 'EEF2FF',
      border: '4338CA',
    },
    {
      title: 'Dont Boucles Indices',
      val: `+${studyResult.iterationReworkHours.toFixed(1)} h BE`,
      sub: `+${studyResult.clientWaitDays} j d’attente retour client`,
      fill: 'FEF3C7',
      border: 'D97706',
    },
    {
      title: 'Gain Prénomenclature',
      val: `-${studyResult.earlyPreBomOverlapDaysSaved} j ouvrés`,
      sub: studyInput.earlyPreBom ? 'Activée dès Ind A (recouvrement)' : 'Désactivée (séquentiel)',
      fill: 'F5F3FF',
      border: '7C3AED',
    },
    {
      title: 'Délai Global Bout-en-Bout',
      val: `${studyResult.totalLeadTimeDays} j (${(studyResult.totalLeadTimeDays / 5).toFixed(1)} sem)`,
      sub: `Destination : ${studyInput.destination}`,
      fill: 'ECFDF5',
      border: '059669',
    },
  ];

  studyCards.forEach((sc, idx) => {
    const cx = 0.35 + idx * 3.22;
    s3.addText(
      [
        { text: `${sc.title}\n`, options: { fontSize: 9, bold: true, color: '475569' } },
        { text: `${sc.val}\n`, options: { fontSize: 15, bold: true, color: sc.border } },
        { text: sc.sub, options: { fontSize: 8.5, color: '1E293B' } },
      ],
      {
        shape: 'roundRect',
        rectRadius: 0.06,
        x: cx,
        y: 4.55,
        w: 3.05,
        h: 1.35,
        fill: { color: sc.fill },
        line: { color: sc.border, width: 1.5 },
        align: 'center',
        valign: 'middle',
        fontFace: 'Calibri',
        margin: [6, 8, 6, 8],
      }
    );
  });

  s3.addText(studyResult.otdComment, {
    shape: 'roundRect',
    rectRadius: 0.04,
    x: 0.35,
    y: 6.12,
    w: 12.63,
    h: 0.52,
    fill: { color: 'FFFFFF' },
    line: { color: '94A3B8', width: 1 },
    align: 'center',
    valign: 'middle',
    fontSize: 10,
    bold: true,
    color: '0F172A',
    fontFace: 'Calibri',
  });

  // =========================================================================
  // SLIDE 4: BOUCLES DE VALIDATION (B1..B5) & MATRICE DES SCÉNARIOS
  // =========================================================================
  const s4 = pptx.addSlide();
  addHeader(
    s4,
    'Boucles de Validation R-Project (B1 → B5) & Scénarios Lancement France / Suzhou',
    'Maîtrise des points de blocage BE, Prénomenclature, Appro/Dotation, Ordo & Expéditions EU',
    '4 / 5'
  );

  const loopRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Code', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF', align: 'center' } },
      { text: 'Boucle de validation', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF' } },
      { text: 'Acteurs impliqués', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF' } },
      { text: 'Indicateurs R-Project', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF' } },
      { text: 'Impact BE / Délai', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF', align: 'center' } },
      { text: 'Parade / Bonne pratique', options: { bold: true, fill: { color: '1E293B' }, color: 'FFFFFF' } },
    ],
    ...validationLoops.map((lp, idx) => {
      const bg = idx % 2 === 0 ? 'FFFFFF' : 'F8FAFC';
      return [
        { text: lp.code, options: { bold: true, fill: { color: 'FEF3C7' }, color: '92400E', align: 'center' as const } },
        { text: lp.title, options: { bold: true, fill: { color: bg }, color: '0F172A' } },
        { text: `${lp.fromActor} ↔ ${lp.toActor}`, options: { fill: { color: bg }, color: '334155' } },
        { text: lp.rProjectTrigger, options: { fill: { color: bg }, color: '1D4ED8', bold: true } },
        {
          text: `+${lp.studyTimeImpactHours}h / +${lp.calendarDaysImpact}j`,
          options: { fill: { color: bg }, color: 'B45309', bold: true, align: 'center' as const },
        },
        { text: lp.mitigation, options: { fill: { color: bg }, color: '065F46' } },
      ];
    }),
  ];

  s4.addTable(loopRows, {
    x: 0.35,
    y: 0.85,
    w: 12.63,
    colW: [0.65, 2.35, 2.35, 2.55, 1.35, 3.38],
    fontSize: 8.8,
    fontFace: 'Calibri',
    border: { type: 'solid', pt: 0.75, color: 'CBD5E1' },
    valign: 'middle',
    margin: [4, 5, 4, 5],
  });

  const scenarioRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Scénario Lancement', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Statut R-Project', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Tri BE', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Achats & Fournisseurs', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Montage', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Expédition → Client', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Délai', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF', align: 'center' } },
    ],
    ...scenarios.map((sc, idx) => {
      const bg = idx % 2 === 0 ? 'FFFFFF' : 'F1F5F9';
      return [
        { text: sc.label, options: { bold: true, fill: { color: bg }, color: '0F172A' } },
        { text: sc.rProjectFlag, options: { fill: { color: bg }, color: '0369A1', bold: true } },
        { text: sc.beOwner, options: { fill: { color: bg }, color: '1E293B' } },
        { text: sc.procurement, options: { fill: { color: bg }, color: '1E293B' } },
        { text: sc.assemblySite, options: { fill: { color: bg }, color: '1E293B' } },
        { text: sc.shippingRoute, options: { fill: { color: bg }, color: '065F46', bold: true } },
        { text: sc.leadTimeWeeks, options: { fill: { color: bg }, color: '0F172A', align: 'center' as const } },
      ];
    }),
  ];

  s4.addTable(scenarioRows, {
    x: 0.35,
    y: 4.3,
    w: 12.63,
    colW: [1.9, 1.55, 1.4, 2.35, 1.85, 2.68, 0.9],
    fontSize: 9,
    fontFace: 'Calibri',
    border: { type: 'solid', pt: 0.75, color: 'CBD5E1' },
    valign: 'middle',
    margin: [5, 6, 5, 6],
  });

  // =========================================================================
  // SLIDE 5: CARTOGRAPHIE IT CONNECTÉE (R-PROJECT 2018 <-> CEGID <-> JUMEAU)
  // =========================================================================
  const s5 = pptx.addSlide();
  addHeader(
    s5,
    'Cartographie IT Connectée : R-Project 2018 ↔ CEGID V16 ↔ Jumeau Numérique',
    'Traçabilité complète de la commande commerciale jusqu’au BL client et suivi des stocks Chine / EU',
    '5 / 5'
  );

  const screenRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Étape du flux', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Écran R-Project 2018', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Chemin Menu', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Données & Indicateurs clés', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
      { text: 'Acteurs', options: { bold: true, fill: { color: '0B192C' }, color: 'FFFFFF' } },
    ],
    ...screenMaps.map((m, idx) => {
      const bg = idx % 2 === 0 ? 'FFFFFF' : 'F1F5F9';
      return [
        { text: m.flowStage, options: { bold: true, fill: { color: bg }, color: '0F172A' } },
        { text: m.moduleName, options: { bold: true, fill: { color: bg }, color: '1D4ED8' } },
        { text: m.menuPath, options: { fill: { color: bg }, color: '475569' } },
        { text: m.keyFields, options: { fill: { color: bg }, color: '1E293B' } },
        { text: m.actors, options: { fill: { color: bg }, color: '065F46', bold: true } },
      ];
    }),
  ];

  s5.addTable(screenRows, {
    x: 0.35,
    y: 0.92,
    w: 12.63,
    colW: [2.45, 2.45, 2.0, 3.83, 1.9],
    fontSize: 9.5,
    fontFace: 'Calibri',
    border: { type: 'solid', pt: 0.75, color: 'CBD5E1' },
    valign: 'middle',
    margin: [6, 7, 6, 7],
  });

  s5.addText(
    'Document généré depuis Suite Apps HotRunner (Jumeau Numérique & Flux Connecté) — Toutes les formes, flèches, graphiques et tableaux sont 100 % modifiables sous PowerPoint.',
    {
      x: 0.35,
      y: 7.05,
      w: 12.6,
      h: 0.25,
      fontSize: 8.5,
      color: '64748B',
      fontFace: 'Calibri',
    }
  );

  await pptx.writeFile({
    fileName: `HotRunner_Flux_Global_Jumeau_BE_${dateStr.replace(/\//g, '-')}.pptx`,
  });
}
