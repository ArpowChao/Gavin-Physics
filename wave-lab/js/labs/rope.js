/*
 * 第 1 關：繩波賽跑。兩條繩子同時起跑，比較誰的波先到終點。
 * 模型：理想繩的行進波 y(x,t) = s(t − x/v)，v = √(F/μ)；終點視為完全吸收，不畫反射波。
 * s(t) 用歷史紀錄保存，所以途中改頻率時，新的波形會從手的位置往外傳，已經在繩上的波不會突然改變。
 */
WL.labs.rope = () => {
  const { C, pen, clamp } = WL, L = 8, DT = 1 / 240, MU = { thin: .25, thick: 1 };
  const lane = () => ({ ph: 0, t: 0, h: [], arr: null, clean: true });
  let me = lane(), ref = lane(), bead = 3, beadT = 0, acc = 0, geo = null;
  const lab = {
    note: '小振幅的理想繩，上下方向放大顯示。終點視為把波完全吸收，不畫反射波。',
    p: { f: 1, F: 4, mu: 'thin', race: true, stop: 0 },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    seen: {}, warm: 2.6,
    controls: [
      { key: 'f', type: 'range', label: '手甩的頻率 f', min: .5, max: 5, step: .1, unit: 'Hz', color: C.orange },
      { key: 'F', type: 'range', label: '繩子的張力 F', min: 2, max: 16, step: 1, unit: 'N', color: C.blue },
      { key: 'mu', type: 'seg', label: '繩子粗細（線密度 μ）', options: [['thin', '細繩 0.25 kg/m'], ['thick', '粗繩 1.0 kg/m']] },
      { key: 'race', type: 'toggle', label: '和對照繩比賽' },
      { key: 'go', type: 'button', label: '重新起跑', act: l => l.go() },
    ],
    v: () => Math.sqrt(lab.p.F / MU[lab.p.mu]),
    lam: () => lab.v() / lab.p.f,
    go() { me = lane(); ref = lane(); acc = 0; },
    reset() { bead = 3; beadT = 0; lab.go(); },
    onParam(k) { if (k.includes('F') || k.includes('mu') || k.includes('race')) lab.go(); else me.clean = me.t < .25; },
    result() { if (me.arr == null || (lab.p.race && ref.arr == null)) return null; const d = me.arr - ref.arr; return { clean: me.clean, win: Math.abs(d) < .03 ? 'tie' : d < 0 ? 'me' : 'ref' }; },
    update(dt) {
      if (beadT) beadT += dt; if (beadT > 1.2) lab.seen.tap = true;
      if (lab.p.stop && me.t >= lab.p.stop) return;            // 教學用：停在指定的時刻
      acc += dt;
      const run = (o, f, v) => {
        o.t += DT; o.ph += 2 * Math.PI * f * DT; o.h.push(Math.sin(o.ph) * Math.min(1, o.t / .12)); if (o.h.length > 1700) o.h.splice(0, 200);
        if (o.arr == null && v * o.t >= L) o.arr = o.t;
      };
      while (acc > DT && !(lab.p.stop && me.t >= lab.p.stop)) { acc -= DT; run(me, lab.p.f, lab.v()); if (lab.p.race) run(ref, 1, 4); }
      const r = lab.p.race && lab.result();
      if (r) { if (r.win === 'tie' && r.clean && lab.p.f >= 1.8) lab.seen.tie = true; if (r.win === 'me') lab.seen.win = true; }
      if (beadT > 2.5) lab.seen.bead = true;
    },
    y(o, v, x) { const i = o.h.length - 1 - x / v / DT; if (i < 0) return 0; const a = Math.floor(i), k = i - a; return (o.h[a] || 0) * (1 - k) + (o.h[Math.min(a + 1, o.h.length - 1)] || 0) * k; },
    draw(g, W, H) {
      const x0 = W < 520 ? 46 : 76, x1 = W - (W < 520 ? 26 : 48), sx = (x1 - x0) / L, two = lab.p.race;
      const cy = two ? [Math.max(H * .355, 150), H * .76] : [0, H * .54], A = Math.min(H * (two ? .11 : .2), 74);
      geo = { x0, x1, sx, cy: cy[1], A };
      // 終點線
      const fx = x1, sq = 9, race = !lab.see || lab.on('front'), fh = lab.see && !two ? cy[1] + A - 60 : H - 100; if (race) for (let r = 0; r * sq < fh; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#fff' : C.ink; g.fillRect(fx - sq + c * sq, 78 + r * sq, sq, sq); }
      const one = (o, v, y0, col, name, f, mine) => {
        pen.line(g, x0, y0, x1, y0, C.line, 1.5, [4, 6]);
        const front = Math.min(L, v * o.t), th = mine && lab.p.mu === 'thick' ? 8 : 4.5;
        const path = q => { g.beginPath(); for (let x = 0; x <= L + .001; x += .03) { const X = x0 + x * sx, Y = y0 - A * lab.y(o, v, x) + q; x ? g.lineTo(X, Y) : g.moveTo(X, Y); } };
        pen.tube(g, path, col, mine ? '#3A2DB0' : '#66708F', mine ? '#A59BFF' : '#C6CEE2', th + 4);
        for (let x = .5; x < L; x += .5) pen.dot(g, x0 + x * sx, y0 - A * lab.y(o, v, x), 3.6, '#fff', col);
        const hy = y0 - A * lab.y(o, v, 0);
        WL.drawBird(g, mine ? 'happy' : 'think', x0 - (W < 520 ? 18 : 30), hy + 28, W < 520 ? 48 : 62);
        if (lab.on('front') && o.arr == null) { const X = x0 + front * sx; pen.line(g, X, y0 - A - 16, X, y0 + A + 8, C.yellow, 3); pen.pill(g, '波前', X, y0 - A - 24, C.yellow, C.ink); }
        else if (lab.on('front')) pen.pill(g, `${o.arr.toFixed(2)} 秒到達`, x1 - 62, y0 - A - 24, C.ink);
        pen.text(g, lab.on('f') ? `${name}　${f.toFixed(1)} Hz` : name, x0 + 6, y0 - A - 24, { size: 14, w: 700, color: mine ? '#4133C4' : C.muted });
      };
      if (two) one(ref, 4, cy[0], '#8D97B4', W < 520 ? '對照繩' : '對照繩（固定）', 1, false);
      one(me, lab.v(), cy[1], C.brand, '你的繩子', lab.p.f, true);
      // 橘色珠子與它走過的範圍
      const bx = x0 + bead * sx, by = cy[1] - A * lab.y(me, lab.v(), bead);
      if (lab.on('bead') || lab.see && lab.on('tap') && beadT) { pen.line(g, bx, cy[1] - A - 4, bx, cy[1] + A + 4, 'rgba(255,121,63,.4)', 3, [2, 7]); pen.dot(g, bx, by, 9, C.orange, '#fff'); } if (lab.on('beadTag') && W > 560) pen.tag(g, bx, cy[1] - A - 4, bx + 40, cy[1] - A - 24, '質點', '', '#C2491A');
      // 教學用：公尺尺規與碼表
      if (lab.see && lab.on('ruler')) { const Y = cy[1] + A + 60; pen.line(g, x0, Y, x1, Y, '#7C86A3', 2); for (let m = 0; m <= L; m++) { pen.line(g, x0 + m * sx, Y, x0 + m * sx, Y - 8, '#7C86A3', 2); pen.text(g, m + (m === L ? ' m' : ''), x0 + m * sx, Y + 14, { align: 'center', size: 13, color: C.muted }); } }
      if (lab.see && lab.on('clock')) pen.pill(g, `經過 ${me.t.toFixed(2)} 秒`, W / 2, 84, C.ink, '#fff', 16);
      // 找兩個相鄰波峰，標出波長
      const v = lab.v(), pk = []; let a = lab.y(me, v, 0), b = lab.y(me, v, .02);
      for (let x = .04; x < L && pk.length < 2; x += .02) { const c = lab.y(me, v, x); if (b > a && b >= c && b > .85) pk.push(x - .02); a = b; b = c; }
      if (pk.length === 2 && lab.on('lam')) { const Y = cy[1] + A + 22; pk.forEach(q => pen.line(g, x0 + q * sx, cy[1] - A, x0 + q * sx, Y, 'rgba(57,95,233,.35)', 1.5, [3, 4])); pen.dim(g, x0 + pk[0] * sx, Y, x0 + pk[1] * sx, Y, lab.on('lamV') ? `λ = ${lab.lam().toFixed(2)} m` : '波長 λ', C.blue, { side: 15 }); }
    },
    clock: () => me.t,
    near(x, y) { return geo && Math.abs(y - geo.cy) < geo.A + 26 && x > geo.x0 && x < geo.x1; },
    hover: (x, y) => lab.near(x, y),
    down(x, y) { if (!lab.near(x, y)) return false; lab.move(x); beadT = .001; return true; },
    move(x) { bead = clamp((x - geo.x0) / geo.sx, .1, L - .1); beadT = .001; },
    readouts: () => [['波速 v', lab.v().toFixed(2) + ' m/s', C.blue, 'v'], ['頻率 f', lab.p.f.toFixed(1) + ' Hz', '#C2491A', 'f'], ['波長 λ', lab.lam().toFixed(2) + ' m', C.brand, 'lamV']],
    describe: () => `繩波賽跑。你的繩子頻率 ${lab.p.f.toFixed(1)} 赫茲、波速 ${lab.v().toFixed(2)} 公尺每秒、波長 ${lab.lam().toFixed(2)} 公尺。`,
  };
  return lab;
};
