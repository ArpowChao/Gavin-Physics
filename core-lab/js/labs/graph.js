/*
 * 第 2 關：v–t 圖。上面是水宮鳥的車，下面同步畫出速度對時間的圖。
 * 模型：等加速度直線運動 v = v₀ + at、x = v₀t + ½at²。
 */
WL.labs.graph = () => {
  const { C, pen, clamp } = WL, T = 8, VT = 12, VB = -6; let geo, run = true;
  const lab = {
    note: '水宮鳥每過 1 秒就下一顆蛋，蛋留在當時的位置。跑出畫面就停。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { v0: 4, a: 0, t: 0, T: 8, xm: 40, still: false }, seen: {},
    controls: [
      { key: 'v0', type: 'range', label: '一開始的速度', min: -4, max: 10, step: 1, unit: 'm/s', color: C.orange },
      { key: 'a', type: 'range', label: '加速度 a', min: -4, max: 4, step: .5, unit: 'm/s²', color: C.brand },
      { key: 't', type: 'range', label: '時間 t', min: 0, max: 8, step: .1, unit: '秒', color: C.blue },
      { key: 'go', type: 'button', label: '出發', act: l => l.go() },
    ],
    v: t => lab.p.v0 + lab.p.a * t, x: t => lab.p.v0 * t + .5 * lab.p.a * t * t,
    ok: t => t <= lab.p.T + 1e-9 && lab.x(t) <= lab.p.xm + .01 && lab.x(t) >= -5 && lab.v(t) <= VT && lab.v(t) >= VB,
    go() { lab.p.t = 0; run = true; },
    reset() { run = !lab.p.still; },
    onParam(k) { if (k.includes('t')) { run = false; while (lab.p.t > 0 && !lab.ok(lab.p.t)) lab.p.t = +(lab.p.t - .1).toFixed(1); } else if (k.includes('v0') || k.includes('a')) { if (!lab.p.still) lab.go(); else lab.onParam(['t']); } },
    done: () => !run && lab.p.t > .5,
    update(dt) { if (!run) return; const n = lab.p.t + dt; if (!lab.ok(n)) { run = false; lab.p.t = Math.round(lab.p.t * 10) / 10; lab.seen.end = true; return; } lab.p.t = n; },
    draw(g, W, H) {
      const XM = lab.p.xm, st = XM < 40 ? 4 : 10, s = W < 520, pad = s ? 40 : 58, gr = lab.on('graph'), ry = gr ? H * .335 : H * .6, X = x => pad + (x + 4) / (XM + 4) * (W - pad - 24), t = lab.p.t;
      // 路面
      g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(10, ry, W - 20, 9, 5); g.fill();
      for (let m = 0; m <= XM; m += st / 2) { pen.line(g, X(m), ry + 9, X(m), ry + (m % st ? 14 : 18), '#8993B0', 2); if (m % st === 0) pen.text(g, m + (m === XM ? ' m' : ''), X(m), ry + 28, { align: 'center', size: 13, color: C.muted }); }
      const car = (x, al, big) => { const q = s ? .72 : 1; g.save(); g.globalAlpha = al; g.translate(X(x), ry); g.scale(q, q); if (big) WL.drawBird(g, Math.abs(lab.v(t)) > 9 ? 'wow' : 'happy', 0, -20, 54); g.fillStyle = big ? C.brand : '#A9A1F2'; g.beginPath(); g.roundRect(-34, -26, 68, 17, 8); g.fill(); [-19, 19].forEach(d => { pen.dot(g, d, -7, 7.5, C.ink); pen.dot(g, d, -7, 2.8, '#fff'); }); g.restore(); };
      // 每過 1 秒下一顆蛋：蛋在前面、車在後面，最新的一顆也看得到
      const egg = (x, d, no) => { const q = s ? .8 : 1.1, y = ry + 5 - d * 34; g.save(); g.translate(x, y); g.scale(q, q); pen.shadow(g, 0, 1, 11, 3); g.beginPath(); g.moveTo(0, -23); g.bezierCurveTo(7, -23, 10, -12, 10, -8); g.bezierCurveTo(10, -2, 5, 1, 0, 1); g.bezierCurveTo(-5, 1, -10, -2, -10, -8); g.bezierCurveTo(-10, -12, -7, -23, 0, -23); g.closePath(); g.fillStyle = '#FFF9E9'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); g.restore(); pen.text(g, no, x, y - 9 * q, { align: 'center', size: s ? 12 : 14, w: 800, halo: false }); };
      car(lab.x(t), 1, true);
      if (lab.on('ghost')) {
        const n = Math.floor(t + 1e-6); for (let k = 0; k <= n; k++) egg(X(lab.x(k)), Math.max(0, 1 - (t - k) / .22) * (run ? 1 : 0), k + '');
        if (lab.see && lab.on('gap')) { const y = ry - (s ? 62 : 92); for (let k = 0; k < n; k++) { const a = X(lab.x(k)), b = X(lab.x(k + 1)); if (Math.abs(b - a) < 20) continue; [a, b].forEach(q => pen.line(g, q, y + 8, q, ry - 24, 'rgba(178,63,18,.28)', 1.5, [3, 4])); pen.dim(g, a, y, b, y, Math.abs(lab.x(k + 1) - lab.x(k)).toFixed(0) + ' m', '#B23F12', { side: -14 }); } }
      }
      const v = lab.v(t); if (lab.on('vel') && Math.abs(v) > .05) { const y = ry - (s ? 12 : 17), x0 = X(lab.x(t)) + Math.sign(v) * (s ? 25 : 35); pen.arrow(g, x0, y, x0 + v * (s ? 6 : 9), y, '#B23F12', 6); }
      if (!gr) return;
      // v–t 圖
      const x0 = pad, x1 = W - 34, y0 = ry + 52, y1 = H - 22, Y = q => y0 + (VT - q) / (VT - VB) * (y1 - y0), TX = q => x0 + q / T * (x1 - x0); geo = { x0, x1, y0, y1, TX };
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let q = VB; q <= VT; q += 2) { pen.line(g, x0, Y(q), x1, Y(q), q ? '#E4E8F5' : '#5B6685', q ? 1 : 2); if (q % 4 === 0) pen.text(g, q + '', x0 - 7, Y(q), { align: 'right', size: 13, color: C.muted }); }
      for (let q = 0; q <= T; q++) { pen.line(g, TX(q), y0, TX(q), y1, '#E4E8F5', 1); if (q) pen.text(g, q + '', TX(q), Y(0) + 13, { align: 'center', size: 13, color: C.muted }); }
      pen.text(g, 'v (m/s)', x0 + 8, y0 + 12, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, 't (秒)', x1 + 4, Y(0) - 14, { align: 'right', size: 13, w: 700, color: C.blue });
      if (lab.on('area')) { g.beginPath(); g.moveTo(TX(0), Y(0)); g.lineTo(TX(0), Y(lab.v(0))); g.lineTo(TX(t), Y(v)); g.lineTo(TX(t), Y(0)); g.closePath(); g.fillStyle = 'rgba(255,200,61,.42)'; g.fill(); }
      if (lab.on('slope') && lab.p.a) { const a = 1, b = 3; if (t >= b - .01) { pen.line(g, TX(a), Y(lab.v(a)), TX(b), Y(lab.v(a)), C.blue, 2.5); pen.line(g, TX(b), Y(lab.v(a)), TX(b), Y(lab.v(b)), '#B23F12', 2.5); if (lab.on('slopeV')) pen.text(g, `過了 ${b - a} 秒`, TX(2), Y(lab.v(a)) + (lab.p.a > 0 ? 14 : -14), { align: 'center', size: 13, w: 700, color: C.blue }); if (lab.on('slopeV')) pen.text(g, `${lab.p.a > 0 ? '多' : '少'}了 ${Math.abs(lab.p.a * 2)}`, TX(b) + 7, (Y(lab.v(a)) + Y(lab.v(b))) / 2, { size: 13, w: 700, color: '#B23F12' }); } }
      pen.line(g, TX(0), Y(lab.v(0)), TX(t), Y(v), C.brand, 4.5); pen.line(g, TX(t), Y(0), TX(t), Y(v), 'rgba(85,71,220,.4)', 2, [3, 5]); pen.dot(g, TX(t), Y(v), 8, C.orange, '#fff');
    },
    hover: (x, y) => geo && lab.on('graph') && y > geo.y0 && y < geo.y1 && x > geo.x0 - 6 && x < geo.x1 + 6 && (!lab.see || lab.on('drag')),
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x); return true; },
    move(x) { lab.p.t = clamp(Math.round((x - geo.x0) / (geo.x1 - geo.x0) * T * 10) / 10, 0, T); lab.onParam(['t']); },
    readouts: () => { const t = lab.p.t; return [['時間 t', t.toFixed(1) + ' 秒', C.blue, 't'], ['速度 v', lab.v(t).toFixed(1).replace('-', '−') + ' m/s', '#C2491A', 'v'], ['離起點', lab.x(t).toFixed(1).replace('-', '−') + ' m', C.brand, 'x']]; },
    describe: () => `第 ${lab.p.t.toFixed(1)} 秒，速度 ${lab.v(lab.p.t).toFixed(1)} 公尺每秒，離起點 ${lab.x(lab.p.t).toFixed(1)} 公尺。`,
  };
  return lab;
};
