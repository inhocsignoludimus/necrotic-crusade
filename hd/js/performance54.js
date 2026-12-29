// F8. Measure actual frame intervals, not the clamped simulation delta.
const perf54=(()=>{
 let panel=null,last=null,start=null,samples=[],shown=false,mode='';
 function reset(){last=start=null;samples.length=0}
 function frame(now){
  if(!shown||document.hidden)return;
  const state=mapOpen?'MAP':paused()?'MENU':'PLAY';
  if(mode!==state){mode=state;reset()}
  if(last===null){start=last=now;panel.textContent=mode+'   ·   Sampling…';return}
  if(now<=last)return;
  samples.push(now-last);last=now;
  if(now-start<1000)return;
  const fps=Math.round(1000*samples.length/(now-start));
  samples.sort((a,b)=>a-b);
  const p95=samples[Math.ceil(samples.length*.95)-1];
  panel.textContent=mode+'   ·   '+fps+' FPS   ·   P95 '+p95.toFixed(1)+' ms   ·   '+canvas.width+' × '+canvas.height;
  start=now;samples.length=0
 }
 function toggle(){
  if(!panel){
   panel=document.createElement('div');panel.id='perf54';
   panel.style.cssText='position:fixed;top:104px;right:12px;pointer-events:none;z-index:99999;background:#0c171bdf;color:#93edc2;border:1px solid #426356;border-radius:4px;padding:5px 10px;font:bold 13px monospace;white-space:pre';
   document.body.appendChild(panel)
  }
  shown=!shown;panel.hidden=!shown;reset();panel.textContent='Sampling…'
 }
 addEventListener('keydown',e=>{
  if(e.key!=='F8'||e.altKey||e.metaKey||e.ctrlKey||e.repeat||(!running&&!shown)||e.target?.isContentEditable||/INPUT|TEXTAREA/.test(e.target?.tagName))return;
  e.preventDefault();toggle()
 });
 document.addEventListener('visibilitychange',reset);
 return {frame,get enabled(){return shown},stop(){if(shown)toggle()}}
})();
