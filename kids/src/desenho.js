// Desenhos do Ronald Jump Kids, todos em canvas: bichos, ovos, orelhas e os mundos.
const TAU = Math.PI * 2, INK = '#14264a';
export const W = 390, H = 700; // tamanho do mundo desenhado; o chão fica em y=560

export const BICHOS=[
 {id:'sapo',art:'o',nome:'Sapo Tibum',cor:'#5cc24a',cl:'#d8f5a8',ovo:'#9be27a',ceu:['#8fe3f0','#e4fbd8'],m:['#7fcf8a','#4fae62'],ch:'#3b9655',f:'Um sapo-touro salta cerca de 2 metros.'},
 {id:'coelho',art:'a',nome:'Coelha Pipoca',cor:'#fff1f4',cl:'#ffc4d4',ovo:'#ffb3cb',ceu:['#a5dcff','#ffe6ef'],m:['#b6e08a','#8acb63'],ch:'#6cb84e',f:'O recorde de salto alto de um coelho é de quase 1 metro.'},
 {id:'canguru',art:'o',nome:'Canguru Boing',cor:'#d98545',cl:'#ffdcae',ovo:'#ffb26b',ceu:['#ffd08a','#fff0c9'],m:['#ec9a62','#d8713e'],ch:'#c25a2e',f:'Um canguru passa de 9 metros em um só salto.'},
 {id:'golfinho',art:'o',nome:'Golfinho Pirueta',cor:'#3f9fe0',cl:'#dff3ff',ovo:'#7fd0ff',ceu:['#7ad7f2','#dffaff'],m:['#4fc0dc','#2a9fc6'],ch:'#f3d58f',f:'Um golfinho salta mais de 4 metros para fora da água.'},
 {id:'pulga',art:'a',nome:'Pulga Faísca',cor:'#9a63d8',cl:'#e6d0ff',ovo:'#c79bff',ceu:['#c8b6ff','#ffe3f6'],m:['#a58be8','#7f66cf'],ch:'#6650b5',f:'Uma pulga salta dezenas de vezes o próprio tamanho.'},
 {id:'gato',art:'o',nome:'Gato Mola',cor:'#566079',cl:'#cfd6e6',ovo:'#9fb0d6',ceu:['#ffb99a','#ffe9c7'],m:['#8a9bd0','#6577b4'],ch:'#4a5b98',f:'O gato gira no ar para cair de pé.'}];

export const el=(c,x,y,a,b,cor,r=0)=>{c.fillStyle=cor;c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);c.fill()};
const forma=(c,cor,f)=>{c.fillStyle=cor;c.beginPath();f(c);c.fill()};
const risco=(c,cor,w,f)=>{c.strokeStyle=cor;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();f(c);c.stroke()};
const arred=(c,x,y,w,h,r,cor)=>forma(c,cor,()=>c.roundRect(x,y,w,h,r));
function bola(c,x,y,a,b,cor){c.save();c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.clip();c.fillStyle=cor;c.fillRect(x-a,y-b,a*2,b*2);
  c.fillStyle='rgba(20,38,74,.14)';c.beginPath();c.rect(x-a,y-b,a*2,b*2);c.ellipse(x-a*.22,y-b*.18,a*1.02,b*1.02,0,0,TAU);c.fill('evenodd');el(c,x-a*.45,y-b*.58,a*.2,b*.11,'rgba(255,255,255,.45)',-.5);c.restore()}
const olho=(c,x,y,r)=>{el(c,x,y,r,r*1.15,INK);el(c,x-r*.3,y-r*.4,r*.38,r*.38,'#fff')};
// orelhas (servem no bicho e na criança). 0,0 = centro da cabeça de raio 36
export function orelhas(c,b){const k=b.cor,l=b.cl;
  if(b.id==='sapo')for(const s of[-1,1]){bola(c,s*20,-32,15,15,k);el(c,s*20,-33,10,10,'#fff');olho(c,s*20,-32,6)}
  if(b.id==='coelho')for(const s of[-1,1]){c.save();c.translate(s*16,-28);c.rotate(s*.2);el(c,0,-28,11,34,k);el(c,0,-26,5.5,24,l);c.restore()}
  if(b.id==='canguru')for(const s of[-1,1]){c.save();c.translate(s*21,-26);c.rotate(s*.45);el(c,0,-17,10,22,k);el(c,0,-15,5,14,l);c.restore()}
  if(b.id==='golfinho')forma(c,k,()=>{c.moveTo(-16,-30);c.quadraticCurveTo(-6,-62,22,-66);c.quadraticCurveTo(10,-48,18,-28)});
  if(b.id==='pulga')for(const s of[-1,1]){risco(c,k,5,()=>{c.moveTo(s*12,-30);c.quadraticCurveTo(s*14,-54,s*28,-58)});el(c,s*29,-59,7,7,'#ffd43b')}
  if(b.id==='gato')for(const s of[-1,1]){forma(c,k,()=>{c.moveTo(s*4,-31);c.lineTo(s*29,-60);c.lineTo(s*36,-14)});forma(c,'#ffb3cb',()=>{c.moveTo(s*14,-32);c.lineTo(s*27,-49);c.lineTo(s*30,-24)})}
}
// bicho com os pés em 0,0 e uns 130 de altura
export function bicho(c,b,x,y,e=1,ar=0){const k=b.cor,l=b.cl;c.save();c.translate(x,y);c.scale(e*(1-ar*.06),e*(1+ar*.08));
  if(b.id==='canguru')risco(c,k,16,()=>{c.moveTo(16,-18);c.quadraticCurveTo(58,-4,62,-30)});
  if(b.id==='gato')risco(c,k,11,()=>{c.moveTo(22,-22);c.bezierCurveTo(62,-18,40,-62,60,-72)});
  if(b.id==='golfinho'){forma(c,k,()=>{c.moveTo(0,-26);c.quadraticCurveTo(-40,-10,-36,2);c.quadraticCurveTo(-14,-4,0,-8);c.quadraticCurveTo(14,-4,36,2);c.quadraticCurveTo(40,-10,0,-26)})}
  else if(b.id==='pulga')for(const s of[-1,1])risco(c,INK,5,()=>{c.moveTo(s*14,-22);for(let i=1;i<5;i++)c.lineTo(s*(14+(i%2?9:-4)),-22+i*(5+ar*2))});
  else for(const s of[-1,1])el(c,s*18,-5+ar*4,b.id==='canguru'?20:16,8,b.id==='coelho'?'#ffd9e2':k);
  for(const s of[-1,1]){c.save();c.translate(s*28,-46);c.rotate(s*(-.5-ar*1.1));el(c,0,12,8,18,k);c.restore()}
  bola(c,0,-36,32,33,k);el(c,0,-32,20,23,l);
  if(b.id==='canguru')risco(c,'#b9652f',3,()=>c.arc(0,-34,14,.15,Math.PI-.15));
  c.translate(0,-86);orelhas(c,b);bola(c,0,0,38,33,k);
  if(b.id==='golfinho'){bola(c,0,13,19,10,k);olho(c,-19,-3,6);olho(c,19,-3,6);risco(c,INK,3,()=>{c.moveTo(-13,15);c.quadraticCurveTo(0,23,13,15)})}
  else if(b.id==='sapo'){risco(c,INK,3.5,()=>{c.moveTo(-22,4);c.quadraticCurveTo(0,24,22,4)});el(c,-4,-6,2,2,INK);el(c,4,-6,2,2,INK)}
  else{olho(c,-15,-3,7);olho(c,15,-3,7);el(c,0,8,5,3.6,b.id==='gato'?'#ffb3cb':INK);risco(c,INK,3,()=>{c.moveTo(-9,14);c.quadraticCurveTo(-4,20,0,13);c.quadraticCurveTo(4,20,9,14)});
    if(b.id==='gato')for(const s of[-1,1])for(const d of[-3,4])risco(c,'#fff',2,()=>{c.moveTo(s*24,9+d/2);c.lineTo(s*46,7+d*2)});
    if(b.id==='coelho')arred(c,-4,17,8,8,2,'#fff')}
  el(c,-26,10,6,4,'rgba(255,110,130,.5)');el(c,26,10,6,4,'rgba(255,110,130,.5)');c.restore()}
export function ovo(c,b,x,y,e=1,fase=0,bal=0){c.save();c.translate(x,y);c.scale(e,e);c.rotate(bal);
  const cam=()=>{c.moveTo(0,-112);c.bezierCurveTo(34,-112,46,-62,46,-44);c.bezierCurveTo(46,-14,26,0,0,0);c.bezierCurveTo(-26,0,-46,-14,-46,-44);c.bezierCurveTo(-46,-62,-34,-112,0,-112)};
  c.save();c.beginPath();cam();c.clip();c.fillStyle=b.ovo;c.fillRect(-60,-120,120,130);
  for(const[a,d,r]of[[-26,-30,11],[18,-20,13],[28,-58,8],[-14,-84,8]])el(c,a,d,r,r*1.1,'rgba(255,255,255,.55)');
  c.fillStyle='rgba(20,38,74,.14)';c.beginPath();c.rect(-60,-130,120,140);c.ellipse(-11,-62,48,62,0,0,TAU);c.fill('evenodd');el(c,-20,-90,6,12,'rgba(255,255,255,.7)',.5);
  if(fase){forma(c,INK,()=>{c.moveTo(-50,-62);[[-32,-74],[-18,-60],[0,-76],[16,-60],[32,-74],[50,-62],[50,-44],[32,-54],[16,-40],[0,-54],[-18,-40],[-32,-54],[-50,-44]].forEach(p=>c.lineTo(...p))});olho2(c,-13,-57);olho2(c,13,-57)}
  c.restore();c.restore()}
const olho2=(c,x,y)=>{el(c,x,y,8,8,'#fff');el(c,x,y,4.5,5,INK)};
const nuvem=(c,x,y,e)=>{for(const[a,b,r]of[[-26,4,16],[0,-6,24],[26,4,17]])el(c,x+a*e,y+b*e,r*e,r*e,'#fff');arred(c,x-40*e,y+4*e,82*e,16*e,8*e,'#fff')};
const estrela=(c,x,y,r,cor,g=0)=>forma(c,cor,()=>{for(let i=0;i<10;i++){const a=g-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}});
// mundo: chão em y=560. sobe = quanto a câmera subiu
export function mundo(c,b,sobe){
  const g=c.createLinearGradient(0,-900+sobe,0,520+sobe);g.addColorStop(0,'#12204a');g.addColorStop(.42,'#3a4fa8');g.addColorStop(.7,b.ceu[0]);g.addColorStop(1,b.ceu[1]);c.fillStyle=g;c.fillRect(-300,-300,W+600,H+600);
  c.save();c.translate(0,sobe);
  if(sobe>60){for(let i=0;i<46;i++)estrela(c,(Math.sin(i*127.1)*43758.5%1+1)/2*W,-880+(Math.sin(i*311.7)*24634.6%1+1)/2*640,2+i%4,'#fff6c9');bola(c,300,-520,54,54,'#fff3c4');el(c,284,-534,10,9,'#e8d690');el(c,318,-506,13,12,'#e8d690');el(c,290,-498,6,6,'#e8d690')}
  el(c,330,262,34,34,'#ffd43b');nuvem(c,70,300,.9);nuvem(c,250,346,.6);
  const mar=b.id==='golfinho';
  if(mar){c.fillStyle=b.m[0];c.fillRect(0,420,W,300);c.fillStyle=b.m[1];c.fillRect(0,470,W,300);for(let i=0;i<9;i++)risco(c,'rgba(255,255,255,.6)',3,()=>{const x=(i*83)%W,y=436+(i*29)%80;c.moveTo(x,y);c.quadraticCurveTo(x+12,y-8,x+24,y)})}
  else if(b.id==='canguru'){forma(c,b.m[0],()=>{c.moveTo(-10,580);c.lineTo(30,430);c.quadraticCurveTo(90,408,150,430);c.lineTo(190,580)});forma(c,b.m[1],()=>{c.moveTo(180,600);c.lineTo(240,460);c.quadraticCurveTo(310,440,400,455);c.lineTo(400,600)})}
  else{el(c,70,600,220,170,b.m[0]);el(c,340,620,230,150,b.m[1]);c.fillStyle=b.m[1];c.fillRect(W,480,300,300)}
  forma(c,b.ch,()=>{c.moveTo(-200,560);c.quadraticCurveTo(195,512,W+200,560);c.lineTo(W+200,H+sobe);c.lineTo(-200,H+sobe)});
  if(b.id==='sapo'){el(c,200,690,190,46,'#5cc8e0');el(c,60,690,30,10,'#8ae07a')}
  for(let i=0;i<8;i++){const x=(i*61+14)%W,y=572+(i*37)%50;if(mar)estrela(c,x,y+8,6,'#ff9d6b');else if(b.id==='canguru')el(c,x,y,7,4,'#a54a24');else{for(let j=0;j<5;j++)el(c,x+Math.cos(j*TAU/5)*5,y+Math.sin(j*TAU/5)*5,4,4,'#fff');el(c,x,y,3.5,3.5,'#ffd43b')}}
  c.restore()}

