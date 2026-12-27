/* وِرْد ٢٩ — المصحف: صفحة المدينة (١٥ سطراً)، التجويد، معاني الكلمات، التفاسير، القرّاء، العلامات.
   المصادر: Quran.com (مؤسسة القرآن) للنص وتوزيع الأسطر والتجويد والتفاسير، QuranEnc للميسر والمختصر والسراج،
   everyayah.com لتلاوة الآيات. لا يُعدَّل أي نص من المصدر. */
'use strict';

const QAPI='https://api.quran.com/api/v4';
const QENC='https://quranenc.com/api/v1/translation/sura';
const QFONT_URL='https://cdn.jsdelivr.net/gh/quran/quran.com-frontend-next@production/public/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2';
const QDATA='wird-data-v1';
const QMEM=new Map();
const p3=n=>String(n).padStart(3,'0');

/* نحفظ من ردّ المصدر الحقول التي نعرضها فقط (دون أي تغيير في نصها) ليبقى التخزين صغيراً */
function packData(url,d){
  if(url.includes('/verses/by_page/'))return {verses:(d.verses||[]).map(v=>({verse_key:v.verse_key,words:v.words.map(w=>({position:w.position,char_type_name:w.char_type_name,text_qpc_hafs:w.text_qpc_hafs,text_uthmani_tajweed:w.text_uthmani_tajweed,text_imlaei:w.text_imlaei,line_number:w.line_number}))}))};
  if(url.startsWith(QENC))return {result:(d.result||[]).map(x=>({aya:x.aya,translation:x.translation,footnotes:x.footnotes}))};
  return d;
}
async function fetchPacked(url,cache){
  const res=await fetch(url);
  if(!res.ok)throw new Error('HTTP '+res.status);
  const data=packData(url,await res.json());
  if(cache){try{await cache.put(url,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}));}catch(e){}}
  return data;
}
async function getJSON(url){
  if(QMEM.has(url))return QMEM.get(url);
  const job=(async()=>{
    let cache=null;
    try{cache=await caches.open(QDATA);const hit=await cache.match(url);if(hit)return await hit.json();}catch(e){cache=null;}
    return fetchPacked(url,cache);
  })();
  QMEM.set(url,job);
  job.catch(()=>QMEM.delete(url));
  return job;
}

const pageURL=p=>`${QAPI}/verses/by_page/${p}?words=true&mushaf=1&per_page=50&word_fields=text_qpc_hafs,text_uthmani_tajweed,text_imlaei,line_number`;

async function pageModel(p){
  const d=await getJSON(pageURL(p));
  if(!d||!d.verses||!d.verses.length)throw new Error('empty page');
  return d.verses.map(v=>{
    const [s,a]=v.verse_key.split(':').map(Number);
    return {s,a,g:gidx(s,a),w:v.words.map(w=>({p:w.position,end:w.char_type_name==='end',q:w.text_qpc_hafs||'',tj:w.text_uthmani_tajweed||'',im:w.text_imlaei||'',l:w.line_number}))};
  });
}
/* عند انقطاع الإنترنت لصفحة لم تُحمّل: النص من ملف التطبيق دون توزيع الأسطر */
function plainModel(p){
  const g0=PGS[p-1],g1=p<604?PGS[p]-1:TOTAL-1,out=[];
  for(let g=g0;g<=g1;g++){
    const [s,a]=loc(g);
    const w=vtext(s,a).split(/\s+/).filter(Boolean).map((t,i)=>({p:i+1,end:false,q:t,tj:'',im:t,l:0}));
    w.push({p:w.length+1,end:true,q:String(a).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]),tj:'',im:'',l:0});
    out.push({s,a,g,w});
  }
  return out;
}

/* ============ التجويد ============ */
const TJ={
  ghunnah:['غنّة','نون أو ميم مشددة، وتُظهر الغنّة بمقدار حركتين.','gh'],
  ikhafa:['إخفاء حقيقي','نون ساكنة أو تنوين بعدها أحد حروف الإخفاء الخمسة عشر، مع الغنّة.','ik'],
  ikhafa_shafawi:['إخفاء شفوي','ميم ساكنة بعدها باء، مع الغنّة.','iks'],
  iqlab:['إقلاب','نون ساكنة أو تنوين قبل الباء تُقلب ميماً مخفاة مع الغنّة.','iq'],
  idgham_ghunnah:['إدغام بغنّة','نون ساكنة أو تنوين بعدها ي أو ن أو م أو و.','idg'],
  idgham_wo_ghunnah:['إدغام بغير غنّة','نون ساكنة أو تنوين بعدها لام أو راء.','idw'],
  idgham_shafawi:['إدغام شفوي','ميم ساكنة بعدها ميم، مع الغنّة.','ids'],
  idgham_mutajanisayn:['إدغام متجانسين','حرفان اتحدا في المخرج واختلفا في بعض الصفات.','idj'],
  idgham_mutaqaribayn:['إدغام متقاربين','حرفان تقاربا في المخرج أو الصفة.','idj'],
  qalaqah:['قلقلة','حروف «قطب جد» إذا سكنت.','ql'],
  madda_normal:['مد طبيعي','يمد حركتين.','m2'],
  madda_permissible:['مد جائز','كالمد العارض للسكون واللين: حركتان أو أربع أو ست.','mj'],
  madda_necessary:['مد لازم','يمد ست حركات.','ml'],
  madda_obligatory_mottasel:['مد متصل','همزة بعد حرف المد في كلمة واحدة، يمد أربعاً أو خمساً.','mw'],
  madda_obligatory_monfasel:['مد منفصل','حرف المد آخر الكلمة والهمزة أول التالية، يمد أربعاً أو خمساً.','mw'],
  ham_wasl:['همزة وصل','تُنطق عند الابتداء وتسقط في الوصل.','sl'],
  laam_shamsiyah:['لام شمسية','لا تُنطق، ويشدد الحرف الذي بعدها.','sl'],
  slnt:['حرف لا يُنطق','يُرسم ولا يُلفظ.','sl']
};
const TJ_MARK=/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u200C-\u200F\u2060\s]/;
const TJ_BASE={'\u0649':'\u064A','\u066E':'\u064A','\u06CC':'\u064A'};
/* التنوين المتتابع في خط المصحف يقابل التنوين المعتاد في نص التجويد */
const TJ_EQ={'\u0657':'\u064B','\u065E':'\u064C','\u0656':'\u064D','\u08F0':'\u064B','\u08F1':'\u064C','\u08F2':'\u064D'};
const tjEq=c=>TJ_EQ[c]||c;

function tjParse(html){
  const out=[],stack=[],re=/<rule class=["']?([\w-]+)["']?>|<\/rule>|<[^>]+>|([^<])/g;let m;
  while((m=re.exec(html))){
    if(m[1])stack.push(m[1]);
    else if(m[0]==='</rule>')stack.pop();
    else if(m[2]){
      let r=null;for(let i=stack.length-1;i>=0;i--)if(TJ[stack[i]]){r=stack[i];break;}
      out.push([m[2],r]);
    }
  }
  return out;
}
function tjClusters(chars){
  const out=[];
  chars.forEach(([ch,r],i)=>{
    if(TJ_MARK.test(ch)&&out.length)out[out.length-1].m.push({ch,r,i});
    else out.push({b:TJ_BASE[ch]||ch,ch,r,i,m:[]});
  });
  return out;
}
/* يُلوَّن نص المصحف الأصلي (qpc) كما هو، وتُنقل إليه مواضع الأحكام من نص التجويد */
function tjRules(q,html){
  const rules=new Array(q.length).fill(null);
  if(!html)return rules;
  const A=tjClusters(tjParse(html)),B=tjClusters(q.split('').map(c=>[c,null]));
  const n=A.length,m=B.length;
  const D=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=1;i<=n;i++)D[i][0]=i;
  for(let j=1;j<=m;j++)D[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.min(D[i-1][j-1]+(A[i-1].b===B[j-1].b?0:1),D[i-1][j]+1,D[i][j-1]+1);
  let i=n,j=m;const extra=new Set();
  while(i>0&&j>0){
    if(D[i][j]===D[i-1][j-1]+(A[i-1].b===B[j-1].b?0:1)){
      const a=A[i-1],b=B[j-1];
      if(a.r){rules[b.i]=a.r;b.m.forEach(x=>rules[x.i]=a.r);}
      a.m.filter(x=>x.r).forEach(x=>{
        const same=b.m.filter(y=>tjEq(y.ch)===tjEq(x.ch));
        /* الحرف التالي الزائد في رسم المصحف (كالألف المقصورة تحت الألف الخنجرية) */
        const nx=extra.has(j)?B[j]:null,ny=nx&&nx.m.find(y=>tjEq(y.ch)===tjEq(x.ch));
        if(same.length)same.forEach(y=>rules[y.i]=x.r);
        else if(ny){rules[nx.i]=rules[nx.i]||x.r;rules[ny.i]=x.r;}
        else{rules[b.i]=rules[b.i]||x.r;b.m.forEach(y=>rules[y.i]=rules[y.i]||x.r);}
      });
      i--;j--;
    }else if(D[i][j]===D[i-1][j]+1){
      const a=A[i-1],r=a.r||(a.m.find(x=>x.r)||{}).r;
      if(r){const b=B[Math.max(0,j-1)];rules[b.i]=rules[b.i]||r;}
      i--;
    }else{extra.add(j-1);j--;}
  }
  return rules;
}
function tjHTML(q,html){
  const rules=tjRules(q,html);let out='',cur=null,buf='';
  const flush=()=>{if(!buf)return;out+=cur?`<i class="tj tj-${TJ[cur][2]}">${esc(buf)}</i>`:esc(buf);buf='';};
  for(let k=0;k<q.length;k++){if(rules[k]!==cur){flush();cur=rules[k];}buf+=q[k];}
  flush();return out;
}
const tjNames=html=>[...new Set(tjParse(html||'').map(x=>x[1]).filter(Boolean))];

/* ============ حالة القارئ ============ */
function qState(){
  if(S.tj===undefined)S.tj=1;
  if(!S.rview)S.rview='page';
  if(!S.rmode)S.rmode='read';
  if(!S.marks)S.marks=[{id:'hifz',n:'حفظي',g:null}];
  if(!S.notes)S.notes={};
  if(!S.ra)S.ra={f:'Alafasy_128kbps',rep:1,rate:1,range:'surah',loop:0};
  if(!S.taf)S.taf='m';
}
qState();
Object.assign(R,{model:null,tok:0,sel:null,target:null,plain:false});

const ICO={
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3M8.5 21h7"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
  mark:'<path d="M6 4a1 1 0 011-1h10a1 1 0 011 1v17l-6-4-6 4z"/>',
  repeat:'<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 01-3 3H4"/>',
  palette:'<path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2-.5-1.300.3-2.4 1.700-2.4H18a3 3 0 003-3c0-5.800-4-10.600-9-10.600z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10.500" cy="7.500" r="1.100"/><circle cx="15" cy="7.800" r="1.100"/>',
  down:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.1"/>',
  bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.800 10.600c.9.800 1.400 1.600 1.500 2.400h4.600c.1-.8.600-1.600 1.500-2.400A6 6 0 0012 3z"/>',
  layers:'<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
  word:'<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/><path d="M20.200 18.200L22 20"/>',
  chev:'<path d="M15 5l-7 7 7 7"/>',
  check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  refresh:'<path d="M20 11a8 8 0 10-2.3 6.3M20 5v6h-6"/>',
  eyeoff:'<path d="M4 4l16 16M9.500 9.800A3 3 0 0012 15a3 3 0 002.200-.9M6.500 7C4.300 8.400 3 10.500 2.500 12c1.200 3.200 4.800 6.500 9.500 6.500 1.600 0 3-.4 4.300-1M10 5.700a9 9 0 012-.2c4.700 0 8.300 3.300 9.500 6.500a11 11 0 01-2 3.200"/>'
};
const ico=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]||ICON[n]||''}</svg>`;
const sheetBody=()=>$('#sheetbd .sheet');

/* ============ هيكل القارئ ============ */
const MODES=[['read','التلاوة'],['hifz','الحفظ'],['fahm','الفهم'],['tadabbur','التدبر']];
function pageRange(p){return [PGS[p-1],p<604?PGS[p]-1:TOTAL-1];}
function readerShell(){
  const p=R.p,[g0,g1]=pageRange(p);
  const s0=loc(g0)[0],s1=loc(g1)[0],names=[];
  for(let k=s0;k<=s1;k++)names.push(Q[k-1][0]);
  const mode=S.rmode;
  return `<div class="rbar">
    <button class="ibtn" data-act="readerClose" aria-label="رجوع">${ic('back')}</button>
    <div class="rtitle"><h2>${names.length>1?esc(names.join(' · ')):'سورة '+esc(names[0])}</h2><small>صفحة ${ar(p)} · الجزء ${ar(juzOf(g0))}</small></div>
    <button class="ibtn" data-q="marks" aria-label="العلامات">${ico('mark')}</button>
    <button class="ibtn" data-act="fmt" aria-label="تنسيق القراءة">${ic('text')}</button>
  </div>
  <div class="rmodes" role="tablist">${MODES.map(([k,l])=>`<button role="tab" data-q="mode" data-v="${k}" aria-selected="${mode===k}">${l}</button>`).join('')}</div>
  <div class="rtools" id="rtools">${readerTools()}</div>
  <div class="rd" id="rd"><div class="mpg" id="mpg" data-keep><div class="mload">${star('spin')}<span>جاري تحميل الصفحة</span></div></div></div>
  <div class="rfoot">
    <button class="ibtn" data-act="pgPrev" aria-label="الصفحة السابقة" ${p<=1?'disabled':''}>${ic('back')}</button>
    <button class="ibtn play" data-q="playToggle" aria-label="تشغيل التلاوة">${ic(RA.paused||!PLAY.on?'playf':'pausef')}</button>
    <button class="pgj" data-act="pgJump" aria-label="الانتقال إلى صفحة">صفحة ${ar(p)}</button>
    <button class="rchip" data-q="reciters"><span class="ell">${esc(reciterName())}</span></button>
    <button class="ibtn flip" data-act="pgNext" aria-label="الصفحة التالية" ${p>=604?'disabled':''}>${ic('back')}</button>
  </div>`;
}
function tjChips(){
  return `<button class="chip" data-q="tj" aria-pressed="${!!S.tj}">${ico('palette')}ألوان التجويد</button>${S.tj?'<button class="chip" data-q="legend">دليل الألوان</button>':''}`;
}
function readerTools(){
  if(S.rmode==='hifz')return typeof hifzTools==='function'?hifzTools():'';
  if(S.rmode==='fahm')return `${tjChips()}<span class="rhint">اضغط أي كلمة لمعناها</span>`;
  if(S.rmode==='tadabbur')return `<span class="rhint">اضغط أي آية لتفسيرها</span><button class="chip" data-q="notes">خواطري</button>`;
  return `${tjChips()}<button class="chip" data-q="audioOpts">${ico('repeat')}التكرار والسرعة</button>`;
}
function refreshTools(){const t=$('#rtools');if(t){t.innerHTML=readerTools();fixDigits(t);}}

/* ============ رسم الصفحة ============ */
function wordHTML(v,w){
  if(w.end)return `<span class="w end" data-g="${v.g}" data-p="${w.p}">${esc(w.q)}</span>`;
  return `<span class="w" data-g="${v.g}" data-p="${w.p}">${S.tj?tjHTML(w.q,w.tj):esc(w.q)}</span>`;
}
const headLine=s=>`<div class="ln shead" id="sh${s}"><span>سورة ${esc(Q[s-1][0])}</span></div>`;
const basLine=()=>`<div class="ln bas">${esc(Q[0][3][0])}</div>`;

function pageSlots(model,p){
  const lines=Array.from({length:16},()=>[]);
  model.forEach(v=>v.w.forEach(w=>{if(lines[w.l])lines[w.l].push([v,w]);}));
  const slot=new Array(16).fill(null);
  let last=0;
  for(let i=1;i<=15;i++)if(lines[i].length){slot[i]={words:lines[i]};last=i;}
  for(let i=1;i<=15;i++){
    if(!slot[i]||!slot[i].words)continue;
    slot[i].words.forEach(([v,w])=>{
      if(v.a!==1||w.p!==1)return;
      let j=i-1;
      if(v.s!==1&&v.s!==9&&j>=1&&!slot[j]){slot[j]={bas:1};j--;}
      if(j>=1&&!slot[j])slot[j]={head:v.s};
    });
  }
  const lv=model[model.length-1];
  if(p>2&&lv&&lv.a===Q[lv.s-1][3].length&&lv.s<114){
    const ns=lv.s+1;let j=last+1;
    if(j<=15&&!slot[j]){slot[j]={head:ns};j++;}
    if(j<=15&&!slot[j]&&ns!==9)slot[j]={bas:1};
  }
  return slot;
}
function pageHTML(model,p){
  if(R.plain||S.rview==='flow'){
    let h='<div class="sheetpg flow">';let open=false;
    model.forEach(v=>{
      if(v.a===1||!open){if(open)h+='</div>';if(v.a===1)h+=headLine(v.s)+(v.s!==1&&v.s!==9?basLine():'');h+='<div class="fq">';open=true;}
      h+=`<span class="fa">${v.w.map(w=>wordHTML(v,w)).join(' ')}</span> `;
    });
    return h+(open?'</div>':'')+`<div class="pgno">${ar(p)}</div></div>`;
  }
  const slot=pageSlots(model,p);
  let h=`<div class="sheetpg fixed${p<=2?' opening':''}">`;
  for(let i=1;i<=15;i++){
    const s=slot[i];if(!s)continue;
    if(s.head)h+=headLine(s.head);
    else if(s.bas)h+=basLine();
    else h+=`<div class="ln lw">${s.words.map(([v,w])=>wordHTML(v,w)).join(' ')}</div>`;
  }
  return h+`<div class="pgno">${ar(p)}</div></div>`;
}
function fitPage(){
  const sh=$('#mpg .sheetpg.fixed'),rd=$('#rd');if(!sh||!rd)return;
  const lines=$$('.ln',sh);if(!lines.length)return;
  const base=30;sh.style.maxWidth='';sh.style.setProperty('--mfs',base+'px');
  const cs=getComputedStyle(sh),W=sh.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-2;
  if(W<=0)return;
  let need=0;
  const widths=lines.map(l=>{
    if(!l.classList.contains('lw'))return 0;
    let w=0;for(const c of l.children)w+=c.getBoundingClientRect().width;
    w+=(l.children.length-1)*base*(sh.classList.contains('opening')?.23:.14);need=Math.max(need,w);return w;
  });
  if(!need)return;
  const rows=Math.max(R.p<=2?lines.length:15,lines.length);
  /* الارتفاع المتاح للأسطر بعد الهوامش ورقم الصفحة: الصفحة كاملة تظهر دون تمرير متى أمكن */
  const H=rd.clientHeight-62;
  let fs=Math.min(base*W/need,H/rows/1.72,40);
  fs=Math.max(14,Math.floor(fs*10)/10);
  sh.style.setProperty('--mfs',fs+'px');
  sh.style.setProperty('--lh',Math.min(2.1,Math.max(1.72,Math.floor(H/(rows*fs)*100)/100)));
  /* إذا حدّد الارتفاعُ حجمَ الخط (الشاشات العريضة) نضيّق الورقة على عرض النص ليبقى السطر مضبوط الطرفين */
  const fit=Math.min(W,Math.ceil(need*fs/base)+2);
  if(fit<W-4)sh.style.maxWidth=(fit+sh.offsetWidth-W+2)+'px';
  lines.forEach((l,i)=>{if(widths[i])l.classList.toggle('short',widths[i]*fs/base<fit*.74);});
}
function drawPage(){
  const box=$('#mpg');if(!box||!R.model)return;
  box.innerHTML=pageHTML(R.model,R.p)+(R.plain?'<p class="offnote">لا يوجد اتصال، لذلك يظهر النص من غير توزيع أسطر المصحف.</p>':'');
  decorate();fitPage();
  if(typeof hifzAfterDraw==='function')hifzAfterDraw();
}
function decorate(){
  const bm=new Set(S.bm),mk=new Set(S.marks.map(m=>m.g).filter(g=>g!=null));
  $$('#mpg .w').forEach(el=>{
    const g=+el.dataset.g;
    el.classList.toggle('bm',bm.has(g));
    el.classList.toggle('marked',mk.has(g));
    el.classList.toggle('playing',PLAY.on&&PLAY.g===g);
    el.classList.toggle('sel',R.sel===g);
  });
  if(S.kh){
    const kh=khSync();
    if(kh&&kh.ptr<TOTAL){
      const end=Math.min(TOTAL-1,kh.dayBase+kh.goal-1),[g0,g1]=pageRange(R.p);
      const rd=$('#rd');let b=$('#goalend');if(b)b.remove();
      if(end>=g0&&end<=g1&&!khTodayDone()&&rd){rd.insertAdjacentHTML('beforeend',`<div class="goalend" id="goalend"><span>وِرْد اليوم ينتهي عند ${esc(refLabel(...loc(end)))}</span><button class="btn" data-act="khFinishToday">أتممت وردي</button></div>`);fixDigits($('#goalend'));}
    }
  }
}
async function loadPageInto(){
  const tok=++R.tok,p=R.p;R.model=null;R.plain=false;
  let model;
  try{model=await pageModel(p);}
  catch(e){model=plainModel(p);if(tok===R.tok)R.plain=true;}
  if(tok!==R.tok||!$('#reader'))return;
  R.model=model;
  try{await document.fonts.load("24px 'UthmanicHafs'");}catch(e){}
  if(tok!==R.tok||!$('#reader'))return;
  drawPage();
  if(R.target!=null){const el=$(`#mpg .w[data-g="${R.target}"]`);if(el){el.scrollIntoView({block:'center'});R.sel=R.target;decorate();setTimeout(()=>{if(R.sel===R.target){R.sel=null;R.target=null;decorate();}},2600);}}
  if(p<604)pageModel(p+1).catch(()=>{});
}

readerDraw=function(){
  const ov=$('#reader');if(!ov)return;
  ov.className=readerClass()+' r29 m-'+S.rmode;ov.style.setProperty('--fs',S.fs);
  ov.innerHTML=readerShell();fixDigits(ov);
  loadPageInto();
};
readerRefresh=function(){
  const rd=$('#rd'),y=rd?rd.scrollTop:0;
  if(R.model){drawPage();const r=$('#rd');if(r)r.scrollTop=y;}else readerDraw();
};
pgTo=function(p){
  p=Math.max(1,Math.min(604,p|0));
  if(p===R.p&&$('#rd'))return;
  if(typeof hifzStop==='function')hifzStop(true);
  R.p=p;R.s=loc(PGS[p-1])[0];R.sel=null;R.target=null;S.last=PGS[p-1];save();readerDraw();
};
openReader=function(s,a=1,flash){
  if(!Q){loadQ().then(()=>openReader(s,a,flash));return;}
  const g=gidx(s,a);R.s=s;R.p=pageOfG(g);R.sel=null;
  R.target=(a>1||flash||PGS[R.p-1]!==g)?g:null;
  let ov=$('#reader');
  if(!ov){
    ov=document.createElement('div');ov.id='reader';$('#app').appendChild(ov);
    let tx=0,ty=0;
    ov.addEventListener('touchstart',e=>{const t=e.touches[0];tx=t.clientX;ty=t.clientY;},{passive:true});
    ov.addEventListener('touchend',e=>{
      if($('#sheetbd')||e.target.closest('.rtools,.rmodes'))return;
      const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;
      if(Math.abs(dx)>70&&Math.abs(dy)<55){if(dx>0)pgTo(R.p+1);else pgTo(R.p-1);}
    },{passive:true});
  }
  S.last=g;save();
  readerDraw();
};
function closeReader(){
  if(typeof hifzStop==='function')hifzStop(true);
  stopPlay();R.tok++;
  const r=$('#reader');if(r)r.remove();
}

/* ============ نصوص التفسير ============ */
const TAFSIRS=[
  {k:'m',n:'الميسّر',src:'مجمع الملك فهد لطباعة المصحف الشريف، عبر QuranEnc.com (الإصدار 1.0.1)',enc:'arabic_moyassar'},
  {k:'mk',n:'المختصر',src:'المختصر في التفسير، مركز تفسير للدراسات القرآنية، عبر QuranEnc.com (الإصدار 1.0.0)',enc:'arabic_mokhtasar'},
  {k:'91',n:'السعدي',src:'تيسير الكريم الرحمن، الشيخ عبدالرحمن السعدي، عبر Quran.com',q:91},
  {k:'14',n:'ابن كثير',src:'تفسير القرآن العظيم، الحافظ ابن كثير، عبر Quran.com',q:14},
  {k:'15',n:'الطبري',src:'جامع البيان، الإمام ابن جرير الطبري، عبر Quran.com',q:15},
  {k:'94',n:'البغوي',src:'معالم التنزيل، الإمام البغوي، عبر Quran.com',q:94},
  {k:'90',n:'القرطبي',src:'الجامع لأحكام القرآن، الإمام القرطبي، عبر Quran.com',q:90},
  {k:'93',n:'الوسيط',src:'التفسير الوسيط، د. محمد سيد طنطاوي، عبر Quran.com',q:93},
  {k:'seraj',n:'غريب الكلمات',src:'السراج في بيان غريب القرآن، عبر QuranEnc.com (الإصدار 1.0.1)',enc:'arabic_seraj'}
];
async function encVerse(key,s,a){
  const d=await getJSON(`${QENC}/${key}/${s}`);
  const r=(d.result||[]).find(x=>+x.aya===a);
  return r?{text:(r.translation||'').trim(),foot:(r.footnotes||'').trim()}:{text:'',foot:''};
}
/* نص Quran.com يأتي بوسوم HTML؛ نأخذ النص فقط */
function htmlToParas(html){
  const doc=new DOMParser().parseFromString(String(html).replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|h\d|li)>/gi,'\n'),'text/html');
  return doc.body.textContent.split(/\n+/).map(x=>x.trim()).filter(Boolean);
}
async function tafsirText(t,s,a){
  if(t.enc){
    const r=await encVerse(t.enc,s,a);
    const paras=r.text.split(/\n+/).filter(Boolean);
    if(r.foot)paras.push(...r.foot.split(/\n+/).filter(Boolean));
    return {paras,range:null};
  }
  const d=await getJSON(`${QAPI}/tafsirs/${t.q}/by_ayah/${s}:${a}`);
  const tf=d.tafsir||{},keys=Object.keys(tf.verses||{});
  let range=null;
  if(keys.length>1){const n=keys.map(k=>+k.split(':')[1]).sort((x,y)=>x-y);range=[n[0],n[n.length-1]];}
  return {paras:htmlToParas(tf.text||''),range};
}

function tafsirSheet(g,k){
  if(k){S.taf=k;save();}
  const t=TAFSIRS.find(x=>x.k===S.taf)||TAFSIRS[0];
  const [s,a]=loc(g);
  openSheet(`<div class="tfhead"><button class="ibtn" data-q="tafStep" data-g="${g-1}" aria-label="الآية السابقة" ${g<=0?'disabled':''}>${ic('back')}</button>
      <h2>${esc(refLabel(s,a))}</h2>
      <button class="ibtn flip" data-q="tafStep" data-g="${g+1}" aria-label="الآية التالية" ${g>=TOTAL-1?'disabled':''}>${ic('back')}</button></div>
    <p class="qv">${esc(vtext(s,a))}</p>
    <div class="chips tfchips">${TAFSIRS.map(x=>`<button class="chip" data-q="tafPick" data-g="${g}" data-v="${x.k}" aria-pressed="${x.k===t.k}">${x.n}</button>`).join('')}</div>
    <div id="tfbody" class="tfbody" data-keep><p class="sub">جاري التحميل…</p></div>
    <p class="src">${esc(t.src)}</p>
    <label class="fld">خاطرتي على الآية (تُحفظ في جهازك فقط)<textarea id="tfnote" data-g="${g}" rows="3" placeholder="اكتب ما تدبرته">${esc(S.notes[g]||'')}</textarea></label>
    <div class="grid2"><button class="btn soft" data-q="tafCopy">نسخ التفسير</button><button class="btn" data-act="sheetClose">تم</button></div>`);
  const sh=sheetBody();sh.classList.add('tall');sh.dataset.taf=t.k+':'+g;
  const chip=$('.tfchips [aria-pressed="true"]',sh);if(chip)chip.scrollIntoView({inline:'center',block:'nearest'});
  tafsirText(t,s,a).then(r=>{
    const b=$('#tfbody');if(!b||sheetBody().dataset.taf!==t.k+':'+g)return;
    if(!r.paras.length){b.innerHTML=`<p class="sub">${t.k==='seraj'?'لا توجد في هذه الآية كلمات غريبة مشروحة في هذا الكتاب.':'لا يوجد نص لهذه الآية في هذا التفسير. جرّب تفسيراً آخر.'}</p>`;return;}
    b.innerHTML=(r.range?`<p class="hint">هذا التفسير يشمل الآيات ${ar(r.range[0])} إلى ${ar(r.range[1])}.</p>`:'')+r.paras.map(x=>`<p>${esc(x)}</p>`).join('');
  }).catch(()=>{const b=$('#tfbody');if(b)b.innerHTML='<p class="sub">تعذر التحميل. تأكد من الإنترنت، أو نزّل المصحف كاملاً من «المزيد» ليعمل بدونه.</p>';});
}

/* ============ معنى الكلمة ============ */
const wNorm=t=>String(t).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200C-\u200F\u2060]/g,'').replace(/[إأآٱا]/g,'').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ء/g,'').replace(/[^\u0621-\u064A]/g,'');
function parseGloss(text){
  return String(text).split(/\n+/).map(l=>l.trim()).filter(Boolean).map(l=>{
    const i=l.indexOf(':');
    return i<0?null:{w:l.slice(0,i).trim(),m:l.slice(i+1).trim()};
  }).filter(Boolean);
}
/* مطابقة أرحب لفروق رسم المصحف: التاء المفتوحة (رحمت/رحمة)، الهمزة على الواو، الألف المقصورة آخر الكلمة */
const wLoose=t=>wNorm(String(t).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/ى$/,'ا').replace(/ة/g,'ت').replace(/[ؤئ]/g,'')).replace(/و+/g,'و');
/* يربط كل شرح في السراج بموضع كلماته من الآية */
function matchGloss(glosses,words){
  const forms=[wNorm,wLoose].map(f=>({f,keys:words.map(w=>[f(w.im),f(w.q)])}));
  glosses.forEach(gl=>{
    gl.pos=[];
    for(const {f,keys} of forms){
      const parts=gl.w.split(/\s+/).map(f).filter(Boolean);
      if(!parts.length)continue;
      const joined=parts.join('');
      for(let i=0;i<keys.length;i++){
        for(let len=1;len<=parts.length+1&&i+len<=keys.length;len++){
          const a=keys.slice(i,i+len).map(k=>k[0]).join(''),b=keys.slice(i,i+len).map(k=>k[1]).join('');
          if(a===joined||b===joined){for(let j=i;j<i+len;j++)gl.pos.push(words[j].p);return;}
        }
      }
    }
    const parts=gl.w.split(/\s+/).map(wNorm).filter(Boolean),joined=parts.join(''),keys=forms[0].keys;
    for(let i=0;i<keys.length;i++){if(keys[i].some(k=>k&&parts.length===1&&joined.length>2&&(k.endsWith(joined)||joined.endsWith(k))&&Math.abs(k.length-joined.length)<=2)){gl.pos.push(words[i].p);return;}}
  });
  return glosses;
}
function wordAudioURL(s,a,p){return `https://audio.qurancdn.com/wbw/${p3(s)}_${p3(a)}_${p3(p)}.mp3`;}
const WA=new Audio();
function playWord(s,a,p){
  if(PLAY.on)pausePlay();
  WA.src=wordAudioURL(s,a,p);
  WA.play().catch(()=>toast('تعذر تشغيل صوت الكلمة'));
}
function wordSheet(g,pos){
  const v=R.model&&R.model.find(x=>x.g===g);if(!v)return;
  const w=v.w.find(x=>x.p===pos);if(!w||w.end)return;
  const s=v.s,a=v.a,rules=tjNames(w.tj);
  openSheet(`<div class="wcard" data-keep><div class="wbig">${tjHTML(w.q,w.tj)}</div>
      <button class="btn soft" data-q="wordAudio" data-s="${s}" data-a="${a}" data-p="${pos}">${ic('playf')}استمع للكلمة</button></div>
    <p class="sub center">${esc(refLabel(s,a))} · الكلمة ${ar(pos)}</p>
    <div id="wmean"><p class="sub center">جاري تحميل المعنى…</p></div>
    ${rules.length?`<div class="wrules"><h3>أحكام التجويد في الكلمة</h3>${rules.map(r=>`<p><i class="dot tj-${TJ[r][2]}"></i><b>${TJ[r][0]}</b> ${TJ[r][1]}</p>`).join('')}</div>`:''}
    <div class="grid2"><button class="btn soft" data-q="tafsir" data-g="${g}">التفسير كاملاً</button><button class="btn" data-act="sheetClose">تم</button></div>`);
  sheetBody().dataset.word=g+':'+pos;
  Promise.all([encVerse('arabic_seraj',s,a),encVerse('arabic_mokhtasar',s,a)]).then(([sr,mk])=>{
    const box=$('#wmean');if(!box||sheetBody().dataset.word!==g+':'+pos)return;
    const gl=matchGloss(parseGloss(sr.text),v.w.filter(x=>!x.end));
    const mine=gl.filter(x=>x.pos.includes(pos)),others=gl.filter(x=>!x.pos.includes(pos));
    let h='';
    if(mine.length)h+=`<div class="mean main"><h3>معنى الكلمة</h3>${mine.map(x=>`<p><b>${esc(x.w)}</b>: ${esc(x.m)}</p>`).join('')}<small>السراج في بيان غريب القرآن</small></div>`;
    else h+='<p class="hint">ليس لهذه الكلمة شرح مستقل في «السراج في غريب القرآن»، فهذا معناها ضمن تفسير آيتها.</p>';
    if(mk.text)h+=`<div class="mean"><h3>معنى الآية</h3><p>${esc(mk.text)}</p><small>المختصر في التفسير</small></div>`;
    if(others.length)h+=`<details class="mean"><summary>كلمات أخرى مشروحة في الآية (${ar(others.length)})</summary>${others.map(x=>`<p><b>${esc(x.w)}</b>: ${esc(x.m)}</p>`).join('')}</details>`;
    box.innerHTML=h;
  }).catch(()=>{const box=$('#wmean');if(box)box.innerHTML='<p class="sub center">تعذر تحميل المعنى. تأكد من الإنترنت.</p>';});
}

/* ============ تلاوة الآيات ============ */
const RECITERS=[
  ['Alafasy_128kbps','مشاري العفاسي'],['Husary_128kbps','محمود خليل الحصري'],['Husary_128kbps_Mujawwad','الحصري (مجوّد)'],['Husary_Muallim_128kbps','الحصري (المعلّم)'],
  ['Abdul_Basit_Murattal_192kbps','عبدالباسط (مرتّل)'],['Abdul_Basit_Mujawwad_128kbps','عبدالباسط (مجوّد)'],['Minshawy_Murattal_128kbps','المنشاوي (مرتّل)'],['Minshawy_Mujawwad_192kbps','المنشاوي (مجوّد)'],
  ['Abdurrahmaan_As-Sudais_192kbps','عبدالرحمن السديس'],['Saood_ash-Shuraym_128kbps','سعود الشريم'],['MaherAlMuaiqly128kbps','ماهر المعيقلي'],['Yasser_Ad-Dussary_128kbps','ياسر الدوسري'],
  ['Nasser_Alqatami_128kbps','ناصر القطامي'],['Ghamadi_40kbps','سعد الغامدي'],['Abu_Bakr_Ash-Shaatree_128kbps','أبو بكر الشاطري'],['ahmed_ibn_ali_al_ajamy_128kbps','أحمد العجمي'],
  ['Hani_Rifai_192kbps','هاني الرفاعي'],['Hudhaify_128kbps','علي الحذيفي'],['Muhammad_Ayyoub_128kbps','محمد أيوب'],['Muhammad_Jibreel_128kbps','محمد جبريل'],
  ['Abdullah_Basfar_192kbps','عبدالله بصفر'],['Muhsin_Al_Qasim_192kbps','عبدالمحسن القاسم'],['Abdullaah_3awwaad_Al-Juhaynee_128kbps','عبدالله عواد الجهني'],['Salah_Al_Budair_128kbps','صلاح البدير'],
  ['Abdullah_Matroud_128kbps','عبدالله المطرود'],['Ali_Jaber_64kbps','علي جابر'],['Fares_Abbad_64kbps','فارس عباد'],['Khaalid_Abdullaah_al-Qahtaanee_192kbps','خالد القحطاني'],
  ['Salaah_AbdulRahman_Bukhatir_128kbps','صلاح بو خاطر'],['Ahmed_Neana_128kbps','أحمد نعينع'],['Muhammad_AbdulKareem_128kbps','محمد عبدالكريم'],['khalefa_al_tunaiji_64kbps','خليفة الطنيجي'],
  ['mahmoud_ali_al_banna_32kbps','محمود علي البنا'],['Mohammad_al_Tablaway_128kbps','محمد الطبلاوي'],['Ali_Hajjaj_AlSuesy_128kbps','علي حجاج السويسي'],['Sahl_Yassin_128kbps','سهل ياسين'],
  ['Ibrahim_Akhdar_32kbps','إبراهيم الأخضر'],['Akram_AlAlaqimy_128kbps','أكرم العلاقمي'],['Yaser_Salamah_128kbps','ياسر سلامة'],['aziz_alili_128kbps','عزيز عليلي'],['Ayman_Sowaid_64kbps','أيمن سويد']
];
const reciterName=()=>(RECITERS.find(r=>r[0]===S.ra.f)||RECITERS[0])[1];
const RA=new Audio();RA.preload='auto';
const PLAY={on:false,list:[],i:0,n:0,g:null,bas:false};
const ayURL=(s,a)=>`https://everyayah.com/data/${S.ra.f}/${p3(s)}${p3(a)}.mp3`;
function rangeList(g){
  const [s]=loc(g);
  if(S.ra.range==='one')return [g];
  let end;
  if(S.ra.range==='page')end=pageRange(pageOfG(g))[1];
  else end=gidx(s,Q[s-1][3].length);
  const out=[];for(let k=g;k<=end;k++)out.push(k);
  return out;
}
function playBtn(){const b=$('#reader .rfoot .play');if(b){const playing=PLAY.on&&!RA.paused;b.innerHTML=ic(playing?'pausef':'playf');b.setAttribute('aria-label',playing?'إيقاف مؤقت':'تشغيل التلاوة');}}
function playFrom(g,list){
  try{AU.pause();}catch(e){}
  PLAY.list=list||rangeList(g);PLAY.i=0;PLAY.on=true;startItem();
}
function startItem(){
  const g=PLAY.list[PLAY.i],[s,a]=loc(g);
  PLAY.g=g;PLAY.n=0;PLAY.bas=a===1&&s!==1&&s!==9;
  RA.src=PLAY.bas?ayURL(1,1):ayURL(s,a);
  RA.playbackRate=S.ra.rate||1;
  RA.play().catch(()=>{toast('تعذر تشغيل الصوت. تأكد من الإنترنت');});
  if($('#reader')){
    const p=pageOfG(g);
    if(p!==R.p){R.p=p;R.s=s;S.last=g;save();readerDraw();}
    else{decorate();const el=$(`#mpg .w[data-g="${g}"]`);if(el)el.scrollIntoView({block:'nearest',behavior:'smooth'});}
  }
  playBtn();
  try{
    if('mediaSession' in navigator){
      navigator.mediaSession.metadata=new MediaMetadata({title:refPlainLabel(s,a),artist:reciterName(),album:'وِرْد'});
      navigator.mediaSession.setActionHandler('play',()=>RA.play());
      navigator.mediaSession.setActionHandler('pause',()=>RA.pause());
      navigator.mediaSession.setActionHandler('nexttrack',()=>stepPlay(1));
      navigator.mediaSession.setActionHandler('previoustrack',()=>stepPlay(-1));
    }
  }catch(e){}
}
const refPlainLabel=(s,a)=>`سورة ${sname(s)} · آية ${a}`;
function stepPlay(d){if(!PLAY.on)return;const i=PLAY.i+d;if(i>=0&&i<PLAY.list.length){PLAY.i=i;startItem();}}
function pausePlay(){RA.pause();}
function stopPlay(){PLAY.on=false;PLAY.g=null;RA.pause();RA.removeAttribute('src');if($('#reader')){decorate();playBtn();}}
RA.addEventListener('ended',()=>{
  if(!PLAY.on)return;
  const [s,a]=loc(PLAY.g);
  if(PLAY.bas){PLAY.bas=false;RA.src=ayURL(s,a);RA.playbackRate=S.ra.rate||1;RA.play().catch(()=>{});return;}
  PLAY.n++;
  if(!S.ra.rep||PLAY.n<S.ra.rep){RA.currentTime=0;RA.play().catch(()=>{});return;}
  PLAY.i++;
  if(PLAY.i>=PLAY.list.length){
    if(S.ra.loop){PLAY.i=0;}else{stopPlay();return;}
  }
  startItem();
});
RA.addEventListener('play',playBtn);
RA.addEventListener('pause',playBtn);
RA.addEventListener('error',()=>{if(PLAY.on&&RA.getAttribute('src')){toast('تعذر تحميل صوت هذه الآية، جرّب قارئاً آخر');stopPlay();}});
AU.addEventListener('play',()=>{if(PLAY.on)stopPlay();});

function audioSheet(){
  const chips=(q,list,cur)=>`<div class="chips wrap">${list.map(([v,l])=>`<button class="chip" data-q="${q}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div>`;
  const [g0,g1]=pageRange(R.p),[s]=loc(R.sel!=null?R.sel:g0),n=Q[s-1][3].length;
  openSheet(`<h2>التكرار والسرعة</h2>
    <div class="fld">تكرار كل آية${chips('rep',[[1,'مرة'],[2,'مرتين'],[3,ar(3)],[5,ar(5)],[7,ar(7)],[10,ar(10)],[0,'بلا توقف']],S.ra.rep)}</div>
    <div class="fld">السرعة${chips('rate',[[0.75,'أبطأ'],[1,'عادية'],[1.25,ar('1.25')],[1.5,ar('1.5')],[2,'الضعف']],S.ra.rate)}</div>
    <div class="fld">مدى التلاوة${chips('range',[['one','آية واحدة'],['page','إلى آخر الصفحة'],['surah','إلى آخر السورة']],S.ra.range)}</div>
    <div class="fld">إعادة المقطع عند انتهائه${chips('loop',[[0,'لا'],[1,'نعم']],S.ra.loop)}</div>
    <div class="fld">تكرار مقطع محدد من سورة ${esc(sname(s))}
      <div class="row"><input id="rgFrom" type="number" min="1" max="${n}" inputmode="numeric" placeholder="من آية" aria-label="من آية"><input id="rgTo" type="number" min="1" max="${n}" inputmode="numeric" placeholder="إلى آية" aria-label="إلى آية"><button class="btn" data-q="playRange" data-s="${s}">شغّل</button></div></div>
    <button class="btn soft" data-act="sheetClose">تم</button>`);
}
function reciterSheet(filter){
  const f=wNorm(filter||''),fav=S.ra.fav||[];
  const list=RECITERS.filter(r=>!f||wNorm(r[1]).includes(f)).sort((x,y)=>(fav.includes(y[0])?1:0)-(fav.includes(x[0])?1:0));
  const rows=list.map(([id,n])=>`<div class="li rrow ${id===S.ra.f?'on':''}"><button class="grow" data-q="pickReciter" data-v="${id}"><span class="nm">${esc(n)}</span></button><button class="ibtn" data-q="favReciter" data-v="${id}" aria-label="تفضيل ${esc(n)}" aria-pressed="${fav.includes(id)}">${ic('heart')}</button></div>`).join('');
  if(filter!==undefined&&$('#rlist')){$('#rlist').innerHTML=rows||'<p class="sub center">لا يوجد قارئ بهذا الاسم</p>';return;}
  openSheet(`<h2>القارئ</h2><p class="sub">${ar(RECITERS.length)} قارئاً بتلاوة آية بآية. ومئات القرّاء للسور الكاملة في تبويب «استماع».</p>
    <label class="search">${ic('search')}<input id="rq" type="search" placeholder="ابحث باسم القارئ" autocomplete="off"></label><div class="list" id="rlist">${rows}</div>`);
  sheetBody().classList.add('tall');
}

/* ============ العلامات ============ */
function placeLabel(g){const [s,a]=loc(g);return `${refLabel(s,a)} · صفحة ${ar(pageOfG(g))}`;}
function marksSheet(at){
  const here=at!=null?at:(R.sel!=null?R.sel:pageRange(R.p)[0]);
  const row=(title,g,id)=>`<div class="mrow"><div class="grow"><b>${esc(title)}</b><span class="sub">${g==null?'لم تُحدد بعد':esc(placeLabel(g))}</span></div>
    ${g!=null?`<button class="chip" data-q="goMark" data-g="${g}">انتقل</button>`:''}
    ${id?`<button class="chip on" data-q="setMark" data-id="${id}" data-g="${here}">ضعها هنا</button>`:''}
    ${id&&id!=='hifz'?`<button class="ibtn" data-q="delMark" data-id="${id}" data-g="${here}" aria-label="حذف ${esc(title)}">${ic('close')}</button>`:''}</div>`;
  openSheet(`<h2>العلامات</h2><p class="sub">«ضعها هنا» تضع العلامة عند ${esc(placeLabel(here))}</p>
    <div class="mlist">${row('آخر قراءة',S.last,null)}${S.marks.map(m=>row(m.n,m.g,m.id)).join('')}</div>
    <div class="row"><input id="mkName" type="text" maxlength="30" placeholder="اسم علامة جديدة" aria-label="اسم علامة جديدة"><button class="btn" data-q="addMark" data-g="${here}">أضف</button></div>
    <button class="btn soft" data-act="sheetClose">تم</button>`);
}

/* ============ قائمة الآية ============ */
ayahSheet=function(g){
  const [s,a]=loc(g),bm=S.bm.includes(g);R.sel=g;decorate();
  openSheet(`<h2>${esc(refLabel(s,a))}</h2><p class="qv">${esc(vtext(s,a))}</p>
    <div class="acts">
      <button class="act" data-q="playHere" data-g="${g}">${ic('playf')}<span>استمع من هنا</span></button>
      <button class="act" data-q="playOne" data-g="${g}">${ico('repeat')}<span>كرّر الآية</span></button>
      <button class="act" data-q="tafsir" data-g="${g}">${ico('layers')}<span>التفسير</span></button>
      <button class="act" data-q="marksAt" data-g="${g}">${ico('mark')}<span>علامة هنا</span></button>
      <button class="act" data-act="bmToggle" data-g="${g}">${ic('heart')}<span>${bm?'إزالة من المحفوظة':'حفظ الآية'}</span></button>
      <button class="act" data-act="copyAyah" data-g="${g}">${ic('copy')}<span>نسخ</span></button>
      <button class="act" data-q="shareAyah" data-g="${g}">${ic('share')}<span>مشاركة</span></button>
      <button class="act" data-q="hifzFrom" data-g="${g}">${ico('mic')}<span>سمّع من هنا</span></button>
    </div>
    ${S.kh?`<button class="btn" data-act="markRead" data-g="${g}">قرأت إلى هنا في ختمتي</button>`:'<button class="btn ghost" data-act="goKh">ابدأ ختمة</button>'}`);
};

fmtSheet=function(){
  const chips=(q,list,cur)=>`<div class="chips wrap">${list.map(([v,l])=>`<button class="chip" data-q="${q}" data-v="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div>`;
  openSheet(`<h2>تنسيق القراءة</h2>
    <div class="fld">طريقة العرض${chips('rview',[['page','صفحة المصحف'],['flow','خط كبير متصل']],S.rview)}</div>
    ${S.rview==='flow'?`<label class="fld">حجم الخط<input id="fsr" type="range" min="22" max="56" step="1" value="${S.fs}"></label>`:'<p class="sub">في صفحة المصحف يُضبط حجم الخط تلقائياً على مقاس الشاشة.</p>'}
    <div class="fld">لون الصفحة${chips('rt',[['auto','عادي'],['paper','ورقي'],['night','ليلي']],S.rt)}</div>
    <div class="fld">ألوان التجويد${chips('tjSet',[[1,'ظاهرة'],[0,'مخفية']],S.tj)}</div>
    <button class="btn" data-act="sheetClose">تم</button>`);
};

function legendSheet(){
  const seen=new Set();
  openSheet(`<h2>ألوان التجويد</h2><p class="sub">برواية حفص عن عاصم. الألوان للمساعدة، والأداء يؤخذ بالتلقي عن شيخ متقن.</p>
    <div class="legend">${Object.values(TJ).filter(t=>{if(t[2]==='sl'&&seen.has('sl'))return false;seen.add(t[2]);return true;}).map(t=>`<p><i class="dot tj-${t[2]}"></i><b>${t[2]==='sl'?'وصل / لا يُنطق':t[0]}</b><span>${t[2]==='sl'?'همزة الوصل واللام الشمسية والحروف التي لا تُنطق.':t[1]}</span></p>`).join('')}</div>
    <button class="btn" data-act="sheetClose">تم</button>`);
}
function notesSheet(){
  const ids=Object.keys(S.notes).map(Number).filter(g=>S.notes[g]).sort((a,b)=>a-b);
  openSheet(`<h2>خواطري</h2>${ids.length?`<div class="list">${ids.map(g=>`<button class="li col" data-q="tafsir" data-g="${g}"><b>${esc(refLabel(...loc(g)))}</b><span class="sub">${esc(S.notes[g])}</span></button>`).join('')}</div>`:'<p class="sub">لم تكتب خواطر بعد. افتح تفسير أي آية واكتب ما تدبرته في آخر الصفحة.</p>'}
    <button class="btn" data-act="sheetClose">تم</button>`);
  sheetBody().classList.add('tall');
}

/* ============ تنزيل للعمل بدون إنترنت ============ */
function offlineURLs(){
  const u=[];
  for(let p=1;p<=604;p++)u.push(pageURL(p));
  ['arabic_moyassar','arabic_mokhtasar','arabic_seraj'].forEach(k=>{for(let s=1;s<=114;s++)u.push(`${QENC}/${k}/${s}`);});
  return u;
}
const DL={run:false,done:0,fail:0,total:0};
async function offlineDownload(onStep){
  if(DL.run)return;
  const urls=offlineURLs();Object.assign(DL,{run:true,done:0,fail:0,total:urls.length});
  let cache;try{cache=await caches.open(QDATA);}catch(e){DL.run=false;throw e;}
  let i=0;
  const worker=async()=>{
    while(i<urls.length&&DL.run){
      const url=urls[i++];
      try{
        if(!await cache.match(url)){await fetchPacked(url,cache);if(!await cache.match(url))throw new Error('not stored');}
        DL.done++;
      }catch(e){DL.fail++;}
      if(onStep)onStep();
    }
  };
  await Promise.all([worker(),worker(),worker(),worker()]);
  try{await (await caches.open(QDATA)).add(QFONT_URL);}catch(e){}
  if(DL.run&&!DL.fail){S.offline=Date.now();save();}
  DL.run=false;if(onStep)onStep();
}

/* ============ الأحداث ============ */
document.addEventListener('click',e=>{
  const word=e.target.closest('#mpg .w');
  if(word&&!$('#sheetbd')){
    const g=+word.dataset.g,pos=+word.dataset.p;
    if(S.rmode==='hifz'){if(typeof hifzTap==='function')hifzTap(g,pos);return;}
    if(S.rmode==='fahm'&&!word.classList.contains('end')){R.sel=g;decorate();wordSheet(g,pos);return;}
    if(S.rmode==='tadabbur'){R.sel=g;decorate();tafsirSheet(g);return;}
    ayahSheet(g);return;
  }
  const b=e.target.closest('[data-q]');if(!b)return;
  const d=b.dataset;
  switch(d.q){
  case 'mode':if(S.rmode!==d.v){if(typeof hifzStop==='function')hifzStop(true);if(d.v==='hifz')stopPlay();S.rmode=d.v;save();readerDraw();}break;
  case 'tj':S.tj=S.tj?0:1;save();refreshTools();readerRefresh();break;
  case 'tjSet':S.tj=+d.v;save();fmtSheet();refreshTools();readerRefresh();break;
  case 'rview':S.rview=d.v;save();fmtSheet();readerRefresh();break;
  case 'rt':S.rt=d.v;save();{const r=$('#reader');if(r)r.className=readerClass()+' r29 m-'+S.rmode;}fmtSheet();break;
  case 'legend':legendSheet();break;
  case 'notes':notesSheet();break;
  case 'marks':marksSheet();break;
  case 'marksAt':marksSheet(+d.g);break;
  case 'goMark':{closeSheet();const[s,a]=loc(+d.g);openReader(s,a,true);break;}
  case 'setMark':{const m=S.marks.find(x=>x.id===d.id);if(m){m.g=+d.g;save();decorate();marksSheet(+d.g);toast('وُضعت علامة «'+m.n+'»');}break;}
  case 'delMark':S.marks=S.marks.filter(x=>x.id!==d.id);save();decorate();marksSheet(+d.g);break;
  case 'addMark':{const n=($('#mkName').value||'').trim();if(!n){toast('اكتب اسماً للعلامة');break;}S.marks.push({id:'m'+Date.now().toString(36),n,g:+d.g});save();decorate();marksSheet(+d.g);break;}
  case 'tafsir':tafsirSheet(+d.g);break;
  case 'tafPick':tafsirSheet(+d.g,d.v);break;
  case 'tafStep':{const g=+d.g;if(g>=0&&g<TOTAL){if($('#reader')&&pageOfG(g)!==R.p){R.p=pageOfG(g);R.s=loc(g)[0];readerDraw();}R.sel=g;decorate();tafsirSheet(g);}break;}
  case 'tafCopy':{const t=$('#tfbody'),h=$('#sheetbd h2');if(t&&h)copyText(h.textContent+'\n'+t.innerText+'\n'+($('#sheetbd .src')||{}).textContent);break;}
  case 'wordAudio':playWord(+d.s,+d.a,+d.p);break;
  case 'playHere':closeSheet();playFrom(+d.g);break;
  case 'playOne':{const g=+d.g;closeSheet();if(S.ra.rep===1){S.ra.rep=3;save();toast('تتكرر الآية ٣ مرات، وتغيّرها من «التكرار والسرعة»');}playFrom(g,[g]);break;}
  case 'playToggle':
    if(PLAY.on){if(RA.paused)RA.play().catch(()=>{});else pausePlay();}
    else{const g=R.sel!=null?R.sel:pageRange(R.p)[0];playFrom(g);}
    break;
  case 'audioOpts':audioSheet();break;
  case 'rep':S.ra.rep=+d.v;save();audioSheet();break;
  case 'rate':S.ra.rate=+d.v;save();RA.playbackRate=S.ra.rate;audioSheet();break;
  case 'range':S.ra.range=d.v;save();if(PLAY.on){PLAY.list=rangeList(PLAY.g);PLAY.i=0;}audioSheet();break;
  case 'loop':S.ra.loop=+d.v;save();audioSheet();break;
  case 'playRange':{
    const s=+d.s,n=Q[s-1][3].length,f=parseInt($('#rgFrom').value,10),t=parseInt($('#rgTo').value,10);
    if(!(f>=1&&t>=f&&t<=n)){toast('اكتب رقم البداية والنهاية من ١ إلى '+ar(n));break;}
    const list=[];for(let a=f;a<=t;a++)list.push(gidx(s,a));
    S.ra.loop=1;save();closeSheet();playFrom(list[0],list);break;}
  case 'reciters':reciterSheet();break;
  case 'pickReciter':{S.ra.f=d.v;save();closeSheet();const c=$('#reader .rchip span');if(c)c.textContent=reciterName();if(PLAY.on){const n=PLAY.i;startItem();PLAY.i=n;}break;}
  case 'favReciter':{S.ra.fav=S.ra.fav||[];const i=S.ra.fav.indexOf(d.v);if(i>=0)S.ra.fav.splice(i,1);else S.ra.fav.push(d.v);save();reciterSheet(($('#rq')||{}).value||'');break;}
  case 'shareAyah':{const[s,a]=loc(+d.g),t=`${vtext(s,a)}\n[${refLabel(s,a)}]`;closeSheet();if(navigator.share)navigator.share({text:t}).catch(()=>{});else copyText(t);break;}
  case 'hifzFrom':{const g=+d.g;closeSheet();stopPlay();S.rmode='hifz';save();R.hzStart=g;readerDraw();break;}
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='rq')reciterSheet(e.target.value);
  else if(e.target.id==='tfnote'){const g=+e.target.dataset.g,v=e.target.value.trim();if(v)S.notes[g]=e.target.value;else delete S.notes[g];save();}
  else if(e.target.id==='fsr'&&S.rview==='flow'){const r=$('#reader');if(r)r.style.setProperty('--fs',S.fs);}
});
/* إغلاق القارئ من أي زر يوقف الصوت والمايك */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="readerClose"],[data-act="goKh"]');if(b&&$('#reader')){if(typeof hifzStop==='function')hifzStop(true);stopPlay();R.tok++;}},true);

let fitT=0;
window.addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(fitPage,120);});
try{document.fonts.ready.then(fitPage);document.fonts.addEventListener('loadingdone',()=>fitPage());}catch(e){}
