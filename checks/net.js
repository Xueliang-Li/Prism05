const assert=require('node:assert/strict');
const WebSocket=require('ws');
const code='YES'+Math.floor(1e5*Math.random());
let pool=[];
const delay=t=>new Promise(r=>setTimeout(r,t));
function player(n){
 return new Promise((resolve,reject)=>{
  let ws=new WebSocket('ws://127.0.0.1:8787/play');pool.push(ws);
  ws.on('error',reject);
  ws.on('open',()=>ws.send(JSON.stringify({kind:'join',team:n%2,code,name:'Test'+n})));
  ws.on('message',buf=>{
   let msg=JSON.parse(buf);
   if(msg.error){ws.fail=msg.error;return resolve(ws)}
   ws.g=msg.state;if(msg.start!=null){ws.id=msg.start;resolve(ws)}
  })
 })
}
async function test(){
 let clients=[];for(let i=0;i<10;i++)clients.push(await player(i));
 await delay(180);
 for(let c of clients){assert.equal(c.g.p.filter(p=>!p.bot).length,10);assert.equal(c.g.p.length,10)}
 console.log('PASS two full teams | ids',clients.map(c=>c.id).join(','));
 let extra=await player(10);assert(extra.fail.includes('满'));console.log('PASS 11th client rejected');
 let c=clients[0],d=clients[1],old=c.g.p[c.id].z;c.send(JSON.stringify({kind:'input',fwd:true,a:0,v:0}));
 await delay(387);c.send(JSON.stringify({kind:'input'}));await delay(184);
 assert(d.g.p[c.id].z<old-1);assert.equal(c.g.p[c.id].z,d.g.p[c.id].z);
 console.log('PASS both clients agree after motion');
 d.close();await delay(200);assert(c.g.p[d.id].bot);
 let client=await player(11);await delay(200);
 assert.equal(client.id,d.id);assert(!c.g.p[d.id].bot);assert.equal(c.g.p[d.id].n,'Test11');
 console.log('PASS bot replaces disconnect | new player retakes slot');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>pool.forEach(s=>s.close()))
