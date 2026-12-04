/* FinCalcu — Cost of Capital, Capital Budgeting & Working Capital (basic formulas).
   Loads after app.js (reuses money() and fmt).
   Rules: investment at year 0 · inflows at year end · tax & inflation ignored ·
   discount factors to 4 decimals · final answers to 2 decimals. */
const $=id=>document.getElementById(id),css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
num=id=>{const e=$(id);return e&&e.value!==''?parseFloat(e.value):NaN},
inp=(id,l,ph,v='')=>`<div class="field"><label for="${id}">${l}</label><input type="number" step="any" id="${id}" placeholder="e.g. ${ph}" value="${v}"></div>`,
stat=(l,v)=>`<div class="stat"><div class="label">${l}</div><div class="val">${v}</div></div>`,
R4=x=>Math.round(x*1e4)/1e4,
pc=v=>isFinite(v)?v.toFixed(2)+'%':'—',
dy=v=>isFinite(v)?v.toFixed(2)+' days':'—',
mny=v=>isFinite(v)?money(v):'—',
n2=v=>fmt.format(Math.round(v*100)/100),
yr=v=>isFinite(v)?v.toFixed(2)+' years':'not recovered',
ym=v=>{if(!isFinite(v))return'—';const m=Math.round(v*12);return Math.floor(m/12)+' yr '+m%12+' mo'},
workRows=rows=>rows.map(r=>`<tr><td>${r[0]}</td><td>${r[2]||r[1]}</td><td>${r[3]}</td></tr>`).join(''),
DAYS=365;

/* ---------- simple charts ---------- */
function cv(id,h=230){const c=$(id),d=devicePixelRatio||1,w=c.clientWidth||600;c.width=w*d;c.height=h*d;c.style.height=h+'px';const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.font='13px VT323,monospace';return{x,w,h}}
function axes(x,mx,mn,f,h){x.strokeStyle=css('--rule');x.fillStyle=css('--ink-soft');x.textAlign='left';x.fillText(f(mx),2,18);x.fillText(f(mn),2,h-30)}
function bars(id,labels,ser,f=v=>fmt.format(Math.round(v))){const{x,w,h}=cv(id),L=54,T=10,pw=w-L-8,ph=h-34,a=ser.flatMap(s=>s.vals),mx=Math.max(...a,0),mn=Math.min(...a,0),Y=v=>T+ph*(mx-v)/((mx-mn)||1);axes(x,mx,mn,f,h);x.beginPath();x.moveTo(L,Y(0));x.lineTo(L+pw,Y(0));x.stroke();const g=pw/labels.length,bw=g*.8/ser.length;labels.forEach((l,i)=>{ser.forEach((s,j)=>{x.fillStyle=s.color;x.fillRect(L+i*g+g*.1+j*bw,Math.min(Y(s.vals[i]),Y(0)),bw-1,Math.abs(Y(s.vals[i])-Y(0)))});x.fillStyle=css('--ink-soft');x.textAlign='center';x.fillText(l,L+i*g+g/2,h-8)})}
function lines(id,xs,ser,fx=v=>v){const{x,w,h}=cv(id),L=54,T=10,pw=w-L-8,ph=h-34,a=ser.flatMap(s=>s.vals),mx=Math.max(...a,0),mn=Math.min(...a,0),X=i=>L+pw*i/(xs.length-1||1),Y=v=>T+ph*(mx-v)/((mx-mn)||1);axes(x,mx,mn,v=>fmt.format(Math.round(v)),h);x.beginPath();x.moveTo(L,Y(0));x.lineTo(L+pw,Y(0));x.stroke();ser.forEach(s=>{x.strokeStyle=s.color;x.lineWidth=2;x.beginPath();s.vals.forEach((v,i)=>i?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v)));x.stroke()});x.fillStyle=css('--ink-soft');x.textAlign='left';x.fillText(fx(xs[0]),L,h-8);x.textAlign='right';x.fillText(fx(xs[xs.length-1]),L+pw,h-8)}
const leg=(id,s)=>$(id).innerHTML=s.map(x=>`<span><span class="swatch" style="background:${x.color}"></span>${x.name}</span>`).join('');
const col=()=>[css('--green'),css('--rust'),css('--gold'),css('--blue')];

/* =============== COST OF CAPITAL + WORKING CAPITAL =============== */
const G1='Cost of Capital',G3='Working Capital';
/* input item: [id, label, example, showOnlyWhenMode, optional]; ['_mode', label, [[value,text],...]] adds a select */
const ENG={
ke:{grp:G1,t:'Cost of Equity',d:'Dividend growth model: expected dividend yield plus the constant growth rate of dividends.',fm:'Ke = D<sub>1</sub> ÷ P<sub>0</sub> × 100 + g',
 in:[['d1','Expected dividend next year D1 (₹/share)','6'],['p0','Current stock price P0 (₹)','100'],['g','Constant dividend growth g (%)','6']],
 f:v=>{const y=v.d1/v.p0*100,k=y+v.g;return{l:'Cost of Equity (Ke)',r:pc(k),rows:[['Dividend yield','D1 ÷ P0 × 100',`${n2(v.d1)} ÷ ${n2(v.p0)} × 100`,pc(y)],['Cost of equity','yield + g',`${pc(y)} + ${v.g}%`,pc(k)]],ch:{t:'Where the cost of equity comes from (%)',lab:['Dividend yield','Growth g','Ke'],ser:[['Percent',[y,v.g,k]]],f:v=>v.toFixed(1)+'%'}}}},
kp:{grp:G1,t:'Cost of Preference Capital',d:'Cost of irredeemable preference shares: annual preference dividend as a percentage of net proceeds.',fm:'Kp = D<sub>p</sub> ÷ NP × 100',
 in:[['dp','Annual preference dividend Dp (₹/share)','10'],['np','Net proceeds per share NP (₹)','98']],
 f:v=>{const k=v.dp/v.np*100;return{l:'Cost of Preference (Kp)',r:pc(k),rows:[['Kp','Dp ÷ NP × 100',`${n2(v.dp)} ÷ ${n2(v.np)} × 100`,pc(k)]],ch:{t:'Dividend vs net proceeds (₹ per share)',lab:['Dividend Dp','Net proceeds NP'],ser:[['₹ per share',[v.dp,v.np]]]}}}},
kd:{grp:G1,t:'Cost of Debt',d:'Annual interest as a percentage of total debt (before tax). Enter a tax rate as well to get the after-tax cost of debt.',fm:'Before tax: Kd = Interest ÷ Debt × 100<br>After tax: Kd(1 − t) = Kd × (1 − t)',
 in:[['i','Annual interest expense (₹)','120000'],['d','Total debt (₹)','1000000'],['t','Tax rate t (%) — fill in for after-tax cost','25',null,true]],
 f:v=>{const k=v.i/v.d*100,hasT=isFinite(v.t),a=hasT?k*(1-v.t/100):NaN,rows=[['Cost of debt before tax','interest ÷ debt × 100',`${n2(v.i)} ÷ ${n2(v.d)} × 100`,pc(k)]];
  if(hasT)rows.push(['Cost of debt after tax','Kd × (1 − t)',`${pc(k)} × (1 − ${v.t/100})`,pc(a)]);
  return{l:hasT?'Cost of debt (after tax)':'Cost of debt (before tax)',r:pc(hasT?a:k),rows,st:hasT?[['Before tax',pc(k)],['Tax shield',pc(k-a)]]:[],ch:{t:hasT?'Before tax vs after tax (%)':'Cost of debt before tax (%)',lab:hasT?['Before tax','Tax shield','After tax']:['Before tax'],ser:[['Percent',hasT?[k,k-a,a]:[k]]],f:v=>v.toFixed(1)+'%'}}}},
wacc:{grp:G1,t:'WACC',d:'Weighted average of the cost of equity, preference and debt, weighted by the amount raised from each. If a source is not used, enter 0 for both its amount and cost.',fm:'WACC = (E×Ke + P×Kp + D×Kd) ÷ (E + P + D)<br>Kd after tax = Kd before tax × (1 − t)',
 in:[['e','Equity amount E (₹)','5000000'],['ke','Cost of equity Ke (%)','12'],['p','Preference amount P (₹)','1000000'],['kp','Cost of preference Kp (%)','10'],['d','Debt amount D (₹)','3000000'],['_mode','Cost of debt is given as',[['before','Before tax'],['after','After tax']]],['kd','Cost of debt Kd (%)','12'],['t','Tax rate t (%)','25','before']],
 f:v=>{const aft=v.mode==='after',kdt=aft?v.kd:v.kd*(1-v.t/100),V=v.e+v.p+v.d,we=v.e/V,wp=v.p/V,wd=v.d/V,w=we*v.ke+wp*v.kp+wd*kdt,rows=[['Total funds V','E + P + D',`${n2(v.e)} + ${n2(v.p)} + ${n2(v.d)}`,mny(V)]];
  if(!aft)rows.push(['Kd after tax','Kd × (1 − t)',`${v.kd}% × (1 − ${v.t/100})`,pc(kdt)]);
  rows.push(['Weights E : P : D','amount ÷ V','',`${(we*100).toFixed(2)}% : ${(wp*100).toFixed(2)}% : ${(wd*100).toFixed(2)}%`],['WACC','We·Ke + Wp·Kp + Wd·Kd',`${we.toFixed(4)}×${v.ke}% + ${wp.toFixed(4)}×${v.kp}% + ${wd.toFixed(4)}×${pc(kdt)}`,pc(w)]);
  return{l:'WACC',r:pc(w),rows,ch:{t:'Weight and cost of each source (%)',lab:['Equity','Preference','Debt','WACC'],ser:[['Weight',[we*100,wp*100,wd*100,0]],['Cost',[v.ke,v.kp,kdt,w]]],f:v=>v.toFixed(0)+'%'}}}},
ih:{grp:G3,t:'Inventory Holding Period',d:`Average days stock is held as raw material, work-in-progress and finished goods (${DAYS} days in a year).`,fm:'RM = RM stock ÷ RM consumption × 365<br>WIP = WIP ÷ production cost × 365<br>FG = FG ÷ production cost × 365',
 in:[['rm','Raw material stock (₹)','600000'],['wip','Work-in-progress (₹)','300000'],['fg','Finished goods (₹)','500000'],['rmc','Annual raw material consumption (₹)','5000000'],['cop','Annual production cost (₹)','9000000']],
 f:v=>{const a=v.rm/v.rmc*DAYS,b=v.wip/v.cop*DAYS,c=v.fg/v.cop*DAYS;return{l:'Inventory holding period',r:dy(a+b+c),rows:[['RM period','RM ÷ consumption × 365',`${n2(v.rm)} ÷ ${n2(v.rmc)} × ${DAYS}`,dy(a)],['WIP period','WIP ÷ production cost × 365',`${n2(v.wip)} ÷ ${n2(v.cop)} × ${DAYS}`,dy(b)],['FG period','FG ÷ production cost × 365',`${n2(v.fg)} ÷ ${n2(v.cop)} × ${DAYS}`,dy(c)],['Total','RM + WIP + FG',`${a.toFixed(2)} + ${b.toFixed(2)} + ${c.toFixed(2)}`,dy(a+b+c)]],ch:{t:'Days held at each stage',lab:['Raw material','WIP','Finished goods','Total'],ser:[['Days',[a,b,c,a+b+c]]],f:v=>v.toFixed(0)+'d'}}}},
dc:{grp:G3,t:'Debtors Collection Period',d:`Average days taken to collect cash from credit customers (${DAYS} days in a year).`,fm:'Debtors period = Debtors ÷ Credit sales × 365',
 in:[['deb','Debtors / receivables (₹)','2000000'],['s','Annual credit sales (₹)','12000000']],
 f:v=>{const p=v.deb/v.s*DAYS;return{l:'Debtors collection period',r:dy(p),rows:[['Collection period','debtors ÷ credit sales × 365',`${n2(v.deb)} ÷ ${n2(v.s)} × ${DAYS}`,dy(p)]],ch:{t:'Collection period vs days in year',lab:['Collection period','Days in year'],ser:[['Days',[p,DAYS]]],f:v=>v.toFixed(0)+'d'}}}},
cp:{grp:G3,t:'Creditors Payment Period',d:`Average days taken to pay suppliers (${DAYS} days in a year).`,fm:'Creditors period = Creditors ÷ Credit purchases × 365',
 in:[['cr','Creditors — unpaid suppliers (₹)','700000'],['p','Annual credit purchases (₹)','5000000']],
 f:v=>{const p=v.cr/v.p*DAYS;return{l:'Creditors payment period',r:dy(p),rows:[['Payment period','creditors ÷ purchases × 365',`${n2(v.cr)} ÷ ${n2(v.p)} × ${DAYS}`,dy(p)]],ch:{t:'Payment period vs days in year',lab:['Payment period','Days in year'],ser:[['Days',[p,DAYS]]],f:v=>v.toFixed(0)+'d'}}}},
oc:{grp:G3,t:'Operating Cycle',d:'Days between buying raw material and collecting cash. Subtract creditors days for the net (cash conversion) cycle.',fm:'Operating cycle = Inventory period + Debtors period<br>Cash conversion cycle = Operating cycle − Creditors period',
 in:[['inv','Inventory holding period (days)','76'],['deb','Debtors collection period (days)','61'],['cr','Creditors payment period (days)','51']],
 f:v=>{const o=v.inv+v.deb,c=o-v.cr;return{l:'Operating cycle',r:dy(o),rows:[['Operating cycle','inventory + debtors',`${v.inv} + ${v.deb}`,dy(o)],['Cash conversion cycle','operating cycle − creditors',`${o} − ${v.cr}`,dy(c)]],st:[['Cash conversion cycle',dy(c)]],ch:{t:'Cycle in days',lab:['Inventory','Debtors','Operating cycle','Creditors','Cash cycle'],ser:[['Days',[v.inv,v.deb,o,v.cr,c]]],f:v=>v.toFixed(0)+'d'}}}},
wcr:{grp:G3,t:'Working Capital Requirement',d:'Current assets less current liabilities.',fm:'Working capital = Current assets − Current liabilities<br>Current assets = RM + WIP + FG + Debtors',
 in:[['rm','Raw material (₹)','600000'],['wip','Work-in-progress (₹)','300000'],['fg','Finished goods (₹)','500000'],['deb','Debtors (₹)','2000000'],['cr','Creditors (current liabilities) (₹)','700000']],
 f:v=>{const ca=v.rm+v.wip+v.fg+v.deb,w=ca-v.cr;return{l:'Working capital required',r:mny(w),rows:[['Current assets','RM + WIP + FG + Debtors',`${n2(v.rm)} + ${n2(v.wip)} + ${n2(v.fg)} + ${n2(v.deb)}`,money(ca)],['Working capital','CA − CL',`${n2(ca)} − ${n2(v.cr)}`,money(w)]],ch:{t:'Current assets vs current liabilities (₹)',lab:['Current assets','Current liabilities','Working capital'],ser:[['₹',[ca,v.cr,w]]]}}}}};

let ENGKEY='';
function engOpen(key){ENGKEY=key;const e=ENG[key];
const field=i=>i[0]==='_mode'?`<div class="field"><label for="en__mode">${i[1]}</label><select id="en__mode">${i[2].map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`:
 (i[3]?`<div data-if="${i[3]}">${inp('en_'+i[0],i[1],i[2])}</div>`:inp('en_'+i[0],i[1],i[2]));
$('tab-eng').innerHTML=`<div class="calc-head"><span class="tag">${e.grp}</span><h2>${e.t}</h2><p>${e.d}</p><div class="formula-box">${e.fm}</div></div>
<div class="calc-body"><div>${e.in.map(field).join('')}</div>
<div><div class="result-panel"><div class="result-top"><div class="label" id="en_l">Result</div><div class="value" id="en_v">—</div></div><div class="stat-row" id="en_s"></div></div>
<div class="table-scroll"><table class="amort-table"><thead><tr><th>Step</th><th>Workings</th><th>Result</th></tr></thead><tbody id="en_b"></tbody></table></div>
<div class="amort-wrap" id="en_cw"><h3 id="en_ct"></h3><canvas class="fc" id="en_c"></canvas><div class="legend" id="en_lg"></div></div></div></div>`;
engRun()}
function engRun(){const e=ENG[ENGKEY],v={},sel=$('en__mode'),mode=sel?sel.value:'';let ok=true;v.mode=mode;
document.querySelectorAll('#tab-eng [data-if]').forEach(d=>d.style.display=d.dataset.if===mode?'':'none');
e.in.forEach(i=>{if(i[0]==='_mode')return;if(i[3]&&i[3]!==mode){v[i[0]]=0;return}const x=num('en_'+i[0]);v[i[0]]=x;if(!isFinite(x)&&!i[4])ok=false});
if(!ok){$('en_v').textContent='—';$('en_b').innerHTML='';$('en_s').innerHTML='';$('en_cw').style.display='none';return}
const o=e.f(v);$('en_l').textContent=o.l;$('en_v').textContent=o.r;
$('en_s').innerHTML=(o.st||[]).map(s=>stat(...s)).join('');$('en_b').innerHTML=workRows(o.rows);
$('en_cw').style.display=o.ch?'block':'none';if(o.ch)drawEng(o.ch)}
function drawEng(c){const k=col(),ser=c.ser.map((s,i)=>({name:s[0],color:k[i%4],vals:s[1].map(x=>isFinite(x)?x:0)}));$('en_ct').textContent=c.t;bars('en_c',c.lab,ser,c.f);ser.length>1?leg('en_lg',ser):$('en_lg').innerHTML=''}
$('tab-eng').addEventListener('input',engRun);

/* =============== CAPITAL BUDGETING =============== */
const CB={
pbp:{t:'Payback Period (PBP)',d:'Time taken to recover the initial investment. Shorter is better. Ignores the time value of money and cash flows after payback. The number of years is worked out for you.',
 fm:'Even inflows: PBP = Initial investment ÷ yearly inflow<br>Uneven inflows: PBP = full years before recovery + (amount remaining to be recovered ÷ inflow of recovery year)',x:[],lbl:'Cash inflow'},
dpbp:{t:'Discounted Payback Period (DPBP)',d:'Payback period worked out on discounted cash flows, using the cumulative method. Shorter is better.',
 fm:'DF = 1 ÷ (1+r)<sup>n</sup> · PV = FV × DF<br>DPBP = full years before recovery + (amount remaining ÷ PV of recovery year)',x:[['r','Discount rate r (%)','12']],lbl:'Cash inflow'},
arr:{t:'Accounting Rate of Return (ARR)',d:'Average accounting profit as a percentage of the money invested. Accept if ARR ≥ target; higher is better.',
 fm:'Average investment = (Initial investment + Scrap value) ÷ 2<br>ARR = (Average yearly accounting profit ÷ Average investment) × 100',x:[['sv','Scrap value (₹, enter 0 if none)','50000']],lbl:'Accounting profit'},
npv:{t:'Net Present Value (NPV)',d:'Present value of cash inflows minus the initial investment. Positive is good, negative is bad.',
 fm:'NPV = Total PV of inflows − Initial investment<br>Even inflows: PV = yearly inflow × annuity factor, where annuity factor = (1 − DF of last year) ÷ r',x:[['r','Discount rate r (%)','12']],lbl:'Cash inflow'},
pi:{t:'Profitability Index (PI)',d:'Profit per rupee invested. PI > 1 accept, PI < 1 reject, PI = 1 indifferent.',
 fm:'PI = PV of inflows ÷ Initial investment<br>PI = 1 + NPV ÷ Initial investment',x:[['r','Discount rate r (%)','12']],lbl:'Cash inflow'},
irr:{t:'Internal Rate of Return (IRR)',d:'The discount rate at which NPV = 0. Pick a lower rate where NPV is positive and a higher rate where NPV is negative, then interpolate.',
 fm:'IRR = L + [NPV at L ÷ (NPV at L − NPV at H)] × (H − L)<br>L = lower rate, H = higher rate',x:[['lo','Lower trial rate L (%)','12'],['hi','Higher trial rate H (%)','16']],lbl:'Cash inflow'}};
let CBKEY='';

function cbOpen(key){CBKEY=key;const m=CB[key];
$('tab-cb').innerHTML=`<div class="calc-head"><span class="tag" style="color:var(--rust)">Capital Budgeting</span><h2>${m.t}</h2><p>${m.d}</p><div class="formula-box">${m.fm}</div></div>
<div class="calc-body"><div><div class="field"><label for="cb_type">Cash-flow pattern</label><select id="cb_type"><option value="even">Even (same every year)</option><option value="uneven">Uneven (different each year)</option></select></div>
${inp('cb_i0','Initial investment I0 (₹, year 0)','500000')}<div id="cb_nw">${inp('cb_n',key==='pbp'?'Number of years of cash flows (1–20)':'Project life (years, 1–20)','5')}</div>${m.x.map(x=>inp('cb_'+x[0],x[1],x[2])).join('')}<div id="cb_cfs"></div></div>
<div id="cb_out" style="display:none"><div class="result-panel"><div class="result-top"><div class="label" id="cb_lbl"></div><div class="value" id="cb_val"></div></div><div class="stat-row" id="cb_stats"></div></div>
<p class="warn" id="cb_warn"></p>
<div class="table-scroll"><table class="amort-table"><thead><tr><th>Step</th><th>Workings</th><th>Result</th></tr></thead><tbody id="cb_work"></tbody></table></div>
<div class="amort-wrap"><h3 id="cb_ct"></h3><canvas class="fc" id="cb_c"></canvas><div class="legend" id="cb_lg"></div></div>
<div class="table-scroll"><table class="amort-table"><thead id="cb_th"></thead><tbody id="cb_tbl"></tbody></table></div></div></div>`;
cbBuild();cbRun()}

function cbN(){return Math.max(0,Math.min(20,parseInt($('cb_n').value)||0))}
function cbBuild(){const n=cbN(),ev=$('cb_type').value==='even',o=[...document.querySelectorAll('#cb_cfs input')].map(e=>e.value),l=CB[CBKEY].lbl;
$('cb_nw').style.display=CBKEY==='pbp'&&ev?'none':'block';
$('cb_cfs').innerHTML=ev?inp('cb_y','Yearly '+l.toLowerCase()+' (₹)','150000',o[0]||''):Array.from({length:n},(_,i)=>inp('cb_cf'+(i+1),l+' — Year '+(i+1)+' (₹)','150000',o[i]||'')).join('')}
$('tab-cb').addEventListener('input',e=>{if(e.target.id==='cb_n'||e.target.id==='cb_type')cbBuild();cbRun()});

const pbf=(A,F)=>{for(let i=1;i<A.length;i++)if(A[i]>=0){const rem=-A[i-1];return{full:i-1,rem,inf:F[i-1],v:i-1+rem/F[i-1]}}return null};
const dfOf=(r,t)=>R4(1/Math.pow(1+r,t));
const cbDraw=(t,kind,xs,ser,f,fx)=>{$('cb_ct').textContent=t;kind==='bars'?bars('cb_c',xs,ser,f):lines('cb_c',xs,ser,fx);ser.length>1?leg('cb_lg',ser):$('cb_lg').innerHTML=''};

function cbRun(){const key=CBKEY,m=CB[key],even=$('cb_type').value==='even',i0=num('cb_i0'),X={},k=col();
m.x.forEach(x=>X[x[0]]=num('cb_'+x[0]));
const show=ok=>$('cb_out').style.display=ok?'block':'none';

/* PBP with even inflows: the number of years is calculated, no project life needed */
if(key==='pbp'&&even){const y=num('cb_y');if(!(i0>0&&y>0))return show(false);show(true);$('cb_warn').textContent='';
 const p=i0/y,ny=Math.min(40,Math.max(1,Math.ceil(p))),C=Array.from({length:ny+1},(_,t)=>-i0+y*t);
 $('cb_lbl').textContent='Payback Period';$('cb_val').textContent=yr(p);$('cb_stats').innerHTML=stat('In years & months',ym(p));
 $('cb_work').innerHTML=workRows([['PBP (even inflows)','I0 ÷ yearly inflow',`${n2(i0)} ÷ ${n2(y)}`,yr(p)]]);
 cbDraw('Cumulative cash flow — crosses zero at payback','lines',C.map((_,t)=>t),[{name:'Cumulative cash flow',color:k[0],vals:C}],null,v=>'Year '+v);
 $('cb_th').innerHTML='<tr><th>Year</th><th>Cash flow</th><th>Cumulative</th></tr>';
 $('cb_tbl').innerHTML=C.slice(1).map((c,i)=>`<tr><td>${i+1}</td><td>${money(y)}</td><td>${money(c)}</td></tr>`).join('');return}

const n=cbN(),cf=even?(n>0?Array(n).fill(num('cb_y')):[]):[...document.querySelectorAll('#cb_cfs input')].map(e=>e.value===''?NaN:parseFloat(e.value));
if(!(i0>0&&n>0&&cf.length===n&&cf.every(isFinite)&&Object.values(X).every(isFinite)))return show(false);
show(true);$('cb_warn').textContent='';
const pvAt=r=>even?cf[0]*(r===0?n:R4((1-dfOf(r,n))/r)):cf.reduce((a,c,i)=>a+c*dfOf(r,i+1),0);
const C=[-i0];cf.forEach((c,i)=>C.push(C[i]+c));
const pbR=(o,l)=>o?[['Full years before recovery','last year with cumulative < 0','',o.full+' years'],['Amount remaining to be recovered','I0 − cumulative of full years','',money(o.rem)],['Inflow of recovery year','',`Year ${o.full+1}`,money(o.inf)],[l,'full years + remaining ÷ inflow',`${o.full} + ${n2(o.rem)} ÷ ${n2(o.inf)}`,yr(o.v)]]:[[l,'','cumulative never reaches I0','not recovered']];
const yrs=cf.map((_,i)=>i+1),yl=yrs.map(t=>'Y'+t),S=(name,c,vals)=>({name,color:c,vals});
let lbl,val,rows=[],st='',th,tb;

if(key==='pbp'){const o=pbf(C,cf);lbl='Payback Period';val=yr(o?o.v:NaN);rows=pbR(o,'PBP');st=stat('In years & months',ym(o?o.v:NaN));
 th=['Year','Cash flow','Cumulative'];tb=yrs.map(t=>[t,money(cf[t-1]),money(C[t])]);
 cbDraw('Cumulative cash flow — crosses zero at payback','lines',C.map((_,i)=>i),[S('Cumulative cash flow',k[0],C)],null,v=>'Year '+v)}

else if(key==='dpbp'){const r=X.r/100,df=yrs.map(t=>dfOf(r,t)),pv=cf.map((c,i)=>c*df[i]),CP=[-i0];pv.forEach((c,i)=>CP.push(CP[i]+c));
 const o=pbf(CP,pv);lbl='Discounted Payback Period';val=yr(o?o.v:NaN);st=stat('In years & months',ym(o?o.v:NaN));
 rows=[['Discount factors','1 ÷ (1+r)^n, 4 dp',`r = ${pc(X.r)}`,df.join(' · ')]].concat(pbR(o,'DPBP'));
 th=['Year','Cash flow','DF (4 dp)','PV','Cumulative PV'];tb=yrs.map(t=>[t,money(cf[t-1]),df[t-1],money(pv[t-1]),money(CP[t])]);
 cbDraw('Cumulative cash flow vs cumulative discounted cash flow','lines',C.map((_,i)=>i),[S('Cumulative CF',k[0],C),S('Cumulative PV',k[1],CP)],null,v=>'Year '+v)}

else if(key==='arr'){const tot=cf.reduce((a,b)=>a+b,0),ap=tot/n,ai=(i0+X.sv)/2,a=ap/ai*100;lbl='Accounting Rate of Return';val=pc(a);
 rows=[['Average yearly accounting profit','Σ profits ÷ n',`${n2(tot)} ÷ ${n}`,money(ap)],['Average investment','(I0 + scrap) ÷ 2',`(${n2(i0)} + ${n2(X.sv)}) ÷ 2`,money(ai)],['ARR','avg profit ÷ avg investment × 100',`${n2(ap)} ÷ ${n2(ai)} × 100`,pc(a)]];
 th=['Year','Accounting profit'];tb=yrs.map(t=>[t,money(cf[t-1])]);
 cbDraw('Yearly accounting profit vs average profit','bars',yl,[S('Profit',k[0],cf),S('Average profit',k[2],cf.map(()=>ap))])}

else if(key==='npv'||key==='pi'){const r=X.r/100,df=yrs.map(t=>dfOf(r,t)),pv=cf.map((c,i)=>c*df[i]),pvIn=pvAt(r),npv=pvIn-i0,pi=pvIn/i0;
 if(even){const af=r===0?n:R4((1-df[n-1])/r);rows=[['Discount factor of last year','1 ÷ (1+r)^n, 4 dp',`1 ÷ (1+${r})^${n}`,df[n-1]],['Annuity factor','(1 − DF) ÷ r',`(1 − ${df[n-1]}) ÷ ${r}`,af.toFixed(4)],['PV of inflows','yearly inflow × annuity factor',`${n2(cf[0])} × ${af.toFixed(4)}`,money(pvIn)]]}
 else rows=[['PV of inflows','Σ CF × DF','sum of the PV column below',money(pvIn)]];
 if(key==='npv'){lbl='Net Present Value';val=mny(npv);rows.push(['NPV','PV of inflows − I0',`${n2(pvIn)} − ${n2(i0)}`,money(npv)]);st=stat('Verdict',npv>0?'✓ accept (NPV > 0)':'✗ reject (NPV ≤ 0)')}
 else{lbl='Profitability Index';val=pi.toFixed(2);rows.push(['PI','PV of inflows ÷ I0',`${n2(pvIn)} ÷ ${n2(i0)}`,pi.toFixed(2)],['Check','1 + NPV ÷ I0',`1 + ${n2(npv)} ÷ ${n2(i0)}`,(1+npv/i0).toFixed(2)]);st=stat('Verdict',pi>1?'✓ accept (PI > 1)':pi<1?'✗ reject (PI < 1)':'indifferent (PI = 1)')}
 th=['Year','Cash flow','DF (4 dp)','PV'];tb=yrs.map(t=>[t,money(cf[t-1]),df[t-1],money(pv[t-1])]);
 cbDraw('Cash flow vs present value, each year','bars',yl,[S('Cash flow',k[3],cf),S('Present value',k[0],pv)])}

else{const L=X.lo,H=X.hi,dL=yrs.map(t=>dfOf(L/100,t)),dH=yrs.map(t=>dfOf(H/100,t)),nL=pvAt(L/100)-i0,nH=pvAt(H/100)-i0,ii=L+nL/(nL-nH)*(H-L);
 lbl='Internal Rate of Return';val=pc(ii);
 rows=(even?[['Annuity factor needed','I0 ÷ yearly inflow',`${n2(i0)} ÷ ${n2(cf[0])}`,(i0/cf[0]).toFixed(4)]]:[]).concat([['NPV at lower rate L','PV of inflows − I0',`L = ${pc(L)}`,money(nL)],['NPV at higher rate H','PV of inflows − I0',`H = ${pc(H)}`,money(nH)],['IRR','L + [NPV_L ÷ (NPV_L − NPV_H)] × (H − L)',`${L} + [${n2(nL)} ÷ (${n2(nL)} − ${n2(nH)})] × (${H} − ${L})`,pc(ii)]]);
 if(!(nL>0&&nH<0))$('cb_warn').textContent='NPV should be positive at the lower rate and negative at the higher rate — try different trial rates for a reliable IRR.';
 th=['Year','Cash flow','DF at L','PV at L','DF at H','PV at H'];tb=yrs.map(t=>[t,money(cf[t-1]),dL[t-1],money(cf[t-1]*dL[t-1]),dH[t-1],money(cf[t-1]*dH[t-1])]);
 const top=Math.max(2*H,10),rs=Array.from({length:41},(_,i)=>i*top/40);
 cbDraw('NPV at different discount rates — crosses zero at the IRR','lines',rs,[S('NPV',k[3],rs.map(r=>pvAt(r/100)-i0))],null,v=>v.toFixed(0)+'%')}

$('cb_lbl').textContent=lbl;$('cb_val').textContent=val;$('cb_stats').innerHTML=st;$('cb_work').innerHTML=workRows(rows);
$('cb_th').innerHTML='<tr>'+th.map(h=>`<th>${h}</th>`).join('')+'</tr>';
$('cb_tbl').innerHTML=tb.map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')}

/* =============== SIDEBAR NAVIGATION =============== */
const NAV=[['Cost of Capital',[['ke','Cost of Equity','%'],['kp','Cost of Preference Capital','%'],['kd','Cost of Debt','%'],['wacc','WACC','◔']]],
['Capital Budgeting',[['pbp','Payback Period (PBP)','◷'],['arr','Accounting Rate of Return','▮'],['dpbp','Discounted Payback Period','◷'],['npv','Net Present Value (NPV)','↗'],['pi','Profitability Index (PI)','◎'],['irr','Internal Rate of Return','◎']]],
['Working Capital',[['ih','Inventory Holding Period','⬡'],['dc','Debtors Collection Period','↓'],['cp','Creditors Payment Period','↑'],['oc','Operating Cycle','⟲'],['wcr','Working Capital Requirement','▭']]]];
$('sidebar').innerHTML=`<button class="sb-item" data-id="tvm"><span>₹</span>TVM Calculators</button>`+NAV.map(g=>`<div class="sb-grp"><button class="sb-h">${g[0]} <span>▾</span></button><div>${g[1].map(i=>`<button class="sb-item" data-id="${i[0]}"><span>${i[2]}</span>${i[1]}</button>`).join('')}</div></div>`).join('');
$('sidebar').addEventListener('click',e=>{const h=e.target.closest('.sb-h'),b=e.target.closest('.sb-item');if(h){const d=h.nextElementSibling;d.style.display=d.style.display==='none'?'block':'none'}else if(b)showPage(b.dataset.id)});
function showPage(id){['tvm','eng','cb'].forEach(k=>$('tab-'+k).style.display='none');
document.querySelectorAll('.sb-item').forEach(b=>b.classList.toggle('active',b.dataset.id===id));
if(id==='tvm'){$('tab-tvm').style.display='block';goHome()}
else if(CB[id]){$('tab-cb').style.display='block';cbOpen(id)}
else{$('tab-eng').style.display='block';engOpen(id)}
scrollTo(0,0)}
showPage('tvm');
addEventListener('resize',()=>{const a=document.querySelector('.sb-item.active');if(!a)return;const id=a.dataset.id;if(CB[id])cbRun();else if(ENG[id])engRun()});
