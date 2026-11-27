const FEE_TOLERANCE = 0.005;
const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const usage = (l,n) => (!isFinite(l)||!isFinite(n)) ? 0 : (n<l?0:round2(n-l));
const meterFee = (l,n,p) => round2(usage(l,n)*(p||0));
const floorByMoney = (c,f,en) => !en ? round2(c) : (round2(f)>round2(c)?round2(f):round2(c));
const floorVol = (a,m) => (!m||m<=0)?a:(a<m?m:a);

// 左閉右開 [lo, hi)
function stair(tiers,v){
  if(!tiers.length||v<=0)return 0;
  let cursor=0, fee=0;
  for(const t of tiers){
    const lo = t.start!==undefined ? Math.max(cursor,t.start) : cursor;
    const hi = t.end===undefined ? Infinity : Math.max(lo,t.end);
    cursor = hi;
    if(v<=lo) break;
    const take = Math.min(v,hi)-lo;
    if(take>0) fee += take*t.price;
  }
  return round2(fee);
}
const tou=(pl,pn,pp,vl,vn,vp)=>round2(usage(pl,pn)*(pp||0)+usage(vl,vn)*(vp||0));
const status=(t,p)=> t-p<=FEE_TOLERANCE?'paid':(p>FEE_TOLERANCE?'partial':'unpaid');
const arrears=(t,p)=> t-p<=FEE_TOLERANCE?0:round2(t-p);

let pass=0, fail=0;
const chk=(n,g,w)=>{const ok=g===w;ok?pass++:fail++;console.log(`${ok?'PASS':'FAIL'}  ${n}  got=${g} want=${w}`);};

chk('usage 倒掛→0', usage(100,80), 0);
chk('usage 正常', usage(100000,100050), 50);
chk('保底-水0噸', floorByMoney(meterFee(420,420,5.5), 5.5, true), 5.5);
chk('保底關閉', floorByMoney(meterFee(420,420,5.5), 5.5, false), 0);
chk('保底未觸發', floorByMoney(meterFee(0,10,5.5), 5.5, true), 55);
chk('保底用量', floorVol(3,10), 10);
const T=[{end:200,price:0.5},{start:200,end:400,price:0.7},{start:400,price:0.9}];
chk('階梯 0度',   stair(T,0),   0);
chk('階梯 100度', stair(T,100), 50);
chk('階梯 200度', stair(T,200), 100);
chk('階梯 400度(恰在檔界)', stair(T,400), 240);
chk('階梯 450度', stair(T,450), 285);
// 另一組級距：0~100/100~300/300+ 
const T2=[{end:100,price:0.6},{start:100,end:300,price:0.8},{start:300,price:1.0}];
chk('階梯B 50度', stair(T2,50), 30);
chk('階梯B 250度', stair(T2,250), 180);
chk('階梯B 500度', stair(T2,500), 420);
chk('峰谷', tou(100,150,1.5,200,260,0.6), 111);
chk('已繳清', status(100,100), 'paid');
chk('部分收款', status(100,30), 'partial');
chk('未收款', status(100,0), 'unpaid');
chk('欠繳', arrears(2165.5,450), 1715.5);
chk('半分容差→paid', status(100,99.997), 'paid');
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);


