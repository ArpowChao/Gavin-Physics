/*
 * 單位與數量級。zoom：以 10 的次方放大縮小；order：對數尺上判斷數量級；unit：基本單位與導出單位。
 * 尺寸取常用的數量級：原子核 10⁻¹⁵、原子 10⁻¹⁰、細胞 10⁻⁵、硬幣 10⁻²、水宮鳥 10⁰、操場 10²、地球 10⁷、地球到太陽 10¹¹、銀河系 10²¹ 公尺。
 */
WL.labs.scale = () => {
  const { C, pen, clamp, sup } = WL; let t = 0, z = 0;
  const OBJ = [
    [-15, '原子核', (g, r) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = r * .62 * Math.sqrt(i / 12); pen.dot(g, q * Math.cos(a), q * Math.sin(a), r * .3, i % 2 ? '#FF793F' : '#9AA5C6', '#fff'); } }],
    [-10, '原子', (g, r) => { const G = g.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, 'rgba(57,95,233,.75)'); G.addColorStop(.6, 'rgba(57,95,233,.3)'); G.addColorStop(1, 'rgba(57,95,233,.05)'); pen.dot(g, 0, 0, r, G); pen.dot(g, 0, 0, Math.max(1.5, r * .02), '#FF793F'); }],
    [-5, '細胞', (g, r) => { g.beginPath(); for (let a = 0; a < 6.4; a += .2) { const q = r * (1 + .05 * Math.sin(a * 5 + t)); g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fillStyle = '#FFD9CC'; g.fill(); g.lineWidth = Math.max(1, r * .04); g.strokeStyle = '#F07F45'; g.stroke(); pen.dot(g, r * .15, -r * .1, r * .32, '#F2A183'); }],
    [-2, '硬幣', (g, r) => { pen.dot(g, 0, 0, r, '#D9A441'); g.beginPath(); g.arc(0, 0, r * .84, 0, 7); g.lineWidth = Math.max(1, r * .05); g.strokeStyle = '#9C7020'; g.stroke(); if (r > 20) pen.text(g, '1', 0, 0, { align: 'center', size: r, w: 800, color: '#9C7020', halo: false }); }],
    [0, '水宮鳥', (g, r) => WL.drawBird(g, 'happy', 0, r, r * 2.1)],
    [2, '操場', (g, r) => { g.beginPath(); g.roundRect(-r, -r * .55, r * 2, r * 1.1, r * .55); g.fillStyle = '#E98A5A'; g.fill(); g.beginPath(); g.roundRect(-r * .78, -r * .35, r * 1.56, r * .7, r * .35); g.fillStyle = '#7CC46B'; g.fill(); }],
    [7, '地球', (g, r) => { const G = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); G.addColorStop(0, '#BFE4FF'); G.addColorStop(.5, '#4C9BFF'); G.addColorStop(1, '#1B3F9E'); pen.dot(g, 0, 0, r, G); }],
    [11, '地球到太陽的距離', (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 2.5; g.strokeStyle = '#8D97B4'; g.stroke(); pen.dot(g, 0, 0, Math.max(3, r * .06), '#FFC83D'); pen.dot(g, r * Math.cos(t * .5), r * Math.sin(t * .5), Math.max(2, r * .03), '#395FE9'); }],
    [21, '銀河系', (g, r) => { for (let i = 0; i < 160; i++) { const a = i / 13 + (i % 2) * Math.PI + t * .1, q = r * Math.sqrt(i / 160); pen.dot(g, q * Math.cos(a), q * .5 * Math.sin(a), Math.max(1, r * .018), i % 3 ? '#8E84F2' : '#F0A43C'); } pen.dot(g, 0, 0, r * .12, '#FFC83D'); }],
  ];
  const BASE = [['長度', 'm'], ['質量', 'kg'], ['時間', 's'], ['電流', 'A'], ['溫度', 'K'], ['物質量', 'mol'], ['光強度', 'cd']];
  const lab = WL.lab({
    note: '圖中的框每調 1 格，寬度就差 10 倍。物體大小只取數量級，不是精確數值。',
    p: { mode: 'zoom', n: 0, a: 2 },
    controls: [
      { key: 'n', type: 'range', label: '框的寬度是 10 的幾次方公尺', min: -15, max: 21, step: 1, color: C.brand, fmt: v => '10' + sup(v) + ' m' },
      { key: 'a', type: 'range', label: '前面的數字 a', min: 1, max: 9.9, step: .1, color: C.orange, teach: true },
      { key: 'mode', type: 'seg', label: '實驗台', options: [['zoom', '放大縮小'], ['order', '數量級'], ['unit', '單位']] },
    ],
    reset() { z = lab.p.n; }, z: () => z,
    near: () => OBJ.find(o => o[0] === lab.p.n),
    update(dt) { t += dt; z += clamp(lab.p.n - z, -dt * 7, dt * 7); if (Math.abs(lab.p.n - z) < .01) z = lab.p.n; },
    draw(g, W, H) {
      if (lab.p.mode === 'order') return lab.order(g, W, H); if (lab.p.mode === 'unit') return lab.unit(g, W, H); if (lab.p.mode === 'cmp') return lab.cmp(g, W, H);
      const s = W < 520, cx = W / 2, cy = H * (s ? .57 : .53), R = Math.min(W * .3, H * (s ? .26 : .3));
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      [...OBJ].reverse().forEach(([e, name, f]) => { const r = R * Math.pow(10, e - z) * .95; if (r < 2 || r > W * 6) return; g.save(); g.translate(cx, cy); g.globalAlpha = clamp(1.5 - Math.log10(r / R) * 1.8, 0, 1); f(g, r); g.restore(); });
      g.restore();
      g.setLineDash([7, 7]); g.strokeStyle = C.brand; g.lineWidth = 2.5; g.strokeRect(cx - R, cy - R, R * 2, R * 2); g.setLineDash([]);
      pen.dim(g, cx - R, cy + R + 20, cx + R, cy + R + 20, `框的寬度 10${sup(Math.round(z))} 公尺`, C.brand, { side: 18 });
      const o = lab.near(); if (o && lab.on('name') && z === lab.p.n) pen.pill(g, o[1], cx, cy - R - 20, C.orange, C.ink, 16);
      if (!s) { const x = W - 46, y0 = H * .2, y1 = H * .88; pen.line(g, x, y0, x, y1, '#C9D2EE', 4); for (let e = -15; e <= 21; e += 6) pen.text(g, '10' + sup(e), x - 12, y1 - (e + 15) / 36 * (y1 - y0), { align: 'right', size: 13, color: C.muted }); pen.dot(g, x, y1 - (z + 15) / 36 * (y1 - y0), 8, C.brand, '#fff'); }
    },
    /** 原子和原子核並排，中間一次一次除以 10 */
    cmp(g, W, H) {
      const s = W < 520, y = H * .36, r = Math.min(W * .15, H * .2), xa = W * .2, xb = W * .8, y2 = H * .76, x0 = W * .09, x1 = W * .91, u = (x1 - x0) / 5;
      const at = (i, x, q) => { g.save(); g.translate(x, y); OBJ[i][2](g, q); g.restore(); }; at(1, xa, r); at(0, xb, r * .8);
      pen.text(g, '原子', xa, y - r - 18, { align: 'center', size: 17, w: 800 }); pen.text(g, '原子核（放大來看）', xb, y - r - 18, { align: 'center', size: s ? 13 : 17, w: 800 });
      const d = lab.on('done'); pen.text(g, d ? '差 100000 倍' : '差幾倍？', W / 2, y, { align: 'center', size: s ? 16 : 22, w: 800, color: '#B23F12' });
      for (let i = 0; i <= 5; i++) { const x = x0 + i * u; pen.dot(g, x, y2, 8, i === 0 || i === 5 ? C.orange : C.brand, '#fff'); pen.text(g, '10' + sup(-10 - i), x, y2 + 26, { align: 'center', size: s ? 13 : 16, w: 700 }); if (i < 5) { pen.arrow(g, x + 12, y2, x + u - 12, y2, '#A9A1F2', 4); pen.text(g, '÷10', x + u / 2, y2 - 18, { align: 'center', size: s ? 13 : 15, w: 700, color: C.brand }); } }
      pen.text(g, '原子', x0, y2 + 48, { align: 'center', size: 13, color: C.muted }); pen.text(g, '原子核', x1, y2 + 48, { align: 'center', size: 13, color: C.muted });
    },
    order(g, W, H) {
      const x0 = W * .1, x1 = W * .9, y = H * .56, X = v => x0 + Math.log10(v) * (x1 - x0), a = lab.p.a, up = a >= Math.sqrt(10);
      if (lab.on('side')) { g.fillStyle = 'rgba(57,95,233,.12)'; g.fillRect(x0, y - 60, X(Math.sqrt(10)) - x0, 60); g.fillStyle = 'rgba(255,121,63,.16)'; g.fillRect(X(Math.sqrt(10)), y - 60, x1 - X(Math.sqrt(10)), 60); }
      pen.line(g, x0, y, x1, y, '#5B6685', 4); for (let v = 1; v <= 10; v++) { pen.line(g, X(v), y, X(v), y + 10, '#5B6685', 2.5); pen.text(g, v + '', X(v), y + 25, { align: 'center', size: 14, w: v === 1 || v === 10 ? 800 : 600 }); }
      if (lab.on('mid')) { const m = X(Math.sqrt(10)); pen.line(g, m, y - 74, m, y + 44, '#C43D3D', 2.5, [5, 5]); pen.text(g, '正中間 3.16', m, y + 58, { align: 'center', size: 14, w: 700, color: '#C43D3D' }); }
      pen.dot(g, X(a), y, 11, C.orange, '#fff'); pen.text(g, `${a.toFixed(1)} × 10⁸`, X(a), y - 28, { align: 'center', size: 18, w: 800 });
      if (lab.on('side')) pen.pill(g, `比較靠近 ${up ? '10⁹' : '10⁸'}`, W / 2, H * .3, up ? C.orange : C.blue, up ? C.ink : '#fff', 17);
      pen.text(g, '10⁸', x0, y + 48, { align: 'center', size: 15, w: 700, color: C.muted }); pen.text(g, '10⁹', x1, y + 48, { align: 'center', size: 15, w: 700, color: C.muted });
    },
    unit(g, W, H) {
      const s = W < 520, n = s ? 4 : 7, w = Math.min(92, (W - 40) / n - 8), h = 74, x0 = (W - n * (w + 8) + 8) / 2, y0 = s ? 78 : H * .24;
      pen.text(g, '七個基本單位', W / 2, y0 - 18, { align: 'center', size: 15, w: 700, color: C.muted });
      BASE.forEach(([a, b], i) => { const x = x0 + (i % n) * (w + 8), y = y0 + Math.floor(i / n) * (h + 8), hot = i < 3 && lab.on('hot') || i === 1 && lab.on('kg'); g.beginPath(); g.roundRect(x, y, w, h, 14); g.fillStyle = hot ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = hot ? C.orange : C.line; g.stroke(); pen.text(g, b, x + w / 2, y + 28, { align: 'center', size: 21, w: 800, halo: false, color: hot ? '#B23F12' : C.brand }); pen.text(g, a, x + w / 2, y + 55, { align: 'center', size: 13, halo: false, color: C.muted }); });
      if (lab.see && lab.on('kg')) { const y = H * (s ? .76 : .7), x = W * .28, w2 = s ? 54 : 74, h2 = s ? 60 : 78, nw = lab.on('h'); const M = g.createLinearGradient(x - w2 / 2, 0, x + w2 / 2, 0); M.addColorStop(0, '#8993B0'); M.addColorStop(.4, '#F3F5FA'); M.addColorStop(1, '#7E88A8'); g.fillStyle = M; g.beginPath(); g.roundRect(x - w2 / 2, y - h2 / 2, w2, h2, 6); g.fill(); g.lineWidth = 2; g.strokeStyle = '#5B6685'; g.stroke();
        pen.text(g, '以前：一塊金屬', x, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); pen.arrow(g, W * .42, y, W * .56, y, C.brand, 6); g.beginPath(); g.roundRect(W * .72 - 62, y - h2 / 2, 124, h2, 16); g.fillStyle = nw ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = nw ? C.orange : C.line; g.stroke(); pen.text(g, nw ? 'h' : '？', W * .72, y, { align: 'center', size: 34, w: 800, color: '#B23F12', halo: false }); pen.text(g, nw ? '現在：普朗克常數' : '現在', W * .72, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); }
      if (lab.on('der')) { const y = s ? H * .74 : H * .68; pen.text(g, '1 牛頓（N）', W / 2, y - 26, { align: 'center', size: 17, w: 700 }); pen.pill(g, 'kg × m ÷ s²', W / 2, y + 12, C.orange, C.ink, 20); }
    },
    readouts: () => lab.p.mode === 'zoom' ? [['框的寬度', '10' + sup(lab.p.n) + ' m', C.brand, 'nR'], ['差不多大的東西', (lab.near() || [0, '—'])[1], '#C2491A', 'oR']] : [],
    describe: () => lab.p.mode === 'zoom' ? `框的寬度是 10 的 ${lab.p.n} 次方公尺${lab.near() ? '，差不多是' + lab.near()[1] : ''}。` : lab.p.mode === 'order' ? `數字 ${lab.p.a} 乘以 10 的 8 次方，在對數尺上的位置。` : '七個國際單位制的基本單位。',
  });
  return lab;
};
