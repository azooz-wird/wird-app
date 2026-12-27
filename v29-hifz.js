/* وِرْد ٢٩ — مساعد الحفظ بالصوت.
   الصفحة فارغة، وكل كلمة تظهر حين تُقرأ. عند الخطأ تُكتب الكلمة الصحيحة بالأحمر.
   التعرف على الكلام من المتصفح نفسه؛ يتابع الكلمات ولا يقيّم التجويد. */
'use strict';

const hzNorm=s=>String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200C-\u200F\u2060]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ء/g,'').replace(/[^\u0621-\u064A]/g,'');
const hzSkel=s=>s.replace(/ا/g,'');
const LETTER={'ا':'الف','ل':'لام','م':'ميم','ر':'را','ك':'كاف','ه':'ها','ي':'يا','ع':'عين','ص':'صاد','ط':'طا','س':'سين','ح':'حا','ق':'قاف','ن':'نون'};
const MUQ=new Set(['الم','المص','الر','المر','كهيعص','طه','طسم','طس','يس','ص','حم','عسق','ق','ن']);
const HZ_EXTRA=new Set(['اه','ام','هم','يعني','ايه','طيب','اعوذ','الشيطن','الرجيم','صدق','العظيم','امين'].map(x=>hzSkel(hzNorm(x))));
const HZ_STRICT={strict:.86,normal:.74,easy:.62};

function hzLev(a,b){
  const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){
    const cur=[i];
    for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[n];
}
/* هل ما سُمع (tok) هو الكلمة المطلوبة (key)؟ */
function hzSame(tok,key,thr){
  if(!tok||!key)return false;
  if(tok===key)return true;
  const a=hzSkel(tok),b=hzSkel(key);
  if(a===b)return a.length>0||tok===key;
  const L=Math.max(a.length,b.length);
  return Math.min(a.length,b.length)>=3&&L>=4&&1-hzLev(a,b)/L>=thr;
}
/* المحرّك: لا يعرف شيئاً عن الشاشة، ليمكن اختباره وحده */
function hzEngine(targets,level){
  return {
    T:targets,ptr:0,state:new Array(targets.length).fill(''),heard:new Array(targets.length).fill(''),
    wrongRun:0,carry:null,thr:HZ_STRICT[level]||HZ_STRICT.normal,
    clone(){const c=hzEngine(this.T,'normal');c.ptr=this.ptr;c.state=this.state.slice();c.heard=this.heard.slice();c.wrongRun=this.wrongRun;c.thr=this.thr;c.carry=this.carry;return c;},
    hit(tok,i){const t=this.T[i];return !!t&&(hzSame(tok,t.key,this.thr)||(t.alt&&hzSame(tok,t.alt,this.thr)));},
    mark(i,st,heard){this.state[i]=st;if(heard!==undefined)this.heard[i]=heard;},
    ok(i){this.mark(i,'ok');this.wrongRun=0;this.ptr=i+1;},
    get done(){return this.ptr>=this.T.length;},
    /* preview=true: نتيجة مؤقتة، تُظهر الصحيح فقط ولا تحكم بخطأ */
    feed(tokens,preview){
      const toks=tokens.map(hzNorm).filter(Boolean);
      /* بداية كلمة وصلت وحدها في الدفعة السابقة (مثل «يا» من «يا أيها») */
      const held=this.carry;
      if(held&&toks.length){
        this.carry=null;
        if(held.i===this.ptr){if(this.hit(held.t+toks[0],this.ptr))toks[0]=held.t+toks[0];else toks.unshift(held.t);}
      }
      for(let k=0;k<toks.length;k++){
        const i=this.ptr,t=toks[k];
        if(i>=this.T.length)break;
        if(this.hit(t,i)){this.ok(i);continue;}
        /* الحروف المقطعة تُنطق على عدة كلمات: ألف لام ميم */
        const alt=this.T[i].alt;
        if(alt){
          let j=k,acc=t;
          while(j+1<toks.length&&acc.length<alt.length){j++;acc+=toks[j];if(this.hit(acc,i))break;}
          if(this.hit(acc,i)){this.ok(i);k=j;continue;}
          if(alt.startsWith(acc)&&j===toks.length-1)break;
        }
        /* كلمة واحدة سُمعت كلمتين، أو كلمتان سُمعتا واحدة */
        if(k+1<toks.length&&this.hit(t+toks[k+1],i)){this.ok(i);k++;continue;}
        if(i+1<this.T.length&&t.length>=4&&hzSame(t,this.T[i].key+this.T[i+1].key,this.thr)){this.ok(i);this.ok(i+1);continue;}
        if(preview)continue;
        if(k===toks.length-1&&t.length>=2&&this.T[i].key.startsWith(t)){this.carry={t,i};break;}
        /* صحّح كلمة أخطأ فيها */
        if(i>0&&this.state[i-1]==='wrong'&&this.hit(t,i-1)){this.mark(i-1,'fixed');this.wrongRun=0;continue;}
        /* تخطّى كلمة: نتأكد بالكلمة التالية إن وُجدت */
        const nextOK=k+1>=toks.length||this.hit(toks[k+1],i+2);
        if(i+1<this.T.length&&this.hit(t,i+1)&&nextOK){this.mark(i,'skip');this.ok(i+1);continue;}
        if(i+3<this.T.length&&k+1<toks.length&&this.hit(t,i+2)&&this.hit(toks[k+1],i+3)){this.mark(i,'skip');this.mark(i+1,'skip');this.ok(i+2);continue;}
        /* أعاد كلمات سبقت (يعيد من أول الجملة) */
        let back=false;for(let d=1;d<=8&&i-d>=0;d++)if(this.hit(t,i-d)){back=true;break;}
        if(back)continue;
        if(HZ_EXTRA.has(hzSkel(t)))continue;
        /* قال غيرها ثم صححها فوراً: تُقبل وتُعلَّم أنها مصحّحة */
        if(k+1<toks.length&&this.hit(toks[k+1],i)){if(t.length>=3){this.ok(i);this.mark(i,'fixed',t);k++;}continue;}
        /* خطأ: تُكتب الصحيحة. بعد خطأين متتاليين لا نتقدم حتى نسمع ما يطابق، كي لا يجري المؤشر مع الضجيج */
        if(this.wrongRun>=2)continue;
        this.mark(i,'wrong',t);this.wrongRun++;this.ptr=i+1;
      }
      return this;
    },
    score(){const c={ok:0,wrong:0,skip:0,fixed:0,hint:0};this.state.forEach(s=>{if(s)c[s]++;});return c;}
  };
}

/* ============ الواجهة ============ */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const HZ={on:false,rec:null,eng:null,page:0,words:[],peek:false,msg:'',heard:'',last:'',auto:true};
if(!S.hzLevel)S.hzLevel='normal';
if(!S.hzLog)S.hzLog=[];

function hzTargets(){
  const out=[];
  (R.model||[]).forEach(v=>v.w.forEach(w=>{
    if(w.end)return;
    const key=hzNorm(w.im||w.q);if(!key)return;
    const bare=hzNorm(w.q);
    let alt=null;
    if(w.p===1&&MUQ.has(bare)&&(v.a===1||(v.s===42&&v.a===2)))alt=bare.split('').map(c=>LETTER[c]||c).join('');
    out.push({key,alt,g:v.g,p:w.p,q:w.q});
  }));
  return out;
}
function hzReset(from){
  HZ.words=hzTargets();HZ.page=R.p;HZ.eng=hzEngine(HZ.words,S.hzLevel);
  if(from>0)HZ.eng.ptr=from;
  HZ.peek=false;HZ.heard='';HZ.last='';
}
function hifzTools(){
  if(!SR)return `<span class="rhint">التسميع بالصوت غير مدعوم في هذا المتصفح. افتح التطبيق في Chrome أو Safari، أو اكشف الكلمات بيدك.</span>
    <button class="chip" data-h="hint">اكشف كلمة</button><button class="chip" data-h="ayah">اكشف آية</button><button class="chip" data-h="reset">أعد</button>`;
  return `<button class="micbtn ${HZ.on?'on':''}" data-h="mic">${ico(HZ.on?'stop':'mic')}<span>${HZ.on?'إيقاف':'ابدأ التسميع'}</span></button>
    <button class="chip" data-h="hint">تلميح</button>
    <button class="chip" data-h="peek" aria-pressed="${HZ.peek}">${HZ.peek?'أخفِ':'أظهر'}</button>
    <button class="chip" data-h="reset">أعد</button>
    <button class="chip" data-h="opts">الدقة</button>`;
}
function hzStatus(){
  const rd=$('#rd');if(!rd)return;
  let el=$('#hzbar');
  if(S.rmode!=='hifz'){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.id='hzbar';el.className='hzbar';el.setAttribute('aria-live','polite');$('#reader').insertBefore(el,$('#reader .rfoot'));}
  const c=HZ.eng?HZ.eng.score():{ok:0,wrong:0,skip:0,fixed:0};
  const text=HZ.msg||(HZ.on?(HZ.heard?'أسمعك: '+HZ.heard:'أسمعك… اقرأ من الكلمة المحددة'):'اضغط «ابدأ التسميع» ثم اقرأ. اضغط أي موضع لتبدأ منه.');
  el.innerHTML=`<span class="t">${esc(text)}</span><span class="n ok">${ar(c.ok+c.fixed)} صحيحة</span><span class="n bad">${ar(c.wrong+c.skip)} خطأ</span>`;
  fixDigits(el);
}
function hzPaint(preview){
  if(!HZ.eng)return;
  const e=preview||HZ.eng,map=new Map();
  HZ.words.forEach((w,i)=>map.set(w.g+':'+w.p,i));
  $$('#mpg .w:not(.end)').forEach(el=>{
    const i=map.get(el.dataset.g+':'+el.dataset.p);
    el.classList.remove('hz-hide','hz-ok','hz-wrong','hz-skip','hz-fixed','hz-hint','hz-next');
    if(i===undefined)return;
    const st=e.state[i];
    if(st)el.classList.add('hz-'+st);
    else if(!HZ.peek)el.classList.add('hz-hide');
    if(i===HZ.eng.ptr)el.classList.add('hz-next');
  });
  hzStatus();
}
function hifzAfterDraw(){
  if(S.rmode!=='hifz'){const b=$('#hzbar');if(b)b.remove();return;}
  if(!HZ.eng||HZ.page!==R.p){
    let from=0;
    if(R.hzStart!=null){const t=hzTargets();from=Math.max(0,t.findIndex(w=>w.g===R.hzStart));R.hzStart=null;}
    hzReset(from);
  }else{ /* إعادة رسم لنفس الصفحة: نُبقي التقدم */
    const old=HZ.eng;HZ.words=hzTargets();HZ.eng=hzEngine(HZ.words,S.hzLevel);
    if(HZ.words.length===old.state.length){HZ.eng.state=old.state;HZ.eng.heard=old.heard;HZ.eng.ptr=old.ptr;}
  }
  hzPaint();
}
function hzScrollNext(){
  const w=HZ.words[Math.min(HZ.eng.ptr,HZ.words.length-1)];if(!w)return;
  const el=$(`#mpg .w[data-g="${w.g}"][data-p="${w.p}"]`);
  if(el)el.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function hzAfterFeed(){
  hzPaint();hzScrollNext();
  if(HZ.eng.done&&HZ.words.length)hzFinish();
}
function hzFinish(){
  const c=HZ.eng.score(),total=HZ.words.length,good=c.ok+c.fixed;
  const pct=total?Math.round(good/total*100):0;
  const bad=HZ.words.map((w,i)=>({w,st:HZ.eng.state[i],heard:HZ.eng.heard[i]})).filter(x=>x.st==='wrong'||x.st==='skip'||x.st==='hint');
  S.hzLog.unshift({d:todayKey(),p:R.p,pct,bad:bad.length,n:total});S.hzLog=S.hzLog.slice(0,200);save();
  const was=HZ.on;hifzStop(true);
  openSheet(`<h2>أتممت صفحة ${ar(R.p)}</h2>
    <p class="bigpct">${ar(pct)}٪</p><p class="sub center">${ar(good)} من ${ar(total)} كلمة صحيحة</p>
    ${bad.length?`<div class="list">${bad.map(x=>`<div class="li col"><b class="qword">${esc(x.w.q)}</b><span class="sub">${x.st==='skip'?'تخطّيتها':x.st==='hint'?'كُشفت بالتلميح':'سمعت: '+esc(x.heard)} · ${esc(refLabel(...loc(x.w.g)))}</span></div>`).join('')}</div>
      <button class="btn soft" data-h="replay">استمع لمواضع الخطأ</button>`:'<p class="center">تلاوة بلا أخطاء، بارك الله فيك.</p>'}
    <div class="grid2"><button class="btn ghost" data-h="again">أعد الصفحة</button>${R.p<604?`<button class="btn" data-h="next" data-mic="${was?1:0}">الصفحة التالية</button>`:'<button class="btn" data-act="sheetClose">تم</button>'}</div>`);
  sheetBody().classList.add('tall');
  HZ.badAyahs=[...new Set(bad.map(x=>x.w.g))];
}
function hzStart(){
  if(!SR){toast('المتصفح لا يدعم التعرف على الكلام');return;}
  if(!HZ.eng||HZ.page!==R.p)hzReset(0);
  if(HZ.eng.done)hzReset(0);
  stopPlay();
  const rec=new SR();
  rec.lang='ar-SA';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=3;
  rec.onresult=ev=>{
    if(!HZ.on||HZ.rec!==rec)return;
    let interim='';HZ.msg='';
    for(let i=ev.resultIndex;i<ev.results.length;i++){
      const r=ev.results[i];
      if(r.isFinal){
        /* من البدائل نختار الأقرب للنص المنتظر */
        let best=null,bestScore=-1,bestText='';
        for(let k=0;k<r.length;k++){
          let text=r[k].transcript.trim();
          /* Chrome على أندرويد يكرر أحياناً ما سبق في النتيجة التالية */
          if(HZ.last&&text!==HZ.last&&text.startsWith(HZ.last+' '))text=text.slice(HZ.last.length+1);
          else if(HZ.last&&text===HZ.last&&/Android/i.test(navigator.userAgent))text='';
          const sim=HZ.eng.clone().feed(text.split(/\s+/),false),s=sim.score();
          const score=(s.ok+s.fixed)*3-s.wrong-s.skip;
          if(score>bestScore){bestScore=score;best=sim;bestText=text;}
        }
        if(best){HZ.eng.state=best.state;HZ.eng.heard=best.heard;HZ.eng.ptr=best.ptr;HZ.eng.wrongRun=best.wrongRun;HZ.eng.carry=best.carry;}
        HZ.last=r[0].transcript.trim();HZ.heard=bestText;
        if(HZ.eng.wrongRun>=2)HZ.msg='لم أتبيّن ما بعدها. أعد من الكلمة المحددة، أو اضغط «تلميح».';
      }else interim+=r[0].transcript+' ';
    }
    if(interim.trim()){
      HZ.heard=interim.trim();
      const words=interim.trim().split(/\s+/);words.pop();
      hzPaint(HZ.eng.clone().feed(words,true));
    }else hzAfterFeed();
  };
  rec.onerror=ev=>{
    if(HZ.rec!==rec)return;
    if(ev.error==='not-allowed'||ev.error==='service-not-allowed'){hifzStop();HZ.msg='لم يُسمح بالمايك. اسمح به من إعدادات المتصفح ثم أعد المحاولة.';hzStatus();}
    else if(ev.error==='network'){HZ.msg='التعرف على الكلام يحتاج إنترنت.';hzStatus();}
    else if(ev.error==='audio-capture'){hifzStop();HZ.msg='لا يوجد مايك متاح.';hzStatus();}
  };
  /* المتصفح يقطع الاستماع بعد الصمت؛ نعيده ما دام المستخدم لم يوقفه */
  rec.onend=()=>{if(HZ.on&&HZ.rec===rec){HZ.last='';setTimeout(()=>{if(HZ.on&&HZ.rec===rec){try{rec.start();}catch(e){}}},250);}};
  HZ.rec=rec;HZ.on=true;HZ.msg='';HZ.heard='';HZ.last='';
  try{rec.start();}catch(e){HZ.on=false;HZ.msg='تعذر تشغيل المايك.';}
  if(typeof wlock==='function')wlock();
  refreshTools();hzPaint();
}
function hifzStop(quiet){
  const was=HZ.on;HZ.on=false;HZ.msg='';
  if(HZ.rec){try{HZ.rec.abort();}catch(e){}HZ.rec=null;}
  if(was&&typeof unwl==='function')unwl();
  if(!quiet){refreshTools();hzStatus();}
  else if(was)refreshTools();
}
function hifzTap(g,pos){
  if(!HZ.eng)return;
  const i=HZ.words.findIndex(w=>w.g===g&&(w.p===pos));
  const at=i<0?HZ.words.findIndex(w=>w.g===g):i;
  if(at<0)return;
  /* الضغط يحدد موضع البداية */
  for(let k=at;k<HZ.words.length;k++){HZ.eng.state[k]='';HZ.eng.heard[k]='';}
  HZ.eng.ptr=at;HZ.eng.wrongRun=0;HZ.msg='';HZ.heard='';
  hzPaint();
}
function hzReveal(whole){
  if(!HZ.eng||HZ.eng.done)return;
  const g=HZ.words[HZ.eng.ptr].g;
  do{HZ.eng.mark(HZ.eng.ptr,'hint');HZ.eng.ptr++;}while(whole&&!HZ.eng.done&&HZ.words[HZ.eng.ptr].g===g);
  HZ.eng.wrongRun=0;HZ.msg='';
  hzAfterFeed();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-h]');if(!b)return;
  switch(b.dataset.h){
  case 'mic':HZ.on?hifzStop():hzStart();break;
  case 'hint':hzReveal(false);break;
  case 'ayah':hzReveal(true);break;
  case 'peek':HZ.peek=!HZ.peek;refreshTools();hzPaint();break;
  case 'reset':hzReset(0);refreshTools();hzPaint();break;
  case 'opts':openSheet(`<h2>دقة المطابقة</h2><p class="sub">إن كان المايك يحسب كلماتك الصحيحة خطأً فاختر «متسامح».</p>
      <div class="chips wrap">${[['easy','متسامح'],['normal','عادي'],['strict','دقيق']].map(([k,l])=>`<button class="chip" data-h="level" data-v="${k}" aria-pressed="${S.hzLevel===k}">${l}</button>`).join('')}</div>
      <p class="hint">التسميع هنا يتابع الكلمات وترتيبها، ولا يقيّم التجويد ولا الحركات. صوتك يعالجه المتصفح (وقد يرسله إلى خدمة التعرف التابعة له)، والتطبيق لا يسجله.</p>
      <button class="btn" data-act="sheetClose">تم</button>`);break;
  case 'level':S.hzLevel=b.dataset.v;save();if(HZ.eng)HZ.eng.thr=HZ_STRICT[S.hzLevel];$$('#sheetbd [data-h="level"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===S.hzLevel));break;
  case 'again':closeSheet();hzReset(0);refreshTools();hzPaint();break;
  case 'next':{closeSheet();const mic=b.dataset.mic==='1';pgTo(R.p+1);
    if(mic){let tries=0;const t=setInterval(()=>{if(R.model&&HZ.page===R.p){clearInterval(t);hzStart();}else if(++tries>60)clearInterval(t);},150);}
    break;}
  case 'replay':if(HZ.badAyahs&&HZ.badAyahs.length){closeSheet();playFrom(HZ.badAyahs[0],HZ.badAyahs.slice());}break;
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&HZ.on)hifzStop();});
