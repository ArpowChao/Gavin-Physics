/*
 * 第 7 關：能量守恆。lift：把箱子抬高（作功）；skate：水宮鳥從坡上滑下來。
 * 模型：軌道 y = 5(x/8)²，g = 10 m/s²。沿軌道的切線方向積分；動摩擦作功全部變成熱。
 */
WL.labs.energy = () => {
  const { C, pen, clamp } = WL, G = 10, A = 8, HM = 5; let x = -A, v = 0, heat = 0, t = 0, mx = 0, geo;
  const Y = q => HM * (q / A) ** 2;
  const lab = {
    note: '重力加速度取 10 m/s²。摩擦關掉時，軌道完全光滑，也不計空氣阻力。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'skate', h: 4, m: 2, fric: false, stop: 'run', d: 0, walk: false }, seen: {},
    controls: [
      { key: 'h', type: 'range', label: '出發的高度 h', min: .5, max: 5, step: .1, unit: 'm', color: C.blue },
      { key: 'm', type: 'range', label: '水宮鳥和滑板的質量 m', min: 1, max: 4, step: 1, unit: 'kg', color: C.brand },
      { key: 'fric', type: 'toggle', label: '軌道有摩擦' },
      { key: 'stop', type: 'seg', label: '讓水宮鳥停在', options: [['top', '起點'], ['mid', '一半高'], ['low', '最低點'], ['run', '一直滑']] },
      { key: 'd', type: 'range', label: '抬高多少', min: 0, max: 3, step: .5, unit: 'm', color: C.blue, teach: true },
      { key: 'go', type: 'button', label: '從頭再滑一次', act: l => { l.reset(); } },
    ],
    E0: () => lab.p.m * G * lab.p.h, Ep: () => lab.p.m * G * Y(x), heat: () => heat, Ek: () => Math.max(0, lab.E0() - lab.Ep() - heat), speed: () => Math.sqrt(2 * lab.Ek() / lab.p.m), y: () => Y(x), best: () => mx,
    reset() { const q = { top: 1, mid: .5, low: 0, run: 1 }[lab.p.stop]; x = -A * Math.sqrt(lab.p.h * q / HM); v = 0; heat = 0; mx = 0; }, onParam() { lab.reset(); },
    update(dt) {
      t += dt; if (lab.p.mode !== 'skate' || lab.p.stop !== 'run') return; const n = 24, h = dt / n;
      for (let i = 0; i < n; i++) {
        const k = 2 * HM * x / A / A, L = Math.sqrt(1 + k * k), mu = lab.p.fric ? .055 : 0, f = mu * G / L; let a = -G * k / L; if (Math.abs(v) > 1e-4) a -= Math.sign(v) * f; else if (Math.abs(a) <= f) { v = 0; return; } else a -= Math.sign(a) * f;
        const w = v + a * h; if (lab.p.fric && v && w * v < 0) { v = 0; continue; } v = w; const ds = v * h; x += ds / L; heat = Math.min(lab.E0(), heat + lab.p.m * f * Math.abs(ds)); if (x > 0) mx = Math.max(mx, Y(x));
      }
      if (!lab.p.fric) { const e = Math.sqrt(Math.max(0, 2 * (G * lab.p.h - G * Y(x)))); if (e > .3) v = Math.sign(v) * e; }        // 無摩擦時修正數值誤差
    },
    bars(g, X, W, y0, y1, max, items) { const bw = W / items.length; pen.line(g, X, y1, X + W, y1, '#8993B0', 2); items.forEach((q, i) => { const h = q[1] / max * (y1 - y0), bx = X + i * bw + bw * .16; g.fillStyle = q[2]; g.beginPath(); g.roundRect(bx, y1 - Math.max(2, h), bw * .68, Math.max(2, h), [6, 6, 0, 0]); g.fill(); pen.text(g, q[1].toFixed(0) + ' J', bx + bw * .34, y1 - Math.max(2, h) - 12, { align: 'center', size: 14, w: 700 }); pen.text(g, q[0], bx + bw * .34, y1 + 15, { align: 'center', size: 13, w: 700, color: C.muted }); }); },
    lift(g, W, H) {
      const s = W < 520, gy = H * .84, u = H * (s ? .14 : .19), wk = lab.p.walk ? Math.min(1, t % 4.5 / 3) * Math.min(3 * u, W * .4) : 0, c0 = W * .34, cx = c0 + wk, { m, d } = lab.p, by = gy - d * u, bs = s ? 46 : 70; pen.line(g, 20, gy, W - 20, gy, '#8993B0', 3);
      for (let q = 0; q <= 3; q++) { pen.line(g, c0 - bs - 34, gy - q * u, c0 - bs - 24, gy - q * u, '#8993B0', 2); pen.text(g, q + ' m', c0 - bs - 40, gy - q * u, { align: 'right', size: 13, color: C.muted }); }
      const Gd = g.createLinearGradient(0, by - bs, 0, by); Gd.addColorStop(0, '#FFC79C'); Gd.addColorStop(1, '#F07F45'); g.fillStyle = Gd; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - bs / 2, by - bs, bs, bs, 8); g.fill(); g.stroke(); pen.text(g, m + ' kg', cx, by - bs / 2, { align: 'center', size: 17, w: 800, color: '#5E2508', halo: false });
      pen.arrow(g, cx, by - bs - 4, cx, by - bs - 14 - m * 12, '#B23F12', 6); if (lab.on('Fl')) pen.text(g, `往上的力 ${m * G} N`, cx + 16, by - bs - 18, { size: 14, w: 700, color: '#B23F12' }); if (lab.p.walk && wk > bs) { g.globalAlpha = .35; g.setLineDash([5, 5]); g.strokeStyle = '#A84A1C'; g.strokeRect(c0 - bs / 2, by - bs, bs, bs); g.setLineDash([]); g.globalAlpha = 1; pen.text(g, '原本在這裡', c0, by - bs - 14, { align: 'center', size: 13, w: 700, color: C.muted }); } if (lab.p.walk) { pen.arrow(g, c0, gy + 24, c0 + Math.max(16, wk), gy + 24, C.blue, 5); pen.text(g, `水平走了 ${(wk / Math.min(3 * u, W * .4) * 3).toFixed(0)} m`, c0, gy + 46, { size: 14, w: 700, color: C.blue }); } else if (d) { pen.line(g, cx - bs / 2, gy, cx + bs / 2, gy, '#D9A27F', 2, [4, 5]); pen.dim(g, cx + bs / 2 + 18, gy, cx + bs / 2 + 18, by, `抬高 ${d} m`, C.blue); }
      if (lab.on('Wb')) lab.bars(g, W * .68, W * .2, H * .26, gy, 120, [['給了多少能量', m * G * d, C.orange]]); WL.drawBird(g, d ? 'joy' : 'happy', lab.p.walk ? cx : W * (s ? .58 : .56), gy, s ? 58 : 76);
    },
    draw(g, W, H) {
      if (lab.p.mode === 'lift') return lab.lift(g, W, H);
      const s = W < 520, br = lab.on('bars'), tw = br && !s ? W * .68 : W - 20, cx = 10 + tw / 2, u = Math.min((tw - 40) / 16.6, H * .1), gy = br && s ? H * .56 : H * .84, uy = Math.min(H * (br && s ? .075 : .125), u * 1.35), P = q => [cx + q * u, gy - Y(q) * uy]; geo = { cx, u, gy, uy };
      g.beginPath(); for (let q = -A; q <= A; q += .2) { const p = P(q); q > -A ? g.lineTo(...p) : g.moveTo(...p); } const e = P(A), b = P(-A); g.lineTo(P(A)[0], gy + 18); g.lineTo(b[0], gy + 18); g.closePath(); g.fillStyle = 'rgba(85,71,220,.10)'; g.fill();
      g.beginPath(); for (let q = -A; q <= A + .01; q += .2) { const p = P(q); q > -A ? g.lineTo(...p) : g.moveTo(...p); } g.strokeStyle = lab.p.fric ? '#A08B6C' : C.brand; g.lineWidth = 7; g.stroke();
      if (lab.on('lv')) { const yy = gy - lab.p.h * uy; pen.line(g, P(-A)[0], yy, P(A)[0], yy, C.blue, 2, [6, 7]); pen.text(g, `出發高度 ${lab.p.h.toFixed(1)} m`, cx, yy - 13, { align: 'center', size: 13, w: 700, color: C.blue }); }
      const [X, Yp] = P(x), k = 2 * HM * x / A / A * uy / u, a = -Math.atan(k); g.save(); g.translate(X, Yp - 3); g.rotate(a); WL.drawBird(g, lab.speed() > 7 ? 'wow' : lab.speed() > 1 ? 'joy' : 'happy', 0, -13, s ? 46 : 62); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-23, -15, 46, 6, 3); g.fill(); pen.dot(g, -14, -6, 5, C.orange); pen.dot(g, 14, -6, 5, C.orange); g.restore();
      if (br) { const it = [['位能', lab.Ep(), C.blue], ['動能', lab.Ek(), C.orange]]; if (lab.p.fric && lab.on('ht')) it.push(['熱', heat, '#C43D3D']); const M = Math.max(60, lab.E0() * 1.05); s ? lab.bars(g, W * .14, W * .72, H * .72, H * .92, M, it) : lab.bars(g, W * .72, W * .25, H * .25, gy, M, it); if (lab.on('sum')) { const yS = s ? H * .92 - lab.E0() / M * H * .2 : gy - lab.E0() / M * (gy - H * .25); pen.line(g, s ? W * .14 : W * .72, yS, s ? W * .86 : W * .97, yS, C.ink, 2, [6, 6]); pen.text(g, `總共 ${lab.E0().toFixed(0)} J`, s ? W * .86 : W * .97, yS - 30, { align: 'right', size: 13, w: 700 }); } }
    },
    readouts: () => lab.p.mode === 'lift' ? [] : [['現在高度', lab.y().toFixed(1) + ' m', C.blue, 'yR'], ['現在速率', lab.speed().toFixed(1) + ' m/s', '#C2491A', 'vR'], ['位能＋動能', (lab.Ep() + lab.Ek()).toFixed(0) + ' J', C.brand, 'eR']],
    describe: () => `質量 ${lab.p.m} 公斤，從 ${lab.p.h} 公尺高滑下，現在高度 ${lab.y().toFixed(1)} 公尺、速率 ${lab.speed().toFixed(1)} 公尺每秒。`,
  };
  return lab;
};
