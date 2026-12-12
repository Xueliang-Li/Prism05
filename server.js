'use strict';
const http=require('node:http'),os=require('node:os'),path=require('node:path'),fs=require('node:fs');
const {WebSocketServer}=require('ws'),P=require('./web/rules.js');
const root=path.join(__dirname,'web'),port=Number(process.env.PORT)||8787;
const files={'/':'index.html','/index.html':'index.html','/rules.js':'rules.js','/world.js':'world.js','/game.js':'game.js','/ui.css':'ui.css','/three.min.js':'three.min.js','/THREE-LICENSE.txt':'THREE-LICENSE.txt'};
const ips=Object.entries(os.networkInterfaces()).filter(([name])=>!/vmware|virtualbox|vethernet/i.test(name)).flatMap(([,v])=>v).filter(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)).map(x=>'http://'+x.address+':'+port);
const app=http.createServer((req,res)=>{
 const key=req.url.split('?')[0];
 if(!Object.hasOwn(files,key)){res.writeHead(404);return res.end()}
 const file=files[key];
 fs.readFile(path.join(root,file),(err,data)=>{
  if(err){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':({'html':'text/html','js':'text/javascript','css':'text/css','txt':'text/plain'})[file.split('.').pop()]+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  res.end(data)
 })
});
const rooms=new Map(),hub=new WebSocketServer({server:app,path:'/play',maxPayload:4096,perMessageDeflate:false});
function send(ws,obj){if(ws.readyState===1)ws.send(JSON.stringify(obj))}
hub.on('connection',(ws,req)=>{
 if(req.headers.origin&&!['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin)){ws.close();return}
 let room=null,id=-1,last=0;
 ws.active=true;ws.on('pong',()=>{ws.active=true});
 let deadline=setTimeout(()=>ws.close(),15000);
 ws.on('error',()=>{});
 ws.on('message',data=>{
  try{
   let m=JSON.parse(data);if(!m||typeof m!=='object')return;
   if(m.kind==='join'&&!room){
    let code=String(m.code||'').toUpperCase();
    if(!/^[A-Z0-9]{3,10}$/.test(code))return send(ws,{error:'房间号应为 3 至 10 位字母或数字'});
    if(!rooms.has(code)){
     if(rooms.size>=24)return send(ws,{error:'当前房间已满'});
     rooms.set(code,{g:new P.Game(),players:new Map(),code})
    }
    let r=rooms.get(code),i=r.g.join(m.team===1?1:0,m);
    if(i<0)return send(ws,{error:'该阵营已满，请换边或更换房间'});
    id=i;room=r;last=Date.now();room.players.set(id,ws);clearTimeout(deadline);
    send(ws,{start:id,code,ips:req.socket.remoteAddress.endsWith('127.0.0.1')||req.socket.remoteAddress==='::1'?ips:[],state:room.g.snap()});
    return
   }
   if(!room)return;
   if(m.kind==='ping'){send(ws,{pong:m.time});return}
   if(m.kind==='rematch'&&room.g.phase==='final'){
    room.g.score=[0,0];room.g.round=0;for(let p of room.g.p)p.kill=p.death=0;room.g.reset();return
   }
   if(m.kind!=='input')return;
   let g=room.g,u=g.input[id]||(g.input[id]={});last=Date.now();ws.at=last;
   for(let k of ['fwd','back','left','right','use','q','e','fire','aim','run','reload','duck'])u[k]=m[k]===true;
   for(let k of ['a','v'])if(Number.isFinite(m[k]))u[k]=m[k];
   if(m.slot===0||m.slot===1)u.slot=m.slot;
   if(m.tool===0||m.tool===1)u.tool=m.tool;
  }catch{}
 });
 ws.on('close',()=>{
  clearTimeout(deadline);if(!room)return;
  room.players.delete(id);room.g.leave(id);if(!room.players.size)rooms.delete(room.code)
 })
});
setInterval(()=>{for(let ws of hub.clients){if(!ws.active)ws.terminate();else{ws.active=false;ws.ping()}}},10000).unref();
let previous=performance.now(),carry=0;
setInterval(()=>{
 let now=performance.now();carry+=Math.min(.15,(now-previous)/1000);previous=now;
 if(carry<1/30)return;
 let steps=Math.floor(carry*30);carry-=steps/30;
 for(let {players,g} of rooms.values()){
  for(let [id,ws]of players)if(Date.now()-ws.at>650)g.input[id]={};
  for(let i=0;i<steps;i++)g.step(1/30);
  let data=JSON.stringify({state:g.snap(),events:g.events.splice(0)},(_,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*1000)/1000:v);
  for(let ws of players.values())if(ws.readyState===1&&ws.bufferedAmount<200000)ws.send(data)
 }
},11);
app.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Port is busy. If PRISM is already running, use http://localhost:'+port:err.message);process.exitCode=1;process.exit(1)});
app.listen(port,'0.0.0.0',()=>console.log('PRISM // http://localhost:'+port,ips));
