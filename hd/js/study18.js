(()=>{
 const panel=document.querySelector("#al03"),section=panel.querySelector("section");
 const canvas=panel.querySelector("canvas"),g=canvas.getContext("2d");
 const buttons=panel.querySelectorAll("button");
 const poses=["Idle","Walk","Run","Aim"],guns=["ak47","m4","pistol","shotgun","knife","fists"],labels=["AK-47","M4","Pistol","Shotgun","Knife","Unarmed"];
 const gear=["Equipped","Light gear","Heavy gear"],rates=[1,.5,.25,0];
 let pose=2,n=0,kit=0,speed=0,phase=0,last=0,raf;
 const previous=paused;paused=()=>!panel.hidden||previous();
 panel.querySelector('h2').textContent="Movement study";
 const cap=section.querySelector('div');
 cap.innerHTML="<span>FRONT</span><span>RIGHT</span><span>BACK</span><span>LEFT</span>";
 cap.style.cssText="display:grid;grid-template-columns:repeat(4,1fr);font:12px monospace;letter-spacing:2px;color:#bbbaa4;margin:10px auto 21px;width:min(100%,145vh)";
 panel.querySelector("small").textContent="Space  pause / resume     ·     →  step     ·     F3  return     /     Preview only";
 function control(text,fn){
  const el=document.createElement('button');el.textContent=text;el.onclick=fn;buttons[2].before(el);return el
 }
 const outfit=control(gear[kit],()=>{kit=(kit+1)%3;outfit.textContent=gear[kit]});
 const rate=control("1× speed",()=>setRate((speed+1)%4));
 function setRate(k){speed=k;rate.textContent=k===3?"Paused":rates[k]+"× speed"}
 function step(){setRate(3);phase=(phase+Math.PI/12)%(2*Math.PI)}
 control("Step +",step);
 function draw(t){
  const dt=Math.min(100,t-last);last=t;
  phase=(phase+dt*rates[speed]*(pose===2?.014:.009))%(Math.PI*2);
  g.fillStyle="#10191b";g.fillRect(0,0,184,55);
  const eq=kit===0?player.equip:kit===1?{}:{head:"mil_helmet",body:"vest_heavy",back:"pack_mil"};
  const coat=COATS[eq.coat];
  const look=coat?{...player.look,jacket:coat.col,jacketD:darkHex(coat.col)}:player.look;
  for(let j=0;j<4;j++){
   const x=23+j*46,face=["down","right","up","left"][j],aim=pose===3;
   g.fillStyle="#293636";g.fillRect(x-22,1,44,53);
   g.fillStyle="#384440";g.fillRect(x-22,38,44,16);
   g.fillStyle="#4f574d";g.fillRect(x-22,38,44,1);
   for(let i=0;i<4;i++){g.fillStyle="#354141";g.fillRect(x-22,8+i*8,44,1)}
   g.fillStyle="#202928";g.fillRect(x-8,42,16,2);g.fillStyle="#111918";g.fillRect(x-6,41,12,2);
   drawHuman(g,x,41,{face,look,weapon:guns[n],phase,sprint:pose===2,moving:pose===1||pose===2,labAim:aim,wAng:FACE_ANG[face]+(aim?0:face==="left"?-.4:.4),back:eq.back,head:eq.head,body:eq.body,eyes:eq.eyes});
  }
  g.fillStyle="#c8a468";g.fillRect(0,54,Math.round(184*phase/(2*Math.PI)),1);
  raf=requestAnimationFrame(draw)
 }
 function toggle(){
  if(panel.hidden&&(!running||paused()||mapOpen))return;
  panel.hidden=!panel.hidden;
  if(panel.hidden){cancelAnimationFrame(raf);return}
  for(const k in keys)keys[k]=false;
  leftHeld=aiming=attackHeld=false;last=performance.now();draw(last)
 }
 buttons[0].onclick=()=>{pose=(pose+1)%4;buttons[0].textContent=poses[pose]};
 buttons[1].onclick=()=>{n=(n+1)%6;buttons[1].textContent=labels[n]};
 buttons[2].onclick=toggle;
 addEventListener('keydown',e=>{
  if(panel.hidden&&e.key!=="F3")return;
  e.stopImmediatePropagation();
  if(!["F3","Escape"," ","ArrowRight"].includes(e.key))return;
  e.preventDefault();if(e.repeat&&e.key!=="ArrowRight")return;
  if(e.key===" ")setRate(speed===3?0:3);else if(e.key==="ArrowRight")step();else toggle()
 },true)
})();
