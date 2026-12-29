"use strict";
// Grid traversal follows the same closed-door and window rules as sight.
// Ray distances are in world pixels. Only the mask corners are projected.
function reach36(x,y,dx,dy,r){
 let a=Math.floor(x/T),b=Math.floor(y/T);
 const sx=dx>0?1:-1,sy=dy>0?1:-1;
 const ux=dx?T/Math.abs(dx):Infinity,uy=dy?T/Math.abs(dy):Infinity;
 let X=dx?((a+(dx>0?1:0))*T-x)/dx:Infinity;
 let Y=dy?((b+(dy>0?1:0))*T-y)/dy:Infinity;
 while(Math.min(X,Y)<r){
  const d=Math.min(X,Y);
  if(Math.abs(X-Y)<1e-7){
   if(blocksSight(a+sx,b)||blocksSight(a,b+sy))return d;
   a+=sx;b+=sy;X+=ux;Y+=uy;
  }else if(X<Y){a+=sx;X+=ux}else{b+=sy;Y+=uy}
  if(blocksSight(a,b))return d;
 }
 return r;
}
function mask36(L,cx,cy){
 const beam=Number.isFinite(L.angle),half=beam?.435:Math.PI;
 const n=beam?60:96, x=L.x+cx,y=L.y+cy+(L.lift||0);
 if(blocksSight(Math.floor(x/T),Math.floor(y/T)))return null;
 const path=new Path2D();
 if(beam)path.moveTo(L.x,L.y);
 for(let j=0;j<=n;j++){
  const a=(beam?L.angle:0)+half*(2*j/n-1),dx=Math.cos(a),dy=Math.sin(a);
  const d=reach36(x,y,dx,dy,L.r);
  const u=L.x+dx*d,v=L.y+dy*d;
  if(j===0&&!beam)path.moveTo(u,v);else path.lineTo(u,v);
 }
 path.closePath();return path;
}
function night36(g,lights,cx,cy,dk){
 const bw=lcv.width,bh=lcv.height;
 lctx.globalCompositeOperation="source-over";
 lctx.clearRect(0,0,bw,bh);
 const mode=typeof moon55==='undefined'?2:moon55.mode;
 const classic=mode===2||dk<.15&&typeof nvgActive==='function'&&nvgActive();
 const tint=classic?(TDA?"7,10,17":"6,12,25"):(TDA?"21,33,54":"24,43,73");
 const alpha=classic?dk:dk*(mode===1?.24:.43);
 lctx.fillStyle="rgba("+tint+","+alpha+")";
 lctx.fillRect(0,0,bw,bh);
 lctx.globalCompositeOperation="destination-out";
 const visible=[];
 for(const l of lights){
  const {x,y,r,a}=l;
  if(!(r>0)||x<-r||x>bw+r||y<-r||y>bh+r)continue;
  const path=mask36(l,cx,cy);
  if(!path)continue;
  const beam=Number.isFinite(l.angle);
  const grad=lctx.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,"rgba(0,0,0,"+a+")");
  grad.addColorStop(beam?.67:.52,"rgba(0,0,0,"+a*(beam?.84:.62)+")");
  grad.addColorStop(1,"rgba(0,0,0,0)");
  lctx.fillStyle=grad;lctx.fill(path);
  if(l.warm)visible.push([l,path,beam]);
 }
 g.drawImage(lcv,0,0);
 g.save();g.globalCompositeOperation="lighter";
 for(const [l,path,beam] of visible){
  const {x,y,r}=l,color=beam?"165,220,245":"255,151,70";
  const grad=g.createRadialGradient(x,y,0,x,y,r*(beam?1:.82));
  grad.addColorStop(0,"rgba("+color+","+(l.warm*dk)+")");
  grad.addColorStop(1,"rgba("+color+",0)");
  g.fillStyle=grad;g.fill(path);
 }
 g.restore();
}
// Fixed floor shading is baked into existing chunks, not drawn every frame.
(()=>{
 const tile=drawTile,floor=new Set([TL.LINO,TL.WOOD,TL.KTILE,TL.CARPET,TL.CONC]);
 drawTile=function(g,x,y,u,v){
  tile(g,x,y,u,v);
  if(!inB(x,y)||!floor.has(tileAt(x,y)))return;
  const i=idx(x,y),b=buildings[bld[i]];
  if(!b||doors.has(i))return;
  const north=tileAt(x,y-1),west=tileAt(x-1,y);
  const rect=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+d,w,h)};
  if(north===TL.WALL){rect(0,0,T,5,"#090f191e");rect(0,0,T,2,"#080d1735")}
  if(west===TL.WALL){rect(0,0,3,T,"#070d1729");rect(0,0,1,T,"#070d1725")}
  if(north!==TL.WINDOW||objGrid[i]||b.t==="church")return;
  // Dust and wear under the sill. Never a powered or emissive source.
  rect(1,0,14,2,"#201d163b");
  const r=th(x,y,362);
  if(!TDA||r<.28){
   rect(3,2,9,1,"#bbaf8729");rect(6,3,7,1,"#bbaf871d");return;
  }
  for(let j=0;j<6;j++){
   const a=1+Math.floor(th(x+j,y,363)*12),d=2+Math.floor(th(x,y+j,364)*10);
   rect(a,d,2,2,"#11171b75");rect(a,d,1,1,"#afc4be8c");
  }
  if(r>.64)for(let j=0;j<4;j++)rect(3+j*2,5+j*2,2,3,"#47352350");
 };
})();
