/* Supabase 연결 도우미 (화면마다 account.js 등이 불러 써요)
   - /supabase-config.js 가 있을 때만(지금은 내 컴퓨터 테스트 서버만 내려 줘요) Supabase에 연결해요.
     공개 사이트에는 그 파일이 없어서 연결하지 않고, 로그인 화면도 보이지 않아요.
   - 화면 코드에는 '공개용 키(publishable)'만 써요. 관리자용 키(secret / service_role)는 어디에도 두지 않아요.
     남의 데이터를 막는 건 이 키가 아니라 Supabase의 접근 규칙(supabase/schema.sql)이에요.
   - 단어장은 Supabase에서 읽고, 안 되면 words.json 으로 대신해요. */
(function(){
  if(window.HalmangSB)return;
  var CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('load '+src))};document.head.appendChild(s)})}
  var ready=loadScript('/supabase-config.js').then(function(){
    var c=window.HALMANG_SUPABASE;if(!c||!c.url||!c.key)return null;
    if(/service_role|sb_secret_/i.test(c.key))throw new Error('관리자용 키는 화면에 쓸 수 없어요.'); // 실수로 넣어도 막기
    return loadScript(CDN).then(function(){
      var client=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
      return {client:client,domain:c.emailDomain||'halmang.local'};
    });
  }).catch(function(){return null});
  var wordsP=null;
  /* 단어 목록: Supabase → 안 되면 words.json. 돌려주는 값은 words.json 의 words 배열과 같은 모양 */
  function loadWords(){
    if(wordsP)return wordsP;
    wordsP=ready.then(function(sb){
      if(!sb)throw 0;
      return sb.client.from('words').select('id,data').order('id').then(function(r){
        if(r.error||!r.data||!r.data.length)throw 0;
        return r.data.map(function(x){return Object.assign({},x.data,{id:x.id})});
      });
    }).catch(function(){return fetch('words.json').then(function(r){return r.json()}).then(function(d){return d.words})});
    return wordsP;
  }
  window.HalmangSB={ready:ready,loadWords:loadWords};
})();
