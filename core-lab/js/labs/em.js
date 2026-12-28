/*
 * 電磁波。shake：電荷靜止、等速、來回加速時周圍的擾動；spec：電磁波譜；gap：波長和開口大小的關係（繞射）。
 * 模型：真空中 λ = c / f，c = 3 × 10⁸ m/s。頻譜各區的分界是慣用的約略值。
 */
WL.labs.em = () => {
  const { C, pen, clamp, sup } = WL, BAND = [[6, 9, '無線電波', '#8D97B4', '廣播、手機通訊'], [9, 11.5, '微波', '#5E9BD6', '微波爐、Wi-Fi'], [11.5, 14.6, '紅外線', '#D9534A', '遙控器、熱影像'], [14.6, 14.9, '可見光', '#2FBF4B', '眼睛看得到'], [14.9, 16.5, '紫外線', '#8A3FFC', '曬黑、殺菌'], [16.5, 19, 'X 射線', '#4A3FB0', '拍骨頭、行李檢查'], [19, 21, 'γ 射線', '#20253C', '原子核放出']]; let t = 0, R = [], next = 0;
  const lab = WL.lab({
    note: '頻譜各區的分界只是大約的習慣，波形的長短也只是示意。',
    p: { mode: 'spec', mv: 'still', f: 8, a: 1, air: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['shake', '電荷'], ['spec', '頻譜'], ['gap', '繞射']] },
      { key: 'mv', type: 'seg', label: '電荷怎麼動', options: [['still', '不動'], ['go', '等速前進'], ['shake', '來回振動']] },
      { key: 'f', type: 'range', label: '頻率', min: 6, max: 21, step: .25, color: C.brand, fmt: v => (10 ** (v % 1)).toFixed(1) + ' × 10' + sup(Math.floor(v)) + ' Hz' },
      { key: 'air', type: 'toggle', label: '加上地球的大氣層' },
      { key: 'a', type: 'range', label: '開口是波長的幾倍', min: 1, max: 6, step: 1, unit: '倍', color: C.orange },
    ],
    band: () => BAND.find(b => lab.p.f >= b[0] && lab.p.f < b[1]) || BAND[6], lam: () => 3e8 / 10 ** lab.p.f, through: () => { const n = lab.band()[2]; return n === '可見光' || n === '無線電波'; },
    reset() { R = []; next = 0; }, onParam(k) { if (k.includes('mv') || k.includes('mode')) lab.reset(); },
    update(dt) { t += dt; if (lab.p.mode === 'shake' && lab.p.mv === 'shake') { next -= dt; if (next <= 0) { next += .42; R.push(t); } } R = R.filter(q => t - q < 6); },
    draw(g, W, H) {
      const s = W < 520, cy = H * .54;
      if (lab.p.mode === 'shake') { const mv = lab.p.mv, x = mv === 'go' ? W * .1 + (t * 70) % (W * .8) : W / 2, y = mv === 'shake' ? cy + Math.sin(t * 7.5) * 34 : cy; if (mv === 'still' || mv === 'go') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pen.line(g, x + 26 * Math.cos(a), y + 26 * Math.sin(a), x + 100 * Math.cos(a), y + 100 * Math.sin(a), 'rgba(85,71,220,.35)', 2); } g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); R.forEach(q => { const r = (t - q) * 105; g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.strokeStyle = `rgba(255,121,63,${clamp(1 - r / W, .06, .8)})`; g.lineWidth = 4; g.stroke(); }); g.restore(); pen.dot(g, x, y, 20, C.blue, '#fff'); pen.text(g, '−', x, y, { align: 'center', size: 24, w: 800, color: '#fff', halo: false }); if (lab.on('res')) pen.pill(g, mv === 'shake' ? '有波往外傳！' : '沒有波傳出去', W / 2, 92, mv === 'shake' ? C.orange : C.ink, mv === 'shake' ? C.ink : '#fff', 16); return; }
      if (lab.p.mode === 'gap') { const l = 26, xg = W * .4, a = lab.p.a * l; g.save(); g.beginPath(); g.rect(0, 74, W, H - 74); g.clip(); for (let x = xg - ((-t * 60) % l + l) % l; x > 0; x -= l) pen.line(g, x, 74, x, H, 'rgba(57,95,233,.6)', 3); const n = Math.max(1, lab.p.a), edge = 1.5 / Math.max(1, lab.p.a * .8); for (let r = (t * 60) % l; r < W * .9; r += l) { const al = clamp(.75 - r / W, .05, .75); pen.line(g, xg + r, cy - a / 2, xg + r, cy + a / 2, `rgba(57,95,233,${al})`, 3); [-1, 1].forEach(d => { const th = Math.PI / 2 * clamp(edge, .16, 1), q0 = d < 0 ? -th : 0, q1 = d < 0 ? 0 : th; g.beginPath(); g.arc(xg, cy + d * a / 2, r, q0, q1); g.strokeStyle = `rgba(57,95,233,${al * .85})`; g.lineWidth = 3; g.stroke(); }); } g.restore(); g.fillStyle = C.ink; g.fillRect(xg - 6, 74, 12, cy - a / 2 - 74); g.fillRect(xg - 6, cy + a / 2, 12, H - cy - a / 2); if (lab.on('res')) pen.pill(g, lab.p.a <= 2 ? '散得很開' : lab.p.a <= 3 ? '散開一些' : '幾乎直直走', W * .72, 92, lab.p.a <= 2 ? C.orange : C.ink, lab.p.a <= 2 ? C.ink : '#fff', 16); return; }
      const x0 = W * .06, x1 = W * .94, X = v => x0 + (v - 6) / 15 * (x1 - x0), yb = H * (s ? .74 : .7), yl = yb + (s ? 52 : 86), am = s ? 22 : 34, b = lab.band(); BAND.forEach(q => { g.fillStyle = q === b ? q[3] : q[3] + '44'; if (q[2] === '可見光') { const G = g.createLinearGradient(X(q[0]), 0, X(q[1]), 0); ['#D43A2B', '#F2B705', '#2FBF4B', '#2F62F0', '#7A3FE0'].forEach((c, i) => G.addColorStop(i / 4, c)); g.fillStyle = G; } g.fillRect(X(q[0]), yb, X(q[1]) - X(q[0]), 34); if (lab.on('names') && !s) pen.text(g, q[2], (X(q[0]) + X(q[1])) / 2, yb + (q[2] === '可見光' ? 66 : 50), { align: 'center', size: 13, w: 700, color: q === b ? C.ink : C.muted }); });
      const px = X(lab.p.f); g.beginPath(); g.moveTo(px, yb - 3); g.lineTo(px - 9, yb - 17); g.lineTo(px + 9, yb - 17); g.closePath(); g.fillStyle = C.ink; g.fill(); pen.text(g, '← 頻率低・波長長', x0, yl, { size: 13, w: 700, color: C.muted }); pen.text(g, '頻率高・波長短 →', x1, yl, { align: 'right', size: 13, w: 700, color: C.muted });
      const w = 260 / 1.28 ** (lab.p.f - 6), ym = H * (s ? .56 : .42), xe = lab.p.air ? W * .5 : x1, pas = !lab.p.air || lab.through(), end = pas ? x1 : xe + 16; if (lab.p.air) { const G = g.createLinearGradient(xe, 0, xe + W * .2, 0); G.addColorStop(0, 'rgba(120,190,255,.15)'); G.addColorStop(1, 'rgba(120,190,255,.55)'); g.fillStyle = G; g.fillRect(xe, ym - 62, W * .2, 124); pen.text(g, '大氣層', xe + W * .1, ym - 74, { align: 'center', size: 13, w: 700, color: C.blue }); } g.beginPath(); for (let x = x0; x <= end; x += 1.2) { const y = ym + am * Math.sin((x - t * 120) / w * 6.283); x > x0 ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = b[3]; g.lineWidth = 3.5; g.stroke();
      if (lab.on('name')) pen.pill(g, b[2], W / 2, 92, b[3], '#fff', 17); if (lab.on('use')) pen.text(g, b[4], W / 2, 120, { align: 'center', size: 14, w: 700, color: C.muted });
      if (lab.p.air && lab.on('res')) pen.text(g, pas ? '到得了地面' : '被大氣吸收', x1, ym + 58, { align: 'right', size: 14, w: 700, color: pas ? C.green : '#C43D3D' });
    },
    readouts: () => lab.p.mode === 'spec' ? [['波段', lab.band()[2], C.brand, 'bR'], ['波長大約', '10' + sup(Math.round(Math.log10(lab.lam()))) + ' m', C.blue, 'lR'], ['真空中的速率', '3 × 10⁸ m/s', '#C2491A', 'cR']] : [],
    describe: () => lab.p.mode === 'spec' ? `${lab.band()[2]}，頻率 10 的 ${lab.p.f} 次方赫茲。` : lab.p.mode === 'gap' ? `開口是波長的 ${lab.p.a} 倍。` : '電荷運動時周圍的電磁場。',
  });
  return lab;
};
