import PptxGenJS from 'pptxgenjs';
import {
  computeDecisionMatrixTotals,
  computeMarginMetrics,
  computeParetoSeries,
  type Mission1K2025State,
} from '../data/mission1K2025Data';

const COLORS = {
  navy: '0B192C',
  teal: '0F5C6E',
  tealLight: 'E6F2F4',
  orange: 'D95D1E',
  orangeSoft: 'FFF4E8',
  orangeBorder: 'D97706',
  slate: '334155',
  slateMuted: '64748B',
  line: 'CBD5E1',
  bgSoft: 'EDF4F6',
  white: 'FFFFFF',
  green: '047857',
  blue: '2563EB',
  gold: 'EAB308',
};

const FONT = 'Calibri';
const FONT_TITLE = 'Georgia';

function formatEur(val: number): string {
  return `${val.toLocaleString('fr-FR')} €`;
}

function addSlideChrome(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  eyebrow: string,
  title: string,
  badge: string,
  badgeDesc: string,
  pageNumber: number,
  footer: string,
  showInnerCard = true
) {
  slide.background = { color: COLORS.white };

  slide.addText(eyebrow, {
    x: 0.45,
    y: 0.22,
    w: 11.8,
    h: 0.26,
    fontSize: 9.5,
    bold: true,
    color: COLORS.orange,
    fontFace: FONT,
  });

  slide.addText(title, {
    x: 0.45,
    y: 0.46,
    w: 12.4,
    h: 0.48,
    fontSize: 21,
    bold: true,
    color: COLORS.navy,
    fontFace: FONT_TITLE,
  });

  slide.addShape(pptx.ShapeType.line, {
    x: 0.45,
    y: 0.96,
    w: 12.43,
    h: 0,
    line: { color: COLORS.line, width: 1 },
  });

  if (showInnerCard) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.45,
      y: 1.08,
      w: 12.43,
      h: 5.82,
      rectRadius: 0.1,
      fill: { color: COLORS.bgSoft },
      line: { color: COLORS.line, width: 0.75 },
    });
  }

  if (badge) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 1.24,
      w: 2.15,
      h: 0.42,
      rectRadius: 0.14,
      fill: { color: COLORS.teal },
      line: { color: COLORS.teal, width: 0 },
    });
    slide.addText(badge, {
      x: 0.68,
      y: 1.24,
      w: 2.15,
      h: 0.42,
      fontSize: 10,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
    slide.addText(badgeDesc, {
      x: 2.98,
      y: 1.24,
      w: 9.6,
      h: 0.42,
      fontSize: 11.5,
      color: COLORS.navy,
      valign: 'middle',
      fontFace: FONT,
    });
  }

  slide.addText(footer, {
    x: 0.45,
    y: 7.05,
    w: 10.5,
    h: 0.28,
    fontSize: 8.5,
    color: COLORS.slateMuted,
    fontFace: FONT,
  });

  slide.addText(String(pageNumber), {
    x: 11.8,
    y: 7.05,
    w: 1.08,
    h: 0.28,
    fontSize: 9,
    bold: true,
    color: COLORS.slate,
    align: 'right',
    fontFace: FONT,
  });
}

function addTodoBox(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  slide.addShape(pptx.ShapeType.rect, {
    x,
    y,
    w,
    h,
    fill: { color: COLORS.orangeSoft },
    line: { color: COLORS.orangeBorder, width: 1.2, dashType: 'dash' },
  });
  slide.addText(text, {
    x: x + 0.14,
    y: y + 0.06,
    w: w - 0.28,
    h: h - 0.12,
    fontSize: 9.5,
    color: 'B45309',
    valign: 'middle',
    fontFace: FONT,
  });
}

function buildOnePageToolsSlide(pptx: PptxGenJS, slide: PptxGenJS.Slide, state: Mission1K2025State, pageNumber: number) {
  const margins = computeMarginMetrics(state.costs);
  const pareto = computeParetoSeries(state.pareto.rows);
  const mxTotals = computeDecisionMatrixTotals(state.decider.matrix);

  addSlideChrome(
    pptx,
    slide,
    'BRAINSTORMING → 5 POURQUOI / 5M → PARETO → MATRICE → QQOQCCP & BUDGET SOBRE → GANTT K2025 → 8D',
    'K2025 : Chaîne des outils & synthèse 1 page (modifiable)',
    '',
    '',
    pageNumber,
    state.meta.footer,
    false
  );

  // Top KPI strip (4 compact cards)
  const kpis = [
    { label: 'Cible prix / point', val: `${state.costs.price2024.toLocaleString('fr-FR')} → < ${state.costs.priceTarget.toLocaleString('fr-FR')} €`, sub: `Idéal ${state.costs.priceIdeal.toLocaleString('fr-FR')} € · 5 mois` },
    { label: 'Transport (6 pts)', val: `${formatEur(margins.transportTotal)} (${margins.modulflowTransportPct}–${margins.optimaxTransportPct}%)`, sub: `PT ${state.costs.ptSharePct}% / IT ${state.costs.itSharePct}%` },
    { label: 'Envoi direct PT', val: `−${state.costs.directGainDays}`, sub: 'Même coût · délai critique (13 sem.)' },
    { label: 'Score matrice pondérée', val: `Hybride ${mxTotals.hybridRetained}/5`, sub: `Yudo ${mxTotals.standardYudo} · Sans pl. ${mxTotals.modulflowNoPlate}` },
  ];

  kpis.forEach((k, idx) => {
    const x = 0.45 + idx * 3.16;
    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.06,
      w: 2.98,
      h: 0.72,
      rectRadius: 0.08,
      fill: { color: idx === 0 ? COLORS.navy : COLORS.bgSoft },
      line: { color: idx === 0 ? COLORS.navy : COLORS.line, width: 0.75 },
    });
    slide.addText(k.label, {
      x: x + 0.12,
      y: 1.11,
      w: 2.74,
      h: 0.2,
      fontSize: 8,
      bold: true,
      color: idx === 0 ? '93C5FD' : COLORS.slateMuted,
      fontFace: FONT,
    });
    slide.addText(k.val, {
      x: x + 0.12,
      y: 1.29,
      w: 2.74,
      h: 0.26,
      fontSize: 12.5,
      bold: true,
      color: idx === 0 ? COLORS.white : COLORS.navy,
      fontFace: FONT,
    });
    slide.addText(k.sub, {
      x: x + 0.12,
      y: 1.54,
      w: 2.74,
      h: 0.18,
      fontSize: 7.5,
      color: idx === 0 ? 'CBD5E1' : COLORS.slateMuted,
      fontFace: FONT,
    });
  });

  // LEFT TOP: Pareto des diamètres
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.45,
    y: 1.92,
    w: 5.95,
    h: 2.55,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText(
    state.pareto.isDemoData
      ? '1 · PARETO 80/20 (EXEMPLE FICTIF — À REMPLACER)'
      : '1 · PARETO 80/20 — DIAMÈTRES & COMBINAISONS',
    {
      x: 0.58,
      y: 2.0,
      w: 5.6,
      h: 0.24,
      fontSize: 9.5,
      bold: true,
      color: state.pareto.isDemoData ? COLORS.orange : COLORS.teal,
      fontFace: FONT,
    }
  );

  if (pareto.hasData) {
    const valid = pareto.sorted.filter((r) => typeof r.count === 'number' && r.count > 0).slice(0, 7);
    slide.addChart(
      pptx.ChartType.bar,
      [
        {
          name: 'Nb affaires',
          labels: valid.map((r) => r.label.slice(0, 18)),
          values: valid.map((r) => r.count ?? 0),
        },
      ],
      {
        x: 0.55,
        y: 2.26,
        w: 5.72,
        h: 2.08,
        barDir: 'col',
        showLegend: false,
        showValue: true,
        chartColors: [COLORS.teal],
        catAxisLabelFontSize: 7,
        valAxisLabelFontSize: 7,
        dataLabelFontSize: 7,
        dataLabelColor: COLORS.navy,
      }
    );
  } else {
    addTodoBox(
      pptx,
      slide,
      `À COMPLÉTER — Saisir les quantités d’affaires par diamètre (2 à 3 ans) dans l’application ou directement ici.\nCl.1 : Ø12–24 / 12–22 → ${state.analyser.diameterClasses[0]?.target ?? ''}\nCl.2 : Ø6–16 / 6–12 → ${state.analyser.diameterClasses[1]?.target ?? ''}\nCl.3 : ${state.analyser.diameterClasses[2]?.target ?? ''}`,
      0.62,
      2.32,
      5.6,
      1.98
    );
  }

  // RIGHT TOP: Ishikawa 5M (editable boxes along spine)
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 6.58,
    y: 1.92,
    w: 6.3,
    h: 2.55,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('2 · ISHIKAWA 5M — CAUSES COÛT & DÉLAI', {
    x: 6.72,
    y: 2.0,
    w: 6.0,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: COLORS.teal,
    fontFace: FONT,
  });

  // Main spine
  slide.addShape(pptx.ShapeType.line, {
    x: 6.78,
    y: 3.24,
    w: 4.55,
    h: 0,
    line: { color: COLORS.navy, width: 2 },
  });
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 11.35,
    y: 2.9,
    w: 1.38,
    h: 0.68,
    rectRadius: 0.08,
    fill: { color: COLORS.orange },
    line: { color: COLORS.orange, width: 0 },
  });
  slide.addText(state.ishikawa.effect, {
    x: 11.38,
    y: 2.94,
    w: 1.32,
    h: 0.6,
    fontSize: 7.5,
    bold: true,
    color: COLORS.white,
    align: 'center',
    valign: 'middle',
    fontFace: FONT,
  });

  const branches = state.ishikawa.branches;
  const topBranches = branches.slice(0, 3);
  const bottomBranches = branches.slice(3, 5);

  topBranches.forEach((br, idx) => {
    const bx = 6.72 + idx * 1.52;
    slide.addShape(pptx.ShapeType.rect, {
      x: bx,
      y: 2.28,
      w: 1.44,
      h: 0.86,
      fill: { color: br.status === 'confirm' ? COLORS.orangeSoft : COLORS.bgSoft },
      line: { color: br.status === 'confirm' ? COLORS.orangeBorder : COLORS.teal, width: 0.75 },
    });
    slide.addText(`${br.label}\n${br.causes.slice(0, 2).map((c) => `• ${c}`).join('\n')}`, {
      x: bx + 0.05,
      y: 2.31,
      w: 1.34,
      h: 0.8,
      fontSize: 6.2,
      color: COLORS.navy,
      valign: 'top',
      fontFace: FONT,
    });
  });

  bottomBranches.forEach((br, idx) => {
    const bx = 7.3 + idx * 2.0;
    slide.addShape(pptx.ShapeType.rect, {
      x: bx,
      y: 3.38,
      w: 1.86,
      h: 0.92,
      fill: { color: br.status === 'confirm' ? COLORS.orangeSoft : COLORS.bgSoft },
      line: { color: br.status === 'confirm' ? COLORS.orangeBorder : COLORS.teal, width: 0.75 },
    });
    slide.addText(`${br.label}\n${br.causes.slice(0, 2).map((c) => `• ${c}`).join('\n')}`, {
      x: bx + 0.06,
      y: 3.41,
      w: 1.74,
      h: 0.86,
      fontSize: 6.4,
      color: COLORS.navy,
      valign: 'top',
      fontFace: FONT,
    });
  });

  // BOTTOM LEFT: 8D compact grid
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.45,
    y: 4.6,
    w: 7.35,
    h: 2.32,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('3 · DÉMARCHE 8D (D0 → D8) — PILOTAGE K2025', {
    x: 0.58,
    y: 4.68,
    w: 7.0,
    h: 0.22,
    fontSize: 9.5,
    bold: true,
    color: COLORS.teal,
    fontFace: FONT,
  });

  const cols8d = 3;
  state.eightD.steps.slice(0, 9).forEach((step, idx) => {
    const col = idx % cols8d;
    const row = Math.floor(idx / cols8d);
    const sx = 0.58 + col * 2.38;
    const sy = 4.94 + row * 0.63;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: sy,
      w: 2.28,
      h: 0.56,
      rectRadius: 0.05,
      fill: { color: step.status === 'À compléter' ? COLORS.orangeSoft : COLORS.bgSoft },
      line: { color: step.status === 'À compléter' ? COLORS.orangeBorder : COLORS.line, width: 0.6 },
    });
    slide.addText(`${step.code} · ${step.title}`, {
      x: sx + 0.08,
      y: sy + 0.03,
      w: 2.12,
      h: 0.16,
      fontSize: 7.2,
      bold: true,
      color: step.status === 'À compléter' ? 'B45309' : COLORS.navy,
      fontFace: FONT,
    });
    slide.addText(step.content, {
      x: sx + 0.08,
      y: sy + 0.19,
      w: 2.12,
      h: 0.34,
      fontSize: 6.3,
      color: COLORS.slate,
      valign: 'top',
      fontFace: FONT,
    });
  });

  // BOTTOM RIGHT: Matrice de décision pondérée
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 7.98,
    y: 4.6,
    w: 4.9,
    h: 2.32,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('4 · MATRICE DE DÉCISION PONDÉRÉE (/5)', {
    x: 8.12,
    y: 4.68,
    w: 4.6,
    h: 0.22,
    fontSize: 9.5,
    bold: true,
    color: COLORS.teal,
    fontFace: FONT,
  });

  const mxRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Critère', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7 } },
      { text: 'Pds', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center', fontSize: 7 } },
      { text: 'Yudo', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center', fontSize: 7 } },
      { text: 'Hybr.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center', fontSize: 7 } },
      { text: 'S/pl.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center', fontSize: 7 } },
    ],
    ...state.decider.matrix.map((row) => [
      { text: row.criterion, options: { fontSize: 6.8, color: COLORS.navy } },
      { text: `${row.weight}%`, options: { fontSize: 6.8, align: 'center' as const, color: COLORS.slate } },
      { text: String(row.standardYudo), options: { fontSize: 7, align: 'center' as const, color: COLORS.slate } },
      { text: String(row.hybridRetained), options: { fontSize: 7, bold: true, align: 'center' as const, color: COLORS.teal, fill: { color: COLORS.tealLight } } },
      { text: String(row.modulflowNoPlate), options: { fontSize: 7, align: 'center' as const, color: COLORS.slate } },
    ]),
    [
      { text: 'Score pondéré /5', options: { bold: true, fontSize: 7.2, color: COLORS.navy, fill: { color: COLORS.bgSoft } } },
      { text: `${mxTotals.totalWeight}%`, options: { bold: true, fontSize: 7, align: 'center', fill: { color: COLORS.bgSoft } } },
      { text: String(mxTotals.standardYudo), options: { bold: true, fontSize: 7.2, align: 'center', fill: { color: COLORS.bgSoft } } },
      { text: String(mxTotals.hybridRetained), options: { bold: true, fontSize: 7.5, align: 'center', color: COLORS.white, fill: { color: COLORS.teal } } },
      { text: String(mxTotals.modulflowNoPlate), options: { bold: true, fontSize: 7.2, align: 'center', fill: { color: COLORS.bgSoft } } },
    ],
  ];

  slide.addTable(mxRows, {
    x: 8.12,
    y: 4.96,
    w: 4.62,
    colW: [2.22, 0.56, 0.6, 0.62, 0.62],
    border: { pt: 0.5, color: COLORS.line },
    margin: 0.04,
  });

  slide.addText('Note : scores modifiables directement dans PowerPoint ou dans l’application. Hybr. = solution retenue pour K2025.', {
    x: 8.12,
    y: 6.46,
    w: 4.6,
    h: 0.34,
    fontSize: 6.8,
    italic: true,
    color: COLORS.slateMuted,
    fontFace: FONT,
  });
}

function buildMissionOverviewContent(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  state: Mission1K2025State
) {
  // 1. LEFT TOP: Rubrique / Contenu table
  const tableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Rubrique', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9 } },
      { text: 'Contenu', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9 } },
    ],
    ...state.mission.rows.map((r) => [
      { text: r.label, options: { bold: true, fontSize: 8.1, color: COLORS.navy, fill: { color: COLORS.white } } },
      { text: r.value, options: { fontSize: 7.9, color: COLORS.slate, fill: { color: COLORS.white } } },
    ]),
  ];
  slide.addTable(tableRows, {
    x: 0.56,
    y: 1.72,
    w: 7.38,
    colW: [1.18, 6.2],
    border: { pt: 0.5, color: COLORS.line },
    margin: 0.06,
    rowH: [0.3, 0.42, 0.38, 0.32, 0.32, 0.4, 0.36],
  });

  // 2. LEFT BOTTOM: Compact 6-month Gantt (Mai -> Oct. 2025)
  const gx = 0.56;
  const gy = 4.38;
  const labelW = 2.95;
  const chartX = gx + labelW;
  const monthW = 0.738;
  const hdrH = 0.28;
  const rowH = 0.22;
  const months = ['Mai 2025', 'Juin 2025', 'Juil. 2025', 'Août 2025', 'Sept. 2025', 'Oct. 2025'];

  // Header left
  slide.addShape(pptx.ShapeType.rect, {
    x: gx,
    y: gy,
    w: labelW,
    h: hdrH,
    fill: { color: COLORS.navy },
    line: { color: COLORS.navy, width: 0 },
  });
  slide.addText('Tâche · pilote', {
    x: gx + 0.08,
    y: gy,
    w: labelW - 0.16,
    h: hdrH,
    fontSize: 8,
    bold: true,
    color: COLORS.white,
    valign: 'middle',
    fontFace: FONT,
  });

  months.forEach((m, i) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: chartX + i * monthW,
      y: gy,
      w: monthW,
      h: hdrH,
      fill: { color: i === 5 ? COLORS.orange : COLORS.navy },
      line: { color: '334155', width: 0.4 },
    });
    slide.addText(m, {
      x: chartX + i * monthW,
      y: gy,
      w: monthW,
      h: hdrH,
      fontSize: 7.4,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
  });

  const tasks = state.mission.compactGantt;
  tasks.forEach((t, idx) => {
    const ry = gy + hdrH + idx * rowH;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : COLORS.white;
    slide.addShape(pptx.ShapeType.rect, {
      x: gx,
      y: ry,
      w: labelW + monthW * 6,
      h: rowH,
      fill: { color: rowBg },
      line: { color: 'E2E8F0', width: 0.4 },
    });
    slide.addText(t.label, {
      x: gx + 0.06,
      y: ry,
      w: 1.98,
      h: rowH,
      fontSize: 6.4,
      bold: true,
      color: COLORS.navy,
      valign: 'middle',
      fontFace: FONT,
    });
    slide.addText(t.owner, {
      x: gx + 2.02,
      y: ry,
      w: 0.9,
      h: rowH,
      fontSize: 6.1,
      color: COLORS.slateMuted,
      align: 'right',
      valign: 'middle',
      fontFace: FONT,
    });

    const barColor =
      t.tone === 'navy' ? COLORS.navy : t.tone === 'teal' ? '1D5E6B' : 'C24F12';
    const bx = chartX + t.startMonth * monthW;
    const bw = Math.max(0.18, t.durationMonths * monthW);
    slide.addShape(pptx.ShapeType.roundRect, {
      x: bx,
      y: ry + 0.04,
      w: bw,
      h: rowH - 0.08,
      rectRadius: 0.04,
      fill: { color: barColor },
      line: { color: barColor, width: 0 },
    });
    if (t.barLabel) {
      slide.addText(t.barLabel, {
        x: bx,
        y: ry + 0.03,
        w: bw,
        h: rowH - 0.06,
        fontSize: 5.8,
        bold: true,
        color: COLORS.white,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      });
    }
  });

  // Vertical month separators + dashed 8 Oct line
  for (let i = 0; i < 6; i++) {
    slide.addShape(pptx.ShapeType.line, {
      x: chartX + i * monthW,
      y: gy + hdrH,
      w: 0,
      h: tasks.length * rowH,
      line: { color: 'E2E8F0', width: 0.4 },
    });
  }
  const oct8X = chartX + (5 + 0.25) * monthW;
  slide.addShape(pptx.ShapeType.line, {
    x: oct8X,
    y: gy + hdrH,
    w: 0,
    h: tasks.length * rowH,
    line: { color: COLORS.orange, width: 0.9, dashType: 'dash' },
  });

  slide.addText('Planning et étapes clés de la mission', {
    x: gx,
    y: gy + hdrH + tasks.length * rowH + 0.04,
    w: labelW + monthW * 6,
    h: 0.2,
    fontSize: 7.5,
    italic: true,
    color: COLORS.slateMuted,
    align: 'center',
    fontFace: FONT,
  });

  // 3. RIGHT SIDE: Governance Diagram (Jin // Paul + Alberto + 4 orange-ringed circles)
  const rx = 8.22;
  const rw = 4.55;
  // Top stacked hierarchy: Paul (CEO Groupe Yudo) -> Jin (DG Runipsys Europe)
  const cx = rx + rw / 2;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: cx - 1.15,
    y: 1.56,
    w: 2.3,
    h: 0.34,
    rectRadius: 0.05,
    fill: { color: '2A4B7C' },
  });
  slide.addText(state.mission.org.bossSub, {
    x: cx - 1.12,
    y: 1.56,
    w: 2.24,
    h: 0.34,
    fontSize: 8.0,
    bold: true,
    color: COLORS.white,
    align: 'center',
    valign: 'middle',
    fontFace: FONT,
  });
  slide.addShape(pptx.ShapeType.line, {
    x: cx,
    y: 1.9,
    w: 0,
    h: 0.14,
    line: { color: COLORS.navy, width: 1.4, endArrowType: 'triangle' },
  });
  slide.addShape(pptx.ShapeType.roundRect, {
    x: rx + 0.08,
    y: 2.04,
    w: rw - 0.16,
    h: 0.34,
    rectRadius: 0.05,
    fill: { color: COLORS.navy },
  });
  slide.addText(state.mission.org.boss, {
    x: rx + 0.12,
    y: 2.04,
    w: rw - 0.24,
    h: 0.34,
    fontSize: 8.0,
    bold: true,
    color: COLORS.white,
    align: 'center',
    valign: 'middle',
    fontFace: FONT,
  });

  // Vertical double arrow + labels
  slide.addShape(pptx.ShapeType.line, {
    x: cx,
    y: 2.38,
    w: 0,
    h: 1.24,
    line: { color: COLORS.navy, width: 1.4, beginArrowType: 'triangle', endArrowType: 'triangle' },
  });
  slide.addText('présentation des choix', {
    x: cx - 1.55,
    y: 2.4,
    w: 1.45,
    h: 0.2,
    fontSize: 7.2,
    bold: true,
    color: COLORS.navy,
    align: 'right',
    fontFace: FONT,
  });
  slide.addText('coordination', {
    x: cx + 0.1,
    y: 2.4,
    w: 1.2,
    h: 0.2,
    fontSize: 7.2,
    bold: true,
    color: COLORS.navy,
    align: 'left',
    fontFace: FONT,
  });

  // 4 circles
  const circles = [
    { title: 'Chine', body: state.mission.org.china, x: 8.26, y: 2.52 },
    { title: 'Appui France', body: state.mission.org.france, x: 11.23, y: 2.52 },
    { title: 'Chine', body: state.mission.org.factory, x: 8.26, y: 4.38 },
    { title: 'Corée du Sud', body: state.mission.org.korea, x: 11.23, y: 4.38 },
  ];
  circles.forEach((c) => {
    slide.addShape(pptx.ShapeType.ellipse, {
      x: c.x,
      y: c.y,
      w: 1.52,
      h: 1.42,
      fill: { color: COLORS.white },
      line: { color: COLORS.orange, width: 2 },
    });
    slide.addText(
      [
        { text: `${c.title}\n`, options: { bold: true, color: COLORS.orange, fontSize: 9.2 } },
        { text: c.body, options: { color: COLORS.navy, fontSize: 7.0 } },
      ],
      {
        x: c.x + 0.14,
        y: c.y + 0.14,
        w: 1.24,
        h: 1.14,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      }
    );
  });

  // Center orange box: Moi · Alberto
  slide.addShape(pptx.ShapeType.roundRect, {
    x: cx - 0.88,
    y: 3.68,
    w: 1.76,
    h: 0.72,
    rectRadius: 0.1,
    fill: { color: COLORS.orange },
  });
  slide.addText(`${state.mission.org.lead} ·\n${state.mission.org.leadSub}`, {
    x: cx - 0.82,
    y: 3.71,
    w: 1.64,
    h: 0.66,
    fontSize: 8.2,
    bold: true,
    color: COLORS.white,
    align: 'center',
    valign: 'middle',
    fontFace: FONT,
  });

  slide.addText('Schéma de travail et responsabilités', {
    x: rx,
    y: 5.84,
    w: rw,
    h: 0.2,
    fontSize: 7.5,
    italic: true,
    color: COLORS.slateMuted,
    align: 'center',
    fontFace: FONT,
  });

  // 4. RIGHT BOTTOM: Dashed Budget Sobre callout
  addTodoBox(
    pptx,
    slide,
    `${state.mission.todoBudgetVolume}${state.mission.budgetEur || state.mission.annualSystems ? ` | Budget : ${state.mission.budgetEur || '...'} · Syst./an : ${state.mission.annualSystems || '...'} · Pts/an : ${state.mission.annualPoints || '...'}` : ''}`,
    rx,
    6.12,
    rw,
    0.66
  );
}

export async function exportMission1OnePagePptx(state: Mission1K2025State): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = state.meta.candidate;
  pptx.title = 'Mission 1 K2025 — Synthèse 1 Page (Pareto, Ishikawa 5M, 8D, Matrice)';

  const slide = pptx.addSlide();
  buildOnePageToolsSlide(pptx, slide, state, 1);

  await pptx.writeFile({ fileName: 'Mission1_K2025_Synthese_1Page_Outils.pptx' });
}

export async function exportMission1FullDeckPptx(state: Mission1K2025State): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = state.meta.candidate;
  pptx.title = 'VAE UTT — Mission 1 K2025 (1 page par étape)';
  pptx.subject = state.meta.missionTitle;

  const margins = computeMarginMetrics(state.costs);
  const pareto = computeParetoSeries(state.pareto.rows);

  // SLIDE 1: Couverture
  {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.navy };
    slide.addText(state.meta.coverEyebrow, {
      x: 0.65,
      y: 0.65,
      w: 11.8,
      h: 0.32,
      fontSize: 11,
      bold: true,
      color: 'F59E0B',
      fontFace: FONT,
    });
    slide.addText(state.meta.coverTitle, {
      x: 0.65,
      y: 1.5,
      w: 11.6,
      h: 1.7,
      fontSize: 36,
      bold: true,
      color: COLORS.white,
      fontFace: FONT_TITLE,
    });
    slide.addText(state.meta.coverSubtitle, {
      x: 0.65,
      y: 3.35,
      w: 10.6,
      h: 0.85,
      fontSize: 16,
      italic: true,
      color: 'CBD5E1',
      fontFace: FONT,
    });
    slide.addText(state.meta.candidate, {
      x: 0.65,
      y: 5.05,
      w: 8,
      h: 0.45,
      fontSize: 22,
      bold: true,
      color: COLORS.white,
      fontFace: FONT_TITLE,
    });
    slide.addText(state.meta.candidateRole, {
      x: 0.65,
      y: 5.52,
      w: 11,
      h: 0.3,
      fontSize: 10.5,
      color: 'CBD5E1',
      fontFace: FONT,
    });
    slide.addText(state.meta.mentor, {
      x: 0.65,
      y: 6.18,
      w: 11,
      h: 0.32,
      fontSize: 12,
      color: '94A3B8',
      fontFace: FONT,
    });
  }

  // SLIDE 2: Modèle 7 étapes
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'MISSION n° · Intitulé · Période',
      'Trame de présentation : 1 page par étape',
      '',
      '',
      2,
      state.meta.footer,
      false
    );
    const steps = [
      ['MISSION', 'Contexte, demande, objectif chiffré, délai, contraintes, mon rôle'],
      ['ANALYSER', 'Existant, données de référence, causes, risques'],
      ['DÉCIDER', 'Solutions envisagées, critères de choix, comparaison, solution retenue, justification'],
      ['MISE EN ŒUVRE', 'Plan d’actions, acteurs, jalons, essais, aléas, actions correctives'],
      ['RÉSULTATS', 'Avant / après, objectif atteint ou écart, gains, indicateurs, preuves'],
      ['RECUL', 'Réussites, limites, enseignements, améliorations'],
      ['COMPÉTENCES', 'Lien avec les blocs du référentiel RNCP37743'],
    ];
    steps.forEach(([label, desc], i) => {
      const y = 1.2 + i * 0.8;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.45,
        y,
        w: 12.43,
        h: 0.66,
        rectRadius: 0.08,
        fill: { color: COLORS.bgSoft },
        line: { color: COLORS.line, width: 0.6 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.65,
        y: y + 0.13,
        w: 2.1,
        h: 0.4,
        rectRadius: 0.14,
        fill: { color: COLORS.teal },
      });
      slide.addText(label, {
        x: 0.65,
        y: y + 0.13,
        w: 2.1,
        h: 0.4,
        fontSize: 9.5,
        bold: true,
        color: COLORS.white,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addText(desc, {
        x: 2.95,
        y: y + 0.13,
        w: 9.6,
        h: 0.4,
        fontSize: 12,
        color: COLORS.navy,
        valign: 'middle',
        fontFace: FONT,
      });
    });
  }

  // SLIDE 3: MISSION
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'MISSION',
      'Contexte, objectif chiffré, délai, contraintes, rôle & gouvernance',
      3,
      state.meta.footer,
      false
    );
    buildMissionOverviewContent(pptx, slide, state);
  }

  // SLIDE 4: ANALYSER
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'ANALYSER',
      'Existant, données de référence, causes, risques',
      4,
      state.meta.footer
    );

    const diaRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Classe', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Buses (avant)', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Distributeurs (avant)', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Cible', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.analyser.diameterClasses.map((d) => [
        { text: d.classe, options: { bold: true, fontSize: 9.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: d.busesBefore, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: d.manifoldsBefore, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: d.target, options: { fontSize: 9.5, color: d.isPending ? COLORS.orange : COLORS.navy, bold: !!d.isPending, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(diaRows, {
      x: 0.68,
      y: 1.9,
      w: 7.4,
      colW: [1.3, 1.8, 2.0, 2.3],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.08,
    });

    const thickRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Distributeur', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Épaisseur', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      [
        { text: 'Runipsys', options: { bold: true, fontSize: 9.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: state.analyser.runipsysThickness, options: { fontSize: 9.5, bold: true, color: COLORS.teal, fill: { color: COLORS.white } } },
      ],
      [
        { text: 'Concurrents / groupe', options: { bold: true, fontSize: 9.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: state.analyser.competitorsThickness, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
      ],
    ];
    slide.addTable(thickRows, {
      x: 8.45,
      y: 1.9,
      w: 4.18,
      colW: [2.28, 1.9],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.08,
    });

    slide.addText(state.analyser.thicknessConsequence, {
      x: 8.45,
      y: 3.12,
      w: 4.18,
      h: 0.85,
      fontSize: 9.5,
      color: COLORS.slate,
      fontFace: FONT,
    });

    const pillars = [
      { t: state.analyser.pillarCostTitle, d: state.analyser.pillarCostText },
      { t: state.analyser.pillarDelayTitle, d: state.analyser.pillarDelayText },
      { t: state.analyser.pillarDiversityTitle, d: state.analyser.pillarDiversityText },
    ];
    pillars.forEach((p, idx) => {
      const px = 0.68 + idx * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: px,
        y: 4.25,
        w: 3.82,
        h: 1.38,
        rectRadius: 0.08,
        fill: { color: COLORS.white },
        line: { color: COLORS.line, width: 0.6 },
      });
      slide.addText(p.t, {
        x: px + 0.16,
        y: 4.38,
        w: 3.5,
        h: 0.28,
        fontSize: 10.5,
        bold: true,
        color: COLORS.teal,
        align: 'center',
        fontFace: FONT,
      });
      slide.addText(p.d, {
        x: px + 0.16,
        y: 4.68,
        w: 3.5,
        h: 0.84,
        fontSize: 9.2,
        color: COLORS.slate,
        align: 'center',
        valign: 'top',
        fontFace: FONT,
      });
    });

    addTodoBox(pptx, slide, state.analyser.todoNote, 0.68, 5.95, 11.95, 0.65);
  }

  // SLIDE 5: DÉCIDER
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'DÉCIDER',
      'Solutions envisagées, critères de choix, comparaison, solution retenue, justification',
      5,
      state.meta.footer
    );

    const decRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Élément', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Décision', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Raison', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.decider.rows.map((r) => [
        { text: r.element, options: { bold: true, fontSize: 8.8, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.decision, options: { fontSize: 8.8, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.reason, options: { fontSize: 8.8, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(decRows, {
      x: 0.68,
      y: 1.85,
      w: 11.95,
      colW: [3.95, 3.65, 4.35],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.06,
    });

    addTodoBox(pptx, slide, state.decider.todoNote, 0.68, 5.95, 11.95, 0.65);
  }

  // SLIDE 6: MISE EN OEUVRE
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'MISE EN ŒUVRE',
      'Plan d’actions, acteurs, jalons, essais, aléas, actions correctives',
      6,
      state.meta.footer
    );
    const actRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Action', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Acteurs', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Jalon', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Résultat / aléa', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.miseEnOeuvre.actions.map((a) => [
        { text: a.action, options: { fontSize: 8.8, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: a.actors, options: { fontSize: 8.8, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: a.milestone, options: { fontSize: 8.8, color: a.isPending ? COLORS.orange : COLORS.slate, fill: { color: COLORS.white } } },
        { text: a.resultOrIssue, options: { fontSize: 8.8, color: a.isPending ? COLORS.orange : COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(actRows, {
      x: 0.68,
      y: 1.85,
      w: 11.95,
      colW: [4.3, 3.0, 1.9, 2.75],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.06,
    });
    addTodoBox(pptx, slide, state.miseEnOeuvre.todoNote, 0.68, 5.95, 11.95, 0.65);
  }

  // SLIDE 7: RÉSULTATS
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'RÉSULTATS',
      'Avant / après, objectif atteint ou écart, gains, indicateurs, preuves',
      7,
      state.meta.footer
    );
    const resRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Indicateur', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Avant', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Résultat', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Preuve à joindre', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.resultats.rows.map((r) => [
        { text: r.indicator, options: { bold: true, fontSize: 9, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.before, options: { fontSize: 9, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.result, options: { fontSize: 9, color: r.isPending ? COLORS.orange : COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.proof, options: { fontSize: 9, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(resRows, {
      x: 0.68,
      y: 1.85,
      w: 11.95,
      colW: [3.1, 2.35, 3.85, 2.65],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.08,
    });
    slide.addText(state.resultats.standFeedback, {
      x: 0.68,
      y: 5.5,
      w: 11.95,
      h: 0.55,
      fontSize: 10.5,
      color: COLORS.navy,
      fontFace: FONT,
    });
    addTodoBox(pptx, slide, state.resultats.todoNote, 0.68, 6.1, 11.95, 0.52);
  }

  // SLIDE 8: RECUL
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'RECUL',
      'Réussites, limites, enseignements, améliorations',
      8,
      state.meta.footer
    );
    const recRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Réussites', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
        { text: 'Limites', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
        { text: 'Ce que je ferais aujourd’hui', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
      ],
      [
        { text: state.recul.successes, options: { fontSize: 10.5, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
        { text: state.recul.limits, options: { fontSize: 10.5, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
        { text: state.recul.todayUpgrade, options: { fontSize: 10.5, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
      ],
    ];
    slide.addTable(recRows, {
      x: 0.68,
      y: 1.9,
      w: 11.95,
      h: 2.35,
      colW: [3.98, 3.98, 3.99],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.14,
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 4.75,
      w: 11.95,
      h: 0.95,
      rectRadius: 0.08,
      fill: { color: COLORS.white },
      line: { color: COLORS.teal, width: 1 },
    });
    slide.addText(`« ${state.recul.keyQuote} »`, {
      x: 0.95,
      y: 4.88,
      w: 11.4,
      h: 0.7,
      fontSize: 13,
      italic: true,
      bold: true,
      color: COLORS.navy,
      align: 'center',
      valign: 'middle',
      fontFace: FONT_TITLE,
    });
  }

  // SLIDE 9: COMPÉTENCES
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'COMPÉTENCES',
      'Lien avec les blocs du référentiel RNCP37743',
      9,
      state.meta.footer
    );
    const compRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Bloc RNCP37743', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Ce que j’ai fait', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Preuve', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.competences.rows.map((r) => [
        { text: r.block, options: { bold: true, fontSize: 9.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.action, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.proof, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(compRows, {
      x: 0.68,
      y: 1.9,
      w: 11.95,
      colW: [3.2, 6.2, 2.55],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.1,
    });
  }

  // SLIDE 10: ANNEXE 1 · Coûts et marge (Native Editable PPTX Charts!)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 1 · Mission 1 · Coûts et marge',
      state.meta.missionTitle,
      'ANALYSER',
      'Coûts achat Yudo, transport, prix du point & marges (graphiques modifiables)',
      10,
      state.meta.footer
    );

    slide.addText(`Coût par système ${state.costs.pointsPerSystem} points (€)`, {
      x: 0.68,
      y: 1.78,
      w: 5.5,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: COLORS.navy,
      align: 'center',
      fontFace: FONT,
    });

    slide.addChart(
      pptx.ChartType.bar,
      [
        { name: 'Achat Yudo', labels: ['Modulflow', 'Optimax'], values: [state.costs.modulflowPurchase, state.costs.optimaxPurchase] },
        { name: 'Chine → Méry', labels: ['Modulflow', 'Optimax'], values: [state.costs.cnToMery, state.costs.cnToMery] },
        { name: 'Méry → client (PT/IT)', labels: ['Modulflow', 'Optimax'], values: [state.costs.meryToClient, state.costs.meryToClient] },
      ],
      {
        x: 0.72,
        y: 2.08,
        w: 5.55,
        h: 2.38,
        barDir: 'col',
        barGrouping: 'stacked',
        showLegend: true,
        legendPos: 'b',
        showValue: true,
        chartColors: [COLORS.blue, COLORS.orange, '94A3B8'],
        catAxisLabelFontSize: 9,
        valAxisLabelFontSize: 8,
        dataLabelFontSize: 8,
        dataLabelColor: COLORS.white,
      }
    );

    slide.addText('Prix du point d’injection (€)', {
      x: 6.75,
      y: 1.78,
      w: 5.6,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: COLORS.navy,
      align: 'center',
      fontFace: FONT,
    });

    slide.addChart(
      pptx.ChartType.bar,
      [
        {
          name: 'Prix du point (€)',
          labels: ['2012', '2024', 'Cible', 'Idéal'],
          values: [state.costs.price2012, state.costs.price2024, state.costs.priceTarget, state.costs.priceIdeal],
        },
      ],
      {
        x: 6.75,
        y: 2.08,
        w: 5.65,
        h: 2.38,
        barDir: 'col',
        showLegend: false,
        showValue: true,
        chartColors: [COLORS.blue],
        catAxisLabelFontSize: 9,
        valAxisLabelFontSize: 8,
        dataLabelFontSize: 9,
        dataLabelColor: COLORS.navy,
      }
    );

    const mRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Marge sur achat + transport', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9 } },
        ...margins.columns.map((c) => ({
          text: `${c.pricePerPt.toLocaleString('fr-FR')} €/pt`,
          options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9, align: 'center' as const },
        })),
      ],
      [
        { text: `Vente ${state.costs.pointsPerSystem} points`, options: { bold: true, fontSize: 9, color: COLORS.navy, fill: { color: COLORS.white } } },
        ...margins.columns.map((c) => ({ text: formatEur(c.sale6Pts), options: { fontSize: 9, align: 'center' as const, fill: { color: COLORS.white } } })),
      ],
      [
        { text: `Modulflow (coût ${formatEur(margins.modulflowTotal)})`, options: { bold: true, fontSize: 9, color: COLORS.navy, fill: { color: COLORS.white } } },
        ...margins.columns.map((c) => ({ text: `${formatEur(c.modulflowMargin)} (${c.modulflowMarginPct}%)`, options: { fontSize: 9, align: 'center' as const, fill: { color: COLORS.white } } })),
      ],
      [
        { text: `Optimax (coût ${formatEur(margins.optimaxTotal)})`, options: { bold: true, fontSize: 9, color: COLORS.navy, fill: { color: COLORS.white } } },
        ...margins.columns.map((c) => ({ text: `${formatEur(c.optimaxMargin)} (${c.optimaxMarginPct}%)`, options: { fontSize: 9, align: 'center' as const, fill: { color: COLORS.white } } })),
      ],
    ];
    slide.addTable(mRows, {
      x: 0.68,
      y: 4.65,
      w: 7.4,
      colW: [2.8, 1.53, 1.53, 1.54],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.08,
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 8.3,
      y: 4.65,
      w: 4.33,
      h: 1.98,
      rectRadius: 0.08,
      fill: { color: COLORS.white },
      line: { color: COLORS.line, width: 0.7 },
    });
    slide.addText(
      `Flux : PT ${state.costs.ptSharePct}% · IT ${state.costs.itSharePct}% · Autres ${state.costs.otherSharePct}%\nEnvoi direct Chine → PT : même coût, −${state.costs.directGainDays}.\n\n${state.costs.analysisNote}`,
      {
        x: 8.46,
        y: 4.78,
        w: 4.02,
        h: 1.72,
        fontSize: 8.5,
        color: COLORS.slate,
        valign: 'top',
        fontFace: FONT,
      }
    );
  }

  // SLIDE 11: ANNEXE 2 · Planning type (Gantt vectoriel modifiable)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 2 · Mission 1 · Planning type',
      state.meta.missionTitle,
      'ANALYSER',
      'Planning type R-Project (13 semaines, modifiable)',
      11,
      state.meta.footer
    );

    const gx = 0.68;
    const gy = 1.9;
    const labelW = 3.55;
    const weekW = 0.6;
    const totalWeeks = 14;
    const rowH = 0.36;

    slide.addShape(pptx.ShapeType.rect, {
      x: gx,
      y: gy,
      w: labelW,
      h: 0.52,
      fill: { color: COLORS.teal },
    });
    slide.addText('Étape · dates · durée', {
      x: gx + 0.1,
      y: gy,
      w: labelW - 0.15,
      h: 0.52,
      fontSize: 9,
      bold: true,
      color: COLORS.white,
      valign: 'middle',
      fontFace: FONT,
    });

    for (let w = 0; w < totalWeeks; w++) {
      slide.addShape(pptx.ShapeType.rect, {
        x: gx + labelW + w * weekW,
        y: gy,
        w: weekW,
        h: 0.52,
        fill: { color: COLORS.navy },
        line: { color: '1E3A5F', width: 0.4 },
      });
      slide.addText(`S${38 + w}`, {
        x: gx + labelW + w * weekW,
        y: gy + 0.12,
        w: weekW,
        h: 0.3,
        fontSize: 7.5,
        bold: true,
        color: COLORS.white,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      });
    }

    const barColor = (c: 'navy' | 'teal' | 'slate' | 'orange') => {
      if (c === 'navy') return COLORS.navy;
      if (c === 'orange') return COLORS.orange;
      if (c === 'slate') return '64748B';
      return COLORS.teal;
    };

    state.planning.tasks.forEach((task, idx) => {
      const y = gy + 0.52 + idx * rowH;
      slide.addShape(pptx.ShapeType.rect, {
        x: gx,
        y,
        w: labelW + totalWeeks * weekW,
        h: rowH,
        fill: { color: idx % 2 === 0 ? COLORS.white : 'F1F5F9' },
        line: { color: 'E2E8F0', width: 0.4 },
      });
      slide.addText(task.step, {
        x: gx + 0.08,
        y,
        w: 1.9,
        h: rowH,
        fontSize: 8.5,
        bold: true,
        color: COLORS.navy,
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addText(`${task.dates} · ${task.durationLabel}`, {
        x: gx + 1.92,
        y,
        w: 1.55,
        h: rowH,
        fontSize: 7.5,
        color: COLORS.slateMuted,
        align: 'right',
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: gx + labelW + task.startWeek * weekW + 0.02,
        y: y + 0.06,
        w: Math.max(0.28, task.durationWeeks * weekW - 0.04),
        h: rowH - 0.12,
        rectRadius: 0.04,
        fill: { color: barColor(task.color) },
      });
    });

    slide.addText(
      `${state.planning.refLabel}\n${state.planning.totalSummary}\n${state.planning.currentBenchmark}\n${state.planning.keyStatement}`,
      {
        x: 0.68,
        y: 5.45,
        w: 6.8,
        h: 1.15,
        fontSize: 9.2,
        color: COLORS.navy,
        valign: 'top',
        fontFace: FONT,
      }
    );
    addTodoBox(pptx, slide, state.planning.todoNote, 7.65, 5.55, 4.98, 0.92);
  }

  // SLIDE 12: ANNEXE 3 · Gantt Projet Salon K2025 (Mai -> Octobre 2025)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 3 · Mission 1 · Gantt Projet Salon K2025',
      state.k2025Gantt.title,
      'MISE EN ŒUVRE',
      'Rétroplanning opérationnel de mai à octobre 2025 (modifiable)',
      12,
      state.meta.footer
    );

    const gx = 0.68;
    const gy = 1.85;
    const labelW = 4.55;
    const monthW = 1.23;
    const months = ['Mai 2025', 'Juin 2025', 'Juil. 2025', 'Août 2025', 'Sept. 2025', 'Oct. 2025'];
    const rowH = 0.34;

    slide.addShape(pptx.ShapeType.rect, { x: gx, y: gy, w: labelW, h: 0.44, fill: { color: COLORS.teal } });
    slide.addText('Lot · tâche · pilote', {
      x: gx + 0.1,
      y: gy,
      w: labelW - 0.15,
      h: 0.44,
      fontSize: 8.5,
      bold: true,
      color: COLORS.white,
      valign: 'middle',
      fontFace: FONT,
    });

    months.forEach((m, mi) => {
      slide.addShape(pptx.ShapeType.rect, {
        x: gx + labelW + mi * monthW,
        y: gy,
        w: monthW,
        h: 0.44,
        fill: { color: mi === 5 ? COLORS.orange : COLORS.navy },
        line: { color: '1E3A5F', width: 0.4 },
      });
      slide.addText(m, {
        x: gx + labelW + mi * monthW,
        y: gy + 0.06,
        w: monthW,
        h: 0.32,
        fontSize: 8,
        bold: true,
        color: COLORS.white,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      });
    });

    const streamColor = (s: Mission1K2025State['k2025Gantt']['tasks'][number]['stream']) => {
      if (s === 'Technique') return COLORS.navy;
      if (s === 'Fab. & Flux') return COLORS.teal;
      if (s === 'Marketing') return 'B45309';
      return COLORS.orange;
    };

    state.k2025Gantt.tasks.slice(0, 10).forEach((t, idx) => {
      const y = gy + 0.44 + idx * rowH;
      slide.addShape(pptx.ShapeType.rect, {
        x: gx,
        y,
        w: labelW + months.length * monthW,
        h: rowH,
        fill: { color: idx % 2 === 0 ? COLORS.white : 'F1F5F9' },
        line: { color: 'E2E8F0', width: 0.4 },
      });
      slide.addText(`${t.label}`, {
        x: gx + 0.08,
        y,
        w: 3.05,
        h: rowH,
        fontSize: 7.4,
        bold: true,
        color: COLORS.navy,
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addText(t.owner, {
        x: gx + 3.12,
        y,
        w: 1.38,
        h: rowH,
        fontSize: 6.5,
        color: COLORS.slateMuted,
        align: 'right',
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: gx + labelW + t.startMonth * monthW + 0.02,
        y: y + 0.06,
        w: Math.max(0.32, t.durationMonths * monthW - 0.04),
        h: rowH - 0.12,
        rectRadius: 0.04,
        fill: { color: streamColor(t.stream) },
      });
      if (t.milestoneLabel) {
        slide.addText(t.milestoneLabel, {
          x: gx + labelW + t.startMonth * monthW + 0.04,
          y: y + 0.06,
          w: Math.max(0.65, t.durationMonths * monthW - 0.08),
          h: rowH - 0.12,
          fontSize: 6.2,
          bold: true,
          color: COLORS.white,
          align: 'center',
          valign: 'middle',
          fontFace: FONT,
        });
      }
    });

    slide.addText(state.k2025Gantt.note, {
      x: 0.68,
      y: 5.76,
      w: 6.2,
      h: 0.85,
      fontSize: 8.8,
      color: COLORS.navy,
      fontFace: FONT,
    });
    addTodoBox(pptx, slide, state.k2025Gantt.todoNote, 7.05, 5.78, 5.58, 0.84);
  }

  // SLIDE 13: ANNEXE 4 · Brainstorming initial & 5 Pourquoi
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 4 · Mission 1 · Brainstorming & 5 Pourquoi',
      'Rechercher les solutions puis remonter aux causes racines',
      'ANALYSER',
      'Étape 1 : Brainstorming multi-sites · Étape 2 : 5 Pourquoi (coût & délai)',
      13,
      state.meta.footer
    );

    const bsRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Axe', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.5 } },
        { text: 'Piste / Idée', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.5 } },
        { text: 'Statut', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.5, align: 'center' } },
      ],
      ...state.brainstorming.items.slice(0, 9).map((it) => [
        { text: it.axis, options: { fontSize: 6.8, bold: true, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: it.idea, options: { fontSize: 6.8, color: COLORS.slate, fill: { color: COLORS.white } } },
        {
          text: it.status,
          options: {
            fontSize: 6.8,
            bold: true,
            align: 'center' as const,
            color:
              it.status === 'Retenue'
                ? COLORS.green
                : it.status === 'Écartée'
                  ? 'B91C1C'
                  : COLORS.orange,
            fill: { color: it.status === 'À compléter' ? COLORS.orangeSoft : COLORS.white },
          },
        },
      ]),
    ];
    slide.addTable(bsRows, {
      x: 0.68,
      y: 1.88,
      w: 6.1,
      colW: [1.45, 3.65, 1.0],
      border: { pt: 0.45, color: COLORS.line },
      margin: 0.05,
    });

    state.fiveWhys.chains.slice(0, 2).forEach((chain, ci) => {
      const yTop = ci === 0 ? 1.88 : 4.35;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.96,
        y: yTop,
        w: 5.66,
        h: 2.32,
        rectRadius: 0.08,
        fill: { color: COLORS.white },
        line: { color: COLORS.line, width: 0.7 },
      });
      slide.addText(chain.title, {
        x: 7.1,
        y: yTop + 0.08,
        w: 5.38,
        h: 0.24,
        fontSize: 8.5,
        bold: true,
        color: COLORS.teal,
        fontFace: FONT,
      });
      slide.addText(
        `${chain.whys.map((w, wi) => `${wi + 1}. ${w}`).join('\n')}\n→ Cause racine : ${chain.rootCause}`,
        {
          x: 7.1,
          y: yTop + 0.34,
          w: 5.38,
          h: 1.86,
          fontSize: 6.7,
          color: COLORS.slate,
          valign: 'top',
          fontFace: FONT,
        }
      );
    });
  }

  // SLIDE 14: ANNEXE 5 · QQOQCCP & Budget sobre
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 5 · Mission 1 · QQOQCCP & Budget sobre',
      'Organiser pièces, marketing, goodies et moyens sans budget dédié',
      'MISE EN ŒUVRE',
      'Cadrage opérationnel multi-sites + appui maximal groupe Yudo & interne FR',
      14,
      state.meta.footer
    );

    const qRows: PptxGenJS.TableRow[] = [
      [
        { text: 'QQOQCCP', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.2 } },
        { text: 'Fab. pièces & démo', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.2 } },
        { text: 'Marketing / Brochures', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.2 } },
        { text: 'Goodies / Stand', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 7.2 } },
      ],
      ...state.qqoqccp.rows.map((r) => [
        { text: r.label, options: { bold: true, fontSize: 6.6, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.partsAndBuild, options: { fontSize: 6.3, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.marketingAndDocs, options: { fontSize: 6.3, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.goodiesAndStand, options: { fontSize: 6.3, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(qRows, {
      x: 0.68,
      y: 1.84,
      w: 7.55,
      colW: [1.3, 2.15, 2.05, 2.05],
      border: { pt: 0.45, color: COLORS.line },
      margin: 0.04,
    });

    const bRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Poste (Budget sobre)', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7 } },
        { text: 'Prise en charge', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7, align: 'center' } },
        { text: 'Montant', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7, align: 'center' } },
      ],
      ...state.budget.rows.slice(0, 9).map((b) => [
        { text: b.item, options: { fontSize: 6.3, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: b.owner, options: { fontSize: 6.2, align: 'center' as const, color: COLORS.teal, fill: { color: COLORS.white } } },
        { text: b.amountEur, options: { fontSize: 6.2, align: 'center' as const, color: b.isPending ? COLORS.orange : COLORS.slate, fill: { color: b.isPending ? COLORS.orangeSoft : COLORS.white } } },
      ]),
    ];
    slide.addTable(bRows, {
      x: 8.4,
      y: 1.84,
      w: 4.22,
      colW: [2.05, 1.0, 1.17],
      border: { pt: 0.45, color: COLORS.line },
      margin: 0.04,
    });

    addTodoBox(pptx, slide, state.budget.todoNote, 8.4, 5.55, 4.22, 1.05);
  }

  // SLIDE 15: ANNEXE 6 · Pareto des diamètres
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      'ANNEXE 6 · Mission 1 · Pareto des diamètres',
      state.meta.missionTitle,
      'ANALYSER',
      state.pareto.isDemoData ? 'Donnée d’exemple fictive — à remplacer par extraction réelle' : 'Extraction 2 à 3 ans — règle 80/20',
      15,
      state.meta.footer
    );

    const pRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Diamètre / combinaison', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9 } },
        { text: 'Nb affaires', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9, align: 'center' } },
        { text: '%', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9, align: 'center' } },
        { text: '% cumulé', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9, align: 'center' } },
      ],
      ...pareto.sorted.slice(0, 9).map((r) => [
        { text: r.label, options: { fontSize: 8.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.count !== null ? String(r.count) : '...', options: { fontSize: 8.5, align: 'center' as const, color: r.count !== null ? COLORS.navy : COLORS.orange, fill: { color: COLORS.white } } },
        { text: r.pct !== null ? `${Math.round(r.pct)}%` : '...', options: { fontSize: 8.5, align: 'center' as const, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.cumPct !== null ? `${Math.round(r.cumPct)}%` : '...', options: { fontSize: 8.5, align: 'center' as const, color: COLORS.teal, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(pRows, {
      x: 0.68,
      y: 1.9,
      w: 6.1,
      colW: [3.1, 1.0, 0.9, 1.1],
      border: { pt: 0.5, color: COLORS.line },
      margin: 0.08,
    });

    if (pareto.hasData) {
      const valid = pareto.sorted.filter((r) => typeof r.count === 'number' && r.count > 0).slice(0, 8);
      slide.addChart(
        pptx.ChartType.bar,
        [{ name: 'Nb affaires', labels: valid.map((r) => r.label.slice(0, 14)), values: valid.map((r) => r.count ?? 0) }],
        {
          x: 7.05,
          y: 1.9,
          w: 5.58,
          h: 3.55,
          barDir: 'col',
          showLegend: false,
          showValue: true,
          chartColors: [COLORS.teal],
          catAxisLabelFontSize: 7.5,
          valAxisLabelFontSize: 8,
        }
      );
    } else {
      addTodoBox(
        pptx,
        slide,
        `À COMPLÉTER — graphe de Pareto (barres = nb d’affaires, courbe = % cumulé).\n\n${state.pareto.horizonNote}`,
        7.05,
        1.9,
        5.58,
        3.55
      );
    }

    slide.addText(state.pareto.todoNote, {
      x: 0.68,
      y: 5.75,
      w: 11.95,
      h: 0.45,
      fontSize: 10,
      color: COLORS.navy,
      fontFace: FONT,
    });
  }

  // SLIDE 16: SYNTHÈSE 1 PAGE PPT (Pareto + 5M + 8D + Matrice pondérée + Chaîne méthodes)
  {
    const slide = pptx.addSlide();
    buildOnePageToolsSlide(pptx, slide, state, 16);
  }

  await pptx.writeFile({ fileName: 'Mission1_K2025_Presentation_Complete.pptx' });
}

export async function exportMission1LightDeckPptx(state: Mission1K2025State): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = state.meta.candidate;
  pptx.title = 'VAE UTT — Mission 1 K2025 (Version Light · 8 slides)';
  pptx.subject = state.meta.missionTitle;

  const margins = computeMarginMetrics(state.costs);
  const pareto = computeParetoSeries(state.pareto.rows);
  const mxTotals = computeDecisionMatrixTotals(state.decider.matrix);
  const lightFooter = `${state.meta.footer} · Version Light Mission 1 (8 slides)`;

  // SLIDE 1/8 : MISSION
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.missionEyebrow,
      state.meta.missionTitle,
      'MISSION',
      'Contexte, objectif chiffré, délai, contraintes, rôle & gouvernance',
      1,
      lightFooter,
      false
    );
    buildMissionOverviewContent(pptx, slide, state);
  }

  // SLIDE 2/8 : ANALYSER (Exact editable mirror of Mission1AnalyserSlide.tsx)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `LIGHT · ${state.meta.missionEyebrow}`,
      'Analyser : perte de volume (100 vs 200 pts/m), Pareto des coûts & causes racines',
      'ANALYSER',
      'Constat chiffré, Pareto réel Modulflow 6 pts (8 350 €), Ishikawa 5M & 5 Pourquoi',
      2,
      lightFooter
    );

    // 1. Top 3 KPI cards with semantic colors matching the app
    const kpiY = 1.78;
    const kpiH = 0.72;
    const kpiW = 3.88;

    // Card 1
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68, y: kpiY, w: kpiW, h: kpiH, rectRadius: 0.06,
      fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.75 },
    });
    slide.addText('1 · CONSTAT VOLUME (CRISE)', {
      x: 0.82, y: kpiY + 0.06, w: kpiW - 0.28, h: 0.16,
      fontSize: 6.8, bold: true, color: COLORS.teal, fontFace: FONT,
    });
    slide.addText(
      [
        { text: '≈ 100 pts/m ', options: { bold: true, color: COLORS.navy, fontSize: 10.6 } },
        { text: 'vs 200 équilibre', options: { bold: true, color: 'BE123C', fontSize: 10.6 } },
      ],
      { x: 0.82, y: kpiY + 0.23, w: kpiW - 0.28, h: 0.24, fontFace: 'Consolas' }
    );
    slide.addText('−50 % de volume · PT 55 % · IT 25 % · Autres 20 %', {
      x: 0.82, y: kpiY + 0.48, w: kpiW - 0.28, h: 0.16,
      fontSize: 7.0, color: COLORS.slateMuted, fontFace: FONT,
    });

    // Card 2
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 4.70, y: kpiY, w: kpiW, h: kpiH, rectRadius: 0.06,
      fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.75 },
    });
    slide.addText('2 · STRUCTURE MODULFLOW 6 PTS', {
      x: 4.84, y: kpiY + 0.06, w: kpiW - 0.28, h: 0.16,
      fontSize: 6.8, bold: true, color: COLORS.teal, fontFace: FONT,
    });
    slide.addText(
      [
        { text: '13 200 € ', options: { bold: true, color: COLORS.navy, fontSize: 10.2 } },
        { text: '= ', options: { color: COLORS.slateMuted, fontSize: 10.2 } },
        { text: '8 350 € + ', options: { bold: true, color: COLORS.navy, fontSize: 10.2 } },
        { text: '4 850 €', options: { bold: true, color: COLORS.green, fontSize: 10.2 } },
      ],
      { x: 4.84, y: kpiY + 0.23, w: kpiW - 0.28, h: 0.24, fontFace: 'Consolas' }
    );
    slide.addText('Marge brute 36,7 % · Optimax ≈ 1 000 € moins cher', {
      x: 4.84, y: kpiY + 0.48, w: kpiW - 0.28, h: 0.16,
      fontSize: 7.0, color: COLORS.slateMuted, fontFace: FONT,
    });

    // Card 3 (warning)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 8.72, y: kpiY, w: kpiW, h: kpiH, rectRadius: 0.06,
      fill: { color: COLORS.orangeSoft }, line: { color: 'E39B73', width: 0.9 },
    });
    slide.addText('3 · EFFET CISEAU PRIX / MARGE', {
      x: 8.86, y: kpiY + 0.06, w: kpiW - 0.28, h: 0.16,
      fontSize: 6.8, bold: true, color: 'C2410C', fontFace: FONT,
    });
    slide.addText('1 800 €/pt → marge ÷ 2 (2 450 €)', {
      x: 8.86, y: kpiY + 0.23, w: kpiW - 0.28, h: 0.24,
      fontSize: 9.8, bold: true, color: '9A3412', fontFace: 'Consolas',
    });
    slide.addText('Sans baisse coût : ~396 pts/m requis !', {
      x: 8.86, y: kpiY + 0.48, w: kpiW - 0.28, h: 0.16,
      fontSize: 7.0, color: '9A3412', fontFace: FONT,
    });

    // 2A. LEFT: Native Editable Ishikawa 5M matching Mission1AnalyserSlide SVG
    const ishiX = 0.68;
    const ishiY = 2.62;
    const ishiW = 7.08;
    const ishiH = 2.74;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: ishiX, y: ishiY, w: ishiW, h: ishiH, rectRadius: 0.08,
      fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.7 },
    });
    slide.addText('Diagramme d’Ishikawa (5M) — Causes racines perte de volume & coût', {
      x: ishiX + 0.14, y: ishiY + 0.07, w: 5.5, h: 0.2,
      fontSize: 8.4, bold: true, color: COLORS.navy, fontFace: FONT,
    });
    slide.addText('Méthode UTT GI', {
      x: ishiX + 5.7, y: ishiY + 0.07, w: 1.24, h: 0.2,
      fontSize: 6.8, bold: true, color: COLORS.slateMuted, align: 'right', fontFace: FONT,
    });

    const spineY = 4.02;
    // Draw diagonal fishbone ribs FIRST so boxes sit cleanly on top
    const topBranches = [
      { t: 'MILIEU (Marché)', c: COLORS.navy, causes: ['Délocalisation moules → Asie', 'Crise auto FR / EU, prix ↓', 'PT 55 % · IT 25 % · Autres 20 %'] },
      { t: 'MATIÈRE / PRODUIT', c: COLORS.teal, causes: ['Achat Yudo : 5 200 € (62 %)', 'Dist. 34–52 vs Yudo 55–65 mm', 'Composants non compatibles'] },
      { t: 'MÉTHODE / FLUX', c: COLORS.orange, causes: ['Trop de variantes Ø (BE 1 100 €)', 'Double transit CN→Méry→EU', 'Pas de CDC coût FR–CN à T0'] },
    ];
    topBranches.forEach((br, i) => {
      const bx = ishiX + 0.14 + i * 1.69;
      const bw = 1.60;
      const by = ishiY + 0.34;
      const bh = 0.76;
      // Diagonal rib (line width/height from bottom-center-right of box to spine)
      slide.addShape(pptx.ShapeType.line, {
        x: bx + 0.94, y: by + bh - 0.02, w: 0.34, h: spineY - (by + bh - 0.02),
        line: { color: br.c, width: 1.75 },
      });
      // Box body
      slide.addShape(pptx.ShapeType.roundRect, {
        x: bx, y: by, w: bw, h: bh, rectRadius: 0.05,
        fill: { color: COLORS.white }, line: { color: br.c, width: 1.1 },
      });
      // Colored header strip
      slide.addShape(pptx.ShapeType.rect, {
        x: bx, y: by, w: bw, h: 0.21,
        fill: { color: br.c }, line: { color: br.c, width: 0 },
      });
      slide.addText(br.t, {
        x: bx + 0.04, y: by, w: bw - 0.08, h: 0.21,
        fontSize: 6.4, bold: true, color: COLORS.white, align: 'center', valign: 'middle', fontFace: FONT,
      });
      slide.addText(
        br.causes.map((c, ci) => ({
          text: `• ${c}${ci < br.causes.length - 1 ? '\n' : ''}`,
          options: { bold: ci === 0, fontSize: 6.0, color: '1E293B' },
        })),
        {
          x: bx + 0.06, y: by + 0.24, w: bw - 0.12, h: bh - 0.27,
          valign: 'top', lineSpacing: 9.5, fontFace: FONT,
        }
      );
    });

    const botBranches = [
      { t: 'MAIN-D’ŒUVRE / ORGA', c: '1E40AF', causes: ['4 cultures (FR / CN / KR / PT)', 'Pas de service marketing dédié', 'BE réduit, pilotage à distance'] },
      { t: 'MOYENS / MATÉRIEL', c: '475569', causes: ['Méry fermé → dép. Suzhou', 'Outillages petits Ø spécifiques', 'Délai total ≈ 13 sem. critique'] },
    ];
    botBranches.forEach((br, i) => {
      const bx = ishiX + 0.72 + i * 2.02;
      const bw = 1.88;
      const by = ishiY + 1.82;
      const bh = 0.76;
      // Diagonal rib sloping upward-right to spine (flipV so line goes bottom-left -> top-right)
      slide.addShape(pptx.ShapeType.line, {
        x: bx + 0.92, y: spineY, w: 0.36, h: by - spineY + 0.02,
        flipV: true,
        line: { color: br.c, width: 1.75 },
      });
      // Box body
      slide.addShape(pptx.ShapeType.roundRect, {
        x: bx, y: by, w: bw, h: bh, rectRadius: 0.05,
        fill: { color: COLORS.white }, line: { color: br.c, width: 1.1 },
      });
      // Colored header strip
      slide.addShape(pptx.ShapeType.rect, {
        x: bx, y: by, w: bw, h: 0.21,
        fill: { color: br.c }, line: { color: br.c, width: 0 },
      });
      slide.addText(br.t, {
        x: bx + 0.04, y: by, w: bw - 0.08, h: 0.21,
        fontSize: 6.4, bold: true, color: COLORS.white, align: 'center', valign: 'middle', fontFace: FONT,
      });
      slide.addText(
        br.causes.map((c, ci) => ({
          text: `• ${c}${ci < br.causes.length - 1 ? '\n' : ''}`,
          options: { bold: ci === 0, fontSize: 6.1, color: '1E293B' },
        })),
        {
          x: bx + 0.07, y: by + 0.24, w: bw - 0.14, h: bh - 0.27,
          valign: 'top', lineSpacing: 9.5, fontFace: FONT,
        }
      );
    });

    // Main central spine arrow
    slide.addShape(pptx.ShapeType.line, {
      x: ishiX + 0.14, y: spineY, w: 5.06, h: 0,
      line: { color: COLORS.navy, width: 2.6 },
    });
    slide.addShape(pptx.ShapeType.triangle, {
      x: ishiX + 5.16, y: spineY - 0.08, w: 0.16, h: 0.16,
      rotate: 90,
      fill: { color: COLORS.orange }, line: { color: COLORS.orange, width: 0 },
    });

    // Orange Effect Head matching app
    const fx = ishiX + 5.36;
    const fy = ishiY + 0.88;
    const fw = 1.58;
    const fh = 1.12;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: fx, y: fy, w: fw, h: fh, rectRadius: 0.09,
      fill: { color: COLORS.orange }, line: { color: COLORS.orange, width: 0 },
    });
    slide.addText('EFFET / PROBLÈME', {
      x: fx + 0.06, y: fy + 0.12, w: fw - 0.12, h: 0.16,
      fontSize: 6.6, bold: true, color: 'FDE68A', align: 'center', fontFace: FONT,
    });
    slide.addText('100 vs 200 pts/m', {
      x: fx + 0.06, y: fy + 0.30, w: fw - 0.12, h: 0.2,
      fontSize: 8.6, bold: true, color: COLORS.white, align: 'center', fontFace: FONT,
    });
    slide.addText('(−50 % vs équilibre)', {
      x: fx + 0.06, y: fy + 0.49, w: fw - 0.12, h: 0.16,
      fontSize: 6.9, bold: true, color: COLORS.white, align: 'center', fontFace: FONT,
    });
    slide.addShape(pptx.ShapeType.line, {
      x: fx + 0.18, y: fy + 0.69, w: fw - 0.36, h: 0,
      line: { color: 'FDBA74', width: 0.9 },
    });
    slide.addText('Prix 2 200 € → < 1 800 €', {
      x: fx + 0.04, y: fy + 0.74, w: fw - 0.08, h: 0.16,
      fontSize: 6.8, bold: true, color: COLORS.white, align: 'center', fontFace: FONT,
    });
    slide.addText('Délai critique ≈ 13 sem.', {
      x: fx + 0.04, y: fy + 0.90, w: fw - 0.08, h: 0.14,
      fontSize: 6.2, color: 'FFEDD5', align: 'center', fontFace: FONT,
    });

    // 2B. RIGHT: Native Vector Editable Pareto 80/20 matching Mission1AnalyserSlide SVG (with cumulative curve + 80% line!)
    const px = 7.92;
    const py = 2.62;
    const pw = 4.68;
    const ph = 2.74;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: px, y: py, w: pw, h: ph, rectRadius: 0.08,
      fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.7 },
    });
    slide.addText('Pareto 80/20 des coûts — Modulflow 6 pts (8 350 €)', {
      x: px + 0.14, y: py + 0.07, w: pw - 0.28, h: 0.18,
      fontSize: 8.1, bold: true, color: COLORS.navy, fontFace: FONT,
    });
    slide.addText('3 postes = 88 % du coût (Achat + BE + Port CN)', {
      x: px + 0.14, y: py + 0.25, w: pw - 0.28, h: 0.16,
      fontSize: 7.2, bold: true, color: COLORS.orange, fontFace: FONT,
    });

    const pItems = [
      { label: 'Achat Yudo', val: 5200, color: COLORS.navy, pct: 62, cum: 62.3 },
      { label: 'BE / Lanc.', val: 1100, color: COLORS.teal, pct: 13, cum: 75.4 },
      { label: 'Port CN', val: 1050, color: COLORS.orange, pct: 13, cum: 88.0 },
      { label: 'Montage', val: 500, color: '64748B', pct: 6, cum: 94.0 },
      { label: 'Port EU', val: 500, color: '94A3B8', pct: 6, cum: 100.0 },
    ];
    const plotX = px + 0.44;
    const plotY = py + 0.60;
    const plotW = pw - 0.90;
    const plotH = 1.44;
    const maxEur = 6000;

    // Horizontal grid lines + right axis % labels
    [0, 25, 50, 75, 100].forEach((pct) => {
      const gy = plotY + plotH - (pct / 100) * plotH;
      slide.addShape(pptx.ShapeType.line, {
        x: plotX, y: gy, w: plotW, h: 0,
        line: { color: 'E2E8F0', width: 0.6 },
      });
      slide.addText(`${pct}%`, {
        x: plotX + plotW + 0.04, y: gy - 0.07, w: 0.36, h: 0.14,
        fontSize: 6.2, color: COLORS.slateMuted, fontFace: 'Consolas',
      });
    });
    // Left axis labels
    slide.addText('6k€', { x: px + 0.06, y: plotY - 0.07, w: 0.34, h: 0.14, fontSize: 6.2, color: COLORS.slateMuted, align: 'right', fontFace: 'Consolas' });
    slide.addText('0€', { x: px + 0.06, y: plotY + plotH - 0.07, w: 0.34, h: 0.14, fontSize: 6.2, color: COLORS.slateMuted, align: 'right', fontFace: 'Consolas' });

    // Dashed Seuil 80 % line
    const y80 = plotY + plotH - 0.8 * plotH;
    slide.addShape(pptx.ShapeType.line, {
      x: plotX, y: y80, w: plotW, h: 0,
      line: { color: COLORS.orange, width: 1.0, dashType: 'dash' },
    });
    slide.addText('Seuil 80 %', {
      x: plotX + plotW - 0.78, y: y80 - 0.15, w: 0.76, h: 0.14,
      fontSize: 6.1, bold: true, color: COLORS.orange, align: 'right', fontFace: FONT,
    });

    // Bars + values + X labels + individual %
    const slotW = plotW / pItems.length;
    const barW = 0.44;
    const cumCoords: Array<{ cx: number; cy: number; cum: number }> = [];
    pItems.forEach((it, idx) => {
      const cx = plotX + idx * slotW + slotW / 2;
      const bh = (it.val / maxEur) * plotH;
      const by = plotY + plotH - bh;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx - barW / 2, y: by, w: barW, h: bh, rectRadius: 0.03,
        fill: { color: it.color }, line: { color: it.color, width: 0 },
      });
      slide.addText(`${it.val.toLocaleString('fr-FR')}€`, {
        x: cx - 0.34, y: Math.max(plotY - 0.15, by - 0.15), w: 0.68, h: 0.14,
        fontSize: 6.1, bold: true, color: COLORS.navy, align: 'center', fontFace: 'Consolas',
      });
      slide.addText(it.label, {
        x: cx - 0.36, y: plotY + plotH + 0.03, w: 0.72, h: 0.14,
        fontSize: 6.2, bold: true, color: '1E293B', align: 'center', fontFace: FONT,
      });
      slide.addText(`${it.pct}%`, {
        x: cx - 0.3, y: plotY + plotH + 0.16, w: 0.6, h: 0.13,
        fontSize: 5.9, color: COLORS.slateMuted, align: 'center', fontFace: 'Consolas',
      });
      cumCoords.push({ cx, cy: plotY + plotH - (it.cum / 100) * plotH, cum: Math.round(it.cum) });
    });

    // Cumulative curve line segments
    for (let i = 0; i < cumCoords.length - 1; i++) {
      const a = cumCoords[i];
      const b = cumCoords[i + 1];
      slide.addShape(pptx.ShapeType.line, {
        x: a.cx, y: Math.min(a.cy, b.cy), w: b.cx - a.cx, h: Math.abs(b.cy - a.cy),
        flipV: b.cy < a.cy,
        line: { color: COLORS.orange, width: 1.8 },
      });
    }
    // Cumulative curve dots & % labels
    cumCoords.forEach((pt, idx) => {
      slide.addShape(pptx.ShapeType.ellipse, {
        x: pt.cx - 0.045, y: pt.cy - 0.045, w: 0.09, h: 0.09,
        fill: { color: COLORS.white }, line: { color: COLORS.orange, width: 1.4 },
      });
      slide.addText(`${pt.cum}%`, {
        x: pt.cx - 0.22, y: idx === 0 ? pt.cy + 0.06 : pt.cy - 0.17, w: 0.44, h: 0.13,
        fontSize: 5.8, bold: true, color: 'C2410C', align: 'center', fontFace: 'Consolas',
      });
    });

    // Footer strip inside Pareto card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: px + 0.14, y: py + ph - 0.31, w: pw - 0.28, h: 0.22, rectRadius: 0.04,
      fill: { color: 'F8FAFC' }, line: { color: 'E2E8F0', width: 0.6 },
    });
    slide.addText(
      [
        { text: 'Pareto flux : ', options: { bold: true, color: '334155', fontSize: 6.7 } },
        { text: 'PT 55 % + IT 25 % = ', options: { color: '334155', fontSize: 6.7 } },
        { text: '80 %', options: { bold: true, color: COLORS.teal, fontSize: 6.7 } },
      ],
      { x: px + 0.22, y: py + ph - 0.30, w: 2.9, h: 0.20, valign: 'middle', fontFace: FONT }
    );
    slide.addText('Autres 20 %', {
      x: px + pw - 1.24, y: py + ph - 0.30, w: 1.0, h: 0.20,
      fontSize: 6.4, color: COLORS.slateMuted, align: 'right', valign: 'middle', fontFace: 'Consolas',
    });

    // 3. Bottom: 5 Pourquoi chain with P1–P5 pill badges
    const whys = [
      { s: 'P1', q: 'Volume 100 vs 200 pts/m ?', a: 'Délocalisation des moules vers l’Asie et prix de vente (2 200 €/pt) trop élevés.' },
      { s: 'P2', q: 'Baisser à 1 800 € seul ?', a: 'À coût constant (8 350 €), la marge chute de 4 850 € à 2 450 € (~396 pts/m requis).' },
      { s: 'P3', q: 'Pourquoi le coût = 8 350 € ?', a: '88 % sur 3 postes : Achat Yudo (5 200 €), BE (1 100 €) et Port CN (1 050 €).' },
      { s: 'P4', q: 'Pourquoi ces 3 postes ?', a: 'Dist. 34–52 vs 55–65 mm, trop de variantes Ø et double transit via Méry.' },
      { s: 'P5', q: 'Cause racine', a: 'Absence de gamme coût-cible rationalisée et de flux logistique direct adaptés au marché.', root: true },
    ];
    whys.forEach((w, idx) => {
      const wx = 0.68 + idx * 2.40;
      const wy = 5.49;
      const ww = 2.30;
      const wh = 0.88;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: wx, y: wy, w: ww, h: wh, rectRadius: 0.06,
        fill: { color: w.root ? COLORS.navy : COLORS.white },
        line: { color: w.root ? COLORS.navy : COLORS.line, width: 0.7 },
      });
      // P1-P5 badge
      slide.addShape(pptx.ShapeType.roundRect, {
        x: wx + 0.09, y: wy + 0.09, w: 0.28, h: 0.18, rectRadius: 0.04,
        fill: { color: w.root ? COLORS.orange : COLORS.teal },
      });
      slide.addText(w.s, {
        x: wx + 0.09, y: wy + 0.09, w: 0.28, h: 0.18,
        fontSize: 6.1, bold: true, color: COLORS.white, align: 'center', valign: 'middle', fontFace: FONT,
      });
      slide.addText(w.q, {
        x: wx + 0.42, y: wy + 0.07, w: ww - 0.5, h: 0.24,
        fontSize: 6.8, bold: true, color: w.root ? 'FCD34D' : COLORS.navy, valign: 'middle', fontFace: FONT,
      });
      slide.addText(w.a, {
        x: wx + 0.09, y: wy + 0.34, w: ww - 0.18, h: 0.48,
        fontSize: 6.6, bold: !!w.root, color: w.root ? 'F1F5F9' : COLORS.slate, valign: 'top', fontFace: FONT,
      });
    });

    // Rigueur GI footer box matching the app
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68, y: 6.46, w: 11.92, h: 0.30, rectRadius: 0.05,
      fill: { color: 'F8FAFC' }, line: { color: COLORS.line, width: 0.6 },
    });
    slide.addText(
      [
        { text: 'Rigueur GI : ', options: { bold: true, color: COLORS.teal, italic: false } },
        { text: 'Les arbitrages techniques (restriction des Ø cl.1/cl.2, classe 3, EGS, flux direct PT, Modulflow sans plaque) sont des ', options: { color: COLORS.slate, italic: true } },
        { text: 'solutions', options: { bold: true, color: COLORS.slate, italic: true } },
        { text: ' : ils sont traités à l’étape suivante ', options: { color: COLORS.slate, italic: true } },
        { text: 'DÉCIDER', options: { bold: true, color: COLORS.slate, italic: true } },
        { text: ', pas dans ANALYSER.', options: { color: COLORS.slate, italic: true } },
      ],
      { x: 0.80, y: 6.46, w: 11.68, h: 0.30, fontSize: 6.9, valign: 'middle', fontFace: FONT }
    );
  }

  // SLIDE 3/8 : DÉCIDER (Arbitrages + Matrice pondérée /5)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT`,
      'Décider : arbitrages techniques & matrice de décision pondérée',
      'DÉCIDER',
      'Conserver l’identité Runipsys tout en baissant les coûts',
      3,
      lightFooter
    );
    const decRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Élément', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
        { text: 'Décision', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
        { text: 'Raison', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
      ],
      ...state.decider.rows.map((r) => [
        { text: r.element, options: { bold: true, fontSize: 7.6, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.decision, options: { fontSize: 7.6, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.reason, options: { fontSize: 7.6, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(decRows, { x: 0.68, y: 1.85, w: 7.35, colW: [2.45, 2.25, 2.65], border: { pt: 0.45, color: COLORS.line }, margin: 0.05 });

    const mxRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Critère', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7.5 } },
        { text: 'Pds', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7.5, align: 'center' } },
        { text: 'Yudo', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7.5, align: 'center' } },
        { text: 'Hybr.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7.5, align: 'center' } },
        { text: 'S/pl.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, fontSize: 7.5, align: 'center' } },
      ],
      ...state.decider.matrix.map((row) => [
        { text: row.criterion, options: { fontSize: 7.2, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: `${row.weight}%`, options: { fontSize: 7.2, align: 'center' as const, fill: { color: COLORS.white } } },
        { text: String(row.standardYudo), options: { fontSize: 7.5, align: 'center' as const, fill: { color: COLORS.white } } },
        { text: String(row.hybridRetained), options: { fontSize: 7.5, bold: true, align: 'center' as const, color: COLORS.teal, fill: { color: COLORS.tealLight } } },
        { text: String(row.modulflowNoPlate), options: { fontSize: 7.5, align: 'center' as const, fill: { color: COLORS.white } } },
      ]),
      [
        { text: 'Score pondéré /5', options: { bold: true, fontSize: 7.5, color: COLORS.navy, fill: { color: COLORS.bgSoft } } },
        { text: `${mxTotals.totalWeight}%`, options: { bold: true, fontSize: 7.2, align: 'center', fill: { color: COLORS.bgSoft } } },
        { text: String(mxTotals.standardYudo), options: { bold: true, fontSize: 7.5, align: 'center', fill: { color: COLORS.bgSoft } } },
        { text: String(mxTotals.hybridRetained), options: { bold: true, fontSize: 7.8, align: 'center', color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: String(mxTotals.modulflowNoPlate), options: { bold: true, fontSize: 7.5, align: 'center', fill: { color: COLORS.bgSoft } } },
      ],
    ];
    slide.addTable(mxRows, { x: 8.2, y: 1.85, w: 4.42, colW: [2.02, 0.56, 0.6, 0.62, 0.62], border: { pt: 0.45, color: COLORS.line }, margin: 0.05 });

    addTodoBox(pptx, slide, state.decider.todoNote, 8.2, 4.45, 4.42, 1.3);
  }

  // SLIDE 4/8 : MISE EN ŒUVRE (Mini Gantt K2025 Mai->Oct + QQOQCCP résumé + Budget sobre)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT`,
      'Mise en œuvre : Gantt Mai → Oct. 2025, QQOQCCP & Budget sobre',
      'MISE EN ŒUVRE',
      'Exécuter en 5 mois sans budget dédié (appui groupe Yudo & interne FR)',
      4,
      lightFooter
    );

    const gx = 0.68;
    const gy = 1.82;
    const labelW = 4.1;
    const monthW = 1.3;
    const months = ['Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct. 25'];
    const rowH = 0.25;

    slide.addShape(pptx.ShapeType.rect, { x: gx, y: gy, w: labelW, h: 0.34, fill: { color: COLORS.teal } });
    slide.addText('Gantt Projet K2025 (5 mois)', { x: gx + 0.08, y: gy, w: labelW - 0.12, h: 0.34, fontSize: 7.8, bold: true, color: COLORS.white, valign: 'middle', fontFace: FONT });
    months.forEach((m, mi) => {
      slide.addShape(pptx.ShapeType.rect, { x: gx + labelW + mi * monthW, y: gy, w: monthW, h: 0.34, fill: { color: mi === 5 ? COLORS.orange : COLORS.navy }, line: { color: '1E3A5F', width: 0.3 } });
      slide.addText(m, { x: gx + labelW + mi * monthW, y: gy, w: monthW, h: 0.34, fontSize: 7.5, bold: true, color: COLORS.white, align: 'center', valign: 'middle', fontFace: FONT });
    });

    state.k2025Gantt.tasks.slice(0, 8).forEach((t, idx) => {
      const y = gy + 0.34 + idx * rowH;
      slide.addShape(pptx.ShapeType.rect, { x: gx, y, w: labelW + months.length * monthW, h: rowH, fill: { color: idx % 2 === 0 ? COLORS.white : 'F1F5F9' }, line: { color: 'E2E8F0', width: 0.3 } });
      slide.addText(t.label, { x: gx + 0.06, y, w: labelW - 0.1, h: rowH, fontSize: 6.5, color: COLORS.navy, valign: 'middle', fontFace: FONT });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: gx + labelW + t.startMonth * monthW + 0.02,
        y: y + 0.04,
        w: Math.max(0.28, t.durationMonths * monthW - 0.04),
        h: rowH - 0.08,
        rectRadius: 0.03,
        fill: { color: t.stream === 'Salon K2025' ? COLORS.orange : t.stream === 'Marketing' ? 'B45309' : t.stream === 'Fab. & Flux' ? COLORS.teal : COLORS.navy },
      });
    });

    // Bottom 2 cards: QQOQCCP synthèse + Budget sobre
    slide.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 4.35, w: 6.6, h: 2.25, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.65 } });
    slide.addText('QQOQCCP synthétique (Fab. pièces · Marketing · Goodies)', { x: 0.84, y: 4.44, w: 6.28, h: 0.24, fontSize: 8.8, bold: true, color: COLORS.teal, fontFace: FONT });
    slide.addText(
      `• Quoi : 3 gammes hybrides + Modulflow sans plaque + brochures/impressions + goodies/stand.\n• Qui : Alberto, Wenqing, ZhaoZhao, Suzhou, réf. monteur FR, rhéologue, 1 BE, Corée.\n• Où : Suzhou (CN) · BE/Montage (FR) · Salon K Düsseldorf (DE) · Clients PT (80%)/IT (10%).\n• Quand : Mai (arbitrage) → Été (fab.) → Sept. (montage/print) → Oct. (stand S1 / formation S2).\n• Comment : Plans partagés, templates Corée, simu SW, envoi direct PT (−2–3 j).\n• Combien / Pourquoi : Mode sobre (voir ci-contre) pour tenir K2025 à moindre coût.`,
      { x: 0.84, y: 4.72, w: 6.28, h: 1.76, fontSize: 7.5, color: COLORS.slate, valign: 'top', fontFace: FONT }
    );

    slide.addShape(pptx.ShapeType.roundRect, { x: 7.48, y: 4.35, w: 5.12, h: 2.25, rectRadius: 0.08, fill: { color: COLORS.orangeSoft }, line: { color: COLORS.orangeBorder, width: 1, dashType: 'dash' } });
    slide.addText('Budget sobre (pas de budget dédié)', { x: 7.64, y: 4.44, w: 4.8, h: 0.24, fontSize: 8.8, bold: true, color: 'B45309', fontFace: FONT });
    slide.addText(
      `• Groupe Yudo : pièces démo Suzhou, stand, marketing Corée, système Italie réutilisé (≈ 0 € proto neuf).\n• Interne FR : pilotage, montage, ajustements, impressions BE (+2 €/joint 240 °C).\n• Direct CN → PT : coût neutre (−2 à 3 j).\n• À compléter : montants exacts goodies, tirages impressions, fret salon & déplacements.`,
      { x: 7.64, y: 4.74, w: 4.8, h: 1.72, fontSize: 7.8, color: '92400E', valign: 'top', fontFace: FONT }
    );
  }

  // SLIDE 5/8 : OUTILS & MÉTHODES (La slide dédiée demandée !)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT · SLIDE OUTILS`,
      'Outils mobilisés : chaîne logique & synthèse opérationnelle',
      'OUTILS',
      'Brainstorming → 5 Pourquoi / 5M → Pareto → Matrice → QQOQCCP / Budget → Gantt → 8D',
      5,
      lightFooter
    );

    const stepLabels = ['1. Brainstorming', '2. 5 Pourquoi / 5M', '3. Pareto 80/20', '4. Matrice /5', '5. QQOQCCP', '6. Budget & Gantt', '7. 8D (D0→D8)'];
    stepLabels.forEach((lbl, idx) => {
      const bx = 0.68 + idx * 1.71;
      slide.addShape(pptx.ShapeType.roundRect, { x: bx, y: 1.82, w: 1.62, h: 0.36, rectRadius: 0.06, fill: { color: idx % 2 === 0 ? COLORS.navy : COLORS.teal } });
      slide.addText(lbl, { x: bx, y: 1.82, w: 1.62, h: 0.36, fontSize: 7.2, bold: true, color: COLORS.white, align: 'center', valign: 'middle', fontFace: FONT });
    });

    // Left: Brainstorming + 8D compact
    slide.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 2.34, w: 5.85, h: 2.0, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.65 } });
    slide.addText('Brainstorming initial (pistes retenues / écartées)', { x: 0.84, y: 2.42, w: 5.5, h: 0.22, fontSize: 8.5, bold: true, color: COLORS.teal, fontFace: FONT });
    slide.addText(
      state.brainstorming.items
        .slice(0, 6)
        .map((it) => `• [${it.status}] ${it.idea}`)
        .join('\n'),
      { x: 0.84, y: 2.68, w: 5.52, h: 1.56, fontSize: 7.2, color: COLORS.slate, valign: 'top', fontFace: FONT }
    );

    slide.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 4.5, w: 5.85, h: 2.1, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.65 } });
    slide.addText('Synthèse 8D (D0 → D8)', { x: 0.84, y: 4.58, w: 5.5, h: 0.22, fontSize: 8.5, bold: true, color: COLORS.teal, fontFace: FONT });
    slide.addText(
      state.eightD.steps
        .map((st) => `• ${st.code} ${st.title} : ${st.content}`)
        .join('\n'),
      { x: 0.84, y: 4.84, w: 5.52, h: 1.66, fontSize: 6.8, color: COLORS.slate, valign: 'top', fontFace: FONT }
    );

    // Right: Pareto + Ishikawa 5M summary
    slide.addShape(pptx.ShapeType.roundRect, { x: 6.72, y: 2.34, w: 5.88, h: 2.0, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.65 } });
    slide.addText(
      state.pareto.isDemoData ? 'Pareto 80/20 (exemple fictif — à remplacer)' : 'Pareto 80/20 — diamètres (2–3 ans)',
      { x: 6.88, y: 2.42, w: 5.5, h: 0.22, fontSize: 8.5, bold: true, color: state.pareto.isDemoData ? COLORS.orange : COLORS.teal, fontFace: FONT }
    );
    if (pareto.hasData) {
      const valid = pareto.sorted.filter((r) => typeof r.count === 'number' && r.count > 0).slice(0, 6);
      slide.addChart(
        pptx.ChartType.bar,
        [{ name: 'Nb affaires', labels: valid.map((r) => r.label.slice(0, 14)), values: valid.map((r) => r.count ?? 0) }],
        { x: 6.84, y: 2.66, w: 5.62, h: 1.56, barDir: 'col', showLegend: false, showValue: true, chartColors: [COLORS.teal], catAxisLabelFontSize: 6.8, valAxisLabelFontSize: 6.8 }
      );
    } else {
      addTodoBox(pptx, slide, `À COMPLÉTER — Extraction 2–3 ans des diamètres (cl.1 : ~12 poss., cl.2 : 1–2 poss., cl.3 à finaliser).`, 6.88, 2.74, 5.56, 1.38);
    }

    slide.addShape(pptx.ShapeType.roundRect, { x: 6.72, y: 4.5, w: 5.88, h: 2.1, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.line, width: 0.65 } });
    slide.addText('Ishikawa 5M — causes clés coût & délai', { x: 6.88, y: 4.58, w: 5.5, h: 0.22, fontSize: 8.5, bold: true, color: COLORS.teal, fontFace: FONT });
    slide.addText(
      state.ishikawa.branches.map((br) => `• ${br.label} : ${br.causes.slice(0, 2).join(' ; ')}`).join('\n'),
      { x: 6.88, y: 4.86, w: 5.54, h: 1.62, fontSize: 7.5, color: COLORS.slate, valign: 'top', fontFace: FONT }
    );
  }

  // SLIDE 6/8 : RÉSULTATS (Avant/Après + Prix du point)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT`,
      'Résultats obtenus, écarts & preuves à joindre',
      'RÉSULTATS',
      'Avant / après, évolution prix du point & retours terrain K2025',
      6,
      lightFooter
    );
    const resRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Indicateur', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
        { text: 'Avant', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
        { text: 'Résultat', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
        { text: 'Preuve', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 8.5 } },
      ],
      ...state.resultats.rows.map((r) => [
        { text: r.indicator, options: { bold: true, fontSize: 8.2, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.before, options: { fontSize: 8.2, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.result, options: { fontSize: 8.2, bold: !!r.isPending, color: r.isPending ? COLORS.orange : COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.proof, options: { fontSize: 8.2, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(resRows, { x: 0.68, y: 1.85, w: 7.45, colW: [2.0, 1.5, 2.35, 1.6], border: { pt: 0.5, color: COLORS.line }, margin: 0.07 });

    slide.addText('Prix du point d’injection (€)', { x: 8.35, y: 1.82, w: 4.25, h: 0.25, fontSize: 9.5, bold: true, color: COLORS.navy, align: 'center', fontFace: FONT });
    slide.addChart(
      pptx.ChartType.bar,
      [{ name: 'Prix / pt', labels: ['2012', '2024', 'Cible', 'Idéal'], values: [state.costs.price2012, state.costs.price2024, state.costs.priceTarget, state.costs.priceIdeal] }],
      { x: 8.35, y: 2.1, w: 4.25, h: 2.75, barDir: 'col', showLegend: false, showValue: true, chartColors: [COLORS.blue], catAxisLabelFontSize: 8.5, valAxisLabelFontSize: 7.5, dataLabelFontSize: 8.5 }
    );

    slide.addText(state.resultats.standFeedback, { x: 0.68, y: 5.2, w: 11.9, h: 0.6, fontSize: 9.8, color: COLORS.navy, fontFace: FONT });
    addTodoBox(pptx, slide, state.resultats.todoNote, 0.68, 5.95, 11.92, 0.58);
  }

  // SLIDE 7/8 : RECUL
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT`,
      'Prise de recul & enseignements',
      'RECUL',
      'Réussites, limites & ce que je ferais aujourd’hui',
      7,
      lightFooter
    );
    const recRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Réussites', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
        { text: 'Limites', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
        { text: 'Ce que je ferais aujourd’hui', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 10.5 } },
      ],
      [
        { text: state.recul.successes, options: { fontSize: 10.2, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
        { text: state.recul.limits, options: { fontSize: 10.2, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
        { text: state.recul.todayUpgrade, options: { fontSize: 10.2, color: COLORS.navy, fill: { color: COLORS.white }, valign: 'top' } },
      ],
    ];
    slide.addTable(recRows, { x: 0.68, y: 1.92, w: 11.92, h: 2.4, colW: [3.97, 3.97, 3.98], border: { pt: 0.5, color: COLORS.line }, margin: 0.14 });
    slide.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 4.82, w: 11.92, h: 0.95, rectRadius: 0.08, fill: { color: COLORS.white }, line: { color: COLORS.teal, width: 1 } });
    slide.addText(`« ${state.recul.keyQuote} »`, {
      x: 0.95, y: 4.94, w: 11.4, h: 0.72, fontSize: 12.8, italic: true, bold: true, color: COLORS.navy, align: 'center', valign: 'middle', fontFace: FONT_TITLE,
    });
  }

  // SLIDE 8/8 : COMPÉTENCES
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.missionEyebrow} · VERSION LIGHT`,
      'Compétences mobilisées — Référentiel UTT RNCP37743',
      'COMPÉTENCES',
      'Lien direct avec les blocs A, B, C, D, X et T',
      8,
      lightFooter
    );
    const compRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Bloc RNCP37743', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Ce que j’ai fait', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
        { text: 'Preuve', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, fontSize: 9.5 } },
      ],
      ...state.competences.rows.map((r) => [
        { text: r.block, options: { bold: true, fontSize: 9.5, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.action, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.proof, options: { fontSize: 9.5, color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(compRows, { x: 0.68, y: 1.92, w: 11.92, colW: [3.2, 6.18, 2.54], border: { pt: 0.5, color: COLORS.line }, margin: 0.1 });
  }

  await pptx.writeFile({ fileName: 'Mission1_K2025_Version_Light_8Slides.pptx' });
}
