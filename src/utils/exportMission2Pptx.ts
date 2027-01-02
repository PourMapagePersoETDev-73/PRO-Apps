import PptxGenJS from 'pptxgenjs';
import {
  MISSION2_TIMELINE_LABELS,
  computeMission2MatrixTotals,
  computeMission2Pareto,
  type Mission2GanttTask,
  type Mission2SupplyChainState,
} from '../data/mission2SupplyChainData';

const COLORS = {
  navy: '0B192C',
  teal: '0F5C6E',
  tealLight: 'E6F2F4',
  orange: 'D95D1E',
  orangeSoft: 'FFF4E8',
  orangeBorder: 'D97706',
  red: 'B91C1C',
  redSoft: 'FEF2F2',
  amber: 'B45309',
  amberSoft: 'FFFBEB',
  slate: '334155',
  slateMuted: '64748B',
  line: 'CBD5E1',
  bgSoft: 'EDF4F6',
  white: 'FFFFFF',
  green: '047857',
  greenSoft: 'ECFDF5',
  blue: '1D4ED8',
  blueSoft: 'EFF6FF',
};

const FONT = 'Calibri';
const FONT_TITLE = 'Georgia';

function addSlideChrome(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  eyebrow: string,
  title: string,
  badge: string,
  badgeDesc: string,
  pageNumber: number,
  footer: string,
  totalLabel = ''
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
    h: 0.46,
    fontSize: 20,
    bold: true,
    color: COLORS.navy,
    fontFace: FONT_TITLE,
  });

  slide.addShape(pptx.ShapeType.line, {
    x: 0.45,
    y: 0.95,
    w: 12.43,
    h: 0,
    line: { color: COLORS.line, width: 1 },
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.45,
    y: 1.07,
    w: 12.43,
    h: 5.83,
    rectRadius: 0.1,
    fill: { color: COLORS.bgSoft },
    line: { color: COLORS.line, width: 0.75 },
  });

  if (badge) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 1.22,
      w: 2.15,
      h: 0.4,
      rectRadius: 0.14,
      fill: { color: COLORS.teal },
      line: { color: COLORS.teal, width: 0 },
    });
    slide.addText(badge, {
      x: 0.68,
      y: 1.22,
      w: 2.15,
      h: 0.4,
      fontSize: 9.5,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
    slide.addText(badgeDesc, {
      x: 3.0,
      y: 1.22,
      w: 9.6,
      h: 0.4,
      fontSize: 10.5,
      color: COLORS.navy,
      valign: 'middle',
      fontFace: FONT,
    });
  }

  slide.addText(footer, {
    x: 0.45,
    y: 7.05,
    w: 10.8,
    h: 0.25,
    fontSize: 8.5,
    color: COLORS.slateMuted,
    fontFace: FONT,
  });

  slide.addText(totalLabel ? `${pageNumber} / ${totalLabel}` : String(pageNumber), {
    x: 11.75,
    y: 7.05,
    w: 1.13,
    h: 0.25,
    fontSize: 8.5,
    bold: true,
    color: COLORS.navy,
    align: 'right',
    fontFace: FONT,
  });
}

function streamHex(stream: Mission2GanttTask['stream']): string {
  switch (stream) {
    case 'Diagnostic':
      return COLORS.navy;
    case 'Substitution':
      return COLORS.teal;
    case 'Contrats':
      return COLORS.orange;
    case 'Pérennisation':
      return COLORS.green;
  }
}

function drawIshikawaNative(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  state: Mission2SupplyChainState,
  bx: number,
  by: number,
  bw: number,
  bh: number
) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x: bx,
    y: by,
    w: bw,
    h: bh,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('Diagramme d’Ishikawa (5M) — Causes racines menace de rupture', {
    x: bx + 0.14,
    y: by + 0.08,
    w: bw - 1.4,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: COLORS.navy,
    fontFace: FONT,
  });
  slide.addText('Méthode UTT GI', {
    x: bx + bw - 1.35,
    y: by + 0.08,
    w: 1.2,
    h: 0.24,
    fontSize: 7.5,
    bold: true,
    color: COLORS.teal,
    align: 'right',
    fontFace: FONT,
  });

  const spineY = by + bh * 0.525;
  const spineStart = bx + 0.18;
  const effectX = bx + bw - 1.58;
  const spineEnd = effectX - 0.14;

  // Spine line
  slide.addShape(pptx.ShapeType.line, {
    x: spineStart,
    y: spineY,
    w: spineEnd - spineStart,
    h: 0,
    line: { color: COLORS.navy, width: 2.2 },
  });
  // Arrowhead triangle
  slide.addShape(pptx.ShapeType.triangle, {
    x: spineEnd - 0.02,
    y: spineY - 0.09,
    w: 0.14,
    h: 0.18,
    rotate: 90,
    fill: { color: COLORS.orange },
    line: { color: COLORS.orange, width: 0 },
  });

  // Effect box
  slide.addShape(pptx.ShapeType.roundRect, {
    x: effectX,
    y: spineY - 0.58,
    w: 1.44,
    h: 1.16,
    rectRadius: 0.08,
    fill: { color: COLORS.orange },
    line: { color: COLORS.orange, width: 0 },
  });
  slide.addText(
    [
      { text: 'EFFET / PROBLÈME\n', options: { fontSize: 6.5, bold: true, color: 'FFEDD5' } },
      { text: `${state.analyser.ishikawaEffect}\n`, options: { fontSize: 8.5, bold: true, color: COLORS.white } },
      { text: state.analyser.ishikawaSub, options: { fontSize: 6.8, color: 'FFF7ED' } },
    ],
    {
      x: effectX + 0.08,
      y: spineY - 0.52,
      w: 1.28,
      h: 1.04,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    }
  );

  const topBranches = state.analyser.ishikawaBranches.filter((b) => b.position === 'top');
  const botBranches = state.analyser.ishikawaBranches.filter((b) => b.position === 'bottom');
  const headerColors = [COLORS.navy, COLORS.teal, COLORS.orange, COLORS.blue, COLORS.slate];

  const drawBox = (
    label: string,
    causes: string[],
    x: number,
    y: number,
    w: number,
    h: number,
    colorHex: string,
    isTop: boolean
  ) => {
    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w,
      h,
      rectRadius: 0.06,
      fill: { color: COLORS.white },
      line: { color: colorHex, width: 1 },
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w,
      h: 0.24,
      rectRadius: 0.05,
      fill: { color: colorHex },
      line: { color: colorHex, width: 0 },
    });
    slide.addText(label, {
      x: x + 0.05,
      y,
      w: w - 0.1,
      h: 0.24,
      fontSize: 6.8,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
    slide.addText(causes.map((c) => `• ${c}`).join('\n'), {
      x: x + 0.06,
      y: y + 0.26,
      w: w - 0.12,
      h: h - 0.29,
      fontSize: 6.5,
      color: COLORS.navy,
      valign: 'top',
      fontFace: FONT,
    });

    // Rib connector
    const ribStartX = x + w * 0.56;
    const ribEndX = ribStartX + 0.22;
    const ribY1 = isTop ? y + h : spineY;
    const ribY2 = isTop ? spineY : y;
    slide.addShape(pptx.ShapeType.line, {
      x: ribStartX,
      y: ribY1,
      w: ribEndX - ribStartX,
      h: ribY2 - ribY1,
      line: { color: colorHex, width: 1.5 },
    });
  };

  const availW = effectX - bx - 0.36;
  const topBoxW = (availW - 0.24) / 3;
  topBranches.forEach((b, i) => {
    drawBox(b.label, b.causes, bx + 0.14 + i * (topBoxW + 0.12), by + 0.42, topBoxW, 1.0, headerColors[i % headerColors.length], true);
  });

  const botBoxW = (availW - 0.65) / 2;
  botBranches.forEach((b, i) => {
    drawBox(
      b.label,
      b.causes,
      bx + 0.5 + i * (botBoxW + 0.26),
      spineY + 0.34,
      botBoxW,
      1.0,
      headerColors[(i + 3) % headerColors.length],
      false
    );
  });
}

function drawParetoNative(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  state: Mission2SupplyChainState,
  px: number,
  py: number,
  pw: number,
  ph: number
) {
  const pareto = computeMission2Pareto(state.criticalRefs);
  const maxVal = Math.max(...pareto.map((p) => p.value), 1);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: px,
    y: py,
    w: pw,
    h: ph,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('Pareto ABC — Références critiques (16/03/2022)', {
    x: px + 0.14,
    y: py + 0.08,
    w: pw - 0.28,
    h: 0.22,
    fontSize: 9.2,
    bold: true,
    color: COLORS.navy,
    fontFace: FONT,
  });
  slide.addText('Top 4 réf. = ~77 % du poids ABC (OMAL, HYMD_HDE, RAPA)', {
    x: px + 0.14,
    y: py + 0.27,
    w: pw - 0.28,
    h: 0.18,
    fontSize: 6.9,
    color: COLORS.slateMuted,
    fontFace: FONT,
  });

  const chartX = px + 0.38;
  const chartY = py + 0.55;
  const chartW = pw - 0.78;
  const chartH = ph - 1.15;

  // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
  for (let i = 0; i <= 4; i++) {
    const gy = chartY + chartH * (1 - i / 4);
    slide.addShape(pptx.ShapeType.line, {
      x: chartX,
      y: gy,
      w: chartW,
      h: 0,
      line: { color: i === 0 ? COLORS.slate : 'E2E8F0', width: i === 0 ? 1 : 0.6 },
    });
    slide.addText(`${i * 25}%`, {
      x: chartX + chartW + 0.04,
      y: gy - 0.08,
      w: 0.32,
      h: 0.16,
      fontSize: 6,
      color: COLORS.orange,
      fontFace: FONT,
    });
  }

  // 80% threshold line
  const y80 = chartY + chartH * 0.2;
  slide.addShape(pptx.ShapeType.line, {
    x: chartX,
    y: y80,
    w: chartW,
    h: 0,
    line: { color: COLORS.orange, width: 1, dashType: 'dash' },
  });
  slide.addText('80 %', {
    x: chartX - 0.34,
    y: y80 - 0.08,
    w: 0.32,
    h: 0.16,
    fontSize: 6,
    bold: true,
    color: COLORS.orange,
    align: 'right',
    fontFace: FONT,
  });

  const step = chartW / pareto.length;
  const barW = step * 0.6;
  const points: Array<{ x: number; y: number; cum: number }> = [];

  pareto.forEach((p, idx) => {
    const barH = (p.value / maxVal) * chartH;
    const bx = chartX + idx * step + (step - barW) / 2;
    const by = chartY + chartH - barH;
    slide.addShape(pptx.ShapeType.rect, {
      x: bx,
      y: by,
      w: barW,
      h: barH,
      fill: { color: p.inTop80 ? COLORS.teal : '94A3B8' },
      line: { color: p.inTop80 ? COLORS.teal : '94A3B8', width: 0 },
    });
    slide.addText(String(p.value), {
      x: bx - 0.05,
      y: by - 0.15,
      w: barW + 0.1,
      h: 0.14,
      fontSize: 6.2,
      bold: true,
      color: COLORS.navy,
      align: 'center',
      fontFace: FONT,
    });
    slide.addText(p.label, {
      x: bx - 0.08,
      y: chartY + chartH + 0.03,
      w: barW + 0.16,
      h: 0.28,
      fontSize: 5.5,
      color: COLORS.slate,
      align: 'center',
      valign: 'top',
      fontFace: FONT,
    });
    points.push({
      x: bx + barW / 2,
      y: chartY + chartH * (1 - p.cumPct / 100),
      cum: p.cumPct,
    });
  });

  // Cumulative line + dots
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    slide.addShape(pptx.ShapeType.line, {
      x: a.x,
      y: a.y,
      w: b.x - a.x,
      h: b.y - a.y,
      line: { color: COLORS.orange, width: 1.5 },
    });
  }
  points.forEach((pt) => {
    slide.addShape(pptx.ShapeType.ellipse, {
      x: pt.x - 0.038,
      y: pt.y - 0.038,
      w: 0.076,
      h: 0.076,
      fill: { color: COLORS.orange },
      line: { color: COLORS.white, width: 0.5 },
    });
  });

  slide.addText('Source : RefCritique2022-Tableau (codes ABC · exclusion doublon HYMDHDE2)', {
    x: px + 0.14,
    y: py + ph - 0.22,
    w: pw - 0.28,
    h: 0.16,
    fontSize: 5.8,
    italic: true,
    color: COLORS.slateMuted,
    fontFace: FONT,
  });
}

function drawRiskMatrixNative(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  state: Mission2SupplyChainState,
  x: number,
  y: number,
  w: number,
  h: number
) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('Matrice des risques (Probabilité × Impact)', {
    x: x + 0.14,
    y: y + 0.08,
    w: w - 0.28,
    h: 0.22,
    fontSize: 9.2,
    bold: true,
    color: COLORS.navy,
    fontFace: FONT,
  });

  const gx = x + 0.42;
  const gy = y + 0.38;
  const gw = w - 0.56;
  const gh = h - 0.72;
  const cw = gw / 4;
  const ch = gh / 4;

  const cellColor = (p: number, imp: number) => {
    const score = p * imp;
    if (score >= 12) return 'FEE2E2';
    if (score >= 6) return 'FEF3C7';
    return 'ECFDF5';
  };

  for (let row = 0; row < 4; row++) {
    const prob = 4 - row;
    slide.addText(`P${prob}`, {
      x: x + 0.1,
      y: gy + row * ch,
      w: 0.26,
      h: ch,
      fontSize: 7,
      bold: true,
      color: COLORS.slate,
      align: 'right',
      valign: 'middle',
      fontFace: FONT,
    });
    for (let col = 0; col < 4; col++) {
      const imp = col + 1;
      const cx = gx + col * cw;
      const cy = gy + row * ch;
      slide.addShape(pptx.ShapeType.rect, {
        x: cx,
        y: cy,
        w: cw,
        h: ch,
        fill: { color: cellColor(prob, imp) },
        line: { color: COLORS.white, width: 1 },
      });
      const items = state.decider.riskMatrix.filter(
        (r) => r.probability === prob && r.impact === imp
      );
      if (items.length > 0) {
        slide.addText(items.map((it) => `• ${it.label}`).join('\n'), {
          x: cx + 0.04,
          y: cy + 0.04,
          w: cw - 0.08,
          h: ch - 0.08,
          fontSize: 5.8,
          bold: true,
          color: COLORS.navy,
          valign: 'middle',
          fontFace: FONT,
        });
      }
    }
  }
  for (let col = 0; col < 4; col++) {
    slide.addText(`I${col + 1}`, {
      x: gx + col * cw,
      y: gy + gh + 0.04,
      w: cw,
      h: 0.18,
      fontSize: 7,
      bold: true,
      color: COLORS.slate,
      align: 'center',
      fontFace: FONT,
    });
  }
  slide.addText('Impact (I1 faible → I4 arrêt ligne / client clé)', {
    x: gx,
    y: y + h - 0.18,
    w: gw,
    h: 0.15,
    fontSize: 6,
    color: COLORS.slateMuted,
    align: 'center',
    fontFace: FONT,
  });
}

function drawGanttNative(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  tasks: Mission2GanttTask[],
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  title: string
) {
  const labelW = 3.2;
  const gridW = gw - labelW;
  const colW = gridW / MISSION2_TIMELINE_LABELS.length;
  const headerH = 0.34;
  const rowH = (gh - headerH) / Math.max(tasks.length, 1);

  slide.addShape(pptx.ShapeType.rect, {
    x: gx,
    y: gy,
    w: labelW,
    h: headerH,
    fill: { color: COLORS.teal },
    line: { color: COLORS.white, width: 0.5 },
  });
  slide.addText(title, {
    x: gx + 0.08,
    y: gy,
    w: labelW - 0.12,
    h: headerH,
    fontSize: 8,
    bold: true,
    color: COLORS.white,
    valign: 'middle',
    fontFace: FONT,
  });

  MISSION2_TIMELINE_LABELS.forEach((lbl, idx) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: gx + labelW + idx * colW,
      y: gy,
      w: colW,
      h: headerH,
      fill: { color: idx === 1 ? COLORS.orange : COLORS.navy },
      line: { color: COLORS.white, width: 0.5 },
    });
    slide.addText(lbl, {
      x: gx + labelW + idx * colW,
      y: gy,
      w: colW,
      h: headerH,
      fontSize: 7.2,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
  });

  tasks.forEach((t, idx) => {
    const ry = gy + headerH + idx * rowH;
    slide.addShape(pptx.ShapeType.rect, {
      x: gx,
      y: ry,
      w: gw,
      h: rowH,
      fill: { color: idx % 2 === 0 ? COLORS.white : 'F8FAFC' },
      line: { color: 'E2E8F0', width: 0.5 },
    });
    slide.addText(
      [
        { text: `${t.label} `, options: { fontSize: 6.7, bold: true, color: COLORS.navy } },
        { text: `(${t.owner})`, options: { fontSize: 5.9, color: COLORS.slateMuted } },
      ],
      {
        x: gx + 0.07,
        y: ry,
        w: labelW - 0.12,
        h: rowH,
        valign: 'middle',
        fontFace: FONT,
      }
    );
    const barX = gx + labelW + t.start * colW + 0.03;
    const barW = Math.max(0.22, t.span * colW - 0.06);
    slide.addShape(pptx.ShapeType.roundRect, {
      x: barX,
      y: ry + rowH * 0.22,
      w: barW,
      h: rowH * 0.56,
      rectRadius: 0.04,
      fill: { color: streamHex(t.stream) },
      line: { color: streamHex(t.stream), width: 0 },
    });
  });
}

function buildOnePageSupplyChainSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  state: Mission2SupplyChainState,
  pageNumber: number
) {
  const mat = computeMission2MatrixTotals(state.decider.matrix);
  addSlideChrome(
    pptx,
    slide,
    'DOUBLE CHOC (40 % + UKRAINE) → ISHIKAWA 5M → PARETO ABC → P×I → DÉROGATIONS → PDCA/8D',
    'Mission 2 : Sécurisation flux appro — Synthèse 1 page (modifiable)',
    '',
    '',
    pageNumber,
    state.meta.footer
  );

  // 4 KPI pills
  const kpis = [
    { label: 'Composants critiques coupés', value: '40 %', sub: 'Délai critique 2 sem.', bg: COLORS.redSoft, fg: COLORS.red },
    { label: 'Ruptures majeures', value: '0', sub: '0 client stratégique perdu', bg: COLORS.greenSoft, fg: COLORS.green },
    { label: 'Contrat plaques acier', value: '2,1 M€ / 3 ans', sub: '100 plaques/an · 7 000 €', bg: COLORS.white, fg: COLORS.navy },
    { label: 'Périmètre 2025', value: '2,4 M€ (50 % CA)', sub: `Score matrice ${mat.multiSourceDerog}/5`, bg: COLORS.orangeSoft, fg: COLORS.orange },
  ];
  kpis.forEach((k, i) => {
    const x = 0.68 + i * 3.03;
    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.24,
      w: 2.86,
      h: 0.72,
      rectRadius: 0.08,
      fill: { color: k.bg },
      line: { color: COLORS.line, width: 0.75 },
    });
    slide.addText(
      [
        { text: `${k.label}\n`, options: { fontSize: 7, bold: true, color: COLORS.slateMuted } },
        { text: `${k.value}\n`, options: { fontSize: 13.5, bold: true, color: k.fg } },
        { text: k.sub, options: { fontSize: 6.6, color: COLORS.slate } },
      ],
      { x: x + 0.12, y: 1.28, w: 2.62, h: 0.64, valign: 'middle', fontFace: FONT }
    );
  });

  // Row 1: Ishikawa + Pareto ABC
  drawIshikawaNative(pptx, slide, state, 0.68, 2.08, 7.2, 2.65);
  drawParetoNative(pptx, slide, state, 8.04, 2.08, 4.6, 2.65);

  // Row 2: 8D + Decision Matrix
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.68,
    y: 4.86,
    w: 7.2,
    h: 1.88,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('DÉMARCHE 8D (D0 → D8) — CRISE SUPPLY CHAIN', {
    x: 0.82,
    y: 4.94,
    w: 6.8,
    h: 0.2,
    fontSize: 8,
    bold: true,
    color: COLORS.teal,
    fontFace: FONT,
  });
  state.outils.eightD.forEach((st, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const dx = 0.82 + col * 2.34;
    const dy = 5.18 + row * 0.5;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: dx,
      y: dy,
      w: 2.24,
      h: 0.44,
      rectRadius: 0.05,
      fill: { color: st.highlight ? COLORS.orangeSoft : 'F8FAFC' },
      line: { color: st.highlight ? COLORS.orangeBorder : COLORS.line, width: 0.6 },
    });
    slide.addText(
      [
        { text: `${st.code} · ${st.title} : `, options: { fontSize: 6.1, bold: true, color: COLORS.navy } },
        { text: st.content, options: { fontSize: 5.9, color: COLORS.slate } },
      ],
      { x: dx + 0.06, y: dy + 0.03, w: 2.12, h: 0.38, valign: 'middle', fontFace: FONT }
    );
  });

  // Decision Matrix
  const mx = 8.04;
  const my = 4.86;
  const mw = 4.6;
  const mh = 1.88;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: mx,
    y: my,
    w: mw,
    h: mh,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    line: { color: COLORS.line, width: 0.75 },
  });
  slide.addText('MATRICE DE DÉCISION PONDÉRÉE (/5)', {
    x: mx + 0.14,
    y: my + 0.08,
    w: mw - 0.28,
    h: 0.2,
    fontSize: 8,
    bold: true,
    color: COLORS.teal,
    fontFace: FONT,
  });

  const rows: PptxGenJS.TableRow[] = [
    [
      { text: 'Critère', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
      { text: 'Pds', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center' } },
      { text: 'Att.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center' } },
      { text: 'Stock', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center' } },
      { text: 'Multi', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, align: 'center' } },
    ],
    ...state.decider.matrix.map((r) => [
      { text: r.criterion, options: { color: COLORS.navy } },
      { text: `${r.weight}%`, options: { align: 'center' as const, color: COLORS.slate } },
      { text: String(r.waitWuhan), options: { align: 'center' as const } },
      { text: String(r.stockOnly), options: { align: 'center' as const } },
      { text: String(r.multiSourceDerog), options: { align: 'center' as const, bold: true, fill: { color: COLORS.tealLight }, color: COLORS.teal } },
    ]),
    [
      { text: 'Score /5', options: { bold: true, fill: { color: 'F1F5F9' } } },
      { text: `${mat.totalWeight}%`, options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
      { text: String(mat.waitWuhan), options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
      { text: String(mat.stockOnly), options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
      { text: String(mat.multiSourceDerog), options: { bold: true, align: 'center', color: COLORS.white, fill: { color: COLORS.teal } } },
    ],
  ];
  slide.addTable(rows, {
    x: mx + 0.14,
    y: my + 0.34,
    w: mw - 0.28,
    h: 1.38,
    colW: [2.1, 0.56, 0.52, 0.56, 0.58],
    fontSize: 6.4,
    fontFace: FONT,
    border: { type: 'solid', color: COLORS.line, pt: 0.5 },
    valign: 'middle',
  });
}

export async function exportMission2OnePagePptx(state: Mission2SupplyChainState): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = 'Mission 2 Supply Chain — Synthèse 1 Page (5M, Pareto, 8D, Matrice)';
  const slide = pptx.addSlide();
  buildOnePageSupplyChainSlide(pptx, slide, state, 1);
  await pptx.writeFile({ fileName: 'Mission2_SupplyChain_Synthese_1Page.pptx' });
}

export async function exportMission2LightDeckPptx(state: Mission2SupplyChainState): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = 'VAE UTT — Mission 2 Sécurisation flux appro (Version Light · 8 slides)';

  const TOTAL = '8';
  const mat = computeMission2MatrixTotals(state.decider.matrix);

  // SLIDE 1/8 : MISSION
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      state.meta.eyebrow,
      state.mission.title,
      'MISSION',
      state.mission.badgeDesc,
      1,
      state.meta.footer,
      TOTAL
    );

    // Table left
    const tRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Rubrique', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Contenu', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
      ],
      ...state.mission.table.map((row) => [
        { text: row.rubrique, options: { bold: true, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: row.contenu, options: { color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(tRows, {
      x: 0.68,
      y: 1.78,
      w: 7.45,
      h: 2.75,
      colW: [1.55, 5.9],
      fontSize: 7.4,
      fontFace: FONT,
      border: { type: 'solid', color: COLORS.line, pt: 0.5 },
      valign: 'middle',
    });

    // Mini Gantt below table
    drawGanttNative(pptx, slide, state.mission.gantt, 0.68, 4.68, 7.45, 2.02, 'Frise crise → pérennisation (Fin 2021 → Janv. 2025)');

    // Governance diagram right
    const ox = 8.32;
    const ow = 4.32;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: ox,
      y: 1.78,
      w: ow,
      h: 0.5,
      rectRadius: 0.08,
      fill: { color: COLORS.navy },
      line: { color: COLORS.navy, width: 0 },
    });
    slide.addText(state.mission.org.top, {
      x: ox + 0.12,
      y: 1.82,
      w: ow - 0.24,
      h: 0.42,
      fontSize: 7.6,
      bold: true,
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });

    // Center pilot box
    slide.addShape(pptx.ShapeType.roundRect, {
      x: ox + 0.85,
      y: 2.52,
      w: 2.62,
      h: 0.92,
      rectRadius: 0.1,
      fill: { color: COLORS.orange },
      line: { color: COLORS.orange, width: 0 },
    });
    slide.addText(
      [
        { text: `${state.mission.org.pilotTitle}\n`, options: { fontSize: 9, bold: true, color: COLORS.white } },
        { text: state.mission.org.pilotBody, options: { fontSize: 7, color: 'FFF7ED' } },
      ],
      {
        x: ox + 0.92,
        y: 2.56,
        w: 2.48,
        h: 0.84,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      }
    );

    // 4 actors grid
    state.mission.org.actors.forEach((act, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ax = ox + col * 2.22;
      const ay = 3.7 + row * 1.15;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: ax,
        y: ay,
        w: 2.1,
        h: 1.0,
        rectRadius: 0.08,
        fill: { color: COLORS.white },
        line: { color: COLORS.teal, width: 1 },
      });
      slide.addText(
        [
          { text: `${act.title}\n`, options: { fontSize: 7.8, bold: true, color: COLORS.navy } },
          { text: `${act.subtitle}\n`, options: { fontSize: 6.5, bold: true, color: COLORS.orange } },
          { text: act.detail, options: { fontSize: 6.5, color: COLORS.slate } },
        ],
        { x: ax + 0.08, y: ay + 0.08, w: 1.94, h: 0.84, align: 'center', valign: 'middle', fontFace: FONT }
      );
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: ox,
      y: 6.08,
      w: ow,
      h: 0.62,
      rectRadius: 0.08,
      fill: { color: COLORS.orangeSoft },
      line: { color: COLORS.orangeBorder, width: 1, dashType: 'dash' },
    });
    slide.addText(state.mission.bannerNote, {
      x: ox + 0.12,
      y: 6.12,
      w: ow - 0.24,
      h: 0.54,
      fontSize: 6.8,
      bold: true,
      color: '92400E',
      align: 'center',
      valign: 'middle',
      fontFace: FONT,
    });
  }

  // SLIDE 2/8 : ANALYSER
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.analyser.title,
      'ANALYSER',
      state.analyser.badgeDesc,
      2,
      state.meta.footer,
      TOTAL
    );

    const kpis = [
      { t: state.analyser.kpi1Title, v: state.analyser.kpi1Value, s: state.analyser.kpi1Sub, accent: COLORS.redSoft, border: COLORS.red },
      { t: state.analyser.kpi2Title, v: state.analyser.kpi2Value, s: state.analyser.kpi2Sub, accent: COLORS.orangeSoft, border: COLORS.orange },
      { t: state.analyser.kpi3Title, v: state.analyser.kpi3Value, s: state.analyser.kpi3Sub, accent: COLORS.white, border: COLORS.teal },
    ];
    kpis.forEach((k, i) => {
      const kx = 0.68 + i * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: kx,
        y: 1.76,
        w: 3.84,
        h: 0.78,
        rectRadius: 0.08,
        fill: { color: k.accent },
        line: { color: k.border, width: 1 },
      });
      slide.addText(
        [
          { text: `${k.t}\n`, options: { fontSize: 6.8, bold: true, color: k.border } },
          { text: `${k.v}\n`, options: { fontSize: 11.5, bold: true, color: COLORS.navy } },
          { text: k.s, options: { fontSize: 6.7, color: COLORS.slate } },
        ],
        { x: kx + 0.14, y: 1.82, w: 3.56, h: 0.66, valign: 'middle', fontFace: FONT }
      );
    });

    drawIshikawaNative(pptx, slide, state, 0.68, 2.66, 7.2, 2.86);
    drawParetoNative(pptx, slide, state, 8.04, 2.66, 4.6, 2.86);

    // 5 Whys strip
    state.analyser.fiveWhys.forEach((fw, i) => {
      const fx = 0.68 + i * 2.42;
      const isLast = i === state.analyser.fiveWhys.length - 1;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: fx,
        y: 5.64,
        w: 2.28,
        h: 0.88,
        rectRadius: 0.07,
        fill: { color: isLast ? COLORS.navy : COLORS.white },
        line: { color: isLast ? COLORS.navy : COLORS.line, width: 0.75 },
      });
      slide.addText(
        [
          { text: `${fw.code} · ${fw.q}\n`, options: { fontSize: 6.4, bold: true, color: isLast ? 'FCD34D' : COLORS.teal } },
          { text: fw.a, options: { fontSize: 6.6, color: isLast ? COLORS.white : COLORS.slate } },
        ],
        { x: fx + 0.09, y: 5.7, w: 2.1, h: 0.76, valign: 'middle', fontFace: FONT }
      );
    });

    slide.addText(state.analyser.rigorNote, {
      x: 0.68,
      y: 6.58,
      w: 11.96,
      h: 0.24,
      fontSize: 7.1,
      italic: true,
      color: COLORS.slate,
      fontFace: FONT,
    });
  }

  // SLIDE 3/8 : DÉCIDER
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.decider.title,
      'DÉCIDER',
      state.decider.badgeDesc,
      3,
      state.meta.footer,
      TOTAL
    );

    const aRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Famille / Réf.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Décision', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Justification factuelle', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
      ],
      ...state.decider.arbitrages.map((a) => [
        { text: a.element, options: { bold: true, color: COLORS.navy, fill: { color: COLORS.white } } },
        {
          text: a.decision,
          options: {
            bold: true,
            color: a.tone === 'sub' ? COLORS.green : a.tone === 'dual' ? COLORS.blue : a.tone === 'defer' ? COLORS.amber : COLORS.teal,
            fill: { color: COLORS.white },
          },
        },
        { text: a.raison, options: { color: COLORS.slate, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(aRows, {
      x: 0.68,
      y: 1.78,
      w: 7.1,
      h: 4.82,
      colW: [1.95, 2.25, 2.9],
      fontSize: 7.4,
      fontFace: FONT,
      border: { type: 'solid', color: COLORS.line, pt: 0.5 },
      valign: 'middle',
    });

    drawRiskMatrixNative(pptx, slide, state, 7.98, 1.78, 4.66, 2.75);

    // Weighted decision matrix
    const mRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Critère', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy } } },
        { text: 'Pds', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, align: 'center' } },
        { text: 'Att.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, align: 'center' } },
        { text: 'Stock', options: { bold: true, color: COLORS.white, fill: { color: COLORS.navy }, align: 'center' } },
        { text: 'Multi', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center' } },
      ],
      ...state.decider.matrix.map((r) => [
        { text: r.criterion, options: { color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: `${r.weight}%`, options: { align: 'center' as const, fill: { color: COLORS.white } } },
        { text: String(r.waitWuhan), options: { align: 'center' as const, fill: { color: COLORS.white } } },
        { text: String(r.stockOnly), options: { align: 'center' as const, fill: { color: COLORS.white } } },
        { text: String(r.multiSourceDerog), options: { align: 'center' as const, bold: true, color: COLORS.teal, fill: { color: COLORS.tealLight } } },
      ]),
      [
        { text: 'Score pondéré /5', options: { bold: true, fill: { color: 'F1F5F9' } } },
        { text: `${mat.totalWeight}%`, options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
        { text: String(mat.waitWuhan), options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
        { text: String(mat.stockOnly), options: { bold: true, align: 'center', fill: { color: 'F1F5F9' } } },
        { text: String(mat.multiSourceDerog), options: { bold: true, align: 'center', color: COLORS.white, fill: { color: COLORS.teal } } },
      ],
    ];
    slide.addTable(mRows, {
      x: 7.98,
      y: 4.72,
      w: 4.66,
      h: 1.56,
      colW: [2.14, 0.56, 0.54, 0.64, 0.78],
      fontSize: 6.7,
      fontFace: FONT,
      border: { type: 'solid', color: COLORS.line, pt: 0.5 },
      valign: 'middle',
    });
    slide.addText(state.decider.matrixNote, {
      x: 7.98,
      y: 6.32,
      w: 4.66,
      h: 0.34,
      fontSize: 6.2,
      italic: true,
      color: COLORS.slate,
      fontFace: FONT,
    });
  }

  // SLIDE 4/8 : MISE EN ŒUVRE
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.miseEnOeuvre.title,
      'MISE EN ŒUVRE',
      state.miseEnOeuvre.badgeDesc,
      4,
      state.meta.footer,
      TOTAL
    );

    drawGanttNative(pptx, slide, state.miseEnOeuvre.gantt, 0.68, 1.78, 11.96, 2.55, 'Plan d’action crise → pérennisation ISO 9001');

    // QQOQCCP left
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 4.52,
      w: 6.5,
      h: 2.18,
      rectRadius: 0.08,
      fill: { color: COLORS.white },
      line: { color: COLORS.line, width: 0.75 },
    });
    slide.addText('QQOQCCP synthétique — Pilotage de crise Supply Chain', {
      x: 0.84,
      y: 4.62,
      w: 6.1,
      h: 0.24,
      fontSize: 9,
      bold: true,
      color: COLORS.navy,
      fontFace: FONT,
    });
    slide.addText(
      state.miseEnOeuvre.qqoqccp.map((it) => `• ${it.q} ${it.a}`).join('\n'),
      {
        x: 0.84,
        y: 4.9,
        w: 6.18,
        h: 1.68,
        fontSize: 7.4,
        color: COLORS.slate,
        valign: 'top',
        lineSpacingMultiple: 1.18,
        fontFace: FONT,
      }
    );

    // PDCA ritual right
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 7.38,
      y: 4.52,
      w: 5.26,
      h: 2.18,
      rectRadius: 0.08,
      fill: { color: COLORS.orangeSoft },
      line: { color: COLORS.orangeBorder, width: 1 },
    });
    slide.addText(state.miseEnOeuvre.ritualTitle, {
      x: 7.54,
      y: 4.62,
      w: 4.94,
      h: 0.24,
      fontSize: 9,
      bold: true,
      color: '92400E',
      fontFace: FONT,
    });
    slide.addText(
      state.miseEnOeuvre.ritualSteps.map((st) => `▸ ${st}`).join('\n'),
      {
        x: 7.54,
        y: 4.9,
        w: 4.94,
        h: 1.68,
        fontSize: 7.3,
        color: '78350F',
        valign: 'top',
        lineSpacingMultiple: 1.22,
        fontFace: FONT,
      }
    );
  }

  // SLIDE 5/8 : OUTILS (4 états de la chaîne + 8D)
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.outils.title,
      'OUTILS',
      state.outils.badgeDesc,
      5,
      state.meta.footer,
      TOTAL
    );

    const toneColor = (t: Mission2SupplyChainState['outils']['chainStates'][number]['tone']) => {
      if (t === 'normal') return { bg: COLORS.blueSoft, head: COLORS.blue, border: COLORS.blue };
      if (t === 'alert') return { bg: COLORS.redSoft, head: COLORS.red, border: COLORS.red };
      if (t === 'double') return { bg: COLORS.orangeSoft, head: COLORS.orange, border: COLORS.orange };
      return { bg: COLORS.greenSoft, head: COLORS.green, border: COLORS.green };
    };

    state.outils.chainStates.forEach((cs, idx) => {
      const cx = 0.68 + idx * 3.04;
      const tc = toneColor(cs.tone);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 1.82,
        w: 2.86,
        h: 1.95,
        rectRadius: 0.09,
        fill: { color: tc.bg },
        line: { color: tc.border, width: 1.1 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 1.82,
        w: 2.86,
        h: 0.42,
        rectRadius: 0.08,
        fill: { color: tc.head },
        line: { color: tc.head, width: 0 },
      });
      slide.addText(`${cs.step}. ${cs.title} · ${cs.period}`, {
        x: cx + 0.08,
        y: 1.82,
        w: 2.7,
        h: 0.42,
        fontSize: 7.7,
        bold: true,
        color: COLORS.white,
        align: 'center',
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addText(
        [
          { text: `${cs.summary}\n\n`, options: { fontSize: 7.4, color: COLORS.navy } },
          { text: cs.metrics, options: { fontSize: 6.7, bold: true, color: tc.head } },
        ],
        { x: cx + 0.14, y: 2.34, w: 2.58, h: 1.32, valign: 'middle', fontFace: FONT }
      );
      if (idx < 3) {
        slide.addText('→', {
          x: cx + 2.85,
          y: 2.58,
          w: 0.22,
          h: 0.36,
          fontSize: 15,
          bold: true,
          color: COLORS.navy,
          align: 'center',
          fontFace: FONT,
        });
      }
    });

    // 8D grid
    slide.addText('Démarche 8D (D0 → D8) — Gestion complète de la crise fournisseur', {
      x: 0.68,
      y: 3.96,
      w: 11.9,
      h: 0.26,
      fontSize: 9.5,
      bold: true,
      color: COLORS.navy,
      fontFace: FONT,
    });
    state.outils.eightD.forEach((st, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const dx = 0.68 + col * 4.04;
      const dy = 4.3 + row * 0.8;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: dx,
        y: dy,
        w: 3.88,
        h: 0.7,
        rectRadius: 0.08,
        fill: { color: st.highlight ? COLORS.orangeSoft : COLORS.white },
        line: { color: st.highlight ? COLORS.orangeBorder : COLORS.line, width: st.highlight ? 1 : 0.75 },
      });
      slide.addText(
        [
          { text: `${st.code} · ${st.title}\n`, options: { fontSize: 7.8, bold: true, color: st.highlight ? '92400E' : COLORS.teal } },
          { text: st.content, options: { fontSize: 7, color: COLORS.slate } },
        ],
        { x: dx + 0.14, y: dy + 0.06, w: 3.6, h: 0.58, valign: 'middle', fontFace: FONT }
      );
    });
  }

  // SLIDE 6/8 : RÉSULTATS
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.resultats.title,
      'RÉSULTATS',
      state.resultats.badgeDesc,
      6,
      state.meta.footer,
      TOTAL
    );

    const rRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Indicateur', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Avant', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Résultat', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Preuve', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
      ],
      ...state.resultats.rows.map((r) => [
        { text: r.indicator, options: { bold: true, color: COLORS.navy, fill: { color: COLORS.white } } },
        { text: r.before, options: { color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: r.after, options: { bold: true, color: r.highlight ? COLORS.green : COLORS.teal, fill: { color: r.highlight ? COLORS.greenSoft : COLORS.white } } },
        { text: r.proof, options: { color: COLORS.slateMuted, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(rRows, {
      x: 0.68,
      y: 1.82,
      w: 7.35,
      h: 3.45,
      colW: [2.4, 1.55, 1.85, 1.55],
      fontSize: 7.4,
      fontFace: FONT,
      border: { type: 'solid', color: COLORS.line, pt: 0.5 },
      valign: 'middle',
    });

    // Right: FP HYMD_HDE Sans Chine vs Avec substitution Chine (real chart!)
    const months = ['Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.'];
    const withoutCh = [237, -138, -158, -623, -683, -745, -799];
    const withCh = [237, 200, 400, 750, 950, 1150, 1150];
    slide.addChart(
      pptx.ChartType.line,
      [
        { name: 'Sans Chine (rupture)', labels: months, values: withoutCh },
        { name: 'Avec dérog. HYMDHDE2', labels: months, values: withCh },
      ],
      {
        x: 8.2,
        y: 1.82,
        w: 4.44,
        h: 3.45,
        title: 'Dispo FP HYMD_HDE (mars → sept. 2022)',
        showTitle: true,
        titleFontSize: 10,
        titleColor: COLORS.navy,
        showLegend: true,
        legendPos: 'b',
        legendFontSize: 8,
        chartColors: [COLORS.red, COLORS.green],
        lineSize: 2.5,
      }
    );

    slide.addText(state.resultats.fieldNote, {
      x: 0.68,
      y: 5.44,
      w: 11.96,
      h: 0.42,
      fontSize: 8,
      color: COLORS.navy,
      valign: 'middle',
      fontFace: FONT,
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 5.96,
      w: 11.96,
      h: 0.66,
      rectRadius: 0.08,
      fill: { color: COLORS.orangeSoft },
      line: { color: COLORS.orangeBorder, width: 1, dashType: 'dash' },
    });
    slide.addText(state.resultats.pendingNote, {
      x: 0.88,
      y: 6.02,
      w: 11.56,
      h: 0.54,
      fontSize: 7.8,
      color: '92400E',
      valign: 'middle',
      fontFace: FONT,
    });
  }

  // SLIDE 7/8 : RECUL
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.recul.title,
      'RECUL',
      state.recul.badgeDesc,
      7,
      state.meta.footer,
      TOTAL
    );

    const cols = [
      { title: 'Réussites', body: state.recul.successes, head: COLORS.teal },
      { title: 'Limites assumées', body: state.recul.limits, head: COLORS.orange },
      { title: 'Ce que je ferais aujourd’hui', body: state.recul.today, head: COLORS.navy },
    ];
    cols.forEach((c, idx) => {
      const cx = 0.68 + idx * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 1.84,
        w: 3.84,
        h: 2.35,
        rectRadius: 0.08,
        fill: { color: COLORS.white },
        line: { color: COLORS.line, width: 0.75 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: cx,
        y: 1.84,
        w: 3.84,
        h: 0.5,
        fill: { color: c.head },
        line: { color: c.head, width: 0 },
      });
      slide.addText(c.title, {
        x: cx + 0.14,
        y: 1.84,
        w: 3.56,
        h: 0.5,
        fontSize: 10.5,
        bold: true,
        color: COLORS.white,
        valign: 'middle',
        fontFace: FONT,
      });
      slide.addText(c.body, {
        x: cx + 0.16,
        y: 2.48,
        w: 3.52,
        h: 1.56,
        fontSize: 8.5,
        color: COLORS.slate,
        valign: 'top',
        lineSpacingMultiple: 1.25,
        fontFace: FONT,
      });
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 4.44,
      w: 11.96,
      h: 0.88,
      rectRadius: 0.1,
      fill: { color: COLORS.white },
      line: { color: COLORS.teal, width: 1.25 },
    });
    slide.addText(state.recul.quote, {
      x: 1.0,
      y: 4.52,
      w: 11.32,
      h: 0.72,
      fontSize: 12.5,
      italic: true,
      bold: true,
      color: COLORS.navy,
      align: 'center',
      valign: 'middle',
      fontFace: FONT_TITLE,
    });

    // Academic framing box
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.68,
      y: 5.52,
      w: 11.96,
      h: 1.12,
      rectRadius: 0.08,
      fill: { color: COLORS.tealLight },
      line: { color: COLORS.teal, width: 0.75 },
    });
    slide.addText(`Regard académique UTT · ${state.recul.academicNotions}`, {
      x: 0.88,
      y: 5.6,
      w: 11.5,
      h: 0.24,
      fontSize: 8.8,
      bold: true,
      color: COLORS.teal,
      fontFace: FONT,
    });
    slide.addText(
      [
        { text: 'Sur le terrain : ', options: { bold: true, color: COLORS.navy } },
        { text: `${state.recul.terrainAction}\n`, options: { color: COLORS.slate } },
        { text: 'Version formelle GI : ', options: { bold: true, color: COLORS.navy } },
        { text: state.recul.todayUpgrade, options: { color: COLORS.slate } },
      ],
      { x: 0.88, y: 5.88, w: 11.5, h: 0.68, fontSize: 7.9, valign: 'middle', lineSpacingMultiple: 1.25, fontFace: FONT }
    );
  }

  // SLIDE 8/8 : COMPÉTENCES
  {
    const slide = pptx.addSlide();
    addSlideChrome(
      pptx,
      slide,
      `${state.meta.eyebrow} · VERSION LIGHT`,
      state.competences.title,
      'COMPÉTENCES',
      state.competences.badgeDesc,
      8,
      state.meta.footer,
      TOTAL
    );

    const cRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Bloc RNCP37743', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Niveau', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal }, align: 'center' } },
        { text: 'Ce que j’ai fait', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
        { text: 'Preuve associée', options: { bold: true, color: COLORS.white, fill: { color: COLORS.teal } } },
      ],
      ...state.competences.blocks.map((b) => [
        { text: `${b.code} · ${b.label}`, options: { bold: true, color: COLORS.navy, fill: { color: COLORS.white } } },
        {
          text: b.level,
          options: {
            bold: true,
            align: 'center' as const,
            color: b.level === 'Dominant' ? COLORS.white : COLORS.teal,
            fill: { color: b.level === 'Dominant' ? COLORS.navy : COLORS.tealLight },
          },
        },
        { text: b.action, options: { color: COLORS.slate, fill: { color: COLORS.white } } },
        { text: b.proof, options: { color: COLORS.slateMuted, fill: { color: COLORS.white } } },
      ]),
    ];
    slide.addTable(cRows, {
      x: 0.68,
      y: 1.9,
      w: 11.96,
      h: 4.15,
      colW: [2.25, 1.35, 5.76, 2.6],
      fontSize: 8.6,
      fontFace: FONT,
      border: { type: 'solid', color: COLORS.line, pt: 0.5 },
      valign: 'middle',
    });

    slide.addText(
      'Pièces justificatives jointes au dossier : 1-Chaine_appro_Runipsys · 2-Rapport_Supply_Chain-VAE_UTT · RefCritique2022 (Tableau, Plaques, OMAL, FPHydro, FD) · diagramme_fournisseurs.',
      {
        x: 0.68,
        y: 6.26,
        w: 11.96,
        h: 0.36,
        fontSize: 7.8,
        italic: true,
        color: COLORS.slate,
        valign: 'middle',
        fontFace: FONT,
      }
    );
  }

  await pptx.writeFile({ fileName: 'Mission2_SupplyChain_Version_Light_8Slides.pptx' });
}
