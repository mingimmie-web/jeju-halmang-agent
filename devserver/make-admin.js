// 관리자 계정 만들기 (내 컴퓨터에서만, 터미널로만)
// 사용: node devserver/make-admin.js 아이디          → 없는 아이디면 새 관리자 계정을 만들고(비밀번호를 물어봄), 있으면 관리자로 올림
//       node devserver/make-admin.js 아이디 --general → 그 계정을 다시 '일반'으로 내림
// 비밀번호는 입력할 때 화면에 보이지 않고, 파일에는 암호화(해시)해서만 저장해요. 웹 화면에는 관리자를 만드는 길이 없어요.
const readline=require('readline'),crypto=require('crypto');
const A=require('./accounts');
const id=(process.argv[2]||'').trim().toLowerCase(),down=process.argv.includes('--general');
if(!/^[a-z0-9_]{3,20}$/.test(id)){console.log('아이디를 알려 주세요. 예: node devserver/make-admin.js my_admin (영문 소문자·숫자·밑줄 3~20자)');process.exit(1)}

function ask(q,hidden){
  return new Promise(res=>{
    const rl=readline.createInterface({input:process.stdin,output:process.stdout,terminal:true});
    if(hidden){rl._writeToOutput=s=>{if(s.includes(q))rl.output.write(q);else if(/[\r\n]/.test(s))rl.output.write(s)}} // 입력한 글자는 화면에 찍지 않음
    rl.question(q,a=>{rl.close();if(hidden)process.stdout.write('\n');res(a)});
  });
}
(async()=>{
  const users=A.load(A.UF,'users'),u=users.find(x=>x['아이디']===id);
  if(down){
    if(!u){console.log('그런 아이디가 없어요.');return}
    u['역할']=A.ROLE_USER;A.save(A.UF,'users',users);console.log(id+' 계정을 일반으로 바꿨어요.');return;
  }
  if(u){
    if(A.roleOf(u)===A.ROLE_ADMIN){console.log('이미 관리자예요.');return}
    const a=(await ask(id+' 계정은 이미 있어요. 관리자로 올릴까요? (y/N) ')).trim().toLowerCase();
    if(a!=='y'){console.log('바꾸지 않았어요.');return}
    u['역할']=A.ROLE_ADMIN;A.save(A.UF,'users',users);console.log(id+' 계정을 관리자로 바꿨어요. 이 계정으로 다시 로그인하면 관리자 메뉴가 보여요.');return;
  }
  let pw=process.env.HALMANG_ADMIN_PW; // 연습·시험용: 터미널 대신 환경 변수로 받을 수도 있음
  if(!pw){
    pw=await ask('비밀번호(8자 이상, 화면에 보이지 않아요): ',true);
    const again=await ask('한 번 더: ',true);
    if(pw!==again){console.log('두 번 쓴 비밀번호가 달라요. 만들지 않았어요.');return}
  }
  if(typeof pw!=='string'||pw.length<8||pw.length>64||pw===id){console.log('비밀번호는 8~64자이고 아이디와 달라야 해요. 만들지 않았어요.');return}
  const salt=crypto.randomBytes(16).toString('hex'),d=new Date();
  users.push({'번호':'u_'+crypto.randomBytes(8).toString('hex'),'아이디':id,'비밀번호 해시':A.hashPw(pw,salt),'솔트':salt,'해시 방식':A.METHOD,'역할':A.ROLE_ADMIN,
    '가입일':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),'마지막 로그인':null});
  A.save(A.UF,'users',users);
  console.log('관리자 계정 '+id+' 을(를) 만들었어요. 서버를 켠 뒤 이 아이디로 로그인하면 관리자 메뉴가 보여요.');
})();
