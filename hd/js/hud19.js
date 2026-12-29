// Cedar 19. Inline 24-unit drawings. Original slots and button handlers stay attached.
(()=>{
 const $=id=>document.getElementById(id),hud=$("hud");
 
 const art={
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 bag:'M9 5V3h6v2M5 21V10Q5 5 10 5h4q5 0 5 5v11zM8 19v-6h8v6M9 9h6M3 13v6m18-6v6',
 build:'M3 5l3-3 6 3 3 3-4 4-3-3-5 1zM13 10l9 9-3 3-9-10',
 craft:'M14 7a5 5 0 0 0-6-5l3 4-4 4-4-3a5 5 0 0 0 7 6l9 9 3-3-9-9z',
 skills:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
 base:'M2 11L12 2l10 9M5 10v11h14V10M10 21v-7h4v7',
 fac:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
 menu:'M3 6h18M3 12h18M3 18h18',
 fs:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 skip:'M3 7a10 10 0 1 1 0 10M3 2v5h5M12 6v6l4 2',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13zM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 journal:'M6 2h14v20H6zM3 6h5m-5 6h5m-5 6h5M12 7h5m-5 4h5m-5 4h3',
 hunger:'M4 2v6q0 4 6 0V2M7 2v20M18 22V2q-5 4-4 12h4',
 thirst:'M12 2C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-13zM8 15q0 3 3 4',
 stamina:'M14 2L4 14h7l-1 8 10-12h-7z',
 clear:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 night:'M19 17A9 9 0 0 1 8 4a9 9 0 1 0 11 13z',
 cloudy:'M6 16a4 4 0 0 1-1-8 7 7 0 0 1 13 1 3.5 3.5 0 0 1 0 7z',
 snow:'M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3',
 knife:'M3 21l6-6m-3-2 5 5m-3-5L20 1q2 9-9 15z',
 beans:'M5 5q7-4 14 0v14q-7 4-14 0zM5 5q7 4 14 0M5 16q7 3 14 0M10 13q0-4 4-3 2 5-4 3z',
 water:'M9 2h6v4l3 4v10q0 2-2 2H8q-2 0-2-2V10l3-4zM9 6h6M6 11h12M6 17h12',
 matches:'M3 11l9-7 9 10-9 7zM6 9l9 10M11 10l5 5m0-13 5 6M19 2l3 3',
 bandage:'M2 8l6-6 14 14-6 6zM7 13l6-6m-2 10 6-6M11 11h.2M13 13h.2',
 pistol:'M2 6h20v5h-8l-1 4H9l-1 5H3l2-9H2zM9 15v-4h5M17 6V4m-12 4h1m2 0h1',
 rifle:'M2 10l6-1 2-2h8v2h4m-1-2v3m-3-1v3H9l-1 3H6v-3l-4 2zM12 12l2 5h3l-2-5M11 5h5',
 ammo:'M5 19V8l2-5 2 5v11zM14 19V8l2-5 2 5v11zM4 22h6m3 0h6M5 10h4m5 0h4',
 firstaid:'M3 6h18v15H3zM9 6V3h6v3M9 13h6m-3-3v6',
 pills:'M4 14l10-10a4 4 0 0 1 6 6L10 20a4 4 0 0 1-6-6zM9 9l6 6',
 planks:'M2 16L16 2l5 5L7 21zM6 15l8-8m-5 9 4-4',
 nails:'M3 7l5-5m-2 3 14 15M3 21l6-7m6-5 4-4m-3-2 5 5',
 lantern:'M6 20l2-13h8l2 13zM6 7h12M4 22h16M9 5a3 3 0 1 1 6 0M12 12v5',
 soda:'M6 3h12l-1 3 1 3v10l-1 2H7l-1-2V9l1-3zM7 6h10M7 17l10-7',
 fists:'M5 11V6h3V4h4v1h4v2h4v9l-4 5H9l-6-7v-3h8v3H8m0-8v4m4-5v5m4-3v4',
 vest:'M3 4l5-2 4 6 4-6 5 2-2 7v10H5V11zM12 8v13M7 14h3m4 0h3',
 cash:'M2 6h20v12H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.2M19 12h.2',
 warning:'M12 3L2 21h20zM12 10v4m0 3v.3'
 };
 art.rain=art.cloudy+'M7 19l-1 2m6-2-1 2m6-2-1 2';art.storm=art.cloudy+'M13 12l-4 6h5l-3 5';
 Object.assign(art,{
 chips:"M4 3h16l-2 9 2 9H4l2-9zM6 6h12M6 18h12M9 14l3-6 3 6z",
 splint:"M5 2h4v20H5zM15 2h4v20h-4zM3 7h18M3 16h18",
 meat_raw:"M4 19C-1 12 8 3 15 3s7 8 3 12S8 23 4 19zM17 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
 fish_raw:"M7 12Q15 2 22 12 15 22 7 12L2 7v10zM17 11h.3M13 8l-3-3",
 berries:"M11 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0m9 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-5 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0M11 7Q10 2 18 2q-1 4-7 5",
 hide:"M7 2l5 3 5-3 5 6-5 4 4 6-6 4-3-3-3 3-6-4 4-6-5-4z",
 logs:"M11 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 14L15 3q7-3 6 5L10 20M10 14l9-9",
 rod:"M3 22L18 2l3 12q1 6-5 3v-3l2 1M7 18l-3-3",
 gascan:"M5 7l4-4h8l3 4v14H4V7zM9 7h7M8 11l8 7m-8 0 8-7M3 3l3 2",
 scrap:"M3 18l3-9 6 4 4-10 5 15zM5 21h14",
 cloth:"M2 14l6-9 14 3-6 11zM3 17l13 5 5-9",
 bat:"M4 20L15 4q5-5 6 1L6 22zM3 18l4 4",
 spear:"M2 22L16 8m-4 0 10-6-6 10z",
 hardhat:"M3 16a9 9 0 1 1 18 0M2 16h20v3H2zM10 4v7m4-7v7",
 charcoal:"M3 15l4-9 8-3 6 8-4 9-9 1zM7 6l6 7 8-2M13 13l-5 8",
 codelock:"M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3M8 15v2m4-2v2m4-2v2",
 nvg:"M2 10l3-7h4l2 8m2 0 2-8h4l3 7M11 15a5 5 0 1 1-10 0 5 5 0 1 1 10 0m12 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0M10 8h4",
 batteries:"M5 5h14v17H5zM9 5V2h6v3M9 11h6m-3-3v6m-3 4h6",
 scope:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v7m0 8v7M1 12h7m8 0h7",
 shovel:"M12 14L5 21Q0 25 3 16l5-6zM10 12L19 3m-3 0h5v5z",
 pipe:"M2 18L18 2l4 4L6 22zM5 15l4 4m6-14 4 4",
 crowbar:"M3 20L17 4q5-3 4 3l-2 2M2 22l4-1",
 ring:"M19 15a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 8L7 4l2-2h6l2 2z",
 necklace:"M3 3q0 10 9 12 9-2 9-12M12 15l3 3-3 4-3-4z",
 watch:"M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M9 5V2h6v3m0 14v3H9v-3M12 8v4l3 1",
 gold:"M2 16l3-8 14-4 3 8-14 7zM5 8l5 3 9-7M10 11l-2 8",
 serum:"M4 17l10-10 4 4-10 10zM15 8l5-5m-3 0 4 4M11 6l7 7M4 21l2-2",
 geiger:"M6 4h12v18H6zM8 8h8v5H8zM12 13l2-3M10 17h4M14 4V1",
 gasmask:"M4 15V7l4-4h8l4 4v8l-5 5H9zM6 9h4v3H6zm8 0h4v3h-4zM9 17h6v5H9z",
 golf_club:"M19 2L9 19l-6-2v4h6",
 crossbow:"M4 20L21 3M5 5q13 0 14 14L8 16zM3 17l4 4",
 shotgun:"M2 12l6-3h14M2 12v4l7-4h10m-9-3v3m4-3v3",
 revolver:"M3 6h17v3h-6v3h-5l-2 7H2l3-9H3zM8 6v6m4-6v6",
 ak47:"M2 10l6-1 2-2h8v2h4m-1-2v3m-3-1v3H9l-1 3H6v-3l-4 2zM12 12q0 5 5 7l1-2-3-5"
 });
 // Necrotic Crusade: armas e equipamentos medievais
 Object.assign(art,{
 pistol:"M2 12h20M12 4q-6 8 0 16M12 4q6 8 0 16M8 12v6h3M19 9l3 3-3 3",
 rifle:"M6 2q13 10 0 20M6 2v20M3 12h19m-3-3 3 3-3 3",
 shotgun:"M6 2q13 10 0 20M6 2v20M3 12h19m-3-3 3 3-3 3",
 ak47:"M2 12h20M12 3q-7 9 0 18M12 3q7 9 0 18M7 12v7h4M19 9l3 3-3 3",
 revolver:"M2 12h20M12 4q-6 8 0 16M12 4q6 8 0 16M8 12v6h3M19 9l3 3-3 3",
 ammo:"M4 20L18 6m-5 0h5v5M8 22L22 8m-5 0h5v5M3 19l2 2m0-4 2 2",
 bat:"M3 21L13 11M13 11a4 4 0 1 1 6-6 4 4 0 1 1-6 6zM16 1v3m5 4h-3m0 5-2-2M2 19l3 3",
 pipe:"M3 21L13 11M13 11a4 4 0 1 1 6-6 4 4 0 1 1-6 6zM16 1v3m5 4h-3m0 5-2-2M2 19l3 3",
 hardhat:"M4 16a8 8 0 0 1 16 0v4H4zM12 8v12M8 14h3m2 0h3",
 lantern:"M10 22V12M8 12h4M10 12Q5 9 9 4q0 3 2 3 1-4 4-5-1 6-2 8l-3 2",
 batteries:"M10 22V9h4v13zM12 9V6M12 2q-2 2 0 4 2-2 0-4M8 22h8",
 cash:"M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 8v8M9 10l3-2 3 2",
 sword:"M3 21l3-3m-1-4 5 5M8 16L20 4V2h-2L6 14M2 19l3 3"
 });
 const aliases={meat_cooked:'meat_raw',fish_cooked:'fish_raw',gascan_e:'gascan',spiked_bat:'bat',helmet_bike:'hardhat',fire_helmet:'hardhat',mil_helmet:'hardhat',police_cap:'hardhat',rotten:'warning',repair_kit:'craft',mre:'chips',sup_pistol:'pipe',sup_rifle:'pipe',red_dot:'scope',gun_light:'lantern',prussian:'pills',labnotes:'journal',hazmat:'vest',ghillie:'vest',dbshotgun:'shotgun'};
 for(const [id,key] of Object.entries(aliases))art[id]=art[key];

 function icon(k){return '<svg class="ico19" aria-hidden="true" viewBox="0 0 24 24"><path d="'+art[k]+'"/></svg>'}
 function glyph(id){
  if(art[id])return id;
  if(/^scope_/.test(id))return "scope";
  if(/^book_/.test(id))return 'skills';
  if(/ammo|shells|bolts/.test(id))return 'ammo';
  if(/pack_/.test(id))return 'bag';
  if(/vest|plate_|jacket|coat|hoodie/.test(id))return 'vest';
  if(/dirty_water|bottle/.test(id))return 'water';
  if(/vitamins|antibiotics|iodine/.test(id))return 'pills';
  if(/revolver|smg/.test(id))return 'pistol';
  if(/machete/.test(id))return 'knife';
  if(/hatchet|axe|sledge/.test(id))return 'build';
  if(WEAPONS[id]?.ranged)return 'rifle';
  return null
 }
 const labels={map:'Map · M',bag:'Inventory · Tab',build:'Build · B',craft:'Craft · C',skills:'Skills',base:'Base',fac:'Factions',menu:'Menu · Esc',skip:'Skip 3 hours',fs:'Fullscreen · F11'};
 const nav=document.querySelector('.hudbtns');
 for(const b of nav.querySelectorAll('button')){
  const k=b.id.slice(4);if(!art[k])continue;
  b.title=labels[k];b.setAttribute('aria-label',b.title);
  b.style.setProperty('--symbol','url("data:image/svg+xml,'+encodeURIComponent(icon(k).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="black" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" '))+'")')
 }
 hud.append(nav);
 window.item21=id=>icon(glyph(id)||"build");
 const silhouette=['M13 2Q20 -2 27 2L26 11 23 15H17L14 11Z','M16 16H24L31 19 28 36 29 44H11L12 36 9 19Z','M32 19L36 22 40 48 36 49 31 34Z','M8 19L4 22 0 48 4 49 9 34Z','M21 45H29L28 76 31 81H24L21 59Z','M19 45H11L12 76 9 81H16L19 59Z'];
 hud.insertAdjacentHTML('beforeend',`
 <div id="place19">${icon('pin')}<span id="town19"></span></div>
 <div id="north19"><div class="ticks19">W <span>NW</span><b>N</b><span>NE</span>E</div><div id="objective19"></div></div>
 <div id="time19"><div><span id="sky19"></span><strong id="hour19"></strong></div><b id="date19"></b><div id="temp19"></div></div>
 <div id="life19"><button id="body19" title="Body condition" aria-label="Body condition"><svg viewBox="0 0 40 82">${silhouette.map((d,i)=>'<path id="part19'+i+'" d="'+d+'"/>').join('')}</svg></button>
 <div class="health19"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><circle id="ring19" cx="40" cy="40" r="36" pathLength="100"/></svg><strong id="hp19"></strong><small>HEALTH</small></div>
 <div id="vitals19">${['hunger','thirst','stamina'].map(k=>'<div class="'+k+'">'+icon(k)+'<span><i id="'+k+'19"></i></span></div>').join('')}</div></div>
 <div id="gear19"><div id="weapon19"></div><div id="pack19"></div></div>
 <div id="warning19" hidden></div><div id="hint19"></div>`);
 hud.append($('conds'));
 $('body19').onpointerdown=e=>{e.stopPropagation();if(running&&!paused())openInventory(null,'health')};
 const render=renderHotbar;
 renderHotbar=function(){
  const hb=$('hotbar');hb.classList.toggle('building19',!!buildMode);
  if(player && WEAPONS[player.weapon])refreshWeapon19(player);
  if(buildMode)return render();
  hb.replaceChildren();$('hint19').textContent='';
  quick20.list().forEach((id,i)=>{
   const s=id&&inv.find(v=>v&&v.id===id),b=document.createElement('div');
   const name=id?ITEMS[id].name:['Ranged','Melee'][i]||'Consumable';
   b.className='slot'+(!id?' vacant19':!s?' dry20':id===player.weapon?' eq':'');
   b.title=name;
   b.innerHTML='<span class="k">'+(i+1)%10+'</span>'+(id?icon(glyph(id)):i<2?icon(['pistol','knife'][i]):'<span>+</span>')+
   (id?'<span class="q">'+(i===0&&s?countItem(WEAPONS[id].ammo):i===1&&s?'':countItem(id))+'</span>':'')+
   (i<2&&s?'<div class="wear20" style="width:'+Math.min(100,Math.max(0,s.c??100))+'%"></div>':'');
   b.onmouseenter=()=>{$('hint19').textContent=name};
   b.onmouseleave=()=>{$('hint19').textContent=''};
   b.onpointerdown=e=>{e.stopPropagation();if(e.button===0)quick20.use(i)};
   b.oncontextmenu=e=>e.preventDefault();hb.append(b)
  })
 };
 const write=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=v};
 const html=(id,v)=>{const el=$(id);if(el._html!==v){el.innerHTML=v;el._html=v}};
 function refreshWeapon19(p){
  const wp=WEAPONS[p.weapon],slot=weaponSlot(),cond=slot?.c;
  html('weapon19',icon(glyph(p.weapon)||'fists')+'<div>'+wp.name+'<i style="width:'+Math.round(cond??100)+'%"></i></div>'+(wp.ranged?'<strong>'+countItem(wp.ammo)+' <small>SHOTS</small></strong>':''));
  html('pack19',icon('bag')+'<b>'+inv.slice(0,invCap()).filter(Boolean).length+' / '+invCap()+'</b>'+ (armorOf(p.equip)?icon('vest')+Math.round(armorOf(p.equip)*100)+'%':'')+'<span>'+wallet().toLocaleString('en-US')+' d</span>');
 }
 const update=updateHud;
 updateHud=function(dt){
  update(dt);if(hudT!==0||!player)return;
  const p=player,ratio=Math.max(0,Math.min(1,p.health/p.maxHealth));
  write("hp19",Math.ceil(p.health));$('ring19').style.strokeDasharray=(100*ratio)+' 100';
  $('life19').classList.toggle('urgent',ratio<.3);
  PARTS.forEach((k,i)=>$('part19'+i).style.fill=p.bleed[k]||p.limbs[k]<25?'#ef6857':p.limbs[k]<65?'#ebae54':'#baca93');
  for(const k of ['hunger','thirst','stamina']){
   const r=p[k]/(k==='stamina'?p.maxStamina:100);
   $(k+'19').style.width=Math.min(100,Math.max(0,r*100))+'%';
   $(k+'19').parentElement.parentElement.classList.toggle('low19',r<.2)
  }
  write('town19',$('clock-place').textContent);
  write('hour19',$('clock-time').textContent);
  const w=weather.kind;
  html('sky19',icon(w==='clear'&&(time>=20||time<6)?'night':art[w]?w:'cloudy'));
  write('date19','Day '+day+'  ·  '+w);
  write('temp19',temperature()+'°C   /   '+Math.round(p.wet||0)+'% wet');
  const mark=markers.find(m=>m.ncCamp)||markers.find(m=>m.cedar12)||markers.find(m=>m.mission);
  write('objective19',mark?mark.label+(mark.semSeta?'':'   ·   '+Math.round(Math.hypot(mark.x-p.x,mark.y-p.y)/T)+' tiles'):$('parish-info')?.textContent||'');
  refreshWeapon19(p);
  const bleed=PARTS.find(k=>p.bleed[k]),idx=hasItem('bandage')?quick20.list().indexOf('bandage'):-1;
  const warning=$('warning19');warning.hidden=!bleed||buildMode;
  if(bleed)html('warning19',icon('thirst')+'Bleeding · '+PART_NAMES[bleed]+(idx>=0?' <kbd>'+((idx+1)%10)+'</kbd> Bandage':' <kbd>H</kbd> Health'));
 };
})();
