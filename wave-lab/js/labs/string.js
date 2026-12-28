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
    p: { f: 1.4, L: 5, v: 10, split: false, env: true, mode: 'wave', h1: 3, h2: 2, tt: 0 }, pick: null,
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    got: {}, seen: {},
    controls: [
      { key: 'f', type: 'range', label: '抖動頻率 f', min: .4, max: 6.4, step: .05, unit: 'Hz', color: C.orange },
      { key: 'L', type: 'range', label: '繩長 L', min: 2, max: 5, step: .5, unit: 'm', color: C.brand },
      { key: 'v', type: 'seg', label: '繩上的波速 v', options: [[8, '8 m/s'], [10, '10 m/s'], [12, '12 m/s']] },
      { key: 'split', type: 'toggle', label: '拆開看兩列波' },
      { key: 'env', type: 'toggle', label: '顯示擺動範圍' },
      { key: 'tt', type: 'range', label: '時間', min: 0, max: 100, step: 1, teach: true, fmt: v => v < 40 ? '還沒相遇' : v <= 60 ? '正在重疊' : '已經分開' },
    ],
    f1: () => lab.p.v / (2 * lab.p.L),
    lam: () => lab.p.v / lab.p.f,
    gain(f) { const kL = 2 * Math.PI * f / lab.p.v * lab.p.L, s = csin(kL, AL); return 1 / Math.hypot(s[0], s[1]); },
    /** 回傳目前的波腹數；沒有共振時回傳 0 */
    n() { const n = Math.round(lab.p.f / lab.f1()); return n >= 1 && lab.gain(lab.p.f) > 7.5 ? n : 0; },
    onParam(k) { if (k.includes('split') && lab.p.split) lab.seen.split = true; },
    reset() { fe = lab.p.f; ph = 0; lab.pick = null; },
    /** 教學用：兩個脈衝相向而行，任一點的位移就是兩者相加 */
    pulse(g, W, H) {
      const x0 = 56, x1 = W - 56, cy = H * .56, u = Math.min(H * .06, 34), c1 = .14 + .72 * lab.p.tt / 100, c2 = 1 - c1, b = (x, c) => Math.exp(-Math.pow((x - c) / .055, 2)), X = x => x0 + x * (x1 - x0), sgn = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' cm';
      for (let k = -5; k <= 5; k++) { pen.line(g, x0, cy - k * u, x1, cy - k * u, k ? 'rgba(113,129,206,.18)' : '#8993B0', k ? 1 : 1.8); if (k % 1 === 0 && k) pen.text(g, (k > 0 ? '+' : '−') + Math.abs(k), x0 - 12, cy - k * u, { align: 'right', size: 13, color: C.muted }); }
      pen.text(g, 'cm', x0 - 12, cy - 5 * u - 22, { align: 'right', size: 13, color: C.muted });
      const cv = (f, col, w, d) => { g.beginPath(); for (let i = 0; i <= 240; i++) { const x = i / 240, Y = cy - f(x) * u; i ? g.lineTo(X(x), Y) : g.moveTo(X(x), Y); } g.setLineDash(d || []); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
      const f1 = x => lab.p.h1 * b(x, c1), f2 = x => lab.p.h2 * b(x, c2), over = Math.abs(c1 - c2) < .03;
      if (lab.on('sum') || !over) pen.tube(g, q => { g.beginPath(); for (let i = 0; i <= 240; i++) { const x = i / 240, Y = cy - (f1(x) + f2(x)) * u + q; i ? g.lineTo(X(x), Y) : g.moveTo(X(x), Y); } }, C.brand, '#3A2DB0', '#A59BFF', 8);
      cv(f1, C.blue, 3, [7, 6]); cv(f2, C.orange, 3, [7, 6]);
      const lab1 = (c, h, col, dir, dx) => { const Y = cy - h * u; pen.text(g, `${sgn(h)} ${dir > 0 ? '→' : '←'}`, X(c) + dx, Y + (h > 0 ? -18 : 20), { align: 'center', color: col, w: 700, size: 15 }); };
      lab1(c1, lab.p.h1, C.blue, 1, over ? -46 : 0); lab1(c2, lab.p.h2, '#C2491A', -1, over ? 46 : 0);
      if (over && lab.on('sum')) pen.pill(g, `相加：${sgn(lab.p.h1 + lab.p.h2)}`, W / 2, 96, C.yellow, C.ink, 16);
    },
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
      if (lab.p.mode === 'pulse') return lab.pulse(g, W, H);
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
      if (lab.p.split) { curve(z => re(z.right), C.blue, 2.5, [7, 6]); pen.text(g, '往右的波', x0 + 6, 78, { color: C.blue, size: 14, w: 700 }); if (lab.p.split !== 'R') { curve(z => re(z.left), C.orange, 2.5, [7, 6]); pen.text(g, '往左的波', x0 + 86, 78, { color: '#C2491A', size: 14, w: 700 }); if (lab.on('sum')) pen.text(g, '兩列相加', x0 + 166, 78, { color: C.brand, size: 14, w: 700 }); } }
      if (lab.on('sum')) pen.tube(g, q => { g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, X = x0 + x * sx, Y = cy - re(lab.amp(x, a).s) + q; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } }, C.brand, '#3A2DB0', '#A59BFF', 9);
      // 柱子與手
      { const pg = g.createLinearGradient(xe - 2, 0, xe + 16, 0); pg.addColorStop(0, '#C9501F'); pg.addColorStop(.35, '#FFB47C'); pg.addColorStop(.7, '#F26B30'); pg.addColorStop(1, '#A33B18'); pen.shadow(g, xe + 7, cy + 74, 34, 8); g.fillStyle = pg; g.beginPath(); g.roundRect(xe - 2, cy - 66, 18, 138, 7); g.fill(); }
      WL.drawBird(g, n ? 'joy' : 'think', x0 - (W < 520 ? 16 : 26), cy - re(lab.amp(0, a).s) + 30, W < 520 ? 50 : 66);
      if (n) {
        const half = lab.lam() / 2, nodes = []; for (let m = 0; m <= n; m++) nodes.push(xe - m * half * sx);
        if (lab.on('node')) nodes.forEach(X => pen.dot(g, X, cy, 6, C.ink, '#fff'));
        const yb = cy + Math.min(H * .3, 150);
        if (lab.on('half')) pen.dim(g, nodes[1], yb, nodes[0], yb, lab.on('lamV') ? `λ/2 = ${half.toFixed(2)} m` : '？', C.blue, { side: 15 });
        if (lab.on('node') && lab.see) pen.text(g, '波腹', nodes[1] + half * sx / 2, cy - Math.min(H * .3, 150) + 44, { align: 'center', size: 14, w: 700, color: '#8A5A00' });
        if (lab.on('node') && sx * half > 60) pen.text(g, '波節', nodes[n > 1 ? 1 : 0] - (n > 1 ? 0 : 14), cy + 19, { align: 'center', size: 13, w: 700 });
        if (lab.on('n')) pen.pill(g, `${n} 個波腹`, (x0 + xe) / 2, cy - Math.min(H * .3, 150), C.yellow, C.ink, 15);
      } else if (lab.on('n')) pen.text(g, '擺動很小，換個頻率試試', (x0 + xe) / 2, cy - Math.min(H * .28, 130), { align: 'center', color: C.muted, size: 15 });
      if (lab.see && lab.on('len')) pen.dim(g, x0, H - 40, xe, H - 40, `繩長 L = ${lab.p.L.toFixed(1)} m`, C.muted, { side: -14 });
      if (lab.pick != null) { const X = x0 + lab.pick * sx, Y = cy - re(lab.amp(lab.pick, a).s); pen.line(g, X, cy - 90, X, cy + 90, 'rgba(255,121,63,.45)', 3, [2, 7]); pen.dot(g, X, Y, 10, C.orange, '#fff'); }
      if (!lab.on('got')) return;
      // 收集圖鑑
      const m = 6, bw = Math.min(74, (W - 24) / m - 6), bx = (W - m * (bw + 6)) / 2, by = H - 48;
      for (let i = 1; i <= m; i++) {
        const X = bx + (i - 1) * (bw + 6); g.beginPath(); g.roundRect(X, by, bw, 38, 12); g.fillStyle = lab.got[i] ? '#fff' : 'rgba(255,255,255,.45)'; g.fill(); g.lineWidth = i === n ? 3 : 1.5; g.strokeStyle = i === n ? C.orange : lab.got[i] ? C.brandSoft : C.line; g.stroke();
        if (lab.got[i]) { [1, -1].forEach(s => { g.beginPath(); for (let q = 0; q <= 40; q++) { const u = q / 40; const Y = by + 19 - s * 10 * Math.sin(Math.PI * i * u); q ? g.lineTo(X + 8 + u * (bw - 16), Y) : g.moveTo(X + 8, Y); } g.strokeStyle = C.brand; g.lineWidth = 2; g.stroke(); }); }
        else pen.text(g, String(i), X + bw / 2, by + 20, { align: 'center', color: '#7C86A3', size: 15, halo: false });
      }
      pen.text(g, '找到的波形', bx + 2, by - 13, { size: 13, color: C.muted });
    },
    /** 點到的位置是波節（'node'）、波腹（'anti'）還是中間 */
    where() { const n = lab.n(); if (!n || lab.pick == null) return null; const h = lab.lam() / 2, r = ((lab.p.L - lab.pick) / h) % 1, d = Math.min(r, 1 - r); return d < .13 ? 'node' : Math.abs(r - .5) < .17 ? 'anti' : 'mid'; },
    hover: (x, y) => lab.p.mode === 'wave' && lab.see && lab.on('pick') && geo && Math.abs(y - geo.cy) < 130 && x >= geo.x0 - 8 && x <= geo.x0 + lab.p.L * geo.sx + 8,
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x); return true; },
    move(x) { lab.pick = WL.clamp((x - geo.x0) / geo.sx, 0, lab.p.L); },
    readouts: () => { const n = lab.n(); return [['頻率 f', lab.p.f.toFixed(2) + ' Hz', '#C2491A', 'f'], ['波長 λ', lab.lam().toFixed(2) + ' m', C.brand, 'lamV'], ['波腹數', n ? n + ' 個' : '還沒成形', C.blue, 'n']]; },
    describe: () => { const n = lab.n(); return `兩端固定的繩，長 ${lab.p.L} 公尺，抖動頻率 ${lab.p.f.toFixed(2)} 赫茲，` + (n ? `形成 ${n} 個波腹的駐波。` : '沒有形成明顯的駐波。'); },
  };
  return lab;
};
