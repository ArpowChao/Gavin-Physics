/*
 * 普通版第 3 章的實驗台：move2 運動、force2 力、fric2 彈簧與摩擦、grav2 重力與衛星。
 * 為了好算，重力加速度一律取 10 m/s²。
 */
(function () {
  const { C, pen, clamp } = WL, RED = '#C2491A', neg = v => String(v).replace('-', '−'), G = 10;
  /** 座標圖：回傳換算用的 X、Y */
  const axes = (g, b, o) => {
    const X = v => b.x + (v - (o.x0 || 0)) / (o.x1 - (o.x0 || 0)) * b.w, Y = v => b.y + b.h - (v - (o.y0 || 0)) / (o.y1 - (o.y0 || 0)) * b.h; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(b.x, b.y, b.w, b.h);
    for (let v = o.x0 || 0; v <= o.x1 + 1e-9; v += o.dx) { pen.line(g, X(v), b.y, X(v), b.y + b.h, '#E4E8F5', 1); pen.text(g, neg(+v.toFixed(2)), X(v), Y(Math.max(0, o.y0 || 0)) + 13, { align: 'center', size: 12.500, color: C.muted }); }
    for (let v = o.y0 || 0; v <= o.y1 + 1e-9; v += o.dy) { pen.line(g, b.x, Y(v), b.x + b.w, Y(v), v ? '#E4E8F5' : '#5B6685', v ? 1 : 2); if (v) pen.text(g, neg(+v.toFixed(2)), b.x - 6, Y(v), { align: 'right', size: 12.500, color: C.muted }); }
    pen.line(g, b.x, b.y, b.x, b.y + b.h, '#5B6685', 2); pen.text(g, o.yl, b.x + 7, b.y - 11, { size: 13, w: 700, color: o.yc || RED }); pen.text(g, o.xl, b.x + b.w, b.y + b.h + 36, { align: 'right', size: 13, w: 700, color: C.blue }); return { X, Y };
  };
  const curve = (g, A, f, a, b, col, w) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const t = a + (b - a) * i / 60; g[i ? 'lineTo' : 'moveTo'](A.X(t), A.Y(f(t))); } g.strokeStyle = col; g.lineWidth = w || 4; g.lineJoin = 'round'; g.stroke(); };
  const poly = (g, pts, col) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = col; g.fill(); };
  const car = (g, x, y, s, col, mood) => { g.save(); g.translate(x, y); g.scale(s, s); if (mood) WL.drawBird(g, mood, 0, -20, 50); g.fillStyle = col; g.beginPath(); g.roundRect(-32, -26, 64, 17, 8); g.fill(); [-18, 18].forEach(d => { pen.dot(g, d, -7, 7.500, C.ink); pen.dot(g, d, -7, 2.800, '#fff'); }); g.restore(); };
  const ball = (g, x, y, r, a) => { g.globalAlpha = a == null ? 1 : a; pen.dot(g, x, y, r, C.orange, '#fff'); g.globalAlpha = 1; };

  // ───────── 運動 ─────────
  WL.labs.move2 = () => {
    let run = false, turn = 0, was = false; const TE = { trip: 8, chase: 15, fall: 4, area: 5 };
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²，不計空氣阻力。車子和球的大小沒有按比例。',
      p: { mode: 'trip', t: 0, v0: 4, a: 2, ta: 4, vu: 0 },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['trip', '來回走'], ['area', '拆面積'], ['chase', '追車'], ['fall', '丟球']] },
        { key: 't', type: 'range', label: '時間 t', min: 0, max: 15, step: .1, unit: '秒', color: C.blue },
        { key: 'v0', type: 'range', label: '初速 v₀', min: 0, max: 8, step: 1, unit: 'm/s', color: C.blue },
        { key: 'a', type: 'range', label: '加速度 a', min: 0, max: 4, step: 1, unit: 'm/s²', color: C.orange },
        { key: 'ta', type: 'range', label: '匪車的加速度', min: 2, max: 6, step: .2, unit: 'm/s²', color: C.orange },
        { key: 'vu', type: 'range', label: '往上丟的速度', min: 0, max: 20, step: 5, unit: 'm/s', color: C.orange },
        { key: 'go', type: 'button', label: '出發', act: l => l.go() },
      ],
      end: () => lab.p.mode === 'fall' ? (lab.p.vu ? lab.p.vu / 5 : 3) : TE[lab.p.mode], over: () => lab.p.t >= lab.end() - .01,
      go() { lab.p.t = 0; run = true; }, reset() { run = lab.p.mode !== 'area'; if (run && lab.p.t >= lab.end()) lab.p.t = 0; },
      onParam(k) { if (k.includes('t')) { run = false; lab.p.t = Math.min(lab.p.t, lab.end()); } else if (k.includes('mode')) { lab.p.t = lab.p.mode === 'area' ? 3 : 0; run = lab.p.mode !== 'area'; } else if (k.includes('vu') || k.includes('ta')) lab.go(); },
      // x–t 圖那一步：先讓路從橫的轉成直的，當作圖的直軸，再出發
      update(dt) { const up = lab.p.mode === 'trip' && lab.on('xt'); if (up && !was) turn = WL.reduced && WL.reduced() ? 1 : 0; was = up; if (up && turn < 1) { turn = Math.min(1, turn + dt / 1.500); return; } if (!run || (lab.see && lab.see.includes('hold'))) return; lab.p.t += dt * (lab.p.mode === 'chase' ? 1.700 : lab.p.mode === 'fall' ? .8 : 1.200); if (lab.p.t >= lab.end()) { lab.p.t = lab.end(); run = false; } },
      x: t => t <= 4 ? 2 * t : 8 - (t - 4), y: t => lab.p.vu ? lab.p.vu * t - 5 * t * t : 45 - 5 * t * t,
      v1: t => lab.p.v0 + lab.p.a * t, dist: () => lab.p.v0 * lab.p.t + .5 * lab.p.a * lab.p.t ** 2,
      thief(t) { const a = lab.p.ta, q = 40 / a; return 250 + (t < q ? .5 * a * t * t : .5 * a * q * q + 40 * (t - q)); }, vth: t => Math.min(40, lab.p.ta * t), gap: t => lab.thief(t) - 40 * t, low: () => lab.gap(40 / lab.p.ta),
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      trip(g, W, H, s) {
        if (lab.on('xt')) { lab.xt(g, W, H, s); return; }
        const t = lab.p.t, pad = s ? 30 : 60, ry = H * .56, X = v => pad + v / 10 * (W - pad * 2); g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(10, ry, W - 20, 9, 5); g.fill();
        for (let m = 0; m <= 10; m += 2) { pen.line(g, X(m), ry + 9, X(m), ry + 17, '#8993B0', 2); pen.text(g, m + (m === 10 ? ' m' : ''), X(m), ry + 29, { align: 'center', size: 13, color: C.muted }); }
        const x = lab.x(t); if (lab.on('path')) { const y = ry - (s ? 58 : 78); pen.line(g, X(0), y, X(Math.min(8, 2 * t)), y, C.orange, 6); if (t > 4) { pen.line(g, X(8), y, X(8), y - 15, C.orange, 6); pen.line(g, X(8), y - 15, X(x), y - 15, C.orange, 6); } pen.text(g, `走過的路 ${(t <= 4 ? 2 * t : 8 + t - 4).toFixed(1)} m`, X(0), y - (t > 4 ? 33 : 18), { size: 15, w: 800, color: RED }); }
        if (lab.on('disp') && x > .3) { const y = ry + 50; pen.arrow(g, X(0), y, X(x), y, C.brand, 6); pen.text(g, `位移 ${x.toFixed(1)} m（向右）`, X(0), y + 19, { size: 15, w: 800, color: C.brand }); }
        car(g, X(x), ry, s ? .72 : .95, C.brand, t >= 8 ? 'happy' : 'joy');
      },
      xt(g, W, H, s) {
        const t = lab.p.t, x = lab.x(t), k = 1 - Math.pow(1 - turn, 3), rx = s ? 58 : 118, b = { x: s ? 112 : 218, y: s ? 78 : 92 }; b.w = W - b.x - (s ? 22 : 48); b.h = H - b.y - (s ? 48 : 58);
        g.globalAlpha = k * k; const A = axes(g, b, { x1: 8, dx: 1, y1: 8, dy: 2, xl: 't（秒）', yl: '位置 x（m）' }); g.globalAlpha = 1;
        // 路：以起點為軸，從水平轉到鉛直；轉好以後刻度和直軸一樣高
        const th = k * Math.PI / 2, L = (W - rx - 70) / 8 * (1 - k) + b.h / 8 * k, P = m => [rx + m * L * Math.cos(th), A.Y(0) - m * L * Math.sin(th)], n = [Math.sin(th), Math.cos(th)], w = s ? 13 : 17;
        g.save(); g.lineCap = 'round'; pen.line(g, ...P(0), ...P(8.300), '#D5DBEE', w * 2); g.restore(); pen.line(g, ...P(0), ...P(8.300), '#fff', 2.500, [10, 10]);
        for (let m = 0; m <= 8; m += 2) { const [px, py] = P(m), q = w + 6; pen.line(g, px - n[0] * w, py + n[1] * w, px - n[0] * q, py + n[1] * q, '#8993B0', 2); pen.text(g, m ? m + ' m' : '起點', px - n[0] * (q + 4), py + n[1] * (q + 12), { align: k > .5 ? 'right' : 'center', size: s ? 12 : 13, color: C.muted }); }
        const [bx, by] = P(x);
        if (turn >= 1) {
          pen.line(g, bx + 20, by, A.X(t), by, C.orange, 2.500, [6, 6]); pen.now(g, A.X(t), by, A.Y(0), t);
          curve(g, A, lab.x, 0, Math.min(4, t), C.brand); if (t > 4) curve(g, A, lab.x, 4, t, C.orange); pen.dot(g, A.X(t), by, 8, C.orange, '#fff');
        }
        const z = s ? 44 : 58; WL.drawBird(g, t >= 8 ? 'happy' : 'joy', bx, by + z * .46, z);
        if (lab.on('sl') && t >= 8) { pen.text(g, '往右上斜', A.X(1.200), A.Y(5.600), { align: 'center', size: 14, w: 800, color: C.brand }); pen.text(g, '往右下斜', A.X(6.700), A.Y(7.200), { align: 'center', size: 14, w: 800, color: RED }); }
      },
      area(g, W, H, s) {
        const { t, v0, a } = lab.p, b = { x: s ? 42 : 70, y: s ? 96 : 92, w: W - (s ? 62 : 120), h: H - (s ? 146 : 160) }, A = axes(g, b, { x1: 5, dx: 1, y1: 28, dy: 4, xl: 't（秒）', yl: 'v（m/s）' }), v = lab.v1(t);
        if (lab.see && lab.on('under')) poly(g, [[A.X(0), A.Y(0)], [A.X(0), A.Y(v0)], [A.X(t), A.Y(v)], [A.X(t), A.Y(0)]], 'rgba(255,200,61,.42)'); if (lab.on('sq')) poly(g, [[A.X(0), A.Y(0)], [A.X(0), A.Y(v0)], [A.X(t), A.Y(v0)], [A.X(t), A.Y(0)]], 'rgba(57,95,233,.25)'); if (lab.on('tri')) poly(g, [[A.X(0), A.Y(v0)], [A.X(t), A.Y(v)], [A.X(t), A.Y(v0)]], 'rgba(255,121,63,.38)');
        curve(g, A, lab.v1, 0, t, C.brand, 5); pen.now(g, A.X(t), A.Y(v), A.Y(0), t); pen.dot(g, A.X(t), A.Y(v), 8, C.orange, '#fff'); pen.text(g, `${v} m/s`, A.X(t) + (t > 4.300 ? -6 : 0), A.Y(v) - 20, { align: t > 4.300 ? 'right' : 'center', size: 15, w: 800, color: RED }); pen.text(g, `v₀ = ${v0}`, A.X(0) + 8, A.Y(v0) - (v > v0 ? 30 : 13), { size: 14, w: 800, color: C.blue });
        if (lab.on('sqV') && v0 > 1) pen.text(g, `長方形 ${v0} × ${t.toFixed(0)} = ${(v0 * t).toFixed(0)}`, A.X(t / 2), A.Y(v0 / 2), { align: 'center', size: s ? 13 : 15, w: 800 }); if (lab.on('triV') && a) pen.text(g, `三角形 ${(.5 * a * t * t).toFixed(0)}`, A.X(t * .7), A.Y(v0 + a * t * .3), { align: 'center', size: s ? 13 : 15, w: 800 });
        if (lab.on('dv') && a) pen.dim(g, A.X(t) + 15, A.Y(v0), A.X(t) + 15, A.Y(v), `多了 ${a} × ${t.toFixed(0)} = ${a * t}`, RED, { side: 10 });
      },
      chase(g, W, H, s) {
        const t = lab.p.t, pad = s ? 26 : 44, ry = H * (s ? .33 : .31), X = v => pad + v / 860 * (W - pad * 2), P = 40 * t, Q = lab.thief(t); g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(8, ry, W - 16, 9, 5); g.fill(); for (let m = 0; m <= 800; m += 200) { pen.line(g, X(m), ry + 9, X(m), ry + 16, '#8993B0', 2); pen.text(g, m + (m === 800 ? ' m' : ''), X(m), ry + 28, { align: 'center', size: 12.500, color: C.muted }); }
        const k = s ? .42 : .6; car(g, X(P), ry, k, C.blue, 'joy'); pen.text(g, '警車', X(P), ry - (s ? 46 : 62), { align: 'center', size: 13, w: 800, color: C.blue }); car(g, X(Q), ry, k, C.orange); pen.text(g, '匪車', X(Q), ry - (s ? 24 : 30), { align: 'center', size: 13, w: 800, color: RED }); if (lab.on('gap')) pen.dim(g, X(P), ry + 46, X(Q), ry + 46, `相距 ${lab.gap(t).toFixed(0)} m`, C.brand, { side: 14 });
        const b = { x: pad + 14, y: ry + 98, w: W - pad * 2 - 20 }; b.h = H - b.y - 50; const A = axes(g, b, { x1: 15, dx: s ? 5 : 1, y1: 50, dy: 10, xl: 't（秒）', yl: 'v（m/s）' }); curve(g, A, () => 40, 0, t, C.blue); curve(g, A, lab.vth, 0, t, C.orange); pen.now(g, A.X(t), 40 > lab.vth(t) ? A.Y(40) : A.Y(lab.vth(t)), A.Y(0), t); pen.dot(g, A.X(t), A.Y(40), 7, C.blue, '#fff'); pen.dot(g, A.X(t), A.Y(lab.vth(t)), 7, C.orange, '#fff');
      },
      fall(g, W, H, s) {
        const { t, vu } = lab.p, top = 50, gr = lab.on('vt'), x = W * (gr ? (s ? .31 : .25) : .5), rl = s ? 40 : 62, y0 = H - 46, Y = v => y0 - v / top * (y0 - 78); g.fillStyle = '#A5DDA6'; g.fillRect(0, y0, W, H - y0); for (let m = 0; m <= 50; m += 10) { pen.line(g, x - rl - 10, Y(m), x - rl, Y(m), '#8993B0', 2); pen.text(g, m + ' m', x - rl - 15, Y(m), { align: 'right', size: 13, color: C.muted }); } pen.line(g, x - rl, Y(0), x - rl, Y(50), '#8993B0', 2);
        for (let k = 0; k <= Math.floor(t + 1e-6); k++) { ball(g, x, Y(lab.y(k)), 11, .32); if (lab.on('sec')) pen.text(g, `${k} 秒`, x + 20, Y(lab.y(k)), { size: 13, w: 700, color: C.muted }); if (lab.on('seg') && k && !vu) pen.dim(g, x + 74, Y(lab.y(k - 1)) + 3, x + 74, Y(lab.y(k)) - 3, `${10 * k - 5} m`, RED, { side: 10 }); }
        ball(g, x, Y(lab.y(t)), 13); const v = vu - G * t; if (lab.on('vel') && Math.abs(v) > .5) pen.arrow(g, x - 22, Y(lab.y(t)), x - 22, Y(lab.y(t)) - v * 2.200, C.brand, 5); if (lab.on('acc')) { pen.arrow(g, x + 22, Y(lab.y(t)), x + 22, Y(lab.y(t)) + 34, C.green, 5); pen.text(g, 'g', x + 31, Y(lab.y(t)) + 22, { size: 15, w: 800, color: C.green }); }
        if (!gr) return; const b = { x: W * (s ? .58 : .52), y: 96, w: W * (s ? .36 : .42), h: H - 190 }, e = lab.end(), A = axes(g, b, { x1: e, dx: 1, y0: vu ? -20 : -30, y1: vu ? 20 : 0, dy: 10, xl: 't（秒）', yl: 'v（向上為正）' }); curve(g, A, q => vu - G * q, 0, t, C.brand); pen.now(g, A.X(t), A.Y(v), A.Y(0), t); pen.dot(g, A.X(t), A.Y(v), 7, C.orange, '#fff');
      },
      readouts: () => { const { t, mode, vu } = lab.p; return { trip: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], ['離起點', lab.x(t).toFixed(1) + ' m', C.brand, 'xR']], area: () => [['末速 v', lab.v1(t) + ' m/s', RED, 'vR'], ['位移', lab.dist().toFixed(0) + ' m', C.brand, 'dR']], chase: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], ['匪車速率', lab.vth(t).toFixed(0) + ' m/s', RED, 'vR'], ['相距', lab.gap(t).toFixed(0) + ' m', C.brand, 'gR']], fall: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], [vu ? '高度' : '落下的距離', (vu ? lab.y(t) : 45 - lab.y(t)).toFixed(0) + ' m', C.brand, 'hR'], ['速率', Math.abs(vu - G * t).toFixed(0) + ' m/s', RED, 'vR']] }[mode](); },
      describe: () => ({ trip: `水宮鳥走了 ${lab.p.t.toFixed(1)} 秒，離起點 ${lab.x(lab.p.t).toFixed(1)} 公尺。`, area: `速度時間圖，初速 ${lab.p.v0}，加速度 ${lab.p.a}，經過 ${lab.p.t} 秒。`, chase: `警車追匪車，第 ${lab.p.t.toFixed(1)} 秒相距 ${lab.gap(lab.p.t).toFixed(0)} 公尺。`, fall: `球在第 ${lab.p.t.toFixed(1)} 秒，高度 ${lab.y(lab.p.t).toFixed(0)} 公尺。` })[lab.p.mode],
    });
    return lab;
  };

  // ───────── 力 ─────────
  WL.labs.force2 = () => {
    let t = 0, y = 0, v = 0, rec = [], vt = 0; const K = .24;      // 阻力 = K v²，60 kg 的終端速率是 50 m/s
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²。跳傘的阻力用 kv² 的簡化模型，數字是示意值。',
      p: { mode: 'lift', a: 0, up: false, M: 60 },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['lift', '電梯'], ['pair', '桌上的蘋果'], ['sky', '跳傘']] },
        { key: 'a', type: 'range', label: '電梯的加速度（向上為正）', min: -10, max: 5, step: 1, unit: 'm/s²', color: C.brand },
        { key: 'up', type: 'toggle', label: '讓電梯等速往上' },
        { key: 'M', type: 'seg', label: '跳傘的人', options: [[60, '60 kg'], [100, '100 kg']] },
        { key: 'go', type: 'button', label: '再跳一次', act: l => l.reset() },
      ],
      N: () => 50 * (G + lab.p.a), vmax: () => Math.sqrt(lab.p.M * G / K), drag: () => K * vt * vt, steady: () => vt > lab.vmax() * .985,
      reset() { t = 0; vt = 0; rec = [[0, 0]]; v = 0; }, onParam(k) { if (k.includes('M') || k.includes('mode')) lab.reset(); if (k.includes('a')) { v = 0; if (lab.p.a) lab.p.up = false; } if (k.includes('up') && lab.p.up) lab.p.a = 0; },
      update(dt) { t += dt; if (lab.p.mode === 'lift') { v = lab.p.up ? 2 : clamp(v + lab.p.a * dt * .5, -5, 5); if (!lab.p.a && !lab.p.up) v = 0; y += v * dt * 60; } if (lab.p.mode === 'sky') { const n = 8, h = dt * 3 / n; if (rec[rec.length - 1][0] < 20) { for (let i = 0; i < n; i++) vt += (G - K * vt * vt / lab.p.M) * h; const T = rec[rec.length - 1][0] + dt * 3; rec.push([Math.min(20, T), vt]); } y += vt * dt * 4; } },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      lift(g, W, H, s) {
        const w = Math.min(250, W * .5), x = W * (s ? .32 : .36), top = 74, h = H - top - 24, yb = top + h - 34; g.fillStyle = '#E3E8F7'; g.fillRect(x - w / 2 - 16, 0, w + 32, H); for (let i = -1; i < 9; i++) { const q = ((i * 90 + y) % 810 + 810) % 810 - 60; pen.line(g, x - w / 2 - 16, q, x + w / 2 + 16, q, '#C3CBE4', 4); }
        g.fillStyle = '#fff'; g.strokeStyle = '#5B6685'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - w / 2, top, w, h, 14); g.fill(); g.stroke(); if (lab.p.a > -10) pen.line(g, x, 0, x, top, '#5B6685', 5); else { pen.line(g, x, 0, x + 6, 26, '#5B6685', 5); pen.text(g, '纜線斷了', x + 16, 22, { size: 14, w: 800, color: '#C43D3D' }); }
        const fl = lab.p.a <= -10 ? 16 + 6 * Math.sin(t * 2) : 0; g.fillStyle = '#7E88A8'; g.beginPath(); g.roundRect(x - 52, yb, 104, 24, 7); g.fill(); pen.text(g, lab.on('N') ? lab.N() + ' N' : '？ N', x, yb + 12, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); WL.drawBird(g, lab.p.a <= -10 ? 'wow' : lab.p.a ? 'oops' : 'happy', x, yb - fl, s ? 86 : 108);
        const X = x + w / 2 + (s ? 34 : 56), m = H * .56, q = .16 * (s ? .8 : 1.100); pen.arrow(g, X, m, X, m + 500 * q, RED, 8); pen.text(g, '重力 500 N', X + 14, m + 54, { size: s ? 13 : 15, w: 800, color: RED }); if (lab.on('N')) { const n = lab.N(); if (n > 0) pen.arrow(g, X, m - 6, X, m - 6 - n * q, C.blue, 8); pen.text(g, n > 0 ? `正向力 ${n} N` : '正向力 0', X + 14, m - 48, { size: s ? 13 : 15, w: 800, color: C.blue }); }
        if (lab.p.a || lab.p.up) { const d = lab.p.up ? 1 : Math.sign(lab.p.a), X2 = x - w / 2 - (s ? 26 : 50); if (X2 > 20) { pen.arrow(g, X2, H * .5 + d * 30, X2, H * .5 - d * 30, C.green, 8); pen.text(g, lab.p.up ? '等速' : 'a', X2, H * .5 - d * 48, { align: 'center', size: 16, w: 800, color: C.green }); } }
      },
      pair(g, W, H, s) {
        const x = W * .42, ty = H * .5, ey = H * .86; g.fillStyle = '#A5DDA6'; g.beginPath(); g.ellipse(x, H + 90, W * .7, H * .24 + 60, 0, 0, 7); g.fill(); pen.text(g, '地球', W * .8, ey + 8, { align: 'center', size: 16, w: 800 }); g.fillStyle = '#B98352'; g.beginPath(); g.roundRect(x - 120, ty, 240, 16, 5); g.fill(); [-100, 88].forEach(d => { g.fillRect(x + d, ty + 14, 12, ey - ty - 26); }); pen.text(g, '桌子', x + 130, ty + 8, { size: 16, w: 800 });
        pen.dot(g, x, ty - 34, 34, '#E5483A', '#A8291E'); g.beginPath(); g.moveTo(x, ty - 66); g.quadraticCurveTo(x + 4, ty - 82, x + 14, ty - 84); g.strokeStyle = '#7D5A47'; g.lineWidth = 5; g.stroke(); const lb = (on, x1, y1, y2, c, n, side) => { if (!lab.on(on)) return; pen.arrow(g, x1, y1, x1, y2, c, 7); pen.pill(g, n, x1 + side, (y1 + y2) / 2, c, '#fff', s ? 13 : 14.500); };
        lb('W', x - 14, ty - 34, ty + 52, RED, '① 地球拉蘋果', -76); lb('N', x + 14, ty - 34, ty - 118, C.blue, '② 桌子撐蘋果', 80); lb('P', x + 52, ty + 4, ty + 74, '#7A5BD6', '③ 蘋果壓桌子', 78); lb('R', x - 20, ey + 10, ey - 66, C.green, '④ 蘋果拉地球', 78);
      },
      sky(g, W, H, s) {
        const gr = lab.on('vt'), x = W * (gr ? .24 : .5), cy = H * .46; g.fillStyle = '#DDEEFF'; g.fillRect(0, 0, gr ? W * .47 : W, H); for (let i = 0; i < 7; i++) { const q = (((i * 137 - y) % 640) + 640) % 640 - 60; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(((i * 83) % 100) / 100 * (gr ? W * .4 : W) + 20, q, 34, 11, 0, 0, 7); g.fill(); }
        WL.drawBird(g, lab.steady() ? 'joy' : 'wow', x, cy + 40, lab.p.M > 60 ? 96 : 78); const q = .085 * (s ? .75 : 1); pen.arrow(g, x - 6, cy + 42, x - 6, cy + 42 + lab.p.M * G * q, RED, 7); pen.text(g, `重力 ${lab.p.M * G} N`, x + 8, cy + 72, { size: 14, w: 800, color: RED }); if (lab.on('D') && vt > 4) { pen.arrow(g, x - 6, cy - 44, x - 6, cy - 44 - lab.drag() * q, C.blue, 7); pen.text(g, `阻力 ${lab.drag().toFixed(0)} N`, x + 8, cy - 62, { size: 14, w: 800, color: C.blue }); }
        if (!gr) return; const b = { x: W * (s ? .6 : .56), y: 100, w: W * (s ? .35 : .39), h: H - 170 }, A = axes(g, b, { x1: 20, dx: 5, y1: 80, dy: 20, xl: 't（秒）', yl: '速率（m/s）' }); if (lab.on('free')) curve(g, A, q => Math.min(80, 10 * q), 0, 8, '#B9C3DA', 2.500); g.beginPath(); rec.forEach((r, i) => g[i ? 'lineTo' : 'moveTo'](A.X(r[0]), A.Y(r[1]))); g.strokeStyle = C.brand; g.lineWidth = 4.500; g.stroke();
      },
      readouts: () => lab.p.mode === 'lift' ? [['加速度', neg(lab.p.a) + ' m/s²', C.green, 'aR'], ['體重計讀數', lab.N() + ' N', C.blue, 'NR']] : lab.p.mode === 'sky' ? [['速率', vt.toFixed(0) + ' m/s', C.brand, 'vR'], ['加速度', Math.max(0, G - lab.drag() / lab.p.M).toFixed(1) + ' m/s²', C.green, 'aR']] : [],
      describe: () => lab.p.mode === 'lift' ? `電梯加速度 ${lab.p.a}，體重計讀數 ${lab.N()} 牛頓。` : lab.p.mode === 'sky' ? `跳傘的人質量 ${lab.p.M} 公斤，速率 ${vt.toFixed(0)} 公尺每秒。` : '蘋果放在桌上，桌子放在地球上。',
    });
    return lab;
  };

  // ───────── 彈簧與摩擦 ─────────
  WL.labs.fric2 = () => {
    let bv = 0, off = 0, tr = [], peak = 0; const FS = 15, FK = 12, sin = .5;
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²。木箱 5 kg，最大靜摩擦力 15 N、動摩擦力 12 N，是示意值。拉繩、推桿都和水平夾 30 度。',
      p: { mode: 'fx', F: 0, pull: 0, way: 'pull' },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['fx', '兩條彈簧'], ['ff', '拉箱子'], ['tilt', '行李箱']] },
        { key: 'F', type: 'range', label: '每條掛上的重量', min: 0, max: 5, step: 1, unit: 'N', color: C.orange },
        { key: 'pull', type: 'range', label: '拉力', min: 0, max: 30, step: 1, unit: 'N', color: C.orange },
        { key: 'way', type: 'seg', label: '怎麼移動行李箱', options: [['pull', '斜向上拉'], ['push', '斜向下推']] },
      ],
      moving: () => lab.p.pull > FS || bv > .02, f: () => lab.moving() ? FK : lab.p.pull, a: () => lab.moving() ? (lab.p.pull - FK) / 5 : 0, N: () => 50 + (lab.p.way === 'pull' ? -10 : 10), ft: () => +(lab.N() * FK / 50).toFixed(1), peak: () => peak, len: k => 10 + lab.p.F / k * 100,
      reset() { bv = 0; off = 0; tr = []; peak = 0; }, onParam(k) { if (k.includes('mode')) lab.reset(); if (k.includes('pull')) { if (!lab.moving()) peak = Math.max(peak, lab.p.pull); tr.push([lab.p.pull, lab.f()]); if (tr.length > 80) tr.shift(); } },
      update(dt) { if (lab.p.mode === 'ff') { bv = clamp(bv + lab.a() * dt * .5, 0, 6); if (lab.p.pull < FK && bv < .05) bv = 0; off += bv * dt * 60; } else if (lab.p.mode === 'tilt') off += dt * 40; },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      fx(g, W, H, s) {
        const gr = lab.on('gr'), F = lab.p.F, cx = W * (gr ? .24 : .5), dx = s ? 48 : 68, u = (H - 150) / 24, y0 = 86; pen.line(g, cx - dx - 40, y0, cx + dx + 40, y0, '#5B6685', 8); [['甲', 100, C.brand, -1], ['乙', 50, C.orange, 1]].forEach(([n, k, c, d]) => { const x = cx + d * dx, L = lab.len(k) * u; g.beginPath(); g.moveTo(x, y0); for (let i = 0; i <= 10; i++) g.lineTo(x + (i === 0 || i === 10 ? 0 : i % 2 ? 13 : -13), y0 + L * (i + .5) / 11); g.lineTo(x, y0 + L); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); if (F) { g.fillStyle = '#F9A36E'; g.beginPath(); g.roundRect(x - 19, y0 + L, 38, 30, 6); g.fill(); pen.text(g, F + ' N', x, y0 + L + 15, { align: 'center', size: 14, w: 800, halo: false }); } pen.text(g, n, x, y0 - 18, { align: 'center', size: 17, w: 800, color: c }); if (lab.on('len')) pen.text(g, `全長 ${lab.len(k)} cm`, x, y0 + L + (F ? 46 : 18), { align: 'center', size: 13, w: 700, color: c }); });
        if (!gr) return; const b = { x: W * (s ? .58 : .54), y: 106, w: W * (s ? .37 : .4), h: H - 180 }, A = axes(g, b, { x1: 10, dx: 2, y1: 5, dy: 1, xl: '伸長 x（cm）', yl: '力 F（N）' }); [[100, C.brand, '甲'], [50, C.orange, '乙']].forEach(([k, c, n]) => { const e = F / k * 100; pen.line(g, A.X(0), A.Y(0), A.X(e), A.Y(F), c, 4.500); pen.dot(g, A.X(e), A.Y(F), 7, c, '#fff'); if (F > 2) pen.text(g, n, A.X(e) + 12, A.Y(F), { size: 15, w: 800, color: c }); });
      },
      ff(g, W, H, s) {
        const gr = lab.on('gr'), ry = gr ? H * (s ? .4 : .42) : H * .66, x = W * .42, sz = s ? 62 : 84, P = lab.p.pull; g.fillStyle = '#E0E5F4'; g.fillRect(0, ry, W, 14); for (let i = -1; i < 14; i++) { const q = ((i * 70 - off) % 910 + 910) % 910 - 40; pen.line(g, q, ry + 14, q - 14, ry + 28, '#B9C3DA', 3); } g.fillStyle = '#F9A36E'; g.strokeStyle = '#A84A1C'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - sz / 2, ry - sz, sz, sz, 8); g.fill(); g.stroke(); pen.text(g, '5 kg', x, ry - sz / 2, { align: 'center', size: 16, w: 800, halo: false });
        const k = s ? 2.800 : 5; if (P) { pen.arrow(g, x + sz / 2, ry - sz / 2, x + sz / 2 + P * k, ry - sz / 2, RED, 8); pen.text(g, `拉力 ${P} N`, x + sz / 2 + 10, ry - sz / 2 - 20, { size: 14, w: 800, color: RED }); const f = lab.f(); pen.arrow(g, x - sz / 2, ry - 8, x - sz / 2 - f * k, ry - 8, C.blue, 8); if (lab.on('f')) pen.text(g, `${lab.moving() ? '動' : '靜'}摩擦力 ${f} N`, x - sz / 2 - 8, ry - 30, { align: 'right', size: 14, w: 800, color: C.blue }); } if (lab.moving()) pen.pill(g, lab.p.pull === FK ? '等速滑動' : lab.p.pull < FK ? '越滑越慢' : '越滑越快', x, ry - sz - 26, C.brand, '#fff', 14);
        if (!gr) return; const b = { x: s ? 46 : 80, y: ry + 72, w: W - (s ? 66 : 130) }; b.h = H - b.y - 42; const A = axes(g, b, { x1: 30, dx: 5, y1: 20, dy: 5, xl: '拉力（N）', yl: '摩擦力（N）', yc: C.blue }); const mx = Math.max(peak, ...tr.map(q => q[0]), P), st = Math.min(FS, mx); pen.line(g, A.X(0), A.Y(0), A.X(st), A.Y(st), C.brand, 4.500); if (mx > FS) { pen.line(g, A.X(FS), A.Y(FS), A.X(FS), A.Y(FK), C.brand, 2.500, [4, 4]); pen.line(g, A.X(FS), A.Y(FK), A.X(mx), A.Y(FK), C.orange, 4.500); } pen.dot(g, A.X(P), A.Y(lab.f()), 8, C.orange, '#fff');
      },
      tilt(g, W, H, s) {
        const up = lab.p.way === 'pull', ry = H * .72, x = W * .46, w = s ? 84 : 116, h = s ? 66 : 88, cy = ry - h; g.fillStyle = '#E0E5F4'; g.fillRect(0, ry, W, 14); for (let i = -1; i < 14; i++) { const q = ((i * 70 - off) % 910 + 910) % 910 - 40; pen.line(g, q, ry + 14, q - 14, ry + 28, '#B9C3DA', 3); } g.fillStyle = '#7A5BD6'; g.beginPath(); g.roundRect(x - w / 2, cy, w, h, 12); g.fill(); pen.text(g, '行李箱 50 N', x, cy + 20, { align: 'center', size: s ? 13 : 15, w: 800, color: '#fff', halo: false });
        const L = s ? 84 : 120, c = .866, X = up ? x + w / 2 : x - w / 2 - L * c, Y = up ? cy + 14 : cy + 14 - L * .5; if (up) pen.arrow(g, X, Y, X + L * c, Y - L * .5, RED, 8); else pen.arrow(g, X, Y, X + L * c, Y + L * .5, RED, 8); pen.text(g, `${up ? '拉' : '推'}力 20 N`, up ? X + L * .5 : X + 4, up ? Y - L * .5 - 8 : Y - 18, { size: 15, w: 800, color: RED });
        if (lab.on('part')) { const qx = up ? x + w / 2 : x - w / 2 - 10; pen.arrow(g, qx, cy + 14, qx, cy + 14 + (up ? -44 : 44), '#8A3FFC', 5); pen.text(g, up ? '往上提 10 N' : '往下壓 10 N', qx - 10, cy + (up ? -16 : 44), { size: 13, w: 800, color: '#8A3FFC', align: 'right' }); }
        if (lab.on('N')) { pen.arrow(g, x + 14, ry + 2 + lab.N() * (s ? .7 : 1), x + 14, ry + 2, C.blue, 7); pen.text(g, `地面撐 ${lab.N()} N`, x + 28, ry + 36, { size: 14, w: 800, color: C.blue }); } if (lab.on('f')) { pen.arrow(g, x - w / 2, ry - 6, x - w / 2 - lab.ft() * 5, ry - 6, C.green, 7); pen.text(g, `摩擦力 ${lab.ft()} N`, x - w / 2 - 8, ry + 30, { align: 'right', size: 14, w: 800, color: C.green }); }
      },
      readouts: () => ({ fx: () => [['掛上的重量', lab.p.F + ' N', RED, 'FR'], ['甲伸長', lab.p.F + ' cm', C.brand, 'x1R'], ['乙伸長', lab.p.F * 2 + ' cm', RED, 'x2R']], ff: () => [['拉力', lab.p.pull + ' N', RED, 'pR'], ['摩擦力', lab.f() + ' N', C.blue, 'fR'], ['加速度', lab.a().toFixed(1).replace('-', '−') + ' m/s²', C.green, 'aR']], tilt: () => [['地面撐住的力', lab.N() + ' N', C.blue, 'NR'], ['摩擦力', lab.ft() + ' N', C.green, 'fR']] })[lab.p.mode](),
      describe: () => ({ fx: `兩條彈簧各掛 ${lab.p.F} 牛頓。`, ff: `拉力 ${lab.p.pull} 牛頓，摩擦力 ${lab.f()} 牛頓。`, tilt: lab.p.way === 'pull' ? '斜向上拉行李箱。' : '斜向下推行李箱。' })[lab.p.mode],
    });
    return lab;
  };

  // ───────── 重力與衛星 ─────────
  WL.labs.grav2 = () => {
    let M = 0, S = 0, path = [], b = null, res = '', T0 = 0; const R0 = 1.250;
    const lab = WL.lab({
      note: '距離用「地球半徑 R」當單位，從地心量起。地面上重 900 N。星球、火箭和衛星的大小沒有按比例。',
      p: { mode: 'far', r: 1, v: .5, o: 2, big: false },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['far', '離地球多遠'], ['gun', '山頂大砲'], ['sat', '人造衛星']] },
        { key: 'r', type: 'range', label: '離地心的距離', min: 1, max: 5, step: 1, unit: 'R', color: C.brand },
        { key: 'v', type: 'range', label: '射出的速率', min: .3, max: 1.300, step: .1, color: C.orange, fmt: v => v < .95 ? '慢 ' + (v * 10).toFixed(0) : v > 1.050 ? '快 ' + (v * 10).toFixed(0) : '剛好 10' },
        { key: 'go', type: 'button', label: '發射', act: l => l.fire() },
        { key: 'o', type: 'range', label: '軌道半徑（從地心量）', min: 1.200, max: 7, step: .1, unit: 'R', color: C.brand },
      ],
      W: () => 900 / lab.p.r ** 2, T: () => 24 * (lab.p.o / 6.600) ** 1.500, vs: () => 7.900 / Math.sqrt(lab.p.o), res: () => res,
      fire() { b = { x: 0, y: R0, vx: lab.p.v * Math.sqrt(1 / R0), vy: 0 }; path = [[0, R0]]; res = ''; T0 = 0; },
      reset() { M = 0; S = 0; b = null; path = []; res = ''; }, onParam(k) { if (k.includes('mode')) lab.reset(); if (k.includes('o')) M = S; if (k.includes('v')) { b = null; path = []; res = ''; } },
      update(dt) {
        if (lab.p.mode === 'sat') { const h = dt * 3; M += h / lab.T() * 2 * Math.PI; S += h / 24 * 2 * Math.PI; return; }
        if (lab.p.mode !== 'gun' || !b || res === 'hit') return; const n = 20, h = dt * 2.200 / n; for (let i = 0; i < n; i++) { const r = Math.hypot(b.x, b.y); if (r < 1) { res = 'hit'; break; } b.vx -= b.x / r ** 3 * h; b.vy -= b.y / r ** 3 * h; b.x += b.vx * h; b.y += b.vy * h; T0 += h; } path.push([b.x, b.y]); if (path.length > 900) path.shift(); if (!res && T0 > 8.600) res = lab.p.v > 1.050 ? 'oval' : 'circle';
      },
      earth(g, x, y, r, a) { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, '#8FD0FF'); q.addColorStop(1, '#2F6FE0'); pen.dot(g, x, y, r, q); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.translate(x, y); g.rotate(-(a || 0)); g.fillStyle = '#7CC98F'; [[.35, -.25, .42, .28], [-.45, .2, .34, .4], [.2, .62, .4, .2]].forEach(c => { g.beginPath(); g.ellipse(c[0] * r, c[1] * r, c[2] * r, c[3] * r, .4, 0, 7); g.fill(); }); g.restore(); },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      far(g, W, H, s) {
        const y = H * .52, u = (W - (s ? 60 : 110)) / 5.500, x0 = u * .55 + (s ? 16 : 34), X = r => x0 + r * u, r = lab.p.r; lab.earth(g, x0, y, u); pen.dot(g, x0, y, 4, '#fff'); pen.text(g, '地心', x0, y + 16, { align: 'center', size: 13, w: 700, color: '#fff', halo: false }); for (let k = 1; k <= 5; k++) { pen.line(g, X(k), y + u + 24, X(k), y + u + 34, '#8993B0', 2); pen.text(g, k + 'R', X(k), y + u + 48, { align: 'center', size: 14, w: 700, color: k === r ? C.brand : C.muted }); } pen.line(g, x0, y + u + 24, X(5), y + u + 24, '#8993B0', 2);
        if (lab.on('dist')) pen.dim(g, x0, y - u - 18, X(r), y - u - 18, `離地心 ${r}R`, C.brand); if (lab.on('high') && r > 1) pen.dim(g, X(1), y - u + 16, X(r), y - u + 16, `離地面 ${r - 1}R`, '#8A3FFC', { side: 14 }); WL.drawBird(g, 'wow', X(r) + (r === 1 ? 14 : 0), y + 24, s ? 44 : 62); const L = Math.max(10, lab.W() / 900 * u * .95); pen.arrow(g, X(r) - 8, y + 36, X(r) - 8 - L, y + 36, RED, 7); if (lab.on('W')) pen.text(g, `${lab.W() % 1 ? lab.W().toFixed(1) : lab.W()} N`, X(r), y + 58, { align: 'center', size: 15, w: 800, color: RED });
      },
      gun(g, W, H, s) {
        const u = Math.min(W * .24, H * .235), x = W / 2, y = H * .52, P = p => [x + p[0] * u, y - p[1] * u]; g.fillStyle = '#1D2147'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 10473) % 991 / 991 * H, i % 5 ? 1 : 1.700, 'rgba(255,255,255,.6)'); lab.earth(g, x, y, u); g.fillStyle = '#C6BDEB'; g.beginPath(); g.moveTo(x - u * .16, y - u * .97); g.lineTo(x, y - R0 * u + 3); g.lineTo(x + u * .16, y - u * .97); g.fill();
        g.beginPath(); path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.strokeStyle = '#FFC83D'; g.lineWidth = 3; g.stroke(); const q = P(b ? [b.x, b.y] : [0, R0]); if (b && res !== 'hit' && lab.on('Fg')) { const r = Math.hypot(b.x, b.y); pen.arrow(g, q[0], q[1], q[0] - b.x / r * 44, q[1] + b.y / r * 44, '#FF9A6B', 6); } pen.dot(g, q[0], q[1], 8, '#FF793F', '#fff'); if (res) pen.pill(g, { hit: '掉回地面', circle: '繞成一圈！', oval: '飛得更遠，軌道變橢圓' }[res], x, H - 34, '#fff', C.ink, 16);
      },
      sat(g, W, H, s) {
        const u = Math.min(W, H) * .062, x = W * .5, y = H * .53, r = lab.p.o * u; g.fillStyle = '#1D2147'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 10473) % 991 / 991 * H, i % 5 ? 1 : 1.700, 'rgba(255,255,255,.6)'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(165,155,255,.8)'; g.lineWidth = 2; g.stroke(); lab.earth(g, x, y, u, S);
        if (lab.on('tw')) { const a = -S, q = [x + Math.cos(a) * u, y + Math.sin(a) * u]; pen.line(g, q[0], q[1], x + Math.cos(a) * u * 6.600, y + Math.sin(a) * u * 6.600, 'rgba(255,200,61,.55)', 2, [4, 6]); pen.dot(g, q[0], q[1], 5, '#FFC83D', '#fff'); pen.text(g, '臺灣', q[0] + Math.cos(a) * 24, q[1] + Math.sin(a) * 18, { align: 'center', size: 13, w: 800, color: '#FFC83D', halo: 'rgba(29,33,71,.9)' }); }
        const p = [x + Math.cos(-M) * r, y + Math.sin(-M) * r]; g.save(); g.translate(...p); g.rotate(-M); g.fillStyle = '#9CCBF2'; g.fillRect(-4, -19, 8, 11); g.fillRect(-4, 8, 8, 11); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-7, -8, 14, 16, 3); g.fill(); g.restore();
      },
      readouts: () => lab.p.mode === 'far' ? [['離地心', lab.p.r + ' R', C.brand, 'rR'], ['受到的重力', (lab.W() % 1 ? lab.W().toFixed(1) : lab.W()) + ' N', RED, 'WR']] : lab.p.mode === 'sat' ? [['軌道半徑', lab.p.o.toFixed(1) + ' R', C.brand, 'oR'], ['繞一圈', lab.T().toFixed(1) + ' 小時', C.blue, 'TR'], ['速率', lab.vs().toFixed(1) + ' km/s', RED, 'vR']] : [],
      describe: () => lab.p.mode === 'far' ? `離地心 ${lab.p.r} 倍地球半徑，重力 ${lab.W().toFixed(0)} 牛頓。` : lab.p.mode === 'sat' ? `衛星軌道半徑 ${lab.p.o} 倍地球半徑，繞一圈 ${lab.T().toFixed(1)} 小時。` : '從高山頂水平發射的大砲。',
    });
    return lab;
  };
})();
