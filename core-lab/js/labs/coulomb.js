/*
 * 第 1 關：靜電力。拖曳乙球改變距離，調電量。
 * 模型：庫侖定律 F = k·q₁q₂/r²。畫面用相對單位：兩球各帶 1 份電、相距 1 格時，力記為 36 單位。
 */
WL.labs.coulomb = () => {
  const { C, pen, clamp } = WL; let t = 0, geo;
  const lab = {
    note: '電量和距離都用「份」和「格」表示，力也用相對單位，方便看出倍數關係。箭頭長度和力的大小成正比。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { q1: 1, q2: 1, r: 2 }, seen: {},
    controls: [
      { key: 'r', type: 'range', label: '兩球的距離 r', min: 1, max: 6, step: .5, unit: '格', color: C.blue },
      { key: 'q1', type: 'range', label: '甲球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
      { key: 'q2', type: 'range', label: '乙球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
    ],
    F: () => 36 * Math.abs(lab.p.q1 * lab.p.q2) / lab.p.r ** 2,
    kind: () => { const s = lab.p.q1 * lab.p.q2; return s > 0 ? 'push' : s < 0 ? 'pull' : 'none'; },
    update(dt) { t += dt; },
    draw(g, W, H) {
      const s = W < 520, cy = H * .47, u = W * (s ? .1 : .095), x1 = W * (s ? .22 : .24), x2 = x1 + lab.p.r * u, F = lab.F(), k = lab.kind();
      geo = { x1, x2, cy, u };
      pen.line(g, x1, cy, x2, cy, C.line, 2, [4, 6]);
      const ball = (x, q, name) => {
        const R = 24 + Math.abs(q) * 2.5, j = k === 'none' ? 0 : Math.sin(t * 9 + x) * Math.min(1.6, F / 20);
        pen.shadow(g, x, cy + R + 12, R * 1.1, 7);
        const c = q > 0 ? ['#FFC9A8', '#FF793F', '#B8431A'] : q < 0 ? ['#BBD0FF', '#395FE9', '#1F3AA8'] : ['#F1F3F9', '#C3CADC', '#8791AC'], G = g.createRadialGradient(x - R * .35, cy - R * .4, R * .1, x, cy, R); G.addColorStop(0, c[0]); G.addColorStop(.6, c[1]); G.addColorStop(1, c[2]);
        g.beginPath(); g.arc(x + j, cy, R, 0, 7); g.fillStyle = G; g.fill(); g.lineWidth = 2; g.strokeStyle = c[2]; g.stroke();
        pen.text(g, q > 0 ? '+' : q < 0 ? '−' : '0', x + j, cy + 1, { align: 'center', size: 26, w: 800, color: '#fff', halo: false });
        pen.text(g, `${name}　${q > 0 ? '+' : q < 0 ? '−' : ''}${Math.abs(q)}`, x, cy - R - 18, { align: 'center', size: 15, w: 700 }); return R;
      };
      const R1 = ball(x1, lab.p.q1, '甲'), R2 = ball(x2, lab.p.q2, '乙');
      if (lab.on('arr') && F) {
        const L = Math.min(F * 3, W * .19), d = k === 'push' ? 1 : -1, y = cy + 58;
        pen.arrow(g, x1, y, x1 - d * L, y, '#B23F12', 5); pen.arrow(g, x2, y + (d < 0 && x2 - x1 < 2 * L + 20 ? 26 : 0), x2 + d * L, y + (d < 0 && x2 - x1 < 2 * L + 20 ? 26 : 0), '#1F3AA8', 5);
        pen.line(g, x1, cy + R1, x1, y, 'rgba(178,63,18,.4)', 1.5, [3, 4]); pen.line(g, x2, cy + R2, x2, y, 'rgba(31,58,168,.4)', 1.5, [3, 4]);
        if (F * 3 > W * .19 && F * 3 > 110) pen.text(g, '（箭頭太長，只畫一部分）', W / 2, y + 60, { align: 'center', size: 13, color: C.muted });
        if (lab.on('Fv')) { pen.text(g, `甲受力 ${F.toFixed(F < 10 && F % 1 ? 1 : 0)}`, x1, y + 24 + (d < 0 ? 26 : 0), { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, `乙受力 ${F.toFixed(F < 10 && F % 1 ? 1 : 0)}`, x2, y + 24 + (d < 0 ? 26 : 0), { align: 'center', size: 14, w: 700, color: '#1F3AA8' }); }
      }
      if (lab.on('dist')) { const y = H - 34; pen.dim(g, x1, y, x2, y, `r = ${lab.p.r} 格`, C.muted, { side: -14 }); for (let i = 0; i <= 6; i++) { const X = x1 + i * u; if (X < W - 8) pen.line(g, X, y + 8, X, y + 15, '#A9B2CC', 2); } }
      if (lab.on('kind') && k !== 'none') pen.pill(g, k === 'push' ? '互相排斥' : '互相吸引', W / 2, 92, k === 'push' ? C.orange : C.blue, k === 'push' ? C.ink : '#fff', 16);
    },
    hover: (x, y) => geo && Math.hypot(x - geo.x2, y - geo.cy) < 46 && (!lab.see || lab.on('drag')),
    down(x, y) { return lab.hover(x, y); },
    move(x) { lab.p.r = clamp(Math.round((x - geo.x1) / geo.u * 2) / 2, 1, 6); },
    readouts: () => [['距離 r', lab.p.r + ' 格', C.blue, 'r'], ['兩球電量相乘', Math.abs(lab.p.q1 * lab.p.q2) + '', '#C2491A', 'qq'], ['靜電力大小', lab.F().toFixed(lab.F() % 1 ? 1 : 0) + ' 單位', C.brand, 'F']],
    describe: () => `甲球 ${lab.p.q1} 份電、乙球 ${lab.p.q2} 份電，相距 ${lab.p.r} 格，${{ push: '互相排斥', pull: '互相吸引', none: '沒有作用力' }[lab.kind()]}。`,
  };
  return lab;
};
