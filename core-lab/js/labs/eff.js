/*
 * 能量轉換的效率。one：一次轉換；two：兩次轉換連在一起；pump：抽蓄發電；fridge：熱自己往哪邊流。
 * 模型：有效輸出 = 輸入 × 各級效率相乘，其餘變成廢熱。效率數值為示意，可自行調整。
 */
WL.labs.eff = () => {
  const { C, pen, clamp } = WL; let t = 0, w = 0, d = 0;
  const lab = WL.lab({
    note: '效率的數值是示意用的，可以自己調。畫面中橘色是有用的能量，紅色是變成熱散掉的能量。',
    p: { mode: 'one', e1: 50, e2: 50, on: false, fridge: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['one', '轉換一次'], ['two', '轉換兩次'], ['pump', '抽蓄發電'], ['cool', '冷和熱']] },
      { key: 'e1', type: 'range', label: '第一次轉換的效率', min: 10, max: 100, step: 10, unit: '%', color: C.orange },
      { key: 'e2', type: 'range', label: '第二次轉換的效率', min: 10, max: 100, step: 10, unit: '%', color: C.orange },
      { key: 'on', type: 'toggle', label: '接上電（冰箱的壓縮機）' },
    ],
    out: () => lab.p.mode === 'one' ? lab.p.e1 : lab.p.e1 * lab.p.e2 / 100, gap: () => d,
    reset() { d = lab.p.fridge ? 1 : 0; w = 0; }, onParam(k) { if (k.includes('mode')) { d = 0; } if (k.includes('fridge') && lab.p.fridge) d = 1; },
    update(dt) { t += dt; w += dt; if (lab.p.mode === 'cool') d = clamp(d + (lab.p.on ? -1 : 1) * dt * .22, -.6, 1); },
    draw(g, W, H) {
      const s = W < 520, cy = H * .47;
      if (lab.p.mode === 'cool') { const f = 1 - Math.max(0, d), hot = 30 - 5 * Math.max(0, d) + (d < 0 ? -d * 10 : 0), cold = 20 + 5 * Math.max(0, d) + (d < 0 ? d * 10 : 0), bw = W * .3, y0 = H * .3, h = H * .42; tone = v => { const k = clamp((v - 14) / 22, 0, 1); return `rgb(${Math.round(160 + 95 * k)},${Math.round(205 - 25 * k)},${Math.round(255 - 105 * k)})`; }, fr = lab.p.fridge; [[W * .12, fr ? '廚房（外面）' : '左邊', hot], [W * .58, fr ? '冰箱裡面' : '右邊', cold]].forEach(([x, n, v], i) => { const v0 = fr ? 25 : i ? 20 : 30; if (Math.abs(v - v0) > .6) pen.text(g, `原本 ${v0} °C`, x + bw / 2, y0 - 18, { align: 'center', size: 14, w: 700, color: C.muted }); g.fillStyle = tone(v); g.beginPath(); g.roundRect(x, y0, bw, h, 16); g.fill(); g.lineWidth = 3; g.strokeStyle = '#7E88A8'; g.stroke(); pen.text(g, n, x + bw / 2, y0 + h * .35, { align: 'center', size: 15, w: 700, halo: false }); pen.text(g, v.toFixed(0) + ' °C', x + bw / 2, y0 + h * .62, { align: 'center', size: 24, w: 800, halo: false }); }); const xa = W * .43, xb = W * .57; if (lab.p.on) { pen.arrow(g, xb, y0 + h / 2, xa, y0 + h / 2, C.blue, 9); if (lab.on('lbl')) pen.text(g, '用電把熱從裡面搬到外面', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: C.blue }); } else if (d < .98) { pen.arrow(g, xa, y0 + h / 2, xb, y0 + h / 2, '#C43D3D', 9); if (lab.on('lbl')) pen.text(g, '熱自己流過去', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: '#C43D3D' }); } else if (lab.on('lbl')) pen.text(g, '一樣溫，不再流了', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: C.muted }); return; }
      const two = lab.p.mode !== 'one', T = lab.p.mode === 'pump' ? ['離峰的電', '山上的水', '尖峰的電'] : two ? ['燃料', '機械能', '電能'] : ['輸入', '有用的輸出'], h0 = Math.min(110, H * .24), x = two ? [W * .1, W * .42, W * .76] : [W * .14, W * .64], e = [1, lab.p.e1 / 100, lab.p.e1 * lab.p.e2 / 1e4], nw = s ? 46 : 62;
      for (let i = 0; i < x.length - 1; i++) { const a = h0 * e[i], b = h0 * e[i + 1], xa = x[i] + nw, xb = x[i + 1], top = cy - h0 / 2; g.beginPath(); g.moveTo(xa, top); g.lineTo(xb, top); g.lineTo(xb, top + b); g.lineTo(xa, top + b); g.closePath(); g.fillStyle = 'rgba(255,160,80,.55)'; g.fill(); if (a - b > .5) { const xm = xa + (xb - xa) * .55, wd = Math.max(5, (a - b) * .7); g.beginPath(); g.moveTo(xa, top + b); g.lineTo(xm - 10, top + b); g.quadraticCurveTo(xm + wd, top + b, xm + wd, H * .74); g.lineTo(xm, H * .74); g.quadraticCurveTo(xm, top + a, xm - 16, top + a); g.lineTo(xa, top + a); g.closePath(); g.fillStyle = 'rgba(196,61,61,.42)'; g.fill(); pen.text(g, '廢熱', xm + wd / 2, H * .74 + 16, { align: 'center', size: 14, w: 700, color: '#C43D3D' }); if (lab.on('num')) pen.text(g, ((e[i] - e[i + 1]) * 100).toFixed(0) + ' J', xm + wd / 2, H * .74 + 37, { align: 'center', size: 16, w: 800, color: '#C43D3D' }); } for (let k = 0; k < 3; k++) { const q = ((t * .35 + k / 3) % 1); pen.dot(g, xa + (xb - xa) * q, top + b / 2, 4, '#fff'); } }
      x.forEach((X, i) => { const h = Math.max(8, h0 * e[i]); g.fillStyle = [C.brand, two && i === 1 ? C.blue : C.orange, C.orange][i]; g.beginPath(); g.roundRect(X, cy - h0 / 2, nw, h, 8); g.fill(); pen.text(g, T[i], X + nw / 2, cy - h0 / 2 - 18, { align: 'center', size: s ? 13 : 15, w: 700 }); if (i === 0 || lab.on('num')) pen.text(g, (e[i] * 100).toFixed(0) + ' J', X + nw / 2, cy - h0 / 2 + Math.max(h / 2, 8), { align: 'center', size: h > 20 ? 16 : 13, w: 800, color: h > 20 ? '#fff' : C.ink, halo: h > 20 ? false : undefined }); });
    },
    readouts: () => lab.p.mode === 'cool' ? [] : [['輸入', '100 J', C.brand, 'aR'], ['有用的輸出', lab.out().toFixed(0) + ' J', '#C2491A', 'oR'], ['總效率', lab.out().toFixed(0) + ' %', C.blue, 'eR']],
    describe: () => lab.p.mode === 'cool' ? '冷熱兩邊的溫度。' : `輸入 100 焦耳，有用的輸出 ${lab.out().toFixed(0)} 焦耳。`,
  });
  return lab;
};
