const fs=require('fs'),path=require('path');const R=path.join(__dirname,'../../builds/e4b/');
const {makeBot}=require(R+'tests/bot.js');const html=fs.readFileSync(process.env.GAME||(R+'index.html'),'utf8');
const src=html.slice(html.indexOf('/*CORE-START*/'),html.indexOf('/*CORE-END*/'));
const B=new Function(src+'\nreturn { CONFIG, TEXT, createGame };')();
const N=+process.argv[2]||72,S0=+process.argv[3]||500;
const spots=[[5,5],[10,3],[15,7],[19,4],[8,8],[13,2]];
const BUILDS={full:['spike','turret','skeleton','tar','laser','saw','lantern','drone'],cheap:['tar','tar','tar','skeleton','glyph'],none:'skip'};
for(const b of (process.env.B||'full,cheap,none').split(','))for(const skill of (process.env.SK||'good,mid,weak').split(',')){
 const die={},by={},thr={reach:0,win:0,first:0,d:0};let clear=0,tm=[],dt=[],cr=0,ch=[],over1=0,tt=[],offer=0;
 for(let s=1;s<=N;s++){const cfg=JSON.parse(JSON.stringify(B.CONFIG));const M=JSON.parse(process.env.MUT||"{}");for(const k in M)typeof M[k]==="object"?Object.assign(cfg[k],M[k]):(cfg[k]=M[k]);const c=B.createGame(cfg,B.TEXT,s+S0),G=c.G;
  const bot=makeBot(c,{skill,seed:s+S0,build:BUILDS[b],spots,...(b==='none'?{noBuild:true}:{})});
  let t1=0,dead='',maxci=0,thrTry=0,inThr=false,t0=0,of=0,kinds='';
  G.onEvent=e=>{if(e==='lock')cr+=G.cruelty;if(e==='over')dead=G.lastName+'';};
  let t=0;for(;t<900;t+=cfg.STEP){bot(cfg.STEP);c.update(cfg.STEP);if(!t0&&G.state==='room')t0=t;
   if(G.state==='room'){maxci=Math.max(maxci,G.ci);if(c.room.kind==='boss2'&&!inThr){inThr=true;t1=t;thr.reach++;thr.b0=G.stats.bossDeaths;}}
   if(c.rc&&c.rc.any)of=1;
   if(G.cycle>=2){clear++;tm.push(t-t0);if(inThr){thr.win++;tt.push(t-t1);const d=G.stats.bossDeaths-thr.b0;thr.d+=d;if(!d)thr.first++;}break;}
   if(G.state==='over'||dead){const k=(c.room.kind||'')+'#'+(maxci+1);die[k]=(die[k]||0)+1;by[dead]=(by[dead]||0)+1;dt.push(t-t0);break;}}
  ch.push(maxci+1);offer+=of;}
 const med=a=>{a.sort((x,y)=>x-y);return a.length?Math.round(a[a.length>>1]):'-'};
 console.log("throneSecs",med(tt),b,skill,'clears',clear+'/'+N,'cruelty',(cr/N).toFixed(0),'power',offer,'throne',JSON.stringify(thr),'medDeath s',med(dt),'medClear s',med(tm),'die',JSON.stringify(die),'by',JSON.stringify(Object.entries(by).sort((x,y)=>y[1]-x[1]).slice(0,6)));
}
