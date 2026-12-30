/*
 * 第 8 關：光電效應。
 * 模型：一顆光子最多交給一個電子；E > W 時射出電子，最大動能 = E − W。為了看清楚，假設每顆能量足夠的光子都打出一個電子。
 * 光子到達是隨機的（間隔取指數分布，平均每秒 I 顆），落點、電子的方向也隨機；電子的動能介於 0 和最大動能之間。
 */
WL.labs.photo = () => {
  const { C, pen, clamp } = WL, MET = { a: ['金屬甲', 2], b: ['金屬乙', 3], c: ['金屬丙', 4] }; let t = 0, ph = [], el = [], fl = [], next = 0, out = 0, hits = 0;
  const lab = {
    note: '三種金屬是示意用的，用來比較「脫離需要的能量」不同時的結果。假設每顆能量足夠的光子都打出一個電子。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { E: 1.8, I: 3, W: 'a' }, seen: {},
    controls: [
      { key: 'E', type: 'range', label: '光的顏色', min: 1.8, max: 6, step: .1, color: C.brand, fmt: v => lab.color(v) + (lab.on('ph') ? ` ${v.toFixed(1)} eV` : '') },
      { key: 'I', type: 'range', label: '光的強度', min: 1, max: 10, step: 1, fmt: v => v + (lab.on('ph') ? ' 顆/秒' : ''), color: C.orange },
      { key: 'W', type: 'seg', label: '金屬板', options: [['a', '金屬甲'], ['b', '金屬乙'], ['c', '金屬丙']] },
    ],
    color: E => E > 3.1 ? '紫外光' : E > 2.75 ? '紫光' : E > 2.5 ? '藍光' : E > 2.17 ? '綠光' : E > 2.1 ? '黃光' : E > 2 ? '橘光' : '紅光',
    rgb: E => E > 3.1 ? '#8A3FFC' : E > 2.75 ? '#6E3BE8' : E > 2.5 ? '#2F62F0' : E > 2.17 ? '#23A455' : E > 2.1 ? '#E0B400' : E > 2 ? '#FF8A1F' : '#E5352B',
    Wv: () => MET[lab.p.W][1], Ek: () => Math.max(0, +(lab.p.E - lab.Wv()).toFixed(2)), can: () => lab.p.E > lab.Wv() + 1e-9, out: () => out, hits: () => hits,
    reset() { ph = []; el = []; fl = []; next = 0; out = 0; hits = 0; }, onParam() { out = 0; hits = 0; },
    update(dt) {
      t += dt; next -= dt; while (next <= 0) { next += Math.min(2.5, -Math.log(1 - Math.random())) / .918 / lab.p.I; ph.push({ k: 0, d: Math.random() * 2 - 1, E: lab.p.E }); }   // 間隔最長限制 2.5 倍，除以 .918 讓平均維持 1/I
      ph.forEach(q => { q.k += dt / 1.1; if (q.k >= 1 && !q.x) { q.x = 1; hits++; if (lab.can()) { out++; const u = Math.random(), sn = (Math.random() * 2 - 1) * .8; el.push({ d: q.d, k: 0, v: .35 + Math.sqrt(lab.Ek() * (1 - .8 * u * u)) * .5, sn, cs: Math.sqrt(1 - sn * sn) }); } else fl.push({ d: q.d, k: 0 }); } });
      ph = ph.filter(q => !q.x); el.forEach(q => { q.k += dt * q.v; }); el = el.filter(q => q.k * q.cs < 1.6); fl.forEach(q => { q.k += dt * 2.6; }); fl = fl.filter(q => q.k < 1);
    },
    draw(g, W, H) {
      const s = W < 520, py = H * (s && lab.on('bill') ? .57 : .74), px = W * .1, pw = W * (s ? .8 : .52), mid = px + pw * .5, lx = W * (s ? .2 : .12), ly = s && H < 380 ? 90 : 104, col = lab.rgb(lab.p.E);
      // 金屬板
      const G = g.createLinearGradient(0, py, 0, py + 34); G.addColorStop(0, '#E8ECF6'); G.addColorStop(.5, '#A9B3CD'); G.addColorStop(1, '#7C87A8'); g.fillStyle = G; g.beginPath(); g.roundRect(px, py, pw, 34, 7); g.fill(); for (let i = 0; i < 12; i++) pen.dot(g, px + pw * (i + .5) / 12, py + 12 + (i % 2) * 9, 4, '#395FE9', '#DCE6FF');
      pen.text(g, `${MET[lab.p.W][0]}${lab.on('Wt') ? `　電子要 ${lab.Wv()} eV 才能離開` : ''}`, px, py + 52, { size: 14, w: 700 });
      // 燈
      const T = d => [mid + d * pw * .34, py]; g.beginPath(); g.moveTo(lx, ly); g.lineTo(...T(-1.15)); g.lineTo(...T(1.15)); g.closePath(); g.globalAlpha = .05 + lab.p.I * .014; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      g.save(); g.translate(lx, ly); g.rotate(Math.atan2(py - ly, mid - lx)); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-40, -17, 48, 34, 10); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(4, -13, 9, 26, 4); g.fill(); g.restore();
      // 光子：小波包，能量越大波越密
      if (lab.on('ph')) ph.forEach(q => { const [X, Yp] = T(q.d), x = lx + (X - lx) * q.k, y = ly + (Yp - ly) * q.k, a = Math.atan2(Yp - ly, X - lx); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); const L = 17, w = 1.1 + lab.p.E * .32; for (let i = -L; i <= L; i++) { const yy = 7 * Math.cos(i / L * Math.PI / 2) * Math.sin(i / L * Math.PI * w * 1.6); i > -L ? g.lineTo(i, yy) : g.moveTo(i, yy); } g.strokeStyle = col; g.lineWidth = 3.4; g.stroke(); g.restore(); });
      fl.forEach(q => { const [X, Yp] = T(q.d); g.beginPath(); g.arc(X, Yp, 6 + q.k * 12, Math.PI, 0); g.strokeStyle = `rgba(120,130,160,${1 - q.k})`; g.lineWidth = 3; g.stroke(); });
      el.forEach(q => { const [X, Yp] = T(q.d), x = X + q.sn * q.k * H * .55, y = Yp - q.cs * q.k * H * .55; pen.line(g, x - q.sn * 22 * q.v, y + q.cs * 22 * q.v, x, y, 'rgba(57,95,233,.3)', 4); pen.dot(g, x, y, 8.5, C.blue, '#fff'); pen.text(g, '−', x, y + .5, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); });
      if (!lab.can() && lab.on('none') && hits > 2) pen.pill(g, '沒有電子跑出來', mid, H * .4, C.ink, '#fff', 15);
      // 能量去哪了：光子給的 ＝ 離開金屬用掉的 ＋ 剩下的動能
      if (lab.on('bill')) { const X = s ? W * .1 : W * .67, w = s ? W * .8 : W * .29, y = s ? H - 32 : H * .28, u = w / 6.2, E = lab.p.E, h = s ? 18 : 30; if (s) { const w0 = lab.Wv(), h2 = 26, ok = lab.can(); pen.text(g, `一顆光子給 ${E.toFixed(1)} eV，去哪了？`, X, y - 15, { size: 13, w: 700 }); g.fillStyle = '#A9B3CD'; g.beginPath(); g.roundRect(X, y, Math.min(w0, E) * u, h2, 6); g.fill(); pen.text(g, ok ? `離開金屬 ${w0}` : '不夠用', X + Math.min(w0, E) * u / 2, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); if (ok) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(X + w0 * u, y, lab.Ek() * u, h2, 6); g.fill(); if (lab.Ek() > 1.4) pen.text(g, `動能 ${lab.Ek().toFixed(1)}`, X + (w0 + lab.Ek() / 2) * u, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); } else { g.setLineDash([5, 5]); g.strokeStyle = '#C43D3D'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(X, y, w0 * u, h2, 6); g.stroke(); g.setLineDash([]); pen.text(g, `要 ${w0} 才能離開`, X + w0 * u + 8, y + h2 / 2, { size: 13, w: 700, color: '#C43D3D' }); } return; }
        const free = lab.on('line'), x0 = W * .665, bw = W * .315, top = free ? 74 : H * .13, yb = free ? H * .5 : H * .84, v = (yb - top - 62) / 6.2, w0 = lab.Wv(), ok = lab.can(), c1 = x0 + bw * .07, c2 = x0 + bw * .4, wb = bw * .22, tx = c2 + wb + 9;
        g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect(x0, top, bw, yb - top + 34, 18); g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.line; g.stroke();
        pen.text(g, '光子的能量去哪了？（eV）', x0 + bw / 2, top + 22, { align: 'center', size: Math.min(15, bw / 13), w: 800, halo: false });
        const bar = (x, y0, e, fill, txt, tc) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y0 - e * v, wb, e * v, 7); g.fill(); if (e * v > 20) pen.text(g, txt, x + wb / 2, y0 - e * v / 2, { align: 'center', size: 17, w: 800, color: tc, halo: false }); };
        bar(c1, yb, E, col, E.toFixed(1), '#fff'); pen.text(g, '光子給的', c1 + wb / 2, yb + 17, { align: 'center', size: 13, w: 700, halo: false });
        pen.line(g, c1 + wb, yb - w0 * v, tx + bw * .26, yb - w0 * v, '#8A93AD', 2, [5, 5]);
        if (ok) { bar(c2, yb, w0, '#A9B3CD', String(w0), C.ink); bar(c2, yb - w0 * v, lab.Ek(), C.orange, lab.Ek().toFixed(1), C.ink); pen.text(g, '離開金屬', tx, yb - w0 * v / 2 - 9, { size: 13, w: 700, color: '#4C5674', halo: false }); pen.text(g, '用掉的 W', tx, yb - w0 * v / 2 + 9, { size: 13, w: 700, color: '#4C5674', halo: false }); if (lab.Ek() * v > 14) { const my = yb - (w0 + lab.Ek() / 2) * v; pen.text(g, '剩下的', tx, my - 9, { size: 13, w: 700, color: '#B23F12', halo: false }); pen.text(g, '變動能', tx, my + 9, { size: 13, w: 700, color: '#B23F12', halo: false }); } }
        else { bar(c2, yb, E, '#A9B3CD', '', C.ink); g.setLineDash([5, 5]); g.strokeStyle = '#C43D3D'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(c2, yb - w0 * v, wb, w0 * v, 7); g.stroke(); g.setLineDash([]); pen.text(g, `要 ${w0} 才能`, tx, yb - w0 * v / 2 - 9, { size: 13, w: 700, color: '#C43D3D', halo: false }); pen.text(g, '離開金屬', tx, yb - w0 * v / 2 + 9, { size: 13, w: 700, color: '#C43D3D', halo: false }); }
        pen.text(g, '電子怎麼用', c2 + wb / 2, yb + 17, { align: 'center', size: 13, w: 700, halo: false });
      }
      if (lab.on('line') && !s) { const X = W * .68, Yb = H * .9, w = W * .27, hh = H * .26, w0 = lab.Wv(), fx = e => X + e / 6 * w, fy = k => Yb - k / 4 * hh; pen.line(g, X, Yb, X + w, Yb, '#5B6685', 2); pen.line(g, X, Yb, X, Yb - hh, '#5B6685', 2); pen.line(g, fx(w0), Yb, fx(6), fy(6 - w0), C.brand, 3.5); if (lab.can()) pen.dot(g, fx(lab.p.E), fy(lab.Ek()), 8, C.orange, '#fff'); pen.text(g, '電子最大動能', X, Yb - hh - 13, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, '光子能量（頻率）→', X + w, Yb + 15, { align: 'right', size: 13, w: 700, color: C.muted }); }
    },
    readouts: () => [['一顆光子的能量', lab.p.E.toFixed(1) + ' eV', C.brand, 'ER'], ['平均每秒跑出的電子', (lab.can() ? lab.p.I : 0) + ' 個', C.blue, 'nR'], ['電子最大動能', lab.can() ? lab.Ek().toFixed(1) + ' eV' : '沒有電子', '#C2491A', 'kR']],
    describe: () => `${lab.color(lab.p.E)}，光子能量 ${lab.p.E.toFixed(1)} 電子伏特，照射${MET[lab.p.W][0]}，${lab.can() ? `電子最大動能 ${lab.Ek().toFixed(1)} 電子伏特` : '沒有電子射出'}。`,
  };
  return lab;
};
