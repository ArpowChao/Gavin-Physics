/*
 * 第 4 關：折射與全反射。拖曳光源改變入射角。
 * 模型：司乃耳定律；反射光的亮度用非偏振光的菲涅耳反射率。光線上的橫紋間隔 ∝ 波長、移動速度 ∝ 光速。
 */
WL.labs.light = () => {
  const { C, pen, clamp } = WL, R = Math.PI / 180;
  const MED = { air: ['空氣', 1, '#FBFCFF'], water: ['水', 1.33, '#CFE4FF'], glass: ['玻璃', 1.5, '#DCD8FB'], diamond: ['鑽石', 2.4, '#C9F0EE'] };
  const opts = Object.entries(MED).map(([k, m]) => [k, `${m[0]} ${m[1].toFixed(m[1] === 1 || m[1] === 2.4 || m[1] === 1.5 ? 1 : 2)}`]);
  let t = 0, geo, hold = 0, shine = 0;
  const lab = {
    note: '光束上白色橫紋的間隔代表波長，移動的快慢代表光速，兩者都是示意比例。反射光的亮度依實際比例變化。',
    p: { a: 25, top: 'air', bot: 'water', from: 'bot', march: false },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    seen: {}, targets: null, hit: 0,
    controls: [
      { key: 'a', type: 'range', label: '入射角（從法線量）', min: 0, max: 85, step: .5, color: C.orange, fmt: v => v.toFixed(1) + '°' },
      { key: 'from', type: 'seg', label: '光從哪裡來', options: [['bot', '下方射出'], ['top', '上方射出']] },
      { key: 'top', type: 'seg', label: '上方的介質（折射率 n）', options: opts },
      { key: 'bot', type: 'seg', label: '下方的介質（折射率 n）', options: opts },
    ],
    calc() {
      const up = lab.p.from === 'bot', n1 = MED[up ? lab.p.bot : lab.p.top][1], n2 = MED[up ? lab.p.top : lab.p.bot][1], s = n1 * Math.sin(lab.p.a * R) / n2, tir = s > 1;
      let ref = 1, b = null;
      if (!tir) { b = Math.asin(s) / R; const c1 = Math.cos(lab.p.a * R), c2 = Math.cos(b * R), rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), rp = (n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1); ref = (rs * rs + rp * rp) / 2; }
      return { n1, n2, tir, b, ref, tc: n1 > n2 ? Math.asin(n2 / n1) / R : null, m1: MED[up ? lab.p.bot : lab.p.top][0], m2: MED[up ? lab.p.top : lab.p.bot][0] };
    },
    reset() { hold = 0; lab.hit = 0; },
    update(dt) {
      t += dt; shine = Math.max(0, shine - dt); const c = lab.calc();
      if (c.tir) { lab.seen.tir = true; if (c.n1 === 2.4 && c.n2 === 1 && lab.p.a < 30) lab.seen.diamond = true; }
      if (c.n1 < c.n2 && lab.p.a >= 75) lab.seen.reverse = true;
      const T = lab.targets && lab.targets[lab.hit];
      if (T) { const ok = T.kind === 'r' ? c.tir && Math.abs(lab.p.a - T.ang) < 1.3 : !c.tir && Math.abs(c.b - T.ang) < 1.6; hold = ok ? hold + dt : 0; if (hold > .5) { lab.hit++; hold = 0; shine = .8; } }
    },
    /** 手牽手的隊伍走進沙灘：先踩到沙子的那一端先變慢，整排就轉彎（和光的折射用同一組角度） */
    march(g, W, H) {
      const cy = H * .5, a = lab.p.a * R, k = 1 / 1.7, b = Math.asin(Math.sin(a) * k), d1 = [Math.sin(a), Math.cos(a)], d2 = [Math.sin(b), Math.cos(b)], q = [Math.cos(a), -Math.sin(a)], sp = W < 520 ? 24 : 34, n = 5, gap = sp * 2.300, v = 46;
      g.fillStyle = '#DDE2EE'; g.fillRect(0, 0, W, cy); g.fillStyle = '#F6E3B8'; g.fillRect(0, cy, W, H - cy); for (let i = 0; i < 90; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, cy + 8 + (i * 104729) % 991 / 991 * (H - cy), 1.8, '#D9B877'); pen.line(g, 0, cy, W, cy, '#B79A5E', 3);
      pen.text(g, '柏油路：走得快', W - 16, cy - (W < 520 ? 76 : 20), { align: 'right', size: 15, w: 700 }); pen.text(g, '沙灘：走得慢', W < 520 ? 16 : W - 16, cy + (W < 520 ? 60 : 22), { align: W < 520 ? 'left' : 'right', size: 15, w: 700 });
      const L = H * 1.05, X0 = W * .5 - d1[0] * L * .5, Y0 = cy - d1[1] * L * .5, T = Math.ceil(L * 1.5 / gap);
      for (let r = 0; r < T; r++) { const s = (t * v + r * gap) % (T * gap), P = []; for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * sp, x = X0 + q[0] * o, y = Y0 + q[1] * o, hit = (cy - y) / d1[1]; P.push(s < hit ? [x + d1[0] * s, y + d1[1] * s, 0] : [x + d1[0] * hit + d2[0] * (s - hit) * k, cy + d2[1] * (s - hit) * k, 1]); } g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = C.brand; g.lineWidth = 4; g.stroke(); P.forEach(p => pen.dot(g, p[0], p[1], 7.5, p[2] ? C.orange : '#fff', C.brand)); }
    },
    draw(g, W, H) {
      if (lab.p.march) return lab.march(g, W, H);
      const cx = W / 2, cy = H * .5, up = lab.p.from === 'bot', sg = up ? 1 : -1, c = lab.calc(), len = Math.min(W * .46, H * (W < 520 ? .28 : .42)), a = lab.p.a * R;
      g.fillStyle = MED[lab.p.top][2]; g.globalAlpha = .82; g.fillRect(0, 0, W, cy); g.fillStyle = MED[lab.p.bot][2]; g.fillRect(0, cy, W, H - cy); g.globalAlpha = 1;
      pen.line(g, 0, cy, W, cy, '#7F8DB8', 3); pen.line(g, cx, cy - len * 1.02, cx, cy + len * 1.02, '#8993B0', 1.8, [6, 7]);
      pen.text(g, '法線', cx + 8, cy + sg * len * .98, { size: 13, color: C.muted, halo: false });
      const nm = (m, y) => { pen.text(g, m[0], W - 16, y, { align: 'right', size: 17, w: 800, halo: false }); pen.text(g, WL.WORD_PATH ? (m[1] > 1 ? '光跑得比較慢' : '光跑得比較快') : 'n = ' + m[1], W - 16, y + 20, { align: 'right', size: 14, color: C.muted, halo: false }); };
      if (lab.see && lab.on('q')) { const z = 90 - lab.p.a, A = Math.PI / 2; g.beginPath(); g.arc(cx, cy, 74, sg > 0 ? A : -A, sg > 0 ? A + lab.p.a * R : -A - lab.p.a * R, sg < 0); g.strokeStyle = '#B23F12'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(cx, cy, 96, sg > 0 ? A + lab.p.a * R : -A - lab.p.a * R, Math.PI, sg < 0); g.strokeStyle = C.brand; g.stroke(); const T = (th, r, s, c) => pen.text(g, s, cx - Math.sin(th * R) * r, cy + sg * Math.cos(th * R) * r, { align: 'center', w: 800, size: 20, color: c }); T(lab.p.a / 2, 104, '甲', '#B23F12'); T(lab.p.a + z / 2, 124, '乙', C.brand); }
      nm(MED[lab.p.top], 74); nm(MED[lab.p.bot], H - 82);
      const src = [cx - len * Math.sin(a), cy + sg * len * Math.cos(a)], rfl = [cx + len * Math.sin(a), src[1]];
      geo = { cx, cy, sg, len, src };
      if (c.tc != null && c.tc < 85 && lab.on('tc')) {   // 臨界角參考線
        const q = c.tc * R; pen.line(g, cx - 34 * Math.sin(q), cy + sg * 34 * Math.cos(q), cx - len * Math.sin(q), cy + sg * len * Math.cos(q), 'rgba(178,63,18,.55)', 2, [3, 6]);
        if (Math.abs(c.tc - lab.p.a) > 9) pen.text(g, `臨界角 ${c.tc.toFixed(1)}°`, cx - len * 1.02 * Math.sin(q), cy + sg * (len * 1.02 * Math.cos(q) + 12), { align: 'center', size: 13, color: '#B23F12', w: 700, halo: 'rgba(255,255,255,.7)' });
      }
      // 光束＋移動的波紋
      const beam = (x1, y1, x2, y2, n, al, off) => {
        if (al < .015) return; const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        g.globalAlpha = Math.pow(al, .45); g.lineCap = 'butt'; pen.line(g, x1, y1, x2, y2, C.orange, 12); g.lineCap = 'round';
        g.globalAlpha *= .95; const lm = 46 / n, f = 1.5;                       // 頻率相同，波長與速度都 ∝ 1/n
        for (let d = ((t * f + (off || 0)) % 1) * lm; d < L; d += lm) pen.line(g, x1 + ux * d - uy * 6, y1 + uy * d + ux * 6, x1 + ux * d + uy * 6, y1 + uy * d - ux * 6, '#fff', 2.5);
        g.globalAlpha = 1;
      };
      const ph0 = -len / (46 / c.n1);                        // 讓波紋在界面兩側相位相接
      beam(src[0], src[1], cx, cy, c.n1, 1, 0); beam(cx, cy, rfl[0], rfl[1], c.n1, lab.see && lab.on('r') ? Math.max(.3, c.ref) : c.ref, -ph0);
      if (lab.see && lab.on('str') && !c.tir) { pen.line(g, cx, cy, cx + len * Math.sin(a), cy - sg * len * Math.cos(a), '#5B6685', 2.5, [8, 7]); pen.text(g, '原本的方向', cx + len * (W < 520 ? .55 : .9) * Math.sin(a) + 8, cy - sg * len * (W < 520 ? .55 : .9) * Math.cos(a), { size: 14, w: 700, color: '#5B6685' }); }
      let out = null; if (!c.tir) { const b = c.b * R; out = [cx + len * Math.sin(b), cy - sg * len * Math.cos(b)]; beam(cx, cy, out[0], out[1], c.n2, 1 - c.ref, -ph0); }
      // 角度弧
      const arc = (th, dir, vert, r, col, s, k) => { if (th < 2 || !lab.on(k)) return; const b0 = vert > 0 ? Math.PI / 2 : -Math.PI / 2, e = b0 - dir * vert * th * R; g.beginPath(); g.arc(cx, cy, r, b0, e, dir * vert > 0); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); const wide = th >= 16, rr = wide ? WL.clamp(32 / Math.tan(th * .5 * R), r + 24, len * .72) : 118, mid = b0 - dir * vert * (wide ? th * .5 : th + 17) * R; pen.text(g, s, cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr, { align: 'center', w: 800, size: 15, color: col, halo: 'rgba(255,255,255,.8)' }); };
      arc(lab.p.a, -1, sg, 46, '#B23F12', lab.p.a.toFixed(1) + '°', 'a');
      if (lab.see) arc(lab.p.a, 1, sg, 58, '#1B7F57', lab.p.a.toFixed(1) + '°', 'r');
      if (!c.tir) arc(c.b, 1, -sg, 46, C.blue, c.b.toFixed(1) + '°', 'b'); else if (lab.on('tir')) pen.pill(g, '全反射！光出不去', cx, cy - sg * 42, '#B23F12', '#fff', 16);
      // 光源
      g.save(); g.translate(src[0], src[1]); g.rotate(Math.atan2(cy - src[1], cx - src[0])); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-34, -13, 42, 26, 9); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.roundRect(4, -9, 7, 18, 3); g.fill(); g.restore();
      // 目標星星
      const T = lab.targets && lab.targets[lab.hit];
      if (T || (shine && lab.targets)) { const q = T || lab.targets[lab.hit - 1], b = q.ang * R, X = cx + (len + 6) * Math.sin(b), Y = cy + (q.kind === 'r' ? 1 : -1) * sg * (len + 6) * Math.cos(b), rr = 17 + (shine ? 12 * shine : Math.sin(t * 4) * 1.5); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? rr * .48 : rr, z = i * Math.PI / 5 - Math.PI / 2; g.lineTo(X + r * Math.cos(z), Y + r * Math.sin(z)); } g.closePath(); g.fillStyle = C.yellow; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.stroke(); }
    },
    hover: (x, y) => geo && Math.hypot(x - geo.src[0], y - geo.src[1]) < 44,
    down(x, y) { if (!(x < geo.cx + 10 && (y - geo.cy) * geo.sg > 0)) return false; lab.move(x, y); return true; },
    move(x, y) { const th = Math.atan2(Math.max(0, geo.cx - x), Math.max(.001, (y - geo.cy) * geo.sg)) / R; lab.p.a = clamp(Math.round(th * 2) / 2, 0, 85); },
    readouts: () => { const c = lab.calc(); return [['入射角', lab.p.a.toFixed(1) + '°', '#C2491A', 'a'], ...(lab.see ? [['反射角', lab.p.a.toFixed(1) + '°', '#1B7F57', 'r']] : []), ['折射角', c.tir ? '沒有折射光' : c.b.toFixed(1) + '°', C.blue, 'b'], ['臨界角', c.tc == null ? '這個方向沒有' : c.tc.toFixed(1) + '°', C.brand, 'tc']]; },
    describe: () => { const c = lab.calc(); return `光由${c.m1}射向${c.m2}，入射角 ${lab.p.a} 度，` + (c.tir ? '發生全反射。' : `折射角 ${c.b.toFixed(1)} 度。`); },
  };
  return lab;
};
