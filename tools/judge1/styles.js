// play styles after quantumwhisker/playtesting-toolkit docs/STYLES.md (MIT), re-written for this game's bot: filters on the good bot's input
const BTN=['dash','slash'];
const fs=require('fs'),R=require('path').join(__dirname,'../../builds/e4b/');const {makeBot}=require(R+'tests/bot.js');const html=fs.readFileSync(R+'index.html','utf8');
const src=html.slice(html.indexOf('/*CORE-START*/'),html.indexOf('/*CORE-END*/'));const B=new Function(src+'\nreturn { CONFIG, TEXT, createGame };')();
const N=+process.argv[2]||48,spots=[[5,5],[10,3],[15,7],[19,4],[8,8],[13,2]],build=['spike','turret','skeleton','tar','laser','saw','lantern','drone'];
for(const style of ['clean','clumsy','rushing','hesitant']){const die={},by={},ch=[];let clear=0,thr=0;
 for(let s=1;s<=N;s++){const cfg=JSON.parse(JSON.stringify(B.CONFIG)),c=B.createGame(cfg,B.TEXT,s+3000),G=c.G,I=c.input;const bot=makeBot(c,{skill:'good',seed:s+3000,build,spots});
  let sd=s*7919+1;const rnd=()=>(sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff;const q=[];let f=0,ang=0,last=[0,0],pause=Math.round((4+rnd()*6)*60),until=-1,lastP={},dead=false;
  G.onEvent=e=>{if(e==='over')dead=true;};let mci=0;
  for(let t=0;t<900;t+=cfg.STEP){bot(cfg.STEP);
   if(G.state==='room'){mci=Math.max(mci,G.ci);f++;
    if(style==='clumsy'){if(f%30===0)ang=(rnd()*24-12)*Math.PI/180;const cur={mx:I.mx,my:I.my};for(const b of BTN){cur[b]=I[b];if(cur[b]){if(f-(lastP[b]||-99)<=45&&rnd()<.3)cur[b]=false;lastP[b]=f;}}q.push(cur);const o=q.length>4?q.shift():{mx:0,my:0};I.mx=o.mx*Math.cos(ang)-o.my*Math.sin(ang);I.my=o.mx*Math.sin(ang)+o.my*Math.cos(ang);for(const b of BTN)I[b]=!!o[b];}
    if(style==='rushing'){if(I.mx||I.my)last=[I.mx,I.my];else{I.mx=last[0];I.my=last[1];}}
    if(style==='hesitant'){if(f>=pause&&until<pause)until=f+Math.round((1+rnd()*2)*60);if(f<until){I.mx=I.my=0;for(const b of BTN)I[b]=false;}if(f===until)pause=f+Math.round((4+rnd()*6)*60);}
   }else q.length=0;
   c.update(cfg.STEP);
   if(G.cycle>=2){clear++;break;}
   if(dead||G.state==='over'){const k=c.room.kind+'#'+(mci+1);die[k]=(die[k]||0)+1;by[G.lastName]=(by[G.lastName]||0)+1;break;}}
  ch.push(mci+1);}
 ch.sort((a,b)=>a-b);console.log(style,'clears',clear+'/'+N,'median room reached',ch[N>>1],JSON.stringify(Object.entries(die).sort((a,b)=>b[1]-a[1]).slice(0,4)),JSON.stringify(Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,5)));}
