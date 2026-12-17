// 내 컴퓨터 전용 AI 테스트 서버 (인터넷에 열리지 않음: 127.0.0.1에서만 받음)
// 하는 일: ① 화면 파일 보여 주기 ② /config.js 를 'AI 켬' 상태로 대신 내려 주기(진짜 config.js는 그대로 '연결 안 함')
//          ③ /api/ai 로 온 요청을 queue 폴더에 두고, 하위 에이전트가 쓴 답을 기다렸다가 돌려주기
// 사용: node devserver/server.js
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'), Q=path.join(__dirname,'queue');
fs.mkdirSync(Q,{recursive:true});
const PORT=parseInt(process.env.PORT||'8787',10), WAIT_MS=85000;
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const send=(res,code,body,type)=>{res.writeHead(code,{'Content-Type':type||'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(body)};
function agentAlive(){try{return Date.now()-fs.statSync(path.join(Q,'heartbeat')).mtimeMs<20000}catch(e){return false}}
const server=http.createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://x'); const p=decodeURIComponent(u.pathname);
    if(req.method==='GET'&&p==='/config.js'){
      return send(res,200,"window.HALMANG_CONFIG={aiEnabled:true,endpoint:'/api/ai',timeoutMs:"+(WAIT_MS+5000)+",maxWords:3,features:{recommend:true,wordCard:true},systemPromptFile:'prompts/system-prompt.md'};",TYPES['.js']);
    }
    if(req.method==='GET'&&p==='/api/status') return send(res,200,JSON.stringify({agentAlive:agentAlive()}),TYPES['.json']);
    if(req.method==='POST'&&p==='/api/ai'){
      let body='';for await(const c of req){body+=c;if(body.length>300000)return send(res,413,'too large')}
      let j;try{j=JSON.parse(body)}catch(e){return send(res,400,'bad json')}
      if(!j||(j.feature!=='recommend'&&j.feature!=='word-card'))return send(res,400,'unknown feature');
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
      // 루트의 화면 파일과 images/ 만 보여 줌 (docs, prompts, devserver, .git 등은 안 보임)
      if(!/^\/(images\/)?[A-Za-z0-9._-]+\.(html|js|css|json|png|jpg|svg)$/.test(f)||f.startsWith('/.'))return send(res,404,'not found');
      const fp=path.join(ROOT,f);if(!fp.startsWith(ROOT)||!fs.existsSync(fp))return send(res,404,'not found');
      return send(res,200,fs.readFileSync(fp),TYPES[path.extname(fp)]||'application/octet-stream');
    }
    send(res,405,'method not allowed');
  }catch(e){console.log('오류',e.message);send(res,500,'error')}
});
server.listen(PORT,'127.0.0.1',()=>console.log('AI 테스트 서버: http://127.0.0.1:'+PORT+'/index.html  (끄려면 Ctrl+C)'));
