const el = id => document.getElementById(id);
const fa = n => n.toLocaleString('fa-IR');
const key = 'unige-dsp-camp-v1';
let state = {read:{}, solved:{}, chapter:0};
try { const saved = JSON.parse(localStorage.getItem(key)); if (saved?.read && saved.solved) state = saved; } catch {}
let chapter = Number.isInteger(state.chapter) && lessons[state.chapter] ? state.chapter : 0;
let mode = 'tutorial';
const save = () => { state.chapter = chapter; try {localStorage.setItem(key, JSON.stringify(state));} catch {} };
function rich(node,value){
  node.replaceChildren();
  const pieces=value.split(/\[\[(.*?)\]\](?!\])/g);
  pieces.forEach((piece,i)=>{
    if(i%2){
      const math=document.createElement('span');
      math.className='math-inline';math.dir='ltr';
      math.innerHTML=courseMath.inline[piece];
      node.append(math);
      return;
    }
    const tokens=piece.split(/([A-Za-z0-9πτωΩδμΣΔ√∑∫⟨⟩₀-₉⁰-⁾−][A-Za-z0-9πτωΩδμΣΔ√∑∫⟨⟩₀-₉⁰-⁾−=+*/^|<>≤≥±.,:;()\[\]·′²³⁻⁺ \u0300-\u036f]*[A-Za-z0-9πτωΩδμΣΔ√∑∫⟨⟩₀-₉⁰-⁾−)\]]|[A-Za-z])/g);
    tokens.forEach((token,j)=>{
      if(j%2){
        const isolated=document.createElement('bdi');isolated.dir='ltr';isolated.textContent=token;node.append(isolated);
      }else node.append(token);
    });
  });
}
function add(parent,tag,content,className){
  const node = document.createElement(tag);
  if(content){if(tag==='pre') node.textContent=content;else rich(node,content);}
  if(className) node.className = className;
  parent.append(node);
  return node;
}
function button(parent,label,action,className){
  const node = add(parent,'button',label,className);
  node.type='button'; node.addEventListener('click',action); return node;
}
function updateProgress(){
  const read = lessons.filter((_,i)=>state.read[i]).length;
  const solved = lessons.reduce((count,lesson,i)=>count+lesson[5].filter((_,j)=>state.solved[i+'-'+j]).length,0);
  const total = lessons.reduce((count,lesson)=>count+lesson[5].length,0);
  el('status').textContent = fa(read)+' از '+fa(lessons.length)+' درس · '+fa(solved)+' از '+fa(total)+' تمرین';
  const coded=codeCount();
  el('status').append(' · '+fa(coded)+' از '+fa(lessons.length)+' تمرین کدنویسی');
  el('progress').max=2*lessons.length+total;
  el('progress').value=read+solved+coded;
  el('status').append(' · '+fa(Math.round(100*(read+solved+coded)/(2*lessons.length+total)))+'٪');
  el('chapters').querySelectorAll('a').forEach((a,i)=>{
    a.textContent=(state.read[i]?'✓ ':'')+lessons[i][0];
    if(i===chapter) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
}
function parseAnswer(raw){
  const normalized=raw.trim().replace(/[۰-۹٠-٩]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.includes(d)?d.charCodeAt(0)-1776:d.charCodeAt(0)-1632)).replace(/[−–]/g,'-').replace(/[٫,]/g,'.').replace(/\s/g,'');
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(normalized)) return NaN;
  const [top,bottom='1']=normalized.split('/');
  return Number(top)/Number(bottom);
}
function plot(canvas,fn,color){
  const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
  c.strokeStyle=color;c.lineWidth=2;c.beginPath();
  for(let i=0;i<w;i++){const y=h/2-fn(i/w)*h*.31;if(i===0)c.moveTo(i,y);else c.lineTo(i,y);}
  c.stroke();
}
function demo(parent){
  add(parent,'h3','آزمایش گیبس');
  const label=add(parent,'label',''); label.htmlFor='harmonics';
  const slider=add(parent,'input');slider.type='range';slider.id='harmonics';slider.min=1;slider.max=30;slider.value=4;
  const canvas=add(parent,'canvas');canvas.id='demo';canvas.width=700;canvas.height=160;canvas.setAttribute('aria-label','مقایسهٔ موج مربعی و مجموع جزئی فوریه');
  function draw(){
    const n=Number(slider.value);
    label.textContent='تعداد هارمونیک‌های فرد '+fa(n);
    canvas.getContext('2d').clearRect(0,0,700,160);
    plot(canvas,x=>x<.5?-1:1,'#536d6b');
    plot(canvas,x=>Array.from({length:n},(_,k)=>Math.sin((2*k+1)*2*Math.PI*(x-.5))/(2*k+1)).reduce((a,b)=>a+b)*4/Math.PI,'#008671');
  }
  slider.addEventListener('input',draw);draw();
  add(parent,'p','خط خاکستری موج مربعی است و خط سبز تقریب فوریه. تعداد جمله‌ها را زیاد کن و اطراف پرش را نگاه کن.');
}
function render(){
  activeRun?.();
  const [title, topic, paragraphs, , example, questions]=lessons[chapter];
  el('title').textContent=title;el('topic').textContent=topic;
  for(const id of ['tutorial','coding','practice']){
    el(id).classList.toggle('active',mode===id);el(id).setAttribute('aria-pressed',String(mode===id));
  }
  const body=el('body');body.replaceChildren();updateProgress();
  if(mode==='coding'){renderCoding(body,chapter);return;}
  if(mode==='tutorial'){
    const sequence=add(body,'ol','','steps');
    for(const [heading,explanation] of bootcamp[chapter]){
      const step=add(sequence,'li');
      add(step,'h3',heading);
      add(step,'p',explanation);
    }
    const references=add(body,'details','','reference');
    add(references,'summary','فرمول‌ها و نکته‌های تکمیلی');
    courseMath.display[chapter].forEach(formula=>{
      const block=add(references,'div','','formula');block.innerHTML=formula;
    });
    [...paragraphs,...extra[chapter][0]].forEach(p=>add(references,'p',p));
    const box=add(body,'div','','example');add(box,'strong','مثال مرور');add(box,'p',example);
    if(chapter===1) demo(body);
    const actions=add(body,'div','','actions');
    button(actions,state.read[chapter]?'✓ درس مطالعه شد':'ثبت مطالعهٔ درس',()=>{state.read[chapter]=true;save();render();},'primary');
    button(actions,'رفتن به تمرین کدنویسی',()=>{mode='coding';render();});
    return;
  }
  questions.forEach(([question,answer,h1,h2,solution],j)=>{
    const id=chapter+'-'+j;
    const form=add(body,'form','','quiz');
    if(j===questions.length-1) add(form,'p','تمرین ترکیبی','tag');
    const label=add(form,'label',question);label.htmlFor='input-'+j;
    const input=add(form,'input');input.id=label.htmlFor;input.placeholder='مثلاً ۰٫۲۵ یا ۱/۴';input.required=true;
    const actions=add(form,'div','','actions');
    const submit=add(actions,'button','بررسی پاسخ','primary');submit.type='submit';
    let hints=0;
    button(actions,'راهنمای مرحله‌ای',()=>{hints=Math.min(2,hints+1);rich(hint,hints===1?h1:h1+' '+h2);});
    const feedback=add(form,'p',state.solved[id]?'✓ قبلاً درست حل شده':'','feedback');feedback.setAttribute('role','status');
    const hint=add(form,'p','','hint');hint.setAttribute('aria-live','polite');
    const details=add(form,'details');add(details,'summary','دیدن راه‌حل');add(details,'p',solution);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const value=parseAnswer(input.value);const correct=Number.isFinite(value)&&Math.abs(value-parseAnswer(answer))<1e-7;
      rich(feedback,correct?'درسته! '+solution:Number.isFinite(value)?'هنوز درست نیست. از راهنما کمک بگیر و دوباره امتحان کن.':'جواب را به شکل عدد، اعشار یا کسر وارد کن.');
      feedback.className='feedback '+(correct?'good':'bad');
      if(correct){state.solved[id]=true;save();updateProgress();}
    });
  });
  const oral=add(body,'div','','example'); add(oral,'strong','سؤال شفاهی');add(oral,'p',extra[chapter][1]);
  const details=add(oral,'details');add(details,'summary','معیار خودسنجی');add(details,'p',extra[chapter][2]);
  if(chapter+1<lessons.length) button(body,'فصل بعد',()=>{location.hash=String(chapter+2);});
}
function openFromHash(){
  const index=Number(location.hash.slice(1))-1;
  if(location.hash&&Number.isInteger(index)&&lessons[index]){chapter=index;mode='tutorial';save();}
  render();
}
lessons.forEach((lesson,i)=>{const a=add(el('chapters'),'a',lesson[0]);a.href='#'+(i+1);});
window.addEventListener('hashchange',openFromHash);
el('tutorial').onclick=()=>{mode='tutorial';render();};
el('coding').onclick=()=>{mode='coding';render();};
el('practice').onclick=()=>{mode='practice';render();};
plot(el('heroWave'),x=>Math.sin(x*4*Math.PI)*Math.sin(Math.PI*x),'#8ff2d0');
plot(el('heroWave'),x=>.5*Math.sin(x*10*Math.PI)*Math.sin(Math.PI*x),'#309b89');
openFromHash();
