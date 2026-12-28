/*
 * 四種基本交互作用。nuc：關掉強力看原子核；pair：兩個質子的靜電斥力與強力；beta：中子衰變；touch：接觸力的真相；sky：重力。
 * 模型：強力只在約 2 × 10⁻¹⁵ 公尺以內作用，大小用示意值；靜電力和距離平方成反比。
 */
WL.labs.forces = () => {
  const { C, pen, clamp } = WL; let t = 0, k = 0, bt = null;
  const FE = r => 9 / r / r, FS = r => r < 2.05 ? 26 / r : 0;
  const lab = WL.lab({
    note: '距離以 10⁻¹⁵ 公尺為單位。箭頭只表示方向和大概的大小。',
    p: { mode: 'nuc', strong: true, r: 6 },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['nuc', '原子核'], ['pair', '兩個質子'], ['beta', '衰變'], ['touch', '接觸'], ['sky', '天體']] },
      { key: 'strong', type: 'toggle', label: '強力' },
      { key: 'r', type: 'range', label: '兩個質子的距離', min: 1, max: 8, step: .5, color: C.blue, fmt: v => v.toFixed(1) + ' × 10⁻¹⁵ m' },
      { key: 'go', type: 'button', label: '讓中子衰變', act: l => l.go() },
    ],
    go() { bt = 0; lab.p.mode = 'beta'; }, blown: () => k, net: () => FS(lab.p.r) - FE(lab.p.r), done: () => bt != null && bt > 2,
    reset() { k = 0; bt = null; }, onParam(q) { if (q.includes('mode')) bt = null; },
    update(dt) { t += dt; k = lab.p.strong ? Math.max(0, k - dt * 1.5) : Math.min(3, k + dt * .9); if (bt != null) bt += dt; },
    draw(g, W, H) {
      const s = W < 520, cx = W / 2, cy = H * .54, R = Math.min(W * .2, H * .2), ball = (x, y, r, p) => { const G = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); G.addColorStop(0, p ? '#FFC9A8' : '#EEF1F8'); G.addColorStop(.6, p ? '#FF793F' : '#B4BDD4'); G.addColorStop(1, p ? '#B8431A' : '#7E88A8'); pen.dot(g, x, y, r, G); if (p) pen.text(g, '+', x, y, { align: 'center', size: r * 1.1, w: 800, color: '#fff', halo: false }); };
      if (lab.p.mode === 'nuc') { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = R * Math.sqrt((i + .3) / 16), p = i % 2 === 0, e = p ? 1 + k * 1.3 : 1 + k * .12, j = lab.p.strong ? Math.sin(t * 8 + i * 2) * 1.6 : 0; ball(cx + q * e * Math.cos(a) + j, cy + q * e * Math.sin(a), R * .3, p); } if (lab.on('lbl')) pen.text(g, '橘色：質子　灰色：中子', cx, H - 26, { align: 'center', size: 14, w: 700, color: C.muted }); if (lab.on('who') && lab.p.strong) pen.pill(g, '強力把它們黏在一起', cx, 92, C.brand, '#fff', 16); }
      if (lab.p.mode === 'pair') {
        const u = Math.min(W * .085, 62), d = lab.p.r * u / 2, r = Math.min(24, u * .46), st = FS(lab.p.r), el = FE(lab.p.r), a = cx - d, b = cx + d; pen.line(g, a, cy, b, cy, C.line, 2, [4, 6]); ball(a, cy, r, 1); ball(b, cy, r, 1);
        const Le = clamp(el * 9, 12, 80), Ls = clamp(st * 4.2, 0, 90); if (lab.on('el')) { pen.arrow(g, a - r, cy, a - r - Le, cy, '#B23F12', 6); pen.arrow(g, b + r, cy, b + r + Le, cy, '#B23F12', 6); pen.text(g, '靜電力往外推', cx, cy - r - 30, { align: 'center', size: 14, w: 700, color: '#B23F12' }); }
        if (lab.on('st') && Ls) { pen.arrow(g, a, cy + r + 14, a + Ls, cy + r + 14, C.brand, 7); pen.arrow(g, b, cy + r + 34, b - Ls, cy + r + 34, C.brand, 7); pen.text(g, '強力往內拉', cx, cy + r + 60, { align: 'center', size: 14, w: 700, color: '#4133C4' }); }
        if (lab.on('res')) pen.pill(g, lab.net() > 0 ? '互相拉住' : '互相推開', cx, 92, lab.net() > 0 ? C.brand : C.orange, lab.net() > 0 ? '#fff' : C.ink, 16);
        pen.dim(g, a, H - 40, b, H - 40, `${lab.p.r.toFixed(1)} × 10⁻¹⁵ m`, C.muted, { side: -14 });
      }
      if (lab.p.mode === 'beta') { const f = bt == null ? 0 : clamp(bt / 1.2, 0, 1), after = bt != null && bt > .5; ball(cx - (after ? 30 : 0), cy, 44, after); pen.text(g, after ? '質子' : '中子', cx - (after ? 30 : 0), cy + 64, { align: 'center', size: 16, w: 700 }); if (after) { const x = cx + 40 + (bt - .5) * 90, y = cy - (bt - .5) * 40; if (x < W - 20) { pen.dot(g, x, y, 12, C.blue, '#fff'); pen.text(g, '−', x, y, { align: 'center', size: 16, w: 800, color: '#fff', halo: false }); if (lab.on('lbl')) pen.text(g, '電子（β 射線）', x, y + 28, { align: 'center', size: 14, w: 700, color: C.blue }); } } if (bt != null && bt < .6) pen.dot(g, cx, cy, 44 + f * 60, `rgba(255,200,61,${.5 - f * .4})`); }
      if (lab.p.mode === 'touch') { const y = cy + 16; g.fillStyle = '#E8B98A'; g.beginPath(); g.roundRect(cx - 120, y, 240, 70, 8); g.fill(); g.fillStyle = '#A9A1F2'; g.beginPath(); g.roundRect(cx - 80, y - 92 + Math.sin(t * 3) * 2, 160, 78, 14); g.fill(); pen.text(g, '你的手', cx, y - 54, { align: 'center', size: 15, w: 700, halo: false }); pen.text(g, '桌子', cx, y + 40, { align: 'center', size: 15, w: 700, halo: false }); for (let i = 0; i < 6; i++) { const x = cx - 65 + i * 26; pen.dot(g, x, y - 22 + Math.sin(t * 3) * 2, 7, C.blue, '#fff'); pen.dot(g, x, y + 8, 7, C.blue, '#fff'); } if (lab.on('lbl')) pen.text(g, '兩邊的電子互相排斥', cx, y - 120, { align: 'center', size: 15, w: 700, color: C.blue }); }
      if (lab.p.mode === 'rank') {      // 四種力的小抄：先不排順序，排完才照強弱排好
        const d = lab.on('done'), Q = [['重力', '範圍無限遠', '拉住行星，最弱', C.muted, .12], ['強力', '約 10⁻¹⁵ m', '黏住原子核', '#4133C4', 1], ['電磁力', '範圍無限遠', '拉住電子、摩擦、彈力', '#B23F12', .72], ['弱力', '比原子核還短', '讓中子變成質子', '#1B7F57', .4]], O = d ? [1, 2, 3, 0] : [0, 1, 2, 3], y0 = 84, h = (H - y0 - 18) / 4, x0 = s ? 12 : W * .08, w = W - x0 * 2;
        O.forEach((i, r) => { const [n, a, b, c, v] = Q[i], y = y0 + r * h; g.beginPath(); g.roundRect(x0, y, w, h - 12, 16); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke(); if (d) { g.beginPath(); g.roundRect(x0, y, w * (.18 + v * .82), h - 12, 16); g.fillStyle = c + '1F'; g.fill(); } const X = x0 + (d ? 50 : 18), ym = y + (h - 12) / 2; if (d) { pen.dot(g, x0 + 26, ym, 14, c); pen.text(g, r + 1 + '', x0 + 26, ym, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); } pen.text(g, n, X, ym, { size: s ? 16 : 20, w: 800, color: c, halo: false }); pen.text(g, b, X + (s ? 62 : 100), ym - 11, { size: s ? 13 : 15, w: 700, halo: false }); pen.text(g, a, X + (s ? 62 : 100), ym + 12, { size: 13, color: C.muted, halo: false }); });
      }
      if (lab.p.mode === 'sky') { g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 50; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 104729) % 991 / 991 * H, 1.2, 'rgba(255,255,255,.5)'); pen.dot(g, cx, cy, 30, '#FFC83D'); [[70, 2.1, '#6FC0FF'], [115, 1.2, '#FF9A6B'], [165, .8, '#C5A3FF']].forEach(([r, w, c]) => { r = Math.min(r, W * .42 * r / 165); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.5; g.stroke(); pen.dot(g, cx + r * Math.cos(t * w), cy + r * Math.sin(t * w), 9, c, '#fff'); }); }
    },
    describe: () => ({ nuc: `原子核${lab.p.strong ? '穩穩地聚在一起' : '的質子互相推開飛散'}。`, pair: `兩個質子相距 ${lab.p.r}，${lab.net() > 0 ? '互相拉住' : '互相推開'}。`, beta: '中子變成質子並放出電子。', touch: '手和桌面的電子互相排斥。', sky: '行星受重力繞太陽運行。', rank: '四種力的範圍和作用整理。' })[lab.p.mode],
  });
  return lab;
};
