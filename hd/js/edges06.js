// Extended Island. Detail pass on cached 16 px world tiles, after terrain05.
// Keep every stroke inside its tile so chunk order cannot affect the result.
(() => {
  "use strict";
  const previous = drawTile;
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const wet = t => t === TL.SEA || t === TL.WATER;
  const verge = t => t === TL.GRASS || t === TL.FOREST || t === TL.PARK ||
    t === TL.FIELD || t === TL.DIRT || t === TL.SCREE || t === TL.SAND;
  const openCoast = t => !wet(t) && t !== TL.PIER && t !== TL.ASPH && t !== TL.CONC;
  const dx = [0, 1, 1, 0], dy = [0, 0, 1, 1];
  // Pixel distance to the closest land edge. Diagonals keep waves connected
  // around headlands, including when the adjacent land is in a different chunk.
  function breakers(g, x, y, u, v, side, corners) {
    const river=tileAt(x,y)===TL.WATER;
    for (let j=0;j<16;j+=2) {
      for (let i=0;i<16;i+=2) {
        let d = Math.min(side[0]?j:16,side[1]?14-i:16,side[2]?14-j:16,side[3]?i:16);
        for(let k=0;k<4;k++) if(corners[k]) {
          const a=i-dx[k]*14, b=j-dy[k]*14;
          d=Math.min(d,Math.sqrt(a*a+b*b));
        }
        const X=x*16+i, Y=y*16+j;
        const swell = Math.sin(X*.083+Y*.124)+.68*Math.sin(X*.23-Y*.17);
        const r=th(X,Y,2861);
        if(river){
          if(d>9+swell)continue;
          g.fillStyle=d<2+swell?"#293f34ed":d<6+swell?"#38564eda":"#24484d88";
          g.fillRect(u+i,v+j,2,2);
          if(r>.77){g.fillStyle=d<3?"#84945196":"#93afa879";g.fillRect(u+i,v+j,2,1)}
          continue;
        }
        if(d>11+swell) continue;
        g.fillStyle = d<2 ? "#497474db" : d<6+swell ? "#386469bc" : "#32586580";
        g.fillRect(u+i,v+j,2,2);
        const crest = d-3-swell;
        if(crest>=-1 && crest<1 && r>.08) {
          g.fillStyle = r<.33?"#98bab2bd":"#c6d8cdcf";
          g.fillRect(u+i,v+j,2,r>.74?2:1);
        } else if (Math.abs(d-9-swell)<1.2 && r>.53) {
          g.fillStyle="#8ebdb68c";
          g.fillRect(u+i,v+j,2,1);
        } else if (d<3 && r>.63) {
          g.fillStyle="#bdd2bfa0";
          g.fillRect(u+i,v+j,1,1);
        }
      }
    }
  }
  drawTile = function(g,x,y,u,v) {
    previous(g,x,y,u,v);
    if (!EXPANDED_WORLD || window.WORLD!==EXPANDED_WORLD) return;
    const t=tileAt(x,y);
    const sea=wet(t), rock=t===TL.ROCK;
    if (!sea && !rock && t!==TL.WALK && t!==TL.ASPH && t!==TL.SAND && t!==TL.SCREE) return;
    if (RDIR && RDIR[idx(x,y)]) return;
    const sample=(i,j)=>inB(i,j)?tileAt(i,j):t;
    const neighbors=[sample(x,y-1),sample(x+1,y),sample(x,y+1),sample(x-1,y)];
    if (sea) {
      const side=neighbors.map(openCoast);
      const corners=[openCoast(sample(x-1,y-1)),openCoast(sample(x+1,y-1)),
        openCoast(sample(x+1,y+1)),openCoast(sample(x-1,y+1))];
      if (side.some(Boolean) || corners.some(Boolean)) breakers(g,x,y,u,v,side,corners);
    }
    for(let k=0;k<4;k++) {
      const n=neighbors[k];
      if (t===n) continue;
      const [ax,ay]=directions[k];
      // a along the edge; b points into the tile.
      const line=(a,b,length,depth,color)=>{
        const start=k===1||k===2 ? 16-b-depth : b;
        g.fillStyle=color;
        if(ax) g.fillRect(u+start,v+a,depth,length);
        else g.fillRect(u+a,v+start,length,depth);
      };
      const rand=s=>th(x,y,3231+k*65+s);
      const offset=(ax?y:x)*16;
      if (t===TL.WALK && n===TL.ASPH) {
        line(0,0,16,1,"#28292a");
        line(0,1,16,2,ay+ax<0?"#918b7b":"#746f64");
        line(0,3,16,1,"#302e2b99");
        for(let j=0;j<16;j++) {
          if((offset+j)%11===0) line(j,1,1,2,"#3e3d39");
          else if(rand(j)<.19) line(j,1,1,1,"#bbb39d93");
        }
        if(rand(19)<.14) {
          line(5,4,6,1,"#25292a98");
          line(4,5,2,1,"#25292a98");
          line(3,6,2,3,"#4f5939");
          line(4,6,1,2,"#838052");
        }
      } else if (t===TL.ASPH && (n===TL.WALK || verge(n))) {
        line(0,0,16,2,"#13161980");
        if(n!==TL.WALK) {
          line(0,2,16,1,"#c8bd975a");
          for(let a=0;a<16;a+=2) {
            if(rand(a)<.16) line(a,2,2,1,"#353738");
            if(rand(20+a)>.56) line(a,0,2,1,"#74685295");
          }
        } else if(rand(27)<.28) {
          line(3,1,8,1,"#66808566");
          line(4,1,3,1,"#8c999965");
        }
      } else if (rock && n!==TL.ROCK) {
        const bright=ax+ay<0;
        const snow=HGT && HGT[idx(x,y)]>202;
        // Northwest light, stratified exposed face on southeast slopes.
        for(let a=0;a<16;a+=2) {
          const phase=(offset+a)*.15+(ax?x:y)*.32;
          const h=(bright?3:6)+Math.round(1.25*Math.sin(phase)+rand(a)*1.3);
          line(a,0,2,h,bright?"#a4998160":"#252622b8");
          line(a,h,2,1,snow?"#e4e6decf":bright?"#c3b79e92":"#9c8b7280");
          if(!bright) {
            line(a,0,2,1,"#171b1d");
            if(rand(a+16)<.31) line(a,1,1,h-1,"#12141884");
            line(a,Math.floor(h*.47),2,1,"#7a6e5559");
          }
        }
      } else if (t===TL.SCREE && n===TL.ROCK) {
        line(0,0,16,2,"#27251e92");
        for(let j=0;j<4;j++){
          const a=4*j, b=1+Math.floor(rand(j)*6);
          line(a,b,4,2,"#35342e");
          line(a,b,3,1,"#968870");
          line(a+1,b+3,1,1,"#35342ebd");
        }
      } else if(t===TL.SAND && wet(n)) {
        for(let j=0;j<16;j+=2) {
          const depth=4+Math.round(Math.sin((offset+j)*.14)*1.8);
          line(j,0,2,depth,"#48483e99");
          line(j,depth,2,1,"#c8ab7a60");
          if(rand(j)<.32) line(j,depth+2,1,1,"#dfcfad");
        }
      } else if (sea && (n===TL.PIER || n===TL.CONC)) {
        line(0,0,16,3,"#10222bce");
        line(0,3,16,2,"#142c3280");
        line(2,4,3,1,"#6d90899a");
        line(6,5,7,1,"#6d908965");
      }
    }
  };
})();
