// Ba mẫu Lam, vẽ canvas 2D. Gốc: giữa hai chân (0,0), y âm là lên. Cao khoảng 400.
const TAU=Math.PI*2, lerp=(a,b,u)=>a+(b-a)*u, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), sm=u=>{u=clamp(u);return u*u*(3-2*u)};
let g;
function bbox(pts){let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return[y0,y1]}
// đường cong kín trơn qua các điểm (Catmull-Rom)
function blob(pts,closed=true){const P=new Path2D(),n=pts.length;const at=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];P.moveTo(...pts[0]);
 for(let i=0;i<(closed?n:n-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);P.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}
 if(closed)P.closePath();P.yy=bbox(pts);return P}
function leaf(x,y,len,w,ang,bend=0){const c=Math.cos(ang),s=Math.sin(ang);const at=(u,v)=>{const b=bend*u*u*len;return[x+c*u*len-s*(v*w+b),y+s*u*len+c*(v*w+b)]};
 const P=new Path2D();const a=at(0,0),t=at(1,0),l1=at(.22,-.62),l2=at(.72,-.5),r1=at(.22,.62),r2=at(.72,.5);
 P.moveTo(...a);P.bezierCurveTo(...l1,...l2,...t);P.bezierCurveTo(...r2,...r1,...a);P.closePath();P.yy=bbox([a,t,l1,l2,r1,r2]);P.rib=[0,.25,.5,.75,.92].map(u=>at(u,0));return P}
function rot(p,o,a){const c=Math.cos(a),s=Math.sin(a),x=p[0]-o[0],y=p[1]-o[1];return[o[0]+x*c-y*s,o[1]+x*s+y*c]}
function paint(P,c,o={}){const [y0,y1]=P.yy;const gr=g.createLinearGradient(0,y0,0,y1);c.fill.forEach((k,i)=>gr.addColorStop(i/(c.fill.length-1),k));
 g.save();g.fillStyle=gr;g.fill(P);g.clip(P);
 const inv=new Path2D();inv.rect(-900,-1200,1800,2000);inv.addPath(P);
 const inner=(dx,dy,bl,col,al)=>{g.save();g.globalAlpha=al;g.filter=`blur(${bl*(o.px||1)}px)`;g.translate(dx,dy);g.fillStyle=col;g.fill(inv,'evenodd');g.restore()};
 const k=o.k||1;if(c.shade)inner(11*k,-15*k,11*k,c.shade,.85);if(c.rim){inner(-5*k,6*k,3*k,c.rim,.95)}
 if(o.in)o.in();g.restore();
 if(c.line){g.strokeStyle=c.line;g.lineWidth=(o.lw||3)*.72;g.globalAlpha=.85;g.lineJoin='round';g.stroke(P);g.globalAlpha=1}}
function line(pts,w,col,al=1){g.save();g.globalAlpha=al;g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke(blob(pts,false));g.restore()}
function ik(a,b,l1,l2,dir){let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.min(Math.hypot(dx,dy),l1+l2-.5);const base=Math.atan2(dy,dx),k=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));return[a[0]+Math.cos(base+dir*k)*l1,a[1]+Math.sin(base+dir*k)*l1]}
function limb(a,m,b,w0,w1,c){g.save();g.lineCap='round';g.lineJoin='round';const P=new Path2D();P.moveTo(...a);P.quadraticCurveTo(...m,...b);
 for(const[w,col]of[[w0+3.4,c.line],[w0,c.fill[0]]]){g.strokeStyle=col;g.lineWidth=w;g.stroke(P)}
 g.strokeStyle=c.rim;g.globalAlpha=.55;g.lineWidth=w0*.28;g.translate(-w0*.22,-w0*.12);g.stroke(P);g.restore()}
function glow(x,y,r,col,al=1){g.save();g.globalCompositeOperation='screen';g.globalAlpha=al;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(.35,col.replace('rgb','rgba').replace(')',',.35)'));q.addColorStop(1,col.replace('rgb','rgba').replace(')',',0)'));g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.restore()}
function sword(h,ang){const c=Math.cos(ang),s=Math.sin(ang);const P=leaf(h[0]+c*14,h[1]+s*14,140,25,ang,-.06);
 glow(h[0]+c*78,h[1]+s*78,80,'rgb(90,230,215)',.35);
 line([[h[0]-c*24,h[1]-s*24],[h[0]+c*18,h[1]+s*18]],11,'#5b3a24');
 paint(P,{fill:['#e9fff6','#7deedd','#2fa9ad'],shade:'#1c7f92',rim:'#ffffff',line:'#175b66'},{lw:2.5,k:.45});
 line(P.rib,2.5,'#f4fffb',.9);
 const l=leaf(h[0]+c*14,h[1]+s*14,34,15,ang+1.9,.1);paint(l,{fill:['#c9f08a','#5fa04a'],rim:'#f3ffd0',line:'#2f5a2c'},{lw:2,k:.3})}
// đường chuyển động
function pose(clip,t){const p={hip:[0,-92],lean:0,bob:0,head:0,fL:[-20,0],fR:[20,0],hB:[-44,-120],hF:[46,-112],sw:.95,wind:0,sway:Math.sin(t*1.9),lag:0,blink:0,mood:'calm',ear:0,look:0};
 const b=(t%3.6);p.blink=b>3.35?Math.sin((b-3.35)/.25*Math.PI):0;
 if(clip==='idle'){const s=Math.sin(t*2.1);p.bob=s*4;p.head=Math.sin(t*1.05)*.035;p.hF[1]+=s*3;p.hB[1]+=s*4;p.sw=.92+s*.03;p.wind=.12+.06*Math.sin(t*1.3)}
 if(clip==='run'){const f=t*TAU/.62;const foot=a=>[Math.cos(a)*58+4,-Math.max(0,Math.sin(a))*44];p.fR=foot(f);p.fL=foot(f+Math.PI);p.bob=-Math.abs(Math.sin(f+.4))*15+4;p.lean=.24;p.head=-.05+Math.sin(f*2)*.04;p.hB=[-40+Math.cos(f)*34,-118+Math.sin(f*2)*5];p.hF=[34+Math.cos(f+Math.PI)*16,-104];p.sw=2.75+Math.sin(f)*.08;p.wind=1;p.sway=Math.sin(f*2-.9);p.lag=.42+Math.sin(f*2-.6)*.16;p.mood='focus'}
 if(clip==='slash'){const u=(t%1.1)/1.1;const w=sm(u/.24),s=sm((u-.24)/.13),r=sm((u-.55)/.4);const A=lerp(lerp(lerp(.92,-2.5,w),1.15,s),.92,r);p.sw=A;const R=62;const up=lerp(0,1,w)*(1-s);p.hF=[lerp(46,-6,up)+s*(1-r)*34,-112-up*110+s*(1-r)*4];p.lean=lerp(0,-.14,w)*(1-s)+s*(1-r)*.24;p.fR=[20+s*(1-r)*34,0];p.fL=[-20-s*(1-r)*16,0];p.bob=s*(1-r)*12;p.wind=.2+s*(1-r)*.7;p.lag=s*(1-r)*.45-up*.15;p.head=-up*.1;p.mood='focus';p.arc=s>0.02&&u<.5?[s,1-sm((u-.33)/.16)]:null}
 if(clip==='vine'){const s=Math.sin(t*2.6);p.air=1;p.hF=[70,-300];p.hB=[-30,-150];p.fR=[-26-s*10,-34];p.fL=[-62-s*12,-22];p.lean=.34+s*.05;p.sw=null;p.wind=.9;p.lag=.4;p.mood='joy'}
 return p}
function skel(p,H){const hip=[p.hip[0],H.hip+p.bob],up=[Math.sin(p.lean),-Math.cos(p.lean)];const neck=[hip[0]+up[0]*H.torso,hip[1]+up[1]*H.torso];const headA=p.lean*.45+p.head;return{hip,neck,headA,R:q=>{const z=rot(q,[0,0],headA);return[neck[0]+z[0],neck[1]+z[1]]},T:q=>{const z=rot(q,[0,0],p.lean);return[hip[0]+z[0],hip[1]+z[1]]}}}
function eyes(R,A,c,p,o){const {mood,blink}=p;const open=mood==='sleep'?0:1-blink;for(const[x,w]of[[o.x-o.gap/2,.86],[o.x+o.gap/2,1]].map((v,i)=>o.back?v:v)){const[cx,cy]=R([x,o.y]);g.save();g.translate(cx,cy);g.rotate(A);
  const rw=o.rw*w,rh=o.rh*(mood==='wonder'?1.14:mood==='focus'?.8:mood==='fear'?1.06:1);
  if(open<.2||mood==='joy'){g.strokeStyle=c.eye;g.lineWidth=6.5;g.lineCap='round';g.beginPath();if(mood==='joy')g.arc(0,rh*.35,rw*.95,Math.PI*1.12,Math.PI*1.88);else g.arc(0,-rh*.25,rw*.9,Math.PI*.15,Math.PI*.85);g.stroke()}
  else{g.scale(1,open);g.save();g.beginPath();g.ellipse(0,0,rw,rh,0,0,TAU);const q=g.createLinearGradient(0,-rh,0,rh);q.addColorStop(0,c.eye);q.addColorStop(.45,c.eye);q.addColorStop(1,c.iris);g.fillStyle=q;g.fill();g.clip();
   if(mood==='focus'){g.fillStyle=c.lid;g.beginPath();g.moveTo(-40,-60);g.lineTo(40,-60);g.lineTo(40,-rh*.42);g.lineTo(-40,-rh*.8);g.fill()}
   g.restore();const s=mood==='fear'?.6:1;g.fillStyle='#fff';g.beginPath();g.ellipse(rw*.3,mood==='focus'?-rh*.02:-rh*.36,rw*.34*s,rh*.27*s,0,0,TAU);g.fill();g.globalAlpha=.75;g.beginPath();g.arc(-rw*.32,rh*.4,rw*.17,0,TAU);g.fill()}
  g.restore()}
 const[mx,my]=R([o.x+2,o.my]);g.save();g.translate(mx,my);g.rotate(A);g.strokeStyle=c.eye;g.lineWidth=4;g.lineCap='round';g.beginPath();if(mood==='wonder'){g.ellipse(0,3,5,6.5,0,0,TAU);g.fillStyle=c.eye;g.fill()}else if(mood==='fear'){g.moveTo(-9,3);g.quadraticCurveTo(-4,-4,0,2);g.quadraticCurveTo(4,7,9,1);g.stroke()}else{const w=mood==='joy'?11:7;g.arc(0,-w*.5,w,Math.PI*.2,Math.PI*.8);g.stroke()}g.restore();
 if(o.blush){for(const x of[o.x-o.gap*.98,o.x+o.gap*.92]){const[q,z]=R([x,o.y+o.rh*1.15]);g.save();if(o.clip)g.clip(o.clip);g.globalAlpha=mood==='joy'?.62:.36;g.filter=`blur(4px)`;g.fillStyle=o.blush;g.beginPath();g.ellipse(q,z,13,7,A,0,TAU);g.fill();g.restore()}}}
function scarfTail(root,len,w,p,c,ph,drop){const wind=p.wind,s=Math.sin(ph)*.22;const a=lerp(Math.PI*.5+drop,Math.PI*1.02,wind*.86)+s*(.4+wind*.5);paint(leaf(root[0],root[1],len,w,a,(-.18+s)*(wind>.5?1:-1)),c,{lw:2.5,k:.6})}
const AMB={fill:['#ffe08a','#f6a63a','#c9601f'],shade:'#a8431c',rim:'#fff3bf',line:'#6d2c14'};
function arc(p,c){if(!p.arc)return;const[s,a]=p.arc;const a0=lerp(-2.2,1.0,Math.max(0,s-.9)),a1=lerp(-2.2,1.0,s),N=26,out=[],inn=[];for(let i=0;i<=N;i++){const u=i/N,th=lerp(a0,a1,u),w=Math.sin(Math.PI*Math.pow(u,1.7))*46;out.push([44+Math.cos(th)*190,-140+Math.sin(th)*176]);inn.push([44+Math.cos(th)*(190-w),-140+Math.sin(th)*(176-w)])}
 const P=new Path2D();out.forEach((q,i)=>i?P.lineTo(...q):P.moveTo(...q));inn.reverse().forEach(q=>P.lineTo(...q));P.closePath();g.save();g.globalCompositeOperation='screen';for(const[al,bl,col]of[[.5,16,c],[.75,3,c],[.6,0,'#ffffff']]){g.globalAlpha=a*al;g.filter=bl?`blur(${bl}px)`:'none';g.fillStyle=col;g.fill(P)}g.restore()}

// ---------- A: Lá Non ----------
function A(t,p){const H={hip:-74,torso:62};const K=skel(p,H),{hip,neck,headA,R,T}=K;const IV={fill:['#fffdf0','#f7ecd0','#dcc79b'],shade:'#b99a6c',rim:'#ffffff',line:'#5c4632'};const GR={fill:['#dff3a6','#93c763','#3f8a55'],shade:'#1f6148',rim:'#f8ffd6',line:'#22452f'};const LG={fill:['#8a5f3e'],rim:'#e2b98a',line:'#3b2619'};
 const e=p.ear,sw=p.sway*.05,back=p.lag;const ear=(x,y,a,len,w,far)=>{const q=R([x,y]);const an=headA+a-back*.9+sw*(far?-1:1)+e;const L=leaf(q[0],q[1],len,w,an,-.16-back*.25);paint(L,far?{...GR,fill:['#a9d07c','#5fa05a','#2c6e4c']}:GR,{lw:3,k:.8});const c=Math.cos(an),s=Math.sin(an);const I=leaf(q[0]+c*16,q[1]+s*16,len*.72,w*.5,an,-.2-back*.3);g.save();g.globalAlpha=.85;paint(I,{fill:['#ffd9a0','#f0996a','#c86f58'],rim:'#fff0c8'},{k:.4});g.restore();line(L.rib,2.5,'#f4ffd8',.5)};
 scarfTail([neck[0]-14,neck[1]+2],112,34,p,{...AMB,fill:['#e8922e','#b8551c','#8a3a18']},t*3.1,.35);
 limb(T([-6,-46]),ik(T([-6,-46]),p.hB,38,38,1),p.hB,15,12,LG);
 for(const[f,x]of[[p.fL,-13],[p.fR,15]]){const h=[hip[0]+x,hip[1]-6];limb(h,ik(h,[f[0],f[1]-8],44,44,-1),[f[0],f[1]-8],17,14,LG);paint(blob([[f[0]-15,f[1]-2],[f[0]-10,f[1]-17],[f[0]+8,f[1]-17],[f[0]+25,f[1]-4],[f[0]+18,f[1]+1],[f[0]-8,f[1]+1]]),{fill:['#a87850','#6d472c'],rim:'#eac596',line:'#3b2619'},{lw:2.5,k:.4})}
 if(p.air)limb(T([14,-46]),ik(T([14,-46]),p.hF,100,100,1),p.hF,15,12,LG);
 ear(-34,-92,-2.35,142,46,true);ear(-2,-108,-1.72,166,52,false);
 const bd=blob([[-27,-72],[-42,-30],[-39,4],[-14,20],[16,20],[40,2],[40,-32],[26,-72]].map(T));paint(bd,GR,{in:()=>{const c=T([13,-14]);g.save();g.filter='blur(7px)';g.fillStyle='#fbf6d2';g.globalAlpha=.8;g.beginPath();g.ellipse(c[0],c[1],23,31,p.lean,0,TAU);g.fill();g.restore()}});
 for(let i=0;i<4;i++){const q=T([-33+i*18,-2+((i%2)*7)]);paint(leaf(q[0],q[1],36,22,Math.PI/2+p.lean+(i-1.5)*-.16+p.wind*.2,.05),GR,{lw:2,k:.35})}
 const hd=blob([[-70,-62],[-60,-108],[-18,-134],[36,-130],[70,-98],[76,-54],[52,-18],[8,-4],[-44,-16]].map(R));
 paint(hd,IV,{in:()=>{for(const[x,y,r]of[[-52,-92,.5],[58,-110,.4]]){const a=R([x,y]);line([[a[0],a[1]],[a[0]+14*r*2,a[1]+5],[a[0]+20*r*2,a[1]+18]],3,'#cbb083',.7)}const f=R([-46,-40]);g.save();g.filter='blur(12px)';g.fillStyle='#8fbf6a';g.globalAlpha=.5;g.beginPath();g.ellipse(f[0],f[1],24,34,0,0,TAU);g.fill();g.restore()}});
 for(const[a,l]of[[-.95,40],[-1.5,30],[-.35,34]]){const q=R([30,-128]);paint(leaf(q[0],q[1],l,17,a+headA+p.sway*.08-back*.4,.1),{fill:['#eaffb0','#8ccf5a','#4b9a4c'],rim:'#ffffff',line:'#2a5a30'},{lw:2,k:.3})}
 eyes(R,headA,{eye:'#123038',iris:'#2fd6c4',lid:'#efe0bd'},p,{x:28,gap:50,y:-62,rw:13.5,rh:19,my:-31,blush:'#ff8f6a',clip:hd});
 paint(blob([[-34,-10],[-20,-22],[14,-20],[38,-10],[30,8],[0,14],[-30,6]].map(q=>{const z=rot(q,[0,0],p.lean);return[neck[0]+z[0],neck[1]+z[1]]})),AMB,{k:.5});
 for(let i=0;i<5;i++){const z=rot([-24+i*13,4],[0,0],p.lean);paint(leaf(neck[0]+z[0],neck[1]+z[1],27,17,Math.PI/2+(2-i)*.2+p.lean,0),AMB,{lw:2,k:.3})}
 scarfTail([neck[0]-26,neck[1]+2],134,36,p,AMB,t*3.1+.9,.12);
 if(p.sw!==null)sword(p.hF,p.sw);if(!p.air)limb(T([14,-46]),ik(T([14,-46]),p.hF,p.air?95:36,p.air?95:36,1),p.hF,16,13,LG);arc(p,'#8ffbe8')}

// ---------- B: Cáo Rêu ----------
function B(t,p){const H={hip:-84,torso:66};const K=skel(p,H),{hip,neck,headA,R,T}=K;const FU={fill:['#f6fff4','#cdeede','#74b8a8'],shade:'#3f8784',rim:'#ffffff',line:'#1d4248'};const DK={fill:['#2c5a5c'],rim:'#8fd8c8',line:'#122e33'};const back=p.lag;
 // đuôi
 {const o=T([-22,-10]);const w=p.wind;const s=p.sway;const an=lerp(-2.35,-3.0,w)+s*.09;const L=212;const c=Math.cos(an),n=Math.sin(an);const at=(u,v)=>{const cur=(-.55+s*.12+w*.3)*u*u*L*.6;return[o[0]+c*u*L-n*(v+cur),o[1]+n*u*L+c*(v+cur)]};
  const tail=blob([at(0,-9),at(.22,-30),at(.5,-44),at(.76,-34),at(1.02,2),at(.8,30),at(.66,26),at(.55,42),at(.4,33),at(.28,36),at(.12,15)]);const tip=at(.95,0);glow(tip[0],tip[1],120,'rgb(120,255,214)',.42);
  paint(tail,FU,{in:()=>{const z=at(.92,0);const q=g.createRadialGradient(z[0],z[1],4,z[0],z[1],96);q.addColorStop(0,'#fffbd8');q.addColorStop(.4,'rgba(150,255,214,.9)');q.addColorStop(1,'rgba(90,220,200,0)');g.fillStyle=q;g.fillRect(-600,-900,1200,1200)}});
  for(const v of[-16,0,14])line([.25,.45,.62,.78].map(u=>at(u,v*(1.25-u))),3,'#ffffff',.55)}
 limb(T([-8,-50]),ik(T([-8,-50]),p.hB,38,38,1),p.hB,14,11,DK);
 for(const[f,x]of[[p.fL,-12],[p.fR,13]]){const h=[hip[0]+x,hip[1]-6];const k=ik(h,[f[0],f[1]-8],48,48,-1);limb(h,k,[f[0],f[1]-8],16,11,DK);paint(blob([[f[0]-10,f[1]-1],[f[0]-8,f[1]-15],[f[0]+6,f[1]-15],[f[0]+24,f[1]-3],[f[0]+16,f[1]+1]]),{fill:['#3a7272','#1f4449'],rim:'#a5eadb',line:'#122e33'},{lw:2.5,k:.35})}
 const ear=(x,y,a,len,w,far)=>{const q=R([x,y]);const an=headA+a-back*.55+p.sway*.03*(far?-1:1)+p.ear;const c=Math.cos(an),s=Math.sin(an);const at=(u,v)=>[q[0]+c*u*len-s*(v*w-back*18*u*u),q[1]+s*u*len+c*(v*w-back*18*u*u)];paint(blob([at(-.12,-.52),at(.4,-.42),at(1,-.02),at(.42,.44),at(-.12,.52)]),far?{...FU,fill:['#b7dcd0','#7fb8ac','#4a8684']}:FU,{k:.7});paint(blob([at(0,-.26),at(.4,-.22),at(.78,0),at(.4,.24),at(0,.28)]),{fill:['#2d6466','#ff9f6b'],shade:'#1b4247'},{k:.4});paint(leaf(...at(.9,0),26,13,an+.5,.1),{fill:['#d8ff9a','#62ad4d'],rim:'#fff',line:'#27512d'},{lw:2,k:.25})};
 if(p.air)limb(T([12,-50]),ik(T([12,-50]),p.hF,100,100,1),p.hF,14,11,DK);
 ear(-30,-88,-2.12,100,58,true);ear(6,-92,-1.52,122,66,false);
 paint(blob([[-22,-74],[-34,-34],[-28,6],[-4,18],[20,14],[33,-10],[31,-42],[21,-74]].map(T)),FU,{in:()=>{const c=T([14,-34]);g.save();g.filter='blur(6px)';g.fillStyle='#ffffff';g.globalAlpha=.9;g.beginPath();g.ellipse(c[0],c[1],17,34,p.lean,0,TAU);g.fill();g.restore()}});
 // áo choàng lá
 paint(blob([[-24,-76],[-46,-30-p.wind*4],[-58-p.wind*30,8-p.wind*16],[-36-p.wind*16,10],[-22,2],[-10,12],[-2,-20],[8,-72]].map(T)),{fill:['#3f8f6a','#23665a','#153f46'],shade:'#0d2c36',rim:'#b4f0b8',line:'#0f2b30'},{k:.7});
 const hd=blob([[-58,-54],[-50,-98],[-12,-120],[32,-116],[60,-88],[72,-54],[96,-34],[78,-18],[34,-6],[-12,-8],[-50,-20],[-74,-22]].map(R));
 paint(hd,FU,{in:()=>{const f=R([58,-16]);g.save();g.filter='blur(7px)';g.fillStyle='#ffffff';g.globalAlpha=.95;g.beginPath();g.ellipse(f[0],f[1],46,20,headA,0,TAU);g.fill();g.restore();const m=leaf(...R([26,-122]),44,22,Math.PI/2+headA,0);g.fillStyle='#4fb59a';g.globalAlpha=.8;g.fill(m)}});
 {const n=R([92,-34]);g.fillStyle='#16333a';g.beginPath();g.ellipse(n[0],n[1],8,6,headA,0,TAU);g.fill()}
 eyes(R,headA,{eye:'#16333a',iris:'#ffb44a',lid:'#c4e8d8'},p,{x:24,gap:46,y:-58,rw:12,rh:17,my:-27,blush:'#ff9f88',clip:hd});
 paint(blob([[-32,-8],[-18,-20],[14,-18],[34,-8],[28,9],[0,14],[-28,8]].map(q=>{const z=rot(q,[0,0],p.lean);return[neck[0]+z[0],neck[1]+z[1]]})),AMB,{k:.5});
 scarfTail([neck[0]-24,neck[1]+2],96,30,p,AMB,t*3.2+.4,.2);
 if(p.sw!==null)sword(p.hF,p.sw);if(!p.air)limb(T([12,-50]),ik(T([12,-50]),p.hF,p.air?100:36,p.air?100:36,1),p.hF,15,12,DK);arc(p,'#a5ffe0')}

// ---------- C: Nai Trăng ----------
function C(t,p){const H={hip:-96,torso:84};const K=skel(p,H),{hip,neck,headA,R,T}=K;const BO={fill:['#fffaf0','#efe6da','#b9aebb'],shade:'#8b7c98',rim:'#ffffff',line:'#3d3250'};const CL={fill:['#5a5fae','#3d3f86','#25285e'],shade:'#171a45',rim:'#b9c8ff',line:'#13153a'};const LG={fill:['#4a3c5c'],rim:'#c3aed0',line:'#1d1730'};const back=p.lag,w=p.wind;
 const horn=(x,y,m,far)=>{const q=(a,b)=>R([x+a*m,y+b]);const col=far?'#8c7f95':'#d9cdbf',ln='#3d3250';const trunk=[q(0,0),q(-10,-34),q(-6,-68),q(12,-100)],b1=[q(-9,-36),q(12,-52),q(20,-74)],b2=[q(-7,-62),q(-28,-80),q(-32,-104)];for(const[W,k]of[[15,ln],[9.5,col]]){for(const b of[trunk,b1,b2])line(b,b===trunk?W:W*.82,k)}
  for(const[b,i]of[[trunk,3],[b1,2],[b2,2]]){const z=b[i],pu=.75+.25*Math.sin(t*2.4+i*2+x);glow(z[0],z[1],46,'rgb(255,214,130)',.75*pu);g.fillStyle='#fff6cf';g.beginPath();g.ellipse(z[0],z[1]-3,6.5,9,headA,0,TAU);g.fill();g.fillStyle='#ffc24d';g.beginPath();g.ellipse(z[0],z[1]+2,5,4.5,0,0,TAU);g.fill()}};
 const ear=(x,y,a,len,wd,far)=>{const q=R([x,y]);const an=headA+a-back*(far?.5:.6)+p.sway*.05+p.ear;const L=leaf(q[0],q[1],len,wd,an,.12);paint(L,far?{...BO,fill:['#c9bfcb','#a498ae','#7d7190']}:BO,{k:.5});const c=Math.cos(an),s=Math.sin(an);paint(leaf(q[0]+c*10,q[1]+s*10,len*.7,wd*.5,an,.12),{fill:['#e7a8a0','#b7788c']},{})};
 limb(T([-8,-62]),ik(T([-8,-62]),p.hB,42,42,1),p.hB,13,10,LG);
 // vạt áo sau
 paint(blob([[-20,-84],[-44-w*14,-34],[-66-w*62,14-w*40+p.sway*8],[-38-w*42,22-w*22],[-24-w*20,14],[0,18],[10,-80]].map(T)),{...CL,fill:['#ffb84f','#d9702a','#8e3a22'],rim:'#ffe6a0',shade:'#7a2d1c'},{k:.8});
 for(const[f,x]of[[p.fL,-11],[p.fR,12]]){const h=[hip[0]+x,hip[1]-4];limb(h,ik(h,[f[0],f[1]-10],55,52,-1),[f[0],f[1]-10],14,9,LG);paint(blob([[f[0]-9,f[1]+1],[f[0]-6,f[1]-16],[f[0]+7,f[1]-16],[f[0]+15,f[1]+1]]),{fill:['#e8d9c4','#8d7c88'],rim:'#fff',line:'#1d1730'},{lw:2.5,k:.3})}
 if(p.air)limb(T([14,-62]),ik(T([14,-62]),p.hF,100,100,1),p.hF,13,10,LG);
 ear(-28,-66,-2.95,62,28,true);horn(-12,-104,-.85,true);
 const cl=blob([[-22,-90],[-38,-48],[-50-w*16,2],[-54-w*20,20],[-30-w*8,14],[-14,24],[6,14],[24,22],[40,10],[34,-44],[20,-90]].map(T));
 paint(cl,CL,{in:()=>{for(const[x,y,r]of[[-24,-30,3],[-32,-4,2.4],[-6,-14,3.2],[16,-2,2.4],[-10,-48,2],[20,-34,2.6]]){const q=T([x,y]);g.fillStyle='#fff2c2';g.globalAlpha=.9;g.beginPath();g.arc(q[0],q[1],r,0,TAU);g.fill()}g.globalAlpha=1;line([[-54,12],[-30,6],[-14,16],[6,6],[24,14],[40,2]].map(T),4,'#ffcf6e',.95)}});
 const hd=blob([[-44,-56],[-40,-92],[-10,-114],[26,-112],[50,-88],[58,-54],[62,-24],[44,-4],[18,-4],[-14,-14],[-36,-30]].map(R));
 paint(hd,BO,{in:()=>{const n=R([52,-14]);g.save();g.filter='blur(6px)';g.fillStyle='#c98f8a';g.globalAlpha=.6;g.beginPath();g.ellipse(n[0],n[1],16,11,0,0,TAU);g.fill();g.restore()}});
 {const q=R([26,-90]);g.save();g.translate(...q);g.rotate(headA-.4);g.fillStyle='#ffc65a';g.beginPath();g.arc(0,0,12,Math.PI*.35,Math.PI*1.65);g.arc(6,0,10,Math.PI*1.58,Math.PI*.42,true);g.fill();g.restore();glow(q[0],q[1],34,'rgb(255,200,100)',.5);const n=R([55,-20]);g.fillStyle='#3d3250';g.beginPath();g.ellipse(n[0],n[1],7,5,headA+.4,0,TAU);g.fill()}
 horn(16,-106,1,false);ear(-22,-78,-2.72,74,34,false);
 eyes(R,headA,{eye:'#231b3d',iris:'#7f9dff',lid:'#dcd0cc'},p,{x:18,gap:42,y:-54,rw:11,rh:16.5,my:-25,blush:'#e88a86',clip:hd});
 paint(blob([[-28,-6],[-16,-18],[12,-16],[30,-6],[26,10],[0,16],[-26,9]].map(q=>{const z=rot(q,[0,0],p.lean);return[neck[0]+z[0],neck[1]+z[1]]})),AMB,{k:.5});
 if(p.sw!==null)sword(p.hF,p.sw);if(!p.air)limb(T([14,-62]),ik(T([14,-62]),p.hF,p.air?100:40,p.air?100:40,1),p.hF,14,11,LG);arc(p,'#c9d4ff')}
const WHO={A,B,C};
function draw(ctx,who,x,y,s,clip,t,over={}){g=ctx;g.save();g.translate(x,y);g.scale(s,s);const p=Object.assign(pose(clip,t),over);WHO[who](t,p);g.restore()}
