// 내 컴퓨터 전용 AI 테스트 서버 (인터넷에 열리지 않음: 127.0.0.1에서만 받음)
// 하는 일: ① 화면 파일 보여 주기 ②-1 /supabase-config.js (Supabase 로그인용 공개 키, 로컬 파일) ② /config.js 를 'AI 켬' 상태로 대신 내려 주기(진짜 config.js는 그대로 '연결 안 함')
//          ③ /api/ai 로 온 요청을 queue 폴더에 두고, 하위 에이전트가 쓴 답을 기다렸다가 돌려주기
// 사용: node devserver/server.js
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'), Q=path.join(__dirname,'queue');
fs.mkdirSync(Q,{recursive:true});
const PORT=parseInt(process.env.PORT||'8787',10), WAIT_MS=85000;
const TYPES={'.mp4':'video/mp4','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const send=(res,code,body,type)=>{res.writeHead(code,{'Content-Type':type||'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(body)};
function agentAlive(){try{return Date.now()-fs.statSync(path.join(Q,'heartbeat')).mtimeMs<20000}catch(e){return false}}
const server=http.createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://x'); const p=decodeURIComponent(u.pathname);
    if(req.method==='GET'&&p==='/config.js'){
      return send(res,200,"window.HALMANG_CONFIG={aiEnabled:true,endpoint:'/api/ai',timeoutMs:"+(WAIT_MS+5000)+",maxWords:3,features:{recommend:true,wordCard:true,chat:true},systemPromptFile:'prompts/system-prompt.md'};",TYPES['.js']);
    }
    if(req.method==='GET'&&p==='/supabase-config.js'){ // Supabase 접속 값(공개용 키만). 내 컴퓨터의 로컬 파일이 있을 때만 내려 줌 → 공개 사이트에는 없음
      try{return send(res,200,fs.readFileSync(path.join(__dirname,'supabase-config.local.js')),TYPES['.js'])}catch(e){return send(res,404,'no supabase config')}
    }
    if(req.method==='GET'&&p==='/api/status') return send(res,200,JSON.stringify({agentAlive:agentAlive()}),TYPES['.json']);
    if(req.method==='POST'&&p==='/api/ai'){
      let body='';for await(const c of req){body+=c;if(body.length>900000)return send(res,413,'too large')}
      let j;try{j=JSON.parse(body)}catch(e){return send(res,400,'bad json')}
      if(!j||(j.feature!=='recommend'&&j.feature!=='word-card'&&j.feature!=='chat'&&j.feature!=='photo'))return send(res,400,'unknown feature');
      if(j.feature==='chat'){
        // 챗봇: 질문만 받고, 답의 근거 자료(words.json)는 서버가 직접 붙임 (화면이 보낸 자료는 쓰지 않음)
        if(typeof j.question!=='string'||!j.question.trim()||j.question.length>200)return send(res,400,'bad question');
        const hist=Array.isArray(j.history)?j.history.slice(-6).map(h=>({role:h&&h.role==='bot'?'bot':'user',text:String((h&&h.text)||'').slice(0,400)})):[];
        const F=['id','제주어','다른 표기','표준어 뜻','상황','난이도','분위기 태그','사용 장면','높임·대상','예문(제주어)','예문 풀이','확인 상태'];
        const words=JSON.parse(fs.readFileSync(path.join(ROOT,'words.json'),'utf8')).words.map(w=>{const o={};F.forEach(k=>{if(w[k]!==undefined&&w[k]!=='')o[k]=w[k]});return o});
        j={feature:'chat',question:j.question.trim(),history:hist,'자료':words};
      }
      if(j.feature==='photo'&&!(typeof j.image==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(j.image)))return send(res,400,'bad image');
      // 답변 담당 에이전트가 없으면 85초를 기다리지 않고 바로 실패로 돌려줌 (화면은 곧바로 규칙 답으로 바뀜)
      if(!agentAlive())return send(res,503,'no agent');
      const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      const rq=path.join(Q,'req-'+id+'.json'),rs=path.join(Q,'resp-'+id+'.json');
      fs.writeFileSync(rq,JSON.stringify({id,request:j}));
      console.log(new Date().toLocaleTimeString(),'요청',id,j.feature,agentAlive()?'(에이전트 대기 중)':'(에이전트 없음!)');
      const t0=Date.now();
      while(Date.now()-t0<WAIT_MS){
        if(fs.existsSync(rs)){
          const txt=fs.readFileSync(rs,'utf8');try{fs.unlinkSync(rs)}catch(e){}try{fs.unlinkSync(rq)}catch(e){}
          try{JSON.parse(txt)}catch(e){console.log('답이 JSON이 아님',id);return send(res,502,'bad answer')}
          console.log(new Date().toLocaleTimeString(),'답',id,Math.round((Date.now()-t0)/1000)+'초');
          return send(res,200,txt,TYPES['.json']);
        }
        await sleep(300);
      }
      try{fs.unlinkSync(rq)}catch(e){}
      console.log('시간 초과',id);return send(res,504,'timeout');
    }
    if(req.method==='GET'){
      let f=p==='/'?'/index.html':p;
      // 루트의 화면 파일과 images/, images/thumb/, images/halmang/ 만 보여 줌 (docs, prompts, devserver, .git 등은 안 보임)
      if(!/^\/(images\/((thumb|halmang)\/)?)?[A-Za-z0-9._-]+\.(html|js|css|json|png|jpg|svg|mp4)$/.test(f)||f.startsWith('/.'))return send(res,404,'not found');
      const fp=path.join(ROOT,f);if(!fp.startsWith(ROOT)||!fs.existsSync(fp))return send(res,404,'not found');
      if(fp.endsWith('.mp4')){const size=fs.statSync(fp).size,m=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');
        if(m){const a=m[1]?+m[1]:0,b=m[2]?Math.min(+m[2],size-1):size-1;res.writeHead(206,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':'bytes '+a+'-'+b+'/'+size,'Content-Length':b-a+1});return fs.createReadStream(fp,{start:a,end:b}).pipe(res)}
        res.writeHead(200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':size});return fs.createReadStream(fp).pipe(res)}
      return send(res,200,fs.readFileSync(fp),TYPES[path.extname(fp)]||'application/octet-stream');
    }
    send(res,405,'method not allowed');
  }catch(e){console.log('오류',e.message);send(res,500,'error')}
});
server.listen(PORT,'127.0.0.1',()=>console.log('AI 테스트 서버: http://127.0.0.1:'+PORT+'/index.html  (끄려면 Ctrl+C)'));
