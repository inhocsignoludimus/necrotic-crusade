(()=>{
const $=id=>document.getElementById(id), panel=$('inv-panel'),main=$('inv-main'),wear=$('inv-wear'),health=$('inv-health');
$('inv-close').textContent='Close  [Tab]';
$('inv-to-craft').textContent='Crafting  [C]';
const figure=document.createElement('section');figure.id='figure24';main.before(figure);
figure.innerHTML='<h3>Equipment</h3><div id="model24"></div>';figure.append(wear);
const vitals=$('body-vitals'),wrap=health.querySelector('.health-wrap');
wrap.prepend(vitals);
const med=wrap.querySelector('.health-side');
med.querySelector('.glabel').textContent='Treatment';
const chart=$('body-cv').parentElement;
chart.id='chart24';chart.querySelector('.hint').remove();
const inspect=document.createElement('div');inspect.id='inspect24';med.prepend(inspect);
const tip=document.createElement('div');tip.id='tip24';document.body.append(tip);
const hide=()=>tip.hidden=true;hide();
function describe(node,id,s){
 if(!id||!ITEMS[id])return;
 const item=ITEMS[id],w=WEAPONS[id],extra=[];
 if(w?.ranged)extra.push(ITEMS[w.ammo].name+' · '+countItem(w.ammo)+' rounds');
 if(s?.c!=null)extra.push('Condition '+Math.round(s.c)+'%');
 if(s?.age!=null&&PERISH[id])extra.push(freshName(s));
 if(item.wear==='back')extra.push('+'+PACK_SLOTS[id]+' slots');
 if(item.wear==='coat'&&COATS[id])extra.push('Warmth +'+COATS[id].warm+'° · Rain protection '+Math.round(COATS[id].rain*100)+'%');
 if(item.wear)extra.push(node.classList.contains('wear')?'Equipped · Click to remove':'Wearable');
 const label=item.name+(s?.qty?' ×'+s.qty:'');
 node.removeAttribute('title');node.setAttribute('aria-label',label);
 node.onpointermove=e=>{
 if(e.buttons)return hide();
 tip.innerHTML='<strong>'+label+'</strong>'+[...extra,item.desc].filter(Boolean).map(t=>'<div>'+t+'</div>').join('');
 tip.hidden=false;
 tip.style.left=Math.max(5,Math.min(e.clientX+16,innerWidth-tip.offsetWidth-10))+'px';
 tip.style.top=(e.clientY+tip.offsetHeight+24>innerHeight?e.clientY-tip.offsetHeight-10:e.clientY+16)+'px'
 };
 node.onpointerleave=hide;node.onpointerdown=hide;
 const img=node.querySelector('img');
 if(img){const opacity=img.style.opacity;img.outerHTML=item21(id);(node.querySelector('svg,img')||{style:{}}).style.opacity=opacity}
}
function model(target,medical){
 const svg=$('body19').querySelector('svg').cloneNode(true);
 svg.removeAttribute('id');svg.classList.add('human24');
 svg.querySelectorAll('path').forEach((path,i)=>{
  path.removeAttribute('id');const k=PARTS[i],value=player.limbs[k];
  path.style.fill=medical?(player.bleed[k]||value<25?'#e47561':value<65?'#dfaf65':'#96ac91'):(k==='head'?(player.look?.skin||'#ba9176'):(player.look?.jacket||'#6a5a3e'));
  if(medical){
   path.classList.toggle('focus24',bodySel===k);
   path.onclick=()=>choose(k);
   const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=PART_NAMES[k]+' · '+Math.round(value)+'%';path.append(title)
  }
 });
 target.replaceChildren(svg);
 if(!medical){
 const e=player.equip;
 const layers=[
 [true,'M14 6H26L25 13L22 15H18L15 13Z',player.look?.skin||'#ba9176'],
 [true,'M12 11Q10 -3 20 -3Q30 -3 28 11L26 6Q20 4 14 6Z',player.look?.hair||'#694e41'],
 [true,'M11 44H29V47H11Z M10 69H18V79L16 81H8L11 76Z M22 69H30L29 76L32 81H24L22 79Z','#3a2a1e'],
 [true,'M11 45H29V69H22L21 59H19L18 69H11Z',player.look?.pants||'#4a3e2e'],
 [true,'M11 36H29L31 54H9Z',player.look?.jacket||'#6a5a3e'],
 [true,'M11 36H29V39H11Z','#3a2414'],[true,'M19 36H21V39H19Z','#c8a040'],
 [e.coat,'M9 19L16 16H24L31 19L36 22L40 48L36 49L31 34L29 44H11L9 34L4 49L0 48L4 22Z',e.coat==='rain_jacket'?'#b28a4c':'#68714b'],
 [e.back,'M11 19L14 17L17 36H13Z M26 17L29 19L27 36H23Z M8 25H11V36H8Z M29 25H32V36H29Z','#594a36'],
 [e.body,'M12 18L16 16L20 21L24 16L28 18V37H12Z',WEAR[e.body]?.col||'#434d50'],
 [e.body,'M13 30H17V35H13Z M18 30H22V35H18Z M23 30H27V35H23Z M15 23H25V25H15Z','#899085'],
 [e.head,'M12 10V5Q20 -3 28 5V10Z',WEAR[e.head]?.col||'#82856a'],
 [e.eyes,'M13 9H27V12H13Z','#283533']];
 for(const [id,d,color] of layers)if(id)svg.insertAdjacentHTML('beforeend','<path d="'+d+'" fill="'+color+'"/>')
 }
}
function choose(k){bodySel=bodySel===k?null:k;renderInvPanel()}
function medical(){
 const holder=document.createElement('div');model(holder,true);
 chart.querySelector('.human24')?.remove();chart.append(holder.firstChild);
 vitals.querySelector('.partinfo')?.remove();
 vitals.insertAdjacentHTML('afterbegin','<h3>Vital signs</h3>');
 inspect.innerHTML='<h3>Body condition</h3>';
 PARTS.forEach(k=>{
 const b=document.createElement('button');b.className=(bodySel===k?'active24 ':'')+(player.bleed[k]||player.limbs[k]<25?'bad24':'');
 b.innerHTML='<span>'+PART_NAMES[k]+'</span><b>'+Math.round(player.limbs[k])+'%</b>';
 b.onclick=()=>choose(k);inspect.append(b)
 });
 inspect.insertAdjacentHTML('beforeend','<p>'+(bodySel?PART_NAMES[bodySel]+' · Armour '+Math.round(partArmor(bodySel)*100)+'%':'Select a body part to treat.')+'</p>');
 $('med-acts').querySelectorAll('img').forEach(img=>{const id=img.parentElement.dataset.med;if(id)img.outerHTML=item21(id)})
}
const previous=renderInvPanel;
renderInvPanel=function(){
 hide();previous();figure.hidden=invTab==='health';
 if(figure.hidden)return medical();
 model($('model24'),false);
 wear.querySelectorAll('.gear').forEach((el,i)=>{
 const id=player.equip[['head','eyes','coat','body','back'][i]],d=el.querySelector('.slot');
 if(id)describe(d,id);else d.textContent='+';
 el.querySelector('span').textContent=id?ITEMS[id].name:el.querySelector('span').textContent
 });
 wear.querySelector('.wallet').textContent=wallet().toLocaleString('en-US')+' silver pennies';
 for(const [row,data] of [['inv-hot',inv],['inv-bag',inv.slice(HOTBAR)],['inv-store',openStore?.store||[]],['quick20',quick20.list().map(id=>({id}))]]){
 $(row).querySelectorAll('.slot').forEach((node,i)=>describe(node,data[i]?.id,data[i]))
 }
 if(invSel){const s=slotArr(invSel.k)[invSel.i];if(s)$('inv-icon').innerHTML=item21(s.id)}
 else $('inv-info').textContent=openStore?'Double-click to transfer an item.':'Select an item for actions. Double-click to use or equip.';
};
$('quick20').addEventListener('contextmenu',()=>{hide();queueMicrotask(()=>{if(invOpen)renderInvPanel()})});
const close=closeInventory;closeInventory=function(){hide();close()};
})();
