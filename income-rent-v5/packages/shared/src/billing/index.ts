/**
 * billing — 租房計費共享核心
 *
 * 這是全系統「唯一能算錢」的地方。前端只傳讀數與單價，金額一律由本模組產生。
 * 規則整合自：TechFunWay/rental（快照/結轉/容差）、房東利器（保底/收租日推導）、
 * 智小窝（階梯/滯納金/分攤）。詳見各檔註解內標明的源碼出處。
 */
export * from './money.js';
export * from './penalty.js';
export * from './schedule.js';
