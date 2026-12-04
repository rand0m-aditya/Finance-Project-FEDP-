/* ---------------- Calculator definitions ---------------- */
/* Each calculator has: compute(v) -> {label, value, stats}
   and curve(v) -> [{t, value}] a period-by-period trajectory used for
   the "value over time" chart and for scenario comparison. */
const CALCULATORS = {
  fv_single: {
    tag: 'Single sum · growth', accent: '--green',
    title: 'Future Value — Single Cash Flow',
    short: 'What a single lump sum today grows into after compounding for a number of periods.',
    formulaHome: `FV = PV (1 + r)<sup>n</sup>`,
    inputs: [
      {id:'pv', label:'Present value (PV)', type:'number', placeholder:10000, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:8, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:10, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const fv = v.pv * Math.pow(1+r, n);
      return { label:'Future Value', value: fv,
        stats:[
          {label:'Principal', val: v.pv},
          {label:'Growth', val: fv - v.pv},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      const r = v.r/100, n = v.n, pts=[];
      for(let t=0;t<=n;t++){ pts.push({t, value: v.pv*Math.pow(1+r,t)}); }
      return pts;
    }
  },
  pv_single: {
    tag: 'Single sum · discounting', accent: '--green',
    title: 'Present Value — Single Cash Flow',
    short: 'What a known future amount is worth today, once discounted back at a given rate.',
    formulaHome: `PV = <span class="frac"><span class="num">FV</span><span class="den">(1 + r)<sup>n</sup></span></span>`,
    inputs: [
      {id:'fv', label:'Future value (FV)', type:'number', placeholder:20000, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:8, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:10, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const pv = v.fv / Math.pow(1+r, n);
      return { label:'Present Value', value: pv,
        stats:[
          {label:'Future value', val: v.fv},
          {label:'Discount applied', val: v.fv - pv},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      const r = v.r/100, n = v.n;
      const pv = v.fv/Math.pow(1+r,n);
      const pts=[];
      for(let t=0;t<=n;t++){ pts.push({t, value: pv*Math.pow(1+r,t)}); }
      return pts;
    }
  },
  fv_annuity: {
    tag: 'Annuity · ordinary', accent: '--rust',
    title: 'Future Value — Ordinary Annuity',
    short: 'The value that builds up from a series of equal payments made at the end of each period.',
    formulaHome: `FV<sub>A</sub> = PMT &middot; <span class="frac"><span class="num">(1 + r)<sup>n</sup> &minus; 1</span><span class="den">r</span></span>`,
    inputs: [
      {id:'pmt', label:'Payment per period (PMT)', type:'number', placeholder:500, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:6, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:20, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const fv = r===0 ? v.pmt*n : v.pmt * ((Math.pow(1+r,n)-1)/r);
      return { label:'Future Value of Annuity', value: fv,
        stats:[
          {label:'Total contributed', val: v.pmt*n},
          {label:'Growth earned', val: fv - v.pmt*n},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      const r = v.r/100, n = v.n, pts=[];
      for(let t=0;t<=n;t++){
        const val = r===0 ? v.pmt*t : v.pmt*((Math.pow(1+r,t)-1)/r);
        pts.push({t, value: val});
      }
      return pts;
    }
  },
  pv_annuity: {
    tag: 'Annuity · ordinary', accent: '--rust',
    title: 'Present Value — Ordinary Annuity',
    short: 'The lump sum today that is equivalent to a series of equal future payments, end of period.',
    formulaHome: `PV<sub>A</sub> = PMT &middot; <span class="frac"><span class="num">1 &minus; (1 + r)<sup>&minus;n</sup></span><span class="den">r</span></span>`,
    inputs: [
      {id:'pmt', label:'Payment per period (PMT)', type:'number', placeholder:500, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:6, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:20, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const pv = r===0 ? v.pmt*n : v.pmt * ((1-Math.pow(1+r,-n))/r);
      return { label:'Present Value of Annuity', value: pv,
        stats:[
          {label:'Total payments', val: v.pmt*n},
          {label:'Discount applied', val: v.pmt*n - pv},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      // shows the equivalent fund accumulating toward its future value;
      // the PV is simply that fund discounted back to today.
      const r = v.r/100, n = v.n, pts=[];
      for(let t=0;t<=n;t++){
        const val = r===0 ? v.pmt*t : v.pmt*((Math.pow(1+r,t)-1)/r);
        pts.push({t, value: val});
      }
      return pts;
    }
  },
  fv_due: {
    tag: 'Annuity due · beginning of period', accent: '--gold',
    title: 'Future Value — Annuity Due',
    short: 'Like the ordinary annuity, but each payment lands at the start of its period, so it compounds one extra period.',
    formulaHome: `FV<sub>Due</sub> = PMT &middot; <span class="frac"><span class="num">(1 + r)<sup>n</sup> &minus; 1</span><span class="den">r</span></span> &middot; (1 + r)`,
    inputs: [
      {id:'pmt', label:'Payment per period (PMT)', type:'number', placeholder:500, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:6, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:20, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const base = r===0 ? v.pmt*n : v.pmt * ((Math.pow(1+r,n)-1)/r);
      const fv = base * (1+r);
      return { label:'Future Value of Annuity Due', value: fv,
        stats:[
          {label:'Total contributed', val: v.pmt*n},
          {label:'Growth earned', val: fv - v.pmt*n},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      const r = v.r/100, n = v.n, pts=[];
      for(let t=0;t<=n;t++){
        const base = r===0 ? v.pmt*t : v.pmt*((Math.pow(1+r,t)-1)/r);
        pts.push({t, value: base*(1+r)});
      }
      return pts;
    }
  },
  pv_due: {
    tag: 'Annuity due · beginning of period', accent: '--gold',
    title: 'Present Value — Annuity Due',
    short: 'The value today of a series of equal payments made at the start of each period, one period earlier than the ordinary case.',
    formulaHome: `PV<sub>Due</sub> = PMT &middot; <span class="frac"><span class="num">1 &minus; (1 + r)<sup>&minus;n</sup></span><span class="den">r</span></span> &middot; (1 + r)`,
    inputs: [
      {id:'pmt', label:'Payment per period (PMT)', type:'number', placeholder:500, step:'any'},
      {id:'r', label:'Rate per period (%)', type:'number', placeholder:6, step:'any'},
      {id:'n', label:'Number of periods (n)', type:'number', placeholder:20, step:'1'},
    ],
    compute(v){
      const r = v.r/100, n = v.n;
      const base = r===0 ? v.pmt*n : v.pmt * ((1-Math.pow(1+r,-n))/r);
      const pv = base * (1+r);
      return { label:'Present Value of Annuity Due', value: pv,
        stats:[
          {label:'Total payments', val: v.pmt*n},
          {label:'Discount applied', val: v.pmt*n - pv},
          {label:'Periods', val: n, raw:true},
        ]};
    },
    curve(v){
      const r = v.r/100, n = v.n, pts=[];
      for(let t=0;t<=n;t++){
        const base = r===0 ? v.pmt*t : v.pmt*((Math.pow(1+r,t)-1)/r);
        pts.push({t, value: base*(1+r)});
      }
      return pts;
    }
  },
  simple_interest: {
    tag: 'Simple interest · linear growth', accent: '--blue',
    title: 'Simple Interest',
    short: 'Interest earned only on the original principal — it grows in a straight line, unlike compounding.',
    formulaHome: `SI = <span class="frac"><span class="num">P &middot; R &middot; T</span><span class="den">100</span></span>`,
    inputs: [
      {id:'p', label:'Principal (P)', type:'number', placeholder:10000, step:'any'},
      {id:'r', label:'Rate per period (R %)', type:'number', placeholder:8, step:'any'},
      {id:'t', label:'Number of periods (T)', type:'number', placeholder:10, step:'1'},
    ],
    compute(v){
      const si = (v.p*v.r*v.t)/100;
      const amount = v.p + si;
      return { label:'Total Amount (P + SI)', value: amount,
        stats:[
          {label:'Principal', val: v.p},
          {label:'Simple interest', val: si},
          {label:'Periods', val: v.t, raw:true},
        ]};
    },
    curve(v){
      const pts=[];
      for(let t=0;t<=v.t;t++){ pts.push({t, value: v.p + (v.p*v.r*t)/100}); }
      return pts;
    }
  },
  emi: {
    tag: 'Loan repayment', accent: '--rust',
    title: 'EMI — Loan Amortization',
    short: 'The fixed monthly instalment on a loan, split each period into principal and interest, down to a zero balance.',
    formulaHome: `EMI = <span class="frac"><span class="num">P &middot; r &middot; (1 + r)<sup>n</sup></span><span class="den">(1 + r)<sup>n</sup> &minus; 1</span></span>`,
    inputs: [
      {id:'p', label:'Loan amount (P)', type:'number', placeholder:1000000, step:'any'},
      {id:'annr', label:'Annual interest rate (%)', type:'number', placeholder:9, step:'any'},
      {id:'years', label:'Tenure (years)', type:'number', placeholder:5, step:'1'},
    ],
    isEMI: true,
    compute(v){
      const r = (v.annr/100)/12;
      const n = v.years*12;
      const emi = r===0 ? v.p/n : v.p * r * Math.pow(1+r,n) / (Math.pow(1+r,n)-1);
      let balance = v.p, totalInterest=0;
      const rows=[];
      for(let i=1;i<=n;i++){
        const opening = balance;
        const interest = balance*r;
        let principal = emi - interest;
        if(i===n){ principal = balance; }
        balance = Math.max(balance - principal, 0);
        totalInterest += interest;
        rows.push({period:i, opening, payment: principal+interest, interest, principal, closing:balance});
      }
      return { label:'Monthly EMI', value: emi,
        stats:[
          {label:'Total payments', val: emi*n},
          {label:'Total interest', val: totalInterest},
          {label:'Number of EMIs', val: n, raw:true},
        ],
        rows
      };
    },
    curve(v){
      // outstanding balance per month, for comparison against other calculators
      const r = (v.annr/100)/12, n = v.years*12;
      const emi = r===0 ? v.p/n : v.p * r * Math.pow(1+r,n) / (Math.pow(1+r,n)-1);
      let balance = v.p;
      const pts=[{t:0, value: balance}];
      for(let i=1;i<=n;i++){
        const interest = balance*r;
        let principal = emi - interest;
        if(i===n){ principal = balance; }
        balance = Math.max(balance - principal, 0);
        pts.push({t:i, value: balance});
      }
      return pts;
    }
  }
};

const fmt = new Intl.NumberFormat('en-IN', {maximumFractionDigits:2});
function money(n){ return '₹ ' + fmt.format(Math.round(n*100)/100); }
const PALETTE = ['--green','--rust','--gold','--blue','--plum'];

/* ---------------- Home grid ---------------- */
const gridEl = document.getElementById('cardGrid');
Object.keys(CALCULATORS).forEach(key=>{
  const c = CALCULATORS[key];
  const card = document.createElement('div');
  card.className='card';
  card.style.setProperty('--accent', `var(${c.accent})`);
  card.tabIndex = 0;
  card.setAttribute('role','button');
  card.innerHTML = `
    <div class="tag">${c.tag}</div>
    <h3>${c.title}</h3>
    <p>${c.short}</p>
    <div class="formula-box">${c.formulaHome}</div>
  `;
  card.addEventListener('click', ()=>openCalc(key));
  card.addEventListener('keydown', e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openCalc(key);} });
  gridEl.appendChild(card);
});

/* ---------------- View switching ---------------- */
const homeEl = document.getElementById('home');
const calcEl = document.getElementById('calc');
const compareEl = document.getElementById('compare');
let currentKey = null;
let currentChartType = null; // 'emi' | 'curve'
let currentRows = [];   // EMI amortization rows
let currentCurve = [];  // non-EMI trend points {t, value}

function goHome(){
  calcEl.style.display='none';
  compareEl.style.display='none';
  homeEl.style.display='block';
  currentKey = null;
}

function openCalc(key){
  currentKey = key;
  const c = CALCULATORS[key];
  document.getElementById('calcTag').textContent = c.tag;
  document.getElementById('calcTitle').textContent = c.title;
  document.getElementById('calcDesc').textContent = c.short;
  document.getElementById('calcFormula').innerHTML = c.formulaHome;
  calcEl.querySelectorAll('[id^=calc], .result-panel, .amort-wrap').forEach(el=>{
    el.style.setProperty('--accent', `var(${c.accent})`);
  });
  document.getElementById('trendSwatch').style.background = `var(${c.accent})`;

  const inputsWrap = document.getElementById('calcInputs');
  inputsWrap.innerHTML='';
  c.inputs.forEach(inp=>{
    const div = document.createElement('div');
    div.className='field';
    div.innerHTML = `<label for="in_${inp.id}">${inp.label}</label>
      <input type="${inp.type}" id="in_${inp.id}" placeholder="e.g. ${inp.placeholder}" step="${inp.step||'any'}">`;
    inputsWrap.appendChild(div);
  });
  inputsWrap.querySelectorAll('input').forEach(inputEl=>{
    inputEl.addEventListener('input', ()=>runCalc(key));
  });

  document.getElementById('amortWrap').style.display = c.isEMI ? 'block' : 'none';
  document.getElementById('trendWrap').style.display = c.isEMI ? 'none' : 'block';

  homeEl.style.display='none';
  compareEl.style.display='none';
  calcEl.style.display='block';
  runCalc(key);
}

function runCalc(key){
  const c = CALCULATORS[key];
  const vals = {};
  let complete = true;
  c.inputs.forEach(inp=>{
    const raw = document.getElementById('in_'+inp.id).value;
    if(raw === ''){ complete = false; }
    vals[inp.id] = parseFloat(raw);
  });

  if(!complete){
    document.getElementById('resultLabel').textContent = 'Result';
    document.getElementById('resultValue').textContent = '—';
    document.getElementById('statRow').innerHTML = '';
    document.getElementById('amortBody').innerHTML = '';
    currentRows = [];
    currentCurve = [];
    currentChartType = null;
    ['amortChart','trendChart'].forEach(id=>{
      const canvas = document.getElementById(id);
      canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    });
    return;
  }

  const out = c.compute(vals);
  document.getElementById('resultLabel').textContent = out.label;
  document.getElementById('resultValue').textContent = money(out.value);

  const statRow = document.getElementById('statRow');
  statRow.innerHTML='';
  out.stats.forEach(s=>{
    const div = document.createElement('div');
    div.className='stat';
    div.innerHTML = `<div class="label">${s.label}</div><div class="val">${s.raw ? s.val : money(s.val)}</div>`;
    statRow.appendChild(div);
  });

  if(c.isEMI && out.rows){
    currentChartType = 'emi';
    renderAmort(out.rows);
  } else {
    currentChartType = 'curve';
    currentCurve = c.curve(vals);
    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue(c.accent).trim();
    drawCurveChart(currentCurve, document.getElementById('trendChart'), color);
  }
}

/* ---------------- EMI amortization: table + stacked chart ---------------- */
function renderAmort(rows){
  currentRows = rows;
  const body = document.getElementById('amortBody');
  body.innerHTML = rows.map(rowToTr).join('');
  drawChart(rows, document.getElementById('amortChart'));
}
function rowToTr(r){
  return `<tr>
      <td>${r.period}</td>
      <td>${money(r.opening)}</td>
      <td>${money(r.payment)}</td>
      <td>${money(r.interest)}</td>
      <td>${money(r.principal)}</td>
      <td>${money(r.closing)}</td>
    </tr>`;
}

function drawChart(rows, canvas){
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 600;
  const isZoom = canvas.id === 'zoomChart';
  const cssH = isZoom ? 460 : 220;
  canvas.width = cssW*dpr;
  canvas.height = cssH*dpr;
  canvas.style.height = cssH+'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,cssW,cssH);

  const styles = getComputedStyle(document.documentElement);
  const green = styles.getPropertyValue('--green').trim();
  const rust = styles.getPropertyValue('--rust').trim();
  const gold = styles.getPropertyValue('--gold').trim();
  const rule = styles.getPropertyValue('--rule-soft').trim();
  const inkSoft = styles.getPropertyValue('--ink-soft').trim();

  const padL=58, padR=16, padT=14, padB=26;
  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;

  const maxBars = isZoom ? 120 : 60;
  const step = Math.max(1, Math.ceil(rows.length/maxBars));
  const sampled = rows.filter((_,i)=> i%step===0 || i===rows.length-1);

  const maxPayment = Math.max(...sampled.map(r=>r.principal+r.interest));
  const startBalance = rows.length ? rows[0].opening : 0;

  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  for(let g=0; g<=4; g++){
    const y = padT + plotH*g/4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(cssW-padR, y);
    ctx.stroke();
  }

  const bw = plotW/sampled.length;
  sampled.forEach((r,i)=>{
    const x = padL + i*bw;
    const prinH = r.principal/maxPayment*plotH;
    const intH = r.interest/maxPayment*plotH;
    const y0 = padT+plotH;
    ctx.fillStyle = rust;
    ctx.fillRect(x+1, y0-intH-prinH, Math.max(bw-2,1), intH);
    ctx.fillStyle = green;
    ctx.fillRect(x+1, y0-prinH, Math.max(bw-2,1), prinH);
  });

  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  sampled.forEach((r,i)=>{
    const x = padL + i*bw + bw/2;
    const y = padT + plotH - (r.closing/startBalance)*plotH;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();

  const fontSize = isZoom ? 13 : 10;
  ctx.fillStyle = inkSoft;
  ctx.font = fontSize+'px VT323, monospace';
  ctx.textAlign='left';
  ctx.fillText('0', 4, padT+plotH+4);
  ctx.fillText(money(maxPayment).replace('₹ ',''), 4, padT+8);
  ctx.textAlign='right';
  ctx.fillText('Period '+rows.length, cssW-padR, cssH-6);
  ctx.textAlign='left';
  ctx.fillText('Period 1', padL, cssH-6);
}

/* ---------------- Single-series trend chart (all non-EMI calculators) ---------------- */
function drawCurveChart(points, canvas, color){
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 600;
  const isZoom = canvas.id === 'zoomChart';
  const cssH = isZoom ? 460 : 220;
  canvas.width = cssW*dpr;
  canvas.height = cssH*dpr;
  canvas.style.height = cssH+'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,cssW,cssH);

  const styles = getComputedStyle(document.documentElement);
  const rule = styles.getPropertyValue('--rule-soft').trim();
  const inkSoft = styles.getPropertyValue('--ink-soft').trim();

  const padL=58, padR=16, padT=14, padB=26;
  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;
  const maxT = points.length ? points[points.length-1].t : 1;
  const maxV = Math.max(...points.map(p=>p.value), 1);

  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  for(let g=0; g<=4; g++){
    const y = padT + plotH*g/4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(cssW-padR, y);
    ctx.stroke();
  }

  ctx.beginPath();
  points.forEach((p,i)=>{
    const x = padL + (p.t/maxT)*plotW;
    const y = padT + plotH - (p.value/maxV)*plotH;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.lineTo(padL+plotW, padT+plotH);
  ctx.lineTo(padL, padT+plotH);
  ctx.closePath();
  ctx.fillStyle = color + '22';
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p,i)=>{
    const x = padL + (p.t/maxT)*plotW;
    const y = padT + plotH - (p.value/maxV)*plotH;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();

  const fontSize = isZoom ? 13 : 10;
  ctx.fillStyle = inkSoft;
  ctx.font = fontSize+'px VT323, monospace';
  ctx.textAlign='left';
  ctx.fillText('0', 4, padT+plotH+4);
  ctx.fillText(money(maxV).replace('₹ ',''), 4, padT+8);
  ctx.textAlign='right';
  ctx.fillText('Period '+maxT, cssW-padR, cssH-6);
  ctx.textAlign='left';
  ctx.fillText('Period 0', padL, cssH-6);
}

/* ---------------- Zoom modal (single-calculator chart) ---------------- */
function openZoom(){
  const modal = document.getElementById('zoomModal');
  const title = document.getElementById('zoomModalTitle');
  const legend = document.getElementById('zoomLegend');
  const zoomCanvas = document.getElementById('zoomChart');

  if(currentChartType === 'emi' && currentRows.length){
    title.textContent = 'Amortization — zoomed';
    legend.innerHTML = `
      <span><span class="swatch" style="background:var(--green)"></span>Principal</span>
      <span><span class="swatch" style="background:var(--rust)"></span>Interest</span>
      <span><span class="swatch" style="background:var(--gold)"></span>Balance (line)</span>`;
    modal.style.display = 'flex';
    requestAnimationFrame(()=> drawChart(currentRows, zoomCanvas));
  } else if(currentChartType === 'curve' && currentCurve.length){
    const c = CALCULATORS[currentKey];
    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue(c.accent).trim();
    title.textContent = 'Value over time — zoomed';
    legend.innerHTML = `<span><span class="swatch" style="background:${color}"></span>Value</span>`;
    modal.style.display = 'flex';
    requestAnimationFrame(()=> drawCurveChart(currentCurve, zoomCanvas, color));
  }
}
function closeZoom(){
  document.getElementById('zoomModal').style.display = 'none';
}

/* ---------------- Excel-style table zoom (EMI only) ---------------- */
function openTableZoom(){
  if(!currentRows.length) return;
  document.getElementById('zoomTableBody').innerHTML = currentRows.map(rowToTr).join('');
  document.getElementById('tableZoomModal').style.display = 'flex';
}
function closeTableZoom(){
  document.getElementById('tableZoomModal').style.display = 'none';
}

/* ---------------- CSV download (single calculator) ---------------- */
function downloadCSV(){
  if(currentChartType === 'emi' && currentRows.length){
    const header = ['Period','Opening Balance','EMI','Interest','Principal','Closing Balance'];
    const lines = [header.join(',')];
    currentRows.forEach(r=>{
      lines.push([r.period, r.opening.toFixed(2), r.payment.toFixed(2), r.interest.toFixed(2), r.principal.toFixed(2), r.closing.toFixed(2)].join(','));
    });
    triggerDownload(lines.join('\n'), 'amortization-schedule.csv');
  } else if(currentChartType === 'curve' && currentCurve.length){
    const header = ['Period','Value'];
    const lines = [header.join(',')];
    currentCurve.forEach(p=>{ lines.push([p.t, p.value.toFixed(2)].join(',')); });
    triggerDownload(lines.join('\n'), 'value-over-time.csv');
  }
}
function triggerDownload(text, filename){
  const blob = new Blob([text], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

window.addEventListener('resize', ()=>{
  if(currentChartType === 'emi' && currentRows.length){
    drawChart(currentRows, document.getElementById('amortChart'));
    if(document.getElementById('zoomModal').style.display === 'flex'){ drawChart(currentRows, document.getElementById('zoomChart')); }
  } else if(currentChartType === 'curve' && currentCurve.length){
    const c = CALCULATORS[currentKey];
    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue(c.accent).trim();
    drawCurveChart(currentCurve, document.getElementById('trendChart'), color);
    if(document.getElementById('zoomModal').style.display === 'flex'){ drawCurveChart(currentCurve, document.getElementById('zoomChart'), color); }
  }
  if(scenarios.length){ drawCompareChart(document.getElementById('cmpChart')); }
});

/* =================================================================
   COMPARE — run several scenarios (same or different calculators)
   side by side and overlay their value-over-time curves.
   ================================================================= */
let scenarios = []; // {id, label, calcKey, colorVar, value, resultLabel, periods, curve}
let scenarioCounter = 0;

const cmpTypeSel = document.getElementById('cmpType');
Object.keys(CALCULATORS).forEach(key=>{
  const opt = document.createElement('option');
  opt.value = key;
  opt.textContent = CALCULATORS[key].title;
  cmpTypeSel.appendChild(opt);
});
cmpTypeSel.addEventListener('change', renderCmpInputs);

function openCompare(){
  homeEl.style.display='none';
  calcEl.style.display='none';
  compareEl.style.display='block';
  if(!cmpTypeSel.dataset.built){ renderCmpInputs(); cmpTypeSel.dataset.built='1'; }
}

function renderCmpInputs(){
  const key = cmpTypeSel.value;
  const c = CALCULATORS[key];
  const wrap = document.getElementById('cmpInputs');
  wrap.innerHTML='';
  c.inputs.forEach(inp=>{
    const div = document.createElement('div');
    div.className='field';
    div.innerHTML = `<label for="cmp_${inp.id}">${inp.label}</label>
      <input type="${inp.type}" id="cmp_${inp.id}" placeholder="e.g. ${inp.placeholder}" step="${inp.step||'any'}">`;
    wrap.appendChild(div);
  });
}

function addScenario(){
  const key = cmpTypeSel.value;
  const c = CALCULATORS[key];
  const vals = {};
  let complete = true;
  c.inputs.forEach(inp=>{
    const el = document.getElementById('cmp_'+inp.id);
    if(!el || el.value === ''){ complete = false; return; }
    vals[inp.id] = parseFloat(el.value);
  });
  if(!complete){
    alert('Fill in every field for this calculator before adding it to the comparison.');
    return;
  }

  const out = c.compute(vals);
  const curve = c.curve(vals);
  const periods = curve.length ? curve[curve.length-1].t : 0;
  const labelInput = document.getElementById('cmpLabel');
  const customLabel = labelInput.value.trim();
  const label = customLabel || `${c.title} #${++scenarioCounter}`;

  const colorVar = PALETTE[scenarios.length % PALETTE.length];
  scenarios.push({
    id: 'sc'+Date.now()+Math.random().toString(16).slice(2),
    label, calcKey:key, calcTitle:c.title,
    colorVar, value: out.value, resultLabel: out.label,
    periods, curve,
    rows: c.isEMI ? out.rows : null
  });

  labelInput.value = '';
  renderScenarios();
}

function removeScenario(id){
  scenarios = scenarios.filter(s=>s.id!==id);
  scenarios.forEach((s,i)=> s.colorVar = PALETTE[i % PALETTE.length]);
  renderScenarios();
}

function clearScenarios(){
  scenarios = [];
  renderScenarios();
}

function renderScenarios(){
  const list = document.getElementById('scenarioList');
  const styles = getComputedStyle(document.documentElement);
  document.getElementById('cmpCount').textContent = scenarios.length + ' added';
  list.innerHTML = scenarios.map(s=>{
    const color = styles.getPropertyValue(s.colorVar).trim();
    return `<div class="scenario-chip">
      <span class="sc-name"><span class="sc-dot" style="background:${color}"></span>${s.label}<span class="sc-meta"> — ${s.calcTitle}</span></span>
      <button onclick="removeScenario('${s.id}')">✕ remove</button>
    </div>`;
  }).join('');

  const chartWrap = document.getElementById('cmpChartWrap');
  if(scenarios.length){
    chartWrap.style.display='block';
    drawCompareChart(document.getElementById('cmpChart'));
    document.getElementById('cmpLegend').innerHTML = scenarios.map(s=>{
      const color = styles.getPropertyValue(s.colorVar).trim();
      return `<span><span class="swatch" style="background:${color}"></span>${s.label}</span>`;
    }).join('');
    document.getElementById('cmpTableBody').innerHTML = scenarios.map(s=>`
      <tr><td>${s.label}</td><td>${s.calcTitle}</td><td>${money(s.value)}</td><td>${s.periods}</td></tr>
    `).join('');
  } else {
    chartWrap.style.display='none';
  }
  renderLoanCompare();
}

function renderLoanCompare(){
  const wrap = document.getElementById('loanCompareWrap');
  const loanScenarios = scenarios.filter(s=>s.calcKey==='emi' && s.rows && s.rows.length);
  if(!loanScenarios.length){
    wrap.style.display='none';
    wrap.querySelector('#loanCompareGrid').innerHTML='';
    return;
  }
  wrap.style.display='block';
  const styles = getComputedStyle(document.documentElement);
  const grid = document.getElementById('loanCompareGrid');
  grid.innerHTML = loanScenarios.map(s=>{
    const color = styles.getPropertyValue(s.colorVar).trim();
    const rowsHtml = s.rows.map(rowToTr).join('');
    return `
      <div class="loan-panel">
        <div class="loan-panel-head">
          <span class="sc-dot" style="background:${color}"></span>${s.label}
        </div>
        <div class="table-scroll loan-table-scroll">
          <table class="amort-table">
            <thead>
              <tr><th>Period</th><th>Opening Bal.</th><th>EMI</th><th>Interest</th><th>Principal</th><th>Closing Bal.</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>`;
  }).join('');
}

function downloadLoanCompareCSV(){
  const loanScenarios = scenarios.filter(s=>s.calcKey==='emi' && s.rows && s.rows.length);
  if(!loanScenarios.length) return;
  const header = ['Scenario','Period','Opening Balance','EMI','Interest','Principal','Closing Balance'];
  const lines = [header.join(',')];
  loanScenarios.forEach(s=>{
    s.rows.forEach(r=>{
      lines.push([`"${s.label}"`, r.period, r.opening.toFixed(2), r.payment.toFixed(2), r.interest.toFixed(2), r.principal.toFixed(2), r.closing.toFixed(2)].join(','));
    });
  });
  triggerDownload(lines.join('\n'), 'loan-amortization-comparison.csv');
}

function drawCompareChart(canvas){
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 600;
  const isZoom = canvas.id === 'zoomChart';
  const cssH = isZoom ? 460 : 240;
  canvas.width = cssW*dpr;
  canvas.height = cssH*dpr;
  canvas.style.height = cssH+'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,cssW,cssH);
  if(!scenarios.length) return;

  const styles = getComputedStyle(document.documentElement);
  const rule = styles.getPropertyValue('--rule-soft').trim();
  const inkSoft = styles.getPropertyValue('--ink-soft').trim();

  const padL=58, padR=16, padT=14, padB=26;
  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;
  const maxT = Math.max(...scenarios.map(s=>s.periods), 1);
  const maxV = Math.max(...scenarios.flatMap(s=>s.curve.map(p=>p.value)), 1);

  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  for(let g=0; g<=4; g++){
    const y = padT + plotH*g/4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(cssW-padR, y); ctx.stroke();
  }

  scenarios.forEach(s=>{
    const color = styles.getPropertyValue(s.colorVar).trim();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.curve.forEach((p,i)=>{
      const x = padL + (p.t/maxT)*plotW;
      const y = padT + plotH - (p.value/maxV)*plotH;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();
  });

  const fontSize = isZoom ? 13 : 10;
  ctx.fillStyle = inkSoft;
  ctx.font = fontSize+'px VT323, monospace';
  ctx.textAlign='left';
  ctx.fillText('0', 4, padT+plotH+4);
  ctx.fillText(money(maxV).replace('₹ ',''), 4, padT+8);
  ctx.textAlign='right';
  ctx.fillText('Period '+maxT, cssW-padR, cssH-6);
  ctx.textAlign='left';
  ctx.fillText('Period 0', padL, cssH-6);
}

function openCompareZoom(){
  if(!scenarios.length) return;
  const modal = document.getElementById('zoomModal');
  document.getElementById('zoomModalTitle').textContent = 'Comparison — zoomed';
  const styles = getComputedStyle(document.documentElement);
  document.getElementById('zoomLegend').innerHTML = scenarios.map(s=>{
    const color = styles.getPropertyValue(s.colorVar).trim();
    return `<span><span class="swatch" style="background:${color}"></span>${s.label}</span>`;
  }).join('');
  modal.style.display = 'flex';
  requestAnimationFrame(()=> drawCompareChart(document.getElementById('zoomChart')));
}

function downloadCompareCSV(){
  if(!scenarios.length) return;
  const header = ['Scenario','Calculator','Result','Periods'];
  const lines = [header.join(',')];
  scenarios.forEach(s=>{
    lines.push([`"${s.label}"`, `"${s.calcTitle}"`, s.value.toFixed(2), s.periods].join(','));
  });
  triggerDownload(lines.join('\n'), 'scenario-comparison.csv');
}

goHome();
