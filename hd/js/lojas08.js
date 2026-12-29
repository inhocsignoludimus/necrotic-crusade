// Extended Island • shop windows. No text, lighting, hitboxes or writes to b.
// Origin is the visible south face, immediately below the roof at bottom-HW.
const loja08 = (() => {
  const styles = {
    diner: ["#8d3b30","#d5bf9b","striped", "0000000/0101010/0000000/1111110/1111011/0111100/1111111"],
    bar: ["#344632","#baa05a","timber","0011000/0011000/0111100/0111100/0100100/0111100/0111100"],
    hardware: ["#b27b30","#362f2b","steel","0111110/1111111/0001001/0001000/0001000/0001000/0001000"],
    pharmacy: ["#33644e","#d1d2b9","band","0011100/0011100/1111111/1111111/1111111/0011100/0011100"],
    clothes: ["#734d62","#d2bab0","striped","1100011/1111111/1111111/1011101/0011100/0011100/0011100"],
    bank: ["#34465b","#c1ac7c","stone","0001000/0111110/1111111/0000000/0101010/0101010/1111111"],
    books: ["#623a2f","#c8ab76","timber","0000000/1100011/1110111/1110111/1110111/1101011/0011100"],
    conv: ["#983c2d","#d6c49c","band","1100000/0111111/0111111/0011110/0011110/0000000/0010010"],
    kiosk: ["#ad7b30","#302b24","band","1111100/1000101/1111101/1111111/1111101/1111100/1111110"],
    supermarket: ["#426246","#cebd8a","striped","0010100/0100010/1111111/1101011/0101010/0111110/0000000"],
    gunstore: ["#4c4c40","#d2ac63","steel","0011100/0100010/1000001/1001001/1000001/0100010/0011100"],
    mall: ["#45455b","#bca884","stone","0011100/0100010/1111111/1011101/1111111/1111111/1111111"]
  };
  const cache = new WeakMap();
  function bake(b,w,h,k){
    const c=document.createElement("canvas");
    c.width=w; c.height=h;
    const g=c.getContext("2d"), [paint,trim,type,symbol]=styles[k];
    const p=(x,y,a,d,col)=>{g.fillStyle=col;g.fillRect(x,y,a,d);};
    const rand=(a,d)=>th(a,d,b.id+8100);
    const frame="#241f1c", glass="#243236", sill="#766c57";
    p(0,0,w,h,"#302d2b");
    p(0,h-3,w,2,sill);
    for(let x=0;x<w;x+=T){
      p(x,6,T-1,h-10,type==="timber"?"#544031":"#575450");
      p(x+1,7,14,h-11,frame);
      p(x+2,8,12,h-13,glass);
      const sx=x+2, base=h-6;
      if(k==="books" || k==="bar" || k==="pharmacy" || k==="conv"){
        for(const bottom of [base,base-5]){
          p(sx,bottom,12,1,sill);
          for(let j=0;j<4;j++){
            if(rand(x+j,bottom)<.22) continue;
            const a=sx+j*3, height=2+Math.floor(rand(x+j,bottom+2)*3);
            p(a,bottom-height,2,height,[paint,trim,"#79644b","#698172"][j]);
            p(a,bottom-height,2,1,"#dec69f70");
            if(k==="bar") p(a,bottom-height-1,1,2,"#65805c");
          }
        }
      }else if(k==="clothes"){
        p(x+7,9,2,2,"#c8aa8c");
        p(x+5,11,6,2,trim);
        p(x+6,13,4,3,paint);
        p(x+5,16,6,2,paint);
      }else if(k==="diner"){
        p(sx,base-4,12,2,"#9b8171");
        p(x+7,base-2,2,3,"#756757");
        for(const a of [sx,sx+9])p(a,base-2,3,3,paint);
      }else if(k==="supermarket" || k==="kiosk"){
        for(let j=0;j<3;j++){
          p(sx+j*4,base-4,3,5,j%2?trim:paint);
          p(sx+j*4,base-2,3,1,"#44392c");
        }
      }
      for(let j=0;j<6;j++)p(sx+1+j,14-j,3,1,"#adc1bc38");
      p(x+13,8,1,h-13,"#9caca94f");
      if(type==="steel"){
        for(let a=x+3;a<x+14;a+=3)p(a,7,1,h-11,"#171919");
        p(x+1,12,14,1,"#191918");
      } else if(type==="stone"){
        p(x,5,4,h-8,"#999180");
        p(x,5,1,h-8,"#d0c6ab");
        p(x+3,5,1,h-8,"#575147");
        p(x,5,6,3,"#a49d8e");
        p(x,h-6,6,3,"#817967");
      }
    }
    p(0,0,w,6,paint);
    if(type==="striped"){
      for(let a=0;a<w;a+=4){
        p(a,0,4,6,a%8?trim:paint);
        p(a,6,3,1,a%8?trim:paint);
        p(a,5,4,1,"#120d154d");
      }
    }else{
      p(0,1,w,1,trim);
      p(0,4,w,1,trim);
    }
    p(0,7,w,2,"#18171959");
    for(let j=0;j<w/3;j++)p(Math.floor(rand(j,51)*w),Math.floor(rand(j,52)*6),2,1,"#241e1935");
    // Preserve actual sign, its drop shadow and every south entrance.
    const blocked=[];
    for(const [dx,dy] of b.doors){
      if(dy!==b.y+b.h-1)continue;
      const a=(dx-b.x)*T;
      blocked.push(a);
      g.clearRect(a-1,0,T+2,h);
    }
    if(b.name && b.front!=="N"){
      const sw=b.signCv?.width || textW(b.name)+8;
      g.clearRect(Math.round((w-sw)/2)-1,h-28,sw+3,13);
    }
    // Enamel medallion on the first unobstructed bay.
    for(let a=0;a<w;a+=T){
      if(blocked.includes(a)) continue;
      p(a+2,9,12,12,frame);
      p(a+3,10,10,10,paint);
      symbol.split("/").forEach((row,j)=>{
        for(let i=0;i<7;i++) if(row[i]==="1")p(a+4+i,11+j,1,1,trim);
      });
      break;
    }
    return c;
  }
  return function loja08(g,b,x,y,w,h){
    if(b.alpha<.35 || w<16 || h<21) return;
    const k=businessKind(b);
    if(!Object.hasOwn(styles,k)) return;
    let c=cache.get(b);
    if(!c || c.width!==w || c.height!==h){
      c=bake(b,w,h,k);
      cache.set(b,c);
    }
    g.drawImage(c,x,y);
  };
})();
