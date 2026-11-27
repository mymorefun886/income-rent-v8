/**
 * penalty.ts — 滯納金（逾期費用）計算
 *
 * 智小窝支援三種模式（源碼 OverdueFee.js 的實際文案）：
 *   daily      「每逾期一天，按當期租賃賬單總額的 ___% 加收」
 *   once       「無視賬單逾期天數，只加收當期租賃賬單總額的 ___%」
 *   fixed      「無視賬單逾期天數，只加收 ___ 元」
 * 另有「延緩期」：逾期 N 天內不計收。
 */

export type PenaltyMode = 'daily' | 'once' | 'fixed';

export interface PenaltyRule {
  mode: PenaltyMode;
  /** daily/once 用的百分比；fixed 用的固定金額 */
  value: number;
  /** 延緩期天數（0=逾期即起算） */
  graceDays?: number;
}

/** 計算滯納金。daysOverdue 為 0 或負值時回傳 0。 */
export function lateFee(rule: PenaltyRule, billTotal: number, daysOverdue: number): number {
  const grace = Math.max(0, rule.graceDays ?? 0);
  if (daysOverdue <= grace) return 0;

  switch (rule.mode) {
    case 'daily': {
      const chargeable = daysOverdue - grace;            // 只對超過延緩期的天數計收
      return round2(billTotal * (rule.value / 100) * chargeable);
    }
    case 'once':
      return round2(billTotal * (rule.value / 100));
    case 'fixed':
      return round2(rule.value);
    default:
      return 0;
  }
}

function round2(v: number): number { return Math.round((v + Number.EPSILON) * 100) / 100; }

/* ------------------------------------------------------------------ *
 * 零散租金（智小窝）— 跨月需分段折算
 * ------------------------------------------------------------------ */

export type ProrationBasis = 'natural' | 'fixed30';

/**
 * 零散租金（首期／退租尾期按比例折算）。
 * 智小窝官方示例（natural）：
 *   2/27–3/5 共7天 → 3000/28*2 + 3000/31*5 = 698.15
 *   ↑ 跨月要**分段按各月天數**折算後相加，非單一均攤。
 *
 * @param start 起始日（含）
 * @param end   結束日（含）
 * @param monthlyRent 月租金
 */
export function proratedRent(start: Date, end: Date, monthlyRent: number, basis: ProrationBasis = 'natural'): number {
  if (end < start || monthlyRent <= 0) return 0;
  let total = 0;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor <= end) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    // 該月的最後一日
    const lastOfMonth = new Date(year, month + 1, 0);
    const segEnd = end < lastOfMonth ? end : lastOfMonth;
    const days = diffDays(cursor, segEnd) + 1;
    const divisor = basis === 'fixed30' ? 30 : daysInMonth(year, month);
    // 累加未捨入原始值，最後一次性捨入：避免逐段捨入造成的誤差累積
    // （智小窝 UI 示例 698.15 為逐段四捨五入的結果，實際 214.2857+483.8710=698.1567→698.16）
    total += (monthlyRent / divisor) * days;
    cursor.setMonth(month + 1, 1); // 移到下個月 1 號
  }
  return round2(total);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function diffDays(a: Date, b: Date): number {
  const ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  return Math.round(ms / 86400000);
}



