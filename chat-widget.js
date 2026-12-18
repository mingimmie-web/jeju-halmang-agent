/* 오른쪽 아래 '할망에게 물어보기' 대화 아이콘 + 작은 대화창
   - 화면마다 <script src="chat-widget.js" defer></script> 한 줄만 넣으면 떠요.
   - 질문에 답만 하는 챗봇이에요(되묻지 않음). 답은 config.js의 endpoint로 요청하고, 연결이 없으면 솔직하게 안내해요.
   - 대화 내용은 이 탭이 열려 있는 동안(sessionStorage)만 남아요. */
(function(){
  if(window.__halmangWidget)return;window.__halmangWidget=true;
  function start(){
    var CFG=window.HALMANG_CONFIG||{aiEnabled:false};
    var ON=CFG.aiEnabled&&CFG.endpoint&&!(CFG.features&&CFG.features.chat===false);
    var host=document.createElement('div');host.id='halmang-widget';document.body.appendChild(host);
    var root=host.attachShadow({mode:'open'});
    root.innerHTML='<style>'+
      ':host{all:initial}'+
      '*{box-sizing:border-box}'+
      '.w{--sea:#12343B;--tang:#F2A154;--cream:#FBF6EC;--sand:#F1E7D3;--acc:#9F410F;--soft:#3F5559;--line:#E3D8C0;font-family:"Noto Sans KR","Malgun Gothic",Arial,sans-serif;font-size:16px;line-height:1.55;color:var(--sea);word-break:keep-all;overflow-wrap:break-word}'+
      '.fab{position:fixed;right:16px;bottom:var(--b,16px);z-index:2147483000;width:60px;height:60px;border-radius:50%;border:0;background:var(--tang);color:var(--sea);cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 18px rgba(18,52,59,.35)}'+
      '.fab:hover{filter:brightness(1.05)}.fab svg{width:30px;height:30px}.fab .x{display:none}.fab[aria-expanded=true] .c{display:none}.fab[aria-expanded=true] .x{display:block}'+
      '.fab:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}'+
      '.panel{position:fixed;right:16px;bottom:calc(var(--b,16px) + 72px);z-index:2147483001;width:360px;height:min(520px,calc(100vh - var(--b,16px) - 96px));background:var(--cream);border:2px solid var(--sea);border-radius:20px;box-shadow:0 14px 40px rgba(18,52,59,.35);display:flex;flex-direction:column;overflow:hidden}'+
      '.panel[hidden]{display:none}'+
      '.hd{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--sea);color:var(--cream);padding:10px 12px 10px 16px;border-bottom:3px solid var(--tang)}'+
      '.hd b{font-family:"Noto Serif KR",Georgia,serif;font-size:17px}'+
      '.close{font:inherit;font-size:26px;line-height:1;width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:var(--cream);cursor:pointer}'+
      '.close:hover{background:rgba(255,255,255,.12)}'+
      '.log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px}'+
      '.m{display:flex;gap:8px;align-items:flex-end}.m.me{justify-content:flex-end}'+
      '.face{flex:none;width:30px;height:30px;border-radius:50%;background:var(--tang);color:var(--sea);display:grid;place-items:center;font-family:"Noto Serif KR",serif;font-weight:700;font-size:15px}'+
      '.bub{max-width:82%;padding:8px 12px;border-radius:16px;white-space:pre-wrap;font-size:15.5px}'+
      '.bot .bub{background:#fff;border:1.5px solid var(--line);border-bottom-left-radius:5px}'+
      '.me .bub{background:var(--sea);color:var(--cream);border-bottom-right-radius:5px}'+
      '.bub.err{background:#FFF1C9;border-color:#C98A00;color:#6b4a00}.bub.wait{color:var(--soft)}'+
      '.dots i{display:inline-block;width:6px;height:6px;margin-left:3px;border-radius:50%;background:var(--soft);animation:d 1.2s infinite ease-in-out}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}'+
      '@keyframes d{0%,80%,100%{opacity:.25}40%{opacity:1}}@media (prefers-reduced-motion:reduce){.dots i{animation:none;opacity:.6}}'+
      '.chips{display:flex;flex-wrap:wrap;gap:6px;margin-left:38px}'+
      '.chip{font:inherit;font-size:14px;border:1.5px solid var(--line);background:#fff;color:var(--sea);border-radius:999px;padding:5px 12px;cursor:pointer;min-height:38px}'+
      '.note{flex:none;margin:0;padding:0 14px 6px;font-size:12.5px;color:var(--soft)}'+
      'form{flex:none;display:flex;gap:8px;padding:10px 12px;background:var(--sand);border-top:1.5px solid var(--line)}'+
      'input{flex:1;min-width:0;font:inherit;min-height:46px;padding:0 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;color:var(--sea)}'+
      '.send{font:inherit;font-weight:700;min-height:46px;padding:0 16px;border-radius:12px;border:0;background:var(--sea);color:var(--cream);cursor:pointer}'+
      '.send[disabled],input[disabled]{opacity:.5;cursor:not-allowed}'+
      '@media (max-width:600px){.panel{left:8px;right:8px;top:8px;bottom:8px;width:auto;height:auto;border-radius:18px}.fab[aria-expanded=true]{display:none}}'+
      '</style>'+
      '<div class="w">'+
      '<button class="fab" type="button" id="fab" aria-label="할망에게 물어보기 열기" aria-expanded="false" aria-controls="panel">'+
        '<svg class="c" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 6h22a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H15l-6 5v-5H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#12343B"/><circle cx="10" cy="14.5" r="1.8" fill="#F2A154"/><circle cx="16" cy="14.5" r="1.8" fill="#F2A154"/><circle cx="22" cy="14.5" r="1.8" fill="#F2A154"/></svg>'+
        '<svg class="x" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8L8 24" stroke="#12343B" stroke-width="3.5" stroke-linecap="round"/></svg>'+
      '</button>'+
      '<section class="panel" id="panel" role="dialog" aria-label="할망에게 물어보기" hidden>'+
        '<div class="hd"><b>할망에게 물어보기</b><button class="close" type="button" id="x" aria-label="대화창 닫기">×</button></div>'+
        '<div class="log" id="log" role="log" aria-live="polite" aria-label="대화"></div>'+
        '<p class="note" id="note"></p>'+
        '<form id="f" autocomplete="off"><label for="q" style="position:absolute;left:-9999px">궁금한 제주어 물어보기</label><input id="q" type="text" maxlength="200" placeholder="예: 고맙수다가 무슨 뜻이야?"><button class="send" id="send" type="submit">보내기</button></form>'+
      '</section></div>';
    var $=function(s){return root.querySelector(s)};
    var fab=$('#fab'),panel=$('#panel'),log=$('#log'),q=$('#q'),send=$('#send'),busy=false,ALLOW=null,HIST=[],MSGS=[],cw=null;
    var KEY='halmang-chat';
    $('#note').textContent=ON?'단어는 모두 사전 확인 전이에요. 답은 AI가 단어장만 보고 쓴 거예요.':'지금은 AI를 연결하지 않아서 답하지 못해요. 내 컴퓨터 테스트에서만 동작해요.';

    /* 아이콘 위치: 휴대폰 화면 아래 메뉴 탭이 있으면 그 위로 */
    function place(){
      var b=16,nav=document.querySelector('.top nav');
      if(nav){var cs=getComputedStyle(nav);if(cs.position==='fixed'&&cs.bottom==='0px')b=Math.round(nav.getBoundingClientRect().height)+14}
      host.style.setProperty('--b',b+'px');root.querySelector('.w').style.setProperty('--b',b+'px');
    }
    place();window.addEventListener('resize',place);

    function save(){try{sessionStorage.setItem(KEY,JSON.stringify({m:MSGS.slice(-30),h:HIST.slice(-6)}))}catch(e){}}
    function add(who,text,cls,keep){
      var m=document.createElement('div');m.className='m '+who;
      if(who==='bot'){var f=document.createElement('div');f.className='face';f.setAttribute('aria-hidden','true');f.textContent='할';m.appendChild(f)}
      var b=document.createElement('div');b.className='bub'+(cls?' '+cls:'');
      if(typeof text==='string')b.textContent=text;else b.appendChild(text);
      m.appendChild(b);log.appendChild(m);log.scrollTop=log.scrollHeight;
      if(keep&&typeof text==='string'){MSGS.push({who:who,text:text,cls:cls||''});save()}
      return m;
    }
    function greet(){
      add('bot','혼저옵서예! 나는 숨비 할망이여. 궁금한 제주어를 물어봐요.');
      cw=document.createElement('div');cw.className='chips';
      ['혼저옵서가 무슨 뜻이야?','식당에서 쓰는 말은?','제일 쉬운 말은?'].forEach(function(t){
        var c=document.createElement('button');c.type='button';c.className='chip';c.textContent=t;c.addEventListener('click',function(){ask(t)});cw.appendChild(c)});
      log.appendChild(cw);
    }
    var saved=null;try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){}
    if(saved&&saved.m&&saved.m.length){
      add('bot','혼저옵서예! 나는 숨비 할망이여. 궁금한 제주어를 물어봐요.');
      saved.m.forEach(function(x){add(x.who,x.text,x.cls)});MSGS=saved.m;HIST=saved.h||[];
    }else greet();

    fetch('words.json').then(function(r){return r.json()}).then(function(d){
      var a=[];d.words.forEach(function(w){[w['제주어'],w['다른 표기'],w['예문(제주어)']].forEach(function(s){if(s)a.push(s)})});
      a.sort(function(x,y){return y.length-x.length});ALLOW=a;
    }).catch(function(){ALLOW=null});
    function valid(r){
      if(!r||typeof r.answer!=='string'||!r.answer.trim()||r.answer.length>700||!ALLOW)return null;
      var t=r.answer;ALLOW.forEach(function(s){t=t.split(s).join('')});
      if(/(수다|우꽈|수광|읍서|쿠다|햄수|마씸|마씀)/.test(t))return null;
      return r.answer.trim();
    }
    function ask(text){
      text=(text||'').trim();if(!text||busy)return;
      if(cw&&cw.parentNode){cw.parentNode.removeChild(cw);cw=null}
      add('me',text,'',true);q.value='';
      if(!ON){add('bot','아직 AI가 연결되지 않아서 답할 수 없어요. 내 컴퓨터 테스트에서만 동작해요.','err',true);return}
      busy=true;send.disabled=true;q.disabled=true;
      var w=document.createElement('span');w.innerHTML='생각하는 중<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
      w.setAttribute('role','status');var wm=add('bot',w,'wait');
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},CFG.timeoutMs||15000);
      fetch(CFG.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({feature:'chat',question:text,history:HIST.slice(-6)}),signal:ctl.signal})
        .then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json()})
        .then(function(j){
          clearTimeout(tm);var a=valid(j);wm.parentNode.removeChild(wm);
          if(a){add('bot',a,'',true);HIST.push({role:'user',text:text},{role:'bot',text:a});save()}
          else add('bot','답을 확인하지 못했어요. 다시 물어봐 주세요.','err',true);
        },function(){clearTimeout(tm);if(wm.parentNode)wm.parentNode.removeChild(wm);add('bot','지금은 대답할 수 없어요. 조금 뒤에 다시 물어봐 주세요.','err',true)})
        .then(function(){busy=false;send.disabled=false;q.disabled=false;if(!panel.hidden)q.focus()});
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
  }
  function init(){
    if(window.HALMANG_CONFIG)return start();
    var s=document.createElement('script');s.src='config.js';s.onload=start;s.onerror=start;document.head.appendChild(s);
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
