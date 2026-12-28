/*
 * 第 5 關：電與磁。wire 模式看電流周圍的磁針；coil 模式把磁鐵推進、拉出線圈。
 * 模型：穿過線圈的磁場 Φ ∝ 1/(1+d²)^1.5，感應電流 ∝ −ΔΦ/Δt；只看定性的方向與大小。
 */
WL.labs.induct = () => {
  const { C, pen, clamp } = WL, OUT = -2.9; let needle = 0, cur = 0, last = null, anim = null, geo, ang = [], t = 0, peak = 0, acc = 0;
  const lab = {
    note: '線圈畫成側面圖。指針偏左或偏右代表感應電流的兩種方向，偏得越多代表電流越大。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'coil', x: OUT, pole: 'N', spd: 'slow', I: 0 }, seen: {}, act: null,
    controls: [
      { key: 'in', type: 'button', label: '把磁鐵推進線圈', act: l => l.go('in') },
      { key: 'out', type: 'button', label: '把磁鐵拉出來', act: l => l.go('out') },
      { key: 'spd', type: 'seg', label: '動作快慢', options: [['slow', '慢慢動'], ['fast', '快速動']] },
      { key: 'pole', type: 'seg', label: '朝向線圈的磁極', options: [['N', 'N 極'], ['S', 'S 極']] },
      { key: 'x', type: 'range', label: '磁鐵的位置', min: OUT, max: 0, step: .1, color: C.blue, fmt: v => v > -.15 ? '在線圈裡' : v < -2.4 ? '離線圈很遠' : '靠近線圈' },
      { key: 'I', type: 'range', label: '導線的電流', min: -4, max: 4, step: 1, color: C.orange, teach: true, fmt: v => v === 0 ? '沒有電流' : (v > 0 ? '流向你 ' : '流入畫面 ') + Math.abs(v) + ' A' },
    ],
    flux: x => (lab.p.pole === 'N' ? 1 : -1) / Math.pow(1 + x * x, 1.5),
    go(k) { lab.p.x = k === 'in' ? OUT : 0; last = lab.flux(lab.p.x); anim = { to: k === 'in' ? 0 : OUT, v: lab.p.spd === 'fast' ? 5.2 : 1.6 }; peak = 0; lab.act = { k, spd: lab.p.spd, pole: lab.p.pole, done: false, sign: 0 }; },
    reset() { needle = cur = peak = 0; anim = null; last = null; lab.act = null; ang = []; },
    onParam(k) { if (k.includes('pole')) { last = null; lab.act = null; anim = null; lab.p.x = OUT; } if (k.includes('x')) anim = null; },
    needle: () => needle, moving: () => !!anim, peak: () => peak,
    update(dt) {
      t += dt; if (!dt || lab.p.mode !== 'coil') return;
      if (anim) { const d = Math.sign(anim.to - lab.p.x) * anim.v * dt; if (Math.abs(anim.to - lab.p.x) <= Math.abs(d)) { lab.p.x = anim.to; anim = null; } else lab.p.x += d; }
      const f = lab.flux(lab.p.x); if (last == null) last = f; const emf = (f - last) / dt; last = f; cur += (emf - cur) * Math.min(1, dt * 16); needle += (clamp(cur * .42, -1.15, 1.15) - needle) * Math.min(1, dt * 14);
      if (Math.abs(needle) > Math.abs(peak)) peak = needle; if (Math.abs(needle) > .25) lab.seen.move = true;
      if (lab.act && !anim && !lab.act.done && Math.abs(needle) < .12) { lab.act.done = true; lab.act.sign = Math.sign(peak); lab.act.peak = Math.abs(peak); }
    },
    wire(g, W, H) {
      const cx = W / 2, cy = H * .53, I = lab.p.I, R = [Math.min(W, H) * .2, Math.min(W, H) * .36]; if (lab.on('ring') && I) R.forEach((r, k) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = `rgba(57,95,233,${.5 - k * .15})`; g.lineWidth = 2.5; g.setLineDash([7, 7]); g.lineDashOffset = t * 26 * Math.sign(I); g.stroke(); g.setLineDash([]); });
      R.forEach((r, k) => { for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4 + k * .39, x = cx + r * Math.cos(th), y = cy + r * Math.sin(th), b = I * 60 / r, bx = b * Math.sin(th), by = -b * Math.cos(th) - (I ? .12 : 1), to = Math.atan2(by, bx), id = k * 8 + i; if (ang[id] == null) ang[id] = -Math.PI / 2; let d = to - ang[id]; d = Math.atan2(Math.sin(d), Math.cos(d)); ang[id] += d * .12;
        pen.dot(g, x, y, 19, '#fff', '#C6CEE2'); g.save(); g.translate(x, y); g.rotate(ang[id]); g.fillStyle = C.orange; g.beginPath(); g.moveTo(15, 0); g.lineTo(0, -5); g.lineTo(0, 5); g.fill(); g.fillStyle = '#9AA5C4'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(0, -5); g.lineTo(0, 5); g.fill(); g.restore(); } });
      const G = g.createRadialGradient(cx - 9, cy - 9, 3, cx, cy, 27); G.addColorStop(0, '#FFD8B8'); G.addColorStop(.6, '#F07F45'); G.addColorStop(1, '#A33B18'); pen.dot(g, cx, cy, 27, G, '#7E2C10');
      if (I > 0) pen.dot(g, cx, cy, 7, '#fff'); else if (I < 0) { pen.line(g, cx - 9, cy - 9, cx + 9, cy + 9, '#fff', 4); pen.line(g, cx - 9, cy + 9, cx + 9, cy - 9, '#fff', 4); }
      pen.text(g, I ? (I > 0 ? '電流朝你流出來' : '電流往畫面裡流') : '導線（從正上方看）', cx, cy + 46, { align: 'center', size: 14, w: 700, color: '#8E3413' }); pen.text(g, '橘色是磁針的 N 極', 18, H - 20, { size: 13, color: C.muted });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'wire') return lab.wire(g, W, H);
      const s = W < 520, cx = W * (s ? .7 : .66), cy = H * .36, u = W * (s ? .16 : .155), cw = s ? 70 : 104, ch = H * .24, mx = cx + lab.p.x * u, mw = s ? 84 : 128, mh = s ? 34 : 44; geo = { cx, cy, u, mx, mw, mh };
      const loop = back => { for (let i = 0; i < 6; i++) { const X = cx - cw / 2 + i * cw / 5; g.beginPath(); g.ellipse(X, cy, 13, ch / 2, 0, back ? Math.PI / 2 : -Math.PI / 2, back ? Math.PI * 1.5 : Math.PI / 2); g.strokeStyle = back ? '#B4582B' : '#F07F45'; g.lineWidth = 6.5; g.stroke(); } };
      loop(true);
      // 磁鐵：右端朝向線圈
      const N = lab.p.pole === 'N', half = (x, n) => { const G = g.createLinearGradient(0, cy - mh / 2, 0, cy + mh / 2); n ? (G.addColorStop(0, '#FF9B86'), G.addColorStop(1, '#D43A2B')) : (G.addColorStop(0, '#9DBBFF'), G.addColorStop(1, '#2F56D6')); g.fillStyle = G; g.beginPath(); g.roundRect(x, cy - mh / 2, mw / 2, mh, 6); g.fill(); pen.text(g, n ? 'N' : 'S', x + mw / 4, cy + 1, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); }; half(mx - mw / 2, !N); half(mx, N);
      loop(false);
      const act = Math.abs(needle) > .22;
      if (lab.on('face') && act) { const n = needle > 0; pen.dot(g, cx - cw / 2 - 26, cy - ch / 2 + 2, 18, n ? '#D43A2B' : '#2F56D6', '#fff'); pen.text(g, n ? 'N' : 'S', cx - cw / 2 - 26, cy - ch / 2 + 3, { align: 'center', size: 18, w: 800, color: '#fff', halo: false }); }
      if (lab.on('force') && act) { const v = lab.act && lab.act.k === 'out' ? 1 : -1; const y = cy + mh / 2 + 24; pen.arrow(g, mx + v * mw / 2, cy, mx + v * (mw / 2 + 56), cy, '#4133C4', 7); pen.text(g, v < 0 ? '線圈把磁鐵往外推' : '線圈把磁鐵往回拉', Math.min(mx + 40, cx - cw / 2 - 12), y, { align: 'right', size: 14, w: 700, color: '#4133C4' }); }
      // 檢流計
      const gx = cx, gy = H * .9, gr = Math.min(H * .25, W * .2); [[-1, cx - cw / 2], [1, cx + cw / 2]].forEach(([d, X]) => { g.beginPath(); g.moveTo(X, cy + ch / 2); g.lineTo(X, gy - gr - 8); g.quadraticCurveTo(X, gy - 6, gx + d * gr * .5, gy - 4); g.strokeStyle = '#C76B3A'; g.lineWidth = 3.5; g.stroke(); });
      g.beginPath(); g.arc(gx, gy, gr, Math.PI, 0); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#8993B0'; g.lineWidth = 3; g.stroke();
      for (let k = -4; k <= 4; k++) { const a = -Math.PI / 2 + k * .28; pen.line(g, gx + gr * .8 * Math.cos(a), gy + gr * .8 * Math.sin(a), gx + gr * .92 * Math.cos(a), gy + gr * .92 * Math.sin(a), k ? '#A9B2CC' : C.ink, k ? 2 : 3); }
      const a = -Math.PI / 2 + needle; pen.line(g, gx, gy, gx + gr * .74 * Math.cos(a), gy + gr * .74 * Math.sin(a), C.orange, 4.5); pen.dot(g, gx, gy, 7, C.ink); pen.text(g, '檢流計', gx, gy + 15, { align: 'center', size: 13, w: 700, color: C.muted });
      WL.drawBird(g, act ? 'wow' : 'happy', W * (s ? .16 : .15), H * .93, s ? 70 : 104); if (act && lab.on('say')) pen.text(g, '有電流！', W * (s ? .16 : .15), H * .93 - (s ? 78 : 112), { align: 'center', size: 16, w: 800, color: '#B23F12' });
    },
    hover: (x, y) => lab.p.mode === 'coil' && geo && Math.abs(x - geo.mx) < geo.mw / 2 + 12 && Math.abs(y - geo.cy) < geo.mh && (!lab.see || lab.on('drag')),
    down(x, y) { if (!lab.hover(x, y)) return false; anim = null; geo.dx = x - geo.mx; acc = geo.dx; return true; },
    move(x) { lab.p.x = clamp((x - acc - geo.cx) / geo.u, OUT, 0); },
    readouts: () => lab.p.mode === 'wire' ? [] : [['磁鐵', anim ? '移動中' : lab.p.x > -.15 ? '停在線圈裡' : '停住', C.blue, 'st'], ['感應電流', Math.abs(needle) < .08 ? '沒有' : needle > 0 ? '有，偏右' : '有，偏左', '#C2491A', 'cur']],
    describe: () => lab.p.mode === 'wire' ? `導線電流 ${lab.p.I} 安培，周圍有磁針。` : `磁鐵 ${lab.p.pole} 極朝向線圈，${Math.abs(needle) < .08 ? '沒有感應電流' : '有感應電流'}。`,
  };
  return lab;
};
