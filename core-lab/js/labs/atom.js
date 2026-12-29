/*
 * 原子結構。tube：陰極射線通過帶電板；shot：α 粒子打金原子；layer：物質的層次。
 * 模型：core 用庫侖斥力積分 α 粒子的路徑；cake（正電平均散開）幾乎不偏折。原子核畫得比實際大很多。
 */
WL.labs.atom = () => {
  const { C, pen, clamp } = WL; let t = 0, P = [], next = 0, pass = 0, back = 0, ang = null, L = 0, B = 0, bend = 0;
  // α 粒子的高度和時間都是隨機的。每 26 顆把整個原子各處都打過一次（順序打散），正中央不會一直輪不到。
  const N = 26; let bag = []; const aimAt = () => { if (!bag.length) { bag = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return (bag.pop() + .5 + (Math.random() - .5) * .5) / N * 2 - 1; };
  const lab = WL.lab({
    note: '真正的原子核比畫面小很多：如果原子像操場，原子核只有一顆彈珠大。',
    p: { mode: 'shot', model: 'core', plate: 1, mat: 'cu', aim: null, lv: 0 },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['tube', '陰極射線'], ['shot', '打金箔'], ['layer', '往裡面看']] },
      { key: 'plate', type: 'seg', label: '上面那塊板子帶', options: [[1, '正電'], [0, '不帶電'], [-1, '負電']] },
      { key: 'mat', type: 'seg', label: '陰極用的金屬', options: [['cu', '銅'], ['al', '鋁'], ['fe', '鐵']] },
      { key: 'model', type: 'seg', label: '假設原子長這樣', options: [['cake', '正電平均散開'], ['core', '正電集中在中心']] },
      { key: 'aim', type: 'range', label: '瞄準的高度', min: -1, max: 1, step: .05, teach: true, fmt: v => v == null ? '' : Math.abs(v) < .01 ? '正中心' : (v > 0 ? '偏高 ' : '偏低 ') + Math.abs(v).toFixed(2) },
      { key: 'lv', type: 'range', label: '放大的層次', min: 0, max: 3, step: 1, color: C.orange, fmt: v => ['物質', '原子', '原子核', '質子和中子'][v] },
    ],
    pass: () => pass, back: () => back, ang: () => ang, bend: () => bend,
    reset() { P = []; next = 0; pass = 0; back = 0; ang = null; L = lab.p.lv; bend = 0; }, onParam(q) { if (q.includes('model') || q.includes('aim') || q.includes('mode')) lab.reset(); },
    update(dt) {
      t += dt; L += clamp(lab.p.lv - L, -dt * 2, dt * 2); bend += (lab.p.plate - bend) * Math.min(1, dt * 4); if (lab.p.mode !== 'shot') return;
      next -= dt; if (next <= 0) { next += lab.p.aim == null ? .22 * Math.min(3, -Math.log(1 - Math.random())) / .95 : .8; P.push({ x: -2, y: lab.p.aim == null ? aimAt() : lab.p.aim, vx: 2.6, vy: 0, tr: [] }); }
      P.forEach(q => { for (let i = 0; i < 8; i++) { const h = dt / 8, r2 = q.x * q.x + q.y * q.y, r = Math.sqrt(r2) || 1e-3; let a = lab.p.model === 'core' ? .42 / Math.max(r2, .002) : .05 * Math.min(r, 1 / Math.max(r2, 1)); q.vx += a * q.x / r * h; q.vy += a * q.y / r * h; q.x += q.vx * h; q.y += q.vy * h; } q.tr.push([q.x, q.y]); if (q.tr.length > 90) q.tr.shift(); });
      P = P.filter(q => { if (Math.abs(q.x) < 2.1 && Math.abs(q.y) < 1.7) return true; const a = Math.abs(Math.atan2(q.vy, q.vx)) * 180 / Math.PI; ang = a; a > 90 ? back++ : pass++; return false; });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'tube') return lab.tube(g, W, H); if (lab.p.mode === 'layer') return lab.layer(g, W, H);
      const s = W < 520, cx = W * .5, cy = H * .54, R = Math.min(W * .23, H * .33), X = v => cx + v * R, Y = v => cy - v * R, core = lab.p.model === 'core';
      const G = g.createRadialGradient(cx, cy, 0, cx, cy, R); G.addColorStop(0, core ? 'rgba(120,140,230,.20)' : 'rgba(255,150,90,.42)'); G.addColorStop(1, core ? 'rgba(120,140,230,.10)' : 'rgba(255,150,90,.30)'); pen.dot(g, cx, cy, R, G); g.setLineDash([5, 6]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#9AA5C6'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * (core ? .6 : 0), q = R * (.35 + .6 * ((i * 5) % 9) / 9); pen.dot(g, cx + q * Math.cos(a), cy + q * Math.sin(a), 5, C.blue, '#fff'); }
      if (core && lab.on('core')) { pen.dot(g, cx, cy, 9, C.orange, '#fff'); if (lab.on('lbl')) pen.text(g, '原子核（帶正電）', cx, cy + 24, { align: 'center', size: 13, w: 700, color: '#B23F12' }); }
      P.forEach(q => { g.beginPath(); q.tr.forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.strokeStyle = 'rgba(255,150,40,.75)'; g.lineWidth = 2.6; g.stroke(); pen.dot(g, X(q.x), Y(q.y), 6, '#FFB23E', '#8A4B00'); });
      pen.text(g, s ? 'α 粒子 →' : 'α 粒子（帶正電）→', 14, cy - R - 12, { size: 14, w: 700, color: '#8A4B00' }); pen.text(g, '一個金原子', cx, cy + R + 18, { align: 'center', size: 14, w: 700, color: C.muted });
      if (lab.on('cnt')) { pen.pill(g, `穿過去 ${pass}`, W - 78, H * .28, '#fff', C.ink, 15); pen.pill(g, `彈回來 ${back}`, W - 78, H * .28 + 38, back ? C.orange : '#fff', C.ink, 15); }
      if (lab.on('ang') && ang != null) pen.pill(g, `偏轉 ${ang.toFixed(0)}°`, cx, 88, C.brand, '#fff', 15);
    },
    tube(g, W, H) {
      const cy = H * .54, x0 = W * .1, a = W * .34, b = W * .66, x1 = W * .92, gap = H * .13, col = { cu: '#D98148', al: '#C9D0DE', fe: '#8A93A8' }[lab.p.mat], q = bend * H * .2;
      g.beginPath(); g.roundRect(W * .05, cy - H * .3, W * .9, H * .6, 60); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#B9C3E2'; g.stroke();
      g.fillStyle = col; g.beginPath(); g.roundRect(x0 - 12, cy - 30, 18, 60, 5); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); pen.text(g, '陰極（' + { cu: '銅', al: '鋁', fe: '鐵' }[lab.p.mat] + '）', x0, cy + 48, { align: 'center', size: 13, w: 700 });
      const pl = (y, v) => { g.fillStyle = v > 0 ? C.orange : v < 0 ? C.blue : '#B9C3E2'; g.beginPath(); g.roundRect(a, y - 7, b - a, 14, 5); g.fill(); if (v) for (let x = a + 18; x < b - 6; x += 28) pen.text(g, v > 0 ? '+' : '−', x, y, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); };
      pl(cy - gap, lab.p.plate); pl(cy + gap, -lab.p.plate);
      const Y = x => x < a ? cy : x < b ? cy - q * .42 * Math.pow((x - a) / (b - a), 2) : cy - q * .42 - q * .84 * (x - b) / (b - a);
      g.beginPath(); for (let x = x0 + 8; x <= x1; x += 4) x > x0 + 8 ? g.lineTo(x, Y(x)) : g.moveTo(x, Y(x)); g.strokeStyle = '#2FBF9A'; g.lineWidth = 7; g.globalAlpha = .3; g.stroke(); g.globalAlpha = 1; g.lineWidth = 3; g.stroke();
      for (let i = 0; i < 7; i++) { const x = x0 + 8 + ((t * 170 + i * 110) % (x1 - x0 - 8)); pen.dot(g, x, Y(x), 6, C.blue, '#fff'); if (lab.on('neg')) pen.text(g, '−', x, Y(x), { align: 'center', size: 12, w: 800, color: '#fff', halo: false }); }
      pen.line(g, x1, cy - H * .2, x1, cy + H * .2, '#7E88A8', 5); pen.dot(g, x1, Y(x1), 10, 'rgba(47,191,154,.85)', '#fff');
    },
    layer(g, W, H) {
      const cx = W / 2, cy = H * .53, R = Math.min(W * .3, H * .3), l = Math.round(L);
      if (l === 0) { for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) pen.dot(g, cx - R * 1.3 + j * R * .325 + (i % 2) * R * .16, cy - R * .75 + i * R * .29, R * .15, '#E0B04A', '#9C7020'); }
      if (l === 1) { pen.dot(g, cx, cy, R, 'rgba(57,95,233,.12)'); [1, .72].forEach((q, i) => { g.beginPath(); g.ellipse(cx, cy, R * q, R * q * .4, i ? .9 : -.5, 0, 7); g.strokeStyle = '#A9B6E6'; g.lineWidth = 2; g.stroke(); const a = t * (1.5 + i), u = R * q * Math.cos(a), v = R * q * .4 * Math.sin(a), h = i ? .9 : -.5; pen.dot(g, cx + u * Math.cos(h) - v * Math.sin(h), cy + u * Math.sin(h) + v * Math.cos(h), 9, C.blue, '#fff'); }); pen.dot(g, cx, cy, 12, C.orange, '#fff'); if (lab.on('lbl')) { pen.text(g, '原子核', cx, cy + 28, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, '電子', cx + R * .95, cy - R * .6, { align: 'center', size: 14, w: 700, color: C.blue }); } }
      if (l === 2) for (let i = 0; i < 14; i++) { const a = i * 2.4, q = R * .72 * Math.sqrt(i / 14); pen.dot(g, cx + q * Math.cos(a) + Math.sin(t * 7 + i) * 1.5, cy + q * Math.sin(a), R * .24, i % 2 ? C.orange : '#9AA5C6', '#fff'); if (i % 2) pen.text(g, '+', cx + q * Math.cos(a), cy + q * Math.sin(a), { align: 'center', size: R * .22, w: 800, color: '#fff', halo: false }); }
      if (l === 2 && lab.on('lbl')) { pen.text(g, '橘色：質子（帶正電）', cx, cy + R + 20, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, '灰色：中子（不帶電）', cx, cy + R + 42, { align: 'center', size: 14, w: 700, color: C.muted }); }
      if (l === 3 && lab.on('lbl')) { pen.text(g, '紫色：上夸克', cx - 12, cy + R + 36, { align: 'right', size: 14, w: 700, color: '#6E3BE8' }); pen.text(g, '綠色：下夸克', cx + 12, cy + R + 36, { size: 14, w: 700, color: '#1B7F57' }); }
      if (l === 3) [[-1, '質子', C.orange, ['上', '上', '下']], [1, '中子', '#9AA5C6', ['上', '下', '下']]].forEach(([d, n, c, qk]) => { const x = cx + d * R * .85, r = R * .66; pen.dot(g, x, cy, r, c + '33', c); if (lab.on('quark')) qk.forEach((u, i) => { const a = i * 2.094 + t * .8; pen.dot(g, x + r * .48 * Math.cos(a), cy + r * .48 * Math.sin(a), r * .27, u === '上' ? '#8A5CF0' : '#2FAE7A', '#fff'); }); pen.text(g, n, x, cy + r + 20, { align: 'center', size: 15, w: 700 }); });
      pen.pill(g, ['一塊金屬', '一個原子', '原子核', '質子和中子'][l], cx, 90, C.brand, '#fff', 16);
    },
    describe: () => lab.p.mode === 'tube' ? `陰極射線往${lab.p.plate > 0 ? '上' : lab.p.plate < 0 ? '下' : '前直走'}偏。` : lab.p.mode === 'layer' ? '往原子內部放大。' : `穿過去 ${pass} 顆，彈回來 ${back} 顆。`,
  });
  return lab;
};
