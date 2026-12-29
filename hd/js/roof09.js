(()=>{
 const bake=makeRoof;
 makeRoof=function(b){
   const c=bake(b);
   if(window.WORLD.mapId!=="x"||b.t==="precinct"||b.barn)return c;
   public09(b,c);
   shops09(b,c);
   return c;
 };
 document.title="After Light · Cedar 09 · Kingsbridge";
 for(const el of document.querySelectorAll("#town04 small,#albrand small"))el.textContent=el.textContent.replace("CEDAR 08","CEDAR 09");
 if(lab06){
   const option=document.querySelector('#town04 option[value="diner"]');
   if(option)option.textContent="Tea Shop";
 }
})();
