/*
 * 單位與數量級。zoom：以 10 的次方放大縮小；order：對數尺上判斷數量級；unit：七個基本單位；pre：前綴詞階梯；tree：導出單位怎麼組出來；sum：三者的總整理。
 * 尺寸取常用的數量級：原子核 10⁻¹⁵、原子 10⁻¹⁰、細胞 10⁻⁵、硬幣 10⁻²、水宮鳥 10⁰、操場 10²、地球 10⁷、地球到太陽 10¹¹、銀河系 10²¹ 公尺。
 */
WL.labs.scale = () => {
  const { C, pen, clamp, sup } = WL; let t = 0, z = 0;
  const OBJ = [
    [-15, '原子核', (g, r) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = r * .62 * Math.sqrt(i / 12); pen.dot(g, q * Math.cos(a), q * Math.sin(a), r * .3, i % 2 ? '#FF793F' : '#9AA5C6', '#fff'); } }],
    [-10, '原子', (g, r) => { const G = g.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, 'rgba(57,95,233,.75)'); G.addColorStop(.6, 'rgba(57,95,233,.3)'); G.addColorStop(1, 'rgba(57,95,233,.05)'); pen.dot(g, 0, 0, r, G); pen.dot(g, 0, 0, Math.max(1.5, r * .02), '#FF793F'); }],
    [-5, '細胞', (g, r) => { g.beginPath(); for (let a = 0; a < 6.4; a += .2) { const q = r * (1 + .05 * Math.sin(a * 5 + t)); g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fillStyle = '#FFD9CC'; g.fill(); g.lineWidth = Math.max(1, r * .04); g.strokeStyle = '#F07F45'; g.stroke(); pen.dot(g, r * .15, -r * .1, r * .32, '#F2A183'); }],
    [-2, '硬幣', (g, r) => { pen.dot(g, 0, 0, r, '#D9A441'); g.beginPath(); g.arc(0, 0, r * .84, 0, 7); g.lineWidth = Math.max(1, r * .05); g.strokeStyle = '#9C7020'; g.stroke(); if (r > 20) pen.text(g, '1', 0, 0, { align: 'center', size: r, w: 800, color: '#9C7020', halo: false }); }],
    [0, '水宮鳥', (g, r) => WL.drawBird(g, 'happy', 0, r, r * 2.1)],
    [2, '操場', (g, r) => { g.beginPath(); g.roundRect(-r, -r * .55, r * 2, r * 1.1, r * .55); g.fillStyle = '#E98A5A'; g.fill(); g.beginPath(); g.roundRect(-r * .78, -r * .35, r * 1.56, r * .7, r * .35); g.fillStyle = '#7CC46B'; g.fill(); }],
    [7, '地球', (g, r) => { const G = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); G.addColorStop(0, '#BFE4FF'); G.addColorStop(.5, '#4C9BFF'); G.addColorStop(1, '#1B3F9E'); pen.dot(g, 0, 0, r, G); }],
    [11, '地球到太陽的距離', (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 2.5; g.strokeStyle = '#8D97B4'; g.stroke(); pen.dot(g, 0, 0, Math.max(3, r * .06), '#FFC83D'); pen.dot(g, r * Math.cos(t * .5), r * Math.sin(t * .5), Math.max(2, r * .03), '#395FE9'); }],
    [21, '銀河系', (g, r) => { for (let i = 0; i < 160; i++) { const a = i / 13 + (i % 2) * Math.PI + t * .1, q = r * Math.sqrt(i / 160); pen.dot(g, q * Math.cos(a), q * .5 * Math.sin(a), Math.max(1, r * .018), i % 3 ? '#8E84F2' : '#F0A43C'); } pen.dot(g, 0, 0, r * .12, '#FFC83D'); }],
  ];
  const BASE = [['長度', 'm'], ['質量', 'kg'], ['時間', 's'], ['電流', 'A'], ['溫度', 'K'], ['物質量', 'mol'], ['光強度', 'cd']];
  // 前綴詞：次方 → [符號, 讀法, 例子的單位, 完整數字, 生活例子]
  const PRE = { 9: ['G', '吉', 'Hz', '1000000000', 'Wi-Fi 的頻率約 2.4 GHz'], 6: ['M', '百萬', 'Hz', '1000000', 'FM 廣播約 100 MHz'], 3: ['k', '千', 'm', '1000', '走路 15 分鐘約 1 km'], 0: ['', '沒有前綴', 'm', '1', '水宮鳥高約 1 m'], [-3]: ['m', '毫', 'm', '0.001', '硬幣厚度約 2 mm'], [-6]: ['μ', '微', 'm', '0.000001', '細胞約 10 μm'], [-9]: ['n', '奈', 'm', '0.000000001', '可見光波長約 400–700 nm'] };
  const DER = [['N', '牛頓', '力', '質量 × 加速度', 'kg·m/s²'], ['J', '焦耳', '功、能量', '力 × 距離', 'kg·m²/s²', 'jw'], ['W', '瓦特', '功率', '功 ÷ 時間', 'kg·m²/s³', 'jw'], ['C', '庫侖', '電量', '電流 × 時間', 'A·s', 'el'], ['V', '伏特', '電壓', '能量 ÷ 電量', 'J/C', 'el']];
  /** 10 的次方：指數另外畫大一點，手機上才分得出 6 和 9。x 是整組的中心（center）或右緣（right） */
  const pow = (g, k, x, y, o, tail) => {
    const z = o.size, a = (o.pre || '') + '10', b = (k < 0 ? '−' : '') + Math.abs(k), c = tail || '', wd = (s, q) => { g.font = `${o.w || 700} ${q}px ${WL.FONT}`; return g.measureText(s).width; }, w1 = wd(a, z), w2 = wd(b, z * .74), w3 = wd(c, z), all = w1 + w2 + w3 + 1, x0 = o.align === 'right' ? x - all : x - all / 2, q = Object.assign({}, o, { align: 'left' });
    pen.text(g, a, x0, y, q); pen.text(g, b, x0 + w1 + 1, y - z * .34, Object.assign({}, q, { size: z * .74 })); if (c) pen.text(g, c, x0 + w1 + w2 + 1, y, q);
  };
  const lab = WL.lab({
    note: '圖中的框每調 1 格，寬度就差 10 倍。物體大小只取數量級，不是精確數值。',
    p: { mode: 'zoom', n: 0, a: 2, pf: 0 }, pre: v => PRE[v],
    controls: [
      { key: 'n', type: 'range', label: '框的寬度是 10 的幾次方公尺', min: -15, max: 21, step: 1, color: C.brand, fmt: v => '10' + sup(v) + ' m' },
      { key: 'a', type: 'range', label: '前面的數字 a', min: 1, max: 9.9, step: .1, color: C.orange, teach: true },
      { key: 'pf', type: 'range', label: '前綴詞', min: -9, max: 9, step: 3, color: C.brand, fmt: v => `${PRE[v][0] || '（無）'} = 10${sup(v)}` },
      { key: 'mode', type: 'seg', label: '實驗台', options: [['zoom', '放大縮小'], ['order', '數量級'], ['unit', '基本單位'], ['pre', '前綴詞'], ['tree', '導出單位'], ['sum', '總整理']] },
    ],
    reset() { z = lab.p.n; }, z: () => z,
    near: () => OBJ.find(o => o[0] === lab.p.n),
    update(dt) { t += dt; z += clamp(lab.p.n - z, -dt * 7, dt * 7); if (Math.abs(lab.p.n - z) < .01) z = lab.p.n; },
    draw(g, W, H) {
      if (lab.p.mode === 'order') return lab.order(g, W, H); if (lab.p.mode === 'unit') return lab.unit(g, W, H); if (['cmp', 'pre', 'tree', 'sum'].includes(lab.p.mode)) return lab[lab.p.mode === 'pre' ? 'ladder' : lab.p.mode](g, W, H);
      const s = W < 520, cx = W / 2, cy = H * (s ? .57 : .53), R = Math.min(W * .3, H * (s ? .26 : .3));
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      [...OBJ].reverse().forEach(([e, name, f]) => { const r = R * Math.pow(10, e - z) * .95; if (r < 2 || r > W * 6) return; g.save(); g.translate(cx, cy); g.globalAlpha = clamp(1.5 - Math.log10(r / R) * 1.8, 0, 1); f(g, r); g.restore(); });
      g.restore();
      g.setLineDash([7, 7]); g.strokeStyle = C.brand; g.lineWidth = 2.5; g.strokeRect(cx - R, cy - R, R * 2, R * 2); g.setLineDash([]);
      pen.dim(g, cx - R, cy + R + 20, cx + R, cy + R + 20, `框的寬度 10${sup(Math.round(z))} 公尺`, C.brand, { side: 18 });
      const o = lab.near(); if (o && lab.on('name') && z === lab.p.n) pen.pill(g, o[1], cx, cy - R - 20, C.orange, C.ink, 16);
      if (!s) { const x = W - 46, y0 = H * .2, y1 = H * .88; pen.line(g, x, y0, x, y1, '#C9D2EE', 4); for (let e = -15; e <= 21; e += 6) pen.text(g, '10' + sup(e), x - 12, y1 - (e + 15) / 36 * (y1 - y0), { align: 'right', size: 13, color: C.muted }); pen.dot(g, x, y1 - (z + 15) / 36 * (y1 - y0), 8, C.brand, '#fff'); }
    },
    /** 原子和原子核並排，中間一次一次除以 10 */
    cmp(g, W, H) {
      const s = W < 520, y = H * .36, r = Math.min(W * .15, H * .2), xa = W * .2, xb = W * .8, y2 = H * .76, x0 = W * .09, x1 = W * .91, u = (x1 - x0) / 5;
      const at = (i, x, q) => { g.save(); g.translate(x, y); OBJ[i][2](g, q); g.restore(); }; at(1, xa, r); at(0, xb, r * .8);
      pen.text(g, '原子', xa, y - r - 18, { align: 'center', size: 17, w: 800 }); pen.text(g, '原子核（放大來看）', xb, y - r - 18, { align: 'center', size: s ? 13 : 17, w: 800 });
      const d = lab.on('done'); pen.text(g, d ? '差 100000 倍' : '差幾倍？', W / 2, y, { align: 'center', size: s ? 16 : 22, w: 800, color: '#B23F12' });
      for (let i = 0; i <= 5; i++) { const x = x0 + i * u; pen.dot(g, x, y2, 8, i === 0 || i === 5 ? C.orange : C.brand, '#fff'); pen.text(g, '10' + sup(-10 - i), x, y2 + 26, { align: 'center', size: s ? 13 : 16, w: 700 }); if (i < 5) { pen.arrow(g, x + 12, y2, x + u - 12, y2, '#A9A1F2', 4); pen.text(g, '÷10', x + u / 2, y2 - 18, { align: 'center', size: s ? 13 : 15, w: 700, color: C.brand }); } }
      pen.text(g, '原子', x0, y2 + 48, { align: 'center', size: 13, color: C.muted }); pen.text(g, '原子核', x1, y2 + 48, { align: 'center', size: 13, color: C.muted });
    },
    order(g, W, H) {
      const x0 = W * .1, x1 = W * .9, y = H * .56, X = v => x0 + Math.log10(v) * (x1 - x0), a = lab.p.a, up = a >= Math.sqrt(10);
      if (lab.on('side')) { g.fillStyle = 'rgba(57,95,233,.12)'; g.fillRect(x0, y - 60, X(Math.sqrt(10)) - x0, 60); g.fillStyle = 'rgba(255,121,63,.16)'; g.fillRect(X(Math.sqrt(10)), y - 60, x1 - X(Math.sqrt(10)), 60); }
      pen.line(g, x0, y, x1, y, '#5B6685', 4); for (let v = 1; v <= 10; v++) { pen.line(g, X(v), y, X(v), y + 10, '#5B6685', 2.5); pen.text(g, v + '', X(v), y + 25, { align: 'center', size: 14, w: v === 1 || v === 10 ? 800 : 600 }); }
      if (lab.on('mid')) { const m = X(Math.sqrt(10)); pen.line(g, m, y - 74, m, y + 44, '#C43D3D', 2.5, [5, 5]); pen.text(g, '正中間 3.16', m, y + 58, { align: 'center', size: 14, w: 700, color: '#C43D3D' }); }
      pen.dot(g, X(a), y, 11, C.orange, '#fff'); pen.text(g, `${a.toFixed(1)} × 10⁸`, X(a), y - 28, { align: 'center', size: 18, w: 800 });
      if (lab.on('side')) pen.pill(g, `比較靠近 ${up ? '10⁹' : '10⁸'}`, W / 2, H * .3, up ? C.orange : C.blue, up ? C.ink : '#fff', 17);
      pen.text(g, '10⁸', x0, y + 48, { align: 'center', size: 15, w: 700, color: C.muted }); pen.text(g, '10⁹', x1, y + 48, { align: 'center', size: 15, w: 700, color: C.muted });
    },
    unit(g, W, H) {
      const s = W < 520, n = s ? 4 : 7, w = Math.min(92, (W - 40) / n - 8), h = s ? 62 : 74, x0 = (W - n * (w + 8) + 8) / 2, y0 = s ? 90 : H * .24;
      pen.text(g, '七個基本單位', W / 2, y0 - 18, { align: 'center', size: 15, w: 700, color: C.muted });
      BASE.forEach(([a, b], i) => { const x = x0 + (i % n) * (w + 8), y = y0 + Math.floor(i / n) * (h + 8), hot = i < 3 && lab.on('hot') || i === 1 && lab.on('kg'); g.beginPath(); g.roundRect(x, y, w, h, 14); g.fillStyle = hot ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = hot ? C.orange : C.line; g.stroke(); pen.text(g, b, x + w / 2, y + (s ? 23 : 28), { align: 'center', size: 21, w: 800, halo: false, color: hot ? '#B23F12' : C.brand }); pen.text(g, a, x + w / 2, y + (s ? 46 : 55), { align: 'center', size: 13, halo: false, color: C.muted }); });
      if (lab.see && lab.on('kg')) { const y = H * (s ? .76 : .7), x = W * .28, w2 = s ? 54 : 74, h2 = s ? 60 : 78, nw = lab.on('h'); const M = g.createLinearGradient(x - w2 / 2, 0, x + w2 / 2, 0); M.addColorStop(0, '#8993B0'); M.addColorStop(.4, '#F3F5FA'); M.addColorStop(1, '#7E88A8'); g.fillStyle = M; g.beginPath(); g.roundRect(x - w2 / 2, y - h2 / 2, w2, h2, 6); g.fill(); g.lineWidth = 2; g.strokeStyle = '#5B6685'; g.stroke();
        pen.text(g, '以前：一塊金屬', x, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); pen.arrow(g, W * .42, y, W * .56, y, C.brand, 6); g.beginPath(); g.roundRect(W * .72 - 62, y - h2 / 2, 124, h2, 16); g.fillStyle = nw ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = nw ? C.orange : C.line; g.stroke(); pen.text(g, nw ? 'h' : '？', W * .72, y, { align: 'center', size: 34, w: 800, color: '#B23F12', halo: false }); pen.text(g, nw ? '現在：普朗克常數' : '現在', W * .72, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); }
      if (lab.on('der')) { const y = s ? H * .74 : H * .68; pen.text(g, '1 牛頓（N）', W / 2, y - 26, { align: 'center', size: 17, w: 700 }); pen.pill(g, 'kg × m ÷ s²', W / 2, y + 12, C.orange, C.ink, 20); }
    },
    /** 前綴詞階梯：每一階差 1000 倍 */
    ladder(g, W, H) {
      const s = W < 520, K = [9, 6, 3, 0, -3, -6, -9], y0 = s ? 66 : 74, h = (H - y0 - 16) / 7, x0 = s ? 12 : W * .06, w = s ? W * .4 : W * .36, cur = lab.p.pf;
      K.forEach((k, i) => { const [m, name] = PRE[k], y = y0 + i * h, on = k === cur; g.beginPath(); g.roundRect(x0, y + 3, w, h - 6, 12); g.fillStyle = on ? C.brand : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? C.brand : C.line; g.stroke(); const c = on ? '#fff' : C.ink;
        pen.text(g, m || '1', x0 + (s ? 20 : 34), y + h / 2, { align: 'center', size: s ? 19 : 25, w: 800, color: on ? '#fff' : C.brand, halo: false }); pen.text(g, name, x0 + (s ? 38 : 66), y + h / 2, { size: s ? 12 : 16, w: 700, color: c, halo: false }); pow(g, k, x0 + w - (s ? 8 : 18), y + h / 2 + 2, { align: 'right', size: s ? 14 : 19, w: 700, color: c, halo: false }); });
      if (lab.on('step')) for (let i = 0; i < 6; i++) { const y = y0 + (i + 1) * h, x = x0 + w + (s ? 9 : 16); g.beginPath(); g.moveTo(x, y + h * .32); g.quadraticCurveTo(x + (s ? 14 : 22), y, x, y - h * .32); g.strokeStyle = C.orange; g.lineWidth = 2.5; g.stroke(); if (!s) pen.text(g, '× 1000', x + 18, y, { size: 13, w: 700, color: '#B23F12' }); }
      const [m, name, u, full, ex] = PRE[cur], cx = s ? W * .73 : W * .75, cy = H * .5, big = s ? 30 : 46;
      pen.text(g, `1 ${m}${u}`, cx, cy - (s ? 62 : 84), { align: 'center', size: big, w: 800, color: C.brand }); pow(g, cur, cx, cy - (s ? 22 : 28), { align: 'center', size: s ? 21 : 30, w: 700, pre: '= ' }, ' ' + u); pen.text(g, `= ${full} ${u}`, cx, cy + (s ? 10 : 14), { align: 'center', size: s ? (full.length > 9 ? 13 : 16) : 20, w: 600, color: C.muted });
      const E = s && ex.length > 10 ? [ex.slice(0, ex.indexOf('約') + 1), ex.slice(ex.indexOf('約') + 1).trim()] : [ex]; E.forEach((q, i) => pen.text(g, q, cx, cy + (s ? 48 : 66) + i * 21, { align: 'center', size: s ? 13 : 17, w: 700, color: '#B23F12' }));
      if (u === 'Hz') pen.text(g, 'Hz（赫）是每秒幾次', cx, cy + (s ? 94 : 98), { align: 'center', size: s ? 12 : 14, color: C.muted });
    },
    /** 導出單位：上面是要用到的基本單位，下面一列一列組出來 */
    tree(g, W, H) {
      const s = W < 520, R = DER.filter(d => d[5] !== 'el' || lab.on('elq')), y0 = s ? 66 : 78, h = Math.min(s ? 60 : 82, (H - y0 - 14) / R.length), x0 = s ? 10 : W * .06, w = W - x0 * 2;
      R.forEach(([m, name, q, how, base, key], i) => { const y = y0 + i * h, open = !key || lab.on(key), cy = y + h / 2; g.beginPath(); g.roundRect(x0, y + 4, w, h - 8, 14); g.fillStyle = open ? '#fff' : 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 2; g.strokeStyle = open ? C.orange : C.line; g.stroke();
        pen.text(g, m, x0 + (s ? 20 : 38), cy, { align: 'center', size: s ? 22 : 30, w: 800, color: '#B23F12', halo: false }); pen.text(g, name, x0 + (s ? 38 : 72), cy - (s ? 9 : 11), { size: s ? 13 : 17, w: 800, halo: false }); pen.text(g, q, x0 + (s ? 38 : 72), cy + (s ? 9 : 13), { size: s ? 11.5 : 14, color: C.muted, halo: false });
        pen.text(g, how, x0 + w * (s ? .47 : .47), cy, { align: 'center', size: s ? 12.5 : 17, w: 700, halo: false }); pen.pill(g, open ? base : '？', x0 + w * (s ? .82 : .81), cy, open ? C.orange : '#E3E7F1', C.ink, s ? 13 : 18); });
    },
    /** 一眼看完：基本單位、前綴詞、導出單位 */
    sum(g, W, H) {
      const s = W < 520, y0 = s ? 62 : 72, pad = s ? 6 : 14, cw = (W - pad * 4) / 3, hh = s ? 30 : 42, D = [['基本單位', '七塊積木', C.brand, BASE.map(b => [b[1], b[0]])], ['前綴詞', '換成 10 的次方', '#1E7F5C', [9, 6, 3, -3, -6, -9].map(k => [PRE[k][0], k])], ['導出單位', '用積木組出來', '#B23F12', DER.map(d => [d[0], d[4]])]];
      D.forEach(([t, sub, col, rows], i) => { const x = pad + i * (cw + pad), h = H - y0 - (s ? 8 : 16), rh = (h - hh - 10) / 7; g.beginPath(); g.roundRect(x, y0, cw, h, 16); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); g.fillStyle = col; g.fillRect(x, y0, cw, hh); g.restore(); g.beginPath(); g.roundRect(x, y0, cw, h, 16); g.lineWidth = 2; g.strokeStyle = col; g.stroke();
        pen.text(g, t, x + cw / 2, y0 + hh / 2 + 1, { align: 'center', size: s ? 14 : 19, w: 800, color: '#fff', halo: false });
        rows.forEach(([a, b], k) => { const y = y0 + hh + 6 + rh * (k + .5) * (7 / rows.length); pen.text(g, a, x + cw * (s ? .2 : .24), y, { align: 'center', size: s ? 16 : 23, w: 800, color: col, halo: false }); if (i === 1) pow(g, b, x + cw * .64, y + 2, { size: s ? 16 : 22, w: 600, halo: false }); else pen.text(g, b, x + cw * (s ? .66 : .64), y, { align: 'center', size: s ? 12 : 17, w: 600, halo: false }); }); });
    },
    readouts: () => lab.p.mode === 'zoom' ? [['框的寬度', '10' + sup(lab.p.n) + ' m', C.brand, 'nR'], ['差不多大的東西', (lab.near() || [0, '—'])[1], '#C2491A', 'oR']] : [],
    describe: () => lab.p.mode === 'zoom' ? `框的寬度是 10 的 ${lab.p.n} 次方公尺${lab.near() ? '，差不多是' + lab.near()[1] : ''}。` : lab.p.mode === 'order' ? `數字 ${lab.p.a} 乘以 10 的 8 次方，在對數尺上的位置。` : lab.p.mode === 'pre' ? `前綴詞 ${PRE[lab.p.pf][0] || '（無）'}，代表 10 的 ${lab.p.pf} 次方。` : lab.p.mode === 'tree' ? '導出單位：牛頓、焦耳、瓦特、庫侖、伏特，各由哪些單位組成。' : lab.p.mode === 'sum' ? '單位總整理：七個基本單位、六個前綴詞、五個導出單位。' : '七個國際單位制的基本單位。',
  });
  return lab;
};
