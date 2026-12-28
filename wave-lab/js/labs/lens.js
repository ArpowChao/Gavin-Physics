/*
 * 第 5 關：薄透鏡成像。拖曳水宮鳥改變物距。
 * 模型：薄透鏡公式 1/p + 1/q = 1/f，近軸光線；凹透鏡取 f < 0。
 */
WL.labs.lens = () => {
  const { C, pen, clamp } = WL, X = 80, HO = 10;
  let t = 0, geo, dx = 0;
  const lab = {
    note: '薄透鏡與近軸光線的理想情形。上下和左右的比例不同，光線的交點仍然正確。',
    p: { type: 'convex', f: 20, p: 35 }, seen: {}, pick: null,
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    reset() { lab.pick = null; },
    controls: [
      { key: 'p', type: 'range', label: '物距 p（水宮鳥到透鏡）', min: 5, max: 70, step: 1, unit: 'cm', color: C.orange },
      { key: 'f', type: 'range', label: '焦距大小 f', min: 10, max: 30, step: 1, unit: 'cm', color: C.brand },
      { key: 'type', type: 'seg', label: '透鏡種類', options: [['convex', '凸透鏡'], ['concave', '凹透鏡']] },
    ],
    calc() { const f = lab.p.type === 'convex' ? lab.p.f : -lab.p.f, d = lab.p.p - f; if (Math.abs(d) < 1e-6) return { f, q: Infinity, m: Infinity }; const q = lab.p.p * f / d; return { f, q, m: -q / lab.p.p }; },
    kind() { const c = lab.calc(); if (!isFinite(c.q)) return '光線平行，不成像'; const s = Math.abs(c.m); return (c.m < 0 ? '倒立' : '正立') + (Math.abs(s - 1) < .01 ? '等大' : s > 1 ? '放大' : '縮小') + (c.q > 0 ? '實像' : '虛像'); },
    update(dt) { t += dt; const c = lab.calc(); if (!isFinite(c.q)) return; if (c.f > 0) { if (lab.p.p > 2 * c.f) lab.seen.far = true; else if (lab.p.p < 2 * c.f && c.q > 0) lab.seen.mid = true; else if (c.q < 0) lab.seen.near = true; } else lab.seen.concave = true; },
    draw(g, W, H) {
      const cx = W / 2, cy = H * .5, sx = (W - 24) / (2 * X), sy = Math.min(H * .36 / 25, 9), c = lab.calc(), ox = cx - lab.p.p * sx, oh = HO * sy, ty = cy - oh, vx = c.f > 0;
      geo = { cx, cy, sx, ox, oh };
      pen.line(g, 10, cy, W - 10, cy, '#8993B0', 2);
      for (let d = -70; d <= 70; d += 10) if (d) { pen.line(g, cx + d * sx, cy - 4, cx + d * sx, cy + 4, '#8993B0', 1.5); }
      // 焦點、兩倍焦距
      const a = Math.abs(c.f); [[-a, 'F'], [a, 'F'], [-2 * a, '2F'], [2 * a, '2F']].forEach(([d, s]) => { if (Math.abs(d) < X - 3) { pen.dot(g, cx + d * sx, cy, 5, C.brand, '#fff'); pen.text(g, s, cx + d * sx, cy + 20, { align: 'center', size: 14, w: 700, color: C.brand }); } });
      // 透鏡
      const lh = H * .33; pen.shadow(g, cx, cy + lh + 4, 38, 7); const b = vx ? 15 : 7; g.beginPath(); if (vx) { g.moveTo(cx, cy - lh); g.quadraticCurveTo(cx + b * 2, cy, cx, cy + lh); g.quadraticCurveTo(cx - b * 2, cy, cx, cy - lh); } else { g.moveTo(cx - 15, cy - lh); g.lineTo(cx + 15, cy - lh); g.quadraticCurveTo(cx - 6, cy, cx + 15, cy + lh); g.lineTo(cx - 15, cy + lh); g.quadraticCurveTo(cx + 6, cy, cx - 15, cy - lh); }
      { const lg = g.createLinearGradient(cx - 16, 0, cx + 16, 0); lg.addColorStop(0, 'rgba(150,190,255,.55)'); lg.addColorStop(.45, 'rgba(255,255,255,.75)'); lg.addColorStop(1, 'rgba(90,140,250,.5)'); g.fillStyle = lg; g.fill() } g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke();
      // 兩條代表光線：平行主軸、通過鏡心
      const fin = isFinite(c.q), ix = cx + c.q * sx, iy = cy - c.m * oh;
      const ray = (hy, col) => {
        const slope = fin ? (iy - hy) / (ix - cx) : oh / (c.f * sx), ex = W + 20, ey = hy + slope * (ex - cx);
        pen.line(g, ox, ty, cx, hy, col, 2.6); pen.line(g, cx, hy, ex, ey, col, 2.6);
        if (fin && c.q < 0) pen.line(g, cx, hy, ix, iy, col, 2, [6, 7]);
        const l1 = Math.hypot(cx - ox, hy - ty), l2 = Math.hypot(ex - cx, ey - hy); for (let d = (t * 90) % 70; d < l1 + l2; d += 70) { const u = d < l1 ? [ox + (cx - ox) * d / l1, ty + (hy - ty) * d / l1] : [cx + (ex - cx) * (d - l1) / l2, hy + (ey - hy) * (d - l1) / l2]; pen.dot(g, u[0], u[1], 3.6, col, '#fff'); }
      };
      if (lab.on('ray1')) ray(ty, C.orange); if (lab.on('ray2')) ray(cy, C.blue); geo.tip = fin ? [ix, iy] : null;
      // 物體與像
      const put = (x, h, alpha, mood) => { g.save(); g.globalAlpha = alpha; g.translate(x, cy); g.scale(Math.abs(h) / 100, h / 100); const im = WL.birdImg(mood); if (im.complete && im.naturalWidth) g.drawImage(im, -53, -108 * .93 - 1, 108, 108); g.restore(); };
      put(ox, oh, 1, 'happy'); pen.dot(g, ox, ty, 4, C.ink, '#fff');
      if (lab.pick) { pen.dot(g, lab.pick[0], lab.pick[1], 9, C.yellow, C.ink); }
      if (!lab.on('img')) { /* 還沒教到像 */ } else if (fin && Math.abs(c.q) < 400) {
        const vis = ix > -40 && ix < W + 40;
        if (vis) { put(ix, c.m * oh, c.q > 0 ? .95 : .5, 'happy'); pen.dot(g, ix, iy, 4, c.q > 0 ? '#B23F12' : C.muted, '#fff'); }
        const lbl = c.q > 0 ? '實像' : '虛像'; if (vis) { if (lab.on('tagI')) pen.pill(g, lbl, clamp(ix, 34, W - 34), c.m < 0 ? cy - 22 : clamp(iy - 18, 66, H), c.q > 0 ? '#B23F12' : C.muted); } else pen.pill(g, c.q > 0 ? '像在畫面右邊更遠處' : '像在畫面左邊更遠處', c.q > 0 ? W - 92 : 92, H * .16, C.ink);
      } else pen.pill(g, '折射後的光互相平行，不成像', cx, H * .16, C.ink);
      const dy = Math.min(cy + H * .33, H - 74);
      if (lab.on('dims')) pen.dim(g, ox, dy, cx, dy, `p = ${lab.p.p} cm`, '#B23F12', { side: 15 });
      if (lab.on('dims') && lab.on('img') && fin && ix > 0 && ix < W) pen.dim(g, cx, c.q > 0 ? dy : cy + 46, ix, c.q > 0 ? dy : cy + 46, `|q| = ${Math.abs(c.q).toFixed(1)} cm`, C.blue, { side: W < 520 ? -13 : 15 });
      if (lab.on('kind')) pen.pill(g, lab.kind(), cx, H - 26, C.yellow, C.ink, 16);
    },
    hover: (x, y) => geo && Math.abs(x - geo.ox) < 40 && y < geo.cy + 30 && y > geo.cy - geo.oh - 30,
    hit: () => !!(lab.pick && geo && geo.tip && Math.hypot(lab.pick[0] - geo.tip[0], lab.pick[1] - geo.tip[1]) < 34),
    down(x, y) { if (lab.see && lab.on('pick')) { lab.pick = [x, y]; return true; } if (!lab.hover(x, y)) return false; dx = x - geo.ox; return true; },
    move(x) { if (lab.see && lab.on('pick')) return; lab.p.p = clamp(Math.round((geo.cx - x + dx) / geo.sx), 5, 70); },
    readouts: () => { const c = lab.calc(), F = isFinite(c.q); return [['物距 p', lab.p.p + ' cm', '#C2491A', 'p'], ['像距 q', F ? c.q.toFixed(1) + ' cm' : '無', C.blue, 'qR'], ['放大率 m', F ? c.m.toFixed(2) + ' 倍' : '無', C.brand, 'm']]; },
    describe: () => `${lab.p.type === 'convex' ? '凸' : '凹'}透鏡，焦距 ${lab.p.f} 公分，物距 ${lab.p.p} 公分，${lab.kind()}。`,
  };
  return lab;
};
