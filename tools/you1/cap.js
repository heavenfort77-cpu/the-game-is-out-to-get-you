// node cap.js <game> <outdir> opt... : chamber 1 entry, each option, desktop and phone landscape
require(process.cwd()+'/tests/gl_harness.js');
const path=require('path'),fs=require('fs'),http=require('http');
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const GAME=path.resolve(process.argv[2]),OUT=process.argv[3],OPTS=process.argv.slice(4);
const TYPES={'.html':'text/html','.json':'application/json','.png':'image/png','.js':'text/javascript','.mp3':'audio/mpeg'};
(async()=>{
 const dir=path.dirname(GAME),name=path.basename(GAME);
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(dir,u==='/'?name:u);if(!f.startsWith(dir)||!fs.existsSync(f)){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 for(const [nm,co] of [['desk',{viewport:{width:1280,height:720}}],['phone',devices['iPhone 13 landscape']]]){
  const c2={...co}; delete c2.defaultBrowserType;
  const cx=await b.newContext(c2);await cx.addInitScript('{let s='+(+process.env.SEED||7)+';Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}');const pg=await cx.newPage(); pg.on('pageerror',e=>console.log('ERR',e.message));
  await pg.goto('http://127.0.0.1:'+srv.address().port+'/');
  await pg.waitForFunction(()=>window.__game&&window.__game.stats.frames>5&&window.__game.scene().state==='ready'&&window.__game.coreWarm()===-1&&window.__game.art().state!=='loading',null,{timeout:120000});
  for(let i=0;i<40&&await pg.evaluate(()=>window.__game.core.G.state)!=='build';i++){await pg.keyboard.press('Enter');await pg.waitForTimeout(400);}
  await pg.evaluate(()=>{const g=window.__game,c=g.core,G=c.G;g.setTimeScale(0);
   for(let room=0;room<G.nRooms;room++)for(const t of ['spike','turret','skeleton'])for(let k=60;k<280;k++){const L=c.layouts[room],x=k%26,y=(k/26)|0,n=L.np;if(!c.fits(L,t,x,y)||c.placeAt(room,t,x,y)!==''||L.np<=n)continue;if(c.layoutOk(L))break;c.placeAt(room,'erase',x,y);}
   c.lockBuild();
   for(let i=0;i<400&&G.state!=='room';i++){G.cardT=9;if(G.scene>=0)G.sceneT=1e3;c.input.confirm=true;c.update(1/60);}
  });
  const tut=process.env.TUT;
  if(!tut) await pg.evaluate(()=>{const G=window.__game.core.G;G.tut=-1;G.barkPend=0;G.tutOn=false;});
  if(nm==='phone'){const v=pg.viewportSize();await pg.touchscreen.tap(v.width*0.62,v.height*0.5);await pg.waitForTimeout(200);}
  const n=+(process.env.STEPS||30);
  await pg.evaluate((n)=>{const c=window.__game.core;for(let i=0;i<n;i++)c.update(1/60);},n);
  for(const o of OPTS){
   await pg.evaluate(o=>{const cf=window.__game.core.cfg;window.__game.youInit();cf.FEATURES.youShow=o!=='0';const Y=cf.YOU_SHOW;Y.LIGHT=o.includes('A')?1:0;Y.RIM=o.includes('B')?1:0;Y.TAG=o.includes('C')?1:0;},o);
   const f0=await pg.evaluate(()=>window.__game.stats.frames); await pg.waitForFunction(f=>window.__game.stats.frames-f>8,f0,{timeout:20000});
   fs.writeFileSync(path.join(OUT,nm+'_'+o+'.png'),await pg.screenshot());
   if(o==='0'){const inf=await pg.evaluate(()=>{const g=window.__game,c=g.core,p=c.player,b=[...document.querySelectorAll('canvas')].find(q=>q.style.left!=='').getBoundingClientRect();const solid=[];for(let k=0;k<c.cfg.COLS*c.cfg.ROWS;k++)solid.push(c.floorAt?+c.floorAt(k%c.cfg.COLS,(k/c.cfg.COLS)|0):1);return{you:g.ui?g.ui().you:null,fx:p.fx,fy:p.fy,x:p.x,y:p.y,l:b.left,t:b.top,k:b.width/c.cfg.W,dpr:devicePixelRatio,solid,hasFloor:!!c.floorAt,keys:Object.keys(g).filter(q=>/ui/i.test(q)),en:c.enemies.filter(e=>e.on).map(e=>[e.type,e.x,e.y])}});fs.writeFileSync(path.join(OUT,nm+'.json'),JSON.stringify(inf));}
  }
  console.log(nm,JSON.stringify(await pg.evaluate(()=>{const c=window.__game.core,p=c.player,G=c.G;return{st:G.state,x:p.x,y:p.y,tut:G.tut,ci:G.ci,kind:c.room.kind,rt:c.room.t,en:c.enemies.filter(e=>e.on).map(e=>[e.type,e.x|0,e.y|0])}})));
 }
 await b.close();srv.close();
})().catch(e=>{console.log(e.stack);process.exit(1)});
