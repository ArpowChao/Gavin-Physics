/*
 * 家庭用電。link：串聯與並聯的兩顆燈泡；house：110 V 並聯迴路，總電流超過 20 A 就跳電。
 * 電器功率取自題庫：吹風機 1200 W、電熱水瓶 800 W、微波爐 1100 W；檯燈取 110 W 方便計算。
 */
WL.labs.home = () => {
  const { C, pen, clamp } = WL, AP = [['a', '吹風機', 1200], ['b', '電熱水瓶', 800], ['c', '微波爐', 1100], ['d', '檯燈', 110]]; let t = 0, trip = 0;
  const lab = WL.lab({
    note: '電壓固定 110 V，無熔絲開關的上限是 20 A。電流 = 功率 ÷ 電壓。',
    p: { mode: 'house', way: 'par', one: true, two: true, a: false, b: false, c: false, d: false, ext: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['link', '兩顆燈泡'], ['house', '廚房']] },
      { key: 'way', type: 'seg', label: '燈泡怎麼接', options: [['ser', '串聯（一條路）'], ['par', '並聯（各走各的）']] },
      { key: 'one', type: 'toggle', label: '甲燈泡的開關' }, { key: 'two', type: 'toggle', label: '乙燈泡的開關' },
      ...AP.map(([k, n, w]) => ({ key: k, type: 'toggle', label: `${n}　${w} W` })),
    ],
    P: () => AP.reduce((s, q) => s + (lab.p[q[0]] ? q[2] : 0), 0), I: () => lab.P() / 110, over: () => lab.I() > 20, count: () => AP.filter(q => lab.p[q[0]]).length,
    lit: k => lab.p.way === 'ser' ? lab.p.one && lab.p.two : lab.p[k], out: () => lab.over(),
    reset() { trip = 0; }, update(dt) { t += dt; trip = lab.over() ? Math.min(1, trip + dt * 2.5) : Math.max(0, trip - dt * 4); },
    draw(g, W, H) {
      const s = W < 520, wire = (pts, on) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = on ? '#FF793F' : '#9AA5C6'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); if (on) { let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; }); for (let d = (t * 90) % 34; d < L; d += 34) { let q = d, i = 0; while (q > seg[i]) q -= seg[i++]; const k = q / seg[i]; pen.dot(g, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 3.6, '#FFC83D'); } } };
      if (lab.p.mode === 'link') {
        const x0 = W * .16, x1 = W * .84, ser = lab.p.way === 'ser', y0 = H * (ser && W < 520 ? .4 : .26), y1 = H * .84, A = lab.lit('one'), B = lab.lit('two'), bulb = (x, y, on, name, dx) => { if (on) { const G = g.createRadialGradient(x, y, 4, x, y, 62); G.addColorStop(0, 'rgba(255,200,61,.8)'); G.addColorStop(1, 'rgba(255,200,61,0)'); pen.dot(g, x, y, 62, G); } pen.dot(g, x, y, 24, on ? '#FFE07A' : '#EEF1F8', '#5B6685'); pen.line(g, x - 9, y + 4, x - 3, y - 7, '#5B6685', 2.5); pen.line(g, x - 3, y - 7, x + 3, y + 4, '#5B6685', 2.5); pen.line(g, x + 3, y + 4, x + 9, y - 7, '#5B6685', 2.5); pen.text(g, name, x - (dx || 0), y - (dx ? 0 : 40), { align: 'center', size: 16, w: 800 }); },
          // 開關：接上時橫桿連起來，關掉時真的斷開一段
          swt = (x, y, on, vert) => { g.save(); g.translate(x, y); if (vert) g.rotate(Math.PI / 2); g.fillStyle = '#F3F6FF'; g.fillRect(-19, -6, 38, 12); pen.dot(g, -19, 0, 5.5, C.ink); pen.dot(g, 19, 0, 5.5, C.ink); pen.line(g, -19, 0, on ? 19 : 12, on ? 0 : -24, C.ink, 5); g.restore(); if (!on) pen.text(g, '斷開', x + (vert ? 36 : 0), y + (vert ? 0 : 26), { align: vert ? 'left' : 'center', size: 14, w: 700, color: '#C43D3D' }); };
        if (ser) { const on = A && B, xa = W * .38, xb = W * .66; wire([[x0, y1], [x0, y0], [xa, y0], [xb, y0], [x1, y0], [x1, y1], [x0, y1]], on); swt((x0 + xa) / 2 + 6, y0, lab.p.one); swt((xb + x1) / 2 + 6, y0, lab.p.two); bulb(xa, y0, on, '甲'); bulb(xb, y0, on, '乙'); }
        else { const xa = W * .5, ya = H * .55; wire([[xa, y1], [x0, y1], [x0, y0], [xa, y0]], A || B); wire([[xa, y0], [xa, y1]], A); wire([[xa, y0], [x1, y0], [x1, y1], [xa, y1]], B); swt(xa, H * .73, lab.p.one, true); swt(x1, H * .73, lab.p.two, true); bulb(xa, ya, A, '甲', 42); bulb(x1, ya, B, '乙', 42); }
        const yb = (y0 + y1) / 2; g.fillStyle = '#fff'; g.fillRect(x0 - 24, yb - 16, 48, 32); pen.line(g, x0 - 22, yb - 9, x0 + 22, yb - 9, C.ink, 4); pen.line(g, x0 - 12, yb + 9, x0 + 12, yb + 9, C.ink, 7); pen.text(g, '電源', x0 + 30, yb, { size: 14, w: 700 }); return;
      }
      const y0 = H * .3, y1 = H * (s ? .62 : .72), xs = i => W * (s ? .3 + i * .194 : .27 + i * .185), on = !lab.over(), I = lab.I(); if (lab.p.ext) return lab.cord(g, W, H, wire); const lastOn = Math.max(-1, ...AP.map((q, i) => lab.p[q[0]] ? i : -1)); wire([[W * .06, y0], [xs(3), y0]], false); if (on && I > 0) wire([[W * .06, y0], [xs(lastOn), y0]], true);
      AP.forEach(([k, n, w], i) => { const x = xs(i), a = lab.p[k], live = a && on; wire([[x, y0], [x, y1 - 34]], live); g.fillStyle = live ? '#FFF1D6' : '#fff'; g.strokeStyle = live ? C.orange : '#9AA5C6'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - (s ? 32 : 44), y1 - 34, s ? 64 : 88, 72, 12); g.fill(); g.stroke(); pen.text(g, n, x, y1 - 12, { align: 'center', size: s ? 12.5 : 15, w: 700, halo: false }); pen.text(g, w + ' W', x, y1 + 14, { align: 'center', size: 13, halo: false, color: C.muted }); if (lab.on('Ie') && a) pen.text(g, (w / 110).toFixed(1) + ' A', x + 8, (y0 + y1) / 2 - 14, { size: 14, w: 700, color: '#B23F12' }); });
      const bx = W * (s ? .1 : .14); g.save(); g.translate(bx, y0); g.fillStyle = trip > .5 ? '#FFE3DC' : '#E6F6EE'; g.strokeStyle = trip > .5 ? '#C43D3D' : C.green; g.lineWidth = 3; g.beginPath(); g.roundRect(-28, -34, 56, 68, 10); g.fill(); g.stroke(); g.fillStyle = trip > .5 ? '#C43D3D' : C.green; g.beginPath(); g.roundRect(-11, trip > .5 ? 2 : -24, 22, 22, 5); g.fill(); g.restore(); pen.text(g, '無熔絲開關', Math.max(bx, s ? 38 : 46), y0 + 52, { align: 'center', size: s ? 12 : 13, w: 700 }); pen.text(g, '上限 20 A', Math.max(bx, s ? 36 : 46), y0 + 70, { align: 'center', size: s ? 12 : 13, color: C.muted });
      if (trip > .5) pen.pill(g, '跳電了！', W / 2, 92, '#C43D3D', '#fff', 18);
      if (lab.on('bar')) { const X0 = W * .1, w = W * .8, y = H * .9; g.fillStyle = '#E2E7F5'; g.beginPath(); g.roundRect(X0, y, w, 16, 8); g.fill(); g.fillStyle = lab.over() ? '#C43D3D' : C.orange; g.beginPath(); g.roundRect(X0, y, Math.max(1, Math.min(1, I / 30) * w), 16, 8); g.fill(); const q = X0 + w * 2 / 3; pen.line(g, q, y - 8, q, y + 24, C.ink, 3); pen.text(g, '20 A', q, y - 18, { align: 'center', size: 13, w: 700 }); }
    },
    /** 延長線：三台電器的電流全部經過同一條細線 */
    cord(g, W, H, wire) {
      const s = W < 520, y = H * .42, xp = W * .1, xs = W * (s ? .4 : .5), xe = W * (s ? .98 : .94), A = AP.filter(q => lab.p[q[0]]), n = A.length; g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 3; g.beginPath(); g.roundRect(xp - 26, y - 32, 52, 64, 10); g.fill(); g.stroke(); [-9, 9].forEach(d => { g.fillStyle = C.ink; g.fillRect(xp + d - 3, y - 11, 6, 20); }); pen.text(g, '牆上插座', xp, y + 50, { align: 'center', size: 13, w: 700 });
      const hot = .5 + .5 * Math.sin(t * 4); g.beginPath(); g.moveTo(xp + 26, y); g.lineTo(xs, y); g.strokeStyle = `rgba(229,53,43,${.18 + hot * .22})`; g.lineWidth = 26; g.stroke(); wire([[xp + 26, y], [xs, y]], true); pen.text(g, '延長線', (xp + 26 + xs) / 2, y + 28, { align: 'center', size: 14, w: 700 }); pen.text(g, `${lab.I().toFixed(1)} A 全部擠在這裡`, (xp + 26 + xs) / 2 + (s ? 10 : 0), y - 32, { align: 'center', size: s ? 13 : 17, w: 800, color: '#C43D3D' });
      g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 3; g.beginPath(); g.roundRect(xs, y - 22, xe - xs, 44, 12); g.fill(); g.stroke();
      A.forEach(([k, nm, w], i) => { const x = xs + (xe - xs) * (i + .5) / n, y1 = H * .78, bw = Math.min(88, (xe - xs) / n - 8); wire([[x, y1 - 36], [x, y]], true); [-6, 6].forEach(d => { g.fillStyle = C.ink; g.fillRect(x + d - 2, y - 8, 4, 14); }); g.fillStyle = '#FFF1D6'; g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.roundRect(x - bw / 2, y1 - 36, bw, 72, 12); g.fill(); g.stroke(); pen.text(g, nm, x, y1 - 12, { align: 'center', size: s ? 11 : 15, w: 700, halo: false }); pen.text(g, w + ' W', x, y1 + 14, { align: 'center', size: 13, halo: false, color: C.muted }); pen.text(g, (w / 110).toFixed(1) + ' A', x + (s ? -7 : 8), (y + y1) / 2 - 4, { align: s ? 'right' : 'left', size: s ? 13 : 14, w: 700, color: '#B23F12' }); });
    },
    readouts: () => lab.p.mode === 'house' ? [['總功率', lab.P() + ' W', C.brand, 'PR'], ['總電流', lab.I().toFixed(1) + ' A', '#C2491A', 'IR']] : [],
    describe: () => lab.p.mode === 'house' ? `開了 ${lab.count()} 台電器，總電流 ${lab.I().toFixed(1)} 安培${lab.over() ? '，跳電' : ''}。` : `甲燈泡${lab.lit('one') ? '亮' : '不亮'}，乙燈泡${lab.lit('two') ? '亮' : '不亮'}。`,
  });
  return lab;
};
