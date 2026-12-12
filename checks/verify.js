const assert=require('node:assert/strict'),P=require('../web/rules'),H=P.H;
function match(){
 let g=new P.Game();for(let p of g.p)p.bot=false;
 g.phase='live';g.left=145;return g
}
function act(g,p,u,duration){
 g.input[p.id]=u;
 for(let i=0;i<Math.ceil(duration*60);i++)g.step(1/60);
 g.input[p.id]={}
}
function show(msg){console.log('PASS',msg)}
for(let team of [0,1]){
 for(let gun of P.arms[team])for(let i of P.util[team])for(let j of P.util[team])if(i!==j){
  let g=new P.Game(),id=g.join(team,{gun,gear:[i,j]});assert.equal(g.p[id].gun,gun);assert.deepEqual(g.p[id].gear,[i,j]);
  let p=g.p[id];act(g,p,{slot:1},.1);assert.equal(p.slot,1);
  g.reset();assert.equal(g.p[id].gun,gun);assert.equal(g.p[id].bot,false)
 }
}
show('every legal gear pair, gun, sidearm, next round');
{
 let g=match();
 for(let p of g.p)for(let s of P.sites)assert(P.route(g,p,s).length>0);
 for(let s of [-1,1]){
  let p=g.p[0];Object.assign(p,{x:13*s,z:5,y:0});act(g,p,{a:0,fwd:true},2.25);assert.equal(p.y,H);act(g,p,{a:0,back:true},2.25);assert.equal(p.y,0)
 }
 show('all paths to both sites + two staircases in both directions')
}
for(let hz of [false,true]){
 let g=match(),p=g.p[0],q=g.p[5];
 Object.assign(q,hz?{x:5,z:.1,y:H,v:-1.25,a:0}:{x:3,z:3,y:0,a:0,v:0});
 let o=P.nearby(g,q);assert(o);assert.equal(o.k,hz?'hatch':'panel');
 act(g,q,{use:true},1.45);assert.equal(g.w[o.id],200);
 g.break(o,500);assert.equal(g.w[o.id],200);
 Object.assign(p,{x:q.x,z:q.z,y:q.y,v:q.v,a:q.a,gear:['cut','smoke']});
 q.x=6;q.z=-7;
 act(g,p,{q:true},1.72);assert.equal(g.w[o.id],0);assert.equal(p.res[0],2);
 if(hz){act(g,p,{},1.1);assert.equal(p.y,0);act(g,p,{left:true},.36);assert(p.x<4.7,'must not get stuck after fall')}
 else{
  act(g,p,{fwd:true},.55);assert(p.z<1.4);
  Object.assign(q,{x:3,z:3,y:0,a:0,v:0});act(g,q,{use:true},1.48);assert.equal(g.w[o.id],200)
 }
 show(hz?'reinforced hatch, cut, drop, movement':'wall reinforcements, cut-through, passage, rebuild')
}
for(let w of P.windows){
 let g=match(),p=g.p[0];Object.assign(p,{x:w.x,z:w.z*1.2});
 act(g,p,{use:true},1.6);assert(p.rope?.ready);
 act(g,p,{fwd:true},.18);assert(!p.rope);assert.equal(p.y,H);assert(Math.abs(p.z)<11)
}
show('all four exterior windows');
for(let site of P.sites){
 let g=match(),p=g.p[0],q=g.p[5];Object.assign(p,{x:site.x,y:site.y,z:site.z});act(g,p,{use:true},3.35);assert.equal(g.phase,'armed');assert.equal(g.bomb.n,site.n);
 for(let r of g.p)if(!r.team)r.hp=0;
 Object.assign(q,{x:p.x,y:p.y,z:p.z});act(g,q,{use:true},4);assert.equal(g.win,1);
 g=match();p=g.p[0];Object.assign(p,{x:site.x,y:site.y,z:site.z});act(g,p,{use:true},42);assert.equal(g.win,0)
}
show('plant, defuse with attackers down, detonate at A and B');
{
 let g=match(),p=g.p[0],q=g.p[5];Object.assign(p,{x:3,z:3,a:0,v:0,gun:'ak'});
 let o=P.nearby(g,p,true);act(g,p,{fire:true},.66);assert.equal(g.w[o.id],0);
 act(g,p,{reload:true},2);assert.equal(p.ammo[0],30);
 p.gear=['flash','smoke'];Object.assign(q,{x:3,z:-2,y:0});
 act(g,p,{tool:0,v:-.12},.9);assert(q.flash>0);
 act(g,p,{tool:1},.92);assert(g.smoke.length);assert(!P.visible(g,P.eye(p),g.smoke[0]));
 q.gear=['c4','impact'];g.use(q,0);assert(q.charge);g.use(q,0);assert(!q.charge);g.use(q,1);assert.equal(g.items.length,1);
 show('shoot soft panel, reload, flash, smoke vision, C4 and impact')
}
for(let k=0;k<4;k++){
 let g=new P.Game();let n=0;while(n++<30*920&&g.phase!=='final')g.step(1/30);
 assert.equal(g.phase,'final');assert(g.score.includes(3));show('bot simulation '+g.score.join('-')+' over '+g.round+' rounds')
}
