/* 로그인 선택·가입·로그인·기록 저장 도우미 (화면마다 <script src="account.js"> 한 줄)
   - 로그인 서버가 있을 때만(내 컴퓨터 테스트 서버) 동작해요. 공개 사이트에는 서버가 없어서 아무것도 보이지 않아요.
   - '로그인 없이 쓰기'를 고르면 이 파일은 내 기록(추천·배움·찜)을 서버에도 브라우저에도 새로 저장하지 않아요.
     (오늘 목표처럼 화면이 원래 브라우저에 두던 설정은 이 파일과 별개로 그대로예요.)
   - 비밀번호는 이 화면에 저장하지 않고 서버로만 보내요. */
(function(){
  if(window.HalmangAccount)return;
  var me=null,role=null,serverOn=false,listeners=[];
  function api(path,method,body){
    var h={'Content-Type':'application/json'};if(method&&method!=='GET')h['X-Halmang']='1';
    return fetch(path,{method:method||'GET',headers:h,credentials:'same-origin',body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,status:r.status,j:j}},function(){return {ok:r.ok,status:r.status,j:{}}})});
  }
  var ready=api('/api/me').then(function(r){serverOn=!!(r.ok&&typeof r.j['로그인']==='boolean');me=serverOn&&r.j['로그인']?r.j['아이디']:null;role=me?r.j['역할']||'일반':null},function(){serverOn=false;me=null});
  function emit(){listeners.forEach(function(f){try{f(me)}catch(e){}})}

  var host=document.createElement('div');host.id='halmang-account';
  var root=host.attachShadow({mode:'open'});
  root.innerHTML='<style>'+
    '*{box-sizing:border-box}'+
    '.w{--sea:#12343B;--tang:#F2A154;--cream:#FBF6EC;--sand:#F1E7D3;--acc:#9F410F;--soft:#3F5559;--line:#E3D8C0;font-family:"Noto Sans KR","Malgun Gothic",Arial,sans-serif;font-size:15px;line-height:1.5;color:var(--sea);word-break:keep-all}'+
    '.pill{position:fixed;left:12px;bottom:var(--b,12px);z-index:2147482000;max-width:calc(100vw - 96px);display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;background:var(--cream);border:1.5px solid var(--sea);border-radius:18px;padding:6px 12px;font-size:13.5px;box-shadow:0 3px 10px rgba(18,52,59,.2)}'+
    '.pill[hidden]{display:none}.pill b{font-weight:700}'+
    '.pill a,.pill button{font:inherit;color:var(--acc);font-weight:700;background:none;border:0;padding:6px 2px;cursor:pointer;text-decoration:underline;min-height:32px}'+
    '.toast{position:fixed;left:12px;bottom:calc(var(--b,12px) + 52px);z-index:2147482001;background:var(--sea);color:var(--cream);border-radius:12px;padding:8px 14px;font-size:14px}'+
    '.toast[hidden]{display:none}'+
    '.back{position:fixed;inset:0;z-index:2147483600;background:rgba(18,52,59,.55);display:grid;place-items:center;padding:16px;overflow:auto}'+
    '.back[hidden]{display:none}'+
    '.dlg{width:min(420px,100%);background:var(--cream);border:2px solid var(--sea);border-radius:20px;padding:22px 20px}'+
    '.dlg h2{font-family:"Noto Serif KR",Georgia,serif;font-size:21px;margin:0 0 6px}'+
    '.dlg p{margin:0 0 12px;color:var(--soft);font-size:14.5px}'+
    '.big{display:block;width:100%;text-align:left;font:inherit;background:#fff;border:2px solid var(--line);border-radius:14px;padding:12px 14px;margin:0 0 10px;cursor:pointer;color:var(--sea);min-height:56px}'+
    '.big b{display:block;font-size:16.5px}.big span{font-size:13.5px;color:var(--soft)}'+
    '.big:hover{border-color:var(--tang)}.big[disabled]{opacity:.55;cursor:not-allowed}'+
    'label{display:block;font-weight:700;margin:10px 0 4px}'+
    'input{width:100%;font:inherit;min-height:46px;padding:0 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;color:var(--sea)}'+
    '.row{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}'+
    '.btn{font:inherit;font-weight:700;min-height:46px;padding:0 16px;border-radius:12px;border:2px solid var(--sea);background:#fff;color:var(--sea);cursor:pointer}'+
    '.btn.p{background:var(--sea);color:var(--cream)}.btn[disabled]{opacity:.5;cursor:not-allowed}'+
    '.err{color:#8a2d00;background:#FFF1C9;border-radius:10px;padding:8px 10px;margin-top:10px;font-size:14px}.err:empty{display:none}'+
    '.hint{font-size:13px;color:var(--soft);margin:4px 0 0}'+
    'button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid var(--acc);outline-offset:2px}'+
    '</style><div class="w">'+
    '<div class="pill" id="pill" hidden></div>'+
    '<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>'+
    '<div class="back" id="back" hidden><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dt" id="dlg"></div></div>'+
    '</div>';
  var $=function(s){return root.querySelector(s)};
  var pill=$('#pill'),toastEl=$('#toast'),back=$('#back'),dlg=$('#dlg'),tt=null;

  function place(){
    var b=12,nav=document.querySelector('.top nav');
    if(nav){var cs=getComputedStyle(nav);if(cs.position==='fixed'&&cs.bottom==='0px')b=Math.round(nav.getBoundingClientRect().height)+12}
    root.querySelector('.w').style.setProperty('--b',b+'px');
  }
  function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(tt);tt=setTimeout(function(){toastEl.hidden=true},3500)}
  function renderPill(){
    if(!serverOn){pill.hidden=true;return}
    pill.hidden=false;pill.textContent='';
    function el(tag,txt,attrs){var e=document.createElement(tag);e.textContent=txt;for(var k in attrs||{})e.setAttribute(k,attrs[k]);return e}
    if(me){
      var b=el('b',me+'님 로그인 중');pill.appendChild(b);
      pill.appendChild(el('a','내 기록',{href:'mine.html'}));
      /* 관리자 메뉴 링크는 관리자에게만 보여요. (진짜 막는 곳은 서버예요: 링크를 알아도 일반 회원의 관리자 요청은 서버가 거절해요.) */
      if(role==='관리자')pill.appendChild(el('a','관리자 메뉴',{href:'admin.html'}));
      var o=el('button','로그아웃',{type:'button'});o.addEventListener('click',logout);pill.appendChild(o);
    }else{
      pill.appendChild(el('span','로그인 없이 쓰는 중 · 내 기록은 저장되지 않아요'));
      var l=el('button','로그인',{type:'button'});l.addEventListener('click',function(){openForm()});pill.appendChild(l);
    }
  }
  function logout(){api('/api/logout','POST').then(function(){me=null;role=null;try{sessionStorage.setItem('halmang-mode','guest')}catch(e){}renderPill();emit();toast('로그아웃했어요.')})}

  /* 선택 화면과 로그인 창 */
  var lastFocus=null;
  function show(){if(back.hidden)lastFocus=document.activeElement;back.hidden=false;pill.hidden=true}
  function hide(){back.hidden=true;dlg.textContent='';renderPill();if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}}
  function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
  function openChoose(){
    dlg.textContent='';
    var h=mk('h2','','어떻게 쓸까요?');h.id='dt';dlg.appendChild(h);
    dlg.appendChild(mk('p','','언제든 바꿀 수 있어요.'));
    var g=mk('button','big');g.type='button';var b1=mk('b','','로그인 없이 쓰기');g.appendChild(b1);g.appendChild(mk('span','','가입 없이 바로 써요. 추천·배움·찜 기록은 저장되지 않아요.'));
    g.addEventListener('click',function(){try{sessionStorage.setItem('halmang-mode','guest')}catch(e){}hide();renderPill()});
    var l=mk('button','big');l.type='button';l.appendChild(mk('b','','로그인하고 쓰기'));l.appendChild(mk('span','','아이디와 비밀번호로 로그인해요. 추천·배움·찜 기록이 서버에 저장돼요.'));
    l.addEventListener('click',function(){openForm()});
    dlg.appendChild(g);dlg.appendChild(l);show();g.focus();
  }
  function openForm(){
    dlg.textContent='';
    var h=mk('h2','','로그인하고 쓰기');h.id='dt';dlg.appendChild(h);
    dlg.appendChild(mk('p','','저장되는 것: 아이디, 암호화한 비밀번호, 내가 남기는 추천·배움·찜 기록이에요. 이름·이메일·전화번호는 받지 않아요.'));
    var la=mk('label','','아이디');la.setAttribute('for','aid');var ia=mk('input');ia.id='aid';ia.type='text';ia.autocomplete='username';ia.maxLength=20;ia.setAttribute('autocapitalize','none');ia.setAttribute('spellcheck','false');
    var ha=mk('p','hint','영문 소문자·숫자·밑줄(_) 3~20자. 이름이나 이메일은 쓰지 말아 주세요.');
    var lp=mk('label','','비밀번호');lp.setAttribute('for','apw');var ip=mk('input');ip.id='apw';ip.type='password';ip.autocomplete='current-password';ip.maxLength=64;
    var hp=mk('p','hint','가입할 때는 8자 이상으로 만들어 주세요.');
    var er=mk('div','err');er.setAttribute('role','alert');
    var row=mk('div','row');
    var bl=mk('button','btn p','로그인');bl.type='button';
    var bs=mk('button','btn','새로 가입하기');bs.type='button';
    var bb=mk('button','btn','뒤로');bb.type='button';
    function go(path){
      er.textContent='';bl.disabled=bs.disabled=true;
      api(path,'POST',{'아이디':ia.value,'비밀번호':ip.value}).then(function(r){
        bl.disabled=bs.disabled=false;
        if(!r.ok){er.textContent=r.j['오류']||'잘 안 됐어요. 다시 해 주세요.';return}
        me=r.j['아이디'];role=r.j['역할']||'일반';ip.value='';try{sessionStorage.setItem('halmang-mode','user')}catch(e){}
        hide();renderPill();emit();toast(me+'님, 어서 오세요. 이제부터 기록이 저장돼요.');
      },function(){bl.disabled=bs.disabled=false;er.textContent='서버에 연결하지 못했어요.'});
    }
    bl.addEventListener('click',function(){go('/api/login')});
    bs.addEventListener('click',function(){ip.autocomplete='new-password';go('/api/signup')});
    bb.addEventListener('click',openChoose);
    [ia,ip].forEach(function(i){i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go('/api/login')}})});
    row.appendChild(bl);row.appendChild(bs);row.appendChild(bb);
    [la,ia,ha,lp,ip,hp,er,row].forEach(function(n){dlg.appendChild(n)});
    show();ia.focus();
  }
  back.addEventListener('keydown',function(e){ // 창 안에서만 Tab이 돌게
    if(e.key!=='Tab')return;
    var f=[].slice.call(dlg.querySelectorAll('button,input')).filter(function(x){return !x.disabled});
    if(!f.length)return;var first=f[0],last=f[f.length-1],cur=root.activeElement;
    if(e.shiftKey&&cur===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&cur===last){e.preventDefault();first.focus()}
  });

  /* 기록 저장: 로그인하지 않았으면 아무것도 저장하지 않음 */
  function save(kind,content){
    return ready.then(function(){
      if(!serverOn||!me)return null;
      return api('/api/records','POST',{'종류':kind,'내용':content}).then(function(r){
        if(r.ok){toast('내 기록에 저장했어요 ('+kind+')');return r.j}
        if(r.status===401){me=null;role=null;renderPill();emit()}
        return null;
      },function(){return null});
    });
  }
  /* 추천 카드(.rec[data-wid])에 '찜하기' 버튼 붙이기 (로그인했을 때만) */
  function favButtons(scope){
    ready.then(function(){
      if(!serverOn||!me)return;
      [].forEach.call((scope||document).querySelectorAll('.rec[data-wid]'),function(c){
        if(c.querySelector('.favbtn'))return;
        var id=parseInt(c.getAttribute('data-wid'),10),jj=c.querySelector('.jj'),name=jj?jj.textContent:'이 말';
        var b=document.createElement('button');b.type='button';b.className='btn favbtn';b.textContent='찜하기';b.style.marginTop='8px';
        b.setAttribute('aria-label',name+' 찜하기');
        b.addEventListener('click',function(){b.disabled=true;save('찜',{'단어 번호':id}).then(function(r){if(r){b.textContent='찜했어요 ✓'}else{b.disabled=false}})});
        c.appendChild(b);
      });
    });
  }

  window.HalmangAccount={ready:ready,user:function(){return me},role:function(){return role},serverOn:function(){return serverOn},save:save,favButtons:favButtons,open:function(){openForm()},onChange:function(f){listeners.push(f)}};

  function init(){
    document.body.appendChild(host);place();window.addEventListener('resize',place);
    ready.then(function(){
      renderPill();
      var mode=null;try{mode=sessionStorage.getItem('halmang-mode')}catch(e){}
      if(serverOn&&!me&&!mode&&window.__halmangChoose)openChoose();
    });
  }
  var cs=document.currentScript;window.__halmangChoose=!!(cs&&cs.dataset.choose);
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
