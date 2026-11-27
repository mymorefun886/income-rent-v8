/**
 * schedule.ts — 賬單週期與收租日推導
 *
 * 房東利器 rentDayChange() 源碼证实兩种模式：
 *   - 租金賬單「先收」：本期起 = 上期結束次日
 *   - 水電賬單「後收」：RentStart = RentEnd − cycle + 1 天
 *
 * 這正是「集中收租日」能做出來的前提：房東在**首期賬單**可自由調整結束日，
 * 之後每期收租日 = 首期週期結束日 + 1 天。
 */

export type BillKind = 'rent' | 'utility';

/** 由上期週期推導下一期（先收模式） */
export function nextPeriod(prevEnd: Date): { start: Date; end: Date } {
  const start = addDays(prevEnd, 1);
  return { start, end: addMonths(start, 1) };
}

/** 後收模式：以應收日（rentEnd）倒推週期起點 */
export function utilityPeriod(rentEnd: Date, cycleValue: number, unit: 'day' | 'month' | 'year'): { start: Date; end: Date } {
  let start: Date;
  if (unit === 'day') start = addDays(rentEnd, -cycleValue + 1);
  else if (unit === 'month') start = addMonths(rentEnd, -cycleValue + 1);
  else start = addYears(rentEnd, -cycleValue + 1);
  return { start, end: new Date(rentEnd) };
}

/**
 * 收租日推導（核心）：
 * 首期賬單的「週期結束日 + 1 天」= 後續每期的固定收租日。
 * 回傳每月幾號（1..31）。
 */
export function deriveCollectionDay(firstBillEnd: Date): number {
  return firstBillEnd.getDate() + 1 > daysInMonthOf(firstBillEnd)
    ? 1
    : firstBillEnd.getDate() + 1;
}

/** 依集中收租日，把某個日期歸到該月的收租日（29~31 號時夾到當月最後一天） */
export function normalizeCollectionDate(year: number, monthIndex: number, collectionDay: number): Date {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(collectionDay, last));
}

/* ---------------- 日期工具（全部本地時間，無 UTC 漂移） ---------------- */

export function addDays(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}
export function addMonths(d: Date, n: number): Date {
  const day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return r;
}
export function addYears(d: Date, n: number): Date { return addMonths(d, n * 12); }
function daysInMonthOf(d: Date): number { return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }

/* ------------------------------------------------------------------ *
 * 公區能源費分攤（智小窝）
 * ------------------------------------------------------------------ */

export interface ShareUnit {
  /** 該租客在本次抄表週期內的入住天數 */
  occupiedDays: number;
  /** 退租/換房時已分攤費用（需扣退） */
  settledShare?: number;
}

/**
 * 按入住天數自動分攤（智小窝口径）：
 *   分攤比例 = 該租客入住天數 ÷ 全部在租租客入住天數總和
 *   若中途退租/換房，扣退其已分攤費用後再攤算。
 * 回傳每單位分攤額，**合計會因四捨五入而微幅不足/超過總額，
 * 故把差額補到最大的一筆**（保證分攤總和 == 總額）。
 */
export function shareByOccupiedDays(total: number, units: ShareUnit[]): { index: number; amount: number }[] {
  if (!units.length || total <= 0) return units.map((_, index) => ({ index, amount: 0 }));
  const sumDays = units.reduce((s, u) => s + Math.max(0, u.occupiedDays), 0);
  if (sumDays <= 0) return units.map((_, index) => ({ index, amount: 0 }));

  const raw = units.map((u, index) => ({
    index,
    days: Math.max(0, u.occupiedDays),
    amount: round2(((total - (u.settledShare ?? 0)) * Math.max(0, u.occupiedDays)) / sumDays),
  }));
  // 把差額歸到最大的一筆，確保加總等於總額
  const diff = round2(total - raw.reduce((s, x) => s + x.amount, 0));
  if (diff !== 0) {
    const biggest = raw.reduce((a, b) => (b.days > a.days ? b : a), raw[0]);
    biggest.amount = round2(biggest.amount + diff);
  }
  return raw;
}

function round2(v: number): number { return Math.round((v + Number.EPSILON) * 100) / 100; }
