/* وِرْد ٢٩ — المظهر والشعار، الرئيسية، التبويبات، «المزيد»، البحث، الاختصارات. */
'use strict';

/* ============ المظهر ============ */
SKINS.unshift(['sakina','سكينة','#17634A','#57C9A0','#8C5F12','#E0B45A',['#F3F7F4','#FFFFFF','#E8F0EB','#D6E4DB','#10231B','#4A6558'],'#05231A',['#0C1512','#131F1B','#1B2B25','#283F36','#E8F1EC','#A0BAAD']]);
function migrate29(){
  if(S.v29)return;
  S.v29=1;S.skin='sakina';S.tone='auto';
  if(S.bg==='aurora'||S.bg==='pattern')S.bg='none';
  save();
}
migrate29();

LOGO=function(){
  return `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true">
  <rect width="100" height="100" rx="24" fill="#0F4A37"/>
  <g fill="#E2B44E"><rect x="43" y="14" width="14" height="14" rx="1"/><rect x="43" y="14" width="14" height="14" rx="1" transform="rotate(45 50 21)"/></g>
  <path d="M50 41C42 33.5 29 31.5 16 35V71C29 67.5 42 69.5 50 77Z" fill="#F7F1DF"/>
  <path d="M50 41C58 33.5 71 31.5 84 35V71C71 67.5 58 69.5 50 77Z" fill="#F7F1DF"/>
  <path d="M50 41V77" stroke="#0F4A37" stroke-width="2.4"/>
  <path d="M23 45c7-1.3 14-.3 20 2.9M23 53.500c7-1.3 14-.3 20 2.9M23 62c7-1.3 14-.3 20 2.9M77 45c-7-1.3-14-.3-20 2.9M77 53.500c-7-1.3-14-.3-20 2.9M77 62c-7-1.3-14-.3-20 2.9" stroke="#0F4A37" stroke-opacity=".4" stroke-width="2.200" stroke-linecap="round" fill="none"/>
  <path d="M45.500 73.500h9V92L50 87.800 45.500 92Z" fill="#E2B44E"/></svg>`;
};

/* ============ أربعة تبويبات ============ */
TABS.splice(0,TABS.length,['home','الرئيسية','home'],['mushaf','المصحف','book'],['qisas','القصص','film'],['more','المزيد','grid']);
$('#tabs').innerHTML='';

/* ============ الرئيسية ============ */
function lastPlace(){const g=S.last!=null&&S.last<TOTAL?S.last:0;const [s,a]=loc(g);return {g,s,a,p:pageOfG(g),fresh:S.last==null};}
function contCard(){
  if(!Q)return `<section class="cont"><div class="grow"><h2>المصحف</h2><p class="sub">جاري التحميل…</p></div></section>`;
  const l=lastPlace();
  return `<section class="cont">
    <div><h2>${l.fresh?'ابدأ من سورة الفاتحة':'تابع من سورة '+esc(sname(l.s))}</h2><p>صفحة ${ar(l.p)} · آية ${ar(l.a)}</p></div>
    <div class="cacts"><button class="btn" data-act="openS" data-s="${l.s}" data-a="${l.a}">${ic('book')}اقرأ</button>
    <button class="btn alt" data-z="hifz">${ico('mic')}سمّع حفظك</button></div></section>`;
}
function factCard(){
  const i=U.fact==null?factOfDay():U.fact,f=FACTS[i];
  return `<section class="fact"><div class="fhead"><h2>هل تعلم؟</h2><button class="chip" data-z="nextFact">معلومة أخرى</button></div>
    <p>${esc(f[1])}</p><div class="ffoot"><span>${esc(f[2])}</span>${f[3]?`<button class="chip" data-act="openS" data-s="${f[3].s}" data-a="${f[3].a}">افتح الآية</button>`:''}</div></section>`;
}
const QUICK=[['azkar','الأذكار','heart'],['prayer','الصلاة','moon'],['du','الأدعية','beads'],['listen','استماع','play'],['hadith','الأحاديث','scroll']];
homeView=function(){
  const st=status(),h=hijriParts(),hr=new Date().getHours();
  const ram=(()=>{const r=ramState();return r&&(r.on||r.i<=30)?ramHero():'';})();
  return `<header class="hd29"><div class="brand"><span class="lgbox">${LOGO()}</span><b>وِرْد</b></div>
      <button class="ibtn" data-z="search" aria-label="بحث">${ic('search')}</button><button class="ibtn" data-act="settings" aria-label="الإعدادات">${ic('gear')}</button></header>
  <div class="stack home29">
    <div class="greet"><h1>${hr<12?'صباح الخير':'مساء الخير'}</h1><p>${esc(h.text)}</p></div>
    ${st?`<button class="pstrip" data-act="tab" data-v="prayer"><i style="--pc:${PALETTE[st.phase][0]}">${ic(st.next[0]==='maghrib'||st.next[0]==='isha'||st.next[0]==='fajr'?'moon':'sun')}</i><span class="grow"><b>${pname(st.next[0])} ${fmtT(st.next[1])}</b><small id="cd"></small></span><span class="city">${esc(cityObj().name)}</span></button>`:''}
    ${contCard()}
    ${ram}
    ${khCardHome()}
    <nav class="quick" aria-label="اختصارات">${QUICK.map(([k,n,i])=>`<button data-act="qa" data-v="${k}">${ic(i)}<span>${n}</span></button>`).join('')}</nav>
    ${factCard()}
    ${Q?vodCard():''}
  </div>`;
};

/* قبل بدء ختمة: دعوة واضحة بدل حلقة تقدّم فارغة */
const khCardBase=khCardHome;
khCardHome=function(){
  if(S.kh)return khCardBase();
  return `<div class="card khnew"><i>${ico('layers')}</i><div class="grow"><h2>ابدأ ختمة</h2><p class="sub">اختر المدة، ويُحسب لك وِرْد كل يوم.</p></div><button class="btn" data-act="goKh">ابدأ</button></div>`;
};

/* ============ المصحف ============ */
const mushafBase=mushafView;
mushafView=function(){
  const h=mushafBase();
  if(!Q||U.q)return h;
  const l=lastPlace();
  const row=`<button class="resume" data-act="openS" data-s="${l.s}" data-a="${l.a}">${ic('book')}<span class="grow"><b>${l.fresh?'ابدأ القراءة':'تابع القراءة'}</b><small>سورة ${esc(sname(l.s))} · صفحة ${ar(l.p)}</small></span>${ico('chev')}</button>`;
  return h.replace('</header>','</header>'+row);
};
surahRows=function(filter=''){
  const f=norm(filter),lf=filter.toLowerCase().trim();
  return Q.map((s,i)=>[i,s]).filter(([i,s])=>(!f&&!lf)||(f&&norm(s[0]).includes(f))||(lf&&s[1].toLowerCase().includes(lf))||String(i+1)===lf)
    .map(([i,s])=>`<button class="sr sr29" data-act="openS" data-s="${i+1}" data-a="1"><span class="num">${ar(i+1)}</span><span class="grow"><span class="nm">${esc(s[0])}</span><small>${s[2]?'مكية':'مدنية'} · ${ar(s[3].length)} آية</small></span><span class="pg">ص ${ar(pageOfG(gidx(i+1,1)))}</span></button>`).join('')||'<p class="sub center">لا توجد سورة بهذا الاسم</p>';
};
marksView=function(){
  const li=(g,title,sub)=>{const[s,a]=loc(g);return `<button class="li col" data-act="openS" data-s="${s}" data-a="${a}"><b>${esc(title)}</b><span class="sub">${esc(sub)}</span></button>`;};
  const marks=[];
  if(S.last!=null)marks.push(li(S.last,'آخر قراءة',`${refLabel(...loc(S.last))} · صفحة ${ar(pageOfG(S.last))}`));
  S.marks.forEach(m=>{if(m.g!=null)marks.push(li(m.g,m.n,`${refLabel(...loc(m.g))} · صفحة ${ar(pageOfG(m.g))}`));});
  const saved=S.bm.map(g=>{const[s,a]=loc(g);return `<button class="li col" data-act="openS" data-s="${s}" data-a="${a}"><span class="snip">${esc(vtext(s,a))}</span><span class="sub">${esc(refLabel(s,a))}</span></button>`;});
  if(!marks.length&&!saved.length)return `<div class="empty">${star()}<b>لا علامات بعد</b><span>من داخل المصحف اضغط زر العلامة أعلى الصفحة، أو اضغط على أي آية.</span></div>`;
  return `${marks.length?`<h3 class="grp">علاماتي</h3><div class="list">${marks.join('')}</div>`:''}${saved.length?`<h3 class="grp">آيات محفوظة</h3><div class="list">${saved.join('')}</div>`:''}`;
};

/* ============ المزيد ============ */
const HUB=[
 ['العبادة',[['prayer','الصلاة والقبلة','مواقيت اليوم واتجاه القبلة','moon'],['azkar','الأذكار والأدعية','الصباح والمساء والتسبيح','heart'],['hadith','الأحاديث','صحيح البخاري ومسلم','scroll'],['khatma','ختمتي','وِرْد يومي ومتابعة','book']]],
 ['المعرفة',[['facts','هل تعلم؟','معلومات موثقة بمصادرها','bulb'],['names','أسماء الله الحسنى','تسعة وتسعون اسماً بمعانيها','names'],['cal','التقويم والمناسبات','التاريخ الهجري وأقرب المناسبات','cal'],['aware','توعية وقصص','بطاقات قصيرة','play'],['quiz','تحدي المعلومات','أسئلة جديدة في كل جولة','tick']]],
 ['رمضان والمال',[['ram','رمضان','العدّاد وأجواء الشهر','night'],['fast','دليل الصيام','النوافل وأقرب موعد لها','sunrise'],['zakat','حاسبة الزكاة','احسب زكاة مالك','calc']]],
 ['التطبيق',[['offline','العمل بدون إنترنت','نزّل المصحف والتفاسير','down'],['stats','إحصائياتي','الصلاة والقراءة والتسميع','chart'],['keys','اختصارات وطريقة الاستخدام','أسرع طريقة لكل شيء','info'],['sources','المصادر','من أين جاءت النصوص والأصوات','layers'],['share','شارك التطبيق','أرسله لمن تحب','share'],['set','الإعدادات','الألوان والمدينة والتنبيهات','gear']]]
];
const moreBase=moreView;
const subHead=t=>`<header class="subhd"><button class="ibtn" data-act="moreBack" aria-label="رجوع">${ic('back')}</button><h1>${t}</h1></header>`;
moreView=function(){
  if(U.more==='facts')return subHead('هل تعلم؟')+Object.entries(FACT_CATS).map(([c,n])=>`<h3 class="grp">${n}</h3><div class="stack">${FACTS.filter(f=>f[0]===c).map(f=>`<article class="fact"><p>${esc(f[1])}</p><div class="ffoot"><span>${esc(f[2])}</span>${f[3]?`<button class="chip" data-act="openS" data-s="${f[3].s}" data-a="${f[3].a}">افتح الآية</button>`:''}</div></article>`).join('')}</div>`).join('');
  if(U.more==='offline')return subHead('العمل بدون إنترنت')+offlineView();
  if(U.more==='sources')return subHead('المصادر')+sourcesView();
  if(U.more)return moreBase();
  return `<header class="hd"><h1>المزيد</h1><button class="ibtn" data-z="search" aria-label="بحث">${ic('search')}</button></header>
    ${HUB.map(([g,items])=>`<h3 class="grp">${g}</h3><div class="list hub">${items.map(([k,n,s,i])=>`<button class="li" ${['prayer','azkar','hadith','khatma','facts','offline','keys','sources'].includes(k)?`data-z="go"`:`data-act="moreGo"`} data-v="${k}"><i>${ico(i)}</i><span class="grow"><b>${n}</b><small>${s}</small></span>${ico('chev')}</button>`).join('')}</div>`).join('')}`;
};
function offlineView(){
  const pct=DL.total?Math.round((DL.done+DL.fail)/DL.total*100):0;
  const status=DL.run?`<div class="bar"><i style="width:${pct}%"></i></div><p class="sub">${ar(DL.done)} من ${ar(DL.total)}${DL.fail?` · تعذر ${ar(DL.fail)}`:''}. أبقِ التطبيق مفتوحاً.</p>`
    :DL.total&&DL.fail?`<p class="hint">نزل ${ar(DL.done)} وتعذر ${ar(DL.fail)}. اضغط مرة أخرى لإكمال الباقي.</p>`
    :S.offline?`<p class="hint">نزل المصحف كاملاً في هذا الجهاز.</p>`:'';
  return `<div class="card stack"><p>ينزّل الصفحات الـ${ar(604)} بألوان التجويد، والتفسير الميسر، والمختصر، وغريب القرآن، لتعمل بلا إنترنت. الحجم التقريبي ${ar(20)} ميجابايت، والأفضل على شبكة Wi‑Fi.</p>
    ${status}<button class="btn" data-z="download" ${DL.run?'disabled':''}>${ico('down')}${DL.run?'جاري التنزيل…':S.offline?'تحقّق وأكمل':'نزّل الآن'}</button>
    <p class="sub">الصوت والتعرف على الكلام وبقية التفاسير تحتاج إنترنت.</p></div>`;
}
function sourcesView(){
  const items=[
    ['نص المصحف وتوزيع الأسطر وألوان التجويد','Quran.com — مؤسسة القرآن (Quran Foundation). رواية حفص عن عاصم، مصحف المدينة ذو الخمسة عشر سطراً.'],
    ['خط المصحف','خط حفص العثماني، من مجمع الملك فهد لطباعة المصحف الشريف.'],
    ['التفسير الميسر، المختصر، السراج في غريب القرآن','QuranEnc.com — موسوعة القرآن الكريم. تُعرض النصوص كما نشرها المصدر دون تعديل. الإصدارات وقت إعداد هذه النسخة: الميسر 1.0.1، المختصر 1.0.0، السراج 1.0.1.'],
    ['السعدي وابن كثير والطبري والبغوي والقرطبي والوسيط','Quran.com'],
    ['تلاوة الآيات','everyayah.com'],['تلاوة السور الكاملة','mp3quran.net'],['نطق الكلمة المفردة','Quran.com'],
    ['الأحاديث','صحيح البخاري وصحيح مسلم'],
    ['التعرف على صوتك في التسميع','خدمة المتصفح نفسه. يتابع الكلمات، ولا يغني عن التلقي من معلّم.']
  ];
  return `<div class="list">${items.map(([t,d])=>`<div class="li col"><b>${t}</b><span class="sub">${d}</span></div>`).join('')}</div>
  <p class="hint">إن لاحظت خطأً في نص أو تفسير فراجعه في مصدره، وأبلغ من نشر التطبيق.</p>`;
}
const statsBase=statsView;
statsView=function(){
  const log=S.hzLog||[];
  return statsBase()+`<div class="card stack" style="margin-top:14px"><h2>التسميع</h2>${log.length?log.slice(0,8).map(x=>`<div class="row between"><span>صفحة ${ar(x.p)}<span class="sub"> · ${esc(x.d)}</span></span><b>${ar(x.pct)}٪</b></div>`).join(''):'<p class="sub">لا توجد جلسات بعد. افتح أي صفحة واختر «الحفظ».</p>'}</div>`;
};

/* زر رجوع للصفحات التي لم تعد تبويبات */
const renderBase=render;
render=function(keepScroll,anim){
  renderBase(keepScroll,anim);
  if(['prayer','azkar','hadith','aware'].includes(U.tab)){
    const hd=$('#main .hd');
    if(hd&&!hd.querySelector('.back29')){hd.insertAdjacentHTML('afterbegin',`<button class="ibtn back29" data-act="tab" data-v="home" aria-label="رجوع للرئيسية">${ic('back')}</button>`);}
  }
};

/* ============ البحث ============ */
const toWest=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const FIND=[['المصحف','mushaf','قران قرآن سور'],['التسميع والحفظ','hifz','حفظ تسميع مايك صوت'],['الصلاة','prayer','مواقيت قبلة اذان'],['الأذكار','azkar','صباح مساء تسبيح ذكر'],['الأدعية','du','دعاء'],['الأحاديث','hadith','حديث بخاري مسلم'],['القصص','qisas','قصة فيديو'],['ختمتي','khatma','ختمة ورد'],['هل تعلم؟','facts','معلومات ثقافة'],['التقويم','cal','هجري مناسبات'],['الزكاة','zakat','زكاة حاسبة'],['أسماء الله الحسنى','names','اسماء'],['العمل بدون إنترنت','offline','تنزيل تحميل'],['الإعدادات','set','الوان مدينة خط']];
function searchHTML(raw){
  const q=toWest(raw).trim();
  if(!q){return `<div class="chips wrap">${FIND.slice(0,8).map(([n,k])=>`<button class="chip" data-z="go" data-v="${k}">${n}</button>`).join('')}</div><p class="sub">اكتب اسم سورة، أو «البقرة 255»، أو «2:255»، أو «صفحة 50»، أو «جزء 30»، أو كلمات من آية.</p>`;}
  if(!Q)return '<p class="sub">جاري تحميل المصحف…</p>';
  const rows=[];const row=(attrs,t,s)=>rows.push(`<button class="li col" ${attrs}><b>${esc(t)}</b><span class="sub">${esc(s)}</span></button>`);
  let m;
  if((m=q.match(/^(?:صفحة|ص)\s*(\d+)$/))||/^\d+$/.test(q)){
    const n=+(m?m[1]:q);
    if(n>=1&&n<=604){const g=PGS[n-1],[s,a]=loc(g);row(`data-act="openS" data-s="${s}" data-a="${a}"`,'صفحة '+ar(n),'تبدأ بـ '+refLabel(s,a));}
  }
  if((m=q.match(/^(?:الجزء|جزء)\s*(\d+)$/))){const n=+m[1];if(n>=1&&n<=30)row(`data-act="openG" data-g="${JUZ[n-1]}"`,'الجزء '+ar(n),refLabel(...loc(JUZ[n-1])));}
  const ref=q.match(/^(.*?)\s*[:\s]\s*(\d+)$/);
  if(ref&&ref[1]){
    const nm=norm(ref[1].replace(/^سورة\s+/,''));const a=+ref[2];
    Q.forEach((s,i)=>{if((String(i+1)===ref[1].trim()||(nm.length>1&&norm(s[0])===nm))&&a>=1&&a<=s[3].length)row(`data-act="openS" data-s="${i+1}" data-a="${a}"`,refLabel(i+1,a),vtext(i+1,a).slice(0,90));});
  }
  const nm=norm(q.replace(/^سورة\s+/,''));
  if(nm.length>1)Q.forEach((s,i)=>{if(norm(s[0]).includes(nm))row(`data-act="openS" data-s="${i+1}" data-a="1"`,'سورة '+s[0],ar(s[3].length)+' آية');});
  FIND.forEach(([n,k,w])=>{if(q.length>1&&(n.includes(q)||w.includes(q)))row(`data-z="go" data-v="${k}"`,n,'انتقال');});
  const verses=norm(q).length>=3?verseResults(q):'';
  return (rows.length?`<div class="list">${rows.join('')}</div>`:'')+verses||'<p class="sub center">لا توجد نتائج</p>';
}
function searchSheet(){
  openSheet(`<h2>بحث</h2><label class="search">${ic('search')}<input id="zq" type="search" placeholder="سورة، آية، صفحة…" autocomplete="off"></label><div id="zres29">${searchHTML('')}</div>`);
  sheetBody().classList.add('tall');setTimeout(()=>{const i=$('#zq');if(i)i.focus();},60);
}
function keysSheet(){
  const row=(k,t)=>`<p class="kr"><kbd>${k}</kbd><span>${t}</span></p>`;
  openSheet(`<h2>طريقة الاستخدام</h2>
  <div class="keys"><h3>في المصحف</h3>
    ${row('سحب','قلّب الصفحة')}${row('ضغط آية','في «التلاوة»: استماع وتفسير وعلامة ونسخ')}${row('ضغط كلمة','في «الفهم»: معناها ونطقها وتجويدها')}${row('ضغط آية','في «التدبر»: التفاسير وخاطرتك')}${row('ضغط موضع','في «الحفظ»: ابدأ التسميع من هنا')}
    <h3>بلوحة المفاتيح</h3>
    ${row('←  →','الصفحة التالية والسابقة')}${row('مسافة','تشغيل التلاوة أو إيقافها')}${row('1 – 4','التلاوة، الحفظ، الفهم، التدبر')}${row('T','ألوان التجويد')}${row('M','العلامات')}${row('/','البحث')}${row('Esc','رجوع')}
    <h3>من أيقونة التطبيق</h3><p class="sub">بعد تثبيته على الشاشة، اضغط مطولاً على الأيقونة للوصول السريع (على الأجهزة التي تدعم ذلك).</p></div>
  <button class="btn" data-act="sheetClose">تم</button>`);
  sheetBody().classList.add('tall');
}
function goTo(v){
  closeSheet();
  if(v!=='hifz'&&$('#reader'))closeReader();
  if(v==='hifz'){S.rmode='hifz';save();const l=lastPlace();openReader(l.s,l.a);return;}
  if(v==='facts'||v==='offline'||v==='sources'||v==='cal'||v==='zakat'||v==='names'){U.tab='more';U.more=v;U.calOff=0;render();return;}
  if(v==='keys'){keysSheet();return;}
  if(v==='set'){settingsSheet();return;}
  if(v==='khatma'){U.tab='mushaf';U.mush='kh';}
  else if(v==='du'){U.tab='azkar';U.azk='du';U.duaCat=null;}
  else U.tab=v;
  render();
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-z]');
  if(!b){
    /* نتيجة بحث تفتح المصحف: نغلق ورقة البحث */
    if(e.target.closest('#zres29 [data-act]'))closeSheet();
    return;
  }
  switch(b.dataset.z){
  case 'search':searchSheet();break;
  case 'go':goTo(b.dataset.v);break;
  case 'hifz':{if(!Q){toast('جاري تحميل المصحف');break;}goTo('hifz');break;}
  case 'nextFact':{const i=U.fact==null?factOfDay():U.fact;U.fact=(i+1)%FACTS.length;render(true);break;}
  case 'download':{
    let t=0;
    offlineDownload(()=>{const now=Date.now();if(DL.run&&now-t<400)return;t=now;if(U.tab==='more'&&U.more==='offline')render(true);})
      .catch(()=>toast('هذا المتصفح لا يسمح بالحفظ للعمل بدون إنترنت'));
    render(true);break;}
  }
});
/* «تحدي المعلومات» أسفل صفحة التوعية: ننزل إليه مباشرة */
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-v="quiz"][data-act="moreGo"],[data-act="storyGo"][data-go="quiz"]'))return;
  setTimeout(()=>{const h=$$('#main h2.gh').find(x=>x.textContent.includes('ومسابقة'));if(h)h.scrollIntoView({block:'start',behavior:'smooth'});},350);
});
document.addEventListener('input',e=>{if(e.target.id==='zq'){const r=$('#zres29');if(r){r.innerHTML=searchHTML(e.target.value);fixDigits(r);}}});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-act="wipeYes"]'))setTimeout(()=>{S.marks=undefined;qState();S.hzLevel='normal';S.hzLog=[];migrate29();applyLook();render();},0);
},true);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='/'){e.preventDefault();if(!$('#sheetbd'))searchSheet();return;}
  if(!$('#reader')||$('#sheetbd')||$('#alarm'))return;
  const k=e.code;
  if(k==='Space'){e.preventDefault();const b=$('#reader .rfoot .play');if(b&&S.rmode!=='hifz')b.click();else{const m=$('#reader .micbtn');if(m)m.click();}}
  else if(/^Digit[1-4]$/.test(k)){const b=$$('#reader .rmodes button')[+k.slice(5)-1];if(b)b.click();}
  else if(k==='KeyT'){S.tj=S.tj?0:1;save();refreshTools();readerRefresh();}
  else if(k==='KeyM')marksSheet();
});

/* ============ الإقلاع ============ */
applyLook();render();
loadQ().then(()=>{
  const go=new URLSearchParams(location.search).get('go');
  if(go&&['mushaf','hifz','azkar','qisas','prayer'].includes(go)){history.replaceState(null,'',location.pathname);goTo(go);}
}).catch(()=>{});
