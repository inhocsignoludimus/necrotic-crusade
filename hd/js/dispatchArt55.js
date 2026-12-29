// Cedar 55 • Maintenance dispatch, 520 × 148 logical pixels.
const dispatchArt55 = {
  draw(g, data) {
    const {name, worker, phase, progress, minutes} = data;
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const ready = phase === 'Ready', back = phase === 'Returning', work = phase === 'Servicing';
    const position = ready ? 0 : work ? 1 : back ? 1-p : p;
    const dark='#0b161a', ink='#071316', mint='#89e7bc', gold='#ffca60', pale='#f2efce', steel='#94afac', gray='#536c72';
    const accent = ready ? mint : work ? gold : '#a7dcf1';
    const rect = (x,y,w,h,c) => {g.fillStyle=c;g.fillRect(x,y,w,h)};
    const text = (x,y,str,max,color,align='left',size=14) => {
      g.fillStyle=color;g.textAlign=align;g.font='bold '+size+'px "Consolas", "DejaVu Sans Mono", monospace';
      g.fillText(str,x,y,max);
    };
    const stamp = (x,y,rows,map,k=2) => rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(map[row[i]])rect(x+i*k,y+j*k,k,k,map[row[i]]);
    });
    function helmet(x,y,k=2){
      stamp(x,y,['..#yy#..','.yhyyyo.','.yhyyyo.','yyyyyyyy','oooooooo','.#sffs#.','.#ff#f#.','..sffs..'],{y:gold,o:'#cc7428',h:'#fff6af',f:'#f7bf86',s:'#bd7748','#':ink},k);
    }
    function technician(x){
      rect(x-3,98,22,3,ink);
      stamp(x,80,['..#bb#..','.oyyyyo.','oyyooyyo','bypypyyb','byyyyoyb','fyppppyf','.#bbbb#.','..b..b..','..b..b..','.##..##.'],{o:'#cb682c',y:gold,p:pale,b:'#364553',f:'#f0a86c','#':ink});
      helmet(x,65);
      rect(x+13,92,7,7,ink);rect(x+11,94,11,6,'#bb5638');rect(x+11,95,11,1,'#ffbd84');
    }
    function van(){
      g.save();
      const center=148+Math.round(211*position);
      g.translate(center,0);if(back)g.scale(-1,1);
      rect(-35,99,71,3,ink);
      // Ladder rack, roof beacon and raised cargo box.
      rect(-29,68,42,4,ink);
      for(let i=-26;i<9;i+=10)rect(i,65,3,5,steel);
      rect(-30,65,43,2,steel);rect(-30,68,43,1,gray);
      rect(14,66,8,5,ink);rect(15,65,6,5,'#ec7223');rect(16,65,2,3,'#ffed90');
      rect(-34,71,56,26,ink);rect(21,80,10,16,ink);rect(30,85,4,11,ink);
      rect(-32,72,51,21,gold);rect(-32,72,50,2,'#fff2a0');
      for(let j=0;j<5;j++){
        rect(18,72+j*2,3+2*j,2,ink);
        rect(17,73+j*2,3+2*j,2,gold);
      }
      rect(18,83,12,10,gold);rect(28,86,4,7,gold);
      rect(5,75,14,10,ink);rect(7,76,10,7,'#457074');
      rect(19,78,2,7,ink);rect(21,80,2,5,ink);rect(23,82,2,3,ink);
      rect(19,80,2,3,gray);rect(21,82,2,1,gray);
      if(!work&&!ready)helmet(9,76,1);
      rect(-32,90,64,4,'#b36021');rect(-32,88,64,2,pale);
      rect(-30,74,1,15,'#d99334');rect(1,74,1,20,'#ac612b');
      rect(6,86,5,1,ink);rect(21,86,1,6,'#ae7024');
      stamp(-18,75,['...###','..###.','.###..','######','..###.','.###..','.#....'],{'#':dark},2);
      for(let j=-28;j<-20;j+=3)rect(j,77,1,5,'#88551e');
      rect(-33,83,3,5,'#d23724');rect(29,86,4,3,'#fffdd6');
      rect(-35,93,6,3,gray);rect(28,93,7,3,gray);
      for(const x of [-21,21]){
        rect(x-6,92,12,8,ink);rect(x-4,90,8,12,ink);
        rect(x-3,93,6,6,steel);rect(x-1,95,2,2,gray);
      }
      g.restore();
    }
    g.save();g.textBaseline='alphabetic';
    rect(0,0,520,148,dark);
    // Dusk, utility poles and the treeline behind the road.
    ['#142930','#1c353c','#29494c','#4a6057','#8a7757'].forEach((c,i)=>rect(0,28+12*i,520,12,c));
    for(let i=0;i<25;i++)rect(5+(i*137)%510,30+(i*23)%19,2,1,'#6b8f8d');
    rect(298,33,10,18,'#efc679');rect(294,37,18,10,'#efc679');
    rect(284,44,26,2,'#446063');rect(301,48,21,2,'#546b66');
    for(let layer=0;layer<2;layer++)for(let x=0;x<536;x+=12){
      const h=14+((x*23+layer*9)%31),top=91-h+layer*8;
      for(let j=0;j<6;j++)rect(x-j*2,top+Math.round(j*h/6),3+j*4,10,layer?'#11282b':'#203e3f');
    }
    for(const x of [110,255,400]){
      rect(x,45,4,47,'#132326');rect(x-9,49,22,3,ink);
      for(const i of [-6,7])rect(x+i,46,3,4,steel);
      if(x<400)for(let i=0;i<145;i+=2)rect(x+i,47+Math.round(10*Math.sin(i*Math.PI/145)),2,1,'#122328');
    }
    rect(0,90,520,20,'#313d3c');rect(0,90,520,2,gray);rect(0,109,520,2,ink);
    for(let x=4;x<514;x+=22)rect(x,104,12,2,'#c9aa6b');
    // Community depot.
    rect(10,53,73,44,ink);rect(13,56,67,39,'#724b38');rect(7,51,80,6,ink);rect(7,51,80,2,steel);
    rect(20,44,5,7,gray);rect(20,34,2,11,steel);rect(19,32,4,3,'#ff7857');
    rect(15,60,23,34,dark);rect(17,62,19,32,'#485f61');
    for(const x of [19,27])rect(x,65,6,10,'#f6c877');
    rect(30,81,3,2,steel);rect(41,60,37,35,ink);
    for(let y=63;y<94;y+=5)rect(43,y,33,4,'#506365');
    rect(44,71,31,11,dark);rect(56,73,7,7,mint);rect(51,75,17,3,mint);
    rect(46,58,26,2,'#ffda82');rect(10,95,74,3,ink);
    // Transformer banks and ceramic insulators.
    rect(425,93,87,5,ink);rect(428,91,81,4,gray);
    for(let i=433;i<508;i+=17){
      rect(i,47,4,37,ink);rect(i,47,1,37,steel);
      for(let j=0;j<4;j++)rect(i-3,48+j*4,10,2,'#92b5b5');
    }
    rect(427,44,85,4,ink);rect(428,44,83,1,gold);
    for(const x of [429,476]){
      rect(x,62,32,30,ink);rect(x+2,64,28,22,gray);rect(x+2,64,28,3,steel);
      for(let i=4;i<30;i+=5)rect(x+i,70,3,14,ink);
    }
    rect(457,57,23,36,ink);rect(460,60,17,29,'#915934');
    rect(463,63,11,9,dark);rect(465,65,7,5,back?mint:gold);
    for(let y=76;y<88;y+=4)rect(464,y,9,2,gold);
    for(let x=430;x<506;x+=9)rect(x,91,5,3,gold);
    if(ready)technician(90);else if(work)technician(400);
    van();
    // Dispatch details and phase progress.
    stamp(12,5,['..####..','.######.','###..###','###..###','.######.','..####..','...##...','...##...'],{'#':gold});
    text(35,19,String(name || 'Select destination').toUpperCase(),219,pale);
    helmet(272,5);
    text(296,19,worker || 'Unassigned',211,steel);
    text(12,133,phase.toUpperCase(),103,accent);
    for(let i=0;i<36;i++){
      rect(120+i*8,123,6,9,'#293e40');
      const fraction=ready?0:Math.min(1,Math.max(0,p*36-i));
      if(fraction)rect(120+i*8,123,Math.ceil(6*fraction),9,accent);
    }
    text(507,133,ready?'STANDBY':Math.max(0,Math.ceil(minutes))+' MIN',90,accent,'right',13);
    g.restore();
  }
};
