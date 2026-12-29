// Cedar 56 • Faction energy contract. All dimensions in logical pixels.
const contractArt56 = {
  draw(g, data) {
    const {buyer, name, rate, rep, periods, done, partial, paused} = data;
    const complete = done >= periods;
    const ink = '#0a1316', light = '#f4efd6', gray = '#a6bebb', mint = '#89e7bc', gold = '#ffca78', coral = '#ff9b7d';
    const accent = paused && !complete ? coral : mint;
    const rect = (x,y,w,h,c) => {g.fillStyle=c;g.fillRect(x,y,w,h)};
    function text(x,y,s,width,size,col,align='left'){
      g.textAlign=align;g.fillStyle=col;
      g.font='bold '+size+'px "Consolas", "DejaVu Sans Mono", monospace';
      g.fillText(s,x,y,width);
    }
    function stamp(x,y,rows,palette,k=2){
      rows.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(palette[row[i]])rect(x+i*k,y+j*k,k,k,palette[row[i]]);
      });
    }
    function delegate(other) {
      g.save();
      if(other){g.translate(184,0);g.scale(-1,1)}
      const cloth=other?'#65704e':'#456374',lit=other?'#a6a16b':'#7597a1',trim=other?'#414733':'#29414e';
      // Seat, boots and jacket.
      rect(7,85,16,45,ink);rect(9,87,10,37,'#5c4031');rect(9,127,6,27,ink);
      rect(13,127,49,7,ink);rect(45,117,14,33,'#20272a');rect(43,146,23,8,ink);
      stamp(16,75,[
        '....#######....','...#lllslll#...','..#ssccslccc#..','.#scccclccssc#.','.#scllcccsssc#.',
        '.#sccssccslcc#.','.#sccscsccscc#.','.#sccscsccsss#.','.#sccscsccccc#.','.#sccscscclll#.',
        '.#sssccsccsss#.','.#sssccscccss#.','.#sscccssssss#.','.#sssssssssss#.','.#############.'
      ],{'#':ink,c:cloth,l:lit,s:trim},3);
      const face={'#':ink,h:'#42322c',b:other?'#5a372b':'#352627',s:other?'#9d593b':'#b26a48',
                  f:other?'#c17d50':'#e6a367',l:other?'#e4a36d':'#ffcf8a',o:'#774432'};
      stamp(26,47,[
        '...#########..','..#hhhhhhhhh#.','.#hhhbbfffffl#','.#hhbbfffflll#','.#hhbffsbbbbb#',
        '.#hbffssffflf#','.#hslsfsfff#f#','.#hsfsfsfffsl#','.#hssbssfffsll','.#hbbbsffffoo#',
        '..#hbbsfffffl#','...#bbssoobbb#','...#bsbbsfffl#','...#ssssbbbbb#','..#ssssfoooo#.',
        '..#ssssffff#..'
      ],face);
      if(other) {
        stamp(22,39,['.....###########.','...##lrrrrrrrrrr#','..#lrrrrrrrrrggg#','.#rrrrrrrrsssggg#','#rrrrrsssssssrrr#','#sssssssssssssss#','..###############'],{'#':ink,l:'#e7915e',r:'#ac4734',s:'#742e27',g:gold});
      }else{
        stamp(21,37,['.....########....','...##llllllcc#...','..#llccccccccc#..','.#lcccccccccccs#.','.#cccccccsccccc#.','.#ssssssssssssss#','#ssssssssscccccc#','###########ssssss'],{'#':ink,c:cloth,l:lit,s:trim});
      }
      rect(31,78,22,5,ink);rect(31,78,18,2,lit);
      g.restore();
    }
    function sleeve(other) {
      g.save();
      if(other){g.translate(184,0);g.scale(-1,1)}
      const cloth=other?'#737a51':'#507084',lit=other?'#b6ac74':'#88a6ad';
      rect(36,90,16,22,ink);rect(38,91,12,17,cloth);rect(38,90,12,3,lit);
      rect(39,103,29,12,ink);rect(40,104,25,8,cloth);rect(40,104,25,2,lit);
      rect(64,103,6,10,'#2e3733');rect(69,103,10,8,other?'#c17d50':'#e6a367');
      rect(70,103,8,3,other?'#e4a36d':'#ffcf8a');rect(77,106,5,5,'#ac6449');
      g.restore();
    }
    g.save();g.textBaseline='alphabetic';
    rect(0,0,520,154,'#101e22');
    // A wall map, a hanging lamp and two negotiators.
    rect(0,0,184,154,'#1f2a2a');
    for(let y=0;y<120;y+=12){
      rect(0,y,184,2,'#111d20');
      for(let x=(y%24?4:37);x<184;x+=64)rect(x,y+2,2,10,'#162325');
    }
    rect(48,34,88,56,ink);rect(51,37,82,49,'#776649');rect(54,40,76,43,'#94805b');
    for(let x=60;x<130;x+=12)rect(x,40,1,43,'#806c4f');
    for(let y=45;y<83;y+=12)rect(54,y,76,1,'#806c4f');
    for(let i=0;i<21;i++)rect(79+Math.round(4*Math.cos(i/2))+i,40+i*2,6,2,'#50716a');
    for(const [x,y] of [[64,65],[72,61],[79,58],[92,64],[102,60],[108,53],[114,56]])rect(x,y,4,3,'#6e5336');
    rect(69,58,5,5,'#8f3022');rect(108,51,5,5,'#8f3022');
    for(let j=0;j<40;j++)rect(83-j*2,22+j*2,18+4*j,2,'rgba(255,196,88,0.12)');
    rect(90,0,4,17,ink);rect(85,11,14,9,'#51615e');
    for(let j=0;j<5;j++)rect(83-3*j,16+2*j,18+6*j,2,'#3b504b');
    rect(69,25,46,4,ink);rect(73,27,38,3,'#ffc663');rect(78,28,28,3,'#fff7bd');
    rect(0,125,184,29,'#151d1d');
    for(let j=0;j<3;j++)rect(0,130+j*10,184,2,'#0f1716');
    delegate(false);delegate(true);
    rect(50,117,9,37,ink);rect(125,117,9,37,ink);rect(49,114,86,10,'#3c2821');
    rect(47,100,90,18,'#a16a3e');rect(47,114,90,5,'#72432b');rect(47,113,90,2,'#de9e55');
    rect(78,101,31,12,'#5e3928');rect(78,100,29,12,'#e9ce95');
    for(let j=0;j<3;j++)rect(82,102+j*3,12-j*2,1,'#84684c');
    rect(98,105,5,5,'#af4531');rect(99,106,3,2,'#ff9861');
    sleeve(false);sleeve(true);
    for(let j=0;j<6;j++)rect(75+j,95+j*2,3,3,'#342723');
    rect(184,0,2,154,'#3f5652');
    // Identity, price and standing.
    rect(186,0,334,49,'#0b161a');
    text(199,21,String(buyer).toUpperCase(),304,17,light);
    text(199,40,'GRID / '+String(name).toUpperCase(),205,13,gray);
    if(paused&&!complete)text(506,40,'PAUSED',92,13,accent,'right');
    rect(352,57,1,42,'#405758');
    text(269,67,'RATE / 6H',143,13,gray,'center');
    text(269,96,'$'+rate,143,24,gold,'center');
    text(435,67,'REPUTATION',144,13,gray,'center');
    text(435,96,(rep>0?'+':'')+rep,144,24,rep<0?coral:mint,'center');
    rect(186,106,334,48,'#0b161a');
    text(199,125,done+' / '+periods+' PERIODS',156,13,light);
    text(506,125,complete?'FULFILLED':partial+' / 360 MIN',142,13,accent,'right');
    const step = 312/periods;
    for(let i=0;i<periods;i++){
      const x=199+i*step,w=step-4;
      rect(x,133,w,9,'#2c4243');
      if(i<done)rect(x,133,w,9,mint);
      else if(i===done && partial>0)rect(x,133,Math.max(1,Math.round(w*partial/360)),9,paused?coral:gold);
    }
    g.restore();
  }
};
