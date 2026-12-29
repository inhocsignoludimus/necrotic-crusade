// Department ID belongs to the officer's original posting, not the current tile.
const districts09={
  "Westbrook":"WPD","Riverside":"RPD","Ironvale":"IPD","Millbrook":"MPD",
  "Brookhaven":"BPD","Oakridge":"OPD","Cedar Falls":"CFPD","Ashford":"APD",
  "Dunmore":"DPD","Harlow":"HPD","Pinecrest":"PPD","Port Halden":"PHPD",
  "Kingsbridge":"KPD","Saltmarsh":"SPD","Elmstead":"EPD","Ashgrove":"AGPD",
  "Fairview":"FPD","Highcrest":"HCPD","Redwater":"RWPD"
};
(()=>{
 const world=buildWorld, render=drawNPC, label=buildingName, speak=talkTo;
 const town=b=>{
   if(b.t==="precinct")return "Kingsbridge";
   const x=b.x+b.w/2,y=b.y+b.h/2;
   const list=regions.filter(r=>districts09[r.name]);
   const dist=r=>Math.hypot(Math.max(0,Math.abs(x-r.x-r.w/2)-r.w/2),Math.max(0,Math.abs(y-r.y-r.h/2)-r.h/2));
   return list.sort((a,b)=>dist(a)-dist(b))[0].name;
 };
 buildWorld=function(){
   world();
   if(window.WORLD.mapId!=="x")return;
   for(const b of buildings){
     if(!b||!["police","precinct"].includes(b.t))continue;
     b.city09=town(b);b.pd09=districts09[b.city09];
     b.name=b.t==="precinct"?"KPD HEADQUARTERS":b.pd09==="KPD"?"KPD ANNEX":b.pd09+" POLICE";
     b.signCv=null;
   }
   for(const n of npcs){
     if(n.id===7800901)n.pd09="KPD";
     else if(n.cop)n.pd09=buildings[n.home]?.pd09;
   }
 };
 buildingName=b=>b.pd09?b.t==="precinct"?"KPD Headquarters":b.pd09==="KPD"?"KPD Annex":b.city09+" Police Department":label(b);
 const spawn=spawnZed,zed=drawZed;
 spawnZed=function(x,y,o){
   const n=spawn(x,y,o);
   if(n?.kind==="cop"&&window.WORLD.mapId==="x"){
     n.pd09=districts09[town({x:x/T,y:y/T,w:0,h:0})];
   }
   return n;
 };
 drawZed=function(g,n,x,y){
   zed(g,n,x,y);
   if(n.pd09&&n.hurtT<=0&&(n.face==="up"||n.face==="down"))
     g.drawImage(patch(n.pd09),x-5,y-14,10,5);
 };
 const patches=new Map();
 function patch(code){
   if(patches.has(code))return patches.get(code);
   const c=document.createElement("canvas");c.width=4*code.length+2;c.height=7;
   const g=c.getContext("2d");g.fillStyle="#101b2e";g.fillRect(0,0,c.width,7);
   drawText(g,code,c.width/2,3.5,1,"#efda97");patches.set(code,c);return c;
 }
 drawNPC=function(g,n,x,y){
   render(g,n,x,y);
   if(!n.pd09||n.dead||n.hurtT>0)return;
   const c=patch(n.pd09);
   if(n.face==="up"){
     g.drawImage(c,x-6,y-15,12,6);
   }else{
     g.fillStyle="#d4aa58";g.fillRect(x+(n.face==="left"?-5:3),y-13,2,3);
     if(n.face==="down")g.drawImage(c,x-5,y-12,10,4);
   }
   if(n.cop&&Math.hypot(player.x-n.x,player.y-n.y)<5*T&&!n.foe)
     g.drawImage(c,x-Math.floor(c.width/2),y-41);
 };
 talkTo=function(n){
   speak(n);
   if(!n.pd09||!actOpen)return;
   const title=document.getElementById("act-title");
   if(!title.textContent.includes(n.pd09))title.textContent=n.pd09+" · "+title.textContent;
   const p=document.querySelector("#act-list canvas");
   if(p&&n.id===7800901){
     const g=p.getContext("2d");g.fillStyle="#0c1928";g.fillRect(17,54,16,9);
     drawText(g,"KPD",25,58,1,"#f3d395");
   }
 };
})();
