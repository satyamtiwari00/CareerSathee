(() => {
  'use strict';
  const c=window.CareerGuidance;
  const $=id=>document.getElementById(id);
  const params=new URLSearchParams(location.search);
  const form=$('workshop');
  let hi=params.get('lang')==='hi';
  const t={
    eyebrow:'करियर निर्णय कार्यशाला · कक्षा ९–१२',title:'आज ही करियर चुनना ज़रूरी नहीं है।',intro:'एक काम करके देखो, भारत में दो रास्तों की तुलना करो और इस हफ़्ते के लिए एक छोटा कदम चुनो।',tryLink:'मुफ़्त अभ्यास करो →',
    reflect:'१. काम के बारे में सोचो',reflectHint:'पहली कोशिश मुश्किल लगी, इसका मतलब यह नहीं कि तुम उस काम में अच्छे नहीं हो।',first:'पहला करियर',second:'दूसरा करियर',enjoy:'कौन-सा काम खुशी से फिर आज़माओगे?',practice:'क्या मुश्किल लगा, लेकिन उसका अभ्यास करोगे?',
    compare:'२. भारत में दो रास्तों की तुलना करो',compareHint:'ये रास्तों के उदाहरण हैं, पात्रता का फ़ैसला नहीं। अपने वर्ष के लिए फ़ीस, विषय और प्रवेश नियम आधिकारिक साइट पर जाँचो।',constraint:'पहले क्या जाँचना है?',
    application:'आवेदन करने से पहले',applicationHint:'जब दो रास्ते पसंद आएँ, तो दोनों की वास्तविक ज़रूरतें जाँचें। कोई शुल्क देने से पहले अपने प्रवेश वर्ष की आधिकारिक सूचना पढ़ें।',
    after10:'कक्षा १० के बाद: विषय जाँचें',after10Subjects:'स्कूल से उपलब्ध विषय समूह पूछें। देखें कि जिस कोर्स में आगे रुचि हो, उसके लिए कक्षा ११–१२ में कोई खास विषय ज़रूरी है या नहीं।',after10Notice:'स्कूल या बोर्ड की मौजूदा सूचना में आवेदन की तारीख, दस्तावेज़ और फ़ीस देखें। बिहार में अगर स्कूल या कॉलेज OFSS में शामिल है, तो वहाँ जाँचें।',ofss:'बिहार विद्यालय परीक्षा समिति: OFSS ↗',
    after12:'कक्षा १२ के बाद: कोर्स और कॉलेज जाँचें',after12Prospectus:'कोर्स की मौजूदा प्रवेश पुस्तिका देखें। ज़रूरी विषय, न्यूनतम अंक, आवेदन की तारीख और प्रवेश परीक्षा की ज़रूरत जाँचें।',after12Exam:'अगर कोर्स CUET-UG लेता है, तो NTA की सूचना और विश्वविद्यालय के अपने विषय व प्रवेश नियम दोनों देखें। हर कोर्स के लिए CUET ज़रूरी नहीं है।',after12Costs:'संबंधित नियामक से संस्थान की मान्यता जाँचें। पढ़ाई, परीक्षा, सफ़र और रहने का खर्च जोड़ें। छात्रवृत्ति की पात्रता और अंतिम तारीख अलग से देखें।',nta:'NTA: CUET-UG ↗',ugc:'UGC: उच्च शिक्षा संस्थान खोजें ↗',nsp:'राष्ट्रीय छात्रवृत्ति पोर्टल ↗',inspired:'मार्गदर्शन संदर्भ:',
    action:'३. अगला कदम चुनो',actionHint:'कुछ छोटा चुनो, जो अगले सात दिनों में कर सको।',do:'मेरा अगला कदम',save:'मेरा कदम सहेजो',reset:'कार्यशाला साफ़ करो',privacy:'लॉगिन ज़रूरी नहीं। केवल तुम्हारे चुनाव इसी ब्राउज़र में रहते हैं। वे किसी एआई या खाते से नहीं जुड़ते।',
    brief:'किसी भरोसेमंद व्यक्ति से बात करो',briefHint:'यह नोट माता-पिता, शिक्षक या काउंसलर को दिखा सकते हो। कुछ भी अपने-आप नहीं भेजा जाता।',download:'बातचीत का नोट डाउनलोड करो',
    human:'किसी व्यक्ति की राय चाहिए?',humanHint:'अपने शिक्षक या स्कूल काउंसलर को दोनों रास्ते दिखाओ। सरकारी करियर संसाधनों के लिए नेशनल करियर सर्विस देखो।',back:'करियर साथी पर वापस'
  };
  const english=Object.fromEntries([...document.querySelectorAll('[data-t]')].map(e=>[e.dataset.t,e.textContent]));
  let saved;
  try { saved=c.read(localStorage); } catch { saved=null; }
  const start=params.get('trial');
  let draft=saved||{...c.defaults,...(start==='data'?{first:'data',second:'design'}:{})};
  const el=(tag,text,cls)=>{const e=document.createElement(tag); if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const i=()=>hi?1:0;
  const storeError=()=>hi?'ब्राउज़र चुनाव सहेज नहीं पाया। नोट अभी डाउनलोड कर सकते हो।':'This browser could not save your choices. You can still download the note now.';
  function status(v){$('status').textContent=v;}
  function options(id,obj,key) {
    const select=$(id);
    select.replaceChildren(...Object.entries(obj).map(([v,p])=>{const n=el('option',(key?p[key]:p)[i()]);n.value=v;return n;}));
    select.value=draft[id];
  }
  const read=()=>Object.fromEntries(new FormData(form));
  function evidence(k) {
    if(!['design','data'].includes(k))return '';
    try{
      const data=JSON.parse(localStorage.getItem('cs.trials.v1')||'{}');
      const trial=data?.[k]; if(!trial||![trial.first,trial.second,trial.mood].every(x=>Number.isInteger(x)&&x>=0&&x<=2))return '';
      return hi?'इस ब्राउज़र में एक अभ्यास पूरा किया गया।':'You completed a sample task in this browser.';
    }catch{return '';}
  }
  function routes(){
    const x=read(); const target=$('routes');
    $('second').setCustomValidity(x.first===x.second?(hi?'दो अलग करियर चुनो।':'Choose two different careers.'):'');
    target.replaceChildren(...[...new Set([x.first,x.second])].filter(k=>Object.hasOwn(c.roles,k)).map(k=>{
      const r=c.roles[k], a=el('article'); a.append(el('h3',r.label[i()]));
      const v=evidence(k); if(v)a.append(el('p',v,'evidence'));
      for(const [name,text] of [[hi?'असली काम':'The work',r.work[i()]],[hi?'रास्ते':'Routes to explore',r.route[i()]],[hi?'क्या जाँचें':'What to verify',r.check[i()]]]){
        const p=el('p');p.append(el('strong',name+': '),document.createTextNode(text));a.append(p);
      }
      const link=el('a',r.linkLabel+' ↗');link.href=r.link;link.target='_blank';link.rel='noopener noreferrer';a.append(link);
      return a;
    }));
    $('constraint-hint').textContent=c.constraints[x.constraint]?.hint[i()]||'';
  }
  function showNote(){ $('summary').hidden=!saved; $('note').textContent=saved?c.brief(saved,hi):''; }
  function translate(){
    document.documentElement.lang=hi?'hi':'en';$('language').textContent=hi?'English':'हिन्दी';$('language').lang=hi?'en':'hi';
    for(const e of document.querySelectorAll('[data-t]')) e.textContent=(hi?t:english)[e.dataset.t];
    options('first',c.roles,'label');options('second',c.roles,'label');options('enjoy',c.preference);options('practice',c.preference);
    options('constraint',c.constraints,'label');options('next',c.nextSteps);routes();showNote();
  }
  $('language').onclick=()=>{draft=read();hi=!hi;status('');translate();};
  form.addEventListener('change',()=>{draft=read();routes();status('');});
  form.addEventListener('submit',ev=>{
    ev.preventDefault();draft=read();saved=c.clean(draft);
    if(!saved){routes();form.reportValidity();return;}
    try{localStorage.setItem(c.key,JSON.stringify(saved));status(hi?'कदम इस ब्राउज़र में सहेजा गया।':'Your next step is saved in this browser.');}
    catch{status(storeError());}
    showNote();$('brief-title').focus();
  });
  $('download').onclick=()=>{
    if(!saved)return;const url=URL.createObjectURL(new Blob([c.brief(saved,hi)],{type:'text/plain;charset=utf-8'}));
    const a=el('a');a.href=url;a.download='career-saathi-next-step.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('reset').onclick=()=>{
    if(!window.confirm(hi?'इस ब्राउज़र से केवल कार्यशाला के चुनाव मिटाएँ?':'Clear only the workshop choices in this browser?')) return;
    try{localStorage.removeItem(c.key);}
    catch{status(storeError());return;}
    saved=null;draft={...c.defaults};translate();status(hi?'कार्यशाला साफ़ हो गई।':'Workshop cleared. Your other activity is unchanged.');
  };
  translate();
})();
