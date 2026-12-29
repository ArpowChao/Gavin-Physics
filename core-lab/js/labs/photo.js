/*
 * 第 8 關：光電效應。
 * 模型：一顆光子最多交給一個電子；E > W 時射出電子，最大動能 = E − W。為了看清楚，假設每顆能量足夠的光子都打出一個電子。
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
      t += dt; next -= dt; if (next <= 0) { next += 1 / lab.p.I; ph.push({ k: 0, d: ((ph.length * 37 + Math.floor(t * 10)) % 11 - 5) / 5, E: lab.p.E }); }
      ph.forEach(q => { q.k += dt / 1.1; if (q.k >= 1 && !q.x) { q.x = 1; hits++; if (lab.can()) { out++; el.push({ d: q.d, k: 0, v: .35 + Math.sqrt(lab.Ek()) * .5, a: -.5 + (out * 53 % 17) / 17 }); } else fl.push({ d: q.d, k: 0 }); } });
      ph = ph.filter(q => !q.x); el.forEach(q => { q.k += dt * q.v; }); el = el.filter(q => q.k < 1.6); fl.forEach(q => { q.k += dt * 2.6; }); fl = fl.filter(q => q.k < 1);
    },
    draw(g, W, H) {
      const s = W < 520, py = H * (s && lab.on('bill') ? .62 : .74), px = W * .1, pw = W * (s ? .8 : .52), mid = px + pw * .5, lx = W * (s ? .2 : .12), ly = 104, col = lab.rgb(lab.p.E);
      // 金屬板
      const G = g.createLinearGradient(0, py, 0, py + 34); G.addColorStop(0, '#E8ECF6'); G.addColorStop(.5, '#A9B3CD'); G.addColorStop(1, '#7C87A8'); g.fillStyle = G; g.beginPath(); g.roundRect(px, py, pw, 34, 7); g.fill(); for (let i = 0; i < 12; i++) pen.dot(g, px + pw * (i + .5) / 12, py + 12 + (i % 2) * 9, 4, '#395FE9', '#DCE6FF');
      pen.text(g, `${MET[lab.p.W][0]}${lab.on('Wt') ? `　脫離需要 ${lab.Wv()} eV` : ''}`, px, py + 52, { size: 14, w: 700 });
      // 燈
      const T = d => [mid + d * pw * .34, py]; g.beginPath(); g.moveTo(lx, ly); g.lineTo(...T(-1.15)); g.lineTo(...T(1.15)); g.closePath(); g.globalAlpha = .05 + lab.p.I * .014; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      g.save(); g.translate(lx, ly); g.rotate(Math.atan2(py - ly, mid - lx)); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-40, -17, 48, 34, 10); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(4, -13, 9, 26, 4); g.fill(); g.restore();
      // 光子：小波包，能量越大波越密
      if (lab.on('ph')) ph.forEach(q => { const [X, Yp] = T(q.d), x = lx + (X - lx) * q.k, y = ly + (Yp - ly) * q.k, a = Math.atan2(Yp - ly, X - lx); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); const L = 17, w = 1.1 + lab.p.E * .32; for (let i = -L; i <= L; i++) { const yy = 7 * Math.cos(i / L * Math.PI / 2) * Math.sin(i / L * Math.PI * w * 1.6); i > -L ? g.lineTo(i, yy) : g.moveTo(i, yy); } g.strokeStyle = col; g.lineWidth = 3.4; g.stroke(); g.restore(); });
      fl.forEach(q => { const [X, Yp] = T(q.d); g.beginPath(); g.arc(X, Yp, 6 + q.k * 12, Math.PI, 0); g.strokeStyle = `rgba(120,130,160,${1 - q.k})`; g.lineWidth = 3; g.stroke(); });
      el.forEach(q => { const [X, Yp] = T(q.d), x = X + (q.a * .5 + .45) * q.k * W * .3, y = Yp - q.k * H * .52; pen.line(g, x - (q.a * .5 + .45) * 16 * q.v, y + 18 * q.v, x, y, 'rgba(57,95,233,.3)', 4); pen.dot(g, x, y, 8.5, C.blue, '#fff'); pen.text(g, '−', x, y + .5, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); });
      if (!lab.can() && lab.on('none') && hits > 2) pen.pill(g, '沒有電子跑出來', mid, H * .4, C.ink, '#fff', 15);
      // 能量帳單
      if (lab.on('bill')) { const X = s ? W * .1 : W * .67, w = s ? W * .8 : W * .29, y = s ? H * .9 : H * .28, u = w / 6.2, E = lab.p.E, h = s ? 18 : 30; if (s) { const w0 = lab.Wv(), h2 = 26, ok = lab.can(); pen.text(g, `一顆光子 ${E.toFixed(1)} eV，怎麼分配？`, X, y - 18, { size: 13, w: 700 }); g.fillStyle = '#A9B3CD'; g.beginPath(); g.roundRect(X, y, w0 * u, h2, 6); g.fill(); pen.text(g, `脫離金屬 ${w0}`, X + w0 * u / 2, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); if (ok) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(X + w0 * u, y, lab.Ek() * u, h2, 6); g.fill(); if (lab.Ek() > 1.4) pen.text(g, `動能 ${lab.Ek().toFixed(1)}`, X + (w0 + lab.Ek() / 2) * u, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); } else pen.line(g, X + E * u, y - 5, X + E * u, y + h2 + 5, '#C43D3D', 3); return; }
        pen.text(g, '一顆光子的能量', X, y - 18, { size: 14, w: 700 }); g.fillStyle = col; g.beginPath(); g.roundRect(X, y, E * u, h, 7); g.fill(); pen.text(g, E.toFixed(1), X + E * u / 2, y + h / 2, { align: 'center', size: 14, w: 800, color: '#fff', halo: false });
        if (!s) { const y2 = y + 74, w0 = lab.Wv(); pen.text(g, '怎麼分配', X, y2 - 18, { size: 14, w: 700 }); g.fillStyle = '#A9B3CD'; g.beginPath(); g.roundRect(X, y2, w0 * u, h, 7); g.fill(); pen.text(g, w0 * u > 84 ? '脫離金屬 ' + w0 : String(w0), X + w0 * u / 2, y2 + h / 2, { align: 'center', size: 13, w: 700, halo: false }); if (lab.can()) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(X + w0 * u, y2, lab.Ek() * u, h, 7); g.fill(); if (lab.Ek() > .5) pen.text(g, lab.Ek().toFixed(1), X + (w0 + lab.Ek() / 2) * u, y2 + h / 2, { align: 'center', size: 13, w: 800, halo: false }); pen.text(g, '灰色：脫離金屬', X, y2 + h + 18, { size: 13, w: 700, color: '#5B6685' }); pen.text(g, '橘色：電子的動能', X, y2 + h + 38, { size: 13, w: 700, color: '#B23F12' }); } else { pen.line(g, X + E * u, y2 - 6, X + E * u, y2 + h + 6, '#C43D3D', 3); pen.text(g, '能量不夠，跑不出來', X, y2 + h + 18, { size: 13, w: 700, color: '#C43D3D' }); } } }
      if (lab.on('line') && !s) { const X = W * .68, Yb = H * .9, w = W * .27, hh = H * .26, w0 = lab.Wv(), fx = e => X + e / 6 * w, fy = k => Yb - k / 4 * hh; pen.line(g, X, Yb, X + w, Yb, '#5B6685', 2); pen.line(g, X, Yb, X, Yb - hh, '#5B6685', 2); pen.line(g, fx(w0), Yb, fx(6), fy(6 - w0), C.brand, 3.5); if (lab.can()) pen.dot(g, fx(lab.p.E), fy(lab.Ek()), 8, C.orange, '#fff'); pen.text(g, '電子最大動能', X, Yb - hh - 13, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, '光子能量（頻率）→', X + w, Yb + 15, { align: 'right', size: 13, w: 700, color: C.muted }); }
    },
    readouts: () => [['一顆光子的能量', lab.p.E.toFixed(1) + ' eV', C.brand, 'ER'], ['每秒跑出的電子', (lab.can() ? lab.p.I : 0) + ' 個', C.blue, 'nR'], ['電子最大動能', lab.can() ? lab.Ek().toFixed(1) + ' eV' : '沒有電子', '#C2491A', 'kR']],
    describe: () => `${lab.color(lab.p.E)}，光子能量 ${lab.p.E.toFixed(1)} 電子伏特，照射${MET[lab.p.W][0]}，${lab.can() ? `電子最大動能 ${lab.Ek().toFixed(1)} 電子伏特` : '沒有電子射出'}。`,
  };
  return lab;
};
