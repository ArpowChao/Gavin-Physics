/*
 * 傳真機。左邊的圖一列一列變成 0 和 1，從電話線送到右邊再畫回來。
 */
WL.labs.fax = () => {
  const { C, pen } = WL, FW = 16, FH = 12, N = FW * FH;
  const ART = {
    heart: ['', '  1111    1111  ', ' 111111  111111 ', '1111111111111111', '1111111111111111', ' 11111111111111 ', '  111111111111  ', '   1111111111   ', '    11111111    ', '     111111     ', '      1111      ', '       11       '],
    smile: ['', '   11      11   ', '   11      11   ', '   11      11   ', '', '', ' 11          11 ', '  11        11  ', '   11      11   ', '    11111111    ', '', ''], blank: [],
  };
  const load = k => Array.from({ length: N }, (_, i) => +((ART[k][Math.floor(i / FW)] || '')[i % FW] === '1'));
  let pic = load('heart'), geo = null, pen1 = 0, run = false, acc = 0;
  const row = r => pic.slice(r * FW, r * FW + FW), runs = r => { const o = []; row(r).forEach(v => { if (o.length && o[o.length - 1][0] === v) o[o.length - 1][1]++; else o.push([v, 1]); }); return o; };
  const lab = WL.lab({
    note: '這裡一格只有黑和白，所以一格送一個 0 或 1 就夠。右邊的機器沒看過原圖，只收到一長串 0 和 1。',
    p: { art: 'heart', sent: 0 }, painted: false, runs, pic: () => pic, running: () => run,
    controls: [{ key: 'art', type: 'seg', label: '要傳的圖', options: [['heart', '愛心'], ['smile', '笑臉'], ['blank', '空白，自己畫']] },
      { key: 'one', type: 'button', label: '送一列', act: l => { run = false; l.p.sent = Math.min(N, (Math.floor(l.p.sent / FW) + 1) * FW); WL.beep(700); } }, { key: 'all', type: 'button', label: '全部送出', act: l => { if (l.p.sent >= N) l.p.sent = 0; run = true; } }, { key: 'again', type: 'button', label: '收回重送', act: l => { run = false; l.p.sent = 0; } }],
    onParam(k) { if (k.includes('art') && lab.p.art) { pic = load(lab.p.art); lab.p.sent = 0; run = false; lab.painted = false; } }, reset() { pic = load(lab.p.art || 'heart'); run = false; lab.painted = false; },
    update(dt) { if (!run) return; acc += dt * 46; while (acc >= 1) { acc -= 1; if (lab.p.sent < N) lab.p.sent++; else { run = false; acc = 0; WL.beep(880, .2); } } },
    draw(g, W, H) {
      const s = W < 520, bw = Math.min(W * .41, 330), c = bw / (FW + 2), gh = c * FH, x1 = W * .04 + c, x2 = W - W * .04 - bw + c, y = s ? 94 : 122, cr = Math.min(FH - 1, Math.floor(Math.max(0, lab.p.sent - (run || !lab.p.sent ? 0 : 1)) / FW)); geo = { x1, y, c };
      const box = (x, name, val) => {
        g.beginPath(); g.roundRect(x - c, y - c, bw, gh + c * 2, 16); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#A9A1F2'; g.stroke();
        for (let i = 0; i < N; i++) { const v = val(i); g.fillStyle = v == null ? '#EEF0F8' : v ? '#2B2C40' : '#fff'; g.fillRect(x + (i % FW) * c, y + Math.floor(i / FW) * c, c, c); g.strokeStyle = '#D9DEEE'; g.lineWidth = 1; g.strokeRect(x + (i % FW) * c, y + Math.floor(i / FW) * c, c, c); }
        pen.pill(g, name, x - c + bw / 2, y - c - (s ? 14 : 20), C.brand, '#fff', s ? 13 : 16);
      };
      box(x1, '寄出', i => pic[i]); box(x2, '收到', i => i < lab.p.sent ? pic[i] : null);
      if (lab.p.sent < N || run) { g.strokeStyle = C.orange; g.lineWidth = 3.5; g.strokeRect(x1 - 1, y + cr * c, c * FW + 2, c); g.strokeRect(x2 - 1, y + cr * c, c * FW + 2, c); }
      const by = y + gh + c + (s ? 34 : 56), px = x1 - c + bw / 2, qx = x2 - c + bw / 2;
      g.beginPath(); g.moveTo(px, y + gh + c); g.lineTo(px, by); g.lineTo(qx, by); g.lineTo(qx, y + gh + c); g.strokeStyle = '#4A4F78'; g.lineWidth = 5; g.stroke();
      if (run) for (let i = 0; i < 6; i++) { const f = ((performance.now() / 900 + i / 6) % 1), v = pic[Math.min(N - 1, lab.p.sent + i)]; pen.pill(g, v + '', px + (qx - px) * f, by, v ? C.orange : '#fff', v ? '#fff' : C.ink, 14); }
      if (lab.on('bits')) { const R = row(cr), w = Math.min((W - 32) / FW, 40), bx = W / 2 - w * FW / 2, yy = by + (s ? 26 : 36); R.forEach((v, i) => { const sent = cr * FW + i < lab.p.sent; g.beginPath(); g.roundRect(bx + i * w + 2, yy, w - 4, s ? 28 : 38, 8); g.fillStyle = v ? '#2B2C40' : '#fff'; g.fill(); g.strokeStyle = sent ? C.orange : '#C6CEE6'; g.lineWidth = 2; g.stroke(); pen.text(g, v + '', bx + i * w + w / 2, yy + (s ? 14 : 20), { align: 'center', size: s ? 14 : 19, w: 800, color: v ? '#fff' : C.ink, halo: false }); });
        if (lab.on('rle')) pen.text(g, `第 ${cr + 1} 列也可以寫成：` + runs(cr).slice(0, 7).map(x => `${x[1]} 個 ${x[0]}`).join('、') + (runs(cr).length > 7 ? '…' : ''), W / 2, yy + (s ? 46 : 62), { align: 'center', size: s ? 13 : 17, w: 700, color: '#B23F12' }); }
      if (!s && H > 480) WL.drawBird(g, run ? 'wow' : lab.p.sent >= N ? 'joy' : 'happy', W / 2, by - 4, Math.min(92, W * .12));
    },
    cell(x, y) { if (!geo) return -1; const cx = Math.floor((x - geo.x1) / geo.c), cy = Math.floor((y - geo.y) / geo.c); return cx >= 0 && cx < FW && cy >= 0 && cy < FH ? cy * FW + cx : -1; },
    spot: () => geo && [geo.x1 + geo.c * 3.5, geo.y + geo.c * .5, geo.c, geo.c],
    /** 示範畫一筆：由左到右一道弧 */
    path: () => geo ? [[3, 4], [4, 6], [6, 7], [9, 7], [11, 6], [12, 4]].map(([a, b]) => [geo.x1 + geo.c * (a + .5), geo.y + geo.c * (b + .5), geo.c]) : [[0, 0, 10]],
    hover: (x, y) => lab.on('draw') && lab.cell(x, y) >= 0,
    down(x, y) { const i = lab.on('draw') ? lab.cell(x, y) : -1; if (i < 0) return false; pen1 = pic[i] ^ 1; pic[i] = pen1; lab.p.sent = 0; run = false; lab.p.art = null; lab.painted = true; return true; }, move(x, y) { const i = lab.cell(x, y); if (i >= 0) pic[i] = pen1; },
    readouts: () => [['已經送出', lab.p.sent + ' 個', C.brand, 'cnt'], ['整張圖要送', N + ' 個', C.muted, 'all'], ['黑色的格子', pic.reduce((a, b) => a + b, 0) + ' 格', '#B23F12', 'blk']], describe: () => `傳真機已經送出 ${lab.p.sent} 個 0 和 1，共 ${N} 個`,
  });
  return lab;
};
