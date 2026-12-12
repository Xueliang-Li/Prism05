'use strict';
const $=id=>document.getElementById(id),P=Prism,net=location.protocol.startsWith('http');
const hud=$('hud'),ctx=hud.getContext('2d');
let W,H,U,world;
try{world=new Station($('view'))}catch(e){$('fatal').hidden=false;$('fatal').textContent='无法启动 WebGL，请使用开启硬件加速的 Chrome / Edge 浏览器。 '+e.message;throw e}
function size(){
 world.resize();let d=Math.min(devicePixelRatio,1.6);W=innerWidth;H=innerHeight;
 hud.width=W*d;hud.height=H*d;ctx.setTransform(d,0,0,d,0,0);
 U=Math.max(.68,Math.min(1.32,W/1440,H/830))
}
size();window.addEventListener('resize',size);
let team=0,selection=[P.loadout(0),P.loadout(1)],g=new P.Game(),mode='menu',id=0,watch=0,online=false,socket,room='',href='',latency=0;
let a=0,v=0,slot=0,round=0,focused=false,held={},fire=false,aim=false,tap=null,ready=false,paused=false,connected=false;
let msg='',until=0,blood=0,hit=0,down=0,feed=[],recoil=0,lastBot=0,textClock=-1;
const now=()=>performance.now()/1000,me=()=>g.p[id],color=t=>t?'#ff8859':'#50efe6';
let ac,sound=true;
function audio(){try{if(!ac)ac=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}
function tone(freq,len=.08,vol=.035,end=0,noise=false){
 if(!sound||!ac)return;
 let x=ac.currentTime,src,f;
 if(noise){
  let buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate),b=buf.getChannelData(0);
  for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
  src=ac.createBufferSource();src.buffer=buf;f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;src.connect(f)
 }else{
  src=ac.createOscillator();src.type='triangle';src.frequency.value=freq;src.frequency.exponentialRampToValueAtTime(end||freq,x+len);f=src
 }
 let gain=ac.createGain();gain.gain.setValueAtTime(vol,x);gain.gain.exponentialRampToValueAtTime(.0001,x+len);
 f.connect(gain);gain.connect(ac.destination);src.start(x);src.stop(x+len);
}
function notify(s,d=2){msg=s;until=now()+d}
const emblem=t=>'<svg viewBox="0 0 32 32"><path d="'+(t?'M4 6 16 2 28 6V16Q25 26 16 30Q7 26 4 16ZM10 10V16L16 23 22 16V10L16 8Z':'M2 23 16 3 30 23 16 14ZM4 30 16 18 28 30H21L16 25 11 30Z')+'" fill-rule="evenodd"/></svg>';
const glyph={ak:'M3 10H32L42 14H66V9H94L98 14H126V18H159V22H94L80 25 84 39 72 40 65 25H56L52 35H44L46 24H33L4 31Z',long:'M1 16H28L43 21H55V13H48V7H79V4H88V14H75V18H119V21H162V25H100L108 38H104L95 26H77V35H65V26H54L48 35H40V26H31L1 32Z',heavy:'M2 8H32L40 15H55V8H82V12H123V16H152V13H161V23H126L115 25H95V39H61V25H52L49 37H40L42 25H30L2 28Z',vector:'M13 9H27V14H55V10H63V5H79V10H117V15H144V20H115V26H94V37H78L72 24H66L60 40H49L54 18H25V27H13Z',pump:'M1 16H31L37 19H52V13H84L88 15H152V21H134V26H79L74 23H58L51 32H44L45 24H30L1 36Z'};
function gearUI(){
 let cfg=selection[team];$('atk').innerHTML=emblem(0)+'进攻方';$('def').innerHTML=emblem(1)+'防守方';
 $('atk').classList.toggle('on',!team);$('def').classList.toggle('on',!!team);
 $('weapons').replaceChildren();$('tools').replaceChildren();
 for(let k of P.arms[team]){
  let b=document.createElement('button');b.className=k===cfg.gun?'on':'';
  b.innerHTML='<svg viewBox="0 0 166 44"><path d="'+glyph[k]+'"/></svg>'+P.guns[k].n;
  b.onclick=()=>{cfg.gun=k;gearUI()};$('weapons').append(b)
 }
 for(let k of P.util[team]){
  let b=document.createElement('button'),idx=cfg.gear.indexOf(k);
  b.className=idx>=0?'on':'';b.innerHTML='<b>'+(idx>=0?'QE'[idx]:'+')+'</b>'+P.tools[k][0];
  b.onmouseenter=()=>{$('explain').textContent=P.tools[k][2]};b.onmouseleave=hint;
  b.onclick=()=>{if(idx>=0)cfg.gear.splice(idx,1);else{if(cfg.gear.length===2)cfg.gear.shift();cfg.gear.push(k)}gearUI()};
  $('tools').append(b)
 }
 $('count').textContent='已选 '+cfg.gear.length+' / 2';hint()
}
function hint(){$('explain').textContent=selection[team].gear.length===2?'Q / E 按选择顺序装备　·　点击可重新搭配':'请选择两种不同的道具'}
$('atk').onclick=()=>{team=0;gearUI()};$('def').onclick=()=>{team=1;gearUI()};gearUI();
document.addEventListener('click',e=>{if(e.target.closest('button')){audio();tone(665,.068,.034,880)}});
$('sound').onclick=()=>{sound=!sound;$('sound').textContent='音效　'+(sound?'开':'关')};
let dialog='';
function panel(k){
 dialog=k;$('dialog').hidden=!k;
 for(let n of ['guide','pause','online','finish'])$(n).hidden=n!==k;
 $('close').hidden=k==='finish'
}
function lock(){
 if(document.pointerLockElement)return;
 try{let p=$('view').requestPointerLock();if(p)p.catch(()=>{if(!document.pointerLockElement)notify('点击画面锁定鼠标，也可用方向键转向',4)})}catch{}
}
function clearInput(){held={};aim=fire=ready=false;tap=null}
function pause(){
 if(mode!=='play'||g.phase==='final')return;
 paused=true;clearInput();if(document.pointerLockElement)document.exitPointerLock();
 $('pausetitle').textContent=online?'联机中 · 对局继续':'已暂停';
 $('invite').textContent=online?'房间 '+room+'　 '+href:'按 Esc 或点击下方按钮继续。';
 $('copy').hidden=!online;panel('pause')
}
function resume(){
 if(mode==='play'){panel('');paused=false;lock()}else panel('')
}
function guide(){if(mode==='play')pause();panel('guide')}
$('help').onclick=$('tips').onclick=guide;$('resume').onclick=resume;
function closePanel(){if(dialog==='finish')return;if(mode==='play'&&dialog==='guide')pause();else if(dialog==='online'){if(!connected&&socket)socket.close();panel('')}else resume()}
$('close').onclick=closePanel;
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(href);$('copy').textContent='已复制链接'}catch{let range=document.createRange();range.selectNodeContents($('invite'));getSelection().removeAllRanges();getSelection().addRange(range);$('copy').textContent='已选中，按 Ctrl+C 复制'}
};
function resetLook(){
 watch=id;a=me().a;v=me().v;slot=me().slot;round=g.round;feed=[];blood=hit=0;clearInput();textClock=-1;lastBot=0;
 notify(online?'房间 '+room+'　·　Esc 可复制邀请链接':'H 查看操作　·　M 查看全图',4)
}
function enter(){
 mode='play';paused=false;$('home').hidden=true;panel('');resetLook();audio();lock()
}
function lobby(){
 mode='menu';online=connected=paused=false;let s=socket;socket=null;if(s)s.close();
 if(document.pointerLockElement)document.exitPointerLock();clearInput();panel('');$('home').hidden=false;id=watch=0;g=new P.Game();$('join').disabled=false;
}
$('quit').onclick=$('back').onclick=lobby;
function valid(){if(selection[team].gear.length===2)return true;$('explain').textContent='请先选满两种道具';return false}
function solo(){
 if(!valid())return;g=new P.Game();online=false;id=g.join(team,{...selection[team],name:'YOU'});enter()
}
$('solo').onclick=solo;
function networkMenu(){
 if(!valid())return;panel('online');$('join').disabled=false;$('join').textContent=net?'创建或加入房间　→':'打开本机联机版　→';
 $('status').textContent=net?'当前阵营　'+(team?'防守方':'进攻方')+'　·　先到者开房':'联机需要房间服务。请双击项目里的「启动联机.cmd」。'
}
$('multi').onclick=networkMenu;
$('join').onclick=()=>{
 if(!net){window.open('http://localhost:8787/?room='+encodeURIComponent($('room').value),'_blank','noopener');return}
 if(!valid())return;
 let code=$('room').value.toUpperCase().trim();
 if(!/^[A-Z0-9]{3,10}$/.test(code)){$('status').textContent='请输入 3–10 位字母或数字。';return}
 $('status').textContent='正在连接房间…';$('join').disabled=true;
 let s=socket=new WebSocket((location.protocol==='https:'?'wss':'ws')+'://'+location.host+'/play');
 let fail='';
 s.onopen=()=>s.send(JSON.stringify({kind:'join',code,team,name:$('nick').value,...selection[team]}));
 s.onmessage=e=>{
  if(socket!==s)return;
  let m=JSON.parse(e.data);
  if(m.error){fail=m.error;s.close();return}
  if(m.pong){latency=Math.max(0,Math.round(performance.now()-m.pong));return}
  let was=mode==='play'&&me().rope,prev=g.phase;g=m.state;
  if(m.start!=null){
   online=connected=true;room=m.code;id=m.start;
   href=(m.ips?.at(-1)||location.origin)+'/?room='+encodeURIComponent(room);
   $('copy').textContent='复制邀请链接';enter();return
  }
  if(prev==='final'&&g.phase!=='final'){paused=false;panel('');resetLook()}
  if(round!==g.round)resetLook();
  if(!was&&me().rope){a=me().a;v=0}
  for(let e of m.events||[])eventFX(e)
 };
 s.onclose=()=>{
  if(socket!==s)return;
  if(connected){lobby();networkMenu();fail='连接已断开，可重新加入。'}
  $('status').textContent=fail||'未连接上房间服务。';$('join').disabled=false
 }
};
$('again').onclick=()=>{if(online){socket.send(JSON.stringify({kind:'rematch'}));lock()}else solo()};
let invite=new URLSearchParams(location.search).get('room');
if(invite){$('room').value=invite.slice(0,10);$('explain').textContent='邀请房间 '+$('room').value+'　·　选择阵营后点击在线联机'}
function input(){
 if(paused||mode!=='play'||!me().hp)return {};
 let has=k=>held[k]===true;
 let u={a,v,slot,fwd:has('KeyW'),back:has('KeyS'),left:has('KeyA'),right:has('KeyD'),run:has('ShiftLeft')||has('ShiftRight'),use:has('KeyF'),duck:has('KeyC')||has('ControlLeft'),reload:has('KeyR'),q:has('KeyQ'),e:has('KeyE'),aim,fire:fire||ready};
 if(tap!==null){u.tool=tap;tap=null}
 ready=false;return u
}
let netAcc=0,pingT=0;
function sendInput(){if(!connected||socket?.readyState!==1)return;socket.send(JSON.stringify({kind:'input',...input()}))}
function switchSpectator(){
 let allies=g.p.filter(p=>p.team===me().team&&p.hp);
 watch=allies.length?allies[(allies.findIndex(p=>p.id===watch)+1)%allies.length].id:id
}
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return;
 if(e.code==='Escape'){if(dialog)closePanel();else pause();return}
 if(e.code==='KeyH'&&!e.repeat){if(dialog==='guide')closePanel();else if(!dialog||dialog==='pause')guide();return}
 if(mode!=='play'||dialog)return;
 e.preventDefault();held[e.code]=true;
 if(e.repeat)return;
 if(e.code==='KeyP'&&!online&&g.phase==='prep')g.left=0;
 if(e.code==='Digit1')slot=0;if(e.code==='Digit2')slot=1;
 if(e.code==='KeyQ'||e.code==='KeyE'){
  let i=e.code==='KeyQ'?0:1;
  if(me().gear[i]!=='cut')tap=i
 }
});
document.addEventListener('keyup',e=>{delete held[e.code]});
document.addEventListener('pointerlockchange',()=>{
 let prev=focused;focused=!!document.pointerLockElement;
 if(prev&&!focused&&!dialog&&mode==='play')pause()
});
document.addEventListener('mousemove',e=>{
 if(mode!=='play'||dialog||!me().hp||!focused&&!e.buttons)return;
 let speed=.0021*(aim?(me().gun==='long'&&!slot?.33:.68):1);
 a=P.wrap(a+e.movementX*speed);v=P.clamp(v-e.movementY*speed,-1.46,1.46)
});
document.addEventListener('pointerlockerror',()=>{if(mode==='play'&&!dialog)notify('鼠标未锁定，可用方向键转向或重新点击',3)});
document.addEventListener('contextmenu',e=>e.preventDefault());
$('view').addEventListener('mousedown',e=>{
 if(mode!=='play'||dialog)return;
 if(!focused)lock();
 if(!me().hp){switchSpectator();return}
 if(e.button===0)fire=ready=true;if(e.button===2)aim=true
});
window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)aim=false});
window.addEventListener('blur',()=>{clearInput();if(mode==='play'&&!dialog&&!online)pause()});
document.addEventListener('wheel',e=>{if(mode==='play'&&!dialog)slot=1-slot});
function eventFX(e){
 world.fx(e,g,watch);
 let own=e.src===watch;
 if(e.k==='shot'){
  let vol=own?.119:.055/(1+P.dist(g.p[watch],g.p[e.src])*.13);
  tone(own?2400:1100,.133,vol,0,true);tone(125,.142,vol*.7,39);
  if(own)recoil=1
 }
 if(e.k==='hit'){
  if(e.src===id){hit=.18;if(e.down)down=.32;tone(e.down?1240:730,.12,.045,390)}
  if(e.to===id){blood=.42;tone(164,.34,.17,42)}
 }
 if(e.k==='kill'){feed.push([g.p[e.src],g.p[e.to],now()+4.7]);if(feed.length>4)feed.shift()}
 if(e.k==='go'){notify('行动开始');tone(440,.37,.06,910)}
 if(e.k==='plant'){notify('装置已启动　/　'+g.bomb.n+' 区',3);tone(1100,.72,.08,240)}
 if(e.k==='boom'||e.k==='debris'){tone(460,.51,.14,0,true);tone(113,.55,.1,28)}
 if(e.k==='build'||e.k==='set'){tone(280,.24,.074,970)}
 if(e.k==='end'){tone(270,.84,.085,e.team===team?863:92)}
}

const ink='#081525db',white='#f6fbff',yellow='#ffca54',gray='#bbcedd';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function line(x,y,a,b,c,w=1){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
function txt(s,x,y,h,c=white,align='center',heavy=700){
 ctx.font=heavy+' '+h+'px Bahnschrift, "Microsoft YaHei UI",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.shadowColor='#06101d';ctx.shadowBlur=3;ctx.fillStyle=c;ctx.fillText(s,x,y);ctx.shadowBlur=0
}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fill()}
function tactical(p,big){
 let r=big?Math.min(W,H)/U*.375:98,L=r/25,cx=big?W/U*.5:r+25,cy=big?H/U*.5:r+26;
 let h=p.y>P.H/2?P.H:0;
 ctx.save();ctx.translate(cx,cy);rect(-r,-r,2*r,2*r,big?'#051427f7':'#081925cf');
 ctx.strokeStyle='#87bed48a';ctx.strokeRect(-r,-r,r*2,r*2);
 for(let i=-20;i<=20;i+=5){
  line(i*L,-r,i*L,r,'#ccfbff12');line(-r,i*L,r,i*L,'#ccfbff12')
 }
 rect(-16*L,-12*L,32*L,24*L,'#52758955');
 for(let o of [...P.blocks,...P.panels]){
  if(o.k==='hatch')continue;
  if(Math.abs(o.y-h-1.77)>1.34)continue;
  let c=o.k==='case'||o.k==='cargo'?'#84a1acb3':o.k==='panel'?g.w[o.id]===0?'transparent':g.w[o.id]>100?'#39d8ff':'#d89757':'#bdceda';
  rect((o.x-o.w/2)*L,(o.z-o.d/2)*L,Math.max(1.4,o.w*L),Math.max(1.4,o.d*L),c)
 }
 for(let k of [-1,1]){
  for(let j=-3;j<=3;j++)line((13*k-1.48)*L,j*L,(13*k+1.48)*L,j*L,yellow,1.26);
  if(big)txt('楼梯',13*k*L,5.5*L,12,yellow)
 }
 for(let o of P.windows)txt('▲',o.x*L,o.z*L,10,yellow);
 for(let o of P.hatches)rect(o.x*L-4,o.z*L-5,8,10,!g.w[o.id]?'#090f1f':g.w[o.id]>100?'#60e9ff':'#ffc268');
 for(let o of P.sites){
  let same=o.y===h;circle(o.x*L,o.z*L,big?15:9,same?'#f5b52b':'#536579');
  txt(o.n,o.x*L,o.z*L,13);if(big)txt(o.y?'2F':'1F',o.x*L,o.z*L+25,13)
 }
 if(g.bomb){let b=g.bomb;circle(b.x*L,b.z*L,6,'#ff5e32')}
 for(let q of g.p)if(q.hp&&q.team===p.team&&q.id!==p.id)circle(q.x*L,q.z*L,3.6,Math.abs(q.y-h)<1?'#48ffe6':'#7491aa');
 let a0=p.id===id?a:p.a;ctx.save();ctx.translate(p.x*L,p.z*L);ctx.rotate(a0);
 ctx.fillStyle='#c2fffc4a';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,42,-2.26,-.89);ctx.fill();
 ctx.fillStyle=white;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(-5,6);ctx.lineTo(0,4);ctx.lineTo(5,6);ctx.fill();ctx.restore();
 txt((h?'2F':'1F')+(big?'　蓝色为加固板　/　黄色为软板及窗口':'   /   N ↑'),0,-r+14,big?16:12,white);ctx.restore();
}
function scoreboard(w,h){
 let y=h/2-234,x=w/2;rect(x-349,y,698,468,'#031525f5');
 txt('行动简报　 /　ROUND 0'+g.round,x,y+30,19,yellow);
 for(let k of [0,1]){
  let xx=x-319+k*338;
  txt(k?'防守方':'进攻方',xx,y+76,21,color(k),'left');
  txt('淘汰　阵亡',xx+301,y+76,14,gray,'right');
  g.p.filter(p=>p.team===k).sort((a,b)=>b.kill-a.kill).forEach((p,i)=>{
   let yy=y+121+i*53;
   rect(xx-6,yy-21,312,42,p.id===id?'#195165':'#172b40');
   txt(p.hp?'●':'×',xx+10,yy,14,p.hp?color(k):'#f76961');
   txt(p.n,xx+26,yy,15,p.hp?white:gray,'left');if(p.bot)txt('AI',xx+174,yy,12,gray);
   txt(p.kill,xx+245,yy,18);txt(p.death,xx+285,yy,18)
  })
 }
 txt(online?'房间 '+room+'   /   '+latency+' ms':'本地演习   /   先赢三局',x,y+423,16,gray)
}
function paint(){
 ctx.clearRect(0,0,W,H);if(mode!=='play')return;
 ctx.save();ctx.scale(U,U);
 let w=W/U,h=H/U,x=w/2,y=h/2,p=me(),q=g.p[watch],gun=q.slot?'side':q.gun;
 let time=Math.max(0,Math.ceil(g.left)),prep=g.phase==='prep',armed=g.phase==='armed',end=g.phase==='end'||g.phase==='final',phase={prep:'准备阶段',live:'行动阶段',armed:'装置已启动',end:'回合结束',final:'对局结束'}[g.phase];
 if(aim&&gun==='long'&&p.hp){
  let r=h*.412;ctx.fillStyle='rgba(2,6,12,.92)';ctx.beginPath();ctx.rect(0,0,w,h);ctx.arc(x,y,r,0,Math.PI*2,true);ctx.fill('evenodd');
  line(x-r,y,x+r,y,'#07121a');line(x,y-r,x,y+r,'#07121a')
 }
 if(blood>0){
  let edge=ctx.createRadialGradient(x,y,h*.19,x,y,h*.86);edge.addColorStop(0,'transparent');edge.addColorStop(1,'rgba(209,36,18,'+blood*1.95+')');rect(0,0,w,h,edge)
 }
 for(let m of g.smoke)if(Math.hypot(m.x-q.x,m.y-P.eye(q).y,m.z-q.z)<2.4)rect(0,0,w,h,'#9aa9bae8');
 let points=armed?[g.bomb]:P.sites;
 for(let u of [...points,...g.p.filter(r=>r.team===p.team&&r.hp&&r.id!==watch)]){
  let pl=u.id!=null;
  let d=P.dist(q,u),vec=new THREE.Vector3(u.x,u.y+(pl?(u.duck?1.57:2.17):1.88),u.z).project(world.cam);
  if(vec.z>1||vec.z< -1||Math.abs(vec.x)>1.1||Math.abs(vec.y)>1)continue;
  let px=(vec.x+1)*x,py=(1-vec.y)*y;
  if(pl){txt('▾',px,py,17,'#67ffef');if(d<20)txt(u.n,px,py-15,12,'#bffefa')}
  else{
   if(d<3&&Math.abs(q.y-u.y)<1)continue;
   let c=armed?'#ff6e39':'#ffbe32';
   ctx.save();ctx.translate(px,py);ctx.rotate(.7854);rect(-12,-12,24,24,'#081724e6');ctx.lineWidth=2;ctx.strokeStyle=c;ctx.strokeRect(-12,-12,24,24);ctx.restore();
   txt(u.n,px,py,16,c);txt((u.y?'2F':'1F')+' · '+Math.round(d)+'m',px,py+28,13)
  }
 }
 let l=8+recoil*10+(aim?-4:0),s=5;
 for(let [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
  if(!aim){line(x+dx*l,y+dy*l,x+dx*(l+s),y+dy*(l+s),'#0c2533',4);line(x+dx*l,y+dy*l,x+dx*(l+s),y+dy*(l+s),white,2)}
  if(hit>0||down>0)line(x+(dx-dy)*7,y+(dx+dy)*7,x+(dx-dy)*14,y+(dx+dy)*14,down>0?'#ff6445':yellow,3)
 }
 circle(x,y,2.7,'#08111b');circle(x,y,1.75,white);
 tactical(q,false);
 rect(x-82,18,164,63,ink);
 for(let k of [0,1]){
  let sign=k?1:-1,c=color(k);
  rect(x+(k?84:-136),18,52,63,k?'#ae4424':'#086e83');txt(g.score[k],x+110*sign,49,34);
  rect(x+(k?138:-287),18,149,63,ink);
  for(let j=0;j<5;j++){
   let u=g.p[k*5+j],px=x+sign*(158+j*27);
   circle(px,38,7,u.hp?c:'#4b5c6e');rect(px-8,47,16,5,u.hp?c:'#4b5c6e');
   if(u.id===id)rect(px-8,56,16,2,white)
  }
  txt(k?'防守方':'进攻方',x+sign*212,69,12,c)
 }
 let clock=Math.floor(time/60)+':'+String(time%60).padStart(2,'0');
 txt(clock,x,41,32,armed||time<10?'#ff8559':white);txt('R'+g.round+'　 '+phase,x,68,13,gray);
 txt(online?room+'   /   '+latency+' ms':'本地演习  ·  '+(team?'防守方':'进攻方'),w-26,34,15,white,'right');
 txt('H 指南　M 地图　Tab 战绩',w-26,61,13,'#d6ecff','right');
 feed=feed.filter(f=>f[2]>now());feed.forEach(([a,b],j)=>{
  let yy=99+34*j;rect(w-285,yy-15,263,29,ink);
  txt(a.n,w-174,yy,14,color(a.team),'right');txt('››',w-154,yy,15,white);txt(b.n,w-133,yy,14,color(b.team),'left')
 });
 if(!p.hp&&!end){rect(x-201,h-164,402,44,ink);txt('已出局　·　观战 '+q.n+'　·　点击切换',x,h-141,16)}
 if(prep)txt(p.team?'加固隔墙和舱盖　 /　 保护 A、B 区':'准备阶段　 /　 可以先挂绳，倒计时后进入',x,112,18,yellow);
 if(now()<until)txt(msg,x,prep?147:115,16,white);
 rect(27,h-112,226,85,ink);rect(27,h-112,5,85,color(p.team));
 txt(q.hp,51,h-77,39,q.hp>30?white:'#ff8155','left');
 txt('HP',127,h-69,14,gray,'left');rect(52,h-48,174,6,'#314255');rect(52,h-48,q.hp*1.74,6,color(q.team));
 txt(q.duck?'蹲姿':q.y>2?'2F':'1F',225,h-76,17,white,'right');
 rect(w-306,h-112,279,85,ink);txt(P.guns[gun].n,w-289,h-84,19,white,'left');
 txt('1 主武器　 2 手枪',w-289,h-52,14,gray,'left');
 txt(q.ammo[q.slot],w-114,h-73,42,q.ammo[q.slot]<5?yellow:white);txt('/ '+P.guns[gun].mag,w-48,h-63,17,gray,'right');
 for(let i=0;i<2;i++){
  let k=q.gear[i],on=k==='c4'&&q.charge,xx=x-148+i*152;
  rect(xx,h-84,144,57,ink);txt('QE'[i],xx+22,h-54,21,yellow);
  txt(on?'触发':P.tools[k][0],xx+73,h-54,15);txt(on?'●':q.res[i],xx+123,h-54,18,on?'#ff7453':white)
 }
 if(q.team)txt('加固板 × '+q.plates,x,h-103,15);
 let ac=P.action(g,p),idx=p.gear.indexOf('cut'),cut=idx!==-1&&p.res[idx]&&P.action(g,p,true);
 let hint=ac?(p.rope?ac.s:'按住 F　'+ac.s):cut?'按住 '+('QE'[idx])+'　'+cut.s:p.rel?'换弹中':prep&&!online?'P　跳过准备':'';
 if(!focused&&!dialog)hint='点击锁定鼠标';
 if(p.hp&&(hint||p.prog>0)&&!end){
  let s=p.prog?p.label:hint;
  rect(x-154,y+72,308,40,ink);txt(s,x,y+92,17,yellow);
  if(p.prog)rect(x-154,y+112,308*Math.min(p.prog,1),4,yellow);
  else if(p.rel)rect(x-154,y+112,308*(1-p.rel/P.guns[gun].reload),4,white)
 }
 if(end){
  rect(0,y-100,w,202,'#041222ed');txt(g.win===team?'回合胜利':'回合失利',x,y-43,46,color(g.win));
  txt(g.reason+'　·　'+g.score.join('   :   '),x,y+20,23);if(g.phase==='end')txt(time+' 秒后进入下一回合',x,y+66,15,gray)
 }
 if(q.flash>0)rect(0,0,w,h,'rgba(241,249,255,'+Math.min(.995,q.flash*.84)+')');
 if(held.KeyM)tactical(q,true);
 if(held.Tab)scoreboard(w,h);
 ctx.restore()
}
let prev=now(),acc=0;
function loop(){
 let t=now(),dt=Math.min(.12,t-prev);prev=t;
 if(mode==='play'){
  if(!paused||online){
   if(held.ArrowLeft)a-=dt*2;if(held.ArrowRight)a+=dt*2;
   v=P.clamp(v+((+!!held.ArrowUp)-(+!!held.ArrowDown))*dt*1.4,-1.46,1.46);
   if(!online){
    acc+=dt;
    while(acc>=1/60){
     let was=me().rope;g.input[id]=input();g.step(1/60);
     if(!was&&me().rope){a=me().a;v=0}
     acc-=1/60;
     if(g.round!==round)resetLook();
     for(let e of g.events.splice(0))eventFX(e)
    }
   }else{
    netAcc+=dt;if(netAcc>=1/40){sendInput();netAcc=0}
    if(t>pingT&&socket?.readyState===1){pingT=t+2;socket.send(JSON.stringify({kind:'ping',time:performance.now()}))}
   }
   if(me().hp)watch=id;else if(!g.p[watch].hp) switchSpectator();
   if(g.phase==='armed'&&Math.ceil(g.left)!==textClock){textClock=Math.ceil(g.left);tone(990,.18,.048,825)}
   if(g.phase==='final'&&dialog!=='finish'){
    if(document.pointerLockElement)document.exitPointerLock();
    $('winner').textContent=g.win===team?'行动成功':'行动失败';$('summary').textContent='进攻 '+g.score[0]+'　:　'+g.score[1]+' 防守　 /　 '+me().kill+' 次淘汰　 '+me().death+' 次阵亡';panel('finish')
   }
  }
  blood=Math.max(0,blood-dt);hit=Math.max(0,hit-dt);down=Math.max(0,down-dt);recoil*=Math.exp(-dt*12);
 }
 let q=g.p[watch];world.draw(g,watch,watch===id?a:q.a,watch===id?v:q.v,dt,t,mode==='menu',watch===id?aim:q.aim);
 paint();requestAnimationFrame(loop)
}
loop();
