// Extended Island • relief and shoreline. Only drawn when a chunk is baked.
(() => {
  "use strict";
  const base = drawTile;
  const sides = [[0,-1],[0,1],[-1,0],[1,0]];
  const water = t => t === TL.WATER || t === TL.SEA;
  const green = t => t === TL.GRASS || t === TL.FOREST || t === TL.PARK;
  drawTile = function(g,x,y,u,v) {
    base(g,x,y,u,v);
    if (!EXPANDED_WORLD || window.WORLD !== EXPANDED_WORLD) return;
    const t = tileAt(x,y);
    const rand = n => th(x,y,1800+n);
    const p = (a,b,w,h,c) => {
      g.fillStyle = c;
      g.fillRect(u+a,v+b,w,h);
    };
    const band = Math.sin(x*.19+y*.32)+Math.sin(y*.47-x*.08);
    if (t===TL.PIER || t===TL.FIELD) {
      for(let j=0;j<4;j++){
        const a=2+Math.floor(rand(j)*8), b=j*4;
        if(t===TL.PIER){
          p(a,b,6,1,"#b599716a");
          p(a-1,b+2,4,1,"#281e1975");
          p(1,b+1,1,1,"#312e26");
          p(14,b+1,1,1,"#312e26");
        }else{
          p(0,b+3,16,1,"#211e1d66");
          p(a,b,1,3,"#a49149");
          p(a+1,b+1,2,1,"#bcaf69");
          p(a-1,b+2,1,1,"#837538");
        }
      }
      return;
    }
    if (green(t)) {
      // mancha contínua em blocos de 4 px com pontilhado, no lugar do degrau de um ladrilho inteiro
      p(0,0,16,16,"#1b302724");
      for(let a=0;a<4;a++)for(let b=0;b<4;b++){
        const m=Math.sin((x+a/4)*.19+(y+b/4)*.32)+Math.sin((y+b/4)*.47-(x+a/4)*.08)+(th(x*4+a,y*4+b,1861)-.5)*.9;
        if(m>.5)p(a*4,b*4,4,4,m>1.15?"#a08c4626":"#96834516");
        else if(m<-.5)p(a*4,b*4,4,4,m<-1.15?"#0925293a":"#09252922");
      }
      for(let j=0;j<3;j++){
        const a=2+Math.floor(rand(j)*12), b=5+Math.floor(rand(j+4)*10);
        p(a-2,b,5,1,"#10181566");
        p(a-1,b-2,1,2,"#263524b0");
        p(a,b-3,1,3,"#afb17261");
        p(a+1,b-2,1,1,"#bac57e75");
        if (rand(10+j)<.047) p(a,b-4,2,1,"#c7af70ba");
      }
    } else if (water(t)) {
      p(0,0,16,16,band>0 ? "#2d534856" : "#132a3161");
      if (rand(8)<.5){
        const a=Math.floor(rand(9)*7), b=2+Math.floor(rand(10)*12);
        p(a,b,6,1,"#8abbbb38");
        p(a+5,b-1,4,1,"#c2dacf30");
      }
    } else if (t===TL.ROCK || t===TL.SCREE || t===TL.DIRT || t===TL.SAND || t===TL.RAIL) {
      for(let j=0;j<4;j++){
        const a=Math.floor(rand(j)*12), b=Math.floor(rand(j+5)*13);
        p(a+1,b+1,3,2,"#17151850");
        p(a,b,3,1,t===TL.RAIL?"#ad764d7a":"#e9d7ad45");
      }
      if (t!==TL.SAND) return;
    } else if(t===TL.ASPH){
      if (RDIR && RDIR[idx(x,y)]) return;
      p(0,0,16,16,"#18202714");
      for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(Math.sin((x+a/4)*.19+(y+b/4)*.32)+Math.sin((y+b/4)*.47-(x+a/4)*.08)+(th(x*4+a,y*4+b,1862)-.5)*.9>1)p(a*4,b*4,4,4,"#8f807014");
      if(rand(5)<.09){
        for(let i=0;i<11;i++) {
          const k=2+Math.floor(i*.63+rand(i+20)*2);
          p(i+2,k,2,1,"#13171bb0");
          p(i+2,k+1,1,1,"#8682724b");
        }
      }
    } else if(t!==TL.WALK) return;
    for (const [dx,dy] of sides){
      const n=tileAt(x+dx,y+dy);
      if(t===n) continue;
      const edge=(a,d,w,h,c)=>{
        const q=(dx+dy)>0?16-d-h:d;
        if(dx) p(q,a,h,w,c);
        else p(a,q,w,h,c);
      };
      if(water(t) && !water(n)){
        edge(0,0,16,6,"#53978d41");
        edge(0,0,16,3,"#7ba59752");
        for(let j=0;j<8;j++){
          const depth=Math.floor(2+1.4*Math.sin(j*.65)+rand(j+60));
          edge(2*j,depth,2,1,"#d7e5cd8f");
          if(rand(51+j)<.45) edge(2*j,depth+2,1,1,"#c5e3dd75");
        }
      } else if(t===TL.ASPH && (n===TL.WALK || green(n) || n===TL.DIRT)){
        edge(0,0,16,3,"#12181a75");
        edge(0,0,16,1,"#7b716259");
        if(rand(14)>.13) edge(1,2,14,1,"#cab79458");
        if(n===TL.WALK && rand(13)<.09){
          edge(3,0,10,4,"#151a1c");
          for(let j=4;j<13;j+=2) edge(j,0,1,3,"#564e42");
        }
      } else if(t===TL.WALK && n===TL.ASPH){
        edge(0,0,16,2,"#2e2f30");
        edge(1,1,14,1,"#a49b85");
      } else if((t===TL.SAND && water(n)) || (green(t) && !green(n))){
        for(let j=0;j<8;j++)
          edge(j*2,0,2,1+Math.floor(rand(81+j)*4),"#221e1980");
      }
    }
  };
})();

// Four stable silhouettes per tree palette, baked once. Keep the original trunk,
// anchor, shadow, foreground fade and collision shape.
(() => {
  "use strict";
  const palettes = [
    ["#131f1a","#1e3022","#30422b","#485637","#657348","#9a995c"],
    ["#201f19","#34311d","#484626","#686338","#898149","#b19b61"],
    ["#121d1c","#192e25","#2b4030","#3a533a","#536b49","#829263"]
  ];
  const crowns = Array.from({length:4},(_,variant) =>
    treeSprites.map((sprite,v) => {
      const c=document.createElement("canvas");
      c.width=sprite.width;
      c.height=sprite.height;
      const g=c.getContext("2d");
      g.drawImage(sprite,0,29,36,15,0,29,36,15);
      const pal=palettes[v];
      const noise=(i,j)=>th(i,j,2140+v*7+variant);
      const p=(x,y,w,h,k)=>{
        g.fillStyle=pal[Math.max(0,Math.min(5,k))];
        g.fillRect(x,y,w,h);
      };
      p(16,30,1,9,3);
      p(14,41,8,1,0);
      for(let i=0;i<26;i++){
        const a=2.4*i, radius=11.6*Math.sqrt((26-i)/26);
        const x=Math.round(18+Math.cos(a)*radius*(variant === 1 ? .68 : 1));
        const y=Math.round(16+Math.sin(a)*radius*(variant === 2 ? .8 : 1));
        const r=3+Math.floor(noise(i,2)*3);
        const k=Math.floor(2.2+(35-x-y)/16+noise(i,1));
        for(let dy=-r;dy<=r;dy++){
          const d=Math.round(Math.sqrt(r*r-dy*dy)+noise(i,dy+60));
          p(x-d,y+dy,2*d+1,1,dy>r*.36 ? k-2:k-1);
        }
        for(let j=0;j<13;j++){
          const dx=Math.floor((noise(i,j+3)-.5)*r*1.6);
          const dy=Math.floor((noise(i,j+20)-.65)*r*1.5);
          p(x+dx,y+dy,2,1,k);
          if(j%3===0) p(x+dx,y+dy-1,1,1,k+1);
        }
      }
      return c;
    })
  );
  // Two conifer shapes per palette, anchored at the same trunk.
  const pines37=[0,1].map(shape=>treeSprites.map((sprite,v)=>{
    const c=document.createElement("canvas");c.width=36;c.height=44;
    const g=c.getContext("2d"),pal=["#101d1b","#152c27","#234035","#355443","#52705a","#778666"];
    const r=(a,b)=>th(a,b,3701+shape*5+v);
    const p=(x,y,w,h,k)=>{g.fillStyle=pal[k];g.fillRect(x,y,w,h)};
    g.drawImage(sprite,0,34,36,10,0,34,36,10);
    g.fillStyle="#32291e";g.fillRect(17,9,2,31);
    for(let j=6;j>=0;j--){
      const y=1+j*4,span=2+Math.round(j*(shape?1.45:1.95));
      for(let s of [-1,1])for(let a=0;a<=span;a++){
        const d=a/span,x=18+s*a,b=y+Math.round(d*5+r(a+s,j)*2);
        p(x,b,1,Math.round(6-4*d),0);
        p(x,b-1,1,Math.round(5-4*d),s<0?2:1);
        if(r(a,j+20*s)>.19)p(x,b-2,1,2,s<0?3:2);
        if(r(a,j+42)>.68)p(x,b-2,1,1,s<0?5:3);
      }
    }
    return c;
  }));
  const pine37=new WeakMap();
  const baseObject=drawObj;
  drawObj=function(g,o,x,y,t){
    if(o.type!=="tree" || !EXPANDED_WORLD || window.WORLD !== EXPANDED_WORLD) return baseObject(g,o,x,y,t);
    const original=treeSprites;
    let set=pine37.get(o);
    if(!set){
      const grove=th(o.x>>3,o.y>>3,3789);
      const evergreen=tileAt(o.x,o.y)===TL.FOREST&&th(o.x,o.y,3790)<(grove>.54?.76:.14);
      set=evergreen?pines37[th(o.x,o.y,3791)<.5?0:1]:crowns[Math.floor(th(o.x,o.y,2197)*4)];
      pine37.set(o,set);
    }
    treeSprites=set;
    try { return baseObject(g,o,x,y,t); }
    finally { treeSprites=original; }
  };
})();

// Utility lines follow straight stretches of street. Cache endpoints once per map.
let lines05 = [], harbour05;
function inPort05(){
  const r = harbour05;
  if(!r) return false;
  const x=player.x/T, y=player.y/T;
  return x>=r.x+r.w-2 && x<r.x+r.w+55 && y>=r.y && y<r.y+r.h;
}
const build05=buildWorld;
buildWorld=function(){
  build05();
  harbour05=regions.find(r=>r.name==="Saltmarsh");
  lines05=[[407,461,1],[422,461,-1],[413,467,1],[428,467,-1]];
  for(const r of SW.roads){
    if(r.w<30 || r.h>8 || !["street","avenue","hwy"].includes(r.k)) continue;
    const y=r.y-1;
    const clear=x=>inB(x,y) && bld[idx(x,y)]<0 && !solidTile(x,y) &&
      tileAt(x,y)!==TL.ASPH && tileAt(x,y+1)===TL.ASPH;
    for(let x=r.x+6;x+16<r.x+r.w;x+=30){
      if(clear(x)&&clear(x+15)) lines05.push([x,y,1],[x+15,y,-1]);
    }
  }
};
