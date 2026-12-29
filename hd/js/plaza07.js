// Presentation only. No world RNG, entity properties or collision data changed.
(()=>{
  const old=drawObj, cache=new Map();
  const types=new Set(["bench","stall","fountain","statue"]);
  function bake(type,v){
    const c=document.createElement("canvas");c.width=44;c.height=72;
    const g=c.getContext("2d");g.translate(6,36);
    const p=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
    const ink="#171c1c",dark="#393935",stone="#77746a",light="#b7b29d",brass="#ad8750";
    const oval=(x,y,w,h,k)=>{
      for(let i=-h;i<=h;i++){
        let r=Math.round(w*Math.sqrt(1-i*i/(h*h)));p(x-r,y+i,2*r+1,1,k);
      }
    };
    if(type==="fountain"){
      oval(17,19,18,14,"#0a101075");
      oval(16,17,16,13,dark); oval(16,15,16,13,stone);
      oval(16,13,16,13,light);oval(16,13,14,11,dark);
      oval(16,14,13,10,"#33494a");oval(16,13,12,8,"#455e5c");
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7;
        p(16+Math.round(15*Math.cos(a)),13+Math.round(12*Math.sin(a)),1,2,"#564f47");
        p(16+Math.round(10*Math.cos(a)),14+Math.round(8*Math.sin(a)),2,1,j%3?"#637878":"#987749");
      }
      // Still water, no power for the pumps.
      for(const [y,r] of [[14,9],[3,7],[-6,4]]){
        oval(16,y+2,r,4,dark);oval(16,y,r,4,light);oval(16,y,r-1,3,stone);
        oval(16,y,r-2,2,"#394942");p(14,y-8,5,9,dark);p(14,y-8,3,9,stone);p(14,y-8,1,9,light);
      }
      oval(16,-15,3,3,"#54645b");p(15,-17,2,2,"#aba67c");
    }else if(type==="statue"){
      p(0,9,32,23,dark);p(1,8,30,20,stone);p(2,8,28,2,light);
      p(4,5,24,20,"#504e47");p(5,3,21,19,stone);p(5,3,2,19,light);
      p(9,12,14,7,dark);p(10,13,12,5,brass);p(12,15,8,1,dark);
      p(3,1,26,6,dark);p(3,0,26,5,"#918b79");p(3,0,26,1,light);
      const a=v?"#51685c":"#686154",b=v?"#81937e":"#918876";
      for(let y=0;y<20;y++){
        let r=5+Math.floor(y/6);
        p(16-r,y-18,r*2,1,"#313d36");p(16-r,y-18,r,1,a);p(17,y-18,2,1,a);
        p(17-r,y-18,1,1,b);
      }
      p(12,-25,8,8,a);p(12,-25,6,2,b);p(13,-23,2,4,b);p(10,-18,13,2,b);
      p(22,-13,5,3,a);p(25,-29,2,30,brass);p(24,-30,4,3,b);
      p(6,-12,7,11,dark);p(7,-12,5,9,a);p(8,-11,1,7,b);
    }else if(type==="bench"){
      p(2,6,30,8,"#10141366");
      for(const x of [3,26])p(x,-3,3,16,ink);
      for(const y of [-4,-1,4,7]){
        p(0,y,32,3,"#423021");p(1,y,30,2,"#775337");p(1,y,24-v,1,"#a0794f");
        for(const x of [4,27])p(x,y,1,1,dark);
      }
      for(const x of [1,29]){p(x,1,2,6,ink);p(x,1,2,1,stone)}
    }else{
      p(-1,0,18,14,ink);p(0,1,16,11,"#745139");
      for(const x of [0,14])p(x,-15,2,28,"#4c392b");
      for(let i=0;i<7;i++){
        const x=-2+i*3;
        p(x,-17,3,10,i%2?"#bcac8c":["#7f3e33","#455d55","#655248"][v]);
        p(x,-17,3,1,"#dac7a988");p(x,-9,3,3,"#281c2244");p(x,-7,2,2,i%2?"#a6957b":"#543930");
      }
      for(const y of [0,5,10])p(0,y,16,1,"#af8756");
      for(let i=0;i<5;i++)p(2+i*3,1+i%2,2,2,i%2?"#a57439":"#786839");
    }
    return c;
  }
  drawObj=function(g,o,x,y,t){
    if(!types.has(o.type)||window.WORLD.mapId!=="x")return old(g,o,x,y,t);
    const v=o.type==="statue"?Number(!!o.v):(o.x+o.y)%3,key=o.type+v;
    if(!cache.has(key))cache.set(key,bake(o.type,v));
    g.drawImage(cache.get(key),x-6,y-36);
  };
  document.title="After Light · Cedar 07 · Extended Island";
  for(const node of document.querySelectorAll("#town04 small,#albrand small"))
    node.textContent=node.textContent.replace("CEDAR 06","CEDAR 07");
})();
