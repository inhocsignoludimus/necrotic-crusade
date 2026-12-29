// Cedar 57 • Substation supply order, 520 × 154 logical pixels.
const cargoArt57 = {
  draw(g, data) {
    const {buyer,name,id,qty,have,minutes,donation} = data;
    const labels = {beans:'CANNED BEANS',water:'WATER BOTTLES',pills:'PILLS'};
    const ink='#091416', cream='#f4efd6', mint='#89e7bc', gray='#a6bebb', gold='#ffca78', coral='#ff9b7d';
    const supply = have>=qty ? mint : gold, clock = minutes<=360 ? coral : cream;
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const text=(x,y,s,w,size,color,align='left')=>{
      g.textAlign=align;g.font='bold '+size+'px "Consolas", "DejaVu Sans Mono", monospace';
      g.fillStyle=color;g.fillText(s,x,y,w);
    };
    // Each illustration shares a 24-pixel footprint and rests on its own baseline.
    function item(x,base) {
      g.save();g.translate(x,base);
      if(id==='water'){
        rect(6,-48,12,16,ink);rect(8,-47,8,6,'#2979a6');rect(9,-47,3,6,'#76d0e2');
        rect(8,-41,8,7,'#88b9ba');rect(4,-36,16,7,ink);rect(2,-33,20,7,ink);
        rect(0,-30,24,29,ink);rect(2,-2,20,2,ink);
        rect(6,-35,12,11,'#73c4ce');rect(4,-32,16,7,'#9fd6d6');
        rect(2,-29,20,26,'#4789a1');rect(4,-29,13,26,'#65c3d5');
        rect(6,-30,3,25,'#c0eff1');
        for(const y of [-26,-8,-5])rect(3,y,18,2,'#336781');
        rect(2,-23,20,13,'#184766');rect(2,-22,17,11,'#23668b');
        rect(11,-21,2,8,cream);rect(9,-18,6,5,cream);rect(8,-16,8,2,cream);
      }else if(id==='beans'){
        rect(0,-32,24,32,ink);rect(1,-31,22,29,'#697779');rect(3,-31,15,29,'#c6d0b5');
        rect(1,-30,22,2,'#607779');rect(2,-29,18,1,'#8da19f');
        rect(2,-26,20,21,'#8a392a');rect(3,-26,16,21,'#c14d29');rect(4,-26,3,21,'#ee7441');
        for(const y of [-24,-9])rect(3,y,16,2,'#ffce74');
        rect(7,-20,10,9,'#68271f');rect(5,-18,14,5,'#68271f');
        rect(9,-19,6,3,'#fff0ae');rect(7,-17,5,4,'#ffcc76');rect(11,-14,3,2,'#ffcc76');
        rect(2,-4,20,1,'#3c5557');
      }else{
        rect(2,-35,20,10,ink);rect(3,-34,18,6,cream);
        for(let i=5;i<21;i+=4)rect(i,-34,2,6,'#a5b4ae');
        rect(0,-26,24,25,ink);rect(2,-2,20,2,ink);
        rect(2,-25,20,22,'#9e4b24');rect(4,-25,14,22,'#ed9c3b');rect(5,-24,3,20,'#ffd272');
        rect(2,-22,20,16,'#c2cdbe');rect(3,-22,15,16,cream);
        rect(9,-20,5,12,'#b83e2c');rect(5,-16,13,5,'#b83e2c');
      }
      g.restore();
    }
    g.save();g.textBaseline='alphabetic';
    // Loading platform with a transformer bank behind the crate.
    rect(0,0,520,154,'#102025');
    for(let i=0;i<6;i++)rect(0,16*i,184,16,['#193139','#23434a','#36565b','#556966','#827b5d','#a87451'][i]);
    rect(33,17,14,26,'#ffca78');rect(28,22,24,16,'#ffca78');rect(11,36,34,3,'#68807b');
    rect(59,16,29,2,'#517477');rect(65,13,13,3,'#517477');
    for(let x=0;x<184;x+=8)rect(x,62-(x*7%17),8,50,'#203539');
    for(const x of [9,85,161]){
      rect(x,14,4,74,'#16282b');rect(x-7,19,18,3,ink);
      for(const n of [-5,6])rect(x+n,16,3,4,'#8ba3a1');
      if(x<160)for(let j=0;j<76;j+=2)rect(x+3+j,17+Math.round(10*Math.sin(j*Math.PI/76)),2,1,'#152629');
    }
    for(let i=108;i<176;i+=16){
      rect(i,33,4,42,ink);
      for(let j=0;j<4;j++)rect(i-3,36+j*4,10,2,'#96b8b6');
    }
    rect(101,32,79,3,ink);rect(102,32,77,1,'#d3ae69');
    for(const x of [101,149]){
      rect(x,51,31,40,ink);rect(x+2,53,27,34,'#5f7777');rect(x+2,54,27,3,gray);
      for(let i=4;i<28;i+=5)rect(x+i,60,3,22,'#2a3938');
    }
    rect(128,47,24,41,ink);rect(131,50,18,33,'#784f37');
    rect(135,54,10,9,ink);rect(137,56,6,5,gold);
    rect(0,89,184,65,'#283538');rect(0,116,184,3,'#415052');
    rect(0,139,184,15,ink);
    for(let j=0;j<6;j++)for(let x=0;x<176;x+=16)rect(x+5-j,140+2*j,8,2,'#c59342');
    rect(10,128,162,7,'#101c1d');
    // Staggered stock, slatted wood, steel corners and a clipped delivery slip.
    rect(15,75,119,56,ink);rect(18,78,113,44,'#613e2a');
    for(let i=0;i<4;i++)item(24+i*26,86);
    for(let i=0;i<3;i++)item(37+i*26,98);
    for(let j=0;j<3;j++){
      rect(17,89+j*13,115,11,'#94613b');rect(18,89+j*13,113,3,'#c38c53');
      rect(28+j*9,94+j*13,19,2,'#7b4d31');
    }
    for(const x of [18,120]){
      rect(x,87,11,42,'#354647');rect(x,88,8,40,'#71817b');
      for(const y of [92,119])rect(x+2,y,4,4,'#243537');
    }
    rect(61,94,36,28,'#62432c');rect(59,92,36,28,'#efdaab');rect(70,90,13,5,'#4a5b5a');
    for(let i=0;i<3;i++)rect(63,99+i*4,16-i*3,2,'#796347');
    for(let j=0;j<7;j++)rect(63+j*3,112,1+j%2,5,'#4b4537');
    rect(84,102,8,8,'#aa4d31');rect(86,104,4,4,'#e6914f');
    item(143,124);item(130,134);
    rect(184,0,2,154,'#3f5652');
    rect(186,0,334,49,'#0b161a');
    text(199,21,String(buyer).toUpperCase(),306,17,cream);
    text(199,40,'SUBSTATION / '+String(name).toUpperCase(),306,13,gray);
    text(199,73,labels[id],162,16,cream);
    text(506,74,have+' / '+qty,128,20,supply,'right');
    text(506,89,'HELD / REQUIRED',140,11,gray,'right');
    rect(199,96,307,6,'#2c4243');
    rect(199,96,Math.round(307*Math.min(1,have/Math.max(1,qty))),6,supply);
    rect(186,110,334,44,'#0b161a');
    text(199,127,donation?'DONATION':'SALE',160,12,gray);
    text(199,145,donation?'RECONCILIATION':'$66',173,donation?15:18,donation?mint:gold);
    text(506,127,'TIME LEFT',125,12,gray,'right');
    text(506,145,Math.floor(minutes/60)+'H '+String(minutes%60).padStart(2,'0')+'M',125,18,clock,'right');
    g.restore();
  }
};
