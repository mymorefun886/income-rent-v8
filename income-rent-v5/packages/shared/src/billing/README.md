# billing — 計費共享核心

全系統「**唯一能算錢**」的地方。前後端一律呼叫本模組，不信任客戶端傳入的金額。

## 規則來源（皆經源碼／實機證實）

| 規則 | 出處 |
|------|------|
| 用量 `max(0, 本月−上月)`、半分容差、峰谷分時 | TechFunWay/rental `server/rental/money.go` |
| 保底「二選一取代」、收租日推導、換表結清 | 房東利器 `Bill_6.js` / `BillForm2.js` |
| 階梯三檔、滯納金三模式、按入住天數分攤 | 智小窝 `EnergyPrice.js` / `OverdueFee.js` / `NeedShared.js` |

## 模組

| 檔 | 內容 |
|----|------|
| `money.ts` | 金額／用量：`round2` `usage` `meterFee` `floorAmountByMoney`（房東利器保底）`floorUsageByVolume`（智小窝保底用量）`stairFee`（階梯）`elecFee`/`touFee`（峰谷）`billStatus` `arrears` |
| `penalty.ts` | `lateFee`（按天％/單次％/固定額 + 延緩期）、`proratedRent`（零散租金跨月分段折算） |
| `schedule.ts` | `nextPeriod` / `utilityPeriod` / `deriveCollectionDay`（收租日推導）、`shareByOccupiedDays`（公區分攤） |
| `index.ts` | 匯出 |

## 重要口徑

- **保底有兩種，不可混用**：房東利器是「保底**金額**」（與計算值二選一）；
  智小窝是「保底**用量**」（把用量抬到下限再乘單價）。
- **階梯價採左閉右開 `[start, end)`**：`{end:200}` 覆蓋 0–199 度。
  若 UI 要顯示「0～200（含）」，請填 `end:201` 或改用 `start` 明確切分。
- **零散租金**：跨月分段計算後累加未捨入值，**最後一次性捨入**，避免誤差累積。
- **分攤**：差額補到最大的一筆，確保分攤總和恆等於總額。

## 測試

```bash
node packages/shared/src/billing/money.test.mjs
node packages/shared/src/billing/rules.test.mjs
```

35 項斷言全部通過（2026-11-28）。
