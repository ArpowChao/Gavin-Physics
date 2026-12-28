/*
 * 第 3 關：共鳴空氣柱。拖曳水面改變空氣柱長度，真的聽見聲音變大。
 * 模型：一端封閉的空氣柱，管口強度 ∝ 1/|cos(Kℓ)|（含弱阻尼），共鳴在 ℓ = mλ/4（m 奇數），忽略管口修正。
 */
WL.labs.tube = () => {
  const { C, pen, clamp } = WL, V = 342, TOP = 1;
  let ph = 0, geo, hold = 0, ac, osc, vol, le = .06;
  const lab = {
    note: '聲速以 342 m/s 計算，忽略管口修正。小圓點代表空氣，振動幅度和快慢都是示意。',
    p: { f: 342, l: .06, sound: false, wave: true },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    marks: { 342: [], 456: [], 684: [] }, seen: {},
    controls: [
      { key: 'l', type: 'range', label: '空氣柱長度 ℓ', min: .02, max: 1, step: .005, color: C.blue, fmt: v => (v * 100).toFixed(1) + ' cm' },
      { key: 'f', type: 'seg', label: '音叉頻率 f', options: [[342, '342 Hz'], [456, '456 Hz'], [684, '684 Hz']] },
      { key: 'sound', type: 'toggle', label: '開啟聲音（請先把音量調小）' },
      { key: 'wave', type: 'toggle', label: '顯示空氣的振動幅度' },
    ],
    lam: () => V / lab.p.f,
    loud(l) { const k = 2 * Math.PI / lab.lam(), x = k * l, b = .04 + .12 * l; return 1 - Math.exp(-1 / Math.hypot(Math.cos(x) * Math.cosh(b), Math.sin(x) * Math.sinh(b)) / 5); },
    /** 目前位置是第幾個共鳴點（1、2、3…），不是則回傳 0 */
    which(l) { const q = lab.lam() / 4, m = Math.round((l / q - 1) / 2); return m >= 0 && Math.abs(l - (2 * m + 1) * q) < .0085 ? m + 1 : 0; },
    reset() { le = lab.p.l; hold = 0; },
    onParam(k) { hold = 0; if (k.includes('sound')) lab.p.sound ? lab.play() : lab.stop(); },
    play() {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); osc = ac.createOscillator(); vol = ac.createGain(); vol.gain.value = 0; osc.type = 'sine'; osc.frequency.value = lab.p.f; osc.connect(vol).connect(ac.destination); osc.start();
      } catch (e) { lab.p.sound = false; }
    },
    stop() { try { if (osc) { const o = osc; vol.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => o.stop(), 160); } } catch (e) {} osc = null; lab.p.sound = false; },
    update(dt) {
      ph += 2 * Math.PI * 1.1 * dt; le += (lab.p.l - le) * Math.min(1, dt * 14);
      if (osc) { osc.frequency.setTargetAtTime(lab.p.f, ac.currentTime, .02); vol.gain.setTargetAtTime(.004 + .22 * Math.pow(lab.loud(le), 3), ac.currentTime, .05); }
      const w = lab.which(lab.p.l); hold = w ? hold + dt : 0;
      if (hold > .3) { const m = lab.marks[lab.p.f], v = (2 * w - 1) * lab.lam() / 4; if (!m.includes(v)) { m.push(v); m.sort((a, b) => a - b); } }
    },
    count: f => lab.marks[f].length,
    draw(g, W, H) {
      const s = W < 520, top = 128, bot = H - 24, sc = (bot - top) / TOP, tw = clamp(W * .13, 56, 96), cx = s ? W * .34 : W * .36, xl = cx - tw / 2, xr = cx + tw / 2, wy = top + le * sc, A = lab.loud(le), k = 2 * Math.PI / lab.lam();
      geo = { top, sc, cx, wy, tw };
      // 水
      g.save(); g.beginPath(); g.roundRect(xl, top - 4, tw, bot - top + 4, [0, 0, 20, 20]); g.clip(); g.fillStyle = '#fff'; g.fillRect(xl, top - 4, tw, H);
      const wg = g.createLinearGradient(0, wy, 0, bot); wg.addColorStop(0, '#8FC1FF'); wg.addColorStop(1, '#4D7DF0'); g.fillStyle = wg; g.fillRect(xl, wy, tw, bot - wy);
      // 駐波振幅範圍
      if (lab.p.wave) {
        g.beginPath(); const am = tw * .46 * A; for (let i = 0; i <= 80; i++) { const y = top + (wy - top) * i / 80, m = am * Math.abs(Math.sin(k * (le - (y - top) / sc))); i ? g.lineTo(cx + m, y) : g.moveTo(cx + m, y); } for (let i = 80; i >= 0; i--) { const y = top + (wy - top) * i / 80; g.lineTo(cx - am * Math.abs(Math.sin(k * (le - (y - top) / sc))), y); } g.fillStyle = 'rgba(255,200,61,.42)'; g.fill();
      }
      // 空氣分子：上下振動，水面處不動、管口最大
      for (let i = 0; ; i++) { const y = top + 6 + i * 13; if (y > wy - 4) break; const d = le - (y - top) / sc, dy = 9 * A * Math.sin(k * d) * Math.sin(ph); for (let j = 0; j < 4; j++) pen.dot(g, xl + tw * (.17 + .22 * j) + ((i * 37 + j * 23) % 7 - 3), y + dy, 2.6, C.brand); }
      g.restore();
      g.strokeStyle = '#B9C3E2'; g.lineWidth = 4; g.beginPath(); g.moveTo(xl, top - 8); g.lineTo(xl, bot - 20); g.quadraticCurveTo(xl, bot, xl + 20, bot); g.lineTo(xr - 20, bot); g.quadraticCurveTo(xr, bot, xr, bot - 20); g.lineTo(xr, top - 8); g.stroke();
      // 刻度尺
      for (let c = 0; c <= 100; c += 10) { const y = top + c / 100 * sc; pen.line(g, xl - 16, y, xl - 7, y, '#7C86A3', 2); if (c % 20 === 0) pen.text(g, c + '', xl - 21, y, { align: 'right', size: 13, color: C.muted }); }
      pen.text(g, 'cm', xl - 21, top - 18, { align: 'right', size: 13, color: C.muted });
      // 音叉
      const fy = top - 32, sh = Math.sin(ph * 5) * 2.2; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 34 + 24, fy); g.lineTo(cx + 34, fy); g.stroke();
      g.beginPath(); g.moveTo(cx - 24, fy - 11 - sh); g.lineTo(cx + 24, fy - 11); g.quadraticCurveTo(cx + 36, fy - 11, cx + 36, fy); g.quadraticCurveTo(cx + 36, fy + 11, cx + 24, fy + 11); g.lineTo(cx - 24, fy + 11 + sh); g.stroke();
      pen.text(g, lab.p.f + ' Hz', cx + 66, fy, { size: 14, w: 700 });
      // 聲音大小
      const mx = s ? W * .78 : W * .74, my = H * .43, big = A > .72;
      for (let i = 0; i < 4; i++) { const on = A > [.1, .35, .55, .75][i]; g.beginPath(); g.arc(cx + tw * .3, top - 26, 46 + i * 13, -.5, -1.2, true); g.strokeStyle = on ? C.orange : 'rgba(255,121,63,.14)'; g.lineWidth = 5; if (!s || i < 3) g.stroke(); }
      WL.drawBobo(g, big ? 'wow' : 'think', mx + (big ? Math.sin(ph * 9) * 2 : 0), my + 44, s ? 76 : 116);
      const bw = s ? 100 : 160; g.beginPath(); g.roundRect(mx - bw / 2, my + 60, bw, 14, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.roundRect(mx - bw / 2, my + 60, Math.max(14, bw * Math.min(1, A * 1.04)), 14, 7); g.fillStyle = big ? C.orange : C.brandSoft; g.fill();
      pen.text(g, big ? (lab.see && !lab.on('marks') ? '好大聲！' : '共鳴！好大聲') : '聲音很小', mx, my + 92, { align: 'center', w: 700, size: 15, color: big ? '#B23F12' : C.muted });
      if (lab.see && lab.on('ends')) { pen.tag(g, xr - 4, top + 4, xr + (s ? 30 : 44), top + 2, '管口', '', '#C2491A'); pen.tag(g, xr - 4, wy, xr + (s ? 34 : 62), wy + (s ? 32 : -30), '水面', '', C.blue); }
      // 水面把手
      pen.line(g, xl - 4, wy, xr + 6, wy, '#2F5BD8', 3); pen.dot(g, xr + 18, wy, 13, C.blue, '#fff'); pen.arrow(g, xr + 18, wy, xr + 18, wy - 7, '#fff', 1.6); pen.arrow(g, xr + 18, wy, xr + 18, wy + 7, '#fff', 1.6);
      // 找到的位置
      const M = lab.on('marks') ? lab.marks[lab.p.f] : []; M.forEach((v, i) => { const y = top + v * sc; pen.line(g, xl + 2, y, xr - 2, y, C.orange, 2.5, [5, 5]); g.beginPath(); g.moveTo(xl - 3, y); g.lineTo(xl - 13, y - 6); g.lineTo(xl - 13, y + 6); g.fillStyle = C.orange; g.fill(); if (lab.on('num')) pen.text(g, (v * 100).toFixed(1), xr + 38, y, { size: 14, w: 700, color: '#B23F12' }); });
      const adj = M.findIndex((v, i) => i && Math.abs(v - M[i - 1] - lab.lam() / 2) < .001);
      if (adj > 0 && !s && lab.on('gap')) pen.dim(g, xr + 84, top + M[adj - 1] * sc, xr + 84, top + M[adj] * sc, `差 ${((M[adj] - M[adj - 1]) * 100).toFixed(1)} cm`, C.blue);
    },
    hover: (x, y) => geo && Math.abs(y - geo.wy) < 30 && Math.abs(x - geo.cx) < geo.tw / 2 + 40,
    down(x, y) { if (Math.abs(x - geo.cx) > geo.tw / 2 + 40 || y < geo.top - 12) return false; lab.move(x, y); return true; },
    move(x, y) { lab.p.l = clamp(Math.round((y - geo.top) / geo.sc / .005) * .005, .02, 1); hold = 0; },
    readouts: () => [['空氣柱長度 ℓ', (lab.p.l * 100).toFixed(1) + ' cm', C.blue, 'l'], ['這支音叉的波長 λ', (lab.lam() * 100).toFixed(1) + ' cm', C.brand, 'lamV'], ['找到的大聲位置', lab.count(lab.p.f) + ' 個', '#C2491A', 'cnt']],
    describe: () => `共鳴管，音叉 ${lab.p.f} 赫茲，空氣柱長 ${(lab.p.l * 100).toFixed(1)} 公分，${lab.which(lab.p.l) ? '正在共鳴，聲音很大' : '聲音很小'}。`,
  };
  return lab;
};
