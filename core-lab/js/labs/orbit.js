/*
 * 第 4 關：行星軌道。
 * 模型：克卜勒橢圓軌道（以克卜勒方程求位置），週期 T = a^1.5（a 用地球軌道半徑、T 用年）。關掉引力後以當時的速度直線前進。
 */
WL.labs.orbit = () => {
  const { C, pen } = WL, YR = 1.7, FA = .12; let M = 0, yr = 0, free = null, laps = 0;
  const E = (m, e) => { let u = m + e * Math.sin(m); for (let i = 0; i < 9; i++) u -= (u - e * Math.sin(u) - m) / (1 - e * Math.cos(u)); return u; };
  const lab = {
    note: '畫面中的星球大小沒有按比例。1 格代表地球到太陽的距離，時間以地球繞一圈為 1 年。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { a: 2.5, e: .5, grav: true, sect: false, earth: false }, seen: {},
    controls: [
      { key: 'a', type: 'range', label: '軌道半徑', min: 1, max: 4, step: .5, unit: '格', color: C.brand },
      { key: 'e', type: 'range', label: '軌道有多扁', min: 0, max: .7, step: .05, color: C.orange, fmt: v => v === 0 ? '正圓' : v < .3 ? '有點扁' : v < .55 ? '扁' : '很扁' },
      { key: 'sect', type: 'toggle', label: '顯示相同時間掃過的面積' },
      { key: 'grav', type: 'toggle', label: '太陽的引力' },
    ],
    T: () => Math.pow(lab.p.a, 1.5), ratio: () => (1 + lab.p.e) / (1 - lab.p.e),
    pos(m) { const { a, e } = lab.p, u = E(m, e); return [a * (Math.cos(u) - e), a * Math.sqrt(1 - e * e) * Math.sin(u)]; },
    reset() { M = lab.p.M0 || 0; yr = 0; free = null; laps = 0; }, onParam(k) { if (k.includes('a') || k.includes('e')) { M = 0; yr = 0; laps = 0; } if (k.includes('grav')) { if (!lab.p.grav) { const d = 1e-3, p = lab.pos(M), q = lab.pos(M + d), w = 2 * Math.PI / lab.T() / d; free = { p, v: [(q[0] - p[0]) * w, (q[1] - p[1]) * w], t: 0 }; } else free = null; } },
    r: () => Math.hypot(...lab.pos(M)), laps: () => laps, flying: () => free ? free.t : 0,
    /** 三角形累加計算掃過的面積 */
    area(m0) { let s = 0; const n = 60; for (let i = 0; i < n; i++) { const p = lab.pos(m0 + 2 * Math.PI * FA * i / n), q = lab.pos(m0 + 2 * Math.PI * FA * (i + 1) / n); s += Math.abs(p[0] * q[1] - p[1] * q[0]) / 2; } return s; },
    update(dt) { if (free) { free.t += dt; return; } const y = dt / YR; yr += y; M += 2 * Math.PI * y / lab.T(); if (M > 2 * Math.PI) { M -= 2 * Math.PI; laps++; } },
    draw(g, W, H) {
      const s = W < 520, sc = Math.min(W * .46, H * .44) / 4.05, { a, e } = lab.p, cx = W / 2 + (a * e) * sc * .55, cy = H * .53, X = p => cx + p[0] * sc, Y = p => cy - p[1] * sc;
      g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const q = (i * 7919) % 997 / 997, z = (i * 104729) % 991 / 991; pen.dot(g, q * W, z * H, i % 9 === 0 ? 1.8 : 1, 'rgba(255,255,255,.55)'); }
      if (lab.on('ref') && !(a === 1 && e === 0)) { g.beginPath(); g.arc(cx, cy, sc, 0, 7); g.strokeStyle = 'rgba(120,190,255,.6)'; g.lineWidth = 1.6; g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]); const th = 2 * Math.PI * yr; pen.dot(g, cx + sc * Math.cos(th), cy - sc * Math.sin(th), 7, '#6FC0FF', '#fff'); pen.text(g, '地球', cx + sc * Math.cos(th) + 12, cy - sc * Math.sin(th) - 12, { size: 13, color: '#BFE2FF', halo: false, align: Math.cos(th) < -.2 ? 'right' : 'left' }); }
      const sec = (m0, col, lbl) => { g.beginPath(); g.moveTo(cx, cy); for (let i = 0; i <= 50; i++) { const p = lab.pos(m0 + 2 * Math.PI * FA * i / 50); g.lineTo(X(p), Y(p)); } g.closePath(); g.fillStyle = col; g.fill(); const m = lab.pos(m0 + Math.PI * FA), k = m0 < 1 ? 1.32 : .62; m0 < 1; pen.text(g, lbl, m0 < 0 ? X(m) + 12 : cx + m[0] * sc * k, cy - m[1] * sc * k - (m0 < 0 ? 12 : 0), { align: m0 < 0 ? 'left' : 'center', size: 14, w: 700, color: '#fff', halo: false }); };
      if (lab.p.sect) { sec(-Math.PI * FA, 'rgba(255,121,63,.75)', lab.on('areaV') ? `面積 ${lab.area(-Math.PI * FA).toFixed(2)}` : '甲'); sec(Math.PI * (1 - FA), 'rgba(110,160,255,.75)', lab.on('areaV') ? `面積 ${lab.area(Math.PI * (1 - FA)).toFixed(2)}` : '乙'); }
      g.beginPath(); for (let i = 0; i <= 140; i++) { const u = i / 140 * 2 * Math.PI, p = [a * (Math.cos(u) - e), a * Math.sqrt(1 - e * e) * Math.sin(u)]; i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)); } g.strokeStyle = '#A59BFF'; g.lineWidth = 2.4; g.stroke();
      if (lab.p.earth) { const Q = g.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, 38); Q.addColorStop(0, '#D9F0FF'); Q.addColorStop(.4, '#4C9BFF'); Q.addColorStop(1, '#1B3F9E'); pen.dot(g, cx, cy, 36, Q); pen.text(g, '地球', cx, cy, { align: 'center', size: 15, w: 700, color: '#fff', halo: false }); } else {
      const G = g.createRadialGradient(cx, cy, 2, cx, cy, 34); G.addColorStop(0, '#FFF6C8'); G.addColorStop(.45, '#FFC83D'); G.addColorStop(.6, 'rgba(255,170,50,.45)'); G.addColorStop(1, 'rgba(255,170,50,0)'); pen.dot(g, cx, cy, 34, G); if (lab.on('sun')) pen.text(g, '太陽', cx, cy + 34, { align: 'center', size: 13, color: '#FFE39A', halo: false }); }
      if (lab.on('mid') && e) { const c = [-a * e, 0]; pen.line(g, X(c) - 6, cy - 6, X(c) + 6, cy + 6, '#fff', 2); pen.line(g, X(c) - 6, cy + 6, X(c) + 6, cy - 6, '#fff', 2); pen.text(g, '橢圓中心', X(c), cy - 22, { align: 'center', size: 13, color: '#fff', halo: false }); }
      if (lab.on('ends') && e) { const p = [a * (1 - e), 0], q = [-a * (1 + e), 0]; pen.dot(g, X(p), cy, 5, '#FF9A6B'); pen.dot(g, X(q), cy, 5, '#8DB8FF'); pen.text(g, '近日點', X(p) + 10, cy + 18, { size: 13, w: 700, color: '#FFB48F', halo: false }); pen.text(g, '遠日點', X(q) + (s ? 6 : -10), cy + 18, { align: s ? 'left' : 'right', size: 13, w: 700, color: '#B9D3FF', halo: false }); }
      let p, vv; if (free) { p = [free.p[0] + free.v[0] * free.t / YR, free.p[1] + free.v[1] * free.t / YR]; vv = free.v; pen.line(g, X(free.p), Y(free.p), X(p), Y(p), '#fff', 2, [5, 6]); } else { p = lab.pos(M); const q = lab.pos(M + .001), w = 2 * Math.PI / lab.T() / .001; vv = [(q[0] - p[0]) * w, (q[1] - p[1]) * w]; }
      if (lab.on('grav') && !free) { const r = Math.hypot(...p), L = Math.min(r * sc - 40, 170 / r ** 2 + 34); pen.arrow(g, X(p), Y(p), X(p) - p[0] / r * L, Y(p) + p[1] / r * L, '#FF9A6B', 4); pen.text(g, '引力', X(p) - p[0] / r * (L * .5) - p[1] / r * 26, Y(p) + p[1] / r * (L * .5) - p[0] / r * 26, { align: 'center', size: 13, w: 700, color: '#FFB48F', halo: false }); }
      if (lab.see && lab.on('vel') && lab.on('ref') && a > 1) { const th = 2 * Math.PI * yr, V = 2 * Math.PI, x = cx + sc * Math.cos(th), y = cy - sc * Math.sin(th), l = 12 + V * 9; pen.arrow(g, x - Math.sin(th) * 12, y - Math.cos(th) * 12, x - Math.sin(th) * l, y - Math.cos(th) * l, '#7FE0C8', 5); }
      if (lab.on('vel')) { const V = Math.hypot(...vv), q = 20 / V; pen.arrow(g, X(p) + vv[0] * q, Y(p) - vv[1] * q, X(p) + vv[0] * (q + 9), Y(p) - vv[1] * (q + 9), '#7FE0C8', 5); }
      WL.drawBird(g, free ? 'wow' : 'happy', X(p), Y(p) + 20, 42);
      if (lab.on('clock')) pen.pill(g, `${yr.toFixed(1)} 年・繞了 ${laps} 圈`, W / 2, H - 26, '#fff', C.ink, 15);
    },
    readouts: () => [['軌道半徑', lab.p.a + ' 格', C.brand, 'aR'], ['繞一圈', lab.T().toFixed(2) + ' 年', C.blue, 'TR'], ['近日點速率是遠日點的', lab.ratio().toFixed(2) + ' 倍', '#C2491A', 'ratio']],
    describe: () => `行星軌道半徑 ${lab.p.a} 格，週期 ${lab.T().toFixed(2)} 年，${lab.p.grav ? '受太陽引力繞行' : '沒有引力，直線飛離'}。`,
  };
  return lab;
};
