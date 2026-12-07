// Controllable fake NVIDIA server for browser tests: /__mode?m=ok|500|429|slow  and /__last
const http=require('http');
let mode='ok', last=null;
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x');
  if(u.pathname==='/__mode'){mode=u.searchParams.get('m');res.end('ok');return}
  if(u.pathname==='/__last'){res.setHeader('content-type','application/json');res.end(JSON.stringify(last));return}
  let raw='';req.on('data',c=>raw+=c);req.on('end',()=>{
    last=JSON.parse(raw||'null');
    if(mode==='500'){res.statusCode=500;return res.end('x')}
    if(mode==='429'){res.statusCode=429;res.setHeader('retry-after','3');return res.end('{}')}
    res.setHeader('content-type','text/event-stream');
    const words=['**General guidance:** ','Engineers ','design ','things.\n\n','- Option one\n','- Option two\n\n','**Please verify:** ','fees ','change ','every ','year.\n\n','Which ','subject ','do ','you ','enjoy ','most?'];
    let i=0;const tick=()=>{ if(i<words.length){res.write('data: '+JSON.stringify({choices:[{delta:{content:words[i++]}}]})+'\n\n');setTimeout(tick,mode==='slow'?400:25)} else {res.write('data: [DONE]\n\n');res.end()} };
    tick();
  });
}).listen(4010,'127.0.0.1',()=>console.log('mock up'));
