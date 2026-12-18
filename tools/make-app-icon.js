// 앱 아이콘(숨비 할망) 만들기: 바다색 바탕, 크림색 원 안에 해가 반쯤 물에 잠긴 모양.
// 쓰는 법: node tools/make-app-icon.js  → android-app/assets/ 에 PNG 3개를 씁니다. (외부 라이브러리 없음)
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const SEA=[0x12,0x34,0x3B],TANG=[0xF2,0xA1,0x54],CREAM=[0xFB,0xF6,0xEC],N=1024,SS=3;
function px(mode,x,y){ // 한 점의 색 [r,g,b,a]
  let c=null;
  if(mode!=='fg')c=[...SEA,255];                       // 바탕
  if(mode==='bg')return c||[0,0,0,0];
  if(Math.hypot(x-512,y-512)<=285){
    c=[...CREAM,255];                                    // 크림색 원
    if(Math.hypot(x-512,y-460)<=135)c=[...TANG,255];     // 해
    const wy=585+22*Math.sin(x/52);
    if(y>wy)c=[...SEA,255];                              // 바다
    if(y>wy+36&&y<wy+54)c=[...TANG,255];                 // 물결 줄
  }
  return c||[0,0,0,0];
}
function render(mode){
  const raw=Buffer.alloc(N*(N*4+1));
  for(let y=0;y<N;y++){
    raw[y*(N*4+1)]=0;
    for(let x=0;x<N;x++){
      let r=0,g=0,b=0,a=0;
      for(let i=0;i<SS;i++)for(let j=0;j<SS;j++){
        const p=px(mode,x+(i+.5)/SS,y+(j+.5)/SS);r+=p[0]*p[3];g+=p[1]*p[3];b+=p[2]*p[3];a+=p[3];
      }
      const o=y*(N*4+1)+1+x*4,t=SS*SS;
      if(a>0){raw[o]=Math.round(r/a);raw[o+1]=Math.round(g/a);raw[o+2]=Math.round(b/a);raw[o+3]=Math.round(a/t)}
    }
  }
  return raw;
}
const crcT=new Int32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c});
const crc=b=>{let c=-1;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(c^-1)>>>0};
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])}
function png(raw){const h=Buffer.alloc(13);h.writeUInt32BE(N,0);h.writeUInt32BE(N,4);h[8]=8;h[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])}
const out=path.join(__dirname,'..','android-app','assets');fs.mkdirSync(out,{recursive:true});
for(const [mode,name] of [['full','icon-only.png'],['fg','icon-foreground.png'],['bg','icon-background.png']]){
  fs.writeFileSync(path.join(out,name),png(render(mode)));console.log('wrote',name);
}
