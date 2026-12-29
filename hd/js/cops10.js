// Cedar 10 • municipal precinct interiors. Cached decoration only.
(() => {
  "use strict";
  const tile=drawTile,obj=drawObj, signs=new Map(), sprites=new Map();
  const navy="#243447",ink="#15191c",gold="#c69c5c",bone="#d2c5a7",steel="#818889";
  function station(x,y){
    const b=buildings[bld[idx(x,y)]];
    if(!b || (b.t!=="police" && b.t!=="precinct"))return;
    if(b.t==="precinct" && x-b.x>=7 && x-b.x<=21)return;
    return b;
  }
  function plaque(label){
    if(signs.has(label))return signs.get(label);
    const c=document.createElement("canvas");c.width=64;c.height=16;
    const g=c.getContext("2d");
    g.fillStyle=ink;g.fillRect(0,0,64,16);
    g.fillStyle=gold;g.fillRect(1,1,62,13);
    g.fillStyle=navy;g.fillRect(2,2,60,11);
    drawText(g,label,32,8,1,bone);
    signs.set(label,c);return c;
  }
  const rooms=["CASE FILES","RECORDS","WAITING","CHIEF","BRIEFING","DISPATCH"];
  drawTile=function(g,x,y,u,v){
    tile(g,x,y,u,v);
    const b=station(x,y);
    if(!b)return;
    const i=x-b.x,j=y-b.y,hq=b.t==="precinct",t=tileAt(x,y);
    if(i<=0||j<=0||i>=b.w-1||j>=b.h-1||doors.has(idx(x,y))||
       ![TL.LINO,TL.WOOD,TL.CONC,TL.KTILE].includes(t))return;
    const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+d,w,h);};
    const f=k=>th(x,y,330+k);
    const cell=!hq&&b.w>=18&&i>=15&&j>=8;
    if(hq){
      // Oak planks, a brass threshold and three different rugs per wing.
      for(let a=0;a<16;a+=4){
        p(a,0,3,16,f(a)>.5?"#956c4666":"#301e1349");
        p(a,0,1,16,"#bb8d5345");p(a+1,Math.floor(f(a+1)*7),1,6,"#180f123d");
      }
      const local=i>21?i-21:i,row=j%6;
      if(local>1&&local<6&&row>=2&&row<=5){
        p(0,0,16,16,["#2f4653de","#664438e0","#435248d9"][Math.floor(j/6)]);
        for(let a=2;a<16;a+=5)for(let d=3;d<16;d+=6)p(a,d,2,1,"#cf996344");
        if(local===2||local===5)p(local===2?1:14,0,1,16,gold);
        if(row===2||row===5)p(0,row===2?1:14,16,1,gold);
        if(row===5 && !(j===5&&i>21)){
          let label=rooms[Math.floor(j/6)+(i>21?3:0)];
          g.drawImage(plaque(label),(local-2)*16,0,16,16,u,v,16,16);
        }
        if(row===2&&j===2&&i>21)g.drawImage(plaque("CHIEF"),(local-2)*16,0,16,16,u,v,16,16);
      }
    }else{
      for(let a=0;a<16;a+=8)for(let d=0;d<16;d+=8){
        const alt=a===d;
        p(a,d,8,8,cell?"#4e5454ae":alt?"#a6a087b3":"#6a7776bc");
        p(a,d,8,1,"#d9dfc236");p(a+7,d,1,8,"#151a2035");p(a,d+7,8,1,"#151a203d");
      }
      if(j===1||j===b.h-2||i===1||i===b.w-2){
        p(0,0,16,16,"#2534419c");
        if(i===1||i===b.w-2)p(i===1?12:3,0,1,16,gold);
        if(j===1||j===b.h-2)p(0,j===1?12:3,16,1,gold);
      }
      const start=(b.w>>1)-2;
      if(j===2&&i>=start&&i<start+4){
        const label=b.pd09?b.pd09+" POLICE":"POLICE";
        g.drawImage(plaque(label),16*(i-start),0,16,16,u,v,16,16);
      }
      if(j===b.h-4&&i>=2&&i<6&&b.w>=18)
        g.drawImage(plaque("ARMORY"),(i-2)*16,0,16,16,u,v,16,16);
      if(cell && j===9 && i>=16 && i<20)
        g.drawImage(plaque("HOLDING"),(i-16)*16,0,16,16,u,v,16,16);
    }
    if(!objGrid[idx(x,y)]&&f(65)<(TDA ? .1 : .025)){
      p(4,6,7,8,"#211e1b88");p(3,5,7,8,bone);p(4,6,4,1,navy);p(4,9,5,1,"#918268");
    }
  };
  const types=new Set(["desk","locker","filing","cabinet","counter","bookcase","table","bed","sofa","chair"]);
  function sprite(type,k,opened){
    const c=document.createElement("canvas");c.width=36;c.height=48;
    const g=c.getContext("2d"),p=(a,d,w,h,col)=>{g.fillStyle=col;g.fillRect(a+1,d+16,w,h);};
    function papers(x,y){
      p(x+1,y+1,7,6,ink);p(x,y,7,6,bone);p(x+1,y+1,4,1,navy);p(x+1,y+3,5,1,"#937e62");
    }
    if(type==="desk"||type==="table"){
      const desk=type==="desk",w=desk?32:16;
      p(1,2,w-1,13,"#17191aad");p(1,0,w-2,14,"#382922");
      p(1,-2,w-2,12,"#785039");p(1,-2,w-2,1,"#af7d50");
      p(1,9,w-2,1,"#ad8054");p(2,11,w-4,1,"#5c3c27");
      if(desk){
        p(4,0,10,4,ink);p(3,-6,12,8,"#10181b");p(4,-5,10,5,"#253238");
        p(4,-5,3,1,"#475054");p(4,5,10,3,"#343b3c");
        for(let i=5;i<14;i+=2)p(i,6,1,1,steel);
        p(20,-1,8,8,k===1?navy:"#af7840");papers(17,1);
        p(26,3,3,4,ink);p(26,3,3,1,bone);
        if(opened){p(12,9,10,6,ink);p(12,13,10,2,"#9e724b");}
      }else{papers(4,1);p(12,3,2,4,navy);}
    }else if(type==="counter"){
      p(0,0,16,14,navy);p(0,-3,16,6,"#85664b");p(0,-3,16,1,bone);
      p(1,5,14,7,"#32455b");p(0,3,16,1,gold);p(0,13,16,1,ink);
      if(k===0)papers(5,-4);
      if(k===2){p(4,-6,9,6,ink);p(5,-5,7,3,"#303c42");p(8,-9,1,4,ink);}
    }else if(type==="locker"||type==="cabinet"||type==="filing"||type==="bookcase"){
      const high=type==="locker"||type==="bookcase",top=high?-12:-6;
      p(0,top,16,15-top,ink);p(1,top+1,14,13-top,"#535e64");p(1,top,14,2,steel);
      for(let j=top+3;j<12;j+=6){
        p(1,j,14,1,ink);
        if(type==="bookcase"){
          for(let i=1;i<14;i+=3)p(i,j+1,2,5,[gold,"#793f36","#a39574",navy][(i+j+k+20)%4]);
        }else if(type==="locker"){
          p(3,j+2,10,1,"#232d36");p(3,j+3,10,1,steel);
        }else{p(5,j+2,6,2,bone);p(6,j+3,4,1,"#514434");}
      }
      if(type==="locker"){p(2,-1,12,7,navy);p(3,1,4,2,gold);p(11,1,2,3,steel);}
      if(opened){p(2,4,12,9,ink);p(1,12,14,3,steel);}
    }else if(type==="bed"){
      p(1,0,14,30,ink);p(2,1,12,27,"#696c69");p(3,1,10,4,bone);
      p(2,10,12,16,"#3b5159");p(3,11,10,1,steel);p(3,23,10,2,"#28363d");
    }else{
      const w=type==="sofa"?32:16;
      p(1,0,w-2,14,ink);p(2,-2,w-4,7,"#39322c");p(2,-2,w-4,1,"#a87951");
      for(let x=3;x<w-4;x+=13){p(x,5,11,7,"#66503d");p(x,5,11,1,"#90674b");}
    }
    return c;
  }
  drawObj=function(g,o,x,y,t){
    if(!types.has(o.type)||!station(o.x,o.y))return obj(g,o,x,y,t);
    const k=(o.x+o.y)%3,key=o.type+"-"+k+"-"+!!o.searched;
    if(!sprites.has(key))sprites.set(key,sprite(o.type,k,o.searched));
    g.drawImage(sprites.get(key),x-1,y-16);
  };
})();
