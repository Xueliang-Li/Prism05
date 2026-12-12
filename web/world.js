'use strict';
class Station {
 constructor(canvas){
  const T=THREE,P=Prism,H=P.H,pi=Math.PI;
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  this.renderer.autoClear=false;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.scene=new T.Scene();this.hands=new T.Scene();
  const scene=this.scene,cam=this.cam=new T.PerspectiveCamera(77,1,.045,340);
  this.hcam=new T.PerspectiveCamera(64,1,.015,8);
  scene.background=new T.Color(0xa6dcf9);scene.fog=new T.FogExp2(0xc3dded,.0105);
  for(let s of [scene,this.hands]){
   s.add(new T.HemisphereLight(0xfff7ec,0x90b2dd,1.68));
   let sun=new T.DirectionalLight(0xffdfad,2.13);sun.position.set(-35,48,34);s.add(sun);
   if(s===scene){
    sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:3,far:134});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.026;sun.shadow.bias=-.0002;
    for(let z of [-5,6])for(let lv of [0,H]){
     let l=new T.PointLight(lv?0x86eeff:0xffdec5,33,10,1.6);l.position.set(z<0?-4:3,lv+3.27,z);scene.add(l)
    }
   }
   let rim=new T.DirectionalLight(0x85d6ff,1.03);rim.position.set(20,14,-25);s.add(rim)
  }
  let sky=new T.Mesh(new T.SphereGeometry(262,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;void main(){vec3 p=normalize(v);float h=smoothstep(-0.04,.55,p.y);float d=length(p-normalize(vec3(-.63,.29,-.85)));vec3 c=mix(vec3(.99,.81,.67),vec3(.09,.38,.69),pow(h,.53));c+=vec3(1.,.69,.37)*(.22/(1.+d*6.)+.41*exp(-d*8.)+.66*(1.-smoothstep(.048,.051,d)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));
  this.sky=sky;scene.add(sky);
  const bodyMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.07});
  const basic=new T.MeshBasicMaterial({vertexColors:true});
  const white=0xcbd9e4,iron=0x283845,coal=0x142432,light=0x607d93,teal=0x087f8d,orange=0xf66024,gold=0xffb922,cyan=0x4dffff,black=0x0b141e,glass=0x153448;
  let seed=267;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  let cube=new T.BoxGeometry().toNonIndexed(),cylinder=new T.CylinderGeometry(.5,.5,1,12).toNonIndexed(),cone=new T.ConeGeometry(.5,1,7).toNonIndexed();
  const pivot=new T.Object3D(),vn=new T.Vector3(),color=new T.Color(),nm=new T.Matrix3();
  class Batch{
   constructor(){this.p=[];this.c=[];this.n=[]}
   b(x,y,z,w,h,d,c,rz=0,ry=0,rx=0,geom=cube){
    color.setHex(c);pivot.position.set(x,y,z);pivot.scale.set(w,h,d);pivot.rotation.set(rx,ry,rz,'YXZ');pivot.updateMatrix();nm.getNormalMatrix(pivot.matrix);
    let a=geom.attributes;
    for(let i=0;i<a.position.count;i++){
     vn.fromBufferAttribute(a.position,i).applyMatrix4(pivot.matrix);this.p.push(vn.x,vn.y,vn.z);
     vn.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();this.n.push(vn.x,vn.y,vn.z);
     this.c.push(color.r,color.g,color.b)
    }
    return this
   }
   mesh(parent=scene,mat=bodyMat){
    const geo=new T.BufferGeometry();
    for(let [k,v]of [['position',this.p],['normal',this.n],['color',this.c]])geo.setAttribute(k,new T.Float32BufferAttribute(v,3));
    let m=new T.Mesh(geo,mat);m.receiveShadow=mat===bodyMat;m.castShadow=mat===bodyMat&&parent===scene;if(parent)parent.add(m);return m
   }
  }
  this.Batch=Batch;
  const a=new Batch(),lights=new Batch(),terrain=new Batch(),deck=new Batch(),inlay=new Batch();
  const box=a.b.bind(a),lit=lights.b.bind(lights),tbox=terrain.b.bind(terrain),mark=deck.b.bind(deck);
  let textures=new Map();
  const label=this.label=(txt,x,y,z,w,h,fg='#e3f7ff',bg='',angle=0,flat=false,parent=scene)=>{
   let key=[txt,w/h,fg,bg].join('|');
   if(!textures.has(key)){
    let el=document.createElement('canvas');el.width=768;el.height=Math.min(1024,Math.round(768*h/w));
    let c=el.getContext('2d');
    if(bg){c.fillStyle=bg;c.fillRect(0,0,el.width,el.height)}
    c.font='1000 '+Math.round(el.height*.81)+'px Arial,"Microsoft YaHei"';c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,384,el.height*.555,753);
    let tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    textures.set(key,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}))
   }
   let o=new T.Mesh(new T.PlaneGeometry(w,h),textures.get(key));o.position.set(x,y,z);o.rotation.y=angle;if(flat)o.rotation.x=-pi/2;parent.add(o);return o
  };
  // Silhouette layers in the high valley
  for(let j=0;j<2;j++)for(let i=0;i<37;i++){
   let an=(i+rand())*pi*2/37,r=j?80:127,x=Math.sin(an)*r,z=Math.cos(an)*r;
   let h=(.5+rand()*.54)*(j?22:45),w=h*(1.3+rand()*.9);
   tbox(x,h*.5-6,z,w,h,w,j?0x51718d:0x9bb8d5,0,an,0,cone);
   tbox(x,h*.85-6,z,w*.307,h*.313,w*.307,0xe5f7ff,0,an,0,cone)
  }
  for(let i=0;i<155;i++){
   let t=rand()*pi*2,r=48+rand()*19,x=r*Math.sin(t),z=r*Math.cos(t),h=3+rand()*10;
   tbox(x,h*.3,z,.32,h*.64,.32,iron);
   for(let k=0;k<3;k++){
    let w=h*(.42-.072*k),y=h*(.36+.204*k);
    tbox(x,y,z,w,h*.48,w,0x214858,0,t,0,cone);
    tbox(x,y+.052*h,z,w*.85,h*.39,w*.85,0xd0e6f2,0,t,0,cone)
   }
  }
  terrain.mesh();
  box(0,-.23,0,235,.4,235,0xd8e6f4);
  for(let i=0;i<360;i++){
   let x=(rand()-.5)*62,z=(rand()-.5)*57;
   if(Math.abs(x)<16&&Math.abs(z)<12)continue;
   box(x,-.028,z,rand()*1.4+.12,.008,rand()*.2+.04,rand()<.5?0xaac3d7:0xf6fbff,0,rand())
  }
  for(let s of [-1,1]){
   for(let j=-6;j<=6;j++){
    box(j*4,.7,23.9*s,3.99,1.4,.48,light);box(j*4,1.46,23.9*s,3.99,.12,.58,white);
    box(24.4*s,.7,j*4,.48,1.4,3.99,light);box(24.4*s,1.46,j*4,.58,.12,3.99,white);
    if(j%2===0){box(j*4,1,23.9*s,.41,2,.6,iron);box(24.4*s,1,j*4,.61,2,.41,iron)}
   }
   box(s*19,-.03,0,5,.045,44,light);
   for(let h of [14.5,17.7,20.8]){
    box(0,-.024,h*s,7.6,.04,3,0x617588);
    for(let j of [-1,1])box(j*3.7,.003,h*s,.068,.015,2.25,gold)
   }
   box(0,4.24,s*12.22,32.85,.44,.92,iron);box(0,4.48,s*12.35,32.85,.1,1.02,white);
   box(s*16.24,4.25,0,.92,.44,24.7,iron);
   box(s*16.16,7.95,0,.66,.73,24.6,teal);
   for(let j=-3;j<=3;j++)box(16.15*s,4,j*4,.5,8,.18,iron);
   for(let side of [-1,1]){
    let z=12.25*s;
    for(let j of [2,7.81,12.22,15.82]){
     box(j*side,4.2,z,.39,8.5,.52,iron);box(j*side,4.36,z+s*.31,.145,7.72,.12,j>12?orange:light)
    }
    box(4.9*side,6.32,z,5.32,3.53,.19,teal);
    box(4.9*side,6.66,z+.105*s,5.31,2.78,.09,0x145369);
    for(let j=0;j<9;j++)box((2.51+j*.59)*side,6.68,z+.174*s,.065,2.87,.09,iron);
    box(4.9*side,6.32,z+.25*s,5.42,1.21,.14,coal);
    label(side*s===1?'07   //   RELAY':'POLARIS',4.9*side,6.34,z+.33*s,4.8,1.03,'#ddf9fd','',s<0?pi:0);
    box(10*side,4.93,z,4.5,.27,.6,orange);box(10*side,7.72,z,4.6,.57,.54,orange);
    for(let j of [7.97,12.03]){
     box(side*j,6.21,z,.15,2.62,.56,orange);
     lit(side*j,6.21,z+.3*s,.04,2.12,.07,0xffdba6)
    }
    label('↑   ASCEND',10*side,2.01,z+.02*s,3,.7,'#ffdf83','#1a3849',s<0?pi:0);
    for(let k of [0,1,2,3,4])box((3.1+side*0+2.75*k)*side,1.94,z-.06*s,.06,3.86,.13,light);
    box(8.93*side,.34,z,13.5,.52,.21,iron);
    for(let y of [1.2,1.57,1.94,2.31,2.68,3.05])box(14*side,y,z+.1*s,2.6,.12,.18,iron);
    for(let y of [5.32,5.7,6.08,6.46,6.84,7.22])box(14*side,y,z+.1*s,2.6,.14,.18,teal)
   }
   box(0,4.03,s*12.65,5.45,.46,1.26,iron);
   lit(0,3.8,s*12.89,3.72,.08,.19,0xb7ffff);
   label('01    /    ENTRY',0,5.4,s*12.24,3.52,.78,'#092338','#f5b442',s<0?pi:0);
   for(let j of [1,-1])box(s*16.11,1.92,8+2*j,.35,3.84,.22,orange)
  }
  box(0,8.56,0,32.8,.36,24.85,iron);
  box(0,8.82,0,32.86,.22,24.91,0xdbe8ef);
  for(let s of [-1,1]){
   box(0,9.25,12.08*s,32.1,.74,.22,light);box(0,9.65,12.08*s,32.12,.13,.3,white);
   box(16.04*s,9.25,0,.22,.74,24.4,light)
  }
  box(-6.5,10,2,11,2.4,9,teal);box(-6.5,11.36,2,11.43,.34,9.46,white);
  for(let j=-11;j<=-2;j++)box(j,10.13,6.53,.87,1.36,.15,glass);
  for(let [x,z,h]of [[-8,0,11],[11,3,6],[2,-7,8]]){
   for(let j of [-1,1])box(x+.69*j,9+h/2,z,.13,h,.13,iron);
   for(let i=0;i<h;i++){
    box(x,9.5+i,z,.115,1.76,.12,i%3?iron:orange,i%2?.93:-.93);
    if(i%2===0)box(x,9.5+i,z,1.51,.09,.16,light)
   }
   box(x,9+h,z,.18,5,.18,orange);lit(x,11.5+h,z,.25,.32,.25,0xff3814);
  }
  for(let j of [-1,1]){
   box(5.5*j,9.9,-3,.43,2.42,.43,iron);
   box(5.5*j,11.1,-3,4.85,.54,4.85,white,0,.26,-.86,cylinder);
   box(5.5*j,11.31,-3.21,4,.31,4,teal,0,.26,-.86,cylinder)
  }
  for(let o of P.blocks){
   let {x,y,z,w,d,h,k}=o;
   if(k==='case'||k==='cargo'){
    let c=k==='cargo'?0x22546b:0x3b5263;
    box(x,y,z,w,h,d,c);
    for(let s of [-1,1]){
     box(x,y+s*(h/2-.08),z,w+.036,.129,d+.036,iron);
     box(x+s*w*.33,y,z,.09,h+.015,d+.055,light);
     box(x,y,z+s*(d/2+.02),w*.32,h*.18,.04,gold);
     box(x+s*(w/2+.014),y,z,.05,h*.14,d*.47,orange)
    }
    box(x,y+h/2+.01,z,w*.9,.03,d*.91,light);
    let b=y-h/2;box(x,b+.017,z,w+.24,.017,d+.22,b===0?0x394a5c:0x415364)
   }else{
    box(x,y,z,w,h,d,k==='rail'?iron:k==='sill'?light:white);
    if(k==='sill'||Math.abs(x)===16||Math.abs(z)===12)continue;
    box(x,y-h*.43,z,w+.04,.52,d+.04,iron);
    box(x,y+1.21,z,w+.038,.27,d+.04,y>H?teal:orange);
    if(k==='rail')for(let j=-3;j<4;j++)box(x,y,z+j*1.24,.38,h-.45,.074,light)
   }
  }
  box(0,-.13,0,32,.26,24,0x586f80);
  for(let o of P.floors)box(o.x,o.y,o.z,o.w,.2,o.d,0x63798b);
  for(let y of [0,H]){
   for(let s of [-1,1]){
    box(s*15.765,y+1.4,-3,.07,.28,17.9,y?teal:orange);
    for(let j=-11;j<=11;j+=2)if(j<6||j>10||y)box(s*15.77,y+2,j,.065,3.8,.045,light);
    for(let j of [-9,-5,0,5,10]){
     box(0,y+3.83,j,Math.abs(j)<4?21.98:31.58,.16,.33,iron);
     for(let side of [-1,1]){
      if(s===-1)continue;
      box(5*side,y+3.72,j,4.5,.16,.55,light);lit(5*side,y+3.63,j,4.18,.045,.43,0xe4ffff)
     }
    }
    box(0,y+1.55,s*11.78,.0+.001,.01,.01,white);
    for(let j of [-1,1]){
     box(9*j,y+1.06,s*11.78,13.45,.22,.09,y?teal:orange);
     box(9*j,y+.15,s*11.78,13.45,.29,.1,iron)
    }
    for(let z of [-5.9,5.9]){
     label(y?'02    /    LAB':'01    /    DOCK',s*10.89,y+2.6,z,2.94,.84,'#fff',y?'#00859f':'#d86727',s<0?pi/2:-pi/2);
     label(y?'▼   01':'▲   02',s*13.45,y+.015,z,3.55,1.55,'#ffdf80','',Math.PI*(z<0?1:0),true)
    }
    for(let z of [-1.1,4.65])for(let x of [2.3,9.9])box(s*x,y+.012,z,.05,.014,2.66,gold)
   }
   for(let i=-15;i<=15;i++){
    for(let j of [-1,1])box(i,y+.004,j*8,.024,.007,8,0x465566);
    if(Math.abs(i)<11)for(let j of [-1,1])box(i,y+.004,2.55*j,.02,.007,2.9,0x47586a)
   }
   for(let j of [-11,-9,-7,-5,-3,2,4,6,8,10])box(0,y+.004,j,Math.abs(j)<=4?21.9:31.6,.007,.02,0x414f63);
   label(y?'2F    /    NORTH':'1F    /    SOUTH',y?0:-6,y+2.05,-11.74,4.54,1.4,'#fff',y?'#08667d':'#cb5121')
  }
  for(let s of [-1,1]){
   for(let j=0;j<24;j++){
    let y=H*(j+.5)/24,z=4-(j+.5)/3;
    box(s*13.5,y-.12,z,4.73,.23,.345,light);box(s*13.5,y,z+.128,4.72,.026,.044,j%4===0?gold:white)
   }
   box(s*15.52,H/2+.94,0,.095,.09,9.02,gold,0,0,.483);
   for(let j of [1,-1])label(j<0?'2F':'1F',s*15.68,j<0?5.26:1.77,j*3,2,1.7,'#fff','#036378',-s*pi/2)
  }
  for(let o of P.sites){
   let c=o.n==='A'?0x02c4cc:gold;
   for(let s of [-1,1]){
    lit(o.x+2.47*s,o.y+.023,o.z,.083,.02,5,c);lit(o.x,o.y+.023,o.z+2.47*s,5,.02,.083,c);
    for(let j=-2;j<=2;j++)box(o.x+j,o.y+.016,o.z+2.19*s,.52,.014,.15,c,0,.4)
   }
   label(o.n,o.x,o.y+.036,o.z,2.4,2.7,'#fff','',0,true);
   label(o.n,o.x,o.y+2.18,-11.65,3.32,3.11,'#fff',o.n==='A'?'#058896':'#df721e')
  }
  for(let s of [-1,1]){
    for(let j of [1,-1]){
     for(let t of [0,1,2])box(s*(6.46+t*.22),2.03,j*12.32,.119,3.79,.112,t===1?orange:iron,0,0,0,cylinder);
     for(let y of [.62,2.88,3.56])box(s*6.68,y,j*12.32,.85,.08,.18,coal);
     for(let k of [0,H]){
      for(let t of [0,1,2])box(s*(7.3+.25*t),k+3.63,0,.109,.109,23.79,t===2?orange:light);
      box(s*1.31,k+3.64,0,.15,.11,23.9,iron);
      if(s===1)continue;
      for(let x of [-4,4])for(let t of [0,1]){
       box(x,k+3.54,j*(4.9+.16*t),3.76,.11,.12,white)
      }
     }
    }
    for(let z of [-6,-3,0,3,6])for(let k of [0,H]){
     box(s*15.69,k+1.85,z,.12,3.67,.2,iron);lit(s*15.61,k+2.39,z,.049,1.63,.079,0xb5f9ff)
    }
   }
   a.mesh();lights.mesh(scene,basic);
  const models={};
  function plate(o,k){
   let hatch=o.k==='hatch',length=hatch?o.w:Math.max(o.w,o.d),key=length+'_'+k+'_'+hatch;
   if(models[key])return models[key].clone();
   const a=new Batch(),b=a.b.bind(a),h=hatch?3:H,w=length;
   if(k===2){
    b(0,0,0,w,h,.25,iron);
    for(let i=0;i<10;i++)b(0,-h/2+(i+.5)*h/10,0,w-.03,h/10-.026,.3,i%2?teal:0x1e6c7c);
    for(let s of [-1,1]){
     b(s*w*.37,0,0,.116,h,.34,light);b(0,s*h*.36,0,w,.105,.36,cyan);
     b(0,0,.18*s,w*.33,.37,.04,coal);b(0,0,.21*s,w*.17,.08,.025,cyan)
    }
   }else{
    for(let i=0;i<8;i++)b(0,-h/2+(i+.5)*h/8,0,w-.028,h/8-.019,.201,i%2?0x946947:0xae8057);
    for(let s of [-1,1]){
     b(s*(w/2-.069),0,0,.093,h,.24,iron);b(0,s*(h/2-.092),0,w,.13,.245,iron);
     for(let side of [-1,1])b(0,0,.117*side,.113,Math.min(2.45,w*1.12),.025,gold,.61*s)
    }
    if(k===1)for(let i=0;i<9;i++)b((rand()-.5)*w*.7,(rand()-.5)*h*.65,0,.18,.29,.271,black,rand())
   }
   return models[key]=a.mesh(null)
  }
  let blueprint=new Batch();
  for(let o of P.panels){
   if(o.k!=='hatch')blueprint.b(o.x,o.y-H*.5+.026,o.z,o.w+.035,.052,o.d+.035,0x9e632a);
  }
  blueprint.mesh();
  this.walls=P.panels.map(o=>[null,1,2,3].map(k=>{
   if(!k)return null;
   let m=plate(o,k);m.position.set(o.x,o.y,o.z);if(o.k==='hatch')m.rotation.x=-pi/2;else if(o.d>o.w)m.rotation.y=pi/2;
   scene.add(m);m.castShadow=true;m.visible=k===3;return m
  }));

  function actor(team){
   let g=new T.Group(),torso=new Batch(),b=torso.b.bind(torso),trim=team?0xfe703c:0x1fe1ed,vest=team?0x5c4b53:0x324d66;
   b(0,1.13,0,.55,.62,.37,vest);b(0,1.25,-.13,.49,.41,.19,iron);
   b(0,1.14,.24,.42,.52,.18,iron);b(0,.89,0,.56,.127,.41,black);
   for(let s of [-1,1]){
    b(s*.21,1.25,-.21,.07,.47,.093,vest);b(s*.296,1.316,-.09,.162,.29,.23,trim);
    b(s*.28,1.174,-.164,.184,.245,.47,vest,0,0,-.29);
    b(s*.156,1.31,-.407,.173,.19,.247,coal);
    b(s*.24,1,0,.125,.177,.45,black);b(s*.202,1.634,0,.067,.211,.131,coal)
   }
   for(let j=-1;j<=1;j++)b(j*.115,1.12,-.25,.094,.184,.084,light);
   b(0,1.604,0,.405,.386,.406,black,0,0,0,cylinder);
   b(0,1.78,0,.457,.23,.464,iron,0,0,0,cylinder);
   b(0,1.703,-.144,.44,.074,.28,iron);b(0,1.632,-.21,.353,.104,.08,trim);b(0,1.48,-.18,.245,.156,.12,coal);
   b(.089,1.36,-.55,.149,.156,.72,black);b(.09,1.378,-.552,.155,.046,.35,trim);
   b(0,1.31,.336,.32,.108,.033,trim);
   torso.mesh(g);let legs=[];
   for(let s of [-1,1]){
    let l=new Batch();l.b(0,-.38,0,.219,.704,.25,vest).b(0,-.482,-.08,.21,.224,.139,iron).b(0,-.739,-.024,.229,.186,.354,coal);
    let foot=l.mesh(g);foot.position.set(.148*s,.845,0);legs.push(foot)
   }
   let shade=new T.Mesh(new T.CircleGeometry(.53,14),new T.MeshBasicMaterial({color:0x111d2e,transparent:true,opacity:.36,depthWrite:false}));shade.rotation.x=-pi/2;shade.position.y=.034;g.add(shade);
   scene.add(g);return {g,legs}
  }
  this.ropes=Array.from({length:10},()=>{
   const m=new T.Mesh(new T.CylinderGeometry(.024,.024,1,6),new T.MeshBasicMaterial({color:0xffac28}));scene.add(m);return m
  });
  this.actors=Array.from({length:10},(_,i)=>actor(i>=5));
  this.weps={};
  for(let [j,key]of Object.keys(P.guns).entries()){
   let a=new Batch(),b=a.b.bind(a),accent=[0xf77c33,0x41f5db,0xffc622,0x39d9fb,0xff7859,0xffbb63][j],len=[.74,.94,.82,.59,.73,.39][j],d=key==='side',scope=key==='long';
   b(0,0,-len/2,.135,.145,len,coal);b(0,.051,-len/2,.158,.08,len*.8,light);
   b(0,.097,-len*.6,.093,.03,len*.69,black);
   for(let s of [-1,1]){
    b(s*.073,.006,-len*.49,.023,.103,len*.71,j%2?0x1a475c:0xe2e6df);
    b(s*.087,.006,-len*.36,.009,.029,len*.36,accent);
    for(let k=0;k<5;k++)b(s*.091,.019,-len*(.58+k*.05),.012,.056,.017,black,.2);
    b(s*.066,.066,-.19,.024,.09,.062,iron)
   }
   for(let k=0;k<8;k++)b(0,.117,-len*(.46+k*.05),.114,.013,.017,iron);
   b(0,.014,-len-.031,.104,.117,.1,black);
   b(0,.018,-.028,.124,.101,.026,iron);b(0,.017,-.012,.072,.031,.012,accent);
   if(!d){
    if(scope){
     b(0,.177,-.33,.157,.36,.157,black,0,0,pi/2,cylinder);b(0,.177,-.144,.164,.026,.164,iron,0,0,pi/2,cylinder);b(0,.177,-.129,.125,.012,.125,0x11839b,0,0,pi/2,cylinder)
    }else{
     for(let s of [-1,1])b(.069*s,.171,-.224,.018,.11,.07,black);
     b(0,.228,-.224,.155,.02,.07,iron);b(0,.117,-.224,.145,.034,.08,black);
     b(0,.178,-.231,.009,.009,.009,0xff3b00)
    }
    b(-.112,-.13,-len*.76,.16,.2,.21,iron,.26);
    b(-.222,-.236,-len*.62,.173,.43,.18,0x42637b,-.84,0,.47);
    for(let i=0;i<4;i++)b(-.075,.002-i*.029,-len*.75,.116,.027,.134,black)
   }
   if(key==='heavy')b(0,-.131,-.4,.259,.2,.22,iron);
   b(.058,-.158,-.127,.18,.24,.15,black,-.08);b(.095,-.29,-.049,.183,.265,.16,vestColor(j),.19,0,-.36);
   let m=a.mesh(this.hands);m.visible=false;this.weps[key]=m
  }
  function vestColor(j){return j>2?0x56484e:0x324d69}
  this.bang=new T.Mesh(new T.OctahedronGeometry(.065),new T.MeshBasicMaterial({color:0xffcc43}));this.hands.add(this.bang);
  const pkg=new Batch();
  pkg.b(0,.24,0,.66,.48,.46,black).b(0,.36,0,.68,.068,.49,orange).b(0,.51,0,.45,.095,.31,cyan);
  this.pkg=pkg.mesh();this.pulse=new T.PointLight(0xff5c19,4,5);scene.add(this.pulse);
  this.projectiles=Array.from({length:24},()=>{
   let b=new Batch();b.b(0,0,0,.21,.155,.17,iron).b(0,.084,0,.16,.029,.14,orange);return b.mesh()
  });
  let vapor=document.createElement('canvas');vapor.width=vapor.height=128;
  let ctx=vapor.getContext('2d'),gradient=ctx.createRadialGradient(64,64,1,64,64,64);
  gradient.addColorStop(0,'rgba(235,244,250,.99)');gradient.addColorStop(.51,'rgba(195,208,224,.96)');gradient.addColorStop(1,'rgba(164,176,202,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(vapor);this.fog=[];
  for(let i=0;i<10;i++){
   let group=new T.Group();for(let j=0;j<11;j++){
    let sprite=new T.Sprite(new T.SpriteMaterial({map:tex,color:j%2?0xb2bec9:0xe8f5fc,depthWrite:false,transparent:true}));
    sprite.scale.setScalar(4.5);sprite.position.set(Math.cos(2.4*j)*1.39,(rand()-.46)*1.9,Math.sin(2.4*j)*1.43);group.add(sprite)
   }
   scene.add(group);this.fog.push(group)
  }
  this.sparks=[];for(let i=0;i<66;i++){
   let mesh=new T.Mesh(cube,new T.MeshBasicMaterial({color:gold}));mesh.visible=false;scene.add(mesh);this.sparks.push(mesh)
  }
  this.snow=new T.BufferGeometry();let snow=[];for(let i=0;i<1600;i++){
   let x=(rand()-.5)*66,z=(rand()-.5)*66;if(Math.abs(x)>17||Math.abs(z)>13)snow.push(x,rand()*17,z)
  }
  this.snow.setAttribute('position',new T.Float32BufferAttribute(snow,3));
  scene.add(new T.Points(this.snow,new T.PointsMaterial({color:0xffffff,size:.045,transparent:true,opacity:.78})));
  this.bob=0;this.last=-1;this.resize()
 }
 resize(){
  let w=innerWidth,h=innerHeight;
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.45,Math.sqrt(2650000/(w*h))));
  this.renderer.setSize(w,h,false);
  for(let c of [this.cam,this.hcam]){c.aspect=w/h;c.updateProjectionMatrix()}
 }
 fx(e,g,watch){
  if(e.k==='shot'&&e.src===watch)this.kick=1;
  if(!['shot','boom','debris','build'].includes(e.k))return;
  let p=g.p[e.src];
  let count=e.k==='shot'?4:20;
  for(let m of this.sparks)if(!m.visible&&count-->0){
   m.visible=true;m.position.set(e.x,e.y,e.z);
   let s=e.k==='shot'?.032:.105;
   m.scale.set(s,s,s*1.7);
   m.userData={vx:Math.random()*5-2.5,vy:Math.random()*5,vz:Math.random()*5-2.5,life:.12+Math.random()*.23};
   m.material.color.set(e.k==='build'?0x46f8fd:Math.random()<.5?0xffbb29:0xbd8653)
  }
  if(p&&e.k==='shot'&&p.id!==watch){
   let m=this.sparks.find(a=>!a.visible);if(!m)return;
   let a=Prism.eye(p),v=new THREE.Vector3(e.x,e.y,e.z),from=new THREE.Vector3(a.x,a.y-.16,a.z);
   m.position.copy(from).lerp(v,.5);m.lookAt(v);m.scale.set(.012,.012,from.distanceTo(v));m.visible=true;m.material.color.set(0xffeb9a);m.userData={life:.072,vx:0,vy:0,vz:0}
  }
 }
 draw(g,watch,ang,pitch,dt,t,menu,aim){
  const T=THREE,P=Prism,cam=this.cam,r=this.renderer,lerp=(a,b,u)=>a+(b-a)*u;
  let fl=1-Math.exp(-dt*24);
  for(let i=0;i<this.walls.length;i++){
   let hp=g.w[i];if(this.walls[i][2].visible!==(hp>100)||this.walls[i][3].visible!==(hp>36&&hp<=100))r.shadowMap.needsUpdate=true;for(let j=1;j<4;j++)this.walls[i][j].visible=(hp>100?2:hp>36?3:hp>0?1:0)===j
  }
  const show=g.p[watch];
  for(let p of g.p){
   let rope=this.ropes[p.id];rope.visible=!!p.rope&&!menu;
   if(rope.visible){rope.position.set(p.x+.35,4.19,p.z*.984);rope.scale.y=8.35}
   let {g:o,legs}=this.actors[p.id];o.visible=!!p.hp&&p.id!==watch&&!menu;
   let d=o.position.distanceTo(p),v=d>3||menu?1:fl;
   o.position.lerp(p,v);o.rotation.y=-p.a;o.scale.y=p.duck?.68:1;
   legs[0].rotation.x=-(legs[1].rotation.x=p.walk>.3?.45*Math.sin(t*12+p.id):.05)
  }
  let gun=show.slot?'side':show.gun;
  if(menu){
   let wide=innerWidth/innerHeight;
   cam.position.set(23+Math.sin(t*.18)*1.8,9.6+Math.sin(t*.16),38+Math.cos(t*.23)*1.5);
   cam.lookAt(wide>1.16?-10:0,4.68,2);cam.fov=wide>1.16?48:61;
  }else{
   let a=P.eye(show),rate=1-Math.exp(-dt*32);
   if(this.last!==watch||cam.position.distanceTo(a)>2.9||this.rd!==g.round)cam.position.copy(a);
   else cam.position.lerp(a,rate);
   this.bob+=dt*show.walk*2.48;
   cam.rotation.set(pitch, -ang,0,'YXZ');
   cam.fov=lerp(cam.fov,aim?P.guns[gun].zoom:77,1-Math.exp(-dt*18));
   this.rd=g.round
  }
  this.last=menu?-1:watch;cam.updateProjectionMatrix();cam.updateMatrixWorld();this.sky.position.copy(cam.position);
  let pos=this.snow.attributes.position;
  for(let i=0;i<pos.count;i++){let y=pos.getY(i)-dt*1.21;pos.setY(i,y<0?17:y)}pos.needsUpdate=true;
  for(let m of this.sparks)if(m.visible){
   let d=m.userData;d.life-=dt;d.vy-=dt*8;
   if(d.life<0)m.visible=false;else {m.position.x+=dt*d.vx;m.position.y+=dt*d.vy;m.position.z+=dt*d.vz}
  }
  this.pkg.visible=this.pulse.visible=!!g.bomb&&!menu;
  if(g.bomb){this.pkg.position.copy(g.bomb);this.pulse.position.copy(g.bomb);this.pulse.position.y+=.81;this.pulse.intensity=3+Math.sin(t*8)*2.97}
  let items=[...g.items,...g.p.map(p=>p.charge).filter(Boolean)];
  this.projectiles.forEach((m,i)=>{m.visible=!!items[i];if(m.visible)m.position.copy(items[i])});
  this.fog.forEach((m,i)=>{let f=g.smoke[i];m.visible=!!f;if(f){m.position.copy(f);m.rotation.y=t*.16;m.scale.setScalar(Math.min(1,f.life*2,(9-f.life)*3+.2))}});
  r.clear();r.render(this.scene,cam);
  if(menu||!show.hp||aim&&gun==='long')return;
  for(let k in this.weps)this.weps[k].visible=k===gun;
  let m=this.weps[gun],kick=this.kick||0;this.kick=kick*Math.exp(-dt*16);
  let rel=show.rel?Math.sin(Math.PI*show.rel/P.guns[gun].reload):0,run=Math.min(1,show.walk/4);
  this.zoom=lerp(this.zoom||0,aim?1:0,1-Math.exp(-dt*20));
  let z=this.zoom;
  m.scale.setScalar(.82);
  m.position.set(lerp(.232,0,z)+Math.sin(this.bob)*.014*run*(1-z),-.232+z*.086-rel*.185+Math.sin(t*2)*.002+Math.cos(this.bob*2)*.009*run+kick*.016,-.342+.112*z+kick*.078);
  m.rotation.set(.052*(1-z)+kick*.083+.54*rel,.124*(1-z)+.38*rel,-.46*rel);
  this.bang.visible=kick>.47;this.bang.position.copy(m.position);this.bang.position.z-=.82;this.bang.position.y+=.064;this.bang.position.x-=.089*(1-z);this.bang.scale.set(.82,1,2.2);
  r.clearDepth();r.render(this.hands,this.hcam)
 }
}
