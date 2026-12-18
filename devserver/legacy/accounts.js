// 가입·로그인·내 기록 (내 컴퓨터 테스트 서버 전용)
// - 가입자와 기록은 devserver/data/ 의 JSON 파일에 저장 (이 폴더는 GitHub에 올라가지 않음)
// - 비밀번호는 scrypt 해시로만 저장 (원문은 저장하지 않음)
// - 로그인 표(세션)는 서버 메모리에만 둠: 서버를 껐다 켜면 다시 로그인해야 함
// - 기록은 항상 '로그인한 사람의 번호'로만 만들고 읽고 지움 (화면이 보낸 사용자 값은 쓰지 않음)
const fs=require('fs'),path=require('path'),crypto=require('crypto');
// 시험용으로 다른 폴더를 쓰고 싶을 때만 환경 변수로 바꿈 (평소에는 아래 기본 위치)
const DIR=process.env.HALMANG_DATA_DIR||path.join(__dirname,'..','data'),UF=path.join(DIR,'users.json'),RF=path.join(DIR,'records.json');
const WORDS_FILE=process.env.HALMANG_WORDS_FILE||path.join(__dirname,'..','..','words.json');
const norm=s=>String(s).replace(/[\s?？!.,]/g,'');
let IDS=new Set(),BYNAME=new Map();
// 단어장이 바뀌면(관리자가 고치면) 새로 읽음: 기록 저장 때 쓰는 '있는 단어 번호' 표를 다시 만듦
function refreshWords(){const W=JSON.parse(fs.readFileSync(WORDS_FILE,'utf8')).words;IDS=new Set(W.map(w=>w.id));BYNAME=new Map(W.map(w=>[norm(w['제주어']),w.id]))}
refreshWords();
const localDate=()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const ROLE_USER='일반',ROLE_ADMIN='관리자';
const roleOf=u=>u&&u['역할']===ROLE_ADMIN?ROLE_ADMIN:ROLE_USER; // 칸이 없는 예전 가입자는 '일반'
const METHOD='scrypt N=16384 r=8 p=1';
const SESSIONS=new Map(),FAILS=new Map();
const SESSION_MS=8*3600*1000,MAX_FAIL=5,LOCK_MS=60000,MAX_REC=300;
fs.mkdirSync(DIR,{recursive:true});

function load(f,key){try{const j=JSON.parse(fs.readFileSync(f,'utf8'));return Array.isArray(j[key])?j[key]:[]}catch(e){return []}}
function save(f,key,arr){ // 쓰다 끊겨도 파일이 깨지지 않게 임시 파일에 쓴 뒤 바꿈
  const tmp=f+'.tmp';fs.writeFileSync(tmp,JSON.stringify({[key]:arr},null,2));fs.renameSync(tmp,f)
}
function hashPw(pw,saltHex){return crypto.scryptSync(pw,Buffer.from(saltHex,'hex'),64,{N:16384,r:8,p:1}).toString('hex')}
function sameHex(a,b){const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&crypto.timingSafeEqual(x,y)}
const DUMMY_SALT=crypto.randomBytes(16).toString('hex');

function json(res,code,obj,extra){res.writeHead(code,Object.assign({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},extra||{}));res.end(JSON.stringify(obj))}
async function body(req){let b='';for await(const c of req){b+=c;if(b.length>20000)throw new Error('big')}return b?JSON.parse(b):{}}
function cookie(req,name){const m=(req.headers.cookie||'').split(/;\s*/).map(x=>x.split('=')).find(x=>x[0]===name);return m?m[1]:null}
function whoami(req){
  const t=cookie(req,'halmang_sid'),s=t&&SESSIONS.get(t);
  if(!s)return null;if(s.exp<Date.now()){SESSIONS.delete(t);return null}
  const u=load(UF,'users').find(x=>x['번호']===s.uid);return u||null;
}
const setCookie=(t,max)=>'halmang_sid='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+max;

function ints(a,max){return Array.isArray(a)&&a.length>=1&&a.length<=max&&a.every(n=>Number.isInteger(n)&&IDS.has(n))?a:null}
function str(s,max){return typeof s==='string'&&s.trim()&&s.length<=max?s.trim():null}
// 종류별로 받을 칸만 골라 담음 (그 밖의 칸은 버림)
function build(kind,b){
  if(kind==='추천'){
    const 길손=str(b['길손 유형'],20),곳=str(b['먼저 쓸 곳'],20),시간=str(b['하루 시간'],20),말=str(b['궁금한 말'],20),번호=ints(b['단어 번호'],3);
    if(!길손||!곳||!시간||!말||!번호||!['규칙','AI'].includes(b['방식']))return null;
    return {'길손 유형':길손,'먼저 쓸 곳':곳,'하루 시간':시간,'궁금한 말':말,'단어 번호':번호,'방식':b['방식']};
  }
  if(kind==='배움'){
    if(typeof b['날짜']!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b['날짜']))return null;
    if(!Array.isArray(b['배운 말'])||b['배운 말'].length>30)return null;
    const 번호=[...new Set(b['배운 말'].map(n=>BYNAME.get(norm(n))).filter(Boolean))];
    if(!번호.length||!Number.isInteger(b['목표'])||b['목표']<1||b['목표']>30)return null;
    const o={'날짜':b['날짜'],'단어 번호':번호,'목표':b['목표']};
    if(Number.isInteger(b['퀴즈 점수'])&&Number.isInteger(b['문항 수']))Object.assign(o,{'퀴즈 점수':b['퀴즈 점수'],'문항 수':b['문항 수']});
    const 틀림=Array.isArray(b['틀린 말'])?b['틀린 말'].filter(n=>IDS.has(n)):[];if(틀림.length)o['틀린 말']=틀림;
    return o;
  }
  if(kind==='찜'){
    if(!Number.isInteger(b['단어 번호'])||!IDS.has(b['단어 번호']))return null;
    const o={'단어 번호':b['단어 번호']};
    if(typeof b['메모']==='string'&&b['메모'].trim()){if(b['메모'].length>100)return null;o['메모']=b['메모'].trim()}
    return o;
  }
  return null;
}
const mine=(r,uid)=>r['사용자']===uid;
const pub=r=>({'번호':r['번호'],'종류':r['종류'],'만든 때':r['만든 때'],'내용':r['내용']});

// true를 돌려주면 이 모듈이 처리한 요청
async function handle(req,res,u,p){
  if(!p.startsWith('/api/'))return false;
  const ROUTES=['/api/signup','/api/login','/api/logout','/api/me','/api/records'];
  if(!ROUTES.some(r=>p===r||p.startsWith('/api/records/')))return false;
  try{
    // 다른 사이트의 글이 대신 보내는 요청을 막기 위해, 바꾸는 요청에는 표시 머리글을 요구함
    if(req.method!=='GET'&&req.headers['x-halmang']!=='1')return json(res,403,{'오류':'허용되지 않은 요청이에요.'}),true;
    if(p==='/api/me'&&req.method==='GET'){const m=whoami(req);return json(res,200,{'로그인':!!m,'아이디':m?m['아이디']:null,'역할':m?roleOf(m):null}),true}
    if(p==='/api/signup'&&req.method==='POST'){
      const b=await body(req),id=typeof b['아이디']==='string'?b['아이디'].trim().toLowerCase():'',pw=b['비밀번호'];
      if(!/^[a-z0-9_]{3,20}$/.test(id))return json(res,400,{'오류':'아이디는 영문 소문자·숫자·밑줄(_) 3~20자로 만들어 주세요.'}),true;
      if(typeof pw!=='string'||pw.length<8||pw.length>64)return json(res,400,{'오류':'비밀번호는 8자 이상 64자 이하로 만들어 주세요.'}),true;
      if(pw===id)return json(res,400,{'오류':'비밀번호를 아이디와 다르게 만들어 주세요.'}),true;
      const users=load(UF,'users');
      if(users.some(x=>x['아이디']===id))return json(res,409,{'오류':'이미 있는 아이디예요.'}),true;
      const salt=crypto.randomBytes(16).toString('hex'),uid='u_'+crypto.randomBytes(8).toString('hex');
      users.push({'번호':uid,'아이디':id,'비밀번호 해시':hashPw(pw,salt),'솔트':salt,'해시 방식':METHOD,'역할':ROLE_USER,'가입일':localDate(),'마지막 로그인':new Date().toISOString()}); // 역할은 가입 화면이 보낸 값과 상관없이 항상 '일반'
      save(UF,'users',users);
      const t=crypto.randomBytes(32).toString('hex');SESSIONS.set(t,{uid,exp:Date.now()+SESSION_MS});
      return json(res,201,{'아이디':id,'역할':ROLE_USER},{'Set-Cookie':setCookie(t,SESSION_MS/1000)}),true;
    }
    if(p==='/api/login'&&req.method==='POST'){
      const b=await body(req),id=typeof b['아이디']==='string'?b['아이디'].trim().toLowerCase():'',pw=typeof b['비밀번호']==='string'?b['비밀번호']:'';
      const key=id+'|'+req.socket.remoteAddress,f=FAILS.get(key);
      if(f&&f.n>=MAX_FAIL&&Date.now()<f.until)return json(res,429,{'오류':'여러 번 틀려서 잠시 막았어요. 1분 뒤에 다시 해 주세요.'}),true;
      const user=load(UF,'users').find(x=>x['아이디']===id);
      const calc=hashPw(pw.slice(0,64),user?user['솔트']:DUMMY_SALT); // 없는 아이디도 같은 시간이 걸리게
      if(!user||!sameHex(calc,user['비밀번호 해시'])){
        const n=(f&&Date.now()<f.until?f.n:0)+1;FAILS.set(key,{n,until:Date.now()+LOCK_MS});
        return json(res,401,{'오류':'아이디나 비밀번호가 맞지 않아요.'}),true;
      }
      FAILS.delete(key);
      {const us=load(UF,'users'),me2=us.find(x=>x['번호']===user['번호']);if(me2){me2['마지막 로그인']=new Date().toISOString();save(UF,'users',us)}}
      const t=crypto.randomBytes(32).toString('hex');SESSIONS.set(t,{uid:user['번호'],exp:Date.now()+SESSION_MS});
      return json(res,200,{'아이디':user['아이디'],'역할':roleOf(user)},{'Set-Cookie':setCookie(t,SESSION_MS/1000)}),true;
    }
    if(p==='/api/logout'&&req.method==='POST'){const t=cookie(req,'halmang_sid');if(t)SESSIONS.delete(t);return json(res,200,{ok:true},{'Set-Cookie':setCookie('',0)}),true}

    // ── 여기부터는 로그인한 사람만 ──
    const me=whoami(req);
    if(!me)return json(res,401,{'오류':'로그인이 필요해요.'}),true;
    if(p==='/api/records'&&req.method==='GET'){
      const list=load(RF,'records').filter(r=>mine(r,me['번호'])).sort((a,b)=>b['만든 때'].localeCompare(a['만든 때'])).map(pub);
      return json(res,200,{'기록':list}),true;
    }
    if(p==='/api/records'&&req.method==='POST'){
      const b=await body(req),kind=b['종류'],내용=build(kind,b['내용']||{});
      if(!내용)return json(res,400,{'오류':'저장할 수 없는 기록이에요.'}),true;
      const all=load(RF,'records'),now=new Date().toISOString();
      if(all.filter(r=>mine(r,me['번호'])).length>=MAX_REC&&!(kind==='배움'||kind==='찜'))return json(res,409,{'오류':'기록이 너무 많아요. 몇 개를 지워 주세요.'}),true;
      let rec;
      if(kind==='배움')rec=all.find(r=>mine(r,me['번호'])&&r['종류']==='배움'&&r['내용']['날짜']===내용['날짜']);
      if(kind==='찜')rec=all.find(r=>mine(r,me['번호'])&&r['종류']==='찜'&&r['내용']['단어 번호']===내용['단어 번호']);
      if(rec){rec['내용']=내용;rec['만든 때']=now}
      else{rec={'번호':'r_'+crypto.randomBytes(8).toString('hex'),'사용자':me['번호'],'종류':kind,'만든 때':now,'내용':내용};all.push(rec)}
      save(RF,'records',all);
      return json(res,201,pub(rec)),true;
    }
    const m=p.match(/^\/api\/records\/(r_[0-9a-f]{16})$/);
    if(m){
      const all=load(RF,'records'),rec=all.find(r=>r['번호']===m[1]&&mine(r,me['번호'])); // 남의 기록은 '없음'으로 답함
      if(!rec)return json(res,404,{'오류':'그런 기록이 없어요.'}),true;
      if(req.method==='GET')return json(res,200,pub(rec)),true;
      if(req.method==='DELETE'){save(RF,'records',all.filter(r=>r!==rec));return json(res,200,{ok:true}),true}
    }
    return json(res,405,{'오류':'지원하지 않는 요청이에요.'}),true;
  }catch(e){
    return json(res,400,{'오류':'요청을 읽지 못했어요.'}),true;
  }
}
// 관리자 기능(admin.js)이 같은 파일·같은 로그인 표를 쓰도록 필요한 것만 내보냄
module.exports={handle,whoami,roleOf,json,body,load,save,UF,RF,DIR,WORDS_FILE,refreshWords,hashPw,METHOD,ROLE_USER,ROLE_ADMIN,SESSIONS};
