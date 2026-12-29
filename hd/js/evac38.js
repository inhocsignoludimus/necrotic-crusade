// Extended Island. Deterministic paint, never create a world object.
(()=>{
 const base=drawObj,cache=new WeakMap();
 const ink="#161a1b",ivory="#d7c6a0",iron="#737979",ochre="#ca833b",shadow="#0a111577";
 const glyph={E:"111100110100111",V:"101101101101010",A:"010101111101101",C:"111100100100111",S:"111100111001111",T:"111010010010010",O:"111101101101111",P:"111101111100100"};
 function stamp(p,x,y,word){
  for(const letter of word){
   for(let j=0;j<15;j++)if(glyph[letter][j]==="1")p(x+j%3,y+Math.floor(j/3),1,1,ivory);
   x+=4;
  }
 }
 function checkpoint(p,late){
  p(3,-6,2,15,"#473825");p(26,-6,2,15,"#473825");
  p(0,-7,32,11,ink);p(1,-6,30,9,late?"#6a3026":"#324d4b");
  p(1,-6,30,1,"#ab9d7d");stamp(p,4,-4,late?"STOP":"EVAC");
  if(late){p(23,-4,5,5,ivory);p(24,-2,3,1,"#6a3026")}
  else for(let j=0;j<3;j++)for(let x of [21,26])p(x+j,-4+j,2,1,ochre),p(x+j,-j,2,1,ochre);
  p(0,4,32,3,ink);
  for(let k=0;k<30;k+=6)for(let i=0;i<3;i++)p(k+2-i,4+i,3,1,ochre);
  if(late){p(22,0,5,1,ink);p(20,1,3,1,ink);p(8,8,7,1,shadow)}
 }
 function pump(p,dry,late){
  for(const x of [-5,19]){
   p(x,-4,2,19,"#292a2860");p(x,0,1,14,"#b2a06a9c");
   for(let y=0;y<13;y+=6)p(x,y,1,2,"#3a3731");
  }
  p(-2,12,20,5,"#28292a");p(-2,12,20,3,"#777264");p(-1,12,18,1,"#aba48c");
  if(late){p(-4,16,8,3,"#181f2280");p(-6,17,5,1,"#17171896");p(12,18,3,2,iron)}
  p(1,13,15,2,shadow);p(2,-9,12,23,ink);p(3,-8,10,20,"#983c2c");
  p(3,-8,10,1,"#cf7651");p(3,-6,10,7,"#b5ad91");p(4,-5,8,4,"#242728");
  p(5,-5,3,1,"#525958");p(3,2,1,8,"#bf5f43");p(3,10,10,2,"#6e2820");
  p(13,-3,2,4,iron);p(15,0,1,10,ink);p(13,9,3,2,ink);
  p(1,0,2,4,ink);p(0,3,1,8,ink);p(1,10,2,2,ink);
  if(dry){
   p(4,1,8,8,"#382720");
   for(let j=0;j<6;j++){p(5+j,2+j,1,1,ivory);p(10-j,2+j,1,1,ivory)}
  }else{p(6,3,4,5,ivory);p(7,4,2,2,ink);p(9,6,2,1,ivory)}
  if(late){p(4,-3,2,1,iron);p(6,-2,1,1,iron);p(11,9,2,2,"#462821")}
 }
 function wreck(g,p,o,late){
  const n=k=>th(o.x,o.y,3800+k),kind=o.kind||"sedan",K=VEH_KINDS[kind];
  const nose=-K.h/2,glass=nose+(kind==="van"?8:14);
  const hit=th(o.x,o.y,818)<.09||n(2)<(late?.72:.18);
  g.translate(o.w*8,o.h*8);
  if(!o.vert)g.rotate(o.flip?Math.PI/2:-Math.PI/2);else if(o.flip)g.rotate(Math.PI);
  if(hit){
   for(const x of [-10,8])for(let j=0;j<10;j++){
    const y=K.h/2-6+j;
    p(x+Math.floor(j*j/55),y,3,1,"#120f1285");
    if(j%3)p(x+Math.floor(j*j/55),y,1,1,"#0c0e117a");
   }
   for(let j=0;j<14;j++){
    const x=-10+j;
    p(x,nose+1,1,2+Math.floor(n(j+10)*4),ink);
    p(x,nose+2+Math.floor(n(j+30)*3),1,1,iron);
   }
   for(let j=0;j<9;j++){
    p(-6+j,glass+Math.floor(j*.6),1,1,"#9aafad");
    p(-2+Math.floor(j*.45),glass+5-Math.floor(j*.55),1,1,"#748888");
   }
   for(let j=0;j<13;j++){
    const x=Math.floor(n(j+45)*20)-12,y=nose-1-Math.floor(n(j+62)*6);
    p(x,y,2,1,shadow);p(x,y-1,1,1,j%2?iron:"#adbfac");
   }
  }else{
   p(2,glass+1,6,4,ivory);p(3,glass+2,3,1,"#685b47");p(4,glass+4,2,1,"#995338")
  }
  if(n(5)<.43||kind==="pickup"){
   const y=kind==="pickup"?6:-4;
   p(-9,y,18,10,shadow);p(-8,y,9,8,"#70432f");p(-7,y,7,1,"#ba8657");
   p(-6,y,1,8,ink);p(-2,y,1,8,ink);p(2,y+1,6,7,"#59604a");p(3,y+2,4,1,"#939270");
   p(-9,y+4,18,1,"#cec29a");
  }
  if(late){
   for(let j=0;j<9;j++)p(Math.floor(n(90+j)*15)-8,Math.floor(n(112+j)*16)-7,2,1,"#1a17166b");
   if(OPTS.blood&&n(6)<.35){p(-10,glass+3,4,2,"#592722");p(-9,glass+5,2,4,"#672825")}
  }
 }
 drawObj=function(g,o,x,y,t){
  base(g,o,x,y,t);
  if(o.removed||window.WORLD?.mapId!=="x"||(o.type!=="car"&&o.type!=="sandbag"&&o.type!=="pump"))return;
  const late=!!TDA,dry=o.type==="pump"&&pumpLeft(o)<=0,blood=!!OPTS.blood;
  let rec=cache.get(o);
  if(!rec||rec.dry!==dry||rec.late!==late||rec.blood!==blood){
   const c=document.createElement("canvas"),pad=16;
   c.width=(o.w||1)*16+32;c.height=(o.h||1)*16+32;
   const ctx=c.getContext("2d");ctx.translate(pad,pad);
   const p=(a,b,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(a,b,w,h)};
   if(o.type==="car")wreck(ctx,p,o,late);
   else if(o.type==="pump")pump(p,dry,late);
   else checkpoint(p,late);
   rec={c,late,dry,blood};cache.set(o,rec);
  }
  g.drawImage(rec.c,x-16,y-16);
  if(o.type==="car"&&o.searched){g.fillStyle="#100f0e";g.fillRect(x+o.w*8-2,y+o.h*8-2,4,4)}
 };
})();
