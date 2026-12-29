// Cedar 54 • 520 × 144 logical pixels. Keep the caller's scale and origin.
const receipts54 = {
  draw(g, data) {
    const { cash, earned, daily, active, total, paused, due } = data;
    const mint = '#89e7bc', gold = '#ffca78', white = '#eef0da', blue = '#9dd1e6';
    const dim = '#a7bbb9', metal = '#597478', dark = '#0b161a';
    const fill = (x, y, w, h, color) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };
    const text = (x, y, s, size, color, width) => {
      g.fillStyle = color;
      g.font = 'bold ' + size + 'px "Consolas", "DejaVu Sans Mono", monospace';
      g.fillText(s, x, y, width);
    };
    const money = n => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US');
    const pixel = (x, y, rows, color) => rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') fill(x + i*2, y + j*2, 2, 2, color);
    });
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    fill(0, 0, 520, 144, dark);
    fill(0, 35, 520, 73, '#122327');
    for (let x = 4; x < 520; x += 16) fill(x, 35, 1, 73, '#192e31');
    for (let y = 40; y < 108; y += 16) fill(0, y, 520, 1, '#192e31');
    for (const x of [173, 346]) fill(x, 46, 1, 51, '#405758');

    pixel(15, 7, ['....###','...###.','..###..','.###...','#######','...###.','..###..','..##...','.##....','.#.....'], gold);
    text(150, 23, 'BLACKRIDGE / ENERGY SALES', 14, white, 222);
    // Miniature generating station and a lit industrial skyline.
    const lit = active ? gold : '#34494f';
    fill(274, 25, 232, 2, '#34494f');
    for (const x of [292, 299, 306, 313]) fill(x, 22, 4, 3, metal);
    for (const x of [334, 360]) {
      for (let j = 0; j < 9; j++) {
        const inset = Math.min(3, j, 8-j);
        fill(x + inset, 8 + j*2, 22 - 2*inset, 2, metal);
        fill(x + inset, 8 + j*2, 6, 2, '#93ada6');
      }
      fill(x, 7, 22, 2, '#bfceb4');
    }
    for (const [x,h] of [[385,12],[409,20],[433,14],[457,18],[481,10]]) {
      fill(x, 27-h, 21, h, metal);
      fill(x+2, 29-h, 19, h-2, '#253c42');
      for (let i=0; i<3; i++) for (let j=0; j<(h-5)/5; j++) fill(x+4+i*5, 31-h+j*5, 3, 2, lit);
    }
    for (const [x, label, value, color] of [
      [87, 'COMMUNITY TILL', cash, white],
      [260, 'TOTAL EARNED', earned, mint],
      [433, '24H PROJECTION', daily, blue]
    ]) {
      text(x, 58, label, 13, dim, 154);
      text(x, 90, money(value), 25, color, 154);
    }
    const live = active ? mint : dim, held = paused ? gold : dim, service = due ? '#ff9d79' : dim;
    pixel(15, 119, ['......#','......#','...#..#','...#..#','#..#..#','#..#..#','#..#..#'], live);
    text(96, 131, active + '/' + total + ' ACTIVE', 13, live, 123);
    pixel(199, 119, ['##..##','##..##','##..##','##..##','##..##','##..##','##..##'], held);
    text(273, 131, paused + ' PAUSED', 13, held, 107);
    pixel(359, 118, ['....##..','...###..','...###.#','...#####','..#####.','.###....','###.....','##......'], service);
    text(444, 131, due + ' SERVICE DUE', 13, service, 129);
    g.restore();
  }
};
