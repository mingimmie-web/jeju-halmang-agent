// 하위 에이전트가 쓰는 도구: 새 요청이 올 때까지 기다렸다가 한 건을 출력합니다. (최대 50초)
// 출력: "REQUEST <id>" + 요청 JSON / "NONE" (요청 없음) / "STOP" (그만하라는 신호)
const fs=require('fs'),path=require('path');
const Q=path.join(__dirname,'queue');fs.mkdirSync(Q,{recursive:true});
(async()=>{
  const end=Date.now()+50000;
  while(Date.now()<end){
    fs.writeFileSync(path.join(Q,'heartbeat'),String(Date.now()));
    if(fs.existsSync(path.join(Q,'STOP'))){console.log('STOP');return}
    const reqs=fs.readdirSync(Q).filter(f=>/^req-.*\.json$/.test(f)).sort();
    for(const f of reqs){
      const id=f.slice(4,-5);
      if(!fs.existsSync(path.join(Q,'resp-'+id+'.json'))){console.log('REQUEST '+id);console.log(fs.readFileSync(path.join(Q,f),'utf8'));return}
    }
    await new Promise(r=>setTimeout(r,500));
  }
  console.log('NONE');
})();
