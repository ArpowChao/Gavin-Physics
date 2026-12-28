/*
 * 第 6 關：雙狹縫干涉。拖曳屏幕上的 P 點，看兩道光到達時是互相加強還是抵消。
 * 模型：小角度近似，光程差 Δℓ = d·y/L，亮度 = cos²(πΔℓ/λ)；忽略單縫繞射的包絡。
 * 左邊光路是示意圖，沒有按比例；屏幕上的毫米刻度是真實比例。
 */
WL.labs.slit = () => {
  const { C, pen, clamp } = WL, Y = 9, N = 8;
  let ph = 0, geo;
  const rgb = nm => { let r = 0, g = 0, b = 0; if (nm < 490) { b = 1; g = clamp((nm - 440) / 50, 0, 1); r = nm < 440 ? (440 - nm) / 60 : 0; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { g = 1; r = (nm - 510) / 70; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1; return [r, g, b].map(v => Math.round(255 * Math.pow(v, .8))); };
  const lab = {
    note: '左邊的光路是示意圖，沒有按比例；屏幕上的毫米刻度是真實大小。忽略單一狹縫的繞射。',
    p: { nm: 600, d: .2, L: 1, y: 1.9, cover: false }, seen: {},
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    controls: [
      { key: 'y', type: 'range', label: 'P 點的位置 y', min: -9, max: 9, step: .1, unit: 'mm', color: C.orange },
      { key: 'cover', type: 'toggle', label: '遮住下面那條縫' },
      { key: 'd', type: 'range', label: '兩縫間距 d', min: .12, max: .4, step: .01, unit: 'mm', color: C.brand },
      { key: 'nm', type: 'range', label: '光的波長 λ', min: 450, max: 700, step: 10, unit: 'nm', color: C.blue },
      { key: 'L', type: 'range', label: '屏幕距離 L', min: .8, max: 1.5, step: .1, unit: 'm', color: C.blue },
    ],
    dy: () => lab.p.L * lab.p.nm * 1e-3 / lab.p.d,          // mm：m·nm/mm = 1e-3 mm
    path: () => lab.p.y / lab.dy(),                          // 光程差是幾個波長
    dark() { const r = Math.abs(lab.path()) % 1; return Math.abs(r - .5) < .07; },
    bright() { const r = Math.abs(lab.path()) % 1; return r < .06 || r > .94; },
    I: y => lab.p.cover ? .25 : Math.pow(Math.cos(Math.PI * y / lab.dy()), 2),
    label() { if (lab.p.cover) return '只剩一道光'; const a = Math.abs(lab.path()); if (lab.dark()) return `第 ${Math.floor(a) + 1} 暗紋`; if (lab.bright()) return Math.round(a) ? `第 ${Math.round(a)} 亮紋` : '中央亮紋'; return '亮暗之間'; },
    update(dt) { ph += 2 * Math.PI * .8 * dt; if (lab.dark()) { if (lab.p.cover) lab.seen.cover = true; else lab.seen.dark = true; } if (lab.dy() >= 4.5) lab.seen.wide = true; },
    draw(g, W, H) {
      const s = W < 520, by = H * (lab.on('rows') ? .72 : .93), top = 88, cy = (top + by) / 2, x0 = s ? 34 : 66, x1 = W * (s ? .6 : .64), sp = Math.min(44, by * .1), sc = (by - top) / 2 / (Y + .4), py = cy - lab.p.y * sc, del = lab.path(), col = rgb(lab.p.nm), css = a => `rgba(${col},${a})`;
      geo = { cy, sc, x1, top, by };
      // 入射光
      for (let i = 0; i < 4; i++) { const X = ((ph / 6.283 + i) % 4) / 4 * (x0 - 8); pen.line(g, X, cy - sp * 1.7, X, cy + sp * 1.7, css(.55), 3); }
      // 狹縫板
      g.fillStyle = C.ink; const gap = 5; [[top, cy - sp - gap], [cy - sp + gap, cy + sp - gap], [cy + sp + gap, by]].forEach(q => g.fillRect(x0 - 5, q[0], 10, q[1] - q[0]));
      if (lab.p.cover) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(x0 - 12, cy + sp - 14, 24, 28, 7); g.fill(); pen.text(g, '遮住', x0 + 18, cy + sp + 24, { size: 13, w: 700, color: '#B23F12' }); }
      // 兩道光：畫成波，較長的那條多出 |Δℓ/λ| 個波，用橘色標出來
      const wave = (yS, n, extra) => {
        const L = Math.hypot(x1 - x0, py - yS), ux = (x1 - x0) / L, uy = (py - yS) / L, M = Math.ceil(L / 2), am = 7;
        const seg = (u0, u1, c, w) => { g.beginPath(); for (let i = Math.floor(u0 * M); i <= Math.ceil(u1 * M); i++) { const u = i / M, q = am * Math.sin(2 * Math.PI * n * u - ph); g.lineTo(x0 + ux * L * u - uy * q, yS + uy * L * u + ux * q); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
        seg(0, 1, css(.95), 2.6); if (extra > .02 && lab.on('extra')) seg(0, extra / n, '#E2571B', 4.5);
      };
      const a = Math.abs(del); wave(cy - sp, N + (del < 0 ? a : 0), del < 0 ? a : 0); if (!lab.p.cover) wave(cy + sp, N + (del > 0 ? a : 0), del > 0 ? a : 0);
      // 屏幕：真實毫米刻度
      const sw = s ? W * .2 : W * .17; g.save(); g.beginPath(); g.roundRect(x1, top, sw, by - top, 10); g.fillStyle = '#12152A'; g.fill(); g.clip();
      for (let q = top; q < by; q += 1.5) { const v = lab.p.cover ? .8 : lab.I((cy - q) / sc); g.fillStyle = css(v.toFixed(3)); g.fillRect(x1, q, sw, 2); } g.restore();
      for (let m = -8; m <= 8; m += 2) { const q = cy - m * sc; pen.line(g, x1 + sw + 3, q, x1 + sw + 9, q, C.muted, 1.6); if (m % 4 === 0) pen.text(g, m + '', x1 + sw + 13, q, { size: 13, color: C.muted }); }
      pen.text(g, 'mm', x1 + sw + 13, top - 12, { size: 13, color: C.muted }); pen.text(g, '屏幕', x1 + sw / 2, top - 12, { size: 13, w: 700, align: 'center' });
      // P 點
      pen.line(g, x1 - 4, py, x1 + sw, py, '#fff', 2); pen.dot(g, x1 + sw / 2, py, 13, C.orange, '#fff'); pen.text(g, 'P', x1 + sw / 2, py + .5, { align: 'center', w: 800, size: 14, color: '#20253C', halo: false });
      // 到達 P 的兩個波與總和
      if (lab.on('rows')) {
      const y2 = by + 14, h = (H - y2 - 14) / 3, tx = s ? 60 : 92, tw = W - tx - (s ? 78 : 130), am = h * .36;
      const row = (i, name, fn, c, amp) => { const yy = y2 + h * (i + .5); pen.text(g, name, 12, yy, { size: 13, w: 700, color: c }); pen.line(g, tx, yy, tx + tw, yy, C.line, 1.2); g.beginPath(); for (let k = 0; k <= 120; k++) { const u = k / 120, q = yy - amp * fn(u * 4 * Math.PI - ph); k ? g.lineTo(tx + u * tw, q) : g.moveTo(tx, q); } g.strokeStyle = c; g.lineWidth = 3; g.stroke(); };
      const f1 = z => Math.sin(z), f2 = z => lab.p.cover ? 0 : Math.sin(z - 2 * Math.PI * a);
      row(0, '光 1', del < 0 && !lab.p.cover ? f2 : f1, C.blue, am); row(1, '光 2', lab.p.cover ? () => 0 : del < 0 ? f1 : f2, '#C2491A', am); row(2, '相加', z => (f1(z) + f2(z)) / 2, C.brand, am * 1.25);
      const I = lab.p.cover ? .8 : lab.I(lab.p.y), bx = W - (s ? 38 : 62), yy = y2 + h * 1.35; pen.dot(g, bx, yy, s ? 20 : 25, '#12152A'); pen.dot(g, bx, yy, s ? 20 : 25, css(I)); pen.text(g, 'P 的亮度', bx, y2 + h * .28, { align: 'center', size: 13, color: C.muted });
      }
      if (lab.on('label')) pen.pill(g, lab.label(), (x0 + x1) / 2, by - 16, lab.dark() && !lab.p.cover ? C.ink : C.yellow, lab.dark() && !lab.p.cover ? '#fff' : C.ink, 15);
    },
    hover: (x, y) => geo && x > geo.x1 - 14 && y > geo.top && y < geo.by,
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x, y); return true; },
    move(x, y) { lab.p.y = clamp(Math.round((geo.cy - y) / geo.sc * 10) / 10, -9, 9); },
    readouts: () => [[WL.WORD_PATH || '光程差', (Math.abs(lab.path())).toFixed(2) + ' λ', '#C2491A', 'path'], ['相鄰亮紋間距', lab.dy().toFixed(2) + ' mm', C.blue, 'dy'], ['P 點是', lab.label(), C.brand, 'label']],
    describe: () => `雙狹縫干涉，P 點在 ${lab.p.y.toFixed(1)} 毫米處，光程差 ${Math.abs(lab.path()).toFixed(2)} 個波長，${lab.label()}。`,
  };
  return lab;
};
