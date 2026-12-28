/*
 * 原子光譜。電子只能待在特定的能階；往下跳放出光子，往上跳吸收光子。
 * 數值：氫 E = −13.6/n² eV；鈉取 3s −5.139、3p −3.035、4p −1.39、4d −0.86 eV。λ = 1240 / ΔE（nm）。
 */
WL.labs.spectrum = () => {
  const { C, pen, clamp } = WL, AT = { H: ['氫', [-13.6, -3.4, -1.51, -.85]], Na: ['鈉', [-5.139, -3.0351, -1.39, -.86]] }; let t = 0, at = 2, jump = null, seen = [], last = null, ab = null;
  const rgb = l => l > 760 ? '#8A2B2B' : l > 620 ? '#E5352B' : l > 590 ? '#FF8A1F' : l > 570 ? '#E8B400' : l > 495 ? '#23A455' : l > 450 ? '#1F9BD0' : l > 380 ? '#6E3BE8' : '#9A8BC4';
  const lab = WL.lab({
    note: '能階的數值取自氫和鈉的實際資料。能階圖的間隔為了看清楚有調整，不是等比例。',
    p: { el: 'H', up: 3, lo: 2, E: 1.5, mode: 'emit' },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['emit', '放出光'], ['absorb', '吸收光']] },
      { key: 'el', type: 'seg', label: '原子', options: [['H', '氫'], ['Na', '鈉']] },
      { key: 'up', type: 'seg', label: '從哪一層往下跳', options: [[2, '第 2 層'], [3, '第 3 層'], [4, '第 4 層']] },
      { key: 'lo', type: 'seg', label: '跳到哪一層', options: [[1, '第 1 層'], [2, '第 2 層'], [3, '第 3 層']] },
      { key: 'go', type: 'button', label: '跳下去', act: l => l.go() },
      { key: 'E', type: 'range', label: '射入光子的能量', min: 1, max: 3, step: .1, color: C.brand, fmt: v => lab.val(v).toFixed(2) + ' eV' },
      { key: 'shoot', type: 'button', label: '射入光子', act: l => l.shoot() },
    ],
    lv: () => AT[lab.p.el][1], val: v => Math.abs(v - 1.9) < .01 ? 1.89 : Math.abs(v - 2.6) < .01 ? 2.55 : v,      // 滑桿到 1.9、2.6 時對準氫的能階差
    dE: () => lab.lv()[lab.p.up - 1] - lab.lv()[lab.p.lo - 1], lam: () => 1240 / lab.dE(), last: () => last, lines: () => seen, ab: () => ab,
    go() { if (lab.p.up <= lab.p.lo) return; jump = { t: 0, a: lab.p.up, b: lab.p.lo, l: lab.lam(), E: lab.dE() }; },
    shoot() { const E = lab.val(lab.p.E), L = lab.lv(), hit = [3, 4].find(n => Math.abs(L[n - 1] - L[1] - E) < .012); ab = { t: 0, E, hit: hit || 0 }; },
    reset() { at = lab.p.mode === 'absorb' ? 2 : lab.p.up; jump = null; seen = []; last = null; ab = null; }, onParam(k) { if (k.includes('el') || k.includes('mode')) lab.reset(); else if (k.includes('up') || k.includes('lo')) { at = lab.p.up; jump = null; } },
    update(dt) { t += dt; if (jump) { jump.t += dt; if (jump.t > .35 && !jump.d) { jump.d = 1; at = jump.b; last = { a: jump.a, b: jump.b, l: jump.l, E: jump.E }; if (!seen.some(q => Math.abs(q - jump.l) < 1)) seen.push(jump.l); } if (jump.t > 1.8) { jump = null; at = lab.p.up; } } if (ab) { ab.t += dt; if (ab.hit && ab.t > .7) at = ab.hit; if (ab.t > 2.4) { at = 2; ab.t = 9; } } else if (lab.p.mode === 'absorb') at = 2; },
    /** 太陽光（連續的彩虹）和氫氣（只有幾條線）上下對照 */
    cmp(g, W, H) {
      const x0 = W * .08, w = W * .84, h = H * .15, X = l => x0 + (l - 380) / 380 * w; [[H * .3, '太陽光通過三稜鏡'], [H * .64, '發光的氫氣通過三稜鏡']].forEach(([y, n], i) => { pen.text(g, n, x0, y - 20, { size: 17, w: 800 }); g.fillStyle = '#12152A'; if (!i) { const G = g.createLinearGradient(x0, 0, x0 + w, 0); [['#6E3BE8', 0], ['#2F62F0', .2], ['#1FB5C6', .32], ['#23A455', .42], ['#E8D400', .54], ['#FF8A1F', .62], ['#E5352B', .75], ['#7A1414', 1]].forEach(q => G.addColorStop(q[1], q[0])); g.fillStyle = G; } g.beginPath(); g.roundRect(x0, y, w, h, 10); g.fill(); if (i) [410, 434, 486, 656].forEach(l => pen.line(g, X(l), y + 4, X(l), y + h - 4, rgb(l), 6)); pen.text(g, '紫', x0, y + h + 18, { size: 13, w: 700, color: C.muted }); pen.text(g, '紅', x0 + w, y + h + 18, { align: 'right', size: 13, w: 700, color: C.muted }); });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'cmp') return lab.cmp(g, W, H);
      const s = W < 520, x0 = W * .2, x1 = W * (s ? .72 : .6), Ys = [H * .7, H * .48, H * .35, H * .26], L = lab.lv(), em = lab.p.mode === 'emit';
      L.forEach((E, i) => { pen.line(g, x0, Ys[i], x1, Ys[i], '#5B6685', 3.5); pen.text(g, `第 ${i + 1} 層`, x0 - 10, Ys[i], { align: 'right', size: 14, w: 700 }); if (lab.on('ev')) pen.text(g, `${String(+E.toFixed(2)).replace('-', '−')} eV`, x1 + 10, Ys[i], { size: 14, w: 700, color: C.brand }); });
      const xe = x0 + (x1 - x0) * .42, y = jump && jump.t < .35 ? Ys[jump.a - 1] + (Ys[jump.b - 1] - Ys[jump.a - 1]) * jump.t / .35 : Ys[at - 1]; pen.dot(g, xe, y - 13, 12, C.blue, '#fff'); pen.text(g, '−', xe, y - 13, { align: 'center', size: 15, w: 800, color: '#fff', halo: false });
      const wave = (x, yy, col, len) => { g.beginPath(); for (let i = -22; i <= 22; i++) { const q = 9 * Math.cos(i / 22 * 1.57) * Math.sin(i / 22 * len); i > -22 ? g.lineTo(x + i, yy + q) : g.moveTo(x + i, yy + q); } g.strokeStyle = col; g.lineWidth = 4; g.stroke(); };
      if (jump && jump.t > .35) wave(xe + 30 + (jump.t - .35) * W * .5, (Ys[jump.a - 1] + Ys[jump.b - 1]) / 2, rgb(jump.l), 4 + jump.E * 3);
      if (ab && ab.t < 2.4) { const x = W * .02 + ab.t / .7 * (xe - W * .02), hit = ab.hit; if (ab.t < .7 || !hit) wave(x, Ys[1] - 13, rgb(1240 / ab.E), 4 + ab.E * 3); if (ab.t > .7) pen.pill(g, hit ? '吸收了！跳上去' : '沒有反應，光直接穿過去', W / 2, 92, hit ? C.orange : C.ink, hit ? C.ink : '#fff', 16); }
      // 光譜
      const bx = W * .08, bw = W * .84, by = H * (W < 520 ? .8 : .83), X = l => bx + (l - 380) / 380 * bw; g.fillStyle = '#12152A'; g.beginPath(); g.roundRect(bx, by, bw, 36, 8); g.fill(); if (lab.on('cont')) { const G = g.createLinearGradient(bx, 0, bx + bw, 0); [['#6E3BE8', 0], ['#2F62F0', .2], ['#1FB5C6', .32], ['#23A455', .42], ['#E8D400', .54], ['#FF8A1F', .62], ['#E5352B', .75], ['#7A1414', 1]].forEach(q => G.addColorStop(q[1], q[0])); g.fillStyle = G; g.beginPath(); g.roundRect(bx, by, bw, 36, 8); g.fill(); }
      if (em) seen.forEach(l => { if (l > 380 && l < 760) { pen.line(g, X(l), by + 1, X(l), by + 35, rgb(l), 5); if (lab.on('lam')) pen.text(g, l.toFixed(0) + ' nm', X(l), by - 12, { align: 'center', size: 13, w: 700, color: rgb(l) }); } });
      pen.text(g, '紫', bx, by + 50, { size: 13, w: 700, color: C.muted }); pen.text(g, '紅', bx + bw, by + 50, { align: 'right', size: 13, w: 700, color: C.muted });
    },
    readouts: () => lab.p.mode === 'emit' ? [['能階差', last ? last.E.toFixed(2) + ' eV' : '—', C.brand, 'dR'], ['光的波長', last ? last.l.toFixed(0) + ' nm' : '—', '#C2491A', 'lR'], ['看到的光', last ? last.l > 760 ? '紅外線' : last.l < 380 ? '紫外線' : last.l > 620 ? '紅光' : last.l > 570 ? '黃光' : last.l > 480 ? '藍綠光' : '紫光' : '—', C.blue, 'kR']] : [],
    describe: () => `${AT[lab.p.el][0]}原子，電子在第 ${at} 層。`,
  });
  return lab;
};
