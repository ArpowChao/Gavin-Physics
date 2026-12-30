/*
 * 第 5 關：電與磁。wire 模式看電流周圍的磁針；coil 模式把磁鐵推進、拉出線圈。
 * 模型：穿過線圈的磁場 Φ ∝ 1/(1+d²)^1.5，感應電流 ∝ −ΔΦ/Δt；只看定性的方向與大小。
 */
WL.labs.induct = () => {
  const { C, pen, clamp } = WL, OUT = -2.9; let needle = 0, cur = 0, last = null, anim = null, geo, ang = [], t = 0, peak = 0, acc = 0, flow = 0, walk = null; const TURNS = 5;
  const lab = {
    note: '深色的線在圓筒前面，淺色的線繞到圓筒後面。指針偏左或偏右代表感應電流的兩種方向，偏得越多代表電流越大。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'coil', x: OUT, pole: 'N', spd: 'slow', I: 0 }, seen: {}, act: null,
    controls: [
      { key: 'trace', type: 'button', label: '沿著線走一次', teach: true, act: () => { walk = 0; } },
      { key: 'in', type: 'button', label: '把磁鐵推進線圈', act: l => l.go('in') },
      { key: 'out', type: 'button', label: '把磁鐵拉出來', act: l => l.go('out') },
      { key: 'spd', type: 'seg', label: '動作快慢', options: [['slow', '慢慢動'], ['fast', '快速動']] },
      { key: 'pole', type: 'seg', label: '朝向線圈的磁極', options: [['N', 'N 極'], ['S', 'S 極']] },
      { key: 'x', type: 'range', label: '磁鐵的位置', min: OUT, max: 0, step: .1, color: C.blue, fmt: v => v > -.15 ? '在線圈裡' : v < -2.4 ? '離線圈很遠' : '靠近線圈' },
      { key: 'I', type: 'range', label: '導線的電流', min: -4, max: 4, step: 1, color: C.orange, teach: true, fmt: v => v === 0 ? '沒有電流' : (v > 0 ? '流向你 ' : '流入畫面 ') + Math.abs(v) + ' A' },
    ],
    flux: x => (lab.p.pole === 'N' ? 1 : -1) / Math.pow(1 + x * x, 1.5),
    go(k) { lab.p.x = k === 'in' ? OUT : 0; last = lab.flux(lab.p.x); anim = { to: k === 'in' ? 0 : OUT, v: lab.p.spd === 'fast' ? 5.2 : 1.6 }; peak = 0; lab.act = { k, spd: lab.p.spd, pole: lab.p.pole, done: false, sign: 0 }; },
    reset() { needle = cur = peak = 0; anim = null; last = null; lab.act = null; ang = []; walk = null; },
    onParam(k) { if (k.includes('pole')) { last = null; lab.act = null; anim = null; lab.p.x = OUT; } if (k.includes('x')) anim = null; },
    needle: () => needle, moving: () => !!anim, peak: () => peak,
    update(dt) {
      t += dt; if (!dt || lab.p.mode !== 'coil') return;
      if (walk != null && walk < 1) { walk = Math.min(1, walk + dt / 9); if (walk === 1) lab.seen.traced = true; }
      if (anim) { const d = Math.sign(anim.to - lab.p.x) * anim.v * dt; if (Math.abs(anim.to - lab.p.x) <= Math.abs(d)) { lab.p.x = anim.to; anim = null; } else lab.p.x += d; }
      const f = lab.flux(lab.p.x); if (last == null) last = f; const emf = (f - last) / dt; last = f; cur += (emf - cur) * Math.min(1, dt * 16); needle += (clamp(cur * .42, -1.15, 1.15) - needle) * Math.min(1, dt * 14);
      flow += needle * dt * 190;
      if (Math.abs(needle) > Math.abs(peak)) peak = needle; if (Math.abs(needle) > .25) lab.seen.move = true;
      if (lab.act && !anim && !lab.act.done && Math.abs(needle) < .12) { lab.act.done = true; lab.act.sign = Math.sign(peak); lab.act.peak = Math.abs(peak); }
    },
    /** 右手比讚的小圖：大拇指朝上是電流，四指由後往前彎；指尖朝右 */
    hand(g, x, y) {
      g.save(); g.translate(x, y); g.beginPath(); g.roundRect(-78, -84, 156, 164, 18); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
      const sk = '#FFD9B8', ed = '#8E5A34'; g.lineWidth = 2.5; g.strokeStyle = ed; g.fillStyle = sk; g.beginPath(); g.roundRect(6, 0, 34, 52, 10); g.fill(); g.stroke();       // 手掌
      g.beginPath(); g.roundRect(4, -44, 19, 54, 9.5); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-24, -2 + i * 13.5, 46, 14, 7); g.fill(); g.stroke(); }       // 大拇指與四指
      pen.arrow(g, 13, -48, 13, -78, '#B23F12', 5); pen.text(g, '電流', 22, -62, { size: 13, w: 700, color: '#B23F12', halo: false }); g.beginPath(); g.ellipse(-2, 25, 52, 15, 0, 2.7, .75, true); g.strokeStyle = C.brand; g.lineWidth = 3.5; g.stroke(); pen.arrow(g, 26, 37.500, 38, 34, C.brand, 5); pen.text(g, '磁場', -70, 48, { size: 13, w: 700, color: '#4133C4', halo: false }); pen.text(g, '右手', -66, -66, { size: 14, w: 800, halo: false }); g.restore();
    },
    wire(g, W, H) {
      const cx = W / 2, cy = H * .53, I = lab.p.I, R = [Math.min(W, H) * .2, Math.min(W, H) * .36]; if (lab.on('ring') && I) R.forEach((r, k) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = `rgba(57,95,233,${.5 - k * .15})`; g.lineWidth = 2.5; g.setLineDash([7, 7]); g.lineDashOffset = t * 26 * Math.sign(I); g.stroke(); g.setLineDash([]); });
      R.forEach((r, k) => { for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4 + k * .39, x = cx + r * Math.cos(th), y = cy + r * Math.sin(th), b = I * 60 / r, bx = b * Math.sin(th), by = -b * Math.cos(th) - (I ? .12 : 1), to = Math.atan2(by, bx), id = k * 8 + i; if (ang[id] == null) ang[id] = -Math.PI / 2; let d = to - ang[id]; d = Math.atan2(Math.sin(d), Math.cos(d)); ang[id] += d * .12;
        pen.dot(g, x, y, 23, '#fff', '#C6CEE2'); g.save(); g.translate(x, y); g.rotate(ang[id]); g.fillStyle = C.orange; g.beginPath(); g.moveTo(20, 0); g.lineTo(0, -6.5); g.lineTo(0, 6.5); g.fill(); g.fillStyle = '#9AA5C4'; g.beginPath(); g.moveTo(-20, 0); g.lineTo(0, -6.5); g.lineTo(0, 6.5); g.fill(); g.restore(); } });
      if (lab.see && lab.on('dir') && I) { const d = I > 0 ? -1 : 1, r = (R[0] + R[1]) / 2; [[-.9, -.3], [.67, 1.27], [2.24, 2.84], [3.81, 4.41]].forEach(([a, b]) => { const p = d > 0 ? a : b, q = d > 0 ? b : a; g.beginPath(); g.arc(cx, cy, r, p, q, d < 0); g.strokeStyle = C.brand; g.lineWidth = 5; g.stroke(); const x = cx + r * Math.cos(q), y = cy + r * Math.sin(q); pen.arrow(g, x, y, x - Math.sin(q) * d * 20, y + Math.cos(q) * d * 20, C.brand, 6); }); if (W >= 520) pen.pill(g, d < 0 ? '逆時針' : '順時針', W - 78, 112, C.brand, '#fff', 16); }
      if (lab.see && lab.on('hand') && W >= 520) lab.hand(g, W - 92, H - 92);
      const G = g.createRadialGradient(cx - 9, cy - 9, 3, cx, cy, 27); G.addColorStop(0, '#FFD8B8'); G.addColorStop(.6, '#F07F45'); G.addColorStop(1, '#A33B18'); pen.dot(g, cx, cy, 27, G, '#7E2C10');
      if (I > 0) pen.dot(g, cx, cy, 7, '#fff'); else if (I < 0) { pen.line(g, cx - 9, cy - 9, cx + 9, cy + 9, '#fff', 4); pen.line(g, cx - 9, cy + 9, cx + 9, cy - 9, '#fff', 4); }
      pen.text(g, I ? (I > 0 ? '電流朝你流出來' : '電流往畫面裡流') : '導線（從正上方看）', W < 520 ? W - 14 : cx, W < 520 ? H - 20 : cy + 46, { align: W < 520 ? 'right' : 'center', size: 14, w: 700, color: '#8E3413' }); pen.text(g, '橘色是磁針的 N 極', 18, H - 20, { size: 13, color: C.muted });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'wire') return lab.wire(g, W, H);
      const s = W < 520, cx = W * (s ? .69 : .67), cy = H * (s ? .38 : .33), u = W * (s ? .165 : .16), cw = s ? 112 : Math.min(240, W * .26), ch = H * (s ? .26 : .25), mx = cx + lab.p.x * u, mw = s ? 76 : 128, mh = s ? 32 : 44; geo = { cx, cy, u, mx, mw, mh };
      const gx = cx, gy = H * .9, gr = Math.min(H * .24, W * .19), r = ch / 2, pt = cw / TURNS, e = pt * .24, x0 = cx - cw / 2, x1 = cx + cw / 2, tw = pt * .55, eo = pt * .34, lw = s ? 5 : 7.5;
      // 整條電線：A 端 → 繞圓筒 5 圈 → B 端。從左前方看，前半圈往上、後半圈往下
      const path = [], add = (x, y, b, n) => path.push({ x, y, b, n }), my = cy + r + (gy - gr - cy - r) * .42, tx = gr + (s ? 9 : 16);
      const seg = (xa, ya, xb, yb, n) => { const k = Math.max(2, Math.round(Math.hypot(xb - xa, yb - ya) / 5)); for (let i = 0; i < k; i++) add(xa + (xb - xa) * i / k, ya + (yb - ya) * i / k, false, n); };
      seg(gx - tx, gy - 8, gx - tx, my, 0); seg(gx - tx, my, x0, my, 0); seg(x0, my, x0, cy + r, 0);
      for (let i = 0; i <= TURNS * 40; i++) { const th = i / 40 * Math.PI * 2; add(x0 + pt * i / 40 + e * Math.sin(th), cy + r * Math.cos(th), Math.sin(th) < -1e-6, Math.min(TURNS, Math.floor(i / 40) + 1)); }
      seg(x1, cy + r, x1, my, 9); seg(x1, my, gx + tx, my, 9); seg(gx + tx, my, gx + tx, gy - 8, 9); add(gx + tx, gy - 8, false, 9);
      const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)); const L = len[len.length - 1];
      const at = d => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), p = path[i - 1], q = path[i]; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, b: q.b, n: q.n }; };
      const run = (back, from, to, col, w) => { g.beginPath(); let pen0 = false; for (let i = 1; i < path.length; i++) { if (path[i].b !== back || len[i] <= from || len[i - 1] >= to) { pen0 = false; continue; } if (!pen0) g.moveTo(path[i - 1].x, path[i - 1].y); g.lineTo(path[i].x, path[i].y); pen0 = true; } g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.lineCap = 'butt'; };
      const going = walk != null && walk < 1, wd = going ? walk * L : L;
      const wires = back => { if (going) run(back, 0, L, back ? '#E3E7F1' : '#C3CADC', back ? lw * .7 : lw); if (!back) run(false, 0, wd, '#A84A1C', lw + 2.5); run(back, 0, wd, back ? '#C9713F' : '#F07F45', back ? lw * .72 : lw); };
      const dots = back => { if (Math.abs(needle) < .1 || going) return; const gap = s ? 26 : 38; for (let d = ((flow % gap) + gap) % gap; d < L; d += gap) { const p = at(d); if (p.b !== back) continue; g.globalAlpha = back ? .55 : 1; pen.dot(g, p.x, p.y, s ? 3 : 4.2, '#FFF3B8', back ? '#C98A5F' : '#7E2C10'); } g.globalAlpha = 1; };
      // 透明圓筒：後壁、左邊的開口
      const tl = x0 - tw, tr = x1 + tw, tube = () => { g.beginPath(); g.moveTo(tl, cy - r + 3); g.lineTo(tr, cy - r + 3); g.ellipse(tr, cy, eo, r - 3, 0, -Math.PI / 2, Math.PI / 2); g.lineTo(tl, cy + r - 3); g.ellipse(tl, cy, eo, r - 3, 0, Math.PI / 2, -Math.PI / 2, true); g.closePath(); };
      wires(true); dots(true); tube(); g.fillStyle = 'rgba(226,233,250,.45)'; g.fill(); g.beginPath(); g.ellipse(tl, cy, eo, r - 3, 0, 0, 7); g.fillStyle = 'rgba(170,184,220,.35)'; g.fill(); g.strokeStyle = '#9FACCF'; g.lineWidth = 2; g.stroke();
      // 磁鐵：右端朝向線圈
      const N = lab.p.pole === 'N', half = (x, n) => { const G = g.createLinearGradient(0, cy - mh / 2, 0, cy + mh / 2); n ? (G.addColorStop(0, '#FF9B86'), G.addColorStop(1, '#D43A2B')) : (G.addColorStop(0, '#9DBBFF'), G.addColorStop(1, '#2F56D6')); g.fillStyle = G; g.beginPath(); g.roundRect(x, cy - mh / 2, mw / 2, mh, 6); g.fill(); pen.text(g, n ? 'N' : 'S', x + mw / 4, cy + 1, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); }; half(mx - mw / 2, !N); half(mx, N);
      tube(); g.fillStyle = 'rgba(236,241,253,.34)'; g.fill(); g.strokeStyle = '#9FACCF'; g.lineWidth = 2; g.stroke();
      wires(false); dots(false);
      const act = Math.abs(needle) > .22;
      if (lab.see && lab.on('flow') && act) { const up = needle > 0; for (let i = 0; i < TURNS; i++) { const X = x0 + pt * (i + .25) + e, a = s ? 9 : 14; pen.arrow(g, X - (up ? 1 : -1) * 2, cy + (up ? a : -a), X + (up ? 1 : -1) * 2, cy - (up ? a : -a) * 1.3, '#7E2C10', s ? 4 : 5.5); } pen.text(g, up ? '前面的線：電流往上' : '前面的線：電流往下', cx, cy - r - 18, { align: 'center', size: s ? 13 : 15, w: 700, color: '#8E3413' }); }
      if (going) { const p = at(wd); g.globalAlpha = p.b ? .6 : 1; pen.dot(g, p.x, p.y, s ? 9 : 12, '#FFD23F', C.ink); g.globalAlpha = 1; pen.pill(g, p.n === 0 ? '從 A 端出發' : p.n === 9 ? '走向 B 端' : `第 ${p.n} 圈：${p.b ? '繞到後面' : '在前面'}`, cx, cy - r - 24, p.b ? '#8A93AD' : C.brand, '#fff', s ? 14 : 16); }
      if (lab.on('face') && act) { const n = needle > 0; pen.dot(g, tl - 30, cy - r + 8, 18, n ? '#D43A2B' : '#2F56D6', '#fff'); pen.text(g, n ? 'N' : 'S', tl - 30, cy - r + 9, { align: 'center', size: 18, w: 800, color: '#fff', halo: false }); }
      if (lab.on('face') && !act && lab.act && lab.act.done) { const n = lab.act.sign > 0, X = tl - 30, y = cy - r + 8; g.globalAlpha = .55; pen.dot(g, X, y, 18, n ? '#D43A2B' : '#2F56D6', '#fff'); pen.text(g, n ? 'N' : 'S', X, y + 1, { align: 'center', size: 18, w: 800, color: '#fff', halo: false }); g.globalAlpha = 1; pen.text(g, '剛才是', X, y - 28, { align: 'center', size: 13, w: 700, color: C.muted }); }
      if (lab.on('force') && act) { const v = lab.act && lab.act.k === 'out' ? 1 : -1; const y = cy + mh / 2 + 24; pen.arrow(g, mx + v * mw / 2, cy, mx + v * (mw / 2 + 56), cy, '#4133C4', 7); pen.text(g, v < 0 ? '線圈把磁鐵往外推' : '線圈把磁鐵往回拉', Math.min(mx + 40, tl - 10), y, { align: 'right', size: 14, w: 700, color: '#4133C4' }); }
      // 檢流計
      [[-1, 'A'], [1, 'B']].forEach(([d, n]) => { pen.dot(g, gx + d * tx, gy - 6, s ? 6 : 8, '#5B6685', '#fff'); if (lab.see && lab.on('ab')) pen.text(g, n, gx + d * (tx + (s ? 12 : 18)), gy - 24, { align: 'center', size: 17, w: 800, color: '#8E3413' }); });
      g.beginPath(); g.arc(gx, gy, gr, Math.PI, 0); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#8993B0'; g.lineWidth = 3; g.stroke();
      for (let k = -4; k <= 4; k++) { const a = -Math.PI / 2 + k * .28; pen.line(g, gx + gr * .8 * Math.cos(a), gy + gr * .8 * Math.sin(a), gx + gr * .92 * Math.cos(a), gy + gr * .92 * Math.sin(a), k ? '#A9B2CC' : C.ink, k ? 2 : 3); }
      if (lab.see && lab.on('mem') && lab.act && Math.abs(peak) > .1) { const q = -Math.PI / 2 + peak; pen.line(g, gx, gy, gx + gr * .74 * Math.cos(q), gy + gr * .74 * Math.sin(q), 'rgba(255,121,63,.55)', 4, [6, 6]); pen.text(g, '剛才偏到這裡', gx + Math.sign(peak) * gr * .62, gy - gr - 14, { align: 'center', size: 13, w: 700, color: '#B23F12' }); }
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
