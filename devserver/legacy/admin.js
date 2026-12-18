// 관리자 기능 (내 컴퓨터 테스트 서버 전용)
// - 관리자 계정은 가입 화면으로 만들 수 없음: devserver/make-admin.js 로만 만듦 (웹에는 역할을 바꾸는 길이 없음)
// - 모든 /api/admin/ 요청은 맨 앞에서 '지금 로그인한 사람이 관리자인지'를 서버가 users.json 으로 다시 확인함
//   (화면에 메뉴가 보이는지와 상관없이, 일반 회원이 주소를 직접 불러도 403)
// - 응답은 칸을 하나씩 골라 담아서 만듦: 비밀번호 해시·솔트·해시 방식·로그인 표(세션)는 어디에도 실리지 않음
// - 서비스 데이터(words.json)를 바꾸는 요청은 {"확인": true} 가 없으면 받지 않음 (화면의 '한 번 더 확인'과 짝)
// - 관리자가 한 일(고침·추가·삭제·다른 회원 기록 열람)은 devserver/data/admin-log.json 에 남김 (GitHub에 올라가지 않음)
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const A=require('./accounts');
const LOGF=path.join(A.DIR,'admin-log.json'),STATEF=path.join(A.DIR,'admin-state.json');
const MIN_GROUP=Math.max(2,parseInt(process.env.HALMANG_MIN_GROUP||'5',10)); // 이만큼 미만의 사람이 고른 항목은 통계에서 숨김
const KINDS=['추천','배움','찜'];
const OPT={'난이도':['쉬움','보통','어려움'],'상황':['식당','시장','이웃','바다','집'],'어울리는 사용자':['여행자','학생','이주민'],'확인 상태':['확인 필요','확인 완료']};
const MAX_LOG=500;

const ld=d=>{const x=d||new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const isAdmin=u=>A.roleOf(u)===A.ROLE_ADMIN;

// ── 관리자 확인 (모든 요청이 맨 먼저 거침) ──
function guard(req,res){
  if(req.method!=='GET'&&req.headers['x-halmang']!=='1'){A.json(res,403,{'오류':'허용되지 않은 요청이에요.'});return null}
  const me=A.whoami(req);                                  // 지금 users.json 에서 다시 읽음(관리자 자격을 뺏으면 바로 막힘)
  if(!me){A.json(res,401,{'오류':'로그인이 필요해요.'});return null}
  if(!isAdmin(me)){A.json(res,403,{'오류':'관리자만 쓸 수 있어요.'});return null}
  return me;
}

// ── 변경 이력 ──
function logAdd(me,일,대상,전,후){
  const all=A.load(LOGF,'기록');
  all.push({'번호':'l_'+crypto.randomBytes(6).toString('hex'),'때':new Date().toISOString(),'관리자':me['아이디'],'일':일,'대상':대상,'전':전===undefined?null:전,'후':후===undefined?null:후});
  A.save(LOGF,'기록',all.slice(-MAX_LOG));
}

// ── 단어장 읽고 쓰기 ──
function readWords(){return JSON.parse(fs.readFileSync(A.WORDS_FILE,'utf8'))}
function writeWords(j){
  j.meta=j.meta||{};j.meta['개수']=j.words.length;
  const tmp=A.WORDS_FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify(j,null,2)+'\n');fs.renameSync(tmp,A.WORDS_FILE); // 쓰다 끊겨도 단어장이 깨지지 않게
  A.refreshWords();
}
function nextId(j){
  let st={};try{st=JSON.parse(fs.readFileSync(STATEF,'utf8'))}catch(e){}
  let mx=Math.max(0,st['마지막 단어 번호']||0,...j.words.map(w=>w.id));
  for(const r of A.load(A.RF,'records')){const c=r['내용']||{};[].concat(c['단어 번호']||[],c['틀린 말']||[]).forEach(n=>{if(Number.isInteger(n)&&n>mx)mx=n})} // 지운 번호를 새 말이 이어받지 않게
  mx+=1;fs.writeFileSync(STATEF,JSON.stringify({'마지막 단어 번호':mx},null,2));return mx;
}
function usage(){ // 단어 번호별로 그 말이 들어 있는 기록 수
  const u={};for(const r of A.load(A.RF,'records')){const c=r['내용']||{};
    new Set([].concat(c['단어 번호']||[],c['틀린 말']||[])).forEach(n=>{u[n]=(u[n]||0)+1})}
  return u;
}

// ── 단어 칸 검사 (고칠 수 있는 칸만 받고, 나머지 칸은 원래 값을 그대로 둠) ──
const bad=s=>/[<>]/.test(s);
function txt(b,k,max,must){
  const v=b[k]===undefined||b[k]===null?'':b[k];
  if(typeof v!=='string')return {e:k+' 칸을 글자로 써 주세요.'};
  const t=v.trim();
  if(must&&!t)return {e:k+' 칸이 비어 있어요.'};
  if(t.length>max)return {e:k+' 칸은 '+max+'자까지 쓸 수 있어요.'};
  if(bad(t))return {e:k+' 칸에는 < > 를 쓸 수 없어요.'};
  return {v:t};
}
function pick(b,k){
  const v=b[k];
  if(!Array.isArray(v)||!v.length||v.length>OPT[k].length||!v.every(x=>OPT[k].includes(x)))return {e:k+' 칸은 '+OPT[k].join('·')+' 중에서 하나 이상 골라 주세요.'};
  return {v:[...new Set(v)]};
}
function cleanWord(b,old){
  if(!b||typeof b!=='object')return {e:'단어 내용이 없어요.'};
  const o={},E=r=>r.e?r.e:null;let r;
  r=txt(b,'제주어',30,true);if(r.e)return r;o['제주어']=r.v;
  r=txt(b,'다른 표기',30,false);if(r.e)return r;o['다른 표기']=r.v;
  r=txt(b,'표준어 뜻',80,true);if(r.e)return r;o['표준어 뜻']=r.v;
  r=pick(b,'상황');if(r.e)return r;o['상황']=r.v;
  r=txt(b,'예문(제주어)',100,false);if(r.e)return r;o['예문(제주어)']=r.v;
  r=txt(b,'예문 풀이',100,false);if(r.e)return r;o['예문 풀이']=r.v;
  if(!OPT['난이도'].includes(b['난이도']))return {e:'난이도는 쉬움·보통·어려움 중에서 골라 주세요.'};o['난이도']=b['난이도'];
  r=pick(b,'어울리는 사용자');if(r.e)return r;o['어울리는 사용자']=r.v;
  const tg=b['분위기 태그'];
  if(!Array.isArray(tg)||!tg.length||tg.length>8||!tg.every(x=>typeof x==='string'&&x.trim()&&x.trim().length<=10&&!bad(x)))return {e:'분위기 태그는 1~8개, 하나에 10자까지 써 주세요.'};
  o['분위기 태그']=[...new Set(tg.map(x=>x.trim()))];
  if(typeof b['메뉴판·간판에 나오는 말']!=='boolean')return {e:'메뉴판·간판에 나오는 말인지 골라 주세요.'};o['메뉴판·간판에 나오는 말']=b['메뉴판·간판에 나오는 말'];
  r=txt(b,'한 줄 소개',100,true);if(r.e)return r;o['한 줄 소개']=r.v;
  if(!OPT['확인 상태'].includes(b['확인 상태']))return {e:'확인 상태는 확인 필요·확인 완료 중에서 골라 주세요.'};o['확인 상태']=b['확인 상태'];
  r=txt(b,'확인 사유',200,false);if(r.e)return r;o['확인 사유']=r.v;
  if(o['확인 상태']==='확인 완료'&&o['확인 사유'].length<5)return {e:'‘확인 완료’로 바꾸려면 확인 사유 칸에 어떤 자료로 확인했는지(5자 이상) 적어 주세요.'};
  if(!o['확인 사유'])o['확인 사유']='관리자가 넣은 말이라 사전 대조 전이에요.';
  r=txt(b,'사용 장면',100,false);if(r.e)return r;o['사용 장면']=r.v;
  r=txt(b,'높임·대상',60,false);if(r.e)return r;o['높임·대상']=r.v;
  r=txt(b,'예문 출처',60,false);if(r.e)return r;o['예문 출처']=r.v||'없음';
  r=txt(b,'이미지',80,false);if(r.e)return r;
  if(r.v){
    if(!/^images\/[A-Za-z0-9._-]+\.(png|jpg)$/.test(r.v))return {e:'이미지는 images/ 폴더 안의 png·jpg 파일 이름(예: images/welcome.png)으로 써 주세요.'};
    if(!fs.existsSync(path.join(path.dirname(A.WORDS_FILE),r.v)))return {e:'그런 그림 파일이 없어요: '+r.v};
    o['이미지']=r.v;
    r=txt(b,'이미지 출처',60,false);if(r.e)return r;o['이미지 출처']=r.v||'출처 확인 필요';
  }
  // 같은 제주어 중복 막기(띄어쓰기·물음표 무시)
  const n=s=>String(s).replace(/[\s?？!.,]/g,'');
  const j=readWords();
  if(j.words.some(w=>(!old||w.id!==old.id)&&n(w['제주어'])===n(o['제주어'])))return {e:'이미 단어장에 있는 말이에요: '+o['제주어']};
  // 화면에서 다루지 않는 칸(대조 결과, 추가 묶음 등)은 원래 값을 그대로 둠
  if(old){
    const m={};for(const k of Object.keys(old)){if(k in o)m[k]=o[k];else if(k==='이미지'||k==='이미지 출처'){} /* 이미지를 지웠으면 같이 지움 */ else m[k]=old[k]}
    for(const k of Object.keys(o))if(!(k in m))m[k]=o[k];
    return {v:m};
  }
  const m={id:0};Object.assign(m,o);
  m['확인 우선순위']='일반';m['추가 정보 확인']='확인 필요';
  m['추가 정보 사유']='관리자가 직접 넣은 말이라 제주어사전·제주학연구센터 자료로 대조 전입니다.';
  return {v:m};
}
function diff(a,b){const d={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))if(JSON.stringify((a||{})[k])!==JSON.stringify((b||{})[k]))d[k]=[(a||{})[k]===undefined?null:a[k],(b||{})[k]===undefined?null:b[k]];return d}

// ── 회원 ──
function memberView(u,recs){
  const mine=recs.filter(r=>r['사용자']===u['번호']),c={};KINDS.forEach(k=>c[k]=mine.filter(r=>r['종류']===k).length);c['합계']=mine.length;
  // 칸을 하나씩 골라 담음: 비밀번호 해시·솔트·해시 방식은 여기 없음
  return {'번호':u['번호'],'아이디':u['아이디'],'역할':A.roleOf(u),'가입일':u['가입일']||null,'마지막 로그인':u['마지막 로그인']||null,'기록 수':c};
}
function recView(r){
  const c=JSON.parse(JSON.stringify(r['내용']||{}));
  if(c['메모']!==undefined){delete c['메모'];c['메모 있음']=true} // 회원이 쓴 자유 글(메모)은 관리자에게도 보이지 않음
  return {'번호':r['번호'],'종류':r['종류'],'만든 때':r['만든 때'],'내용':c};
}

// ── 통계 ──
function dist(map,names){ // map: 항목 → 그 항목을 고른 서로 다른 회원들의 집합. MIN_GROUP 명 미만은 숨김
  return [...map.entries()].filter(([,s])=>s.size>=MIN_GROUP).map(([k,s])=>({'항목':names?names(k):k,'회원 수':s.size})).sort((a,b)=>b['회원 수']-a['회원 수']||String(a['항목']).localeCompare(String(b['항목']))).slice(0,10);
}
function stats(){
  const users=A.load(A.UF,'users'),all=A.load(A.RF,'records');
  const gen=users.filter(u=>!isAdmin(u)),gids=new Set(gen.map(u=>u['번호'])),recs=all.filter(r=>gids.has(r['사용자']));
  const W=new Map(readWords().words.map(w=>[w.id,w['제주어']]));
  const add=(m,k,uid)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(uid)};
  const type=new Map(),method=new Map(),fav=new Map();
  for(const r of recs){const c=r['내용']||{};
    if(r['종류']==='추천'){add(type,c['길손 유형'],r['사용자']);add(method,c['방식']==='AI'?'AI':'점수 규칙',r['사용자'])}
    if(r['종류']==='찜')add(fav,c['단어 번호'],r['사용자']);
  }
  const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(ld(d))}
  const kc={};KINDS.forEach(k=>kc[k]=recs.filter(r=>r['종류']===k).length);
  return {
    '회원':{'전체':users.length,'일반':gen.length,'관리자':users.length-gen.length},
    '기록':Object.assign(kc,{'합계':recs.length}),
    '날짜별':days.map(d=>({'날짜':d,'가입':gen.filter(u=>u['가입일']===d).length,'기록':recs.filter(r=>ld(new Date(r['만든 때']))===d).length})),
    '길손 유형':dist(type),'추천 방식':dist(method),'많이 찜한 말':dist(fav,id=>W.has(id)?W.get(id):'(삭제된 말)'),
    '숨김 기준':MIN_GROUP,
    '안내':'일반 회원의 기록만 센 값이에요(관리자 기록은 뺌). 항목별 분포는 '+MIN_GROUP+'명 이상이 고른 것만 보여 줘요.'
  };
}

async function handle(req,res,u,p){
  if(!(p==='/api/admin'||p.startsWith('/api/admin/')))return false;
  try{
    const me=guard(req,res);if(!me)return true;
    const J=(c,o)=>(A.json(res,c,o),true);
    if(req.method==='GET'&&p==='/api/admin/members'){
      const recs=A.load(A.RF,'records');
      return J(200,{'회원':A.load(A.UF,'users').map(x=>memberView(x,recs)).sort((a,b)=>String(b['가입일']).localeCompare(String(a['가입일']))||a['아이디'].localeCompare(b['아이디']))});
    }
    let m=p.match(/^\/api\/admin\/members\/(u_[0-9a-f]{16})\/records$/);
    if(m&&req.method==='GET'){
      const users=A.load(A.UF,'users'),t=users.find(x=>x['번호']===m[1]);
      if(!t)return J(404,{'오류':'그런 회원이 없어요.'});
      const recs=A.load(A.RF,'records');
      logAdd(me,'기록 열람',{'회원':t['아이디']});
      return J(200,{'회원':memberView(t,recs),'기록':recs.filter(r=>r['사용자']===t['번호']).sort((a,b)=>b['만든 때'].localeCompare(a['만든 때'])).map(recView)});
    }
    if(req.method==='GET'&&p==='/api/admin/stats')return J(200,stats());
    if(req.method==='GET'&&p==='/api/admin/log')return J(200,{'기록':A.load(LOGF,'기록').slice(-100).reverse()});

    // ── 서비스 데이터(단어장) ──
    if(req.method==='GET'&&p==='/api/admin/words'){const j=readWords();return J(200,{'단어':j.words,'쓰인 기록':usage(),'선택지':OPT})}
    if(req.method==='POST'&&p==='/api/admin/words'){
      const b=await A.body(req);if(b['확인']!==true)return J(400,{'오류':'확인 없이는 단어장을 바꿀 수 없어요.'});
      const c=cleanWord(b['단어']);if(c.e)return J(400,{'오류':c.e});
      const j=readWords();c.v.id=nextId(j);j.words.push(c.v);writeWords(j);
      logAdd(me,'단어 추가',{'단어 번호':c.v.id,'제주어':c.v['제주어']},null,c.v);
      return J(201,{'단어':c.v});
    }
    m=p.match(/^\/api\/admin\/words\/(\d{1,6})$/);
    if(m&&(req.method==='PUT'||req.method==='DELETE')){
      const id=parseInt(m[1],10),b=await A.body(req);
      if(b['확인']!==true)return J(400,{'오류':'확인 없이는 단어장을 바꿀 수 없어요.'});
      const j=readWords(),i=j.words.findIndex(w=>w.id===id);
      if(i<0)return J(404,{'오류':'그런 단어가 없어요.'});
      const old=j.words[i];
      if(req.method==='PUT'){
        const c=cleanWord(b['단어'],old);if(c.e)return J(400,{'오류':c.e});
        c.v.id=id;const d=diff(old,c.v);
        if(!Object.keys(d).length)return J(400,{'오류':'바뀐 곳이 없어요.'});
        j.words[i]=c.v;writeWords(j);
        logAdd(me,'단어 수정',{'단어 번호':id,'제주어':old['제주어']},Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v[0]])),Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v[1]])));
        return J(200,{'단어':c.v,'바뀐 칸':Object.keys(d)});
      }
      const n=usage()[id]||0;
      j.words.splice(i,1);writeWords(j);
      logAdd(me,'단어 삭제',{'단어 번호':id,'제주어':old['제주어'],'쓰인 기록 수':n},old,null);
      return J(200,{ok:true,'쓰인 기록 수':n});
    }
    return J(404,{'오류':'그런 관리자 요청은 없어요.'});
  }catch(e){
    return A.json(res,400,{'오류':'요청을 읽지 못했어요.'}),true;
  }
}
module.exports={handle};
