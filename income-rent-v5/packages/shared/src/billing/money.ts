export function stairFee(tiers: StairTier[], totalVolume: number): number {
  if (!tiers.length || totalVolume <= 0) return 0;

  let cursor = 0;
  let fee = 0;
  for (const t of tiers) {
    // 未給 start 時，接上前一檔右界的「下一度」（左閉右開，不重疊）
    const lo = t.start !== undefined ? Math.max(cursor, t.start) : cursor;
    // end 為**不含**右界，故本檔宽度 = hi − lo
    const hi = t.end === undefined ? Infinity : Math.max(lo, t.end);
    cursor = hi;
    if (totalVolume <= lo) break;
    const take = Math.min(totalVolume, hi) - lo;
    if (take > 0) fee += take * t.price;
  }
  return round2(fee);
}

/* ------------------------------------------------------------------ *
 * 峰谷分時電價（TechFunWay）
 * ------------------------------------------------------------------ */

export interface ElecReading {
  last: number; now: number; price: number;
}
export interface TouElec {
  peakLast: number; peakNow: number; peakPrice: number;
  valleyLast: number; valleyNow: number; valleyPrice: number;
}

/** 一般電費 */
export function elecFee(r: ElecReading): number { return meterFee(r.last, r.now, r.price); }

/** 峰谷分時：峰用量×峰價 + 谷用量×谷價（任一路倒掛按 0） */
export function touFee(r: TouElec): number {
  return round2(
    usage(r.peakLast, r.peakNow) * (r.peakPrice || 0) +
    usage(r.valleyLast, r.valleyNow) * (r.valleyPrice || 0),
  );
}

/* ------------------------------------------------------------------ *
 * 賬單狀態與欠繳（TechFunWay）
 * ------------------------------------------------------------------ */

export type BillStatus = 'paid' | 'partial' | 'unpaid';

export function billStatus(total: number, paid: number): BillStatus {
  if (total - paid <= FEE_TOLERANCE) return 'paid';
  if (paid > FEE_TOLERANCE) return 'partial';
  return 'unpaid';
}

/** 欠繳額，最小 0 */
export function arrears(total: number, paid: number): number {
  return total - paid <= FEE_TOLERANCE ? 0 : round2(total - paid);
}







