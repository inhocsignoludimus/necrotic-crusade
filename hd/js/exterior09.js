// Kingsbridge • Câmara municipal. Desenho local, sem estado da partida.
function roofHall08(b) {
  const canvas = document.createElement("canvas");
  const W = canvas.width = b.w*16+4, H = canvas.height = (b.h-1)*16+22;
  const g=canvas.getContext("2d"), C=234;
  g.scale(W/468,H/310);
  const p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const line=(x,y,X,Y,c,w=1)=>{
    const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let i=0;i<=n;i++)p(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),w,w,c);
  };
  const disk=(x,y,r,c)=>{for(let j=-r;j<=r;j++){let a=Math.floor(Math.sqrt(r*r-j*j));p(x-a,y+j,2*a+1,1,c)}};
  const dark="#21292b",stone="#a99c82",light="#dcd1ab",shade="#706756",gold="#c9a25a";
  let s=783;
  const rng=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  function cornice(x,y,w) {
    p(x,y,w,9,"#24262aad"); p(x,y,w,3,stone);p(x,y,w,1,light);
    p(x+1,y+4,w-2,2,shade);
    for(let j=x+3;j<x+w-3;j+=6)p(j,y+3,3,3,"#c0b092");
  }
  function roof(x,y,w,h) {
    p(x,y,w,h,dark);
    for(let j=2;j<h-2;j++){
      const d=Math.min(j,h-j,Math.floor(h*.39)), n=j<h*.39;
      p(x+1,y+j,w-2,1,"#395351");p(x+1,y+j,d,1,"#55736a");
      p(x+d,y+j,w-d*2,1,n?"#668276":"#465e59");
      if(j%19===0)p(x+d,y+j,w-2*d,1,"#12292c66");
      for(let a=x+d;a<x+w-d;a+=6){
        const k=a+Math.floor(rng()*6);
        p(k,y+j,Math.ceil(rng()*4),1,rng()>.46?"#b8daa315":"#1d2e3719");
      }
    }
    const t=Math.floor(h*.39);
    for(let m=0;m<=t;m+=10){
      for(const [a,dx] of [[x+m,1],[x+w-2-m,-1]]) {
        p(a,y+m,1,h-m*2,"#14252e66");p(a+dx,y+m,1,h-2*m,"#c7e9c12e");
      }
    }
    for(let j=x+t+6;j<x+w-t-1;j+=11){
      p(j,y+2,2,h-4,"#2942428c");p(j+2,y+2,1,h-4,"#a6b99a70");
    }
    for(const a of [x,x+w-1])for(const v of [y,y+h-1]){
      line(a,v,a===x?a+t:a-t,v===y?y+t:y+h-t,dark,3);
      line(a,v,a===x?a+t:a-t,v===y?y+t:y+h-t,"#8fa58b",1);
    }
    p(x+t,y+t,w-2*t,5,"#203333");p(x+t,y+t,w-2*t,2,"#98a88c");
  }
  function windowBay(x,y){
    p(x-12,y,25,49,"#5e544a");disk(x,y+6,12,stone);disk(x,y+6,9,dark);
    p(x-9,y+6,19,38,dark);p(x-6,y+6,13,34,"#354644");
    p(x-6,y+6,3,31,"#58635d");p(x-1,y-2,2,46,"#887e67");
    for(const j of [6,16,29])p(x-9,y+j,19,2,"#8e816b");
    p(x-12,y+44,25,3,light);p(x-3,y-7,6,6,light);
  }
  function pillar(x,y,h,w){
    p(x-w/2+4,y,w+4,h,"#151f2099");
    p(x-w/2,y,w,h,shade);p(x-w/2,y,w-3,h,stone);
    for(let i=0;i<w-4;i+=3)p(x-w/2+i,y,1,h,light);
    for(const j of [y,y+h-8]){
      p(x-w/2-3,j,w+6,8,shade);p(x-w/2-3,j,w+6,2,light);
      p(x-w/2-1,j+3,w+2,3,stone);
    }
  }
  p(0,0,468,310,dark);p(2,2,464,306,shade);
  roof(2,2,464,187);cornice(2,185,464);
  for(let j=193;j<306;j+=7){
    p(3,j,462,6,"#91836f");
    for(let i=5+(j%2)*11;i<465;i+=22)p(i,j,1,6,"#55493b88");
  }
  for(const x of [5,352]){
    roof(x,29,111,186);
    for(const u of [x+24,x+55,x+86])windowBay(u,241);
    for(const u of [x+8,x+103])pillar(u,220,81,10);
    cornice(x,214,111);
    for(const u of [x+18,x+79]){
      p(u,137,22,41,"#17242888");p(u-3,134,21,33,shade);
      p(u,136,14,25,dark);p(u+6,136,2,25,stone);p(u,148,14,1,stone);
      for(let j=0;j<12;j++)p(u+7-j,124+j,2*j+1,1,j===11?light:"#6d8577");
    }
  }
  cornice(1,301,466);
  // Coupole nervurée, lanternon et horloge arrêtée à 10 h 10.
  disk(246,121,83,"#101b2094"); disk(C,108,78,dark);
  for(let r=75;r>0;r--)disk(C-(75-r)*.12,108-(75-r)*.15,r,
    ["#8ca08b","#718e7c","#607e71","#506f65","#3e5956","#304848"][Math.floor(r/13)]);
  for(let i=0;i<24;i++){
    const a=Math.PI*i/12,x=C+Math.round(76*Math.cos(a)),y=108+Math.round(76*Math.sin(a));
    line(C,108,x,y,"#223432",3);line(C,108,x,y,"#95a28a");
  }
  disk(C,108,54,"#213534");disk(C,108,52,"#719080");disk(C,108,49,"#354b48");
  p(C-4,7,8,30,shade);p(C-2,7,2,30,gold);disk(C,7,5,gold);
  p(C-19,33,39,32,stone);
  for(let x=C-14;x<C+16;x+=9)p(x,38,5,23,dark);
  for(let j=0;j<18;j++)p(C-4-j,16+j,9+2*j,1,j===17?gold:"#46655e");
  cornice(C-22,60,45);
  p(175,121,119,83,shade);cornice(172,120,125);
  for(let x of [186,282])pillar(x,127,75,12);
  for(const [r,k] of [[39,dark],[36,stone],[34,gold],[32,"#393933"],[29,"#d4c59e"]])disk(C,136,r,k);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30,u=Math.cos(a),v=Math.sin(a),n=i%5?26:22;
    line(C+Math.round(n*u),136+Math.round(n*v),C+Math.round(27*u),136+Math.round(27*v),dark,i%5?1:2);
  }
  line(C,136,220,128,dark,3);line(C,136,255,124,dark,2);disk(C,136,3,shade);
  p(118,219,232,89,"#494239");
  for(let x of [149,182,286,319])windowBay(x,244);
  p(217,248,34,62,dark);disk(C,249,17,dark);p(219,295,30,15,"#332e29");
  for(let x of [132,165,198,270,303,336])pillar(x,233,75,14);
  for(let j=0;j<50;j++){
    const d=Math.floor(j*2.49);
    p(C-d,169+j,2*d+1,1,j<4?light:stone);
    if(j>=8)p(C-d+17,169+j,2*d-33,1,"#706757");
  }
  for(let i of [-1,1]){
    line(C,170,C+123*i,218,light,3);line(C,176,C+108*i,218,"#bdae92",2);
    for(let j=0;j<8;j++){
      const x=C+i*(12+j*5),y=210-Math.floor(j*j*.24);
      line(x,y,x+i*6,y-4,gold,2);line(x,y,x+i*4,y+1,stone,2);
    }
  }
  disk(C,201,13,shade);disk(C,201,11,gold);disk(C,201,9,"#45594f");
  for(let i=-1;i<=1;i++)p(C+4*i-1,198,2,8,light);
  p(C-7,196,14,2,light);p(C-7,206,14,2,light);
  cornice(109,217,250);p(116,224,236,14,"#403c34");
  g.fillStyle="#f0d59c";g.font="bold 12px Georgia,serif";g.textAlign="center";
  [..."KPD   \u00b7   POLICE"].forEach((l,i)=>g.fillText(l,C+(i-7.5)*11,235));
  p(116,238,236,2,light);
  return canvas;
}
