// Extended Island: depot markings, canvas shelters, observation towers and shelter hatches.
// All paint is anchored to existing map cells. Nothing gets registered in the world.
(() => {
  "use strict";
  const active = () => EXPANDED_WORLD && window.WORLD === EXPANDED_WORLD;
  const oldTile = drawTile, oldObj = drawObj;
  const pad = document.createElement("canvas");
  pad.width = pad.height = 96;
  const pen = pad.getContext("2d");
  const rect = (x,y,w,h,c) => { pen.fillStyle=c; pen.fillRect(x,y,w,h); };
  // Weathered concrete. The H is a remnant of a military parade ground.
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    const dx=x-47.5, dy=y-47.5, d=dx*dx+dy*dy;
    const noise=th(x,y,90);
    const line=d>=34*34 && d<=37*37;
    const letter=Math.abs(dy)<19 && Math.abs(dx)<14 &&
                 (Math.abs(dx)>7 || Math.abs(dy)<3);
    if(line || letter){
      if(noise>.10) rect(x,y,1,1,letter?"#dfd5b6e0":"#cf9945df");
    } else if (x%32===0 || y%32===0) rect(x,y,1,1,"#12171287");
    else if(noise>.925) rect(x,y,1,1,"#37383168");
    else if(noise<.1) rect(x,y,1,1,"#decda436");
  }
  for(const a of [3,81]) for(const b of [3,81]) {
    rect(a,b+(b===3?0:9),12,3,"#d2bc82aa");
    rect(a+(a===3?0:9),b,3,12,"#d2bc82aa");
  }
  drawTile=function(g,x,y,u,v) {
    oldTile(g,x,y,u,v);
    if(!active()) return;
    const t=tileAt(x,y);
    if(t!==TL.CONC && t!==TL.DIRT) return;
    const camp=milBaseAt(x,y);
    if(!camp) return;
    const i=x-camp.x0, j=y-camp.y0;
    if(i>=16 && i<22 && j>=7 && j<13 && t===TL.CONC){
      g.drawImage(pad,(i-16)*16,(j-7)*16,16,16,u,v,16,16);
      return;
    }
    const ns=camp.side==="N" || camp.side==="S";
    const gate=ns?i===13:j===10;
    if(gate){
      for(let k=0;k<16;k+=4) for(const a of [1,12]){
        g.fillStyle=th(x,y,k+a)>.25?"#211e1a77":"#342d2070";
        g.fillRect(u+(ns?a:k),v+(ns?k:a),ns?3:2,ns?2:3);
      }
    }
    if(i===0 || i===25 || j===0 || j===19){
      g.fillStyle="#161814aa";
      if(ns) g.fillRect(u,v+4,16,8);
      else g.fillRect(u+4,v,8,16);
      g.fillStyle="#ca9741c4";
      for(let a=0;a<8;a++) for(let b=0;b<16;b+=8){
        const q=(b+a)%16;
        g.fillRect(u+(ns?q:a+4),v+(ns?a+4:q),ns?3:1,ns?1:3);
      }
    }
  };
  const assets = new Map();
  const types = new Set(["miltent","tower","hatch","sandbag","milcrate","ammobox","ladder"]);
  function paint(type,variant,opened) {
    const c=document.createElement("canvas");
    c.width=56; c.height=106;
    const g=c.getContext("2d");
    const p=(x,y,w,h,col)=>{g.fillStyle=col; g.fillRect(x+12,y+70,w,h);};
    const ink="#171c1a", shade="#30372c", olive="#535d41", rim="#93916b", rust="#975b35";
    const r=(i)=>th(i,variant,272);
    if(type==="tower"){
      p(0,25,39,8,"#10131179");
      for(let d=0;d<2;d++){
        const x=2+d*25;
        p(x-1,-27,5,58,ink);
        p(x,-26,2,56,"#74674d");
        p(x-1,26,5,4,"#595a50");
        p(x-1,26,5,1,"#8a8778");
      }
      for(let y=-23;y<24;y+=24){
        for(let k=0;k<23;k++) {
          p(5+k,y+k,2,3,"#39342b");
          p(26-k,y+k,2,3,"#63553e");
          p(26-k,y+k,2,1,"#8f805b");
        }
        p(5,y,22,2,ink);
      }
      for(let i=0;i<12;i++)p(11,-22+i*4,9,1,"#867c61");
      for(const x of [10,20])p(x,-24,1,50,"#403c32");
      p(-3,-49,38,25,ink);
      p(-2,-47,36,12,"#111c1c");
      for(let i=0;i<4;i++){
        const x=-2+i*9;
        p(x,-47,1,13,"#736c51");
        p(x+1,-46,7,6,"#324343");
        p(x+1,-45,5,2,"#526261");
      }
      p(-3,-36,38,10,shade);
      for(let i=-2;i<35;i+=3)p(i,-35,2,9,olive);
      p(-4,-37,40,2,rim); p(-5,-26,42,2,"#272822");
      p(-4,-26,40,1,"#7e7052");
      p(24,-65,1,15,"#93958c"); p(23,-65,3,2,"#8a3625");
      p(23,-59,4,8,shade);
      for(let i=0;i<6;i++) p(1-i,-54+i,30+2*i,1,i<3?"#797955":"#545a43");
      p(-5,-48,42,2,"#363728"); p(-5,-48,42,1,"#a2966e");
      p(0,-42,6,3,"#272923");p(0,-42,5,1,rim);
      p(10,-35,12,8,ink);
      p(13,-34,2,6,"#c2b991");
      p(17,-34,2,6,"#c2b991");
      p(14,-32,3,1,"#c2b991");
    } else if(type==="miltent"){
      p(-1,10,37,6,"#1113168a");
      p(0,2,32,12,shade);p(1,5,30,8,olive);
      for(let j=0;j<12;j++){
        const w=5+j;
        p(16-w,j-8,w,1,j<2?"#aaa37b":"#797f55");
        p(16,j-8,w,1,j<2?rim:"#5d6546");
        p(16-w,j-8,1,1,rim); p(15+w,j-8,1,1,shade);
      }
      for(let i=0;i<35;i++)p(6+Math.floor(r(i)*19),Math.floor(r(i+36)*9)-4,3,1,i%2?"#242f2366":"#aba38455");
      for(const x of [1,7,24,30]){
        p(x,3,1,11,"#31392b");
        p(x+1,4,1,8,"#8e905e");
      }
      p(0,3,32,1,shade);
      for(let k=0;k<13;k++)p(15-(k>>1),k+1,2+(k>>1)*2,1,"#121913");
      p(15,-8,1,9,"#aba77a");
      p(2,6,5,3,ink); p(3,6,3,1,rim);
      for(let i=0;i<7;i++){
        p(-i,3+i*2,1,2,rim); p(31+i,3+i*2,1,2,rim);
      }
    } else if(type==="hatch"){
      for(let i=0;i<50;i++){
        const x=Math.floor(34*r(i))-9,y=Math.floor(31*r(i+67))-7;
        p(x,y,3,2,i%2?"#383829aa":"#796542a8");
      }
      p(-5,-4,26,25,"#151912a6");
      p(-4,-5,24,24,"#535346");p(-4,-5,24,2,"#827d68");
      p(-2,-3,20,20,ink);p(-1,-2,18,18,"#798072");p(0,-1,16,16,shade);
      for(let i=0;i<4;i++){
        p(-2+i*5,16,3,1,"#ba883f");
        p(-1+i*5,15,3,1,"#ba883f");
        p(i*5,-2,2,1,rust);
      }
      if(opened)p(0,-1,16,16,"#080b09");
      else{
        p(1,0,14,13,"#465744");p(1,0,14,1,"#75806b");
        for(const x of [0,14])for(const y of [1,10])p(x,y,2,3,"#969084");
        for(let i=0;i<24;i++){
          let a=i*Math.PI/12;
          p(7+Math.round(4*Math.cos(a)),6+Math.round(4*Math.sin(a)),2,2,ink);
        }
        for(let i=0;i<24;i++){
          let a=i*Math.PI/12;
          p(7+Math.round(4*Math.cos(a)),5+Math.round(4*Math.sin(a)),2,2,i<12?"#935032":"#da9d53");
        }
        p(4,6,8,1,"#bf7850");p(7,2,1,8,"#bf7850");p(7,5,2,2,"#d9c9a6");
      }
    } else if(type==="sandbag"){
      p(0,11,32,4,"#0c1010a0");
      for(let y=0;y<3;y++)for(let j=0;j<4;j++){
        let x=j*8+(y%2?2:0),v=9-y*4;
        p(x,v,8,5,ink);p(x,v,7,4,j%2?"#766349":"#867459");
        p(x+1,v,5,1,"#b39c78");p(x+5,v+2,1,2,"#5c5039");
      }
    } else if(type==="ladder"){
      for(const x of [2,12]) {p(x,-9,3,24,ink);p(x,-9,1,24,"#ca993d");}
      for(let i=0;i<6;i++){p(4,-7+4*i,9,2,"#454642");p(4,-7+4*i,9,1,"#9a9a85");}
    } else {
      let dx=type==="milcrate"?0:2,dy=dx*2;
      p(dx,dy,16-dx*2,14-dy,ink);
      p(dx+1,dy+1,14-dx*2,11-dy,olive);
      p(dx+1,dy+1,14-dx*2,2,opened?ink:rim);
      p(dx,dy+4,16-dx*2,1,shade);
      for(const x of [2+dx,12-dx])p(x,dy,2,13-dy,shade);
      p(5,10,6,1,dx?"#c69b42":"#c2b98c");
      p(6,9,3,1,"#9c9a70");
    }
    return c;
  }
  drawObj = function(g,o,x,y,t) {
    if(!active() || !types.has(o.type) ||
       ((o.type==="tower" || o.type==="sandbag") && !milBaseAt(o.x,o.y)))
      return oldObj(g,o,x,y,t);
    const v=(o.x+o.y)%3, open=!!(o.open||o.searched);
    const key=o.type+v+open;
    if(!assets.has(key))assets.set(key,paint(o.type,v,open));
    g.drawImage(assets.get(key),x-12,y-70);
  };
})();

// Recessed command hatch. Painted underneath actors so stair access stays readable.
(()=>{
 const old=drawNaves04;
 drawNaves04=function(g,cx,cy,w,h){
   old(g,cx,cy,w,h);
   if(!isExpanded())return;
   for(const b of BUNKERS){
     const sx=b.x*T-cx,sy=b.y*T-cy;
     if(sx<-65||sy<-50||sx>w+55||sy>h+70)continue;
     g.save();g.translate(sx,sy);
     const p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
     const black="#151b1b", steel="#434d46",stone="#777769",light="#aaa593";
     p(-25,-31,68,61,"#171d1c90");
     p(-23,-33,62,59,stone);p(-21,-31,58,55,steel);
     p(-16,-19,48,39,black);
     for(let i=0;i<6;i++){
       p(-11,-18+i*3,38,2,i%2?"#626556":"#727569");
       p(-11,-18+i*3,38,1,"#9f9d82");
     }
     for(const x of [-25,30]){
       p(x,-37,11,62,black);p(x+1,-37,8,58,stone);
       p(x+2,-37,2,58,light);
       for(let y=-37;y<18;y+=11){p(x+1,y,8,1,steel);p(x+5,y+2,2,1,steel)}
       p(x,-34,11,14,steel);
       for(let i=0;i<4;i++)p(x+1,-32+3*i,9,2,black);
       p(x+1,11,8,4,"#bc8f45");p(x+4,11,2,4,black);
     }
     p(-23,-45,62,19,black);p(-23,-46,62,5,stone);p(-23,-46,62,1,light);
     p(-20,-40,56,12,"#414942");
     g.font="bold 9px monospace";g.fillStyle="#e1d8af";g.textAlign="center";
     g.fillText(b.name.split(" ").pop(),8,-31);
     for(let i=0;i<3;i++)for(const x of [-19,21])p(x+i*4,-37,2,6,"#bc914b");
     for(let i=0;i<40;i++)p(-21+Math.floor(th(b.x,i,123)*56),-46+Math.floor(th(i,b.y,231)*5),3,2,"#394730");
     g.restore();
   }
 };
 const tile=drawTile;
 drawTile=function(g,x,y,u,v){
   tile(g,x,y,u,v);
   const t=tileAt(x,y);
   if(t!==TL.CONC || !buildings[bld[idx(x,y)]]?.bunker)return;
   const p=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+b,w,h)};
   p(0,0,16,16,"#20292b88");
   p(0,0,1,16,"#242627");p(1,0,1,16,"#666962");
   p(0,0,16,1,"#242627");p(3,2,1,1,"#a6a997");
   for(const d of [-1,1])if(tileAt(x,y+d)===TL.WALL){
     const s=d<0?0:12;
     p(0,s,16,4,"#191f20");
     for(let i=0;i<4;i++)for(let j=0;j<2;j++)p(i*4+j-i%2,s+i,2,1,"#c19248");
   }
 };
})();
