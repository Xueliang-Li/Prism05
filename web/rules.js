'use strict';
const Prism=(()=>{
const H=4.2,R=.36,TAU=Math.PI*2, max=Math.max,min=Math.min,abs=Math.abs,hyp=Math.hypot;
const guns={
 ak:{n:'AK · 赤狐',role:'突击',mag:30,delay:.108,hit:27,scatter:.019,range:58,reload:1.68,zoom:55},
 long:{n:'天狼 · 狙击枪',role:'狙击',mag:6,delay:1.09,hit:109,scatter:.036,range:90,reload:2.16,zoom:24},
 heavy:{n:'巨鲸 · 机枪',role:'压制',mag:70,delay:.088,hit:20,scatter:.033,range:53,reload:2.85,zoom:58},
 vector:{n:'维克托 · 极光',role:'冲锋',mag:28,delay:.071,hit:20,scatter:.024,range:40,reload:1.54,zoom:55},
 pump:{n:'霜刃 · 喷子',role:'近战',mag:8,delay:.68,hit:17,scatter:.108,range:19,reload:2.12,zoom:61,pellets:9},
 side:{n:'星火 · 手枪',role:'副武',mag:14,delay:.216,hit:23,scatter:.023,range:42,reload:1.1,zoom:60}
};
const tools={cut:['切割器',3,'靠近隔墙或舱盖，按住切开'],smoke:['烟雾弹',2,'遮挡视线 9 秒'],flash:['闪光弹',2,'短暂致盲可见范围内的对手'],impact:['摔炮',3,'碰撞触发，破坏软墙'],c4:['C4',1,'投放后再次按键触发']};
const arms=[['ak','long','heavy'],['vector','pump']],util=[['cut','smoke','flash'],['impact','c4','smoke','flash']];
const names=['EMBER','ONYX','PIPER','KITE','AXIS','LUX','ORCA','POLAR','VOLT','TARO'];
const sites=[{x:-6,z:-7,y:H,n:'A'},{x:6,z:-7,y:0,n:'B'}],windows=[];
const blocks=[],panels=[],slabs=[],floors=[],hatches=[],signs=[];
const box=(x,y,z,w,h,d,k)=>({x,y,z,w,h,d,k});
function solid(x,y,z,w,h,d,k){blocks.push(box(x,y,z,w,h,d,k))}
function wall(x,y,z,w,d,k='stone',h=H){solid(x,y+h/2,z,w,h,d,k)}
function panel(x,y,z,w,d,hatch=false){
 let o=hatch?box(x,H-.1,z,w,.2,d,'hatch'):box(x,y+H/2,z,w,H,d,'panel');
 o.id=panels.length;panels.push(o);if(hatch)hatches.push(o);
}
function slab(x,z,w,d){const o=box(x,H-.1,z,w,.2,d,'floor');slabs.push(o);floors.push(o)}
for(let s of [-1,1]){
 for(let side of [-1,1]){
  wall(side*9,0,s*12,14,.38);
  wall(side*14,H,s*12,4,.38);
  wall(side*4,H,s*12,8,.38);
  solid(side*10,H+.44,s*12,4,.88,.4,'sill');
  solid(side*10,H+3.74,s*12,4,.92,.4,'stone');
  windows.push({x:side*10,z:s*12});
 }
 wall(s*16,0,-3,.4,18);wall(s*16,0,11,.4,2);wall(s*16,H,0,.4,24);
 for(let f of [0,H]){
  wall(s*11,f,0,.32,9,'rail');
  wall(s*10.9,f,-10,.4,4);
  wall(s*10.9,f,10,.4,4);
  wall(s*7,f,2,1.8,.26);
  for(let j of [9.5,8.5,5,3])panel(s*j,f,2,j>=8?1:2,.25);
  wall(s*2,f,2,.3,.35);
  for(let z of [-10.5,-7.5,-4.5])panel(0,f,z,.24,3);
  wall(s*4,f,-3,2,.25);
  panel(s*6.5,f,-3,3,.25);
  wall(s*10,f,-3,2,.25);
  wall(s*2.7,f,-8,.3,3);
  wall(s*8.4,f,7,2.2,1.4,'case',1.34);
  wall(s*3.6,f,5.8,1.45,2.2,'case',1.2);
  wall(s*8.9,f,-6,1.3,1.8,'case',1.16);
  wall(s*3.7,f,-10.6,1.7,1.3,'case',1.65);
  wall(s*7.65,f,-.45,1.45,1.15,'case',1.02);
 }
 for(let z of [-16,16]){
   wall(s*5.5,0,z,3.5,1.65,'cargo',2.5);
   wall(s*14.9,0,z,2.3,2.1,'case',1.32);
 }
 for(let z of [-6,4])wall(s*20,0,z,2.5,4,'cargo',2.5);
}
for(let z of [-1,6])wall(0,H,z,1.9,1.4,'case',1.15);
wall(0,0,7,1.6,1.4,'case',1.06);
for(let s of [-1,1]){
 slab(s*13.5,-8,5,8);slab(s*13.5,8,5,8);
 slab(s*3,-.5,2,3);slab(s*8.5,-.5,5,3);panel(s*5,H,-.5,2,3,true);
}
slab(0,-7,22,10);slab(0,6.5,22,11);slab(0,-.5,4,3);
slabs.push(box(0,2*H+.15,0,32,.3,24,'roof'));
slabs.push(box(0,-.18,0,54,.36,52,'ground'));
const clamp=(a,l,h)=>min(h,max(l,a)),dist=(a,b)=>hyp(a.x-b.x,a.z-b.z);
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
const inside=(p,b,r=0)=>abs(p.x-b.x)<b.w/2+r&&abs(p.z-b.z)<b.d/2+r;
function ray(x,y,z,dx,dy,dz,o){
 const rx=o.w/2,ry=o.h/2,rz=o.d/2;
 let a=(o.x-x-rx)/(dx||1e-8),b=(o.x-x+rx)/(dx||1e-8);
 let c=(o.y-y-ry)/(dy||1e-8),d=(o.y-y+ry)/(dy||1e-8);
 let e=(o.z-z-rz)/(dz||1e-8),f=(o.z-z+rz)/(dz||1e-8);
 let near=max(min(a,b),min(c,d),min(e,f)),far=min(max(a,b),max(c,d),max(e,f));
 return far>=max(near,0)?max(0,near):1e5
}
function trace(g,p,dir,len,people=-1){
 let x=p.x,y=p.y,z=p.z,{x:dx,y:dy,z:dz}=dir,best=len,hit=null;
 function consider(o,ref=o){
  let d=ray(x,y,z,dx,dy,dz,o);if(d<best){best=d;hit=ref}
 }
 for(let o of blocks)consider(o);
 for(let o of slabs)consider(o);
 if(Math.abs(dy+dz*H/8)>.00001){
  let t=(H/2-y-z*H/8)/(dy+dz*H/8),rx=abs(x+dx*t);
  if(t>.001&&t<best&&rx>11&&rx<16&&abs(z+dz*t)<4){best=t;hit={k:'stairs'}}
 }
 for(let o of panels)if(g.w[o.id])consider(o);
 if(people>=0)for(let q of g.p)if(q.hp>0&&people!==q.id){
  let h=q.duck?1.22:1.88;consider(box(q.x,q.y+h/2,q.z,.74,h,.74,'player'),q)
 }
 return {x:x+dx*best,y:y+dy*best,z:z+dz*best,len:best,hit}
}
const eye=p=>({x:p.x,y:p.y+(p.duck?1.06:1.64),z:p.z});
const dir=(a,v)=>({x:Math.sin(a)*Math.cos(v),y:Math.sin(v),z:-Math.cos(a)*Math.cos(v)});
function visible(g,a,b,smoke=true){
 let d=hyp(a.x-b.x,a.y-b.y,a.z-b.z);if(d<.01)return true;
 let v={x:(b.x-a.x)/d,y:(b.y-a.y)/d,z:(b.z-a.z)/d};
 if(smoke)for(let m of g.smoke){
  let t=clamp((m.x-a.x)*v.x+(m.y-a.y)*v.y+(m.z-a.z)*v.z,0,d);
  if(hyp(a.x+t*v.x-m.x,a.y+t*v.y-m.y,a.z+t*v.z-m.z)<2.55)return false
 }
 return !trace(g,a,v,d-.01).hit
}
function blocked(g,x,y,z){
 if(abs(x)>23.5||abs(z)>22.6||y>1&&abs(x)>15.7||y>1&&abs(z)>11.7)return true;
 for(let o of blocks)if(abs(y+.91-o.y)<.88+o.h/2&&abs(x-o.x)<R+o.w/2&&abs(z-o.z)<R+o.d/2)return true;
 for(let o of panels)if(o.k!=='hatch'&&g.w[o.id]&&abs(y+.88-o.y)<.85+o.h/2&&abs(x-o.x)<R+o.w/2&&abs(z-o.z)<R+o.d/2)return true;
 return false
}
function motion(g,p,dx,dz,dt){
 let n=max(1,Math.ceil(hyp(dx,dz)/.2));
 for(let j=0;j<n;j++){
  for(let k of [0,1]){
   let x=p.x+(k?0:dx/n),z=p.z+(k?dz/n:0);
   if(g.phase==='prep'&&!p.team&&abs(x)<16.5&&abs(z)<12.6)continue;
   if(abs(z)<4&&((abs(p.x)<11)!==(abs(x)<11)))continue;
   if(abs(x)>11&&abs(x)<16&&abs(z)<4&&abs(p.z)>=4&&((p.z<0&&p.y<2)||(p.z>0&&p.y>2)))continue;
   if(!blocked(g,x,p.y,z)){p.x=x;p.z=z}
  }
  if(abs(p.x)>11&&abs(p.x)<16&&abs(p.z)<4.3){p.y=clamp((4-p.z)/8,0,1)*H;p.fall=0}
  else if(p.y>.001){
   if(p.fall||p.y>=H-.1&&hatches.some(o=>!g.w[o.id]&&inside(p,o,-.13))){
    p.fall=(p.fall||0)+dt/n*16;p.y=max(0,p.y-p.fall*dt/n);if(p.y===0)p.fall=0
   } else p.y=p.y>H*.5?H:0;
  }
 }
}
function nearby(g,p,cut=false){
 let best=null,score=1e5;
 for(let o of panels){
  let hard=g.w[o.id]>100;
  if(cut?!g.w[o.id]:hard)continue;
  let hatch=o.k==='hatch';
  if(!hatch&&abs(o.y-p.y-H/2)>.5)continue;
  if(hatch&&p.y<H-1&&(!cut||p.v<.25))continue;
  if(hatch&&p.y>H-1&&p.v>.25)continue;
  let dx=o.x-p.x,dz=o.z-p.z,d=hyp(max(0,abs(dx)-o.w/2),max(0,abs(dz)-o.d/2));
  if(d>1.85)continue;
  if(!cut&&!g.w[o.id]&&g.p.some(q=>q.hp&&inside(q,o,R)&&abs(q.y-p.y)<1.5))continue;
  let dot=(dx*Math.sin(p.a)-dz*Math.cos(p.a))/(hyp(dx,dz)||1);
  if(dot<.18&&d>.18)continue;
  let s=d+1.3*(1-dot)+(hatch?(p.y>2&&p.v<-.35||p.y<2&&p.v>.35?-2:.35):0);
  if(s<score){best=o;score=s}
 }
 return best
}
function action(g,p,cut=false){
 if(!p.hp||!['live','prep','armed'].includes(g.phase))return null;
 if(p.rope)return {k:'vault',s:p.rope.ready?'W 翻窗进入  ·  S 下滑':'正在上升  ·  S 取消',t:.3};
 if(!cut){
  if(g.phase==='armed'&&p.team&&dist(p,g.bomb)<2.65&&abs(p.y-g.bomb.y)<.65)return {k:'stop',s:'解除装置',t:3.6};
  if(g.phase==='live'&&!p.team)for(let o of sites)if(dist(p,o)<2.65&&abs(p.y-o.y)<.55)return {k:'plant',s:'在 '+o.n+' 区安装装置',t:3.1,o};
  if(!p.team&&p.y<.2&&abs(p.z)>12.3){
   let o=windows.find(o=>dist(o,p)<4.1);
   if(o)return {k:'rope',s:'挂绳上升',t:.28,o}
  }
  if(!p.team||!p.plates)return null
 }
 if(cut&&(p.team||g.phase==='prep'))return null;
 let o=nearby(g,p,cut);
 if(o)return {k:cut?'cut':'build',s:(cut?'切开':g.w[o.id]?'加固':'重建并加固')+(o.k==='hatch'?'舱盖':'隔墙'),t:cut?1.55:1.28,o}
 return null
}
function loadout(team,opt={}){
 let gun=arms[team].includes(opt.gun)?opt.gun:arms[team][0];
 let gear=Array.from(new Set([...(Array.isArray(opt.gear)?opt.gear:[]),...util[team]].filter(t=>util[team].includes(t)))).slice(0,2);
 return {gun,gear}
}
function base(i,opt){
 let team=i>=5?1:0;let {gun,gear}=loadout(team,opt);
 let j=i%5,pos=team?[[5,0,-6],[-5,H,-8],[8,0,-4],[-6,H,-5],[2,H,-1]][j]:[[1.3,0,20],[-9,0,19],[9,0,19],[-12,0,-19],[11,0,-19]][j];
 return {id:i,team,x:pos[0],y:pos[1],z:pos[2],a:team||j>2?Math.PI:0,v:0,hp:100,n:names[i],bot:true,kill:0,death:0,gun,gear,res:gear.map(t=>tools[t][1]),ammo:[guns[gun].mag,14],slot:0,plates:team?5:0,flash:0,cd:0,rel:0,duck:false,walk:0,rope:null,charge:null,act:'',prog:0,tally:0,fall:0}
}
class Game{
 constructor(){
  this.score=[0,0];this.p=[];this.round=0;this.t=0;this.events=[];this.serial=0;
  this.reset()
 }
 reset(){
  this.round++;this.phase='prep';this.left=18;this.win=-1;this.reason='';this.bomb=null;
  this.w=panels.map(o=>o.k==='hatch'?80:65);
  this.input=[];this.brains=[];this.smoke=[];this.items=[];this.nav=null;
  this.p=names.map((_,i)=>{
   let old=this.p[i];let cfg=old&&!old.bot?old:{gun:arms[+(i>=5)][i%arms[+(i>=5)].length],gear:i%2?['smoke','impact']:['cut','flash']};
   let p=base(i,cfg);this.brains[i]={next:0,think:0,see:0,path:[],last:-1};
   if(old)Object.assign(p,{n:old.n,bot:old.bot,kill:old.kill,death:old.death});
   return p
  })
 }
 join(team,opt={}){
  let id=this.p.findIndex(p=>p.team===team&&p.bot&&p.hp>0);
  if(id<0)id=this.p.findIndex(p=>p.team===team&&p.bot);
  if(id<0)return -1;
  let p=this.p[id],fresh=base(id,opt),n=String(opt.name||'玩家').replace(/[^\u4e00-\u9fffA-Za-z0-9 _-]/g,'').trim().slice(0,12)||'玩家';
  if(this.p.some(q=>!q.bot&&q.n===n))n=n.slice(0,9)+'_'+(id+1);
  if(this.phase!=='prep')for(let k of ['x','y','z','hp','a','v','cd','plates','fall','flash','rope'])fresh[k]=p[k];
  if(this.phase!=='prep')fresh.res=fresh.res.map((v,i)=>min(v,p.res[i]));
  this.p[id]=Object.assign(fresh,{n,bot:false});this.input[id]={};return id
 }
 leave(id){let p=this.p[id];if(!p)return;p.bot=true;p.n=names[id];this.input[id]={};this.brains[id].next=0}
 fx(k,v={}){this.events.push({k,...v,id:++this.serial})}
 snap(){return {p:this.p,w:this.w,t:this.t,phase:this.phase,left:this.left,score:this.score,round:this.round,win:this.win,reason:this.reason,bomb:this.bomb,smoke:this.smoke,items:this.items}}
 end(team,reason){
  if(this.phase==='end'||this.phase==='final')return;
  this.score[team]++;this.phase=this.score[team]>=3?'final':'end';
  this.left=6;this.win=team;this.reason=reason;this.fx('end',{team})
 }
 break(o,amount){
  if(!o||!['panel','hatch'].includes(o.k)||this.w[o.id]>100||!this.w[o.id])return;
  this.w[o.id]=max(0,this.w[o.id]-amount);
  if(!this.w[o.id]){this.nav=null;this.fx('debris',{x:o.x,y:o.y,z:o.z})}
 }
 hurt(q,amount,p){
  if(q.hp<=0||q.team===p.team||this.phase==='prep')return;
  q.hp=max(0,q.hp-Math.round(amount));this.fx('hit',{src:p.id,to:q.id,down:!q.hp});
  if(!q.hp){p.kill++;q.death++;q.rope=null;q.act='';q.prog=0;this.fx('kill',{src:p.id,to:q.id})}
 }
 fire(p){
  let gun=p.slot?'side':p.gun,w=guns[gun];
  if(p.cd>0||p.rel>0||!p.ammo[p.slot]||p.rope&&!p.rope.ready)return;
  p.ammo[p.slot]--;p.cd=w.delay;p.tally++;
  let from=eye(p),spread=w.scatter*(p.aim&&gun!=='pump'?.21:1)*(p.duck?.72:1)+ (p.bot?.019:0);
  for(let j=0;j<(w.pellets||1);j++){
   let dv=dir(p.a+(Math.random()-.5)*spread*2,p.v+(Math.random()-.5)*spread*2);
   let r=trace(this,from,dv,w.range,p.id),o=r.hit;
   if(o?.team!=null)this.hurt(o,w.hit*(p.bot?.59:1),p);
   else if(o&&(p.team||this.phase!=='prep'))this.break(o,gun==='pump'?10:gun==='long'?48:15);
   if(j===0)this.fx('shot',{src:p.id,gun,x:r.x,y:r.y,z:r.z})
  }
 }
 blast(m){
  let p=this.p[m.by],kind=m.type;
  if(kind==='smoke'){this.smoke.push({x:m.x,y:m.y+.78,z:m.z,life:9});this.fx('smoke',m);return}
  this.fx('boom',{x:m.x,y:m.y,z:m.z,type:kind});
  if(kind==='flash'){
   for(let q of this.p)if(q.team!==p.team&&q.hp&&hyp(m.x-q.x,m.y-q.y-1,m.z-q.z)<10&&visible(this,m,eye(q),false))q.flash=2.65;
   return
  }
  let range=kind==='c4'?5:3.5;
  for(let q of this.p){
   let d=hyp(m.x-q.x,m.y-q.y-.91,m.z-q.z);
   if(d<range&&visible(this,m,eye(q),false))this.hurt(q,(kind==='c4'?164:74)*(1-d/range),p)
  }
  for(let o of panels){
   let d=hyp(max(0,abs(m.x-o.x)-o.w/2),max(0,abs(m.y-o.y)-o.h/2),max(0,abs(m.z-o.z)-o.d/2));
   if(d<range*.52)this.break(o,200)
  }
 }
 use(p,slot){
  let type=p.gear[slot];
  if(type==='c4'&&p.charge){this.blast(p.charge);p.charge=null;return}
  if(!p.res[slot]||type==='cut'||p.rope||this.phase==='prep'&&!p.team)return;
  let d=dir(p.a,p.v+.13),origin=eye(p);p.res[slot]--;
  let m={...origin,by:p.id,type,vx:d.x*13,vy:d.y*13,vz:d.z*13,life:type==='impact'?1.2:.82};
  if(type==='c4'){let a=trace(this,origin,d,6);let n=max(0,a.len-.14);p.charge={...m,x:origin.x+n*d.x,y:origin.y+n*d.y,z:origin.z+n*d.z};this.fx('set',{src:p.id})}
  else this.items.push(m)
 }
 perform(p,u,dt){
  if(p.rope){
   let r=p.rope;p.duck=false;
   if(u.back){p.rope=null;p.y=0;p.z=Math.sign(p.z)*13.6;return}
   p.y=min(H+.44,p.y+4.8*dt);r.ready=p.y>=H+.43;
   if(r.ready&&u.fwd&&this.phase!=='prep'){p.x=r.x;p.y=H;p.z=Math.sign(r.z)*10.7;p.rope=null;p.act='';p.prog=0;return}
  }else{
   p.duck=!!u.duck;
   let fw=(+!!u.fwd)-(+!!u.back),rt=(+!!u.right)-(+!!u.left);
   let sp=(p.duck?2.6:u.aim?3.1:u.run?6.25:4.4)/max(1,hyp(fw,rt));
   let dx=(fw*Math.sin(p.a)+rt*Math.cos(p.a))*sp,dz=(-fw*Math.cos(p.a)+rt*Math.sin(p.a))*sp;
   p.walk=hypot2(dx,dz);motion(this,p,dx*dt,dz*dt,dt)
  }
  let cutIndex=p.gear.indexOf('cut'),cut=cutIndex>=0&&p.res[cutIndex]&&(cutIndex===0?u.q:u.e);
  let ac=(u.use||cut)&&!p.rope&&!p.fall?action(this,p,!!cut):null;
  if(ac){
   let token=ac.k+(ac.o?.id??ac.o?.n??'');
   if(token!==p.act){p.prog=0;p.act=token}
   p.prog+=dt/ac.t;p.label=ac.s;
   if(p.prog>=1){
    if(ac.k==='plant'){this.phase='armed';this.left=38;this.bomb={x:p.x,y:p.y,z:p.z,n:ac.o.n};this.fx('plant',{src:p.id})}
    if(ac.k==='stop')this.end(1,'装置已解除');
    if(ac.k==='build'||ac.k==='cut'){
     let tool=ac.k==='cut';this.w[ac.o.id]=tool?0:200;
     if(tool)p.res[cutIndex]--;else p.plates--;this.nav=null;
     this.fx(tool?'debris':'build',{x:ac.o.x,y:ac.o.y,z:ac.o.z})
    }
    if(ac.k==='rope'){p.rope={...ac.o,ready:false};p.x=ac.o.x;p.z=Math.sign(p.z)*12.87;p.a=p.z>0?0:Math.PI;p.v=0}
    p.prog=0;p.act=''
   }
   return
  }
  p.act='';p.prog=0;p.aim=!!u.aim;
  if(u.slot===1||u.slot===0){if(p.slot!==u.slot){p.slot=u.slot;p.rel=0}}
  let w=guns[p.slot?'side':p.gun];
  if(!p.rel&&(u.reload||!p.ammo[p.slot])&&p.ammo[p.slot]<w.mag)p.rel=w.reload;
  if(u.tool===0||u.tool===1){this.use(p,u.tool);delete u.tool}
  if(u.fire&&(this.phase!=='prep'||p.team))this.fire(p)
 }
 step(dt){
  if(this.phase==='final')return;
  this.t+=dt;this.left-=dt;
  if(this.phase==='end'){if(this.left<=0)this.reset();return}
  if(this.left<=0){
   if(this.phase==='prep'){this.phase='live';this.left=145;this.fx('go')}
   else {this.end(this.phase==='armed'?0:1,this.phase==='armed'?'装置已生效':'时间耗尽');return}
  }
  this.smoke=this.smoke.filter(m=>(m.life-=dt)>0);
  this.items=this.items.filter(m=>{
   m.vy-=12*dt;let s=hyp(m.vx,m.vy,m.vz),d={x:m.vx/s,y:m.vy/s,z:m.vz/s};
   let r=trace(this,m,d,s*dt+.08),len=max(0,r.len-.08);m.x+=d.x*len;m.y+=d.y*len;m.z+=d.z*len;m.life-=dt;
   if(r.hit||m.life<=0){this.blast(m);return false}return true
  });
  for(let p of this.p){
   if(!p.hp)continue;
   p.cd=max(0,p.cd-dt);p.flash=max(0,p.flash-dt);
   if(p.rel){p.rel=max(0,p.rel-dt);if(!p.rel)p.ammo[p.slot]=guns[p.slot?'side':p.gun].mag}
   let u=p.bot?bot(this,p,dt):this.input[p.id]||{};
   if(Number.isFinite(u.a))p.a=wrap(u.a);
   if(Number.isFinite(u.v))p.v=clamp(u.v,-1.51,1.51);
   this.perform(p,u,dt);
   if(this.win!==-1)return
  }
  if(this.phase==='prep')return;
  if(!this.p.some(p=>p.hp&&p.team))this.end(0,'防守方全员出局');
  else if(this.phase!=='armed'&&!this.p.some(p=>p.hp&&!p.team))this.end(1,'进攻方全员出局')
 }
}
function hypot2(x,z){return Math.round(hyp(x,z)*10)/10}

function buildNav(g){
 let nodes=new Map();
 for(let f=0;f<2;f++)for(let z=f?-11:-22;z<=(f?11:22);z++)for(let x=f?-15:-23;x<=(f?15:23);x++){
  if(abs(x)>=11&&abs(x)<=16&&abs(z)<4||blocked(g,x,f*H,z)||f&&hatches.some(o=>!g.w[o.id]&&inside({x,z},o)))continue;
  let k=(x+25)+50*(z+25)+f*2500;nodes.set(k,{x,z,y:f*H,k,adj:[]})
 }
 for(let o of nodes.values()){
  for(let b of [1,-1,50,-50]){
   let q=nodes.get(o.k+b);if(q&&!blocked(g,(o.x+q.x)/2,o.y,(o.z+q.z)/2))o.adj.push(q)
  }
  if(!o.y&&o.z===4&&abs(o.x)===13){let q=nodes.get(o.k+2100);if(q){o.adj.push(q);q.adj.push(o)}}
 }
 return nodes
}
function route(g,p,t){
 let nodes=g.nav||(g.nav=buildNav(g));
 function nearest(a){let best,score=1e5;for(let n of nodes.values()){let d=(n.x-a.x)**2+(n.z-a.z)**2+(n.y-a.y)**2*5;if(d<score){score=d;best=n}}return best}
 let s=nearest(p),e=nearest(t),seen=new Map([[s,null]]),q=[s];
 for(let i=0;i<q.length&&!seen.has(e);i++)for(let o of q[i].adj)if(!seen.has(o)){q.push(o);seen.set(o,q[i])}
 if(!seen.has(e))return [];
 let way=[];for(let a=e;a;a=seen.get(a))way.push(a);return way.reverse()
}
function bot(g,p,dt){
 let b=g.brains[p.id],u={},i=p.id%5;
 if(g.phase==='prep'){
  if(p.team&&p.plates===5&&g.left<15-i*1.1&&p.id!==9){
   let o=panels.filter(o=>o.k==='panel'&&g.w[o.id]===65&&abs(o.y-p.y-H/2)<1&&dist(p,o)<2.55).sort((a,c)=>dist(p,a)-dist(p,c))[0];
   if(o){u.a=Math.atan2(o.x-p.x,p.z-o.z);u.use=true}
  }
  return u
 }
 if(p.flash>1)return u;
 if(p.rope)return {fwd:true};
 if(!p.team&&g.phase==='live'&&g.left>139&&p.y<.1&&i===1+(g.round%2)&&p.z>12.5){
  if(action(g,p)?.k==='rope')return {use:true};
  return {a:Math.atan2((i===1?-10:10)-p.x,p.z-13),fwd:true}
 }
 let armed=g.phase==='armed';
 let spot=armed?g.bomb:sites[(i+g.round)%2],goal=spot;
 let ac=action(g,p);
 if(ac&&['plant','stop'].includes(ac.k)&&(p.prog>0||ac.k==='stop'&&g.left<10))return {use:true};
 if(g.t>=b.think){
  b.think=g.t+.12+Math.random()*.07;b.target=-1;
  let range=34;
  for(let q of g.p)if(q.team!==p.team&&q.hp&&dist(p,q)<range&&visible(g,eye(p),eye(q))){
   b.target=q.id;range=dist(p,q)
  }
  if(b.last!==b.target){b.last=b.target;b.see=g.t+.34+Math.random()*.48}
 }
 let enemy=g.p[b.target];
 if(enemy&&enemy.hp&&(!p.rel||p.rel<.35)){
  let q=eye(enemy),r=eye(p),d=dist(q,r);
  let angle=Math.atan2(q.x-r.x,r.z-q.z);
  let dif=wrap(angle-p.a);
  u.a=p.a+clamp(dif,-dt*5,dt*5)+.022*Math.sin(g.t*12+i);u.v=Math.atan2(q.y-r.y-.37,max(d,.2))+.014*Math.sin(g.t*14);
  u.fire=g.t>b.see&&abs(dif)<.13&&g.t%2.1<1.68;
  if(!b.spent&&u.fire&&d>5&&d<12&&p.id%3===2){
   const k=p.gear.findIndex(k=>['smoke','flash','impact'].includes(k));
   if(k!==-1&&p.res[k]){b.spent=true;u.fire=false;u.tool=k}
  }
  if(p.gun==='pump'&&d>15)u.slot=1;else u.slot=0;
  if(d>7&&p.gun==='pump')u.fwd=true;
  return u
 }
 if(ac&&['plant','stop'].includes(ac.k))return {use:true};
 if(!armed&&p.team){
  let upper=(i===1||i===3||i===4);
  let posts=[[6,0,-5],[-6,H,-7],[10,0,-4],[-8,H,-4],[3,H,-1]];
  let q=posts[i];goal={x:q[0],y:q[1],z:q[2]};
  if(g.left<125){
   let foes=g.p.filter(a=>!a.team&&a.hp).sort((a,c)=>dist(p,a)-dist(p,c));
   if(foes.length&&i%2===0)goal=foes[0]
  }
 }
 if(!p.team&&p.y>H-.1&&p.z>2.5&&p.z<4&&Math.abs(p.x)>3&&p.gear.includes('cut')&&g.left>129&&g.phase==='live'){
  let cut=p.gear.indexOf('cut'),o=nearby(g,{...p,a:0,v:0},true);
  if(o&&o.k==='panel'&&o.z===2&&p.res[cut])return {a:0,v:0,[cut?'e':'q']:true}
 }
 if(armed&&!p.team&&dist(p,goal)<4&&abs(p.y-goal.y)<1)return {a:p.a+dt*.71,v:0};
 if(g.t<b.wait)return u;
 if(dist(p,goal)<.72&&abs(goal.y-p.y)<1)return {a:p.a+dt*.64,v:0};
 let ramp=abs(p.x)>11&&abs(p.x)<16&&abs(p.z)<4;
 if(!b.path.length||!ramp&&(g.t>b.next||b.bomb!==armed||!g.nav)){
  b.path=route(g,p,goal);b.next=g.t+2.35+Math.random();b.bomb=armed;
  if(!b.path.length){b.wait=g.t+.44;return u}
 }
 while(b.path.length&&dist(p,b.path[0])<.22)b.path.shift();
 if(!b.path.length)return u;
 let q=b.path[0];
 let angle=Math.atan2(q.x-p.x,p.z-q.z);
 u.a=angle;u.fwd=true;u.v=0;u.run=!p.team&&g.left>135;
 return u
}
return {H,R,guns,arms,util,tools,panels,blocks,slabs,floors,hatches,sites,windows,eye,dir,trace,visible,nearby,dist,clamp,action,Game,route,loadout,motion,wrap,inside}
})();
if(typeof module!=='undefined')module.exports=Prism;
