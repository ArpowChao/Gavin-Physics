/*
 * 核能。fis：中子撞鈾，連鎖反應；fus：核融合；mass：E = Δm c²；plant：核能發電廠的流程。
 * 模型：連鎖反應每次分裂放出 3 個中子（示意），控制棒會吸收多出來的中子。質量天平的差距放大了很多。
 */
WL.labs.nuke = () => {
  const { C, pen, clamp } = WL; let t = 0, ph = 0, N = [], F = [], cnt = 0, free = 0;
  const U = Array.from({ length: 35 }, (_, i) => [(i % 7 + .5) / 7, (Math.floor(i / 7) + .5) / 5]);
  const lab = WL.lab({
    note: '質量的變化其實非常小，天平的差距是放大後的示意。每次分裂放出的中子數也是示意。',
    p: { mode: 'fis', dm: 0, rod: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['fis', '核分裂'], ['chain', '連鎖反應'], ['fus', '核融合'], ['mass', '質量變能量']] },
      { key: 'go', type: 'button', label: '射入一顆中子', act: l => l.go() },
      { key: 'join', type: 'button', label: '把兩個原子核擠在一起', act: l => { if (l.p.mode === 'fus') l.go(); } },
      { key: 'rod', type: 'toggle', label: '插入控制棒' },
      { key: 'dm', type: 'range', label: '消失的質量 Δm', min: 0, max: 1, step: .1, unit: '公克', color: C.orange },
    ],
    go() { ph = .001; cnt = 0; N = [{ x: 0, y: .5, vx: .55, vy: 0 }]; F = []; U.forEach(u => { u[2] = 0; }); }, ph: () => ph, cnt: () => cnt, quiet: () => !N.length, E: () => lab.p.dm * 9e13, done: () => ph >= 1,
    reset() { ph = 0; N = []; F = []; cnt = 0; U.forEach(u => { u[2] = 0; }); if (lab.p.free) free = lab.p.free; }, onParam(k) { if (k.includes('mode')) lab.reset(); },
    update(dt) {
      t += dt; if (ph) ph = Math.min(1, ph + dt / 2.6); if (lab.p.mode !== 'chain') return;
      N.forEach(n => { n.x += n.vx * dt; n.y += n.vy * dt; U.forEach((u, i) => { if (!u[2] && !n.d && Math.hypot(u[0] - n.x, (u[1] - n.y) * .7) < .045) { u[2] = 1; n.d = 1; cnt++; F.push({ x: u[0], y: u[1], t: 0 }); for (let k = 0; k < 3; k++) { if (lab.p.rod && k) continue; const a = i * 1.7 + k * 2.09; N.push({ x: u[0], y: u[1], vx: Math.cos(a) * .55, vy: Math.sin(a) * .75, free: i }); } } }); });
      if (!lab.p.rod) free = Math.max(free, cnt); N = N.filter(n => !n.d && n.x > -.05 && n.x < 1.05 && n.y > -.05 && n.y < 1.05).slice(0, 90); F.forEach(q => { q.t += dt; }); F = F.filter(q => q.t < .7);
    },
    blob(g, x, y, r, n, seed) { for (let i = 0; i < n; i++) { const a = i * 2.4 + (seed || 0), q = r * Math.sqrt(i / n) * .82; pen.dot(g, x + q * Math.cos(a), y + q * Math.sin(a), r * .24, i % 5 < 2 ? C.orange : '#A3AEC8', '#fff'); } },
    draw(g, W, H) {
      const s = W < 520, cx = W / 2, cy = H * .47, M = lab.p.mode;
      if (M === 'chain') { const x0 = W * .1, w = W * .8, y0 = H * .25, h = H * .6, X = v => x0 + v * w, Y = v => y0 + v * h; if (lab.p.rod) for (let i = 1; i < 7; i++) { g.fillStyle = 'rgba(75,82,104,.8)'; g.fillRect(X(i / 7) - 4, y0 - 26, 8, h + 26); } U.forEach(u => pen.dot(g, X(u[0]), Y(u[1]), s ? 13 : 17, u[2] ? '#D5DBEE' : '#F2A56B', u[2] ? '#B9C3E2' : '#A84A1C')); F.forEach(q => pen.dot(g, X(q.x), Y(q.y), 16 + q.t * 50, `rgba(255,200,61,${.7 - q.t})`)); N.forEach(n => pen.dot(g, X(n.x), Y(n.y), 5.5, '#5B6685', '#fff')); if (lab.on('cnt')) pen.pill(g, `分裂了 ${cnt} 個`, cx, 84, C.ink, '#fff', 16); if (lab.see && lab.on('prev') && free) pen.text(g, `沒有控制棒時：${free} 個`, cx, 112, { align: 'center', size: 14, w: 700, color: '#B23F12' }); return; }
      if (M === 'mass') { const e = lab.p.dm, bw = W * .8, x0 = W * .1, y = H * .5; pen.text(g, `${e.toFixed(1)} 公克`, x0, H * .28, { size: 24, w: 800, color: '#B23F12' }); pen.text(g, '的質量不見了', x0, H * .28 + 28, { size: 14, w: 700, color: C.muted }); g.fillStyle = '#E2E7F5'; g.beginPath(); g.roundRect(x0, y, bw, 34, 12); g.fill(); if (e) { const G = g.createLinearGradient(x0, 0, x0 + bw, 0); G.addColorStop(0, '#FFC83D'); G.addColorStop(1, '#FF5A3D'); g.fillStyle = G; g.beginPath(); g.roundRect(x0, y, bw * e, 34, 12); g.fill(); } if (lab.on('E')) pen.text(g, `放出 ${(e * 9).toFixed(1)} × 10¹³ J`, x0, y + 62, { size: 22, w: 800 }); WL.drawBird(g, e > .4 ? 'wow' : 'happy', W * .85, H * .92, s ? 70 : 96); return; }
      if (M === 'both') {           // 分裂、融合左右對照
        [[.26, '核分裂', '大的裂開'], [.74, '核融合', '小的合起來']].forEach(([k, n, d], i) => { const x = W * k, w = W * .44, y0 = 78, h = H - y0 - 20, q = (t * .4 + i * .5) % 1, e = clamp((q - .25) / .3, 0, 1), y = y0 + h * .42, R = Math.min(w * .15, 40), a = i ? 1 - e : e; g.beginPath(); g.roundRect(x - w / 2, y0, w, h, 18); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
          pen.text(g, n, x, y0 + 26, { align: 'center', size: 18, w: 800, color: C.brand, halo: false }); pen.text(g, d, x, y0 + 50, { align: 'center', size: 14, w: 700, color: C.muted, halo: false });
          if (e > 0 && e < 1) pen.dot(g, x, y, R * (1 + e * 1.5), `rgba(255,200,61,${.6 * (1 - e)})`); if (i ? a > .02 : a > .02) [-1, 1].forEach(j => lab.blob(g, x + j * (R * .5 + a * w * .19), y, i ? R * .95 : R * .8, i ? 3 : 14, j)); else lab.blob(g, x, y, i ? R * 1.05 : R * 1.1, i ? 5 : 26);
          pen.pill(g, '放出能量', x, y0 + h * .72, C.yellow, C.ink, s ? 13 : 15); pen.text(g, lab.on('done') ? '總質量變小' : '總質量？', x, y0 + h * .88, { align: 'center', size: s ? 14 : 17, w: 800, color: '#B23F12', halo: false }); }); return; }
      const fus = M === 'fus', r = Math.min(W * .1, H * .13), q = clamp((ph - .3) / .7, 0, 1), sp = q * W * .2;
      if (!fus) { if (ph < .3) { const j = ph > .24 ? Math.sin(t * 60) * 4 : 0; lab.blob(g, cx + j, cy, r * 1.25, 34); pen.text(g, '鈾原子核', cx, cy + r * 1.25 + 20, { align: 'center', size: 15, w: 700 }); if (ph) pen.dot(g, cx - W * .4 + (W * .4 - r) * Math.min(1, ph / .24), cy, 8, '#5B6685', '#fff'); } else { lab.blob(g, cx - 24 - sp, cy - sp * .16, r, 18); lab.blob(g, cx + 24 + sp, cy + sp * .16, r * .85, 14, 1); [[-.3, -1], [.1, 1], [.5, -.8]].forEach(([a, b]) => pen.dot(g, cx + a * sp * 1.4, cy + b * (20 + sp * .8), 7, '#5B6685', '#fff')); pen.dot(g, cx, cy, 30 + q * 110, `rgba(255,200,61,${.5 * (1 - q)})`); if (lab.on('lbl')) { pen.text(g, '較輕的原子核', cx - 24 - sp, cy - sp * .16 + r + 20, { align: 'center', size: 14, w: 700 }); pen.text(g, '較輕的原子核', cx + 24 + sp, cy + sp * .16 + r + 14, { align: 'center', size: 14, w: 700 }); } } }
      else {          // 氘（1 質子＋1 中子）和氚（1 質子＋2 中子）→ 氦（2 質子＋2 中子）＋ 1 顆中子
        const k = clamp(ph / .3, 0, 1), z = s ? 11 : 15, nu = (x, y, L) => L.forEach(([a, b, p]) => { pen.dot(g, x + a * z, y + b * z, z, p ? C.orange : '#A3AEC8', '#fff'); if (p) pen.text(g, '+', x + a * z, y + b * z, { align: 'center', size: z * 1.3, w: 800, color: '#fff', halo: false }); }), D2 = [[-.9, 0, 1], [.9, 0, 0]], T3 = [[-.95, .55, 1], [.95, .55, 0], [0, -1.05, 0]], HE = [[-.95, -.95, 1], [.95, -.95, 0], [-.95, .95, 0], [.95, .95, 1]];
        if (ph < .3) { const x1 = cx - W * .26 * (1 - k) - z * 1.800, x2 = cx + W * .26 * (1 - k) + z * 1.800; nu(x1, cy, D2); nu(x2, cy, T3); if (!ph) [[x1, '重氫', '1 質子＋1 中子'], [x2, '超重氫', '1 質子＋2 中子']].forEach(([x, n, m]) => { pen.text(g, n, x, cy + z * 2 + 22, { align: 'center', size: 15, w: 700 }); pen.text(g, m, x, cy + z * 2 + 42, { align: 'center', size: 13, color: C.muted }); }); }
        else { const x = cx - sp * .3, xn = cx + 30 + sp * 1.3, yn = cy - sp * .3; pen.dot(g, cx, cy, 30 + q * 120, `rgba(255,200,61,${.55 * (1 - q)})`); nu(x, cy, HE); pen.text(g, '氦原子核', x, cy + z * 2 + 24, { align: 'center', size: 15, w: 700 }); pen.text(g, '2 質子＋2 中子', x, cy + z * 2 + 44, { align: 'center', size: 13, color: C.muted }); pen.dot(g, xn, yn, z, '#A3AEC8', '#fff'); pen.text(g, '1 顆中子', xn, yn + z + 14, { align: 'center', size: 13, w: 700, color: C.muted }); }
      }
      if (lab.on('scale')) { const y = H * .82, a = ph >= .6 ? 1 : 0, L = Math.min(150, W * .3); pen.line(g, cx - L, y - 8 * 0 + a * 9, cx + L, y - a * 9, '#5B6685', 5); g.beginPath(); g.moveTo(cx, y); g.lineTo(cx - 14, y + 26); g.lineTo(cx + 14, y + 26); g.closePath(); g.fillStyle = '#5B6685'; g.fill(); pen.text(g, '反應前的質量', cx - L, y + 24 + a * 9, { align: 'center', size: 13, w: 700, color: '#B23F12' }); pen.text(g, a ? '反應後（輕一點）' : '？', cx + L, y + 24 - a * 9, { align: 'center', size: 13, w: 700, color: C.blue }); }
      if (ph >= .45 && lab.on('en')) pen.pill(g, '放出能量！', cx, 92, C.yellow, C.ink, 17);
    },
    readouts: () => lab.p.mode === 'mass' ? [['消失的質量', lab.p.dm.toFixed(1) + ' g', '#C2491A', 'mR'], ['放出的能量', (lab.p.dm * 9).toFixed(1) + ' × 10¹³ J', C.brand, 'ER']] : [],
    describe: () => lab.p.mode === 'mass' ? `消失 ${lab.p.dm} 公克的質量，放出 ${(lab.p.dm * 9).toFixed(1)} 乘以 10 的 13 次方焦耳。` : lab.p.mode === 'chain' ? `已經分裂 ${cnt} 個原子核。` : lab.p.mode === 'fus' ? '兩個輕原子核結合成氦。' : '中子撞上鈾原子核，分裂成兩塊。',
  });
  return lab;
};
