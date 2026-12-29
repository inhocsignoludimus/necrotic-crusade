(()=>{
 document.title="After Light · Cedar 10 · Extended Island";
 for(const n of document.querySelectorAll("#town04 small,#albrand small"))n.textContent=n.textContent.replace("CEDAR 09","CEDAR 10");
 if(!lab06)return;
 const pane=title04.querySelector("section"),pick=pane.querySelector("select:not(#origem05)");
 const entry=document.createElement("button");
 entry.id="inside10";entry.textContent="Visit interior";
 pick.id="places10";
 for(const [k,v] of [["precinct","KPD Headquarters"],["conv","Convenience Store"],["kiosk","Kiosk"],["mall","Mall"]])pick.add(new Option(v,k));
 pick.value="hospital";
 const group=document.createElement("div");
 group.className="tour10";group.append(pick,entry);
 const outside=[...pane.querySelectorAll("button")].find(n=>n.textContent==="Visit selected building");
 outside.textContent="Visit exterior";
 group.append(outside);outside.addEventListener("click",e=>{if(pick.value==="precinct"){e.stopImmediatePropagation();document.querySelector("#hall08").click();}},true);
 pane.querySelector("p").after(group);
 entry.onclick=()=>{
   const key=pick.value;boot04("clean");time=14;
   const priority=b=>(b.pd09==="CFPD"?10000:0)+(/CAFE/.test(b.name)?5000:0)+b.w*b.h;
   const list=buildings.filter(b=>b&&(b.t===key||businessKind(b)===key)&&!b.barn).sort((a,b)=>priority(b)-priority(a));
   for(const b of list){
     const free=[];
     for(let y=b.y+1;y<b.y+b.h-1;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){
       const i=idx(x,y),px=x*T+8,py=y*T+12;
       if(bld[i]!==b.id||!walk[i]||objGrid[i]||!boxFree(px,py)||npcs.some(n=>!n.dead&&Math.hypot(n.x-px,n.y-py)<16))continue;
       if(!entry16(b).has(i))continue;
       free.push({px,py,d:Math.hypot(x-b.x-b.w*.5,y-b.y-b.h*.55)});
     }
     if(!free.length)continue;
     const {px,py}=free.sort((a,b)=>a.d-b.d)[0];
     cam.x=player.x=px;cam.y=player.y=py;
     player.inB=b.id;player.face="up";b.alpha=0;
     document.querySelector("#toasts").replaceChildren();
     return;
   }
   toast("No open spot found. Reload to pick another destination.");
 };
 const css=document.createElement("style");
 css.textContent='#town04 section{margin:auto}#town04 .tour10{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:15px auto;width:84%;padding:12px;border:1px solid #af946350;background:#192120}#town04 .tour10 select{grid-column:1/-1;width:100%!important}#town04 .tour10 button{width:100%;margin:0}#inside10{background:#c39853!important;color:#1b1914!important}';
 document.head.append(css);
})();
