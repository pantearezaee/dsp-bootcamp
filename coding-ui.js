const codeStorageKey = 'unige-dsp-code-v1';
let codeState = {};
let activeRun;
try { codeState = JSON.parse(localStorage.getItem(codeStorageKey)) || {}; } catch {}

function renderCoding(body, index){
  const [title, lesson, example, prompt, starter, name, tests, hint, solution] = coding[index];
  const saved = codeState[index];
  add(body,'h3',title);
  add(body,'p',lesson);
  add(body,'pre',example,'code-sample');
  add(body,'h3','تمرین کدنویسی');
  add(body,'p',prompt);
  const label = add(body,'label','ویرایشگر JavaScript');
  label.htmlFor = 'solution-code';
  const editor = add(body,'textarea','','code-editor');
  editor.id='solution-code';
  editor.dir='ltr';
  editor.rows=12;
  editor.spellcheck=false;
  editor.value=saved?.draft ?? starter;
  const actions=add(body,'div','','actions');
  const output=add(body,'pre',saved?.passed?'آخرین اجرا همهٔ تست‌ها را پاس کرد.':'','code-output');
  output.setAttribute('role','status');

  function remember(passed){
    codeState[index]={draft:editor.value,passed};
    try { localStorage.setItem(codeStorageKey,JSON.stringify(codeState)); } catch {}
    updateProgress();
  }

  editor.addEventListener('input',()=>{
    activeRun?.();
    remember(false);
    output.textContent='';
  });
  button(actions,'اجرای تست‌ها',()=>{
    activeRun?.();
    output.textContent='در حال اجرا…';
    const source=editor.value;
    const harness=`
      self.addEventListener('message', ({data})=>{
        const same=(a,b)=>Array.isArray(b)
          ? Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>same(a[i],v))
          : typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<1e-8;
        const results=data.map(([args,expected])=>{
          try {
            const value=${name}(...structuredClone(args));
            return {args,expected,value,passed:same(value,expected)};
          } catch(error) {
            return {args,expected,error:String(error),passed:false};
          }
        });
        self.postMessage(results);
      });
    `;
    let worker,url,timer;
    function cleanup(){
      clearTimeout(timer);
      worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      if(activeRun===cleanup)activeRun=undefined;
    }
    function failure(message){
      cleanup();
      output.textContent=message;
      remember(false);
    }
    try{
      url=URL.createObjectURL(new Blob([source,'\n',harness],{type:'text/javascript'}));
      worker=new Worker(url);
      activeRun=cleanup;
      timer=setTimeout(()=>failure('زمان اجرا تمام شد. شرط پایان حلقه‌ها را بررسی کن.'),2500);
      worker.onerror=event=>failure('خطای اجرا: '+event.message);
      worker.onmessage=({data})=>{
        if(!Array.isArray(data)||data.length!==tests.length){failure('خروجی اجرای تست نامعتبر است.');return;}
        cleanup();
        output.textContent=data.map(({args,expected,value,error,passed},i)=>
          (passed?'✓':'✗')+' '+(i+1)+'. '+name+'('+args.map(arg=>JSON.stringify(arg)).join(', ')+')\n'+
          '   expected: '+JSON.stringify(expected)+' | received: '+(error||JSON.stringify(value))
        ).join('\n');
        remember(data.every(test=>test.passed));
      };
      worker.postMessage(tests);
    }catch(error){failure('اجرای تست در این مرورگر ممکن نشد: '+error.message);}
  },'primary');
  button(actions,'بازگرداندن کد اولیه',()=>{
    activeRun?.();editor.value=starter;remember(false);output.textContent='';
  });
  const guide=add(body,'details');
  add(guide,'summary','راهنمای حل');
  add(guide,'p',hint);
  const reveal=add(body,'details');
  add(reveal,'summary','نمونهٔ راه‌حل');
  add(reveal,'pre',solution,'code-sample');
}

function codeCount(){
  return coding.filter((_,index)=>codeState[index]?.passed).length;
}
