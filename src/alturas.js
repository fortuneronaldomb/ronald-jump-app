// Conquistas "Alturas": cada salto vale 10 cm de subida e o treino vira a altura de um lugar conhecido.
// Tudo é desenhado no canvas (sem imagens para baixar), então também aparece no vídeo do treino.
// Medidas do desenho: 300 de largura, chão em y=400, topo do lugar em y≈120.
import { t, LOCALE } from "./i18n.js";

const TAU=Math.PI*2;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const poly=(c,col,p)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()};
const rect=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const disc=(c,col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};

const G=400,T=120;
function pulador(c,x,y,h,col,rope,ph){ // y = sola do pé
  const s=h/100;c.save();c.translate(x,y);c.scale(s,s);c.lineCap=c.lineJoin='round';
  const e=(a,b)=>{c.strokeStyle=rope;c.lineWidth=Math.max(3.4,1.5/s);c.beginPath();c.ellipse(0,-46,64,17,-.28,a,b);c.stroke()};
  e(Math.PI,TAU);
  c.strokeStyle=c.fillStyle=col;
  c.lineWidth=13;c.beginPath();c.moveTo(-5,-46);c.lineTo(-9,-24);c.lineTo(-17,-5);c.moveTo(5,-46);c.lineTo(12,-26);c.lineTo(5,-7);c.stroke();
  c.beginPath();c.moveTo(-15,-78);c.quadraticCurveTo(0,-84,15,-78);c.lineTo(9,-44);c.lineTo(-9,-44);c.closePath();c.fill();
  c.lineWidth=8;c.beginPath();c.moveTo(-13,-75);c.lineTo(-25,-58);c.lineTo(-33,-47);c.moveTo(13,-75);c.lineTo(25,-60);c.lineTo(33,-52);c.stroke();
  c.beginPath();c.ellipse(0,-94,8.5,10,0,0,TAU);c.fill();
  e(0,Math.PI);c.restore()}
export const ALTURAS=[
 {n:50,nome:'Girafa',frase:'Você já subiu a altura de uma girafa',sky:'#f0983a',sun:['#f8c566',205,190,78],g:'#43180f',j:'#fff6e4',r:'#1b7f8c',x:222,m:5,f(c){
   const k='#7a2f1b',p='#f3b45f';
   poly(c,k,[112,274,196,292,204,318,200,400,190,400,186,330,176,332,172,400,162,400,160,334,130,330,128,400,118,400,116,334,108,336,102,400,92,400,96,322]);
   poly(c,k,[96,318,112,274,140,280,108,152,90,150]);
   poly(c,k,[112,158,100,130,86,126,56,148,54,158,66,162,88,160,96,166]);
   c.strokeStyle=k;c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(92,130);c.lineTo(89,118);c.moveTo(100,132);c.lineTo(100,118);c.stroke();disc(c,k,89,117,3.4);disc(c,k,100,117,3.4);
   poly(c,k,[104,136,122,130,112,144]);c.lineWidth=4;c.beginPath();c.moveTo(200,300);c.quadraticCurveTo(212,320,207,344);c.stroke();disc(c,k,207,348,5);
   disc(c,p,84,140,2.4);
   for(const q of [[97,172,107,170,109,184,99,186],[100,194,112,191,114,206,102,209],[102,218,117,214,120,231,104,234],[104,244,122,239,126,258,106,262],[106,272,128,267,134,283,110,290],[104,300,122,294,126,314,106,318],[132,292,150,290,152,308,134,312],[158,292,176,294,174,312,160,310],[182,298,194,300,195,314,183,316],[136,318,154,314,156,326,138,326]])poly(c,p,q)}},
 {n:100,nome:'Trampolim olímpico',frase:'A plataforma mais alta dos saltos ornamentais',sky:'#35b9c9',sun:['#6fd3dc',84,180,60],g:'#0b4a72',j:'#0c2c4a',r:'#f58b3c',x:92,m:10,f(c){
   rect(c,'#f7f3e8',196,134,30,266);rect(c,'#b9d5d6',214,134,12,266);
   for(const[y,x]of[[132,66],[222,112],[310,104]]){rect(c,'#f7f3e8',x,y,150,11);rect(c,'#8fbcc2',x,y+11,150,5)}
   c.strokeStyle='#f7f3e8';c.lineWidth=3;c.beginPath();for(const y of[132,222,310]){c.moveTo(168,y-26);c.lineTo(224,y-26);c.moveTo(170,y);c.lineTo(170,y-26);c.moveTo(196,y);c.lineTo(196,y-26);c.moveTo(223,y);c.lineTo(223,y-26)}
   for(let i=0;i<30;i++){c.moveTo(238,398-i*9);c.lineTo(256,398-i*9)}c.moveTo(238,400);c.lineTo(238,132);c.moveTo(256,400);c.lineTo(256,132);c.stroke();
   c.strokeStyle='#5fc6d8';c.lineWidth=3;for(let i=0;i<7;i++){c.beginPath();for(let x=-600;x<=900;x+=6)c.lineTo(x,412+i*17+Math.sin(x/17+i*1.9)*3);c.globalAlpha=.75-i*.1;c.stroke()}c.globalAlpha=1}},
 {n:200,nome:'Esfinge de Gizé',frase:'Quatro mil e quinhentos anos aos seus pés',sky:'#dd5530',sun:['#f7b15a',226,206,46],g:'#6d2415',j:'#fff4df',r:'#46cbd8',x:98,m:20,f(c){
   poly(c,'#c2431f',[120,400,238,232,340,400]);poly(c,'#a93617',[238,232,340,400,262,400]);
   const L='#f3bd72',S='#a94f24',M='#d18643';
   poly(c,M,[120,300,160,286,250,300,280,330,290,400,110,400]);poly(c,S,[190,400,206,344,240,322,272,340,290,400]);
   poly(c,L,[16,382,110,372,150,372,150,400,16,400]);poly(c,S,[16,392,150,390,150,400,16,400]);
   poly(c,L,[66,300,136,300,146,378,60,378]);poly(c,M,[108,300,136,300,146,378,112,378]);
   poly(c,M,[66,136,134,136,166,252,156,306,130,304,70,304,44,306,34,252]);
   c.strokeStyle=S;c.lineWidth=4;for(let i=0;i<9;i++){const y=190+i*13,q=(y-136)/116;c.beginPath();c.moveTo(66-32*Math.min(q,1)+3,y);c.lineTo(66,y+2);c.moveTo(134+32*Math.min(q,1)-3,y);c.lineTo(134,y+2);c.stroke()}
   poly(c,L,[66,164,134,164,132,236,116,264,84,264,68,236]);poly(c,'#dd9d55',[100,164,134,164,132,236,116,264,100,264]);
   poly(c,L,[66,136,134,136,138,166,62,166]);poly(c,S,[62,160,138,160,138,167,62,167]);
   for(const x of[84,116]){c.fillStyle='#5d2312';c.beginPath();c.ellipse(x,194,9,4.5,0,0,TAU);c.fill();rect(c,S,x-11,181,22,4)}
   poly(c,S,[97,196,103,196,107,220,93,220]);rect(c,'#7d3216',86,238,28,5)}},
 {n:300,nome:'Cristo Redentor',frase:'Do pé ao topo da estátua, pulando',sky:'#2689a6',sun:['#f7d38a',150,196,92],g:'#08293b',j:'#0a2436',r:'#f26b21',x:150,m:30,f(c){
   poly(c,'#1a6480',[-1500,340,0,340,50,300,96,334,140,310,214,344,262,296,300,322,1800,322,1800,400,-1500,400]);
   const L='#fbf5e6',S='#cdbf9f';
   poly(c,'#0d3d54',[60,400,112,368,188,368,244,400]);
   poly(c,L,[128,212,172,212,178,300,184,372,116,372,122,300]);poly(c,S,[152,212,172,212,178,300,184,372,154,372]);
   poly(c,L,[26,186,40,180,128,172,172,172,260,180,274,186,260,194,218,198,214,214,172,220,128,220,86,214,82,198,40,194]);
   poly(c,S,[40,194,82,198,86,214,128,220,172,220,214,214,218,198,260,194,214,192,172,204,128,204,86,192]);
   poly(c,L,[138,176,162,176,160,150,140,150]);c.fillStyle=L;c.beginPath();c.ellipse(150,142,14,19,0,0,TAU);c.fill();c.fillStyle=S;c.beginPath();c.ellipse(150,142,14,19,0,-1.57,1.57);c.fill();
   c.strokeStyle='#a99a78';c.lineWidth=2;for(const[a,b]of[[136,128],[145,142],[158,160],[166,172]]){c.beginPath();c.moveTo(a,226);c.lineTo(b,370);c.stroke()}}},
 {n:500,nome:'Arco do Triunfo',frase:'Paris vista de cima da corda',sky:'#e58b8f',sun:['#f9c7a5',86,176,56],g:'#4a1d3f',j:'#4a1d3f',r:'#fff',x:150,m:50,f(c){
   const L='#fbe8cc',M='#e6c39f',S='#8a3f60';
   poly(c,'#c96c7c',[-1500,400,-1500,350,30,350,30,336,58,336,58,358,250,358,250,340,276,340,276,352,1800,352,1800,400]);
   rect(c,L,52,134,196,266);rect(c,M,200,134,48,266);rect(c,'#fff5e2',46,134,208,9);rect(c,'#fff5e2',46,186,208,9);rect(c,S,52,195,196,4);
   for(let x=62;x<240;x+=18)rect(c,S,x,152,9,24);
   c.fillStyle=S;c.beginPath();c.moveTo(114,400);c.lineTo(114,272);c.arc(150,272,36,Math.PI,0);c.lineTo(186,400);c.fill();
   c.fillStyle='#e58b8f';c.beginPath();c.moveTo(126,400);c.lineTo(126,280);c.arc(150,276,24,Math.PI,0);c.lineTo(174,400);c.fill();
   rect(c,'#fff5e2',52,268,62,7);rect(c,'#fff5e2',186,268,62,7);
   for(const x of[66,200]){rect(c,S,x,212,34,42);rect(c,L,x+4,216,26,34);rect(c,M,x,296,34,74);poly(c,S,[x+6,370,x+17,304,x+28,370])}}},
 {n:1000,nome:'Big Ben',frase:'Quatro metros acima da torre de Londres',sky:'#1c2f63',sun:['#f6dc94',222,176,40],g:'#080f22',j:'#fff',r:'#f58b3c',x:128,m:100,f(c){
   const r=rng(8);for(let i=0;i<150;i++)disc(c,'#ffffff'+(i%3?'66':'cc'),r()*600-150,r()*460-160,.6+r()*1.1);
   const L='#dfa450',M='#a9692b',S='#5b3318';
   poly(c,'#101c40',[-1500,400,-1500,344,22,344,22,330,30,316,38,330,38,344,190,344,190,326,198,308,206,326,206,344,262,344,262,322,272,300,282,322,282,344,1800,344,1800,400]);
   poly(c,M,[128,122,150,186,106,186]);poly(c,S,[128,122,150,186,128,186]);
   rect(c,L,102,186,52,16);for(let x=106;x<150;x+=9)rect(c,S,x,189,5,13);
   poly(c,M,[96,202,160,202,164,214,92,214]);rect(c,L,94,214,68,62);rect(c,M,150,214,12,62);
   disc(c,S,127,245,27);disc(c,'#fff6d8',127,245,23);c.strokeStyle='#2a1a10';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(127,245);c.lineTo(127,227);c.moveTo(127,245);c.lineTo(139,251);c.stroke();
   for(let i=0;i<12;i++)disc(c,'#2a1a10',127+Math.sin(i*TAU/12)*19,245-Math.cos(i*TAU/12)*19,1.3);
   rect(c,M,90,276,76,7);rect(c,L,98,283,60,117);rect(c,M,146,283,12,117);for(let x=104;x<144;x+=11)for(let y=290;y<396;y+=27)rect(c,S,x,y,5,20)}}];

const ease=v=>1-(1-v)**3;
const TOPO=[190,126,130,117,128,116]; // onde a pessoa pisa no fim da subida

export const altura=(n)=>ALTURAS.find(a=>a.n===n)||null;
export const melhorAltura=(saltos)=>ALTURAS.filter(a=>a.n<=saltos).pop()||null;
export const metros=(m)=>`${m.toLocaleString(LOCALE)} ${t("metros")}`;

// Desenha a cena preenchendo W x H. p: 0 a 1, o quanto já subiu. chao: altura do chão na tela (0 a 1).
export function desenharAltura(c,a,W,H,p=1,chao=.78,ocupa=.62){
  const q=ease(p),i=ALTURAS.indexOf(a),k=Math.min(W/300,H*ocupa/310);
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
  c.fillStyle=a.sky;c.fillRect(0,0,W,H);
  c.translate(W/2-150*k,H*chao-G*k);c.scale(k,k);
  disc(c,...a.sun);rect(c,a.g,-1500,G,3300,2000);a.f(c);
  const h=Math.max(30,Math.min(96,1.75/a.m*280)),y=G+(TOPO[i]-G)*q-Math.abs(Math.sin(p*Math.PI*9))*14*(1-p),yq=G+(T-G)*q;
  c.strokeStyle=a.j;c.lineCap='round';c.lineWidth=2.5;c.globalAlpha=.75;c.setLineDash([2,7]);
  c.beginPath();c.moveTo(286,G);c.lineTo(286,yq);c.stroke();
  c.setLineDash([]);c.globalAlpha=1;c.beginPath();c.moveTo(278,yq);c.lineTo(294,yq);c.stroke();
  pulador(c,a.x,y,h,a.j,a.r);
  c.restore();
}

// Desenha num <canvas> da página (resultado, Perfil). anima: mostra a subida.
export function pintarCanvas(cv,a,anima=false){
  const W=cv.width,H=cv.height,c=cv.getContext("2d");
  cancelAnimationFrame(cv.rjRaf||0);
  if(!anima){desenharAltura(c,a,W,H,1,.88,.76);return}
  let t0=0;
  const q=(agora)=>{t0=t0||agora;const p=Math.min(1,(agora-t0)/1800);desenharAltura(c,a,W,H,p,.88,.76);if(p<1)cv.rjRaf=requestAnimationFrame(q)};
  cv.rjRaf=requestAnimationFrame(q);
}
