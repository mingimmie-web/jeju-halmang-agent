/* 오른쪽 아래 '할망에게 물어보기' 대화 아이콘 + 작은 대화창
   - 화면마다 <script src="chat-widget.js" defer></script> 한 줄만 넣으면 떠요.
   - 질문에 답만 하는 챗봇이에요(되묻지 않고, 계획을 짜 주지 않음). 답의 근거는 words.json(단어장)뿐이에요.
   - AI 응답이 있으면 AI 답을 보여 주고, AI 연결이 없거나 실패하면 같은 버튼·같은 흐름으로 단어장에서 바로 찾은 규칙 기반 답을 보여 줘요.
   - 대화 내용은 이 탭이 열려 있는 동안(sessionStorage)만 남아요. */
(function(){
  if(window.__halmangWidget)return;window.__halmangWidget=true;
  function start(){
    var CFG=window.HALMANG_CONFIG||{aiEnabled:false};
    var ON=!!(CFG.aiEnabled&&CFG.endpoint&&!(CFG.features&&CFG.features.chat===false));
    var host=document.createElement('div');host.id='halmang-widget';document.body.appendChild(host);
    var root=host.attachShadow({mode:'open'});
    root.innerHTML='<style>'+
      ':host{all:initial}'+
      '*{box-sizing:border-box}'+
      '.w{--sea:#2E2016;--tang:#FF9A4D;--cream:#EAF6FB;--sand:#DDEFF7;--acc:#B5460C;--soft:#6E5A4B;--line:#D5E9F2;--t100:#FFE3CC;font-family:"Gothic A1","Malgun Gothic",Arial,sans-serif;font-size:16px;line-height:1.55;color:var(--sea);word-break:keep-all;overflow-wrap:break-word}'+
      '.fab{position:fixed;right:16px;bottom:var(--b,16px);z-index:2147483000;width:68px;height:68px;border-radius:50%;border:3px solid #fff;background:var(--tang);overflow:hidden;padding:0;color:var(--sea);cursor:pointer;display:grid;place-items:center;box-shadow:0 8px 20px rgba(232,100,28,.35)}'+
      '.fab:hover{filter:brightness(1.05)}.fab svg{width:30px;height:30px}.fab .hf{width:100%;height:100%;object-fit:cover;object-position:58% 18%;display:block;background:#FFE3CC}'+
      '.tip{position:fixed;right:96px;bottom:calc(var(--b,16px) + 12px);z-index:2147483000;max-width:min(230px,calc(100vw - 120px));background:#fff;color:var(--sea);border-radius:18px 18px 4px 18px;padding:10px 34px 10px 14px;box-shadow:0 8px 22px rgba(31,95,153,.22);font-weight:700;font-size:15px;line-height:1.4}'+
      '.tip[hidden]{display:none}.tip small{display:block;font-weight:400;font-size:12.5px;color:var(--soft)}'+
      '.tipx{position:absolute;top:2px;right:2px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:var(--soft);font-size:20px;line-height:1;cursor:pointer}.tipx:hover{background:var(--cream)}'+
      '.hd .who{display:flex;align-items:center;gap:10px;min-width:0}.hd .hi{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover;object-position:58% 18%;background:#FFE3CC;border:2px solid var(--tang)}.hd small{display:block;font-family:"Gothic A1",sans-serif;font-size:13px;color:var(--soft);line-height:1.2}'+
      '.fab .x{display:none}.fab[aria-expanded=true] .c{display:none}.fab[aria-expanded=true] .x{display:block}'+
      '.fab:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}'+
      '.panel{position:fixed;right:16px;bottom:calc(var(--b,16px) + 72px);z-index:2147483001;width:360px;height:min(520px,calc(100vh - var(--b,16px) - 96px));background:var(--cream);border:0;border-radius:26px;box-shadow:0 18px 48px rgba(31,95,153,.28);display:flex;flex-direction:column;overflow:hidden}'+
      '.panel[hidden]{display:none}'+
      '.hd{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;color:var(--sea);padding:10px 10px 10px 16px;border-bottom:1px solid var(--line)}'+
      '.hd b{font-family:"Jua","Gothic A1",sans-serif;font-weight:400;font-size:19px;color:#D9580F}'+
      '.close{font:inherit;font-size:26px;line-height:1;width:44px;height:44px;border:0;border-radius:14px;background:var(--cream);color:var(--sea);cursor:pointer}'+
      '.close:hover{background:var(--t100)}'+
      '.log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px}'+
      '.m{display:flex;gap:8px;align-items:flex-end}.m.me{justify-content:flex-end}'+
      '.face{flex:none;width:34px;height:34px;border-radius:50%;background:#FFE3CC;overflow:hidden;border:2px solid var(--tang)}.face img{width:100%;height:100%;object-fit:cover;object-position:58% 18%;display:block}'+
      '.bub{max-width:82%;padding:8px 12px;border-radius:16px;white-space:pre-wrap;font-size:15.5px}'+
      '.bot .bub{background:#fff;box-shadow:0 3px 10px rgba(31,95,153,.08);border-bottom-left-radius:6px}'+
      '.me .bub{background:var(--tang);color:var(--sea);border-bottom-right-radius:6px}'+
      '.bub.err{background:#FFF1B8;color:#7A5A00}.bub.wait{color:var(--soft)}'+
      '.dots i{display:inline-block;width:6px;height:6px;margin-left:3px;border-radius:50%;background:var(--soft);animation:d 1.2s infinite ease-in-out}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}'+
      '@keyframes d{0%,80%,100%{opacity:.25}40%{opacity:1}}@media (prefers-reduced-motion:reduce){.dots i{animation:none;opacity:.6}}'+
      '.chips{display:flex;flex-wrap:wrap;gap:8px;margin-left:42px}'+
      '.chip{font:inherit;font-size:15.5px;font-weight:700;border:2px solid var(--line);background:#fff;color:var(--sea);border-radius:999px;padding:8px 15px;cursor:pointer;min-height:46px}'+
      '.chip:hover{border-color:var(--tang)}.chip.more{background:var(--t100);border-color:var(--t100)}'+
      '.acts{display:flex;flex-wrap:wrap;gap:6px;margin-left:38px}'+
      '.act{font:inherit;font-size:14px;font-weight:700;border:1.5px solid var(--tang);background:var(--t100);color:var(--acc);border-radius:999px;padding:5px 12px;cursor:pointer;min-height:38px}'+
      '.act[aria-pressed=true]{background:var(--tang);color:var(--sea)}'+
      '.note{flex:none;margin:0;padding:0 14px 6px;font-size:12.5px;color:var(--soft)}'+
      'form{flex:none;display:flex;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid var(--line)}'+
      'input{flex:1;min-width:0;font:inherit;min-height:46px;padding:0 12px;border:1.5px solid var(--line);border-radius:16px;background:var(--cream);color:var(--sea)}'+
      '.send{font:inherit;font-weight:700;min-height:46px;padding:0 18px;border-radius:16px;border:0;background:var(--tang);color:var(--sea);cursor:pointer}'+
      '.send[disabled],input[disabled]{opacity:.5;cursor:not-allowed}'+
      '@media (max-width:600px){.panel{left:8px;right:8px;top:8px;bottom:8px;width:auto;height:auto;border-radius:18px}.fab[aria-expanded=true]{display:none}}'+
      '</style>'+
      '<div class="w">'+
      '<button class="fab" type="button" id="fab" aria-label="할망에게 물어보기 열기" aria-expanded="false" aria-controls="panel">'+
        '<img class="c hf" src="images/halmang/hello-s.png" alt="" width="68" height="68">'+
        '<svg class="x" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8L8 24" stroke="#2E2016" stroke-width="3.5" stroke-linecap="round"/></svg>'+
      '</button>'+
      '<div class="tip" id="tip" role="note" hidden>궁금한 제주어 있어? 물어봐!<small>누르면 할망이 답해 줘요</small><button class="tipx" type="button" id="tipx" aria-label="안내 말풍선 닫기">×</button></div>'+
      '<section class="panel" id="panel" role="dialog" aria-label="할망에게 물어보기" hidden>'+
        '<div class="hd"><div class="who"><img class="hi" src="images/halmang/hello-s.png" alt="" width="44" height="44"><div><b>할망에게 물어보기</b><small>뭐든 물어봐! 제주어 뜻을 알려 줄게</small></div></div><button class="close" type="button" id="x" aria-label="대화창 닫기">×</button></div>'+
        '<div class="log" id="log" role="log" aria-live="polite" aria-label="대화"></div>'+
        '<p class="note" id="note"></p>'+
        '<form id="f" autocomplete="off"><label for="q" style="position:absolute;left:-9999px">궁금한 제주어 물어보기</label><input id="q" type="text" maxlength="200" placeholder="예: 그림자, 지름떡, 고맙수다 뜻은?"><button class="send" id="send" type="submit">보내기</button></form>'+
      '</section></div>';
    var $=function(s){return root.querySelector(s)};
    var fab=$('#fab'),panel=$('#panel'),log=$('#log'),q=$('#q'),send=$('#send'),noteEl=$('#note');
    var busy=false,ALLOW=null,WORDS=null,HIST=[],MSGS=[],chipsEl=null,lastWord=null,pg=0;
    var KEY='halmang-chat';
    /* 아래 안내의 앞부분: 단어장을 읽은 뒤 '확인 완료' 개수로 바꿔요(읽기 전에는 일반 문장) */
    var NOTE_W='뜻을 사전에서 확인한 단어도 있고, 아직 확인 전인 단어도 있어요.';
    function NOTE_AI(){return NOTE_W+' 답은 AI가 단어장만 보고 쓴 거예요.'}
    function NOTE_RULE(){return NOTE_W+' 지금은 AI 없이 단어장에서 바로 찾아 답해요.'}
    function NOTE_FALL(){return 'AI 연결이 안 돼서 단어장에서 바로 찾아 답했어요. '+NOTE_W}
    noteEl.textContent=ON?NOTE_AI():NOTE_RULE();
    var NONE='저장된 정보에는 없어요.';
    var PLAN='나는 물어보는 말에 답만 해요. 코스나 계획은 짜 주지 않아요.';
    var CHECK=' (사전 확인 전이에요)';
    /* 단어마다 확인 상태에 맞는 꼬리말. 사전으로 확인한 건 '뜻'뿐이라, 다른 내용(쓰는 때·높임·예문 등)은 확인 전이라고 말해요 */
    function isOK(w){return w&&w['확인 상태']==='확인 완료'}
    function chk(w,it){if(!isOK(w))return CHECK;return it==='mean'?' (뜻은 사전에서 확인했어요)':' (뜻은 사전에서 확인했지만, 이 내용은 아직 확인 전이에요)'}

    /* 아이콘 위치: 휴대폰 화면 아래 메뉴 탭이 있으면 그 위로 */
    function place(){
      var b=16,nav=document.querySelector('.top nav');
      if(nav){var cs=getComputedStyle(nav);if(cs.position==='fixed'&&cs.top!=='0px')b=Math.max(16,Math.round(window.innerHeight-nav.getBoundingClientRect().top)+12)}
      host.style.setProperty('--b',b+'px');root.querySelector('.w').style.setProperty('--b',b+'px');
    }
    place();window.addEventListener('resize',place);

    function save(){try{sessionStorage.setItem(KEY,JSON.stringify({m:MSGS.slice(-30),h:HIST.slice(-6)}))}catch(e){}}
    function add(who,text,cls,keep){
      var m=document.createElement('div');m.className='m '+who;
      if(who==='bot'){var f=document.createElement('div');f.className='face';f.setAttribute('aria-hidden','true');var fi=document.createElement('img');fi.src='images/halmang/hello-s.png';fi.alt='';f.appendChild(fi);m.appendChild(f)}
      var b=document.createElement('div');b.className='bub'+(cls?' '+cls:'');
      if(typeof text==='string')b.textContent=text;else b.appendChild(text);
      m.appendChild(b);log.appendChild(m);log.scrollTop=log.scrollHeight;
      if(keep&&typeof text==='string'){MSGS.push({who:who,text:text,cls:cls||''});save()}
      return m;
    }

    /* ── 버튼(칩): AI가 있든 없든 똑같이 나와요 ── */
    function setChips(list){
      if(chipsEl&&chipsEl.parentNode)chipsEl.parentNode.removeChild(chipsEl);
      chipsEl=document.createElement('div');chipsEl.className='chips';
      list.forEach(function(c){
        var b=document.createElement('button');b.type='button';b.className='chip'+(c.more?' more':'');b.textContent=c.t;
        b.addEventListener('click',c.fn||function(){ask(c.q||c.t)});chipsEl.appendChild(b);
      });
      log.appendChild(chipsEl);log.scrollTop=log.scrollHeight;
    }
    function mainChips(){
      setChips([{t:'오늘의 제주어'},{t:'고맙수다 뜻은?'},{t:'식당에서 쓰는 말은?'},{t:'메뉴판에서 보이는 말은?'},{t:'제일 쉬운 말은?'},{t:'단어 하나 고르기',more:true,fn:function(){pick(0)}}]);
    }
    function followChips(){
      setChips([{t:'어디서 써?',q:'그건 어디서 쓰는 말이야?'},{t:'난이도는?',q:'그건 난이도가 어때?'},{t:'누구에게 써?',q:'그건 누구에게 쓰는 말이야?'},{t:'예문 보여 줘'},{t:'다른 말 고르기',more:true,fn:function(){pick(0)}}]);
    }
    function pick(n){ /* 단어를 8개씩 버튼으로 보여 주기 */
      if(!WORDS){add('bot','단어장을 불러오지 못했어요.','err');return}
      var order=WORDS.slice().sort(function(a,b){return (b['메뉴판·간판에 나오는 말']?1:0)-(a['메뉴판·간판에 나오는 말']?1:0)||a.id-b.id});
      if(n>=order.length)n=0;pg=n;
      var part=order.slice(n,n+8);
      add('bot','궁금한 말을 골라 봐. ('+(n+1)+'~'+(n+part.length)+' / '+order.length+')');
      var list=part.map(function(w){return {t:w['제주어'],q:w['제주어']+'의 뜻은?'}});
      list.push({t:n+8<order.length?'다른 말 보기':'처음부터 보기',more:true,fn:function(){pick(n+8)}});
      list.push({t:'그만 고르기',more:true,fn:mainChips});
      setChips(list);
    }

    /* ── 찾은 단어를 찜하거나 오늘 배운 말에 담는 버튼 ── */
    var actsEl=null;
    function learnedList(){try{var v=JSON.parse(localStorage.getItem('learned')||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
    function actions(w){
      if(actsEl&&actsEl.parentNode)actsEl.parentNode.removeChild(actsEl);
      actsEl=document.createElement('div');actsEl.className='acts';
      var A=window.HalmangAccount;
      if(A&&A.serverOn&&A.serverOn()&&w.id>0){
        var fb=document.createElement('button');fb.type='button';fb.className='act';
        function setFav(on){fb.textContent=on?'♥ 찜했어요':'♡ 찜하기';fb.setAttribute('aria-pressed',on?'true':'false');fb.setAttribute('aria-label',w['제주어']+(on?' 찜했어요. 누르면 찜을 취소해요':' 찜하기'))}
        setFav(false);A.isFav(w.id).then(setFav);
        fb.addEventListener('click',function(){fb.disabled=true;A.toggleFav(w.id).then(function(on){fb.disabled=false;if(on===null)return;setFav(on)},function(){fb.disabled=false})});
        actsEl.appendChild(fb);
      }
      var lb=document.createElement('button');lb.type='button';lb.className='act';
      function setLearn(on){lb.textContent=on?'✓ 배운 말에 담았어요':'오늘 배운 말에 담기';lb.setAttribute('aria-pressed',on?'true':'false')}
      setLearn(learnedList().indexOf(w['제주어'])>-1);
      lb.addEventListener('click',function(){
        var L=learnedList();if(L.indexOf(w['제주어'])<0){L.push(w['제주어']);try{localStorage.setItem('learned',JSON.stringify(L))}catch(e){}}
        setLearn(true);try{window.dispatchEvent(new Event('halmang-learned'))}catch(e){}
      });
      actsEl.appendChild(lb);
      log.appendChild(actsEl);log.scrollTop=log.scrollHeight;
    }

    /* ── 규칙 기반 답: 단어장(words.json)에서 바로 찾기 ── */
    function josa(w,a,b){var c=w.charCodeAt(w.length-1);if(c<0xAC00||c>0xD7A3)return b;return (c-0xAC00)%28?a:b}
    function ida(v){return josa(String(v),'이','')}
    function norm(s){return String(s||'').replace(/[\s「」'"’‘“”?？!.,~]/g,'')}
    function forms(w){var f=[w['제주어']];String(w['다른 표기']||'').split(/[,·\/]\s*/).forEach(function(x){if(x.trim())f.push(x.trim())});return f}
    function findWord(text){
      if(!WORDS)return null;var t=norm(text),best=null,bl=0;
      WORDS.forEach(function(w){forms(w).forEach(function(f){var n=norm(f);if(n.length>=1&&t.indexOf(n)>-1&&n.length>bl){best=w;bl=n.length}})});
      return best;
    }
    /* AI 답에서 「」로 감싼 첫 단어를 단어장에서 찾기 (비슷한 말을 알려 줄 때 찜 버튼을 그 단어에 달아요) */
    function bracketWord(text){
      if(!WORDS)return null;var m=/「([^」]+)」/.exec(String(text||''));if(!m)return null;var k=norm(m[1]),hit=null;
      WORDS.forEach(function(w){if(!hit&&forms(w).some(function(f){return norm(f)===k}))hit=w});
      return hit;
    }
    function intent(t){
      if(/예문|문장|말로\s*어떻게/.test(t))return 'ex';
      if(/누구|높임|존댓|어른|손윗|웃어른/.test(t))return 'who';
      if(/난이도|어려|어렵|쉬워|쉬운가|쉬워요/.test(t))return 'diff';
      if(/어디|언제|상황|장면|어떤\s*때/.test(t))return 'where';
      if(/분위기|태그|느낌/.test(t))return 'tag';
      return 'mean';
    }
    function wordAnswer(w,it){
      var j=w['제주어'],jt='「'+j+'」';
      if(it==='ex'){var e=w['예문(제주어)'];if(!e)return NONE;return jt+josa(j,'은','는')+' 이런 문장에 나온단다. "'+e+'"'+(w['예문 풀이']?'('+w['예문 풀이']+')':'')+chk(w,'ex')}
      if(it==='who'){var h=w['높임·대상'];if(!h)return NONE;return jt+'의 높임·대상은 \''+h+'\''+ida(h)+'라고 적혀 있단다.'+chk(w,'who')}
      if(it==='diff'){var d=w['난이도'];if(!d)return NONE;return jt+'의 난이도는 \''+d+'\''+ida(d)+'란다.'+chk(w,'diff')}
      if(it==='where'){var s=(w['상황']||[]).join('·'),u=w['사용 장면'];if(!s&&!u)return NONE;return jt+josa(j,'은','는')+' '+(s?s+'에서 쓰는 말이란다.':'')+(u?' 쓰는 때는 \''+u+'\''+ida(u)+'야.':'')+chk(w,'where')}
      if(it==='tag'){var t=(w['분위기 태그']||[]).join('·');if(!t)return NONE;return jt+'의 분위기 태그는 '+t+'이란다.'+chk(w,'tag')}
      var m=w['표준어 뜻'];if(!m)return NONE;
      var out=jt+josa(j,'은','는')+' \''+m+'\''+ida(m)+'라는 뜻이란다.';
      if(w['상황']&&w['상황'].length)out+=' '+w['상황'].join('·')+'에서 쓰는 말이야.';
      if(w['난이도'])out+=' 난이도는 '+w['난이도']+'이야.';
      return out+chk(w,'mean');
    }
    function listAnswer(label,items){
      if(!items.length)return NONE;
      var shown=items.slice(0,5),ok=shown.filter(isOK).length;
      var lines=shown.map(function(w){return '· '+w['제주어']+' — '+w['표준어 뜻']+(ok&&ok<shown.length&&isOK(w)?' ✓':'')});
      var tail=!ok?CHECK.trim():ok===shown.length?'(모두 뜻을 사전에서 확인한 말이에요)':'(✓ 표시는 뜻을 사전에서 확인한 말이에요. 나머지는 사전 확인 전이에요)';
      return label+' 찾아봤단다.\n'+lines.join('\n')+(items.length>5?'\n5개만 말해 줄게.':'')+'\n'+tail;
    }
    function ruleAnswer(text){
      var t=String(text||'');
      if(/코스|일정|계획|짜\s*줘|짜줘|시간표/.test(t))return {text:PLAN};
      if(!WORDS)return {text:'단어장을 불러오지 못해서 지금은 답할 수 없어요.',err:true};
      if(/오늘의\s*제주어|아무\s*말\s*(이나)?\s*(알려|골라)/.test(t)){var dn=Math.floor(Date.now()/86400000),tw=WORDS[dn%WORDS.length];return {text:'오늘은 이 말을 알려 줄게. '+wordAnswer(tw,'mean'),word:tw}}
      var w=findWord(t),it=intent(t);
      if(/가격|값이|얼마|유래|어원|맛있|맛은|맛이|칼로리|파는\s*곳|어디서\s*(팔|사|파)|영업|주소|사진|만드는\s*법|레시피/.test(t))return {text:NONE,word:w};
      if(w)return {text:wordAnswer(w,it),word:w};
      if(lastWord&&it!=='mean')return {text:wordAnswer(lastWord,it),word:lastWord};
      /* 조건을 모두 겹쳐서 찾기: 곳 + 쉬운 + 메뉴판 + 인사 + 음식 */
      var fl=[],lab=[],place=/(식당|시장|바다|집|이웃|나들이)/.exec(t);
      if(place){fl.push(function(x){return (x['상황']||[]).indexOf(place[1])>-1});lab.push([place[1],place[1]+'에서 쓰는 말을'])}
      if(/쉬운|쉬움|쉬워/.test(t)){fl.push(function(x){return x['난이도']==='쉬움'});lab.push(['쉬운','쉬운 말을'])}
      if(/메뉴판|간판/.test(t)){fl.push(function(x){return x['메뉴판·간판에 나오는 말']});lab.push(['메뉴판','메뉴판에서 보이는 말을'])}
      if(/인사/.test(t)){fl.push(function(x){return (x['분위기 태그']||[]).indexOf('인사')>-1});lab.push(['인사','인사하는 말을'])}
      if(/음식|먹는|국수|떡/.test(t)){fl.push(function(x){return (x['분위기 태그']||[]).indexOf('음식')>-1});lab.push(['음식','음식 이름을'])}
      if(fl.length&&/말|쓰는|뭐|알려|목록|보이|있/.test(t)){
        var items=WORDS.filter(function(x){return fl.every(function(g){return g(x)})});
        var label=lab.length===1?lab[0][1]:'조건('+lab.map(function(x){return x[0]}).join('·')+')에 맞는 말을';
        return {text:listAnswer(label,items)};
      }
      /* 이름 일부나 우리말 뜻으로 찾기: '지름', '그림자'처럼 짧게 써도 찾아요 */
      var toks=(t.match(/[가-힣]{2,}/g)||[]).filter(function(x){return !/^(제주어|제주어로|제주말|제주말로|무슨|뜻이|뜻은|뭐야|뭐예요|알려|알려줘|찾아|찾아줘|있어|있나|어떻게|단어|말이야|뭐라고)$/.test(x)});
      if(toks.length){
        var vs=[];toks.forEach(function(k){[k,k.length>=3?k.slice(0,-1):'',k.length>=4?k.slice(0,-2):''].forEach(function(v){if(v.length>=2&&vs.indexOf(v)<0)vs.push(v)})});
        var hits=WORDS.filter(function(x){return vs.some(function(k){return forms(x).some(function(f){return norm(f).indexOf(k)>-1})||String(x['표준어 뜻']||'').indexOf(k)>-1})});
        if(hits.length===1)return {text:wordAnswer(hits[0],'mean'),word:hits[0]};
        if(hits.length>1)return {text:'이런 말이 있단다. 궁금한 말을 눌러 봐.'+(hits.length>6?' ('+hits.length+'개 중 6개만 보여 줄게)':''),cands:hits.slice(0,6)};
      }
      if(/^(안녕|하이|hello|hi)/i.test(t.trim()))return {text:'어서 오렴, 길손이구나. 궁금한 제주어를 물어봐.'};
      return {text:NONE};
    }

    function restore(){
      var saved=null;try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){}
      add('bot','혼저옵서예! 나는 숨비 할망이여. 궁금한 제주어를 물어봐요.');
      if(saved&&saved.m&&saved.m.length){saved.m.forEach(function(x){add(x.who,x.text,x.cls)});MSGS=saved.m;HIST=saved.h||[]}
      mainChips();
    }
    restore();

    /* 단어장: Supabase에서 읽고(관리자가 고친 내용이 반영돼요), 안 되거나 연결 도우미가 없는 화면이면 words.json */
    (window.HalmangSB?window.HalmangSB.loadWords():fetch('words.json').then(function(r){return r.json()}).then(function(d){return d.words})).then(function(list){
      WORDS=list;var a=[];list.forEach(function(w){[w['제주어'],w['다른 표기'],w['예문(제주어)']].forEach(function(s){if(s)a.push(s)})});
      a.sort(function(x,y){return y.length-x.length});ALLOW=a;
      var nOK=list.filter(isOK).length;
      NOTE_W=!nOK?'단어는 모두 사전 확인 전이에요.':'단어 '+list.length+'개 중 '+nOK+'개는 뜻을 사전에서 확인했어요.';
      if(!HIST.length)noteEl.textContent=ON?NOTE_AI():NOTE_RULE();
    }).catch(function(){WORDS=null;ALLOW=null});

    function validAI(r){
      if(!r||typeof r.answer!=='string'||!r.answer.trim()||r.answer.length>700||!ALLOW)return null;
      var t=r.answer;ALLOW.forEach(function(s){t=t.split(s).join('')});
      if(/(수다|우꽈|수광|읍서|쿠다|햄수|마씸|마씀)/.test(t))return null;
      return r.answer.trim();
    }
    function done(text,asked,aiUsed,cls,word){
      add('bot',text,cls,true);
      HIST.push({role:'user',text:asked},{role:'bot',text:text});save();
      noteEl.textContent=aiUsed?NOTE_AI():(ON?NOTE_FALL():NOTE_RULE());
      var w=word||findWord(asked)||(cls?null:(bracketWord(text)||findWord(text.slice(0,24))));
      if(w)lastWord=w;
      if(actsEl&&actsEl.parentNode){actsEl.parentNode.removeChild(actsEl);actsEl=null}
      if(w&&!cls&&text!==NONE&&text!==PLAN){actions(w);followChips()}else{if(text===NONE&&!w)add('bot','이렇게 물어봐 볼래? 아래 버튼을 눌러도 돼.');mainChips()}
      busy=false;send.disabled=false;q.disabled=false;if(!panel.hidden)q.focus();
    }
    function ask(text){
      text=(text||'').trim();if(busy)return;
      if(!text){add('bot','궁금한 제주어를 써 주거나 아래 버튼을 눌러 봐.');q.focus();return}
      if(chipsEl&&chipsEl.parentNode){chipsEl.parentNode.removeChild(chipsEl);chipsEl=null}
      if(actsEl&&actsEl.parentNode){actsEl.parentNode.removeChild(actsEl);actsEl=null}
      add('me',text,'',true);q.value='';
      busy=true;send.disabled=true;q.disabled=true;
      var w=document.createElement('span');w.innerHTML='생각하는 중<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
      w.setAttribute('role','status');var wm=add('bot',w,'wait');
      function rule(){
        var r=ruleAnswer(text);
        setTimeout(function(){if(wm.parentNode)wm.parentNode.removeChild(wm);done(r.text,text,false,r.err?'err':'',r.word);if(r.cands)setChips(r.cands.map(function(c){return {t:c['제주어'],q:c['제주어']+'의 뜻은?'}}))},ON?0:350);
      }
      if(!ON){rule();return}
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},CFG.timeoutMs||15000);
      fetch(CFG.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({feature:'chat',question:text,history:HIST.slice(-6)}),signal:ctl.signal})
        .then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json()})
        .then(function(j){
          clearTimeout(tm);var a=validAI(j);
          if(a){if(wm.parentNode)wm.parentNode.removeChild(wm);done(a,text,true,'')}
          else rule();
        },function(){clearTimeout(tm);rule()});
    }
    function setOpen(on){
      panel.hidden=!on;fab.setAttribute('aria-expanded',String(on));
      fab.setAttribute('aria-label',on?'할망에게 물어보기 닫기':'할망에게 물어보기 열기');
      if(on){log.scrollTop=log.scrollHeight;setTimeout(function(){q.focus()},50)}else fab.focus();
    }
    fab.addEventListener('click',function(){setOpen(panel.hidden)});
    $('#x').addEventListener('click',function(){setOpen(false)});
    root.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden)setOpen(false)});
    $('#f').addEventListener('submit',function(e){e.preventDefault();ask(q.value)});
    /* 처음 오는 사람에게 말풍선으로 알려 주기(한 번 닫으면 다시 안 나옴) */
    var tipEl=$('#tip');
    function tipSeen(){try{return localStorage.getItem('halmang-tip-off')==='1'}catch(e){return false}}
    function tipOff(){tipEl.hidden=true;try{localStorage.setItem('halmang-tip-off','1')}catch(e){}}
    if(!tipSeen())setTimeout(function(){if(panel.hidden&&!tipSeen())tipEl.hidden=false},1500);
    $('#tipx').addEventListener('click',tipOff);
    fab.addEventListener('click',function(){if(!tipEl.hidden)tipOff()});
    /* 화면 본문의 질문 입력칸에서 온 질문 받기 */
    function askLater(t,n){if(WORDS||n>8){ask(t);return}setTimeout(function(){askLater(t,(n||0)+1)},400)}
    function fromPage(t){t=String(t||'').trim();if(!t)return;tipEl.hidden=true;setOpen(true);askLater(t,0)}
    window.addEventListener('halmang-ask',function(e){fromPage(e&&e.detail)});
    window.__halmangReady=true;
    if(window.__halmangPending){var pq=window.__halmangPending;window.__halmangPending=null;fromPage(pq)}
    if(window.HALMANG_CHAT_AUTOOPEN)setOpen(true);
  }
  function init(){
    if(window.HALMANG_CONFIG)return start();
    var s=document.createElement('script');s.src='config.js';s.onload=start;s.onerror=start;document.head.appendChild(s);
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
