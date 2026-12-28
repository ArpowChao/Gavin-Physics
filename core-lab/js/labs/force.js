/*
 * 第 3 關：力與加速度。推車、改質量，看每一秒的速率怎麼變；另有兩人互推的模式。
 * 模型：a = 合力 / m；動摩擦力固定 2 N，方向和運動相反。互推時兩人受力等大反向，作用 0.5 秒（畫面放慢 4 倍）。
 */
WL.labs.force = () => {
  const { C, pen, clamp } = WL, TM = 4, FR = 2, PF = 6, PT = .5; let t = 0, x = 0, v = 0, rec = [], hold = 0;
  const lab = {
    note: '每次實驗跑 4 秒，下面的長條是每一秒的速率。摩擦力打開時固定是 2 N。為了好算，只算箱子的質量，車和水宮鳥當作沒有重量。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { R: 4, L: 0, m: 2, v0: 0, fric: false, mode: 'cart', m1: 1, m2: 2, hold: false }, seen: {},
    controls: [
      { key: 'R', type: 'range', label: '向右的力', min: 0, max: 20, step: 1, unit: 'N', color: C.orange },
      { key: 'L', type: 'range', label: '向左的力', min: 0, max: 20, step: 1, unit: 'N', color: C.blue },
      { key: 'm', type: 'range', label: '車子的質量 m', min: 1, max: 4, step: 1, unit: 'kg', color: C.brand },
      { key: 'v0', type: 'range', label: '一開始的速度', min: 0, max: 6, step: 1, unit: 'm/s', color: C.brand },
      { key: 'fric', type: 'toggle', label: '地面有摩擦' },
      { key: 'm2', type: 'range', label: '右邊的人的質量', min: 1, max: 4, step: 1, unit: '份', teach: true },
      { key: 'go', type: 'button', label: '再跑一次', act: l => l.go() },
    ],
    net: () => lab.p.R - lab.p.L,
    acc() { let F = lab.net(); if (lab.p.fric) { if (Math.abs(v) > .02) F -= Math.sign(v) * FR; else F = Math.abs(F) <= FR ? 0 : F - Math.sign(F) * FR; } return F / lab.p.m; },
    go() { hold = 0; t = 0; x = 0; v = lab.p.v0; rec = [v]; },
    reset() { lab.go(); }, onParam() { lab.go(); },
    speed: () => v, over: () => t >= (lab.p.mode === 'pair' ? 2.2 : TM) - 1e-6,   // 留一點餘裕，避免浮點誤差讓時間永遠差一點點
    update(dt) {
      // 互推：推的那一刻放慢 4 倍，滑開後停一下再重播，讓人看清楚力出現的時間
      if (lab.p.mode === 'pair') { if (t >= 2.4 - 1e-6) { hold += dt; if (hold > 1.2) lab.go(); return; } if (lab.p.hold && t >= PT * .5) return; if (t < PT) dt *= .25; }
      const end = lab.p.mode === 'pair' ? 2.4 : TM; if (t >= end - 1e-6) return; const n = 4, h = Math.min(dt, end - t) / n;
      for (let i = 0; i < n; i++) { const a = lab.acc(), v1 = v + a * h; if (lab.p.fric && v && Math.sign(v1) !== Math.sign(v) && Math.abs(lab.net()) <= FR) v = 0; else v = v1; x += v * h; t += h; }
      if (lab.p.mode === 'cart' && Math.floor(t + 1e-6) >= rec.length) rec.push(v - lab.acc() * (t - rec.length) * (v ? 1 : 0));
    },
    draw(g, W, H) {
      if (lab.p.mode === 'pair') return lab.pair(g, W, H);
      const s = W < 520, gy = H * (lab.on('bars') ? .5 : .62), cx = W * (s ? .5 : .46), sc = 34;
      g.fillStyle = lab.p.fric ? '#D9CDBB' : '#CFE4FF'; g.fillRect(0, gy, W, H * .06); pen.line(g, 0, gy, W, gy, lab.p.fric ? '#A08B6C' : '#8DB6EE', 3);
      const off = ((x * sc) % 60 + 60) % 60; for (let q = -off - 60; q < W + 60; q += 60) { lab.p.fric ? [0, 18, 37].forEach((d, i) => pen.dot(g, q + d, gy + 9 + (i % 2) * 7, 2.6, '#A08B6C')) : pen.line(g, q, gy + 12, q + 26, gy + 12, '#fff', 3); }
      pen.text(g, lab.p.fric ? '有摩擦的地面' : '光滑的冰面', s ? W - 14 : 16, gy + H * .06 + 15, { align: s ? 'right' : 'left', size: 13, color: C.muted });
      // 車：貨物數 = 質量
      const cw = s ? 104 : 132, by = gy - 14; g.fillStyle = '#4133C4'; g.beginPath(); g.roundRect(cx - cw / 2, by - 16, cw, 15, 6); g.fill();
      [-.32, .32].forEach(k => { const X = cx + k * cw; pen.dot(g, X, gy - 8, 9, C.ink); const th = x * sc / 9; pen.line(g, X - 5 * Math.cos(th), gy - 8 - 5 * Math.sin(th), X + 5 * Math.cos(th), gy - 8 + 5 * Math.sin(th), '#fff', 2.5); });
      for (let i = 0; i < lab.p.m; i++) { const bz = s ? 29 : 36, X = cx - cw / 2 + (s ? 3 : 8) + (i % 2) * (bz + 2), Y = by - 48 - Math.floor(i / 2) * 32; const G = g.createLinearGradient(X, Y, X, Y + 30); G.addColorStop(0, '#FFC79C'); G.addColorStop(1, '#F07F45'); g.fillStyle = G; g.strokeStyle = '#A84A1C'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(X, Y, bz, 30, 5); g.fill(); g.stroke(); pen.text(g, s ? '1kg' : '1 kg', X + bz / 2, Y + 16, { align: 'center', size: s ? 12 : 13, w: 700, color: '#5E2508', halo: false }); }
      WL.drawBird(g, Math.abs(v) > 7 ? 'wow' : 'happy', cx + cw * (s ? .32 : .27), by - 14, s ? 44 : 60);
      const ay = by - 8, fs = s ? 5.5 : 8; if (lab.p.R) { pen.arrow(g, cx + cw / 2, ay, cx + cw / 2 + 4 + lab.p.R * fs, ay, '#B23F12', 6); pen.text(g, lab.p.R + ' N', cx + cw / 2 + 12, ay - 18, { size: 15, w: 700, color: '#B23F12' }); }
      if (lab.p.L) { pen.arrow(g, cx - cw / 2, ay, cx - cw / 2 - 4 - lab.p.L * fs, ay, '#1F3AA8', 6); pen.text(g, lab.p.L + ' N', cx - cw / 2 - 12, ay - 18, { align: 'right', size: 15, w: 700, color: '#1F3AA8' }); }
      if (lab.p.fric && Math.abs(v) > .02 && lab.on('fr')) { const d = -Math.sign(v); pen.arrow(g, cx + d * cw * .39, gy - 1, cx + d * (cw * .39 + 4 + FR * fs), gy - 1, '#7A5A2E', 6); pen.text(g, '摩擦力 2 N', cx + d * (cw * .39 + 12 + FR * fs), gy - 4, { align: d < 0 ? 'right' : 'left', size: 13, w: 700, color: '#7A5A2E' }); }
      if (lab.on('net')) { const F = lab.net(); pen.pill(g, F ? `合力 ${Math.abs(F)} N ${F > 0 ? '→' : '←'}` : '合力 0', s ? W - 74 : W / 2, s ? 76 : 92, F ? C.orange : C.ink, F ? C.ink : '#fff', 16); }
      if (!lab.on('bars')) return;
      // 每秒速率長條
      const y1 = H - 30, y0 = H * .645, bw = Math.min(64, (W - 90) / 6), bx = (W - 5 * bw - 4 * 14) / 2, mx = 16; pen.line(g, bx - 14, y1, bx + 5 * bw + 70, y1, '#8993B0', 2);
      if (lab.see && lab.on('was')) for (let i = 0; i <= TM; i++) { const h = Math.min(1, lab.p.v0 / mx) * (y1 - y0); g.setLineDash([5, 5]); g.strokeStyle = '#5B6685'; g.lineWidth = 2; g.beginPath(); g.roundRect(bx + i * (bw + 14), y1 - h, bw, h, [7, 7, 0, 0]); g.stroke(); g.setLineDash([]); }
      for (let i = 0; i <= TM; i++) { const X = bx + i * (bw + 14), r = rec[i]; pen.text(g, i + ' 秒', X + bw / 2, y1 + 14, { align: 'center', size: 13, color: C.muted }); if (r == null) continue; const h = Math.min(1, Math.abs(r) / mx) * (y1 - y0); g.fillStyle = i === rec.length - 1 ? C.orange : C.brandSoft; g.beginPath(); g.roundRect(X, y1 - Math.max(3, h), bw, Math.max(3, h), [7, 7, 0, 0]); g.fill(); pen.text(g, Math.abs(r).toFixed(1), X + bw / 2, y1 - Math.max(3, h) - 12, { align: 'center', size: 14, w: 700 }); }
      pen.text(g, '每秒的速率 (m/s)', bx - 14, y0 - 6, { size: 13, w: 700, color: C.muted });
    },
    pair(g, W, H) {
      const gy = H * .62, cx = W / 2, { m1, m2 } = lab.p, k = Math.min(t, PT), xs = m => .5 * PF / m * k * k + (t > PT ? PF / m * PT * (t - PT) : 0), u = Math.min(W * .042, 34), a = cx - 46 - xs(m1) * u, b = cx + 46 + xs(m2) * u, sz = m => 64 + m * 16;
      g.fillStyle = '#CFE4FF'; g.fillRect(0, gy, W, H * .07); pen.line(g, 0, gy, W, gy, '#8DB6EE', 3); pen.text(g, '光滑的冰面', 16, gy + H * .07 + 15, { size: 13, color: C.muted });
      const push = t < PT; WL.drawBird(g, push ? 'oops' : 'wow', a, gy, sz(m1)); WL.drawBird(g, push ? 'oops' : 'happy', b, gy, sz(m2));
      pen.text(g, `${m1} 份重`, a, gy - sz(m1) - 8, { align: 'center', size: 14, w: 700 }); pen.text(g, `${m2} 份重`, b, gy - sz(m2) - 8, { align: 'center', size: 14, w: 700 });
      // 力只在互推的時候存在，畫在各自的身上；分開之後就沒有了
      if (push && lab.on('pairF')) [[a, m1, -1, '#B23F12', '左邊受到的力'], [b, m2, 1, '#1F3AA8', '右邊受到的力']].forEach(([X, m, d, col, name]) => { const y = gy - sz(Math.min(m1, m2)) * .42, x0 = X + d * sz(m) * .4, l = Math.min(84, W * .24); pen.arrow(g, x0, y, x0 + d * l, y, col, 7); pen.text(g, name, x0 + d * 4, y - 20, { align: d < 0 ? 'right' : 'left', size: 13, w: 700, color: col }); });
      if (!push && lab.on('pairV')) { pen.text(g, `${(PF / m1 * PT).toFixed(1)} m/s`, a, gy - 34 - sz(m1), { align: 'center', size: 15, w: 700, color: '#B23F12' }); pen.text(g, `${(PF / m2 * PT).toFixed(1)} m/s`, b, gy - 34 - sz(m2), { align: 'center', size: 15, w: 700, color: '#1F3AA8' }); }
      if (push) pen.pill(g, '互推！', cx, gy - 150, C.yellow, C.ink, 16);
    },
    readouts: () => lab.p.mode === 'pair' ? [] : [['合力', Math.abs(lab.net()) + ' N' + (lab.net() ? (lab.net() > 0 ? '（向右）' : '（向左）') : ''), '#C2491A', 'netR'], ['加速度 a', (lab.p.fric ? lab.acc() : lab.net() / lab.p.m).toFixed(1).replace('-', '−') + ' m/s²', C.brand, 'aR'], ['現在速率', Math.abs(v).toFixed(1) + ' m/s', C.blue, 'vR']],
    describe: () => lab.p.mode === 'pair' ? '兩個人在冰上互推。' : `質量 ${lab.p.m} 公斤的車，向右 ${lab.p.R} 牛頓、向左 ${lab.p.L} 牛頓，速率 ${Math.abs(v).toFixed(1)} 公尺每秒。`,
  };
  return lab;
};
