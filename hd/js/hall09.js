(()=>{
 const generate=genExpanded, prior=buildInterior, furnish=decorate, facade=drawFacade,roof=makeRoof;
 let hall;
 genExpanded=function(D){
   const X=generate(D);
   X.version=609;
   X.buildings.push({id:Math.max(...X.buildings.map(b=>b.id))+1,t:"precinct",x:1193,y:449,w:29,h:19,doors:[[1207,467]],mat:6,roof:"#414e4d",name:"KPD HEADQUARTERS"});
   return X;
 };
 EXPANDED_WORLD=null;
 decorate=function(b){if(b.t!=="precinct")return furnish(b)};
 buildInterior=function(b){
   prior(b);
   if(b.t!=="precinct")return;
   hall=b;
   const i=(x,y)=>idx(b.x+x,b.y+y);
   const wall=(x,y)=>{map[i(x,y)]=TL.WALL;mat[i(x,y)]=6};
   for(let y=1;y<18;y++){
     if(![3,4,9,10,15,16].includes(y)){wall(7,y);wall(21,y)}
     for(const x of [1,2,3,4,5,6,22,23,24,25,26,27]){
       if(y===6||y===12)wall(x,y);else map[i(x,y)]=TL.WOOD;
     }
   }
   for(const x of [2,4,9,11,17,19,24,26])map[i(x,0)]=TL.WINDOW;
   const put=(type,x,y,w=1,container=null)=>addObj({type,x:b.x+x,y:b.y+y,w,h:1,b:b.id,solid:true,container});
   for(const x of [1,2,4,5,6])put("bookcase",x,1);
   for(const x of [1,4])put("desk",x,4,2,"desk");
   for(const x of [22,26])put("plant",x,1);
   put("desk",24,3,2,"desk");put("chair",25,2);put("sofa",25,5,2);
   for(const x of [1,2,3,5,6])put("filing",x,7);
   put("desk",2,10,2,"desk");
   for(const x of [23,24,25,26]){put("table",x,9);put("chair",x,8);put("chair",x,10)}
   for(const x of [1,4])put("sofa",x,13,2);
   put("plant",1,16);put("table",3,15);put("desk",24,15,2,"desk");
   for(const x of [23,25,27])put("cabinet",x,13,1,"desk");
   for(const x of [9,18]){put("bench",x,8,2);put("bench",x,12,2);put("plant",x,2);put("plant",x,16)}
   for(const x of [10,17])put("desk",x,15,2,"desk");
 };
 makeRoof=b=>b.t==="precinct"?roofHall08(b):roof(b);
 drawFacade=function(g,b,cx,cy){
   if(b.t==="precinct")return;
   if(b.alpha>=.35&&window.WORLD.mapId==="x"){
     g.save();g.globalAlpha=Math.min(1,b.alpha*1.2);
     const args=[g,b,b.x*T-cx,(b.y+b.h)*T-cy-HW,b.w*T,HW];
     loja08(...args);civico08(...args);g.restore();
   }
   facade(g,b,cx,cy);
 };
 document.title="After Light · Cedar 08 · Kingsbridge";
 for(const el of document.querySelectorAll("#town04 small,#albrand small"))el.textContent=el.textContent.replace("CEDAR 07","CEDAR 08");
 if(lab06){
   const el=document.createElement("button");el.id="hall08";el.textContent="Kingsbridge Police Department";
   document.querySelector("#boat06").before(el);
   el.onclick=()=>{
     boot04("clean");time=14;player.face="up";
     player.x=cam.x=1207*T+8;player.y=cam.y=468*T+12;
     document.querySelector("#toasts").replaceChildren();
   };
 }
})();
// Kingsbridge civic seal, terrazzo and raised council landing.
(()=>{
 const under=drawNaves04;
 let floor;
 function bake(){
   const c=document.createElement("canvas");c.width=464;c.height=304;
   const g=c.getContext("2d");
   const p=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
   const bronze="#ad8855", gold="#d7b57b", dark="#242425", cream="#c4b59c",wine="#712e32";
   for(let y=16;y<288;y+=8)for(let x=128;x<336;x+=8){
     const t=th(x,y,987);
     p(x,y,8,8,((x+y)/8)%2?"#5a564e":"#898174");
     p(x,y,7,7,((x+y)/8)%2?t<.5?"#70695e":"#6a645b":t<.5?"#b5a996":"#aca291");
     p(x+1,y+2,4,1,"#ddd2ae29");
   }
   for(const x of [128,327]){
     p(x,16,9,272,dark);p(x+3,16,1,272,bronze);
     for(let y=18;y<285;y+=12)p(x+2,y,5,5,gold);
   }
   p(206,68,52,220,dark);p(208,68,48,220,wine);
   for(const x of [210,214,249,253])p(x,68,1,220,bronze);
   for(let y=68;y<288;y+=7)p(217,y,30,1,"#431f2626");
   for(let i=0;i<11;i++){
     const x=183-i,y=37+i*5;
     p(x,y,464-x*2,5,"#48443d");p(x,y,464-x*2,3,cream);
     p(207,y,50,5,"#451e25");p(207,y,50,3,"#8c4141");
     p(211,y,1,5,gold);p(252,y,1,5,gold);
     for(const a of [x,456-x]){
       p(a,y-11,8,15,dark);p(a+2,y-11,3,12,bronze);p(a,y-12,8,3,gold);
     }
   }
   for(const x of [166,289]){
     p(x,69,10,24,dark);p(x+2,70,6,18,bronze);p(x+3,71,2,17,gold);
     p(x-1,65,12,5,dark);p(x,66,10,2,gold);
   }
   p(142,16,180,21,"#4c3630");p(142,35,180,2,bronze);
   for(const x of [142,263]){
     for(let i=0;i<8;i++){p(x+i*8,23,4,18,dark);p(x+1+i*8,23,1,17,gold)}
     p(x,22,59,4,"#332623");p(x,22,59,1,gold);
   }
   drawText(g,"KINGSBRIDGE PD",232,27,1,gold);
   const disk=(r,col)=>{for(let j=-r;j<=r;j++){const d=Math.floor(Math.sqrt(r*r-j*j));p(232-d,164+j,2*d+1,1,col)}};
   for(const [r,k] of [[52,dark],[50,bronze],[48,dark],[41,gold],[39,"#344a46"],[34,"#223531"]])disk(r,k);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16,x=Math.round(Math.cos(a)*45),y=Math.round(Math.sin(a)*45);
     p(231+x,163+y,3,3,i%4?bronze:cream);
   }
   for(let i=0;i<8;i++)for(let j=0;j<30;j++){
     const a=i*Math.PI/4,d=Math.round((30-j)*.21);
     for(let q=-d;q<=d;q++)p(232+Math.round(j*Math.cos(a)-q*Math.sin(a)),164+Math.round(j*Math.sin(a)+q*Math.cos(a)),1,1,q>0?bronze:cream);
   }
   disk(11,bronze);disk(9,dark);drawText(g,"K",232,164,2,gold);
   for(const x of [145,299])for(const y of [96,192,258]){
     for(const [w,h,k] of [[20,18,"#1b17169e"],[16,15,"#483930"],[14,12,cream]]){
       p(x+8-w/2,y-h,w,h,k);
     }
     p(x+2,y-34,12,28,"#6e6050");p(x+3,y-34,4,27,cream);p(x+9,y-34,1,27,bronze);
     p(x,y-37,16,6,dark);p(x,y-37,16,2,gold);
   }
   for(let i=0;i<23;i++){
     const x=145+Math.floor(th(i,0,27)*165),y=220+Math.floor(th(i,0,91)*60);
     p(x,y,4,3,"#d6ceb494");p(x+1,y+1,2,1,"#6f6d66");
   }
   return c;
 }
 drawNaves04=function(g,cx,cy,w,h){
   under(g,cx,cy,w,h);
   if(window.WORLD.mapId!=="x")return;
   const x=1193*T-cx,y=449*T-cy;
   if(x>w||x< -464||y>h||y< -304)return;
   g.drawImage(floor||(floor=bake()),x,y);
 };
})();

// Architectural overview available only during the temporary test visit.
if(lab06){
  let wide=false;
  function overview08(){
    if(!wide)return;
    zoom=Math.max(1,Math.min(zoom,Math.floor(canvas.height/455)));
    buf.width=lcv.width=Math.ceil(canvas.width/zoom);
    buf.height=lcv.height=Math.ceil(canvas.height/zoom);
  }
  addEventListener("resize",overview08);
  addEventListener("keydown",e=>{
    if(e.code!=="KeyV"||e.repeat||!running)return;
    wide=!wide;resize();overview08();
  });
  title04.querySelector("p").textContent="V toggles wide view. Reload to choose a new location.";
  const sel=document.createElement("select");
  sel.style.cssText="width:84%;background:#182326;color:#f1d59c;padding:8px;border:1px solid #917248";
  for(const [key,label] of Object.entries({diner:"Tea Shop",pharmacy:"Pharmacy",bar:"Bar",bank:"Bank",books:"Bookshop",hardware:"Hardware Store",clothes:"Clothing Store",supermarket:"Supermarket",gunstore:"Gun Store",hospital:"Hospital",clinic:"Clinic",police:"Police Station",firestation:"Fire Station",office:"Offices",warehouse:"Warehouse"})){
    sel.add(new Option(label,key));
  }
  const go=document.createElement("button");
  go.textContent="Visit selected building";
  document.querySelector("#hall08").after(sel,go);
  go.onclick=()=>{
    const key=sel.value;boot04("clean");time=14;
    const list=buildings.filter(b=>b&&businessKind(b)===key);
    const rank=b=>Number(b.front==="S")+3*Number(key==="diner"&&/CAFE/.test(b.name)||key==="police"&&b.pd09==="CFPD");
    list.sort((a,b)=>rank(b)-rank(a));
    for(const b of list)for(let j=2;j<=4;j++)for(let i=0;i<b.w;i++){
      const x=(b.x+Math.floor(b.w/2)+(i%2?1:-1)*Math.ceil(i/2))*T+8,y=(b.y+b.h+j)*T+12;
      if(!boxFree(x,y)||bld[idx(Math.floor(x/T),Math.floor(y/T))]>=0)continue;
      cam.x=player.x=x;cam.y=player.y=y;player.face="up";document.querySelector("#toasts").replaceChildren();return;
    }
    toast("No accessible entrance nearby.");
  };
}
