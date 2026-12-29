"use strict";
function night34(root){
 const layer=document.createElement("canvas");
 layer.width=836;layer.height=470;layer.className="sky34";layer.setAttribute("aria-hidden","true");
 root.insertBefore(layer,root.lastChild);
 const g=layer.getContext("2d"),motion=matchMedia("(prefers-reduced-motion: reduce)");
 const stars=[];
 let seed=334;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let n=0;n<110;n++)stars.push([354+rand()*475,rand()*154,rand()*6.28,.55+rand()*1.6]);
 // Paint light only on the sky side of the mountain ridge and utility poles.
 g.beginPath();
 for(const [x,y] of [[364,0],[836,0],[836,55],[760,79],[746,135],[682,173],[600,188],[520,187],[460,170],[361,158],[348,96]])g.lineTo(x,y);
 g.closePath();g.clip();
 const ray=document.createElement("canvas");ray.width=4;ray.height=128;
 const pen=ray.getContext("2d"),ramp=pen.createLinearGradient(0,0,0,128);
 for(const [y,c] of [[0,"#c364ff00"],[.25,"#ba70ff38"],[.65,"#37ffc580"],[.91,"#75ffdba8"],[.985,"#afffe889"],[1,"#6cffcd00"]])ramp.addColorStop(y,c);
 pen.fillStyle=ramp;pen.fillRect(0,0,4,128);
 function paint(t){
  g.clearRect(0,0,836,215);
  for(let x=348;x<836;x+=3){
   const u=x-521,phase=u*.046-t*.68;
   const edge=111-43*Math.sin(u*.012+t*.16)+15*Math.sin(phase*.39+t*.42)+6*Math.sin(phase*.73);
   const folds=.5+.5*Math.cos(phase+1.9*Math.sin(u*.027+t*.38));
   const height=72+folds*38+9*Math.sin(x*3.3+t*.52);
   const mask=Math.min(1,(x-348)/60,(836-x)/35);
   g.globalAlpha=mask*(.10+.34*folds)*(.79+.2*Math.sin(x*.68+t*.75));
   g.drawImage(ray,x,edge-height,3.3,height);
  }
  g.fillStyle="#d0faff";
  for(const [x,y,p,s] of stars){
   const glow=(.5+.5*Math.sin(t*s+p))**4;
   g.globalAlpha=.12+.84*glow;g.fillRect(x,y,1.2,1.2);
   if(glow>.84){g.globalAlpha=(glow-.84)*2;g.fillRect(x-1.5,y,4,1);g.fillRect(x,y-1.5,1,4)}
  }
  g.globalAlpha=1;
 }
 let handle=0,last=-1,time=0,closed=false;
 function frame(ms){
  if(last<0||ms-last>=65){
   if(last>=0)time+=Math.min(100,ms-last)*.001;
   last=ms;paint(time);
  }
  handle=requestAnimationFrame(frame);
 }
 function sync(){
  cancelAnimationFrame(handle);last=-1;
  const reduce=motion.matches||!!OPTS.still34;
  root.classList.toggle("still34",reduce);
  layer.hidden=closed||document.hidden||reduce;
  if(!layer.hidden)handle=requestAnimationFrame(frame);
 }
 function stop(){
  closed=true;cancelAnimationFrame(handle);layer.remove();
  document.removeEventListener("visibilitychange",sync);
  motion.removeEventListener("change",sync);
 }
 document.addEventListener("visibilitychange",sync);motion.addEventListener("change",sync);
 sync();return {sync,stop};
}
