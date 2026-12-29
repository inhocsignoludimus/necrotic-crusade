// Painted enamel, brick, glass and folded zinc. No lights or extra footprint.
// Called once per roof by Cedar's renderer. All dimensions are in native pixels.
function shops09(b,c) {
  const k=businessKind(b);
  const recipes={
    diner:["#873b32","#f3d39d","#426364"],
    bar:["#364632","#d4ab60","#514032"],
    hardware:["#b87931","#ebcf94","#4b4a43"],
    pharmacy:["#285746","#d9dfbe","#5d746a"],
    clothes:["#754960","#edd1bf","#5c494f"],
    bank:["#30475a","#d5b782","#69665b"],
    books:["#643326","#d9b577","#5d4333"],
    conv:["#91352b","#e1cba2","#505559"],
    kiosk:["#ac7124","#332c26","#5a4f3d"],
    supermarket:["#37573f","#dfcf99","#525d52"],
    gunstore:["#41483f","#e2b76b","#454945"],
    mall:["#44455c","#ddbc8c","#615f65"]
  };
  if(!Object.hasOwn(recipes,k))return c;
  const bakery=k==="diner"&&b.name==="DAILY BREAD";
  const grill=k==="diner"&&/GRILL|DINER/.test(b.name);
  if(bakery)recipes.diner=["#674530","#ffdc9d","#625343"];
  if(grill)recipes.diner=["#384950","#d4b87a","#783e32"];
  const [paint,trim,roof]=recipes[k],g=c.getContext("2d");
  const w=c.width,h=c.height,m=w>>1,n=h>>1;
  if(w<60||h<54)return c;
  const ink="#191c1d", dusk="#10131597",shine="#f8dbac55";
  const p=(x,y,a,d,col)=>{
    g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),Math.floor(a),Math.floor(d));
  };
  const r=(x,y)=>th(x,y,b.id+9161);
  function cut(x,y,a,d,s,col){
    p(x+s,y,a-2*s,d,col);
    for(let i=0;i<s;i++)p(x+i,y+s-i,a-i*2,d-2*(s-i),col);
  }
  function slab(x,y,a,d,col,s=2){
    cut(x+3,y+5,a,d,s,dusk);
    cut(x,y+2,a,d,s,ink);
    cut(x,y,a,d,s,col);
    p(x+s,y,a-s*2,1,shine);
    p(x+1,y+s,1,d-2*s,"#e7dfbe30");
    p(x+a-2,y+s,2,d-2*s,dusk);
    p(x+s,y+d-2,a-2*s,2,"#13171a67");
  }
  function panes(x,y,a,d){
    slab(x,y,a,d,"#958d77");
    p(x+2,y+2,a-5,d-5,ink);
    for(let i=3;i<a-5;i+=8) {
      const z=Math.min(7,a-4-i);
      p(x+i,y+3,z,d-7,"#344448");
      p(x+i,y+3,z,4,"#60797c");
      for(let j=0;j<z;j++)p(x+i+j,y+10-j,1,2,"#bbd5c93d");
    }
    p(x+1,y+(d>>1),a-3,1,"#b9b29975");
  }
  function brick(x,y){
    slab(x,y,16,17,"#69453c");
    for(let j=4;j<16;j+=3){
      p(x,y+j,14,1,"#322721");
      p(x+3+j%2*5,y+j-2,1,2,"#332921");
    }
    p(x-1,y-2,18,8,ink);p(x-1,y-3,18,7,"#ab9174");
    p(x+2,y-1,12,3,"#241d1b");p(x+7,y-1,1,3,"#86634b");
  }
  function vent(x,y){
    slab(x,y,18,14,"#797870");
    for(let j=3;j<=11;j+=2)p(x+2,y+j,13,1,"#262d2e");
  }
  function frieze(y, striped){
    p(3,y,w-6,11,ink);
    p(3,y,w-6,8,paint);
    if(striped)for(let x=4;x<w-4;x+=12)p(x,y,Math.min(w-4-x,6),8,trim);
    else p(5,y+5,w-10,1,trim);
    p(4,y,w-8,1,shine);
    p(4,y+6,w-8,2,"#15141252");
    for(let x=6;x<w-6;x+=8)p(x,y+7,1,2,ink);
  }
  g.save();
  p(0,0,w,h,ink);
  cut(1,1,w-2,h-3,3,roof);
  const tiled=["diner","bar","books","clothes"].includes(k);
  if(tiled){
    for(let y=3;y<h-4;y+=5){
      const dy=Math.min(5,h-4-y);
      for(let x=3+(y%2)*-5;x<w-3;x+=10){
        const a=Math.max(3,x),len=Math.min(w-3,x+10)-a;
        p(a,y,len,dy,shade(roof,(y<n?1.09:.78)+r(x,y)*.17));
        p(a,y,1,dy,"#101a1c69");
        p(a,y+dy-1,len,1,"#1013158c");
        if(dy>=3)p(a+1,y,len-1,1,"#ecd7ae25");
      }
    }
    slab(2,n-3,w-6,5,roof);
  }else{
    for(let x=4;x<w-5;x+=9){
      p(x,3,2,h-6,"#16191c69");p(x+2,3,1,h-6,"#dfd2b631");
      for(let y=6;y<h-6;y+=24)p(x+1,y,1,1,"#b2aa95");
    }
    for(let y=22;y<h-9;y+=28)p(3,y,w-6,1,"#151e2047");
  }
  for(let j=0;j<w*h/150;j++)p(3+r(j,0)*(w-8),3+r(j,1)*(h-8),2,1,j%2?"#211c1946":"#d0b38136");
  p(2,1,w-4,2,"#a09988");p(2,h-4,w-4,2,"#3a3a32");
  p(1,3,2,h-7,"#878171");p(w-3,3,2,h-7,"#262827");
  frieze(h-14,["diner","clothes","supermarket"].includes(k));
  if(k==="diner"){
    // Raised Art Deco wings and a die-cut porcelain cup. Steam is painted on.
    if(w>=116){brick(10,12);vent(w-31,10);}
    g.save();
    const scale=Math.min(1,(w-10)/104,(h-18)/82);
    g.translate(m,Math.floor((h-11)/2)); g.scale(scale,scale);
    for(const s of [-1,1]){
      g.save();g.scale(s,1);
      for(let j=0;j<3;j++){
        const a=32-j*5;
        p(18,-7+j*6,a,6,ink);
        p(18,-8+j*6,a-1,5,paint);
        p(18,-8+j*6,a-1,1,trim);
      }
      g.restore();
    }
    cut(-31,-34,64,66,13,dusk);
    cut(-32,-37,64,64,13,ink);
    cut(-30,-35,60,60,12,"#cd9959");
    cut(-28,-33,56,57,11,"#632d2b");
    cut(-27,-32,54,54,11,paint);
    for(let j=0;j<3;j++){
      const x=-12+9*j,y=-15;
      for(let l=0;l<10+j%2*4;l++){
        const a=x+Math.round(2*Math.sin(l*.58+j*.3));
        p(a,y-l,3,1,"#6f3029");p(a-1,y-l-1,2,1,"#f8dbad");
      }
    }
    if(bakery||grill){
      cut(-22,-11,44,26,6,ink);cut(-20,-12,40,22,6,"#b96934");
      cut(-19,-13,38,16,6,"#e6a953");
      if(grill){
        p(-21,-2,42,4,"#68914c");p(-20,2,40,3,"#492720");p(-19,5,38,2,"#f3c459");
        for(let j=-12;j<15;j+=6)p(j,-9+(j%5),2,2,trim);
      }else{
        for(let x=-14;x<=12;x+=8)for(let i=0;i<8;i++)p(x+Math.floor(i/2),-10+i,3,1,"#9e5525");
      }
    }else{
    cut(-23,10,45,8,3,ink);cut(-24,9,45,6,2,"#c79664");
    p(-22,9,41,2,"#fff0cc");p(-15,15,28,1,"#e5c295");
    cut(8,-10,17,16,4,ink);cut(10,-9,14,14,3,"#eed5a7");
    cut(12,-6,9,8,2,"#532622");
    for(let j=0;j<21;j++){
      const inset=Math.floor(j*j/55);
      p(-19+inset,j-10,34-2*inset,1,ink);
      p(-18+inset,j-11,32-2*inset,1,"#f6dcb2");
      p(9-inset,j-11,5,1,"#c19168");
      if(j<14)p(-15+inset,j-11,2,1,"#fff3d8");
    }
    cut(-20,-13,36,7,2,"#fff1ce");
    cut(-18,-12,32,5,2,"#43241d");
    p(-14,-11,14,1,"#af7046");p(-9,-10,6,1,"#cc9360");
    p(-5,-3,5,4,paint);p(-4,1,3,1,paint);
    }
    cut(-44,20,88,21,5,dusk);cut(-45,17,90,21,4,ink);
    cut(-43,18,86,18,3,trim);cut(-41,20,82,14,2,"#302e29");
    drawText(g,bakery?"BAKERY":grill?"GRILL":b.name==="THE COFFEE CUP"?"COFFEE":"TEA SHOP",0,27,2,"#ffe6b8");
    p(-37,26,2,2,paint);p(35,26,2,2,paint);
    g.restore();
  }else if(k==="bar"){
    brick(9,12);slab(w-32,8,22,29,"#644935");
    for(let y=12;y<34;y+=7)p(w-32,y,21,2,"#242320");
    for(let x=13;x<w-31;x+=33)panes(x,h-41,21,18);
  }else if(k==="books"){
    brick(w-28,13);panes(10,11,Math.min(53,w-50),18);
    for(const s of [-1,1]){
      const x=m+(s===1?1:-20);
      for(let j=0;j<19;j++){
        const y=n-9+Math.floor(3*(j/19-(s===1?1:0))**2);
        p(x+j,y,1,19,ink);p(x+j,y-2,1,17,trim);
        if(j>2&&j<17)for(let z=1;z<5;z++)p(x+j,y+z*3-2,1,1,"#815c43");
      }
    }
  }else if(k==="clothes"){
    for(let x=11;x<w-27;x+=30)panes(x,10,20,19);
    for(let j=0;j<4;j++){
      cut(6+j*4,h-22-j*5,w-12-j*8,6,2,ink);
      cut(7+j*4,h-22-j*5,w-14-j*8,4,1,j%2?paint:trim);
    }
  }else if(k==="pharmacy"){
    vent(9,10);vent(w-28,10);
    const q=Math.min(8,Math.floor((h-22)/8));
    cut(m-3*q,n-3*q-3,q*6,q*6,6,ink);
    cut(m-3*q+1,n-3*q-2,q*6-2,q*6-2,5,paint);
    p(m-q,n-2*q-3,q*2,q*4,trim);p(m-2*q,n-q-3,q*4,q*2,trim);
  }else if(k==="bank"){
    for(let y=0;y<4;y++)slab(6+y*4,7+y*4,w-12-y*8,h-28-y*8,y%2?roof:paint);
    for(let x=10;x<w-15;x+=17)slab(x,h-28,9,13,"#998e7c");
    if(h>90)panes(m-19,n-19,38,24);
  }else if(k==="mall"){
    for(let y=10;y<h-46;y+=36)panes(14,y,w-30,28);
    for(let i=0;i<3;i++){
      cut(6+i*9,h-22-i*4,w-12-i*18,5,2,ink);
      cut(7+i*9,h-22-i*4,w-14-i*18,3,1,i===1?trim:paint);
    }
  }else if(k==="supermarket"){
    for(let x=9;x<w-42;x+=40){
      vent(x,10);panes(x,33,32,17);
      if(h>98)panes(x,64,32,17);
    }
    slab(6,h-26,w-12,9,paint);
  }else if(k==="conv"){
    vent(w-29,10);panes(8,9,Math.min(40,w-44),18);
    slab(7,h-36,w-14,17,paint);drawText(g,"24/7",m,h-28,2,trim);
  }else if(k==="kiosk"){
    slab(5,6,w-10,h-24,trim);
    for(let x=9;x<w-11;x+=10)p(x,8,4,h-29,paint);
    slab(9,n-15,w-18,20,paint);drawText(g,"GAS",m,n-6,2,ink);
  }else if(k==="hardware"){
    for(let y=8;y<h-37;y+=26){
      slab(6,y,w-12,20,"#726d61");
      panes(9,y+2,w-20,15);
      p(7,y+16,w-15,3,paint);
    }
  }else if(k==="gunstore"){
    for(let x=7;x<w-20;x+=18)slab(x,9,13,h-32,"#44483e");
    slab(m-20,n-23,40,36,"#222623",6);
    for(let a=0;a<360;a+=3){
      const z=a*Math.PI/180;
      p(m+11*Math.cos(z),n-6+11*Math.sin(z),2,2,trim);
    }
    p(m-15,n-5,31,1,trim);p(m,n-20,1,31,trim);
  }
  g.restore();
  return c;
}
