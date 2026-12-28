/*
 * 彈力與摩擦力。spring：掛重物的彈簧（F = kx）；fric：拉木箱，看摩擦力怎麼變。
 * 模型：木箱 50 N，最大靜摩擦力 15 N、動摩擦力 12 N；加放同重的箱子時都變 2 倍。
 */
WL.labs.spring = () => {
  const { C, pen, clamp } = WL; let t = 0, x = 0, v = 0, bx = 0, bv = 0, off = 0;
  const lab = WL.lab({
    note: '摩擦力的數值取自題庫：木箱重 50 N，最大靜摩擦力 15 N；動摩擦力取 12 N 示範「略小一點」。',
    p: { mode: 'spring', F: 2, k: 100, pull: 0, load: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['spring', '彈簧'], ['fric', '摩擦力']] },
      { key: 'F', type: 'range', label: '掛上的重量', min: 0, max: 10, step: 1, unit: 'N', color: C.orange },
      { key: 'k', type: 'seg', label: '彈簧（力常數 k）', options: [[100, '軟的 100 N/m'], [200, '硬的 200 N/m']] },
      { key: 'pull', type: 'range', label: '拉力', min: 0, max: 40, step: 1, unit: 'N', color: C.orange },
      { key: 'load', type: 'toggle', label: '再疊一個一樣的箱子' },
    ],
    cm: () => lab.p.F / lab.p.k * 100, max: () => lab.p.load ? 30 : 15, kin: () => lab.p.load ? 24 : 12, moving: () => bv > .02 || lab.p.pull > lab.max(), f: () => lab.moving() ? lab.kin() : lab.p.pull,
    reset() { x = lab.cm(); v = 0; bx = 0; bv = 0; off = 0; },
    onParam(k) { if (k.includes('mode') || k.includes('load')) { bv = 0; bx = 0; } },
    update(dt) { t += dt; const n = 6, h = dt / n; for (let i = 0; i < n; i++) { v += ((lab.cm() - x) * 130 - v * 9) * h; x += v * h; } if (lab.p.mode !== 'fric') return; const a = lab.moving() ? (lab.p.pull - lab.kin()) * .12 : 0; bv = Math.max(0, Math.min(4, bv + a * dt * 1.5)); if (lab.p.pull <= lab.kin() && bv < .05) bv = 0; off += bv * dt * 60; },
    draw(g, W, H) {
      const s = W < 520;
      if (lab.p.mode === 'spring') {
        const cx = W * (s ? .36 : .4), y0 = 84, u = (H - 230) / 10.5, L0 = 74, y1 = y0 + L0 + x * u, hard = lab.p.k > 150, n = 11; g.fillStyle = '#7E88A8'; g.beginPath(); g.roundRect(cx - 80, y0 - 14, 160, 12, 4); g.fill();
        g.beginPath(); g.moveTo(cx, y0 - 2); for (let i = 0; i <= n * 2; i++) g.lineTo(cx + (i === 0 || i === n * 2 ? 0 : i % 2 ? 20 : -20), y0 + 6 + (y1 - y0 - 12) * i / (n * 2)); g.lineTo(cx, y1); g.strokeStyle = hard ? '#4133C4' : '#5B6685'; g.lineWidth = hard ? 6 : 3.6; g.lineJoin = 'round'; g.stroke();
        const w = 34 + lab.p.F * 3; if (lab.p.F) { g.fillStyle = '#F07F45'; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - w / 2, y1 + 4, w, w * .8, 6); g.fill(); g.stroke(); pen.text(g, lab.p.F + ' N', cx, y1 + 4 + w * .4, { align: 'center', size: 14, w: 800, color: '#5E2508', halo: false }); }
        const xr = cx + 96; pen.line(g, xr, y0 + L0, xr, y0 + L0 + 10 * u, '#5B6685', 2.5); for (let i = 0; i <= 10; i++) { pen.line(g, xr, y0 + L0 + i * u, xr + (i % 5 ? 7 : 12), y0 + L0 + i * u, '#5B6685', 2); if (i % 2 === 0) pen.text(g, i + (i ? '' : ' cm'), xr + 18, y0 + L0 + i * u, { size: 13, color: C.muted }); } pen.line(g, cx - 60, y0 + L0, xr, y0 + L0, '#A9B6E6', 2, [5, 6]); pen.line(g, cx + 22, y1, xr - 4, y1, C.orange, 2, [4, 4]);
        if (lab.see && lab.on('Fg') && lab.p.F) { const yb = y1 + 4 + w * .8 + 4; pen.arrow(g, cx, yb, cx, yb + 16 + lab.p.F * 5, '#B23F12', 6); pen.text(g, `重力 ${lab.p.F} N`, cx - 16, yb + 22, { align: 'right', size: 14, w: 700, color: '#B23F12' }); }
        if (lab.on('Fs') && lab.p.F) { pen.arrow(g, cx - w / 2 - 16, y1 + 24, cx - w / 2 - 16, y1 + 24 - 16 - lab.p.F * 5, C.brand, 6); pen.text(g, `彈力 ${lab.p.F} N`, cx - w / 2 - 28, y1 + 6, { align: 'right', size: 14, w: 700, color: '#4133C4' }); }
        return;
      }
      const gy = H * (lab.on('graph') && !s ? .5 : .6), cx = W * (s ? .4 : .4), bw = s ? 74 : 96, bh = s ? 56 : 70; g.fillStyle = '#D9CDBB'; g.fillRect(0, gy, W, 26); pen.line(g, 0, gy, W, gy, '#A08B6C', 3); for (let q = -(off % 40); q < W; q += 40) pen.dot(g, q + 10, gy + 13, 2.6, '#A08B6C');
      const box = y => { g.fillStyle = '#F2A56B'; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - bw / 2, y, bw, bh, 6); g.fill(); g.stroke(); pen.text(g, '50 N', cx, y + bh / 2, { align: 'center', size: 15, w: 800, color: '#5E2508', halo: false }); }; box(gy - bh); if (lab.p.load) box(gy - bh * 2 - 2);
      const u = s ? 3 : 4.4, F = lab.p.pull, f = lab.f(); if (F) { pen.arrow(g, cx + bw / 2, gy - bh * .5, cx + bw / 2 + 6 + F * u, gy - bh * .5, '#B23F12', 7); pen.text(g, `拉力 ${F} N`, cx + bw / 2 + 8, gy - bh * .5 - 20, { size: 14, w: 700, color: '#B23F12' }); }
      if (f && lab.on('f')) { pen.arrow(g, cx - bw / 2, gy - 8, cx - bw / 2 - 6 - f * u, gy - 8, '#1F3AA8', 7); pen.text(g, `摩擦力 ${f} N`, cx - bw / 2 - 8, gy - 30, { align: 'right', size: 14, w: 700, color: '#1F3AA8' }); }
      pen.pill(g, lab.moving() ? '滑動了' : '沒有動', W / 2, 92, lab.moving() ? C.orange : C.ink, lab.moving() ? C.ink : '#fff', 16);
      if (lab.on('graph')) { const X0 = W * .16, X1 = W * .92, Y1 = H * .93, Y0 = H * (s ? .72 : .64), X = q => X0 + q / 40 * (X1 - X0), Y = q => Y1 - q / 32 * (Y1 - Y0), m = lab.max(), k = lab.kin(); pen.line(g, X0, Y0 - 6, X0, Y1, '#5B6685', 2); pen.line(g, X0, Y1, X1, Y1, '#5B6685', 2); pen.line(g, X(0), Y(0), X(m), Y(m), C.brand, 3.5); pen.line(g, X(m), Y(m), X(m), Y(k), C.brand, 2, [4, 4]); pen.line(g, X(m), Y(k), X(40), Y(k), C.brand, 3.5); if (lab.p.load) { pen.line(g, X(0), Y(0), X(15), Y(15), '#8D97B4', 2, [5, 5]); pen.line(g, X(15), Y(15), X(15), Y(12), '#8D97B4', 2, [5, 5]); pen.line(g, X(15), Y(12), X(40), Y(12), '#8D97B4', 2, [5, 5]); pen.text(g, '原本一個箱子', X(40), Y(12) + 14, { align: 'right', size: 13, w: 700, color: C.muted }); } pen.text(g, m + ' N', X(m), Y(m) - 13, { align: 'center', size: 13, w: 700 }); if (!lab.p.load) pen.text(g, k + ' N', X(40), Y(k) - 13, { align: 'right', size: 13, w: 700 }); pen.line(g, X(m), Y1 - 4, X(m), Y1 + 4, '#5B6685', 2); pen.text(g, m + '', X(m), Y1 + 13, { align: 'center', size: 13, color: C.muted }); pen.dot(g, X(F), Y(f), 7, C.orange, '#fff'); pen.text(g, '摩擦力', X0 - 8, Y0 + 4, { align: 'right', size: 13, w: 700, color: '#1F3AA8' }); pen.text(g, '拉力 →', X1, Y1 + 13, { align: 'right', size: 13, w: 700, color: '#B23F12' }); }
    },
    readouts: () => lab.p.mode === 'spring' ? [['掛上的重量', lab.p.F + ' N', '#C2491A', 'FR'], ['彈簧伸長', lab.cm().toFixed(1) + ' cm', C.blue, 'xR']] : [['拉力', lab.p.pull + ' N', '#C2491A', 'pR'], ['摩擦力', lab.f() + ' N', C.blue, 'fR']],
    describe: () => lab.p.mode === 'spring' ? `掛 ${lab.p.F} 牛頓，彈簧伸長 ${lab.cm()} 公分。` : `拉力 ${lab.p.pull} 牛頓，摩擦力 ${lab.f()} 牛頓，木箱${lab.moving() ? '滑動' : '靜止'}。`,
  });
  return lab;
};
