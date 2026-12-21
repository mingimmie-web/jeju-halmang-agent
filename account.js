/* 로그인 선택·가입·로그인·기록 저장 도우미 (화면마다 <script src="sb.js"> 다음에 <script src="account.js"> 한 줄)
   - Supabase 연결 값(/supabase-config.js)이 있을 때만(지금은 내 컴퓨터 테스트 서버) 동작해요. 공개 사이트에는 그 파일이 없어서 아무것도 보이지 않아요.
   - '로그인 없이 쓰기'를 고르면 이 파일은 내 기록(추천·배움·찜)을 Supabase에도 브라우저에도 새로 저장하지 않아요.
     (오늘 목표처럼 화면이 원래 브라우저에 두던 설정은 이 파일과 별개로 그대로예요.)
   - 비밀번호는 이 화면에 저장하지 않고 Supabase 로그인(Auth)으로만 보내요. 거기서 되돌릴 수 없는 해시로 저장돼요.
   - 아이디만 받아요. 화면 안에서 '아이디@halmang.local' 모양으로 바꿔 Auth에 보내요(실제 메일은 보내지 않음). */
(function(){
  if(window.HalmangAccount)return;
  var me=null,role=null,serverOn=false,listeners=[],SB=null;
  var ID_RE=/^[a-z0-9_]{3,20}$/;
  function fromEmail(e){return String(e||'').split('@')[0]}
  /* 로그인한 사람의 아이디·구분 읽기 (구분은 profiles 표에서, 내 것만 읽혀요) */
  function loadMe(user){
    if(!user){me=null;role=null;return Promise.resolve()}
    me=fromEmail(user.email);role='일반';
    return SB.client.from('profiles').select('username,role').eq('id',user.id).maybeSingle().then(function(r){
      if(r.data){me=r.data.username;role=r.data.role||'일반'}
    },function(){});
  }
  var ready=window.HalmangSB.ready.then(function(sb){
    if(!sb){serverOn=false;return}
    SB=sb;serverOn=true;
    return sb.client.auth.getSession().then(function(r){return loadMe(r.data&&r.data.session?r.data.session.user:null)},function(){me=null});
  },function(){serverOn=false;me=null});
  function errText(e){
    var m=String((e&&(e.message||e.error_description))||'').toLowerCase(),c=e&&(e.code||e.error_code)||'';
    if(e&&e.status===429||c==='over_request_rate_limit')return '시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.';
    if(c==='user_already_exists'||m.indexOf('already')>=0)return '이미 있는 아이디예요. 다른 아이디로 해 주세요.';
    if(c==='weak_password'||m.indexOf('password')>=0&&m.indexOf('least')>=0)return '비밀번호는 8자 이상으로 만들어 주세요.';
    if(c==='invalid_credentials'||m.indexOf('invalid login')>=0)return '아이디나 비밀번호가 맞지 않아요.';
    return '잘 안 됐어요. 다시 해 주세요.';
  }
  function emit(){listeners.forEach(function(f){try{f(me)}catch(e){}})}

  var host=document.createElement('div');host.id='halmang-account';
  var root=host.attachShadow({mode:'open'});
  root.innerHTML='<style>'+
    '*{box-sizing:border-box}'+
    '.w{--sea:#2E2016;--tang:#FF9A4D;--cream:#EAF6FB;--sand:#DDEFF7;--acc:#B5460C;--soft:#6E5A4B;--line:#D5E9F2;font-family:"Gothic A1","Malgun Gothic",Arial,sans-serif;font-size:15px;line-height:1.5;color:var(--sea);word-break:keep-all}'+
    '.pill{position:fixed;left:12px;bottom:var(--b,12px);z-index:2147482000;max-width:calc(100vw - 96px);display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;background:#fff;border:1.5px solid var(--line);border-radius:18px;padding:6px 14px;font-size:13.5px;box-shadow:0 6px 16px rgba(31,95,153,.14)}'+
    '.pill[hidden]{display:none}.pill b{font-weight:700}@media (max-width:600px){.pill .long{display:none}.pill{padding:2px 12px}}'+
    '.pill a,.pill button{font:inherit;color:var(--acc);font-weight:700;background:none;border:0;padding:6px 2px;cursor:pointer;text-decoration:underline;min-height:32px}'+
    '.toast{position:fixed;left:12px;bottom:calc(var(--b,12px) + 52px);z-index:2147482001;background:var(--sea);color:var(--cream);border-radius:12px;padding:8px 14px;font-size:14px}'+
    '.toast[hidden]{display:none}'+
    '.back{position:fixed;inset:0;z-index:2147483600;background:rgba(46,32,22,.45);display:grid;place-items:center;padding:16px;overflow:auto}'+
    '.back[hidden]{display:none}'+
    '.dlg{width:min(420px,100%);background:var(--cream);border:0;border-radius:28px;padding:24px 20px;box-shadow:0 18px 48px rgba(31,95,153,.28)}'+
    '.dlg h2{font-family:"Jua","Gothic A1",sans-serif;font-weight:400;font-size:24px;margin:0 0 6px}'+
    '.dlg p{margin:0 0 12px;color:var(--soft);font-size:14.5px}'+
    '.big{display:block;width:100%;text-align:left;font:inherit;background:#fff;border:2px solid var(--line);border-radius:20px;padding:12px 16px;margin:0 0 10px;cursor:pointer;color:var(--sea);min-height:56px}'+
    '.big b{display:block;font-size:16.5px}.big span{font-size:13.5px;color:var(--soft)}'+
    '.big:hover{border-color:var(--tang)}.big[disabled]{opacity:.55;cursor:not-allowed}'+
    'label{display:block;font-weight:700;margin:10px 0 4px}'+
    'input{width:100%;font:inherit;min-height:46px;padding:0 12px;border:1.5px solid var(--line);border-radius:14px;background:#fff;color:var(--sea)}'+
    '.row{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}'+
    '.btn{font:inherit;font-weight:700;min-height:46px;padding:0 18px;border-radius:16px;border:1.5px solid var(--line);background:#fff;color:var(--sea);cursor:pointer}'+
    '.btn.p{background:var(--tang);border-color:var(--tang);color:var(--sea)}.btn[disabled]{opacity:.5;cursor:not-allowed}'+
    '.err{color:#8a2d00;background:#FFF1B8;border-radius:10px;padding:8px 10px;margin-top:10px;font-size:14px}.err:empty{display:none}'+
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
    if(nav){var cs=getComputedStyle(nav);if(cs.position==='fixed'&&cs.top!=='0px')b=Math.max(12,Math.round(window.innerHeight-nav.getBoundingClientRect().top)+12)}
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
      var g=el('span','로그인 없이 쓰는 중');g.appendChild(el('span',' · 내 기록은 저장되지 않아요',{'class':'long'}));pill.appendChild(g);
      var l=el('button','로그인',{type:'button'});l.addEventListener('click',function(){openForm()});pill.appendChild(l);
    }
  }
  function logout(){SB.client.auth.signOut().then(function(){me=null;role=null;try{sessionStorage.setItem('halmang-mode','guest')}catch(e){}renderPill();emit();toast('로그아웃했어요.')})}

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
    var l=mk('button','big');l.type='button';l.appendChild(mk('b','','로그인하고 쓰기'));l.appendChild(mk('span','','아이디와 비밀번호로 로그인해요. 추천·배움·찜 기록이 저장돼요.'));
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
    function go(signup){
      er.textContent='';
      var id=ia.value.trim().toLowerCase(),pw=ip.value;
      if(!ID_RE.test(id)){er.textContent='아이디는 영문 소문자·숫자·밑줄(_) 3~20자로 써 주세요.';return}
      if(signup&&pw.length<8){er.textContent='비밀번호는 8자 이상으로 만들어 주세요.';return}
      if(!pw){er.textContent='비밀번호를 써 주세요.';return}
      bl.disabled=bs.disabled=true;
      var email=id+'@'+SB.domain;
      var p=signup?SB.client.auth.signUp({email:email,password:pw}):SB.client.auth.signInWithPassword({email:email,password:pw});
      p.then(function(r){
        if(r.error||!r.data||!r.data.session){bl.disabled=bs.disabled=false;er.textContent=r.error?errText(r.error):'가입은 됐지만 로그인되지 않았어요. 로그인을 눌러 주세요.';return}
        return loadMe(r.data.session.user).then(function(){
          bl.disabled=bs.disabled=false;ip.value='';try{sessionStorage.setItem('halmang-mode','user')}catch(e){}
          hide();renderPill();emit();toast(me+'님, 어서 오세요. 이제부터 기록이 저장돼요.');
        });
      },function(){bl.disabled=bs.disabled=false;er.textContent='연결하지 못했어요.'});
    }
    bl.addEventListener('click',function(){go(false)});
    bs.addEventListener('click',function(){ip.autocomplete='new-password';go(true)});
    bb.addEventListener('click',openChoose);
    [ia,ip].forEach(function(i){i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go(false)}})});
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
      return SB.client.rpc('save_record',{p_kind:kind,p_content:content}).then(function(r){
        if(!r.error){toast('내 기록에 저장했어요 ('+kind+')');return r.data}
        if(r.error.code==='28000'||r.status===401){me=null;role=null;renderPill();emit()}
        return null;
      },function(){return null});
    });
  }
  /* 단어 카드([data-wid])에 '찜하기' 버튼 붙이기.
     - 로그인했으면: 누르면 찜, 다시 누르면 찜 취소. 이미 찜한 말은 '찜했어요'로 보여 줘요.
     - 로그인 없이 쓰는 중이면: 버튼을 누르면 로그인 창이 열려요 (아무것도 저장하지 않음).
     - 서버가 꺼져 있으면 버튼을 붙이지 않아요.
     버튼은 카드 안의 [data-favat] 자리에, 없으면 카드 끝에 붙어요. */
  var favs=null; // 단어 번호 → 찜 기록 번호 (로그인한 사람 것만)
  function loadFavs(){
    if(!me){favs=null;return Promise.resolve()}
    return SB.client.from('records').select('id,content').eq('kind','찜').then(function(r){
      favs={};(r.data||[]).forEach(function(x){var w=x.content&&x.content['단어 번호'];if(w)favs[w]=x.id});
    },function(){favs={}});
  }
  function favLabel(b,on){
    var name=b.getAttribute('data-name');
    b.textContent=on?'♥ 찜했어요':'♡ 찜하기';b.setAttribute('aria-pressed',on?'true':'false');
    b.setAttribute('aria-label',name+(on?' 찜했어요. 누르면 찜을 취소해요':' 찜하기'));
  }
  function favClick(b){
    var id=parseInt(b.getAttribute('data-wid'),10);
    if(!me){openForm();return}
    b.disabled=true;
    if(favs&&favs[id]){
      SB.client.from('records').delete().eq('id',favs[id]).select('id').then(function(r){
        b.disabled=false;if(!r.error&&r.data&&r.data.length){delete favs[id];syncFav(id);toast('찜을 취소했어요')}
      },function(){b.disabled=false});
      return;
    }
    save('찜',{'단어 번호':id}).then(function(r){
      if(!r){b.disabled=false;return}
      return loadFavs().then(function(){b.disabled=false;if(favs)favs[id]=favs[id]||-1;syncFav(id)});
    });
  }
  /* 챗봇 같은 다른 화면에서 쓰는 찜 켜고 끄기. 로그인 전이면 로그인 창을 열고 null, 아니면 지금 찜 상태(true/false)를 돌려줘요 */
  function isFav(id){return ready.then(function(){if(!serverOn||!me)return false;return (favs?Promise.resolve():loadFavs()).then(function(){return !!(favs&&favs[id])})})}
  function toggleFav(id){
    return ready.then(function(){
      if(!serverOn)return null;
      if(!me){openForm();return null}
      return (favs?Promise.resolve():loadFavs()).then(function(){
        if(favs&&favs[id]){
          return SB.client.from('records').delete().eq('id',favs[id]).select('id').then(function(r){
            if(!r.error&&r.data&&r.data.length){delete favs[id];syncFav(id);toast('찜을 취소했어요');return false}
            return true;
          },function(){return true});
        }
        return save('찜',{'단어 번호':id}).then(function(r){
          if(!r)return false;
          return loadFavs().then(function(){if(favs)favs[id]=favs[id]||-1;syncFav(id);return true});
        });
      });
    });
  }
  function syncFav(id){[].forEach.call(document.querySelectorAll('.favbtn[data-wid="'+id+'"]'),function(x){favLabel(x,!!(favs&&favs[id]))})}
  function favButtons(scope){
    ready.then(function(){
      if(!serverOn)return;
      return (me&&!favs?loadFavs():Promise.resolve()).then(function(){
        [].forEach.call((scope||document).querySelectorAll('[data-wid]:not(.favbtn)'),function(c){
          var id=parseInt(c.getAttribute('data-wid'),10);if(!(id>0)||c.querySelector('.favbtn'))return;
          var nm=c.querySelector('.jj,h3,.j'),name=nm?nm.textContent:'이 말';
          var b=document.createElement('button');b.type='button';b.className='btn favbtn';b.setAttribute('data-wid',String(id));b.setAttribute('data-name',name);
          favLabel(b,!!(favs&&favs[id]));
          if(!me)b.title='로그인하면 찜할 수 있어요';
          b.addEventListener('click',function(){favClick(b)});
          (c.querySelector('[data-favat]')||c).appendChild(b);
        });
      });
    });
  }
  /* 로그인·로그아웃하면 화면에 있는 찜 버튼을 다시 맞춰요 */
  listeners.push(function(){
    favs=null;
    (me?loadFavs():Promise.resolve()).then(function(){
      [].forEach.call(document.querySelectorAll('.favbtn'),function(b){favLabel(b,!!(favs&&favs[b.getAttribute('data-wid')]));if(me)b.removeAttribute('title');else b.title='로그인하면 찜할 수 있어요'});
    });
  });

  window.HalmangAccount={ready:ready,user:function(){return me},role:function(){return role},serverOn:function(){return serverOn},save:save,favButtons:favButtons,isFav:isFav,toggleFav:toggleFav,client:function(){return SB&&SB.client},open:function(){openForm()},onChange:function(f){listeners.push(f)}};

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
