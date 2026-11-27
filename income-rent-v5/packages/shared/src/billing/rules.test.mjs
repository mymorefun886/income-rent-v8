// 驗證 penalty.ts / schedule.ts 的規則
const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100;

/* ---- penalty.ts ---- */
function lateFee(rule, total, days){
  const grace = Math.max(0, rule.graceDays ?? 0);
  if (days <= grace) return 0;
  switch(rule.mode){
    case 'daily': { const d = days - grace; return round2(total*(rule.value/100)*d); }
    case 'once':  return round2(total*(rule.value/100));
    case 'fixed': return round2(rule.value);
    default: return 0;
  }
}
/* ---- proratedRent（跨月分段） ---- */
function dim(y,m){ return new Date(y,m+1,0).getDate(); }
function diff(a,b){ return Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000); }
function prorated(start,end,rent,basis='natural'){
  if(end<start||rent<=0)return 0;
  let total=0; const c=new Date(start.getFullYear(),start.getMonth(),start.getDate());
  while(c<=end){
    const y=c.getFullYear(), m=c.getMonth();
    const segEnd = end < new Date(y,m+1,0) ? end : new Date(y,m+1,0);
    const days = diff(c,segEnd)+1;
    const div = basis==='fixed30'?30:dim(y,m);
    total += rent/div*days;
    c.setMonth(m+1,1);
  }
  return round2(total);
}
/* ---- schedule ---- */
const addDays=(d,n)=>{const r=new Date(d.getFullYear(),d.getMonth(),d.getDate());r.setDate(r.getDate()+n);return r;};
const deriveDay = e => e.getDate()+1 > new Date(e.getFullYear(),e.getMonth()+1,0).getDate() ? 1 : e.getDate()+1;

let pass=0, fail=0;
const chk=(n,g,w)=>{const ok=g===w;ok?pass++:fail++;console.log(`${ok?'PASS':'FAIL'}  ${n}  got=${g} want=${w}`);};

// 滯納金
chk('按天 逾期5天 3% ', lateFee({mode:'daily',value:3},1000,5), 150);
chk('按天 延緩3天', lateFee({mode:'daily',value:3,graceDays:3},1000,5), 60);
chk('按天 未過延緩', lateFee({mode:'daily',value:3,graceDays:7},1000,5), 0);
chk('單次 無視天數', lateFee({mode:'once',value:2},2165.5,99), 43.31);
chk('固定額', lateFee({mode:'fixed',value:50},9999,999), 50);

// 零散租金（智小窝官方示例）
const D=(s)=>new Date(s+'T00:00:00');
chk('零散 1/21-1/31 natural', prorated(D('2026-01-21'),D('2026-01-31'),3000,'natural'), 1064.52);
// 註：官方 UI 示例寫 698.15（逐段四捨五入）；實算 3000/28*2+3000/31*5=698.1567 → 698.16
chk('零散 2/27-3/5 跨月',   prorated(D('2026-02-27'),D('2026-03-05'),3000,'natural'), 698.16);
chk('零散 2/20-2/28 fixed30', prorated(D('2026-02-20'),D('2026-02-28'),3000,'fixed30'), 900);
chk('零散 4/24-4/30 fixed30', prorated(D('2026-04-24'),D('2026-04-30'),3000,'fixed30'), 700);

// 收租日推導
chk('收租日 = 結束日+1', deriveDay(new Date(2026,10,30)), 1);   // 11/30 → 12/1
chk('收租日 月末夾住', deriveDay(new Date(2026,0,31)), 1);      // 1/31 → 2/1

// 分攤（差額補到最大者）
function share(total, units){
  const sumDays = units.reduce((s,u)=>s+Math.max(0,u.days),0);
  const raw = units.map((u,i)=>({index:i, days:Math.max(0,u.days), amount:round2(((total-(u.settled??0))*Math.max(0,u.days))/sumDays)}));
  const diff = round2(total - raw.reduce((s,x)=>s+x.amount,0));
  if(diff!==0){ const big = raw.reduce((a,b)=>b.days>a.days?b:a, raw[0]); big.amount=round2(big.amount+diff); }
  return raw;
}
const s = share(60,[{days:20},{days:30},{days:10}]);
chk('分攤 張三20天', s[0].amount, 20);
chk('分攤 李四30天', s[1].amount, 30);
chk('分攤 王五10天', s[2].amount, 10);
chk('分攤 加總=總額', round2(s.reduce((a,x)=>a+x.amount,0)), 60);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);



