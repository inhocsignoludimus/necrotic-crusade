(()=>{
document.title='After Light · Cedar 25 · Extended Island';
const $=id=>document.getElementById(id);
const actions=openActions,emblems={
 'Iron Covenant':['#97b3c2','M6 5h12M12 5v14M7 18h10M8 9h8'],
 'Red Hand':['#ef8275','M7 12V8m3 4V5m3 7V4m3 8V6m-9 6 3 5h5l3-7'],
 'Ravenmoor Order':['#d3b4e4','M4 6l8 5 8-5-5 8-3 4-3-4z'],
 'Ridgeline Militia':['#9bc49c','M3 15l6-9 4 7 3-5 5 7']
};
openActions=function(title,acts){
 actions(title,acts);
 const list=$('act-list');list.classList.remove('flags25');
 if(title.includes('Factions')){
  list.classList.add('flags25');
  for(const row of list.querySelectorAll('.info')){
   const key=allFactions().find(f=>row.textContent.startsWith(f+':'));
   if(!key)continue;
   const [col,path]=emblems[key]||['#dcb769','M7 7h10l-5 9z'];
   const mark=document.createElement('span');mark.className='crest25';mark.style.color=col;
   mark.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 3H22V12Q22 18 12 22Q2 18 2 12Z"/><path d="'+path+'"/></svg>';
   const label=document.createElement('div'),strong=document.createElement('strong');
   strong.textContent=key;label.append(strong,row.textContent.slice(key.length+1));row.replaceChildren(mark,label)
  }
 }
 $('act-panel').querySelector('.gbox').scrollTop=0
};
const trade=renderTrade,start=openTrade;
let affordable=false;
openTrade=function(n){affordable=false;start(n)};
renderTrade=function(){
 const n=tradeWith;if(!n)return;
 const buy=$('trade-buy'),sell=$('trade-sell'),offset=[buy.scrollTop,sell.scrollTop];
 trade();
 $('trade-title').textContent=n.name;
 const head=$('trade-panel').querySelector('.ghead');
 head.querySelector('canvas')?.remove();portrait25(n,head);
 const label=buy.previousElementSibling;
 label.textContent='Merchant stock';
 const b=document.createElement('button');b.textContent=affordable?'Show all':'Affordable only';b.className=affordable?'on':'';b.onclick=()=>{affordable=!affordable;renderTrade()};label.append(b);
 sell.previousElementSibling.textContent='Your items';
 [buy,sell].forEach((box,i)=>{
  for(const row of [...box.children]){
   const id=row.dataset.item;if(!id)continue;
   if(!i&&affordable&&row.querySelector('button').disabled){row.remove();continue}
   row.querySelector('img').outerHTML=item21(id);row.title=ITEMS[id].desc||ITEMS[id].name
  }
  if(!box.children.length)box.textContent=i?'No items to sell.':affordable?'Nothing within your budget.':'Out of stock.';
  box.scrollTop=offset[i]
 })
};
const notice=document.createElement('section');notice.id='loot25';notice.hidden=true;$('hud').append(notice);
window.lootPanel25=true;
const searchBefore=finishSearch;let timer;
finishSearch=function(o){
 if(!o||search?.scrap)return searchBefore(o);
 const got={},left={},unplaced={},add=addItem,drop=dropToGround;
 addItem=function(id,n,...rest){const rem=add(id,n,...rest);if(n>rem)got[id]=(got[id]||0)+n-rem;return rem};
 dropToGround=function(arr,...rest){const pile=drop(arr,...rest),counts=pile?left:unplaced;for(const s of arr)if(s)counts[s.id]=(counts[s.id]||0)+s.qty;return pile};
 try{searchBefore(o)}finally{addItem=add;dropToGround=drop}
 if(!o.searched)return;
 const rows=(data)=>Object.entries(data).map(([id,q])=>'<div>'+item21(id)+'<span>'+ITEMS[id].name+'</span><b>×'+q+'</b></div>').join('');
 notice.innerHTML='<header>'+(OBJ_NAMES[o.type]||'Search')+'</header>'+rows(got)+(Object.keys(left).length?'<header class="ground25">Left on ground</header>'+rows(left):Object.keys(got).length||Object.keys(unplaced).length?'':'Nothing useful')+(Object.keys(unplaced).length?'<header class="ground25">No space on ground</header>'+rows(unplaced):'');
 notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,4500)
};
})();
