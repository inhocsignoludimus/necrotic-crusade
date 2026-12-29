// Kingsbridge municipal police. Independent spawn ID, using the game's guard AI.
(()=>{
  const uid=7800901, world=buildWorld,draw=drawNPC,talk=talkTo;
  buildWorld=function(){
    world();
    const h=buildings.find(b=>b?.t==="precinct");
    if(!h||npcs.some(n=>n.id===uid))return;
    const rr=mulberry32(uid);
    const n=guardNPC(uid,"delegate",(h.x+15)*T+8,(h.y+13)*T+12,rr,
      {name:"Beto Mendes",weapon:"pistol",gear:{head:null,body:"vest_light"}});
    n.look={...randomLookR("m",rr),skin:"#bb835e",hair:"#392d25",style:"short",beard:true,
      jacket:"#2d537a",jacketD:"#17283f",pants:"#24374a",boot:"#15191c"};
    n.home=h.id;n.t=Infinity;
    npcs.push(n);
  };
  drawNPC=function(g,n,x,y){
    draw(g,n,x,y);
    if(n.id!==uid||n.successor15||n.dead||n.hurtT>0)return;
    if(n.face==="down"){
      g.fillStyle="#d5ad61";g.fillRect(x+2,y-13,2,2);g.fillRect(x+2,y-11,1,1);
    }
    if(Math.hypot(n.x-player.x,n.y-player.y)<6*T && player.inB===bld[idx(n.x>>4,n.y>>4)] && !n.foe){
      g.fillStyle="#0d151ede";g.fillRect(x-29,y-42,58,11);
      drawText(g,"BETO MENDES",x,y-36,1,"#e3cea1");
    }
  };
  function portrait(dest=document.querySelector("#act-list")){
    const c=document.createElement("canvas");c.width=64;c.height=72;
    c.style.cssText="display:block;width:128px;height:144px;margin:0 auto 8px;border:1px solid #856f49;image-rendering:pixelated";
    const g=c.getContext("2d"),p=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
    const ink="#0f1721",dark="#202d39",hair="#352a25",skin="#b27854",lit="#db9e6b";
    p(0,0,64,72,"#29383d");for(let i=0;i<64;i+=5)p(i,0,2,72,"#344347");
    p(4,4,56,1,"#ab9165");p(4,5,1,61,"#ab9165");
    for(let y=43;y<=71;y++){const r=Math.min(32,12+Math.floor((y-43)*1.8));p(32-r,y,r*2,1,y<47?ink:"#264265")}
    p(21,32,22,16,"#7b4c37");p(24,37,12,12,skin);
    for(let i=0;i<2;i++){
      const x=i?43:10;
      p(x,46,11,26,ink);p(x+2,47,6,24,"#394654");p(x,54,11,4,"#101921");p(x+1,55,8,1,"#91826a");
      p(i?53:4,52,7,2,"#b69a60");
    }
    p(19,50,26,22,dark);p(20,51,24,2,"#4d5b64");p(30,51,2,21,ink);
    p(20,56,9,5,ink);p(21,57,7,1,"#cfb679");
    for(let i=0;i<8;i++)p(35+Math.max(0,i-4),55+i,8-2*Math.max(0,i-4),1,i<2?"#eac77d":"#aa7b38");
    p(38,57,2,4,"#634a2b");p(36,58,6,1,"#634a2b");
    for(let x=20;x<45;x+=6)p(x,66,5,6,ink);
    p(18,10,28,22,hair);p(16,21,32,8,skin);p(20,12,24,24,skin);p(20,15,12,18,lit);
    p(40,14,4,21,"#885137");p(20,29,3,8,hair);p(39,28,4,9,hair);
    p(22,34,19,6,hair);p(25,40,13,2,hair);p(26,31,11,3,"#633f2c");p(27,34,9,1,"#cf9168");
    p(29,23,3,7,"#e6a96f");p(32,25,2,5,"#905136");p(29,29,6,1,"#7c4834");
    for(let x of [21,34]){p(x,20,7,2,hair);p(x+1,23,5,2,"#ecd0ac");p(x+3,23,2,2,ink)}
    p(16,11,30,6,hair);p(20,8,21,5,hair);p(23,7,13,3,hair);
    p(19,11,11,2,"#614332");p(23,9,10,1,"#79563e");p(35,14,7,4,hair);
    p(7,40,2,16,ink);p(5,55,9,13,ink);p(7,57,5,2,"#607381");
    for(let y=61;y<66;y+=2)p(7,y,5,1,"#424e56");
    dest.prepend(c);
  }
  window.chief25=portrait;
  talkTo=function(n){
    if(n.id!==uid||n.state==="hostile")return talk(n);
    const show=(line,choices=[])=>{
      openActions("Beto Mendes · KPD Chief of Police",[[line,null],...choices,["Stay safe, Chief.",()=>{}]]);
      portrait();
    };
    show("We moved dispatch into the lobby. If someone walks through those doors looking for family, I want them to find a face they can talk to.",[
      ["What happened here?",()=>show("The clock stopped when the flare hit. People lined up on the steps until dawn. I still have the names of everyone who went out looking for family.")],
      ["Where are the offices?",()=>show("Case files, records and the waiting room are on the left. My office, the briefing room and dispatch are on the right.")],
      ["Where can I sleep?",()=>show("Try the parish. The priests take people in after eight when the area is safe.")],
    ]);
  };
  if(lab06){
    const el=document.createElement('button');el.id="beto09";el.textContent="Meet Chief Beto Mendes";
    document.querySelector("#hall08").after(el);
    el.onclick=()=>{
      boot04("clean");time=14;
      const n=npcs.find(n=>n.id===uid);
      player.x=cam.x=n.x;player.y=cam.y=n.y+16;player.face="up";
      document.querySelector("#toasts").replaceChildren();
    };
  }
})();
