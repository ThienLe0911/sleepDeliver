// Ma Trơi mới: ngọn lửa ma có mặt; và nụ hoa đu dây
function flame(t,k,cy,W,H,seed){const pts=[];const N=16;for(let i=0;i<N;i++){const a=i/N*TAU+Math.PI/2;let x=Math.cos(a)*W,y=Math.sin(a);const up=y<0;y=y*(up?H*(.72+.28*Math.pow(-Math.sin(a),2.4)):W*.86);if(up){const h=-y/H;x*=1-.62*h*h;x+=Math.sin(t*5+h*3.4+seed)*20*h*k;y+=Math.sin(t*7+i*2.1+seed)*7*h}pts.push([x,cy+y])}return blob(pts)}
function drawWisp(ctx,x,y,s,mode,t){g=ctx;g.save();g.translate(x,y);const hot=mode!=='float';const sq=mode==='warn'?1+.05*Math.sin(t*40):1;g.scale(s*sq,s/sq);if(mode==='dive')g.rotate(2.25);
 const bob=mode==='float'?Math.sin(t*2.3)*7:0;g.translate(0,bob);const C=hot?{g:'rgb(255,130,60)',a:['#ffe9a0','#ff9a3c','#e2442e'],b:'#b02a3c',c:['#fffbe0','#ffd45e','#ff9a3c'],eye:'#5a1420'}:{g:'rgb(70,200,235)',a:['#a8fff4','#3fcbe6','#2a63c9'],b:'#2a3aa8',c:['#ffffff','#c9fff6','#6fe6ec'],eye:'#12305c'};
 glow(0,0,210,C.g,.55);const st=mode==='dive'?1.55:mode==='warn'?.8:1;
 for(let i=0;i<4;i++){const u=((t*.55+i*.25)%1);g.globalAlpha=(1-u)*.8;const q=blob([[-7,0],[0,-13],[7,0],[0,8]].map(v=>[v[0]*(1-u*.5)+Math.sin(i*2.2+t*3)*34,v[1]-70*st-u*95]));q.yy=[-200,0];g.fillStyle=C.a[1];g.fill(q)}g.globalAlpha=1;
 g.save();g.globalAlpha=.8;paint(flame(t,1,8,62,128*st,0),{fill:C.a,shade:C.b,rim:'#ffffff'},{k:.9});g.restore();
 paint(flame(t+.4,.8,14,44,82*st,1.3),{fill:C.c,rim:'#ffffff'},{k:.6});
 // hai tay lửa
 for(const d of[-1,1])paint(leaf(d*50,12,46,22,d>0?-.35+Math.sin(t*3)*.25-(mode==='warn'?.8:0):Math.PI+.35-Math.sin(t*3)*.25+(mode==='warn'?.8:0),d*.25),{fill:C.a,rim:'#fff'},{k:.4});
 g.fillStyle=C.eye;for(const d of[-1,1]){g.save();g.translate(d*17+4,8);if(hot){g.rotate(-d*.4);g.beginPath();g.ellipse(0,0,8,11,0,0,TAU);g.fill();g.fillStyle='#ffe9a0';g.beginPath();g.arc(1,1,3.4,0,TAU);g.fill();g.fillStyle=C.c[1];g.fillRect(-14,-14,28,9)}else{const bl=(t%3)>2.85?.15:1;g.scale(1,bl);g.beginPath();g.ellipse(0,0,8,12.5,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(2.5,-4.5,3.2,0,TAU);g.fill()}g.restore();g.fillStyle=C.eye}
 g.beginPath();if(hot){g.moveTo(-9,32);g.quadraticCurveTo(4,20,17,32);g.quadraticCurveTo(4,42,-9,32);g.fill()}else{g.ellipse(4,30,4.5,5.5,0,0,TAU);g.fill()}
 g.restore()}
function drawBud(ctx,x,y,s,t,near,label){g=ctx;g.save();g.translate(x,y);g.scale(s,s);const sw=Math.sin(t*1.4)*.05;g.save();g.translate(0,-330);g.rotate(sw);g.translate(0,330);
 line([[0,-330],[7,-230],[-6,-130],[0,-34]],8,'#1f4a33');line([[-1,-330],[6,-230],[-7,-130],[-1,-34]],3,'#8fd07a',.8);
 for(const[yy,d]of[[-270,1],[-205,-1],[-140,1],[-88,-1]])paint(leaf(0,yy,40,20,d>0?.35:Math.PI-.35,d*.15),{fill:['#c6ee8c','#4d9a55'],rim:'#f4ffd0',line:'#1f4a33'},{lw:2,k:.35});
 const o=near?1:.35+.1*Math.sin(t*2);glow(0,10,near?190:120,'rgb(255,190,110)',near?.95:.6);
 const PK={fill:['#fff0f6','#ff9ec2','#d9508e'],shade:'#a8306f',rim:'#ffffff',line:'#6d1f4e'};
 for(const a of[-1.25,1.25,-.72,.72,0])paint(leaf(Math.sin(a*o)*6,-24,72,38,Math.PI/2-a*o*1.05,0),PK,{lw:2.2,k:.55});
 glow(0,30,52,'rgb(255,236,170)',1);g.fillStyle='#fffbe0';g.beginPath();g.arc(0,24+o*8,8+o*4,0,TAU);g.fill();
 paint(leaf(-20,-32,26,18,.5,0),{fill:['#c6ee8c','#4d9a55'],rim:'#fff',line:'#1f4a33'},{lw:2,k:.3});paint(leaf(20,-32,26,18,Math.PI-.5,0),{fill:['#c6ee8c','#4d9a55'],rim:'#fff',line:'#1f4a33'},{lw:2,k:.3});g.restore();
 if(near){g.save();g.globalAlpha=.9;g.strokeStyle='#fff1c4';g.lineWidth=3.5;const k=1+.04*Math.sin(t*5);for(let i=0;i<4;i++){g.beginPath();g.arc(0,10,86*k,i*TAU/4+t*.6,i*TAU/4+t*.6+.85);g.stroke()}g.restore();
  g.font='600 30px "DejaVu Sans",sans-serif';const w=g.measureText(label).width+82;g.fillStyle='rgba(12,24,30,.78)';g.beginPath();g.roundRect(-w/2,112,w,54,27);g.fill();g.strokeStyle='rgba(255,226,160,.7)';g.lineWidth=2;g.stroke();g.fillStyle='#ffe2a0';g.beginPath();g.roundRect(-w/2+10,121,36,36,9);g.fill();g.fillStyle='#1b2a30';g.textAlign='center';g.fillText('E',-w/2+28,150);g.fillStyle='#fff6dc';g.textAlign='left';g.fillText(label,-w/2+58,150)}
 g.restore()}
