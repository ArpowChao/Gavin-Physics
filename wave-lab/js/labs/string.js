/*
 * 第 2 關：駐波。左端小幅抖動、右端固定的繩。
 * 模型：弱阻尼繩的穩態解 y = Re[ a·sin(K(L−x)) / sin(KL) · e^(−iωt) ]，K = k + iα，αL = 0.08。
 * 同一個解可以精確拆成向右與向左兩列行進波。
 */
WL.labs.string = () => {
  const { C, pen } = WL, AL = .08, LMAX = 5;
  let ph = 0, fe = 1.4, geo;
  // 複數 sin(a+ib)
  const csin = (a, b) => [Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)];
  const lab = {
    note: '左手抖動的幅度很小，所以左端也可以看成波節。繩子帶有少量阻尼，擺動不會無限變大。',
    p: { f: 1.4, L: 5, v: 10, split: false, env: true },
    got: {}, seen: {},
    controls: [
      { key: 'f', type: 'range', label: '抖動頻率 f', min: .4, max: 6.4, step: .05, unit: 'Hz', color: C.orange },
      { key: 'L', type: 'range', label: '繩長 L', min: 2, max: 5, step: .5, unit: 'm', color: C.brand },
      { key: 'v', type: 'seg', label: '繩上的波速 v', options: [[8, '8 m/s'], [10, '10 m/s'], [12, '12 m/s']] },
      { key: 'split', type: 'toggle', label: '拆開看兩列波' },
      { key: 'env', type: 'toggle', label: '顯示擺動範圍' },
    ],
    f1: () => lab.p.v / (2 * lab.p.L),
    lam: () => lab.p.v / lab.p.f,
    gain(f) { const kL = 2 * Math.PI * f / lab.p.v * lab.p.L, s = csin(kL, AL); return 1 / Math.hypot(s[0], s[1]); },
    /** 回傳目前的波腹數；沒有共振時回傳 0 */
    n() { const n = Math.round(lab.p.f / lab.f1()); return n >= 1 && lab.gain(lab.p.f) > 7.5 ? n : 0; },
    onParam(k) { if (k.includes('split') && lab.p.split) lab.seen.split = true; },
    reset() { fe = lab.p.f; ph = 0; },
    update(dt) { fe += (lab.p.f - fe) * Math.min(1, dt * 9); ph += 2 * Math.PI * fe * dt; if (Math.abs(fe - lab.p.f) < .02) { const n = lab.n(); if (n) { lab.got[n] = 1; if (lab.p.split) lab.seen.splitRes = true; } } },
    amp(x, a) {            // 複振幅：總和、向右、向左
      const { L, v } = lab.p, k = 2 * Math.PI * fe / v, al = AL / L, d = L - x, D = csin(k * L, AL), m2 = D[0] * D[0] + D[1] * D[1];
      const div = z => [a * (z[0] * D[0] + z[1] * D[1]) / m2, a * (z[1] * D[0] - z[0] * D[1]) / m2];
      // sin z = (e^{iz} − e^{−iz})/2i；e^{iK d} 隨時間因子 e^{−iωt} 向右傳
      const e = (s) => { const r = Math.exp(-s * al * d), t = s * k * d; return [r * Math.cos(t), r * Math.sin(t)]; };
      const p1 = e(1), p2 = e(-1);                       // e^{iKd}、e^{−iKd}
      const A = div([p1[1] / 2, -p1[0] / 2]), B = div([-p2[1] / 2, p2[0] / 2]);
      return { s: [A[0] + B[0], A[1] + B[1]], left: A, right: B };
    },
    draw(g, W, H) {
      const pad = W < 520 ? 44 : 74, sx = (W - pad * 2) / LMAX, x0 = pad, xe = x0 + lab.p.L * sx, cy = H * .49, a = Math.min(H * .024, 11), re = z => z[0] * Math.cos(ph) + z[1] * Math.sin(ph);
      geo = { x0, sx, cy };
      const curve = (fn, col, w, dash) => { g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, X = x0 + x * sx, Y = cy - fn(lab.amp(x, a)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
      const n = Math.abs(fe - lab.p.f) < .05 ? lab.n() : 0;
      pen.line(g, x0, cy, xe, cy, C.line, 1.5, [4, 6]);
      if (lab.p.env) {
        g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, m = Math.hypot(...lab.amp(x, a).s); i ? g.lineTo(x0 + x * sx, cy - m) : g.moveTo(x0, cy - m); }
        for (let i = 200; i >= 0; i--) { const x = lab.p.L * i / 200; g.lineTo(x0 + x * sx, cy + Math.hypot(...lab.amp(x, a).s)); }
        g.fillStyle = n ? 'rgba(255,200,61,.28)' : 'rgba(85,71,220,.08)'; g.fill();
      }
      if (lab.p.split) { curve(z => re(z.right), C.blue, 2.5, [7, 6]); curve(z => re(z.left), C.orange, 2.5, [7, 6]); pen.text(g, '往右的波', x0 + 6, 78, { color: C.blue, size: 14, w: 700 }); pen.text(g, '往左的波', x0 + 86, 78, { color: '#C2491A', size: 14, w: 700 }); pen.text(g, '兩列相加', x0 + 166, 78, { color: C.brand, size: 14, w: 700 }); }
      pen.tube(g, q => { g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, X = x0 + x * sx, Y = cy - re(lab.amp(x, a).s) + q; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } }, C.brand, '#3A2DB0', '#A59BFF', 9);
      // 柱子與手
      { const pg = g.createLinearGradient(xe - 2, 0, xe + 16, 0); pg.addColorStop(0, '#C9501F'); pg.addColorStop(.35, '#FFB47C'); pg.addColorStop(.7, '#F26B30'); pg.addColorStop(1, '#A33B18'); pen.shadow(g, xe + 7, cy + 74, 34, 8); g.fillStyle = pg; g.beginPath(); g.roundRect(xe - 2, cy - 66, 18, 138, 7); g.fill(); }
      WL.drawBobo(g, n ? 'joy' : 'think', x0 - (W < 520 ? 16 : 26), cy - re(lab.amp(0, a).s) + 30, W < 520 ? 50 : 66);
      if (n) {
        const half = lab.lam() / 2, nodes = []; for (let m = 0; m <= n; m++) nodes.push(xe - m * half * sx);
        nodes.forEach(X => pen.dot(g, X, cy, 6, C.ink, '#fff'));
        const yb = cy + Math.min(H * .3, 150);
        pen.dim(g, nodes[1], yb, nodes[0], yb, `λ/2 = ${half.toFixed(2)} m`, C.blue, { side: 15 });
        if (sx * half > 60) pen.text(g, '波節', nodes[n > 1 ? 1 : 0] - (n > 1 ? 0 : 14), cy + 19, { align: 'center', size: 13, w: 700 });
        pen.pill(g, `${n} 個波腹`, (x0 + xe) / 2, cy - Math.min(H * .3, 150), C.yellow, C.ink, 15);
      } else pen.text(g, '擺動很小，換個頻率試試', (x0 + xe) / 2, cy - Math.min(H * .28, 130), { align: 'center', color: C.muted, size: 15 });
      // 收集圖鑑
      const m = 6, bw = Math.min(74, (W - 24) / m - 6), bx = (W - m * (bw + 6)) / 2, by = H - 48;
      for (let i = 1; i <= m; i++) {
        const X = bx + (i - 1) * (bw + 6); g.beginPath(); g.roundRect(X, by, bw, 38, 12); g.fillStyle = lab.got[i] ? '#fff' : 'rgba(255,255,255,.45)'; g.fill(); g.lineWidth = i === n ? 3 : 1.5; g.strokeStyle = i === n ? C.orange : lab.got[i] ? C.brandSoft : C.line; g.stroke();
        if (lab.got[i]) { [1, -1].forEach(s => { g.beginPath(); for (let q = 0; q <= 40; q++) { const u = q / 40; const Y = by + 19 - s * 10 * Math.sin(Math.PI * i * u); q ? g.lineTo(X + 8 + u * (bw - 16), Y) : g.moveTo(X + 8, Y); } g.strokeStyle = C.brand; g.lineWidth = 2; g.stroke(); }); }
        else pen.text(g, String(i), X + bw / 2, by + 20, { align: 'center', color: '#7C86A3', size: 15, halo: false });
      }
      pen.text(g, '找到的波形', bx + 2, by - 13, { size: 13, color: C.muted });
    },
    readouts: () => { const n = lab.n(); return [['頻率 f', lab.p.f.toFixed(2) + ' Hz', '#C2491A'], ['波長 λ', lab.lam().toFixed(2) + ' m', C.brand], ['波腹數', n ? n + ' 個' : '還沒成形', C.blue]]; },
    describe: () => { const n = lab.n(); return `兩端固定的繩，長 ${lab.p.L} 公尺，抖動頻率 ${lab.p.f.toFixed(2)} 赫茲，` + (n ? `形成 ${n} 個波腹的駐波。` : '沒有形成明顯的駐波。'); },
  };
  return lab;
};
