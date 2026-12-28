/*
 * 第 1 關：靜電力。拖曳乙球改變距離，調電量。
 * 模型：庫侖定律 F = k·q₁q₂/r²。畫面用相對單位：兩球各帶 1 份電、相距 1 格時，力記為 36 單位。
 */
WL.labs.coulomb = () => {
  const { C, pen, clamp } = WL; let t = 0, geo;
  const lab = {
    note: '電量和距離都用「份」和「格」表示，力也用相對單位，方便看出倍數關係。箭頭越長，代表力越大。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { q1: 1, q2: 1, r: 2, o: null }, seen: {},
    controls: [
      { key: 'r', type: 'range', label: '兩球的距離 r', min: 1, max: 6, step: .5, unit: '格', color: C.blue },
      { key: 'q1', type: 'range', label: '甲球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
      { key: 'q2', type: 'range', label: '乙球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
    ],
    F: () => 36 * Math.abs(lab.p.q1 * lab.p.q2) / lab.p.r ** 2,
    kind: () => { const s = lab.p.q1 * lab.p.q2; return s > 0 ? 'push' : s < 0 ? 'pull' : 'none'; },
    update(dt) { t += dt; },
    draw(g, W, H) {
      const s = W < 520, cy = H * (s ? .52 : .47), u = W * (s ? .1 : .095), x1 = lab.see && !lab.on('dist') ? W / 2 - lab.p.r * u / 2 : W * (s ? .31 : .24), x2 = x1 + lab.p.r * u, F = lab.F(), k = lab.kind();
      geo = { x1, x2, cy, u };
      if (lab.see && lab.on('orig') && lab.p.o) {       // 上方淡淡的一排：改變以前的樣子，拿來對照
        const [a, b, r] = lab.p.o, yo = s ? Math.max(H * .27, 98) : H * .19 + 22, X1 = x1, X2 = x1 + r * u, f0 = 36 * Math.abs(a * b) / r ** 2, d = a * b > 0 ? 1 : -1, l = Math.max(10, Math.min(f0 * (s ? 2.1 : 3), X1 - 30)); g.globalAlpha = .55; pen.line(g, X1, yo, X2, yo, C.line, 2, [4, 6]);
        [[X1, a, -1, '#B23F12'], [X2, b, 1, '#1F3AA8']].forEach(([X, q, k, c]) => { pen.arrow(g, X + k * d * 13, yo, X + k * d * (13 + l), yo, c, 4); pen.dot(g, X, yo, 13, q > 0 ? '#FF9A6B' : '#7D9BF2', '#fff'); pen.text(g, q > 0 ? '+' : '−', X, yo, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); }); g.globalAlpha = 1;
        pen.text(g, `原本：${Math.abs(a)} 份和 ${Math.abs(b)} 份，隔 ${r} 格，力 ${f0}`, (X1 + X2) / 2, yo - (s ? 23 : 26), { align: 'center', size: s ? 12 : 14, w: 700, color: C.muted });
      }
      pen.line(g, x1, cy, x2, cy, C.line, 2, [4, 6]);
      const ball = (x, q, name) => {
        const R = s ? 15 + Math.abs(q) * 2 : 24 + Math.abs(q) * 2.5, nx = x2 - x1 < 76 ? (x === x1 ? -14 : 14) : 0, j = k === 'none' ? 0 : Math.sin(t * 9 + x) * Math.min(1.6, F / 20);
        pen.shadow(g, x, cy + R + 12, R * 1.1, 7);
        const c = q > 0 ? ['#FFC9A8', '#FF793F', '#B8431A'] : q < 0 ? ['#BBD0FF', '#395FE9', '#1F3AA8'] : ['#F1F3F9', '#C3CADC', '#8791AC'], G = g.createRadialGradient(x - R * .35, cy - R * .4, R * .1, x, cy, R); G.addColorStop(0, c[0]); G.addColorStop(.6, c[1]); G.addColorStop(1, c[2]);
        g.beginPath(); g.arc(x + j, cy, R, 0, 7); g.fillStyle = G; g.fill(); g.lineWidth = 2; g.strokeStyle = c[2]; g.stroke();
        pen.text(g, q > 0 ? '+' : q < 0 ? '−' : '0', x + j, cy + 1, { align: 'center', size: s ? 20 : 26, w: 800, color: '#fff', halo: false });
        pen.text(g, `${name}　${q > 0 ? '+' : q < 0 ? '−' : ''}${Math.abs(q)}`, x + nx, cy - R - 18, { align: 'center', size: 15, w: 700 }); return R;
      };
      const R1 = ball(x1, lab.p.q1, '甲'), R2 = ball(x2, lab.p.q2, '乙');
      if (lab.on('arr') && F) {
        // 力作用在球上：箭頭從球的邊緣出發，長度和力成正比（太小時畫成最短 10 px，才看得到）
        const k1 = s ? 2.1 : 3, max = x1 - R1 - 12, L = Math.max(10, Math.min(F * k1, max)), d = k === 'push' ? 1 : -1, over = d < 0 && 2 * L > x2 - x1 - R1 - R2, o = over ? 9 : 0;
        pen.arrow(g, x1 - d * R1, cy - o, x1 - d * (R1 + L), cy - o, '#B23F12', 6); pen.arrow(g, x2 + d * R2, cy + o, x2 + d * (R2 + L), cy + o, '#1F3AA8', 6);
        if (F * k1 > max) pen.text(g, '（箭頭太長，只畫一部分）', W / 2, cy + 84, { align: 'center', size: 13, color: C.muted });
        if (lab.on('Fv')) { const v = F.toFixed(F < 10 && F % 1 ? 1 : 0), near = x2 - x1 < 76; pen.text(g, `甲受力 ${v}`, x1 - (near ? 16 : 0), cy + 60, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, `乙受力 ${v}`, x2 + (near ? 16 : 0), cy + 60, { align: 'center', size: 14, w: 700, color: '#1F3AA8' }); }
      }
      if (lab.on('dist')) { const y = H - 34; pen.dim(g, x1, y, x2, y, `r = ${lab.p.r} 格`, C.muted, { side: -14 }); for (let i = 0; i <= 6; i++) { const X = x1 + i * u; if (X < W - 8) pen.line(g, X, y + 8, X, y + 15, '#A9B2CC', 2); } }
      if (lab.on('kind') && k !== 'none') pen.pill(g, k === 'push' ? '互相排斥' : '互相吸引', lab.on('orig') && lab.see ? (x1 + x2) / 2 : W / 2, lab.on('orig') && lab.see ? cy + 84 : s ? 74 : 92, k === 'push' ? C.orange : C.blue, k === 'push' ? C.ink : '#fff', 16);
    },
    hover: (x, y) => geo && Math.hypot(x - geo.x2, y - geo.cy) < 46 && (!lab.see || lab.on('drag')),
    down(x, y) { return lab.hover(x, y); },
    move(x) { lab.p.r = clamp(Math.round((x - geo.x1) / geo.u * 2) / 2, 1, 6); },
    readouts: () => [['距離 r', lab.p.r + ' 格', C.blue, 'r'], ['兩球電量相乘', Math.abs(lab.p.q1 * lab.p.q2) + '', '#C2491A', 'qq'], ['靜電力大小', lab.F().toFixed(lab.F() % 1 ? 1 : 0) + ' 單位', C.brand, 'F']],
    describe: () => `甲球 ${lab.p.q1} 份電、乙球 ${lab.p.q2} 份電，相距 ${lab.p.r} 格，${{ push: '互相排斥', pull: '互相吸引', none: '沒有作用力' }[lab.kind()]}。`,
  };
  return lab;
};
