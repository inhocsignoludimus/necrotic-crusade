(()=>{
document.title=NC_TITLE.doc;
if(lab06)return;
const $=id=>document.getElementById(id);
const root=document.createElement('div');root.id='front26';
title04.style.display='none';
document.body.append(root);
root.innerHTML='<canvas width="800" height="450"></canvas><article></article>';
const g=root.firstChild.getContext('2d'),panel=root.lastChild;
function landscape(){
 const rand=mulberry32(2631),r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)},line=(x,y,a,b,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()};
 const sky=g.createLinearGradient(0,0,0,290);
 ['#26353e','#646969','#b29476','#e1b277'].forEach((c,i)=>sky.addColorStop(i/3,c));r(0,0,800,450,sky);
 const glow=g.createRadialGradient(555,171,3,555,171,155);glow.addColorStop(0,'#fff2b5ba');glow.addColorStop(1,'#ffd38600');r(0,0,800,300,glow);
 g.fillStyle='#ffebbb';g.beginPath();g.arc(555,171,19,0,7);g.fill();
 for(let i=0;i<310;i++)r(rand()*820-80,rand()*202,10+rand()*139,rand()*4,i%3?'#302c3212':'#fff0b710');
 function pine(x,y,h,c){r(x,y-h,2,h,c);for(let j=0;j<h*.85;j+=2){const w=j*(.12+rand()*.1);r(x-w,y-h+j,2*w+1,4,c)}}
 for(let k=0;k<3;k++)for(let x=0;x<800;x++){
 const y=218+k*23-20*Math.sin(x/78+k)-7*Math.sin(x/24+k)-rand()*3,c=['#766861','#5a5550','#393f3c'][k];r(x,y,1,160,c);if(rand()<.24)pine(x,y+5,rand()*(11+k*7),c)
 }
 // Aldeia: casas de telhado em ponta
 for(let x=330;x<760;x+=20+rand()*14){
 const h=12+rand()*14,w=18+rand()*8,y=279-h;r(x,y,w,h,'#343937');
 for(let k=0;k<w/2+3;k++)r(x-3+k,y-k*.8,w+6-2*k,1.6,'#2a2f2d');
 if(rand()<.35)r(x+w/2-2,y+h-8,4,5,'#b07a38')
 }
 // Castelo no morro, à esquerda da igreja
 for(let x=390;x<570;x++){const y=262-34*Math.exp(-(((x-478)/48)**2));r(x,y,1,40,'#2c3331')}
 r(446,196,64,36,'#2a302e');for(let x=446;x<510;x+=8)r(x,191,5,6,'#2a302e');
 for(const tx of [436,502]){r(tx,176,16,58,'#262c2b');for(let k=0;k<16;k+=5)r(tx+k,171,3,6,'#262c2b')}
 r(469,168,18,30,'#262c2b');for(let k=0;k<18;k+=5)r(469+k,163,3,6,'#262c2b');r(476,206,4,6,'#c98a3c');r(441,190,3,4,'#c98a3c');
 // Church above the unlit town
 for(let i=0;i<44;i++)r(614-i*.27,161+i,1+i*.54,2,'#282e2c');
 r(603,205,24,54,'#303534');r(613,148,2,16,'#282e2c');r(608,153,12,2,'#282e2c');
 for(let i=0;i<3;i++)r(607+6*i,211,3,10,'#171f20');
 for(let j=0;j<20;j++)r(632-j*2,224+j,4*j,2,'#272d2e');
 r(604,241,66,43,'#303533');
 for(let i=0;i<270;i++)pine(rand()*800,289,rand()*30+7,'#222c2a');
 r(0,286,800,170,'#222721');
 for(let j=0;j<160;j++){
 const x=510-j*.28,w=20+j*1.84;
 r(x-w,286+j,2*w,1,j<26?'#5a4b38':'#3e3528');
 for(let i=0;i<13;i++)r(x-w+rand()*w*2,286+j,rand()*w*.14,1,i%2?'#151d2155':'#ccaa8130');
 for(let i of [-1,1])r(x+i*w,286+j,1+j*.05,1,'#4a5a33')
 }
 for(let i=0;i<2300;i++){const x=rand()*800,y=rand()*165;if(Math.abs(x-510+y*.28)>23+y*1.94)r(x,y+284,rand()*6,2+rand()*6,i%2?'#444632':'#151e1b')}
 for(let i=0;i<68;i++)pine(i%2?rand()*321:745+rand()*65,320+rand()*90,rand()*250+70,'#101c1d');
 // (sem postes nem carro: estrada de terra medieval)
 for(let i=0;i<49000;i++)r(rand()*800,rand()*450,1,1,i%2?'#fff2d610':'#16121418')
}
// Use the old illustration only if the HD file is missing.
const sky33=new Image();const calma={stop(){},sync(){}};let night=calma;
sky33.onerror=landscape;sky33.onload=()=>{
 const c=root.firstChild;c.width=sky33.naturalWidth;c.height=sky33.naturalHeight;
 g.drawImage(sky33,0,0);c.classList.add("night33");
};
g.fillStyle="#d6c49e";g.fillRect(0,0,800,450);sky33.src="assets/gravura/titulo.webp";
const CENAS33={tda:["marcha","capela","febre","queda","casinha"],clean:["volta","seca","bando","so"]},gravuras={};
function gravura33(n){if(!gravuras[n]){gravuras[n]=new Image();gravuras[n].src="assets/gravura/"+n+".webp"}return gravuras[n]}
function prologue33(done,chapter=mode,replay=false,pt=OPTS.captions32==="pt"){
 night.stop();
 const dead=chapter==="tda";
 const NS=NC_STORY[dead?'tda':'clean'],source=NS.en.map((t,j)=>({art:CENAS33[dead?'tda':'clean'][j],text:t}));
 const translation=NS.pt;
 const slides=source.map((s,j)=>({art:s.art,text:pt?translation[j]:s.text}));
 slides.forEach(s=>gravura33(s.art));
 let i=0,timer,finished=false,chars=0;
 root.classList.add("reading33");
 panel.className="story33";
 panel.innerHTML='<canvas width="1302" height="620"></canvas><section><small></small><p></p><div><button id="skip33">Skip prologue</button><button id="prev33">Back</button><button id="next33">Next</button></div></section>';
 const cv=panel.firstChild,ink=cv.getContext("2d"),text=panel.querySelector("p");
 text.lang=pt?"pt-BR":"en";
 $("skip33").textContent=replay?(pt?"Sair":"Exit"):(pt?"Pular prólogo":"Skip prologue");
 $("prev33").textContent=pt?"Voltar":"Back";
 let reveal;
 function paint(){
  if(finished)return;
  const im=gravura33(slides[i].art);
  if(!im.complete){im.onload=paint;return}
  if(im.naturalWidth)ink.drawImage(im,0,0,1302,620);
  reveal?.cancel();
  if(!OPTS.still34&&!matchMedia("(prefers-reduced-motion: reduce)").matches && cv.animate){
   reveal=cv.animate([{opacity:.08},{opacity:1}],{duration:720,easing:"ease-out"});
  }
 }
 function show(){
  clearInterval(timer);chars=0;paint();
  panel.querySelector("small").textContent=(dead?NC_SCEN.tda:NC_SCEN.clean).toUpperCase()+"   /   0"+(i+1)+"   —   0"+slides.length;
  $("prev33").disabled=!i;
  $("next33").textContent=i===slides.length-1?(replay?(pt?"Fim":"Finish"):(pt?"Iniciar":"Begin")):(pt?"Avançar":"Next");
  const line=slides[i].text;
  text.textContent="";
  if(OPTS.still34||matchMedia("(prefers-reduced-motion: reduce)").matches){chars=line.length;text.textContent=line;return}
  timer=setInterval(()=>{text.textContent=line.slice(0,++chars);if(chars>=line.length)clearInterval(timer)},28);
 }
 function finish(){
  if(finished)return;
  finished=true;clearInterval(timer);window.removeEventListener("keydown",key,true);
  $("skip33").disabled=$("prev33").disabled=$("next33").disabled=true;
  if(replay){root.classList.remove("reading33");done();return}
  $("next33").textContent=pt?"Carregando…":"Loading…";setTimeout(done,70);
 }
 function advance(){
  if(finished)return;
  const line=slides[i].text;
  if(chars<line.length){clearInterval(timer);chars=line.length;text.textContent=line;return}
  if(i===slides.length-1)return finish();
  i++;show();
 }
 function back(){if(i&&!finished){i--;show()}}
 function key(e){
  if(!["Enter"," ","ArrowRight","ArrowLeft","Escape"].includes(e.key))return;
  if(e.target.tagName==="BUTTON"&&["Enter"," "].includes(e.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)(e.key==="Escape"?finish:e.key==="ArrowLeft"?back:advance)();
 }
 window.addEventListener("keydown",key,true);
 $("skip33").onclick=finish;$("prev33").onclick=back;$("next33").onclick=advance;
 cv.onclick=advance;text.onclick=advance;show();
}

const enter=enterGame;
enterGame=function(...a){night.stop();enter(...a);root.remove();title04.remove()};
let mode='tda',name='Tomás',town='Elmstead',slot=defaultNewSlot(),jobs=['police'],diff='casual',look={...randomLook('m'),style:'short',jacket:'#bc833f',jacketD:'#785229',beard:true};
const options=(values,current)=>values.map(v=>'<option '+(v===current?'selected':'')+'>'+v+'</option>').join('');
const btn=(label,id)=>'<button id="'+id+'">'+label+'</button>';
function home(){
 heir=null;
 panel.className='home26';
 panel.innerHTML='<small>IN HOC SIGNO LUDIMUS</small><h1>'+NC_TITLE.name+'</h1><h4>'+NC_TITLE.sub+'</h4><nav>'+btn('Continue','resume26')+btn('New game','new26')+btn('Saved games','saves26')+btn('Prologues','stories35')+btn('Settings','options26')+'</nav><footer>'+NC_TITLE.build+'　 /　 '+btn('Test tour','tour26')+'</footer>';
 const save=newestSave();
 $('resume26').disabled=!save;
 if(save)$('resume26').textContent='Continue　·　Day '+save.day;
 $('resume26').onclick=()=>{SFX.init();newestSave();loadSlot(lastPickedSlot)};
 $('new26').onclick=()=>{slot=defaultNewSlot();create()};
 $('saves26').onclick=()=>openSlots('load');
 $('stories35').onclick=()=>archive35();
 $('options26').onclick=settings;$('tour26').onclick=()=>visitButton.click()
}
function archive35(pt=OPTS.captions32==="pt",focus="clean"){
 panel.className="box26 archive35";
 panel.innerHTML='<header>Prologues'+btn(pt?"Voltar":"Back","back35")+'</header><div class="chapters35"><button id="clean35"><b>'+NC_SCEN.clean+'</b><span>'+(pt?"Dia 4 · 4 cenas":"Day 4 · 4 scenes")+'</span></button><button id="tda35"><b>'+NC_SCEN.tda+'</b><span>'+(pt?"Dia 9 · 5 cenas":"Day 9 · 5 scenes")+'</span></button></div><label>'+(pt?"Idioma":"Language")+'<select id="lang35"><option value="en">English</option><option value="pt">Português (BR)</option></select></label><p>'+(pt?"Rever o prólogo não altera sua partida.":"Replay without changing your saved game.")+'</p>';
 $('lang35').value=pt?"pt":"en";
 $('lang35').onchange=e=>archive35(e.target.value==="pt",focus);
 panel.onkeydown=e=>{if(e.key==="Escape"&&e.target.tagName!=="SELECT")$('back35').click()};
 $('back35').onclick=()=>{panel.onkeydown=null;home();$('stories35').focus()};
 for(const chapter of ["clean","tda"]){
  $(chapter+"35").onclick=()=>{
   panel.onkeydown=null;SFX.init();
   prologue33(()=>archive35(pt,chapter),chapter,true,pt);
  }
 }
 $(focus+"35").focus();
}
function settings(){
 panel.className='box26 settings26';
 panel.innerHTML='<header>Settings'+btn('Back','back26')+'</header><small>DISPLAY & GAMEPLAY</small>'+[['shake','Screen shake'],['blood','Blood effects'],['tips','Survival tips'],['low26','Reduce weather particles'],['still34','Reduce menu motion']].map(([id,text])=>'<label>'+text+'<input type="checkbox" data-opt="'+id+'" '+(OPTS[id]?'checked':'')+'></label>').join('')+btn('Toggle fullscreen','full26')+'<small>AUDIO</small><label>Master volume <output>'+OPTS.vol+'%</output></label><input id="volume26" type="range" min="0" max="100" value="'+OPTS.vol+'">';
 panel.insertAdjacentHTML('beforeend','<label>Music <span id="scoreLabel27">'+(OPTS.score27??60)+'%</span></label><input type="range" id="score27" value="'+(OPTS.score27??60)+'"><p>Local audio files · '+Object.keys(window.bank27||{}).length+' / 134</p>');
 panel.insertAdjacentHTML('beforeend','<div style="display:flex;align-items:center;gap:8px"><select aria-label="Sound check" style="background:#202523;color:#eee;padding:7px;flex:1;min-width:0" id="cue29"></select>'+btn('Play','play29')+'</div>');
 for(const key of Object.keys(window.bank27||{}).slice(16)){
   const label=key.replace(/^gun_/,'Shot · ').replace(/^load_/,'Reload · ').replace(/_sup$/,' · Suppressed').replaceAll('_',' ');
   $('cue29').add(new Option(label.toUpperCase(),key));
 }
 const menu31=$('cue29');
 menu31.value="beto_offer";
 panel.insertAdjacentHTML('beforeend','<label>Voices <span id="voicesValue31">'+(OPTS.voice31??85)+'%</span></label><input type="range" id="voices31" value="'+(OPTS.voice31??85)+'">');
 panel.insertAdjacentHTML('beforeend','<label>Subtitles<select id="language32"><option value="en">English</option><option value="pt">Português (BR)</option><option value="off">Off</option></select></label><div id="preview32" role="status"></div>');
 $('language32').value=OPTS.captions32??"en";
 $('language32').onchange=e=>{OPTS.captions32=e.target.value;saveOpts();window.captions32.refresh()};
 $('voices31').oninput=e=>{OPTS.voice31=+e.target.value;SFX.voiceLevel32();$('voicesValue31').textContent=OPTS.voice31+'%';saveOpts()};
 $('play29').onclick=()=>{SFX.init();const k=$('cue29').value;SFX.stop31();if(/^(beto_|alex_|marcelo_|radio_|help$|merchant$|loner$|survivor$)/.test(k))return SFX.say31(k);SFX.cue29(k,undefined,undefined,24,k.endsWith('_sup')?.14:.45)};
 $('score27').oninput=e=>{OPTS.score27=+e.target.value;$('scoreLabel27').textContent=OPTS.score27+'%';saveOpts()};
 $('cue29').parentNode.remove();panel.querySelector('#score27+p')?.remove();   // teste de som era ferramenta de oficina
 $('back26').onclick=()=>{SFX.stop31();home()};$('full26').onclick=toggleFullscreen;
 panel.querySelectorAll('[data-opt]').forEach(c=>c.onchange=()=>{OPTS[c.dataset.opt]=c.checked;night.sync();saveOpts()});
 $('volume26').oninput=e=>{SFX.setVol(+e.target.value);panel.querySelector('output').textContent=OPTS.vol+'%';saveOpts()}
}
function create(){
 panel.className='box26 create26';
 panel.innerHTML='<header>New game　 /　 '+NC_SCEN.tda+''+btn('Back','back26')+'</header><main><section><small>01　 /　 CRUSADER</small><input id="name26" maxlength="20" aria-label="Name"><canvas id="look26" width="128" height="44"></canvas><div class="pair26"><select aria-label="Sex" id="sex26"><option value="m">Male</option><option value="f">Female</option></select>'+btn('Randomize','random26')+'</div><label>Hair<select id="style26">'+options(['short','buzz','bald','long','ponytail','braid'],look.style)+'</select></label><label>Beard<input type="checkbox" id="beard26"></label><div id="colors26"></div></section><section><small>02　 /　 SCENARIO</small><div class="pair26">'+btn(NC_SCEN.clean,'orig26')+btn(NC_SCEN.tda,'dead26')+'</div><p id="story26"></p><label>Town<select id="town26">'+options(mode==='tda'?WARDS59:TOWNS59,town)+'</select></label><label>Difficulty<select id="diff26">'+options(Object.keys(DIFFS),diff)+'</select></label><p id="desc26"></p><label>Save slot<select id="slot26">'+options(Array.from({length:SLOT_N},(_,i)=>i+1),slot+1)+'</select></label><p id="note26"></p></section><section><small>03　 /　 ORIGINS　 ·　 1–2</small><div id="jobs26"></div><p id="job26"></p></section></main><footer>Choose up to two origins.'+btn('Take up the cross','begin26')+'</footer>';
 $('name26').value=name;$('name26').oninput=e=>name=e.target.value;
 $('back26').onclick=home;$('sex26').value=look.sex;$('beard26').checked=look.beard;
 $('sex26').onchange=e=>{look=randomLook(e.target.value);create()};
 $('random26').onclick=()=>{look=randomLook(look.sex);create()};
 $('beard26').onchange=e=>{look.beard=e.target.checked;preview()};
 $('style26').onchange=e=>{look.style=e.target.value;preview()};
 for(const [k,label,colors] of [['skin','Skin',SKINS],['hair','Hair',HAIRS],['jacket','Coat',[...TOPS_M,'#bc833f']],['pants','Pants',PANTS]]){
 const l=document.createElement('label');l.textContent=label;
 for(const col of new Set([...colors,look[k]])){const b=document.createElement('button');b.style.background=col;b.title=label+' '+col;b.className='swatch26';b.classList.toggle('on',col===look[k]);b.onclick=()=>{look[k]=col;if(k==='jacket')look.jacketD=darkHex(col);l.querySelectorAll('button').forEach(a=>a.classList.toggle('on',a===b));preview()};l.append(b)}
 $('colors26').append(l)
 }
 function preview(){const c=$('look26').getContext('2d');c.clearRect(0,0,128,44);['down','right','up','left'].forEach((face,k)=>drawHuman(c,16+k*32,37,{face,look,weapon:'fists',phase:0,moving:false,wAng:0}))}
 preview();
 function sync(){
 $('orig26').classList.toggle('on',mode==='clean');$('dead26').classList.toggle('on',mode==='tda');
 $('story26').textContent=mode==='tda'?'DAY 9   /   You wake at the Aldeia do Lago. The dead are walking.':'DAY 4   /   War, drought and hunger. Bandits hold the roads. You start alone in a small village.';
 $('desc26').textContent=DIFFS[diff].desc;
 $('note26').textContent=slotInfo(slot)?'Overwrite · '+slotLabel(slotInfo(slot))[0]:'Empty slot';
 $('begin26').disabled=!jobs.length;
 $('jobs26').replaceChildren();
 for(const [id,j] of Object.entries(PROFESSIONS)){
 if(j.soon)continue;const b=document.createElement('button');b.textContent=j.name;b.classList.toggle('on',jobs.includes(id));
 b.onfocus=b.onmouseenter=()=>$('job26').textContent=j.desc;
 b.onclick=()=>{if(jobs.includes(id))jobs=jobs.filter(v=>v!==id);else if(jobs.length<2)jobs.push(id);else{$('job26').textContent='Remove one profession before choosing another.';return}sync()};$('jobs26').append(b)
 }
 $('job26').textContent=jobs.length?PROFESSIONS[jobs.at(-1)].desc:'Select an origin.'
 }
 const era=m=>{if(m===mode)return;mode=m;const L=m==='tda'?WARDS59:TOWNS59;town=L[0];$('town26').innerHTML=options(L,town);sync()};
 $('orig26').onclick=()=>era('clean');$('dead26').onclick=()=>era('tda');
 $('town26').onchange=e=>town=e.target.value;$('diff26').onchange=e=>{diff=e.target.value;sync()};$('slot26').onchange=e=>{slot=+e.target.value-1;sync()};
 sync();
 if(heir){
  const m=heir.s.dead60,h=heir.s;
  panel.querySelector('header').firstChild.textContent='New survivor　 /　 Same world';
  for(const id of ['orig26','desc26','note26'])$(id).style.display='none';$('dead26').style.display='none';
  $('diff26').parentNode.style.display=$('slot26').parentNode.style.display='none';
  $('name26').placeholder='Name';
  $('story26').textContent='DAY '+h.day+'   /   '+m.nome+' '+(/^(killed|taken)/.test(m.causa)?'was ':'')+m.causa+' on day '+m.ate+'. The island remembers.';
  panel.querySelector('main section:nth-child(2) small').textContent='02　 /　 THE SAME ISLAND';
  const P=heir.familia,L=P?[]:familia61.quem(h);
  if(P){
   const f=h.fam61.filhos[P.i];
   panel.querySelector('header').firstChild.textContent=P.nome+'　 /　 '+(P.anos?P.anos+' years later':'The same day');
   $('story26').textContent='You are '+m.nome+"'s "+(f.sexo==='f'?'daughter':'son')+'. The island kept going, and so did you. What did you become?';
   $('town26').parentNode.style.display='none';
  }
  for(const o of L){const b=document.createElement('button');b.textContent=o.texto;b.className='fam26';b.onclick=()=>familia26(heir.slot,h,o);$('story26').after(b)}
 }
 $('begin26').onclick=()=>{
 if(heir){$('begin26').disabled=true;$('begin26').textContent='Preparing island…';
  if(heir.familia){const n=heir.slot,p=heir.familia,o={nome:name.trim()||p.nome,look:{...look},jobs:jobs.slice()};setTimeout(()=>familia61.seguir(n,p,o),60);return}
  const n=heir.slot,o={nome:name.trim()||'Survivor',look:{...look},jobs:jobs.slice(),cidade:town};setTimeout(()=>legado60.entrar(n,o),60);return}
 if(slotInfo(slot)&&!confirm('Replace slot '+(slot+1)+' — '+slotLabel(slotInfo(slot))[0]+'?'))return;
 NEW_SLOT=slot;chosenLook={...look};chosenSex=look.sex;selectedProfessions=jobs.slice();chosenDiff=diff;
 $('char-name').value=name.trim()||'Survivor';$('origem05').value=town;
 $('begin26').disabled=true;$('begin26').textContent='Preparing island…';prologue33(()=>boot04(mode))
 }
}
// Esc volta de Settings e New game; na lista de saves, fecha a lista
addEventListener("keydown",e=>{
 if(e.key!=="Escape"||running||!root.isConnected||popup59()||e.target?.tagName==="SELECT")return;
 const b=$("back26");if(b){e.preventDefault();b.click();$("new26")?.focus()}
},true);
// pedido vindo da tela de morte: mundo novo ou o mesmo mundo com outro sobrevivente
let heir=null;
// cônjuge e filho adulto entram direto; o filho que ainda ia crescer escolhe o que virou
function familia26(n,s,o){
 if(o.tipo==='npc'){const b=[...root.querySelectorAll('.fam26')];b.forEach(v=>v.disabled=true);setTimeout(()=>familia61.seguir(n,o),60);return}
 front60(n,s);heir.familia=o;const f=s.fam61.filhos[o.i];name=f.nome;look={...randomLook(f.sexo),...f.look};create()
}
window.front60=(n,s)=>{heir={slot:n,s};mode=s.tda?'tda':'clean';name='';look=randomLook('m');jobs=[];slot=n;diff=s.life?.diff||diff;town=(mode==='tda'?WARDS59:TOWNS59)[0];create()};
home();
{let p=null;try{p=JSON.parse(alStorage.getItem('afterlight_next60'));alStorage.removeItem('afterlight_next60')}catch(e){}
 if(p?.acao==='novo'){slot=defaultNewSlot();create()}
 else if(p?.acao==='herdeiro'){const s=readSlot(p.slot);if(s?.dead60){if(p.familia)familia26(p.slot,s,p.familia);else front60(p.slot,s)}}}
})();
