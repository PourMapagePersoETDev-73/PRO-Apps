export type ShiftRegimeId = '1x8' | '2x8' | '3x8' | 'custom';

export interface ShiftRegimeSpec {
  id: Exclude<ShiftRegimeId, 'custom'>;
  label: string;
  hoursPerDay: number;
  shiftsCount: number;
  description: string;
}

export const SHIFT_REGIMES: ShiftRegimeSpec[] = [
  {
    id: '1x8',
    label: '1×8 (8 h/j)',
    hoursPerDay: 8,
    shiftsCount: 1,
    description: '1 équipe de jour (8 heures de production)',
  },
  {
    id: '2x8',
    label: '2×8 (16 h/j)',
    hoursPerDay: 16,
    shiftsCount: 2,
    description: '2 équipes matin + après-midi (16 heures/jour)',
  },
  {
    id: '3x8',
    label: '3×8 (24 h/j)',
    hoursPerDay: 24,
    shiftsCount: 3,
    description: 'Feu continu 24h/24 (3 équipes de 8 h)',
  },
];

export interface SafetyStockInput {
  cycleTimeSec: number;
  cavities: number;
  oeePct: number; // TRS % (default 100 for exact theoretical, or 85-95% workshop)
  hoursPerDay: number;
  daysPerWeek: number; // 5, 6 or 7
  targetStockQty: number;
  weeklyClientDemandQty: number; // Optional weekly customer shipment during buildup (pcs/sem, default 0)
}

export interface SafetyStockResult {
  cyclesPerHour: number;
  partsPerHour: number;
  partsPerShift8h: number;
  partsPerDay: number;
  partsPerWeek: number;
  partsPerMonth: number;
  netPartsPerWeek: number;
  netPartsPerDay: number;
  isNetBuildPositive: boolean;
  hoursNeeded: number;
  shifts8hNeeded: number;
  workingDaysNeeded: number;
  weeksNeeded: number;
  calendarDaysEstimate: number;
  monthsNeeded: number;
  formattedWorkingDuration: string;
}

export function evaluateSafetyStock(input: SafetyStockInput): SafetyStockResult {
  const tc = Math.max(1, input.cycleTimeSec);
  const cavities = Math.max(1, Math.round(input.cavities));
  const oee = Math.max(10, Math.min(100, input.oeePct)) / 100;
  const hoursPerDay = Math.max(1, Math.min(24, input.hoursPerDay));
  const daysPerWeek = Math.max(1, Math.min(7, Math.round(input.daysPerWeek)));
  const targetStockQty = Math.max(1, Math.round(input.targetStockQty));
  const weeklyDemand = Math.max(0, input.weeklyClientDemandQty);

  const cyclesPerHour = (3600 / tc) * oee;
  const partsPerHour = cyclesPerHour * cavities;
  const partsPerShift8h = partsPerHour * 8;
  const partsPerDay = partsPerHour * hoursPerDay;
  const partsPerWeek = partsPerDay * daysPerWeek;
  // Standard industrial month = 52 / 12 = 4.3333 weeks
  const partsPerMonth = partsPerWeek * (52 / 12);

  const netPartsPerWeek = partsPerWeek - weeklyDemand;
  const netPartsPerDay = netPartsPerWeek / daysPerWeek;
  const isNetBuildPositive = netPartsPerWeek > 0.001;

  const weeksNeeded = isNetBuildPositive ? targetStockQty / netPartsPerWeek : Infinity;
  const workingDaysNeeded = isNetBuildPositive ? targetStockQty / netPartsPerDay : Infinity;
  const hoursNeeded = Number.isFinite(workingDaysNeeded) ? workingDaysNeeded * hoursPerDay : Infinity;
  const shifts8hNeeded = Number.isFinite(hoursNeeded) ? hoursNeeded / 8 : Infinity;
  const monthsNeeded = Number.isFinite(weeksNeeded) ? weeksNeeded / (52 / 12) : Infinity;

  // Calendar days estimate accounting for non-working days in the week (if 5 or 6 days/week)
  let calendarDaysEstimate = Infinity;
  if (Number.isFinite(workingDaysNeeded)) {
    const fullWeeks = Math.floor(workingDaysNeeded / daysPerWeek);
    const remWorkingDays = workingDaysNeeded - fullWeeks * daysPerWeek;
    calendarDaysEstimate = fullWeeks * 7 + remWorkingDays;
  }

  let formattedWorkingDuration = 'Impossible (expéd. ≥ prod)';
  if (Number.isFinite(workingDaysNeeded)) {
    const wholeDays = Math.floor(workingDaysNeeded);
    const remHours = (workingDaysNeeded - wholeDays) * hoursPerDay;
    const h = Math.floor(remHours);
    const m = Math.round((remHours - h) * 60);
    if (wholeDays === 0) {
      formattedWorkingDuration = `${h} h ${m.toString().padStart(2, '0')} min`;
    } else {
      formattedWorkingDuration = `${wholeDays} j ouvré${wholeDays > 1 ? 's' : ''} + ${h} h ${m
        .toString()
        .padStart(2, '0')} min`;
    }
  }

  return {
    cyclesPerHour,
    partsPerHour,
    partsPerShift8h,
    partsPerDay,
    partsPerWeek,
    partsPerMonth,
    netPartsPerWeek,
    netPartsPerDay,
    isNetBuildPositive,
    hoursNeeded,
    shifts8hNeeded,
    workingDaysNeeded,
    weeksNeeded,
    calendarDaysEstimate,
    monthsNeeded,
    formattedWorkingDuration,
  };
}

// ============================================================
// ISO Week Calendar & Safety Stock Weekly Planning Engine
// ============================================================

export interface IsoWeekInfo {
  week: number;
  year: number;
  key: string; // e.g. "2025-W20"
  label: string; // e.g. "S20/2025"
  shortLabel: string; // e.g. "S20"
  monday: Date;
  sunday: Date;
  dateRange: string; // e.g. "12–18 mai"
}

export function isoWeekToMonday(week: number, year: number): Date {
  const safeYear = Math.max(2020, Math.min(2050, Math.round(year)));
  const safeWeek = Math.max(1, Math.min(53, Math.round(week)));
  // Jan 4 is always in ISO week 1
  const jan4 = new Date(Date.UTC(safeYear, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7; // Monday = 1 ... Sunday = 7
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));
  const targetMonday = new Date(week1Monday);
  targetMonday.setUTCDate(week1Monday.getUTCDate() + (safeWeek - 1) * 7);
  return targetMonday;
}

export function getIsoWeekFromDate(date: Date): { week: number; year: number } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { week, year: isoYear };
}

const FR_MONTHS_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

export function formatIsoWeekRange(monday: Date, sunday: Date): string {
  const mDay = monday.getUTCDate();
  const mMonth = FR_MONTHS_SHORT[monday.getUTCMonth()];
  const sDay = sunday.getUTCDate();
  const sMonth = FR_MONTHS_SHORT[sunday.getUTCMonth()];
  if (monday.getUTCMonth() === sunday.getUTCMonth()) {
    return `${mDay}–${sDay} ${sMonth}`;
  }
  return `${mDay} ${mMonth}–${sDay} ${sMonth}`;
}

export function addIsoWeeks(week: number, year: number, offset: number): IsoWeekInfo {
  const startMon = isoWeekToMonday(week, year);
  const monday = new Date(startMon);
  monday.setUTCDate(startMon.getUTCDate() + offset * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const iso = getIsoWeekFromDate(monday);
  const wStr = iso.week.toString().padStart(2, '0');
  return {
    week: iso.week,
    year: iso.year,
    key: `${iso.year}-W${wStr}`,
    label: `S${wStr}/${iso.year}`,
    shortLabel: `S${wStr}`,
    monday,
    sunday,
    dateRange: formatIsoWeekRange(monday, sunday),
  };
}

export function diffIsoWeeks(
  startWeek: number,
  startYear: number,
  endWeek: number,
  endYear: number
): number {
  const m1 = isoWeekToMonday(startWeek, startYear);
  const m2 = isoWeekToMonday(endWeek, endYear);
  return Math.round((m2.getTime() - m1.getTime()) / (7 * 86400000));
}

export type WeekPlanStatus = 'active' | 'boost' | 'stop';

export interface WeekPlanOverride {
  status: WeekPlanStatus;
  normalProd?: number;
  overProd?: number;
  note?: string;
}

export interface WeeklyStockRow {
  index: number;
  key: string;
  week: number;
  year: number;
  label: string;
  shortLabel: string;
  dateRange: string;
  status: WeekPlanStatus;
  isDeadlineWeek: boolean;
  isBeforeDeadline: boolean;
  isCompletionWeek: boolean;
  normalProd: number;
  overProd: number;
  totalProd: number;
  cumulativeStock: number;
  fillPct: number;
  remainingToTarget: number;
  note: string;
}

export interface WeeklyStockPlanInput {
  startWeek: number;
  startYear: number;
  deadlineWeek: number;
  deadlineYear: number;
  includeDeadlineWeekInProd: boolean; // false = stock must be ready at start of S29 (prod S20..S28)
  baseNormalProd: number;
  baseOverProd: number;
  targetStockQty: number;
  extraWeeksAfter?: number;
  overrides: Record<string, WeekPlanOverride>;
}

export interface WeeklyStockPlanSummary {
  rows: WeeklyStockRow[];
  windowTotalWeeks: number; // weeks available before deadline
  activeWeeksInWindow: number;
  stopWeeksInWindow: number;
  stockAtDeadline: number;
  fillPctAtDeadline: number;
  gapAtDeadline: number; // positive = shortfall, <= 0 = surplus/complete
  isOnTime: boolean;
  completionWeekIndex: number | null;
  completionWeekLabel: string | null;
  requiredOverProdPerActiveWeek: number;
  weeksNeededAtBaseRate: number;
}

export function buildWeeklyStockPlan(input: WeeklyStockPlanInput): WeeklyStockPlanSummary {
  const safeTarget = Math.max(1, Math.round(input.targetStockQty));
  const baseNormal = Math.max(0, Math.round(input.baseNormalProd));
  const baseOver = Math.round(input.baseOverProd);

  const rawDiff = diffIsoWeeks(
    input.startWeek,
    input.startYear,
    input.deadlineWeek,
    input.deadlineYear
  );
  // Number of production weeks available before or including deadline
  const windowProdCount = Math.max(
    1,
    rawDiff + (input.includeDeadlineWeekInProd ? 1 : 0)
  );
  const deadlineRowOffset = Math.max(0, rawDiff);

  const estWeeksNeeded =
    baseOver > 0 ? Math.ceil(safeTarget / baseOver) : windowProdCount + 4;
  const totalRows = Math.min(
    36,
    Math.max(
      deadlineRowOffset + 1 + (input.extraWeeksAfter ?? 2),
      estWeeksNeeded + 1,
      10
    )
  );

  const rows: WeeklyStockRow[] = [];
  let cumulative = 0;
  let completionWeekIndex: number | null = null;
  let completionWeekLabel: string | null = null;
  let activeWeeksInWindow = 0;
  let stopWeeksInWindow = 0;
  let stockAtDeadline = 0;

  for (let idx = 0; idx < totalRows; idx++) {
    const info = addIsoWeeks(input.startWeek, input.startYear, idx);
    const ov = input.overrides[info.key];
    const isDeadlineWeek = idx === deadlineRowOffset;
    const isBeforeDeadline = input.includeDeadlineWeekInProd
      ? idx <= deadlineRowOffset
      : idx < deadlineRowOffset;

    const status: WeekPlanStatus = ov?.status ?? 'active';

    let normalProd = baseNormal;
    let overProd = baseOver;
    if (status === 'stop') {
      normalProd = ov?.normalProd !== undefined ? Math.max(0, Math.round(ov.normalProd)) : 0;
      overProd = 0;
    } else if (status === 'boost') {
      normalProd = ov?.normalProd !== undefined ? Math.max(0, Math.round(ov.normalProd)) : baseNormal;
      overProd =
        ov?.overProd !== undefined
          ? Math.round(ov.overProd)
          : Math.round(baseOver * 1.5);
    } else {
      normalProd = ov?.normalProd !== undefined ? Math.max(0, Math.round(ov.normalProd)) : baseNormal;
      overProd = ov?.overProd !== undefined ? Math.round(ov.overProd) : baseOver;
    }

    // For deadline week when stock must be ready AT START of deadline week:
    // stockAtDeadline is evaluated just before S29 (end of last prod week), or end of S29 if included
    const prevCumulative = cumulative;
    if (isBeforeDeadline) {
      if (status === 'stop') {
        stopWeeksInWindow += 1;
      } else {
        activeWeeksInWindow += 1;
      }
    }

    cumulative = Math.max(0, prevCumulative + overProd);
    const totalProd = normalProd + overProd;

    if (input.includeDeadlineWeekInProd) {
      if (idx === deadlineRowOffset) {
        stockAtDeadline = cumulative;
      }
    } else {
      if (idx === deadlineRowOffset) {
        // Stock ready at start of S29 = cumulative achieved at end of S28
        stockAtDeadline = prevCumulative;
      }
    }

    const reachedHere = prevCumulative < safeTarget && cumulative >= safeTarget;
    if (reachedHere && completionWeekIndex === null) {
      completionWeekIndex = idx;
      completionWeekLabel = info.label;
    }

    const defaultNote =
      status === 'stop'
        ? 'Arrêt / tampon'
        : isDeadlineWeek && !input.includeDeadlineWeekInProd
          ? 'Livraison stock S29'
          : status === 'boost'
            ? 'Renfort (+50 % surprod.)'
            : '';

    rows.push({
      index: idx,
      key: info.key,
      week: info.week,
      year: info.year,
      label: info.label,
      shortLabel: info.shortLabel,
      dateRange: info.dateRange,
      status,
      isDeadlineWeek,
      isBeforeDeadline,
      isCompletionWeek: reachedHere,
      normalProd,
      overProd,
      totalProd,
      cumulativeStock: cumulative,
      fillPct: Math.min(130, (cumulative / safeTarget) * 100),
      remainingToTarget: safeTarget - cumulative,
      note: ov?.note ?? defaultNote,
    });
  }

  // Fallback if deadlineRowOffset >= totalRows
  if (deadlineRowOffset === 0 && !input.includeDeadlineWeekInProd) {
    stockAtDeadline = 0;
  }

  const fillPctAtDeadline = (stockAtDeadline / safeTarget) * 100;
  const gapAtDeadline = safeTarget - stockAtDeadline;
  const isOnTime = stockAtDeadline >= safeTarget;
  const requiredOverProdPerActiveWeek =
    activeWeeksInWindow > 0 ? safeTarget / activeWeeksInWindow : safeTarget;
  const weeksNeededAtBaseRate = baseOver > 0 ? safeTarget / baseOver : Infinity;

  return {
    rows,
    windowTotalWeeks: windowProdCount,
    activeWeeksInWindow,
    stopWeeksInWindow,
    stockAtDeadline,
    fillPctAtDeadline,
    gapAtDeadline,
    isOnTime,
    completionWeekIndex,
    completionWeekLabel,
    requiredOverProdPerActiveWeek,
    weeksNeededAtBaseRate,
  };
}
