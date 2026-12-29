// Municipal service bays. Only existing floor cells and objects are painted.
(()=>{
 const tile=drawTile,obj=drawObj,metal="#acb1a8",shadow="#192025",red="#882f22",yellow="#c09a51";
 const cache=new Map();
 function sprite(type,variant){
   const c=document.createElement("canvas"); c.width=40;c.height=96;
   const g=c.getContext("2d");g.translate(4,14);
   const p=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
   if(type==="firetruck"){
     p(1,-3,31,82,shadow);p(2,-3,28,79,red);
     for(let x of [0,28]){
       for(let y of [7,18,58]){p(x-1,y,6,9,"#14171a");p(x+1,y+1,2,7,"#343536")}
       p(x,-2,4,76,"#61241e");p(x,0,1,73,"#bc6350");
       for(let y=2;y<53;y+=12){p(x,y,4,9,"#a9a391");p(x,y+8,4,1,shadow)}
     }
     p(5,1,22,50,"#433733");
     for(let y=3;y<50;y+=5)p(7,y,18,2,"#6a6150");
     for(let x of [7,21]){p(x,0,4,55,"#212526");p(x,0,2,54,metal)}
     for(let y=1;y<52;y+=5){p(9,y,12,2,"#5a6060");p(9,y,12,1,metal)}
     p(2,52,28,25,"#a03927");p(3,54,26,2,"#d1b58e");
     p(3,63,26,10,"#142028");p(5,64,21,6,"#394951");p(5,64,10,1,"#69767b");p(15,63,2,9,shadow);
     p(5,59,22,3,shadow);p(7,59,6,2,"#b13121");p(19,59,6,2,"#8b251e");
     p(0,77,32,3,metal);p(9,74,14,4,shadow);
     for(const x of [3,24])p(x,74,5,3,"#d6c195");
     for(let i=0;i<4;i++)p(10,74+i,12,1,i%2?shadow:"#727978");
     if(variant)p(25,63,5,10,"#191615");
   }else{
     p(0,-10,16,25,shadow);p(1,-9,14,22,"#4b312d");p(1,-9,14,3,red);
     p(2,-9,12,1,"#b65942");p(2,-5,11,16,"#262a2b");
     if(!variant){
       p(4,-5,7,3,yellow);p(3,-3,10,1,"#ecd49c");p(4,0,8,10,"#51493b");
       p(4,2,8,1,yellow);p(4,7,8,2,yellow);p(7,0,1,10,shadow);
     }else{p(3,-4,10,1,metal);p(3,9,5,1,"#696456")}
     p(1,12,14,2,red);p(14,-9,1,22,"#ad5742");
   }
   return c;
 }
 drawTile=function(g,x,y,u,v){
   tile(g,x,y,u,v);
   const i=idx(x,y);
   if(window.WORLD.mapId!=="x"||buildings[bld[i]]?.t!=="firestation"||map[i]!==TL.CONC)return;
   const b=buildings[bld[i]],vertical=b.front==="S"||b.front==="N";
   const a=vertical?x-b.x:y-b.y, d=vertical?y-b.y:x-b.x;
   g.save();g.translate(u,v);if(!vertical)g.transform(0,1,1,0,0,0);
   const p=(X,Y,w,h,k)=>{g.fillStyle=k;g.fillRect(X,Y,w,h)};
   p(0,0,16,16,"#353b38a8");p(0,0,16,1,"#353635");p(0,0,1,16,"#353635");
   if(a%4===1){p(5,0,3,16,"#b59857");p(5,2+(d%3),2,2,"#655f48")}
   else if(a%4===2||a%4===0){p(6,0,3,16,"#24282935");p(11,0,1,16,"#24282935")}
   if(d===2){p(0,2,16,4,shadow);for(let j=0;j<16;j+=3)p(j,2,1,4,"#6b7067")}
   g.restore();
 };
 drawObj=function(g,o,x,y,t){
   if((o.type!=="firetruck"&&o.type!=="locker")||buildings[o.b]?.t!=="firestation"||window.WORLD.mapId!=="x")return obj(g,o,x,y,t);
   const key=o.type+!!o.searched;
   if(!cache.has(key))cache.set(key,sprite(o.type,!!o.searched));
   g.drawImage(cache.get(key),x-4,y-14);
   if(o.type==="firetruck"&&Math.floor(t/400)%2&&isPowered(o)){
     g.fillStyle="#ff4a3a";g.fillRect(x+7,y+59,6,2);g.fillRect(x+19,y+59,6,2);
   }
 };
})();
