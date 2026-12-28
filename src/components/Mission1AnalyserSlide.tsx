// Real data directly sourced from user's Présentation_Mission1et2_20260108.pdf (p. 4) & prompt
const MODULFLOW_SALE_EUR = 13200; // 6 pts × 2 200 €
const MODULFLOW_COST_ITEMS = [
  { id: 'achat', label: 'Achat Yudo', short: 'Achat Yudo', value: 5200, color: '#0B192C' },
  { id: 'be', label: 'BE / Lancement', short: 'BE / Lanc.', value: 1100, color: '#0F5C6E' },
  { id: 'cn', label: 'Port CN → Méry', short: 'Port CN', value: 1050, color: '#D95D1E' },
  { id: 'montage', label: 'Montage', short: 'Montage', value: 500, color: '#64748B' },
  { id: 'eu', label: 'Port Europe', short: 'Port EU', value: 500, color: '#94A3B8' },
] as const;

const TOTAL_COST_EUR = MODULFLOW_COST_ITEMS.reduce((s, it) => s + it.value, 0); // 8 350 €
const MARGIN_2200 = MODULFLOW_SALE_EUR - TOTAL_COST_EUR; // 4 850 € (36.7%)
const MARGIN_1800 = 6 * 1800 - TOTAL_COST_EUR; // 2 450 € (22.7%)
// Required monthly points to keep same gross margin pool as 200 pts/m at 2 200 €/pt
const REQUIRED_PTS_AT_1800 = Math.round((200 * (MARGIN_2200 / 6)) / (MARGIN_1800 / 6)); // ~396 pts/m

const ISHIKAWA_TOP = [
  {
    title: 'MILIEU (Marché)',
    color: '#0B192C',
    causes: [
      'Délocalisation moules → Asie',
      'Crise auto FR / EU, prix ↓',
      'PT 55 % · IT 25 % · Autres 20 %',
    ],
  },
  {
    title: 'MATIÈRE / PRODUIT',
    color: '#0F5C6E',
    causes: [
      'Achat Yudo : 5 200 € (62 %)',
      'Dist. 34–52 vs Yudo 55–65 mm',
      'Composants non compatibles',
    ],
  },
  {
    title: 'MÉTHODE / FLUX',
    color: '#D95D1E',
    causes: [
      'Trop de variantes Ø (BE 1 100 €)',
      'Double transit CN→Méry→EU',
      'Pas de CDC coût FR–CN à T0',
    ],
  },
] as const;

const ISHIKAWA_BOTTOM = [
  {
    title: 'MAIN-D’ŒUVRE / ORGA',
    color: '#1E40AF',
    causes: [
      '4 cultures (FR / CN / KR / PT)',
      'Pas de service marketing dédié',
      'BE réduit, pilotage à distance',
    ],
  },
  {
    title: 'MOYENS / MATÉRIEL',
    color: '#475569',
    causes: [
      'Méry fermé → dép. Suzhou',
      'Outillages petits Ø spécifiques',
      'Délai total ≈ 13 sem. critique',
    ],
  },
] as const;

const FIVE_WHYS = [
  {
    step: 'P1',
    q: 'Volume 100 vs 200 pts/m ?',
    a: 'Délocalisation des moules vers l’Asie et prix de vente (2 200 €/pt) trop élevés.',
  },
  {
    step: 'P2',
    q: 'Pourquoi ne pas baisser à 1 800 € seul ?',
    a: `À coût constant (8 350 €), la marge chute de 4 850 € à 2 450 € (~${REQUIRED_PTS_AT_1800} pts/m requis).`,
  },
  {
    step: 'P3',
    q: 'Pourquoi le coût atteint-il 8 350 € ?',
    a: '88 % sur 3 postes : Achat Yudo (5 200 €), BE (1 100 €) et Port CN (1 050 €).',
  },
  {
    step: 'P4',
    q: 'Pourquoi ces 3 postes pèsent autant ?',
    a: 'Dist. 34–52 vs 55–65 mm, trop de variantes Ø et double transit via Méry.',
  },
  {
    step: 'P5',
    q: 'Cause racine',
    a: 'Absence de gamme coût-cible rationalisée et de flux logistique direct adaptés au marché.',
    isRoot: true,
  },
] as const;

function CostParetoSvg() {
  let running = 0;
  const series = MODULFLOW_COST_ITEMS.map((item) => {
    running += item.value;
    return {
      ...item,
      pct: (item.value / TOTAL_COST_EUR) * 100,
      cumPct: (running / TOTAL_COST_EUR) * 100,
    };
  });

  const w = 390;
  const h = 192;
  const padL = 34;
  const padR = 34;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxEur = 6000;
  const stepX = plotW / series.length;
  const barW = 36;

  const points = series.map((s, idx) => {
    const cx = padL + idx * stepX + stepX / 2;
    const cy = padT + plotH - (s.cumPct / 100) * plotH;
    return `${cx},${cy}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
      {/* Grid */}
      {[0, 25, 50, 75, 100].map((pct) => {
        const y = padT + plotH - (pct / 100) * plotH;
        return (
          <g key={pct}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke={pct === 80 ? '#D95D1E' : '#E2E8F0'}
              strokeWidth={pct === 80 ? 1 : 0.7}
            />
            <text
              x={w - padR + 4}
              y={y + 3}
              fontSize="7.5"
              fontFamily="monospace"
              fill="#64748B"
            >
              {pct}%
            </text>
          </g>
        );
      })}

      {/* 80% Pareto threshold dashed line */}
      <line
        x1={padL}
        y1={padT + plotH - 0.8 * plotH}
        x2={w - padR}
        y2={padT + plotH - 0.8 * plotH}
        stroke="#D95D1E"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <text
        x={w - padR - 2}
        y={padT + plotH - 0.8 * plotH - 3}
        textAnchor="end"
        fontSize="7.2"
        fontWeight="700"
        fill="#D95D1E"
      >
        Seuil 80 %
      </text>

      {/* Bars */}
      {series.map((s, idx) => {
        const cx = padL + idx * stepX + stepX / 2;
        const barH = (s.value / maxEur) * plotH;
        const y = padT + plotH - barH;
        return (
          <g key={s.id}>
            <rect
              x={cx - barW / 2}
              y={y}
              width={barW}
              height={barH}
              rx={3}
              fill={s.color}
            />
            <text
              x={cx}
              y={Math.max(padT + 8, y - 4)}
              textAnchor="middle"
              fontSize="7.6"
              fontWeight="700"
              fontFamily="monospace"
              fill="#0B192C"
            >
              {s.value.toLocaleString('fr-FR')}€
            </text>
            <text
              x={cx}
              y={h - 19}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#1E293B"
            >
              {s.short}
            </text>
            <text
              x={cx}
              y={h - 8}
              textAnchor="middle"
              fontSize="7"
              fontFamily="monospace"
              fill="#64748B"
            >
              {s.pct.toFixed(0)}%
            </text>
          </g>
        );
      })}

      {/* Cumulative curve */}
      <polyline
        fill="none"
        stroke="#D95D1E"
        strokeWidth="2.2"
        points={points.join(' ')}
      />
      {series.map((s, idx) => {
        const cx = padL + idx * stepX + stepX / 2;
        const cy = padT + plotH - (s.cumPct / 100) * plotH;
        return (
          <g key={`pt-${s.id}`}>
            <circle cx={cx} cy={cy} r="3.4" fill="#FFFFFF" stroke="#D95D1E" strokeWidth="1.8" />
            <text
              x={cx}
              y={cy - 6}
              textAnchor="middle"
              fontSize="7"
              fontWeight="700"
              fontFamily="monospace"
              fill="#C2410C"
            >
              {s.cumPct.toFixed(0)}%
            </text>
          </g>
        );
      })}

      {/* Left Y axis hint */}
      <text x={4} y={padT + 4} fontSize="7.2" fontFamily="monospace" fill="#64748B">
        6k€
      </text>
      <text x={4} y={padT + plotH + 2} fontSize="7.2" fontFamily="monospace" fill="#64748B">
        0€
      </text>
    </svg>
  );
}

function Ishikawa5MSvg() {
  return (
    <svg
      viewBox="0 0 610 218"
      className="w-full h-auto select-none"
      role="img"
      aria-label="Diagramme d'Ishikawa 5M - Perte de volume et prix trop élevé"
    >
      {/* Main spine */}
      <line x1="12" y1="112" x2="454" y2="112" stroke="#0B192C" strokeWidth="3.2" />
      <polygon points="452,105 466,112 452,119" fill="#D95D1E" />

      {/* Top 3 branches */}
      {ISHIKAWA_TOP.map((br, idx) => {
        const xEnd = 132 + idx * 145;
        const xStart = xEnd - 30;
        const boxX = 10 + idx * 146;
        return (
          <g key={br.title}>
            <line x1={xStart} y1="74" x2={xEnd} y2="112" stroke={br.color} strokeWidth="2.2" />
            <rect
              x={boxX}
              y="6"
              width="138"
              height="68"
              rx="6"
              fill="#FFFFFF"
              stroke={br.color}
              strokeWidth="1.4"
            />
            <rect x={boxX} y="6" width="138" height="19" rx="5" fill={br.color} />
            <text
              x={boxX + 69}
              y="18.5"
              textAnchor="middle"
              fontSize="8.1"
              fontWeight="800"
              fill="#FFFFFF"
            >
              {br.title}
            </text>
            {br.causes.map((c, ci) => (
              <text
                key={c}
                x={boxX + 7}
                y={37 + ci * 13}
                fontSize="7.4"
                fill="#1E293B"
                fontWeight={ci === 0 ? '600' : '400'}
              >
                • {c}
              </text>
            ))}
          </g>
        );
      })}

      {/* Bottom 2 branches */}
      {ISHIKAWA_BOTTOM.map((br, idx) => {
        const xEnd = 178 + idx * 172;
        const xStart = xEnd - 30;
        const boxX = 62 + idx * 174;
        return (
          <g key={br.title}>
            <line x1={xStart} y1="149" x2={xEnd} y2="112" stroke={br.color} strokeWidth="2.2" />
            <rect
              x={boxX}
              y="148"
              width="160"
              height="64"
              rx="6"
              fill="#FFFFFF"
              stroke={br.color}
              strokeWidth="1.4"
            />
            <rect x={boxX} y="148" width="160" height="18" rx="5" fill={br.color} />
            <text
              x={boxX + 80}
              y="160"
              textAnchor="middle"
              fontSize="8.0"
              fontWeight="800"
              fill="#FFFFFF"
            >
              {br.title}
            </text>
            {br.causes.map((c, ci) => (
              <text
                key={c}
                x={boxX + 7}
                y={178 + ci * 12.5}
                fontSize="7.4"
                fill="#1E293B"
                fontWeight={ci === 0 ? '600' : '400'}
              >
                • {c}
              </text>
            ))}
          </g>
        );
      })}

      {/* Effect head */}
      <rect x="468" y="64" width="136" height="96" rx="10" fill="#D95D1E" />
      <text x="536" y="83" textAnchor="middle" fontSize="8.2" fontWeight="800" fill="#FDE68A">
        EFFET / PROBLÈME
      </text>
      <text x="536" y="102" textAnchor="middle" fontSize="10.2" fontWeight="800" fill="#FFFFFF">
        100 vs 200 pts/m
      </text>
      <text x="536" y="117" textAnchor="middle" fontSize="8.6" fontWeight="700" fill="#FFFFFF">
        (−50 % vs équilibre)
      </text>
      <line x1="484" y1="126" x2="588" y2="126" stroke="#FDBA74" strokeWidth="1" />
      <text x="536" y="140" textAnchor="middle" fontSize="8.2" fontWeight="700" fill="#FFFFFF">
        Prix 2 200 € → &lt; 1 800 €
      </text>
      <text x="536" y="152" textAnchor="middle" fontSize="7.5" fill="#FFEDD5">
        Délai critique ≈ 13 sem.
      </text>
    </svg>
  );
}

export function Mission1AnalyserBody() {
  return (
    <div className="space-y-2.5">
      {/* 1. Constat chiffré (3 KPI cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C6E]">
            1 · Constat Volume (Crise)
          </p>
          <p className="text-sm font-extrabold text-[#0B192C] font-mono tabular-nums mt-0.5">
            ≈ 100 pts/m <span className="text-rose-700">vs 200 équilibre</span>
          </p>
          <p className="text-[10.5px] text-slate-600">
            −50 % de volume · PT 55 % · IT 25 % · Autres 20 %
          </p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C6E]">
            2 · Structure Modulflow 6 pts
          </p>
          <p className="text-sm font-extrabold text-[#0B192C] font-mono tabular-nums mt-0.5">
            13 200 € <span className="text-slate-500 font-normal">=</span> 8 350 € +{' '}
            <span className="text-emerald-700">4 850 €</span>
          </p>
          <p className="text-[10.5px] text-slate-600">
            Marge brute 36,7 % · Optimax ≈ 1 000 € moins cher
          </p>
        </div>

        <div className="bg-[#FFF4E8] rounded-lg border border-[#D95D1E]/60 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
            3 · Effet ciseau Prix / Marge
          </p>
          <p className="text-sm font-extrabold text-[#9A3412] font-mono tabular-nums mt-0.5">
            1 800 €/pt → marge ÷ 2 ({MARGIN_1800.toLocaleString('fr-FR')} €)
          </p>
          <p className="text-[10.5px] text-[#9A3412]/90">
            Sans baisse coût : ~{REQUIRED_PTS_AT_1800} pts/m requis !
          </p>
        </div>
      </div>

      {/* 2. Ishikawa 5M + Pareto des coûts réels (8 350 €) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className="text-[11px] font-extrabold text-[#0B192C]">
              Diagramme d’Ishikawa (5M) — Causes racines perte de volume &amp; coût
            </h4>
            <span className="text-[9.5px] font-semibold text-slate-500">
              Méthode UTT GI
            </span>
          </div>
          <Ishikawa5MSvg />
        </div>

        <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-2.5 flex flex-col justify-between">
          <div className="mb-1">
            <h4 className="text-[11px] font-extrabold text-[#0B192C]">
              Pareto 80/20 des coûts — Modulflow 6 pts (8 350 €)
            </h4>
            <p className="text-[10px] text-[#D95D1E] font-bold">
              3 postes = 88 % du coût (Achat + BE + Port CN)
            </p>
          </div>
          <CostParetoSvg />
          <div className="rounded bg-slate-50 border border-slate-200 px-2 py-1 text-[10px] text-slate-700 flex items-center justify-between gap-2">
            <span>
              <strong>Pareto flux :</strong> PT 55 % + IT 25 % ={' '}
              <strong className="text-[#0F5C6E]">80 %</strong>
            </span>
            <span className="font-mono text-slate-500">Autres 20 %</span>
          </div>
        </div>
      </div>

      {/* 3. Chaîne causale 5 Pourquoi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {FIVE_WHYS.map((item) => (
          <div
            key={item.step}
            className={`rounded-lg border px-2.5 py-2 text-[10px] leading-snug ${
              'isRoot' in item && item.isRoot
                ? 'bg-[#0B192C] border-[#0B192C] text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                  'isRoot' in item && item.isRoot
                    ? 'bg-[#D95D1E] text-white'
                    : 'bg-[#0F5C6E] text-white'
                }`}
              >
                {item.step}
              </span>
              <span
                className={`font-bold ${
                  'isRoot' in item && item.isRoot ? 'text-amber-300' : 'text-[#0B192C]'
                }`}
              >
                {item.q}
              </span>
            </div>
            <p className={'isRoot' in item && item.isRoot ? 'text-slate-100 font-semibold' : 'text-slate-600'}>
              {item.a}
            </p>
          </div>
        ))}
      </div>

      {/* Clear methodological transition */}
      <p className="text-[10.5px] italic text-slate-600 bg-white/70 border border-slate-200 rounded px-3 py-1">
        <strong className="text-[#0F5C6E] not-italic">Rigueur GI :</strong> Les arbitrages techniques (restriction des Ø cl.1/cl.2, classe 3, EGS, flux direct PT, Modulflow sans plaque) sont des <strong>solutions</strong> : ils sont traités à l’étape suivante <strong>DÉCIDER</strong>, pas dans ANALYSER.
      </p>
    </div>
  );
}
