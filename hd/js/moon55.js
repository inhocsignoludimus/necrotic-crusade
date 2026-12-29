// Visual adaptation only. The original darkness() still drives AI and power.
const moon55=(()=>{
 const names=['Moonlight','Bright night','Classic'];
 let mode=0;
 try{const n=Number(localStorage.getItem('nchd.night55'));if([0,1,2].includes(n))mode=n}catch{}
 function set(n,persist=false){
  if(![0,1,2].includes(n))return;
  mode=n;
  if(persist)try{localStorage.setItem('nchd.night55',String(mode))}catch{}
 }
 addEventListener('keydown',e=>{
  if(e.key!=='F6'||e.repeat||!running||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/INPUT|TEXTAREA/.test(e.target?.tagName))return;
  e.preventDefault();set((mode+1)%3,true);toast('Night lighting · '+names[mode]+' · F6')
 });
 return {set,get mode(){return mode}}
})();
