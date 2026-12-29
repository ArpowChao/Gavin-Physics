/*
 * 放射性。shield：三種射線的穿透力；half：64 個原子核逐次減半；chain：α、β 衰變時原子核怎麼變。
 * 為了看清楚，half 每次剛好衰變一半；實際上每個原子核何時衰變是隨機的，數量很多時才會很接近一半。
 */
WL.labs.decay = () => {
  const { C, pen, clamp } = WL, EL = { 82: '鉛', 83: '鉍', 84: '釙', 85: '砈', 86: '氡', 87: '鍅', 88: '鐳', 89: '錒', 90: '釷', 91: '鏷', 92: '鈾', 93: '錼', 94: '鈽' }; let t = 0, n = 0, f = 1, A = 238, Z = 92, ev = null;
  // 哪一個先衰變是隨機的：每次重來都重新抽順序
  let R = []; const draw64 = () => { R = Array.from({ length: 64 }, (_, i) => i); for (let i = 63; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [R[i], R[j]] = [R[j], R[i]]; } }, rank = i => R[i]; draw64();
  const GAP = Array.from({ length: 12 }, (_, i) => (i % 6 + Math.random() * .75) / 6);   // 射線粒子的間隔也不固定
  const lab = WL.lab({
    note: '每次剛好衰變一半，是為了看清楚。真正的衰變時間是隨機的，數量很多時才會很接近一半。',
    p: { mode: 'shield', wall: 'none', hot: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['shield', '穿透力'], ['half', '半衰期'], ['chain', '衰變']] },
      { key: 'wall', type: 'seg', label: '擋在前面的東西', options: [['none', '沒有'], ['paper', '一張紙'], ['al', '鋁板'], ['pb', '厚鉛磚']] },
      { key: 'go', type: 'button', label: '再過一個半衰期', act: l => l.go() },
      { key: 'hot', type: 'toggle', label: '用火加熱' },
      { key: 'alpha', type: 'button', label: '放出 α（氦原子核）', act: l => l.emit('a') },
      { key: 'beta', type: 'button', label: '放出 β（電子）', act: l => l.emit('b') },
    ],
    go() { if (n < 5 && f >= 1) { n++; f = 0; } }, n: () => n, left: () => 64 / 2 ** n, settled: () => f >= 1,
    emit(k) { if (Z < 84) return; ev = { k, t: 0 }; if (k === 'a') { A -= 4; Z -= 2; } else Z += 1; lab.seen[k] = true; }, A: () => A, Z: () => Z,
    blocked: r => ({ none: 0, paper: 1, al: 2, pb: 3 })[lab.p.wall] >= { a: 1, b: 2, g: 3 }[r],
    thorium() { A = 234; Z = 90; ev = null; },
    reset() { draw64(); n = 0; f = 1; A = 238; Z = 92; ev = null; }, onParam(k) { if (k.includes('mode')) lab.reset(); },
    update(dt) { t += dt; f = Math.min(1, f + dt * 1.1); if (ev) ev.t += dt; },
    draw(g, W, H) {
      const s = W < 520;
      if (lab.p.mode === 'shield') {
        const x0 = W * .16, xw = W * .56, x1 = W * .95; [['a', 'α', '#FF793F', .32], ['b', 'β', '#395FE9', .54], ['g', 'γ', '#8A3FFC', .76]].forEach(([k, name, c, y]) => { y = H * y; const stop = lab.blocked(k), e = stop ? xw : x1; pen.dot(g, x0 - 24, y, 20, c); pen.text(g, name, x0 - 24, y, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); if (k === 'g') { g.beginPath(); for (let x = x0; x < e; x += 2) x > x0 ? g.lineTo(x, y + 8 * Math.sin((x - t * 160) / 7)) : g.moveTo(x, y); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); } else for (let i = 0; i < 6; i++) { const x = x0 + ((t * 130 + GAP[i + (k === 'b' ? 6 : 0)] * (x1 - x0)) % (x1 - x0)); if (x < e - 6) k === 'a' ? [[-5, -4], [5, -4], [-5, 5], [5, 5]].forEach(([a, b], j) => pen.dot(g, x + a, y + b, 5.5, j % 2 ? '#B4BDD4' : c)) : pen.dot(g, x, y, 5, c, '#fff'); } if (lab.on('res') && lab.p.wall !== 'none') pen.text(g, stop ? '擋住了' : '穿過去', x1 - 4, y - 24, { align: 'right', size: 14, w: 700, color: stop ? C.green : '#C43D3D' }); if (lab.on('who')) pen.text(g, { a: '氦原子核', b: '電子', g: '電磁波' }[k], x0 - 24, y + 34, { align: 'center', size: 13, w: 700, color: C.muted }); });
        const w = { none: 0, paper: 4, al: 14, pb: 46 }[lab.p.wall]; if (w) { g.fillStyle = { paper: '#fff', al: '#B9C3D6', pb: '#4B5268' }[lab.p.wall]; g.strokeStyle = '#7E88A8'; g.lineWidth = 2; g.beginPath(); g.roundRect(xw, H * .2, w, H * .68, 4); g.fill(); g.stroke(); pen.text(g, { paper: '一張紙', al: '鋁板', pb: '厚鉛磚' }[lab.p.wall], xw + w / 2, H * .92, { align: 'center', size: 14, w: 700 }); }
      }
      if (lab.p.mode === 'half') {
        const gr = lab.on('graph'), w = gr && !s ? W * .46 : Math.min(W * .7, H * .62), c = Math.min(w, H * .62) / 8, x0 = gr && !s ? W * .06 : (W - c * 8) / 2, y0 = s && gr ? H * .2 : H * .24, cc = s && gr ? c * .62 : c, xx = s && gr ? (W - cc * 8) / 2 : x0, a = 64 / 2 ** n, b = n ? 64 / 2 ** (n - 1) : 64;
        for (let i = 0; i < 64; i++) { const r = rank(i), alive = r < a, dying = !alive && r < b && f < 1; const x = xx + (i % 8 + .5) * cc, y = y0 + (Math.floor(i / 8) + .5) * cc; pen.dot(g, x, y, cc * .36 * (dying ? 1 + Math.sin(f * 3.14) * .5 : 1), alive ? C.orange : dying ? '#FFC83D' : '#D5DBEE'); }
        if (lab.on('cnt')) pen.pill(g, `還沒衰變：${a} 個`, xx + cc * 4, y0 - 20, C.ink, '#fff', 15);
        if (lab.p.hot) for (let i = 0; i < 5; i++) { const x = xx + (i + .7) * cc * 1.6; g.beginPath(); g.moveTo(x - 12, y0 + cc * 8 + 26); g.quadraticCurveTo(x - 10, y0 + cc * 8 + 4 + Math.sin(t * 9 + i) * 5, x, y0 + cc * 8 - 4); g.quadraticCurveTo(x + 12, y0 + cc * 8 + 6, x + 12, y0 + cc * 8 + 26); g.closePath(); g.fillStyle = '#FF793F'; g.fill(); }
        if (gr) { const X0 = s ? W * .14 : W * .62, X1 = W * .95, Y1 = s ? H * .92 : H * .82, Y0 = s ? H * .68 : H * .28, X = q => X0 + q / 5 * (X1 - X0), Y = v => Y1 - v / 64 * (Y1 - Y0); pen.line(g, X0, Y0 - 8, X0, Y1, '#5B6685', 2); pen.line(g, X0, Y1, X1, Y1, '#5B6685', 2); for (let q = 0; q <= 5; q++) pen.text(g, q + '', X(q), Y1 + 13, { align: 'center', size: 13, color: C.muted }); g.beginPath(); for (let q = 0; q <= n - 1 + f + 1e-6; q += .05) { const v = Y(64 / 2 ** q); q ? g.lineTo(X(q), v) : g.moveTo(X(q), v); } g.strokeStyle = C.brand; g.lineWidth = 3.5; g.stroke(); for (let q = 0; q <= n; q++) { pen.dot(g, X(q), Y(64 / 2 ** q), 6, C.orange, '#fff'); if (!s) pen.text(g, 64 / 2 ** q + '', X(q) + 6, Y(64 / 2 ** q) - 14, { size: 13, w: 700 }); } if (!s) { pen.text(g, '還沒衰變的個數', X0 - 6, Y0 - 42, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, '過了幾個半衰期', X1, Y1 + 32, { align: 'right', size: 13, w: 700, color: C.muted }); } }
      }
      if (lab.p.mode === 'chain') {
        const cx = W * .42, cy = H * .5, R = Math.min(W * .16, H * .17); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = R * Math.sqrt(i / 34); pen.dot(g, cx + q * Math.cos(a), cy + q * Math.sin(a), R * .2, i % 5 < 2 ? C.orange : '#A3AEC8', '#fff'); }
        pen.text(g, `${EL[Z] || ''}-${A}`, cx, cy + R + 34, { align: 'center', size: 22, w: 800 }); if (lab.on('az')) { pen.text(g, `質量數 ${A}`, cx, cy + R + 62, { align: 'center', size: 15, w: 700, color: C.blue }); pen.text(g, `原子序 ${Z}`, cx, cy + R + 84, { align: 'center', size: 15, w: 700, color: '#B23F12' }); }
        if (ev && ev.t < 2.4) { const x = cx + R + ev.t * 150, y = cy - ev.t * 40; if (ev.k === 'a') { [[-7, -6], [7, -6], [-7, 7], [7, 7]].forEach(([a, b], j) => pen.dot(g, x + a, y + b, 8, j % 2 ? '#A3AEC8' : C.orange, '#fff')); pen.text(g, 'α', x, y - 26, { align: 'center', size: 18, w: 800, color: '#B23F12' }); } else { pen.dot(g, x, y, 9, C.blue, '#fff'); pen.text(g, 'β', x, y - 22, { align: 'center', size: 18, w: 800, color: C.blue }); } }
      }
    },
    readouts: () => lab.p.mode === 'half' ? [['過了幾個半衰期', n + ' 個', C.blue, 'nR'], ['剩下的比例', n ? '1/' + 2 ** n : '全部', '#C2491A', 'lR']] : lab.p.mode === 'chain' ? [['質量數', A + '', C.blue, 'AR'], ['原子序', Z + '', '#C2491A', 'ZR']] : [],
    describe: () => lab.p.mode === 'half' ? `過了 ${n} 個半衰期，剩下 ${64 / 2 ** n} 個。` : lab.p.mode === 'chain' ? `${EL[Z]}，質量數 ${A}，原子序 ${Z}。` : '三種射線的穿透力。',
  });
  return lab;
};
