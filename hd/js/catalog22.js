(()=>{
// Draw once per blueprint. All textures are local and deterministic.
function sprite(id){
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d'),black='#181c1c',gold='#d2a460',iron='#657073',edge='#b2b4a4',oak='#885c3c',dark='#463529';
 function r(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function block(x,y,w,h,col,hi=edge){
 r(x,y,w,h,black);r(x+1,y+1,w-2,h-3,col);r(x+1,y+1,w-2,1,hi);r(x+1,y+h-5,w-2,3,'#0004')
 }
 function wood(x,y,w,h){
 for(let j=0;j<h;j+=8){
 block(x,y+j,w,8,j%16?oak:'#996c49','#c49565');
 for(let k=0;k<4;k++)r(x+3+(j*13+k*17)%(w-12),y+j+2+k,6,1,'#251b173d');
 for(let a of [x+3,x+w-5])r(a,y+j+3,2,2,dark)
 }}
 function slash(x,y,d,n,col){for(let i=0;i<n;i++)r(x+i,y+i*d,2,3,col)}
 switch(id){
 case 'floor':case 'pier':wood(0,0,64,64);for(let j=0;j<8;j++)r(10+(j*27)%44,j*8,1,8,dark);
 if(id==='pier')for(let x of [3,53])block(x,0,8,64,dark,gold);break;
 case 'wall':case 'window':case 'door':
 wood(0,6,64,56);block(0,2,64,8,dark,gold);
 for(let x of [1,56])block(x,7,7,55,oak,gold);
 if(id==='window'){block(10,16,44,32,'#27383c');for(let x of [14,34]){r(x,20,16,21,'#455e63');slash(x,30,-1,10,'#728789')}block(30,17,4,28,dark);block(9,44,46,6,oak,gold)}
 if(id==='door'){block(14,10,36,54,dark);for(let x=17;x<48;x+=6)block(x,13,6,48,oak,gold);for(let y of [18,49])block(15,y,17,5,iron);block(40,32,7,10,black);r(40,34,5,4,gold)}break;
 case 'barricade':
 for(let x of [8,46])block(x,12,10,48,oak,gold);
 for(let y of [20,39]){block(0,y,64,13,oak,gold);for(let x=1;x<58;x+=16)for(let i=0;i<7;i++)r(x+7-i,y+2+i,7,1,'#cc984d')}
 for(let x of [10,48])for(let y of [23,42])block(x,y,6,6,iron);break;
 case 'sandbags':
 for(let j=0;j<4;j++)for(let x=j%2?-10:0;x<64;x+=22){
 const y=14+j*10;block(x,y,22,12,['#777054','#8e8462','#a09570'][((x+10+j*3)%3)],'#beb08e');r(x+3,y+3,15,1,'#b3a584');r(x+17,y+6,3,1,dark)
 }break;
 case 'wire':
 for(let x of [5,54])block(x,10,5,47,iron);
 for(let y of [23,43])r(0,y,64,2,edge);
 for(let x=0;x<70;x+=12){
 for(let i=0;i<60;i++)r(x+Math.round(Math.sin(i*.106)*8),33+Math.round(Math.cos(i*.106)*15),2,2,i%4?iron:edge);
 for(let y of [18,44]){slash(x,y,1,6,edge);slash(x,y+6,-1,6,iron)}
 }break;
 case 'spikes':
 for(let y of [6,27,48]){block(0,y,64,11,oak,gold);for(let x=5;x<62;x+=9){for(let i=0;i<9;i++)r(x-(i>>1)+2,y-5+i,1+i-(i>>2),1,i<3?edge:iron)}}break;
 case 'cans':
 for(let x of [3,56])block(x,8,5,50,oak,gold);
 for(let x=6;x<58;x++)r(x,22+Math.round(Math.sin((x-6)/52*Math.PI)*9),1,1,edge);
 for(let k=0;k<4;k++){const x=12+k*12,y=27+Math.round(Math.sin((x-6)/52*Math.PI)*9);r(x+3,y-5,1,6,edge);block(x,y,8,12,['#8d3f33','#66777a','#8a7a46','#5d7359'][k]);r(x+1,y+4,6,3,'#d8cfae')}break;
 case 'floodlight':
 block(29,24,6,34,iron);slash(20,58,-1,10,iron);slash(35,48,1,10,iron);block(16,56,32,6,'#3a4144');
 block(8,3,48,23,'#30383b');for(let j=0;j<2;j++)for(let i=0;i<4;i++)block(11+i*11,5+j*9,10,8,'#d9d3b2','#fffbe0');break;
 case 'repair62':
 for(let i=0;i<34;i++)r(14+i,52-i,6,4,i%7?oak:'#a4744b');block(32,8,24,13,iron);r(50,10,8,9,edge);break;
 case 'steelgate':
 block(1,8,62,49,'#4b5658');for(let x=5;x<60;x+=6)block(x,11,5,42,iron);
 for(let y of [13,44]){block(0,y,64,8,black);for(let x=2;x<60;x+=10)slash(x,y+5,-1,5,gold)}
 for(let x of [1,29,57])block(x,6,6,53,iron);
 block(37,23,14,17,dark);block(39,25,10,10,gold);break;
 case 'gate':case 'fence':
 for(let x=6;x<60;x+=9)block(x,16+x%4,7,42,oak,gold);
 for(let y of [25,44])block(1,y,62,7,dark,gold);
 for(let x of [1,55])block(x,11,8,49,oak,gold);
 if(id==='gate'){slash(14,50,-1,32,iron);block(40,26,13,14,iron);block(42,29,9,8,gold)}break;
 case 'tower':
 for(let x of [9,48])block(x,20,7,43,oak,gold);
 slash(15,30,1,29,oak);slash(15,58,-1,29,oak);
 wood(5,18,54,16);block(4,4,56,16,'#495044');
 for(let x=8;x<60;x+=6)r(x,6,2,10,'#73785e');
 for(let y=33;y<62;y+=5)r(24,y,14,2,gold);
 for(let x of [22,37])r(x,31,3,33,dark);break;
 case 'storage':case 'stash':
 wood(3,10,58,40);block(3,48,58,7,dark,gold);
 for(let x of [9,49])block(x,9,6,45,id==='stash'?iron:dark);
 r(4,32,56,3,black);block(26,29,12,12,iron);r(30,33,4,5,gold);break;
 case 'cache':
 for(let i=0;i<70;i++)r(7+(i*19)%45,17+(i*i*7)%29,6,4,[dark,oak,'#676447'][i%3]);block(22,24,20,13,'#585e43');break;
 case 'bed':case 'bedroll':
 if(id==='bed')wood(12,0,40,64);
 block(16,4,32,56,'#aba692');block(19,6,26,12,'#d1c8ac','#fff1cd');
 block(16,19,32,40,id==='bed'?'#7a3a2a':'#69704c');
 for(let x of [19,23,41,45])r(x,21,1,33,'#ffffff38');
 for(let y of [22,25,48])r(17,y,30,2,'#c7be99');break;
 case 'tent':
 for(let y=0;y<46;y++){const a=5+Math.floor(y/4);r(20-a+Math.floor(y/4),9+y,30+Math.floor(y*.4),1,y<10?'#929167':'#565e41')}
 for(let i=0;i<20;i++){r(24-i,15+i*2,2*i+1,2,'#8a8961');r(24-(i>>1),15+i*2,i,2,black)}
 r(14,9,33,3,'#c2b486');r(45,15,2,39,'#343d2b');break;
 case 'collector':block(12,10,40,48,'#6a4a2c');
 for(let y of [16,40,49])block(10,y,44,6,iron);
 block(8,6,48,24,'#213840');r(13,11,38,13,'#54747b');r(17,14,20,2,'#9fb9b7');block(27,43,9,10,gold);break;
 case 'campfire':
 for(let i=0;i<12;i++)block(26+Math.round(22*Math.cos(i*.524)),30+Math.round(17*Math.sin(i*.524)),12,10,iron);
 slash(18,19,1,27,oak);slash(18,45,-1,27,gold);break;
 case 'lamp':block(17,50,30,10,iron);block(29,19,6,35,iron);block(16,8,32,23,'#b49e76','#ebd6a3');for(let x=19;x<47;x+=5)r(x,11,1,15,'#665845');break;
 case 'generator':block(43,2,8,20,iron);block(3,13,58,44,'#aa742b',gold);block(9,23,28,25,black);
 for(let y=26;y<47;y+=4)r(12,y,22,2,iron);block(40,24,15,21,iron);r(44,28,7,6,'#853b2a');r(7,16,25,3,gold);break;
 case 'solar':for(let x of [10,48])block(x,28,6,31,iron);
 block(1,6,62,44,iron);for(let i=0;i<6;i++)for(let j=0;j<4;j++){r(3+i*10,8+j*10,8,8,'#254059');r(3+i*10,8+j*10,8,2,'#486585')}break;
 case 'battery':block(7,14,50,41,'#384146');block(6,10,52,10,iron);block(12,5,9,9,'#ac4937');block(43,5,9,9,black);block(16,25,32,20,'#141f22');for(let i=0;i<3;i++)r(20+i*6,29,4,11,'#96ad7b');break;
 case 'scrap':slash(10,53,-1,43,iron);slash(11,52,-1,40,edge);block(39,6,19,14,iron);block(6,44,17,14,iron);break
 }
 return c
}
const art=new Map(BUILD.map(p=>[p.id,sprite(p.id)]));
// Necrotic: janela de folhas de madeira no lugar do vidro
{const c=art.get('window'),g=c&&c.getContext('2d');if(g){const W=c.width,H=c.height,r=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x*W,y*H,w*W,h*H)};
r(.2,.18,.6,.6,'#1a120b');for(const x of [.23,.52]){r(x,.21,.25,.54,'#6e4c2c');for(let i=0;i<4;i++)r(x,.21+i*.135,.25,.02,'#3a2616');r(x,.27,.25,.05,'#4a4a46');r(x,.63,.25,.05,'#4a4a46')}r(.46,.44,.08,.07,'#a88444')}}
function paint(g,p,x,y){
 let w=(p.w||1)*T,h=(p.h||1)*T;
 if(p.id==='bed'||p.id==='bedroll'){x-=w/2;w*=2}
 if(p.id==='tower'){y-=12;h+=12}
 if(p.id==='floodlight'){y-=12;h+=12}
 g.drawImage(art.get(p.id),x,y,w,h)
}
window.preview22=paint;
const oldObj=drawObj,opts=new Map(BUILD.map(p=>[p.id,p]));
drawObj=function(g,o,x,y,t){
 const p=o.placed&&opts.get(o.type);
 if(!p)return oldObj(g,o,x,y,t);
 const line=(u,v,w,h,color)=>{g.fillStyle=color;g.fillRect(x+u,y+v,w,h)};
 if(['tower','cache','collector','battery','generator','lamp','campfire'].includes(o.type)){
  oldObj(g,o,x,y,t);
  switch(o.type){
  case 'tower':g.drawImage(art.get('tower'),x,y-47,32,76);break;
  case 'cache':line(5,9,5,1,'#4b402eb0');line(7,10,6,1,'#99876490');break;
  case 'collector':for(let a of [1,13])line(a,4,2,10,'#626660');line(2,13,12,1,'#afa78f');break;
  case 'battery':line(3,3,10,1,'#a39a76');line(2,6,1,7,'#788083');line(12,6,1,7,'#171b1d');break;
  case 'generator':for(let a of [1,13])line(a,0,1,14,'#424749');line(3,11,8,1,'#8a5323');break;
  case 'lamp':line(5,11,6,1,'#8c8368');for(let a of [4,11])line(a,-4,1,6,'#62523c');break;
  case 'campfire':for(let a of [2,5,9,12])line(a,12+(a%2),3,2,'#877e6e');break
  }return
 }
 paint(g,p,x,y)
};
const drawBase=drawTile;
drawTile=function(g,x,y,u,v){
 const i=idx(x,y),kind=type23(i);
 if(!kind||['door','gate','steelgate','wall','window'].includes(kind))return drawBase(g,x,y,u,v);
 if(kind==='floor'||kind==='pier'){drawBase(g,x,y,u,v);g.globalAlpha=.7;g.drawImage(art.get(kind),u,v,T,T);g.globalAlpha=1;return}
 g.save();g.fillStyle='#484634';g.fillRect(u,v,T,T);
 if(tileAt(x-1,y)!==TL.FENCE&&tileAt(x+1,y)!==TL.FENCE&&(tileAt(x,y-1)===TL.FENCE||tileAt(x,y+1)===TL.FENCE)){
 g.translate(u+T,v);g.rotate(Math.PI/2);u=v=0
 }
 g.drawImage(art.get(kind),u,v,T,T);g.restore()
};
window.finishWall23=(g,k,x,y)=>{if(k==='wall'||k==='window')g.drawImage(art.get(k),x,y-4,T,20)};
const doorBase=drawDoor;
drawDoor=function(g,d,x,y){
 doorBase(g,d,x,y);
 const ox=x,oy=y;
 if(!d.built)return;
 if(!d.open){
 g.save();
 if(d.gate&&tileAt(d.x-1,d.y)!==TL.FENCE&&tileAt(d.x+1,d.y)!==TL.FENCE&&!isWallish(d.x-1,d.y)&&!isWallish(d.x+1,d.y)){g.translate(x+T,y);g.rotate(Math.PI/2);x=y=0}
 g.drawImage(art.get(d.reinforced?'steelgate':d.gate?'gate':'door'),x,y-4,T,20);g.restore()
 }
 drawDoorLock(g,d,ox,oy)
};
const dlg=document.createElement('dialog');dlg.id='catalog22';
document.body.append(dlg);
const css=document.createElement('style');
css.textContent=`
#catalog22{margin:auto;inset:0;width:min(940px,88vw);box-sizing:border-box;padding:1.6em;background:#111819;color:#ede8dc;border:1px solid #586363;border-radius:12px;font:clamp(14px,1vw,17px) Arial;max-height:90vh}
#catalog22::backdrop{background:#030909ac;backdrop-filter:blur(3px)}
#catalog22 header,#catalog22 nav,#catalog22 footer{display:flex;align-items:center;gap:.55em;flex-wrap:wrap}
#catalog22 header{letter-spacing:.15em;font-weight:bold;font-size:1.1em}
#catalog22 header button,#catalog22 footer button{margin-left:auto}
#catalog22 nav{margin:1em 0}
#catalog22 button,#hud #build-info .cat22{font:inherit;color:#c9c9be;border:1px solid #40494a;border-radius:6px;padding:.56em .86em;background:#192122;cursor:pointer}
#catalog22 button:hover,#catalog22 button.on,#hud #build-info .cat22{background:#392f20;color:#f3cb85;border-color:#d5a45c}
#catalog22 main{display:grid;grid-template-columns:repeat(4,1fr);gap:.7em}
#catalog22 main button{position:relative;text-align:left;padding:.8em;display:flex;flex-direction:column;gap:.65em}
#catalog22 main button img{height:clamp(65px,11vh,136px);width:auto;max-width:100%;align-self:center;image-rendering:pixelated;filter:drop-shadow(0 6px 4px #0006)}
#catalog22 main button b{font-size:1.1em;color:#f0ece1}
#catalog22 small{font:600 .76em Arial;letter-spacing:.07em;text-transform:uppercase;color:#a4aea9}
#catalog22 .ok{color:#b4d59d}
#catalog22 .low{color:#efab8a}
#catalog22 footer{margin-top:1.1em}
#catalog22 footer button{background:#e6b569;color:#171c1c;font-weight:bold}
#catalog22 aside{font-size:.94em;line-height:1.6;margin-top:1em;color:#cec7b8}
#hud #build-info .cat22{margin-left:.5em;padding:.3em .6em;font-size:.94em}
`;
document.head.append(css);
const urls=new Map([...art].map(([k,v])=>[k,v.toDataURL()]));
let cat,pick;
function select(c){cat=c;pick=BUILD.find(x=>x.cat===c);show()}
function show(){
 const list=BUILD.filter(p=>p.cat===cat);
 dlg.innerHTML='<header>BUILD CATALOG<button id="close22">Close  [Esc]</button></header><nav></nav><main></main><aside></aside><footer><small>Q　Category　 /　 '+(list.length===1?'1':'1–'+list.length)+'　Select　 /　 Enter　Confirm</small><button id="ok22">Select '+pick.name+'</button></footer>';
 dlg.querySelector('#close22').onclick=()=>dlg.close();
 for(const c of BUILD_CATS.filter(c=>BUILD.some(p=>p.cat===c))){
 const b=document.createElement('button');b.textContent=c;if(c===cat)b.className='on';b.onclick=()=>select(c);dlg.querySelector('nav').append(b)
 }
 list.forEach((p,i)=>{
 const b=document.createElement('button'),ok=canAfford(buildCost(p));
 b.className=p===pick?'on':'';
 b.innerHTML='<small>0'+(i+1)+'　/　'+(p.id==='scrap'?'Tool':(p.w||1)+' × '+(p.h||1)+' tiles')+'</small><img alt="" src="'+urls.get(p.id)+'"><b>'+p.name+'</b><small class="'+(ok?'ok':'low')+'">'+(p.id==='scrap'?'Dismantle':ok?'Materials ready':'Missing materials')+'</small>';
 b.onclick=()=>{pick=p;show()};dlg.querySelector('main').append(b)
 });
 dlg.querySelector('aside').textContent=[pick.name,pick.desc,pick.id==='scrap'?'':Object.entries(buildCost(pick)).map(([k,n])=>ITEMS[k].name+' '+countItem(k)+' / '+n).join('　 ·　 ')].filter(Boolean).join('　—　');
 dlg.querySelector('#ok22').onclick=()=>{dlg.close();buildCat=cat;buildSel=BUILD.indexOf(pick);if(!buildMode)toggleBuild(true);else renderHotbar();updateGhost()}
}
const pause=paused;paused=()=>dlg.open||pause();
function open(){if(!running||paused()||driving||mapOpen)return;cat=buildCat;pick=BUILD[buildSel]?.cat===cat?BUILD[buildSel]:buildList()[0];show();dlg.showModal()}
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(!dlg.open){if(k==='v'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select'))open();return}
 e.stopImmediatePropagation();if(k==='tab')return;e.preventDefault();if(e.repeat)return;
 if(['v','escape','b'].includes(k))dlg.close();
 else if(k==='q')select(BUILD_CATS[(BUILD_CATS.indexOf(cat)+1)%BUILD_CATS.length]);
 else if(k==='enter')dlg.querySelector('#ok22').click();
 else if(k===' ')document.activeElement.click();
 else if(/^[1-9]$/.test(k))dlg.querySelectorAll('main button')[+k-1]?.click()
},true);
const bar=renderBuildBar;
renderBuildBar=function(hb){
 bar(hb);const b=document.createElement('button');b.className='cat22';b.textContent='Catalog [V]';b.onclick=open;
 document.querySelector('#build-info footer').append(b);
 hb.querySelectorAll('.build img').forEach((im,i)=>im.src=urls.get(buildList()[i].id))
};
})();
