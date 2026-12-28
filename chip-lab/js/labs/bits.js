/*
 * 首頁與「用開關數水宮鳥」：開關 8、4、2、1 各自叫來固定數量的水宮鳥。電線上有幾隻，這串 0 和 1 就代表多少。
 */
(function () {
  const { C, pen } = WL, W8 = [8, 4, 2, 1];
  /** 一群鳥：首頁和實驗台共用。get() 回傳四個開關的狀態，flip(i) 撥動一個 */
  WL.Flock = (get, flip) => {
    let t = 0, geo = null, birds = null;
    const slots = () => { const S = []; for (let i = 0; i < 8; i++) S.push([0, 0, i]); for (let i = 0; i < 4; i++) S.push([1, 1, i]); for (let i = 0; i < 2; i++) S.push([2, 1, 4 + i]); S.push([3, 1, 6]); return S; };
    const layout = (W, H) => {
      const s = W < 520, sw = Math.min(W * .21, 132), sh = Math.min(H * .3, 118), gap = Math.min(18, W * .02), tw = sw * 4 + gap * 3, x0 = (W - tw) / 2, y0 = H - sh - (s ? 12 : 20), wl = Math.max(16, W / 2 - 430), wr = Math.min(W - 16, W / 2 + 430), size = Math.min((wr - wl) / 8.6, (y0 - 20) * .4, 96);
      return { W, H, s, sw, sh, gap, x0, y0, wl, wr, size, y: [y0 * .46, y0 * .46 + Math.min(size * 1.25, y0 * .45)], cx: k => wl + (wr - wl) * (k + .5) / 8 };
    };
    const F = {
      update(dt) { t += dt; if (!birds || !geo) return; const v = get(); birds.forEach(b => { const on = v[b.g], tx = geo.cx(b.k + (b.r ? .5 : 0)), ty = geo.y[b.r]; if (on !== b.on) { b.on = on; b.w = b.i * .05; if (on) { b.x = b.side < 0 ? -60 : geo.W + 60; b.y = geo.y[0] * .3 + (b.i % 3) * 30; } } if (b.w > 0) { b.w -= dt; return; } const k = 1 - Math.exp(-dt * 7); if (on) { b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.d = Math.hypot(tx - b.x, ty - b.y); } else { b.x += (b.side * -1) * dt * 0 + (b.x < geo.W / 2 ? -1 : 1) * dt * geo.W * .9; b.y -= dt * geo.H * .55; } }); },
      settle() { if (birds) birds = null; },
      draw(g, W, H, o) {
        geo = layout(W, H); o = o || {}; const v = get(), G = geo;
        if (!birds) birds = slots().map(([gr, r, k], i) => ({ g: gr, r, k, i: k % 8, side: i % 2 ? 1 : -1, on: v[gr], x: v[gr] ? G.cx(k + (r ? .5 : 0)) : -200, y: v[gr] ? G.y[r] : -200, d: 0, w: 0 }));
        // 電線桿與電線
        [G.wl - 6, G.wr + 6].forEach(x => { pen.line(g, x, G.y[0] - 26, x, G.y0 - 8, '#B9B2EE', 9); pen.line(g, x - 20, G.y[0] - 8, x + 20, G.y[0] - 8, '#B9B2EE', 7); });
        G.y.forEach(y => { g.beginPath(); g.moveTo(G.wl - 6, y - 6); g.quadraticCurveTo(W / 2, y + 7, G.wr + 6, y - 6); g.strokeStyle = '#4A4F78'; g.lineWidth = 3.5; g.stroke(); });
        birds.forEach(b => { if (!b.on && (b.y < -90 || b.x < -90 || b.x > W + 90)) return; const fly = !b.on || b.d > 7; WL.drawBird(g, fly ? 'wow' : (b.i + Math.floor(t / 3)) % 5 === 0 ? 'joy' : 'happy', b.x, b.y + (fly ? Math.sin(t * 22 + b.i) * 4 : Math.sin(t * 2 + b.k) * 1) + G.size * .06, G.size, fly ? .12 * Math.sin(t * 20 + b.i) : 0); });
        const n = v.reduce((s, x, i) => s + x * W8[i], 0);
        if (!o.noSum) { pen.pill(g, `${n} 隻`, W - (G.s ? 48 : 72), G.s ? 26 : 36, C.brand, '#fff', G.s ? 17 : 24); }
        W8.forEach((w, i) => {
          const x = G.x0 + i * (G.sw + G.gap), y = G.y0, on = v[i], tx = x + G.sw / 2;
          g.beginPath(); g.roundRect(x, y, G.sw, G.sh, 18); g.fillStyle = on ? '#FFF1C4' : '#fff'; g.fill(); g.lineWidth = on ? 3.5 : 2; g.strokeStyle = on ? C.yellow : '#D5DAF0'; g.stroke();
          pen.text(g, o.noW ? '開關' : `${w} 隻`, tx, y + G.sh * .19, { align: 'center', size: G.s ? 14 : 18, w: 800, color: on ? '#7A5A00' : C.muted, halo: false });
          const kw = Math.min(58, G.sw * .62), kh = kw * .5, ky = y + G.sh * .36; g.beginPath(); g.roundRect(tx - kw / 2, ky, kw, kh, kh / 2); g.fillStyle = on ? C.brand : '#C5CBDD'; g.fill(); pen.dot(g, tx + (on ? 1 : -1) * (kw / 2 - kh / 2), ky + kh / 2, kh * .38, '#fff');
          pen.text(g, on ? '1' : '0', tx, y + G.sh * .82, { align: 'center', size: G.s ? 17 : 21, w: 800, color: on ? C.brand : '#8790AB', halo: false });
        });
      },
      at(x, y) { return geo ? W8.findIndex((_, i) => { const X = geo.x0 + i * (geo.sw + geo.gap); return x > X && x < X + geo.sw && y > geo.y0 && y < geo.y0 + geo.sh; }) : -1; },
      spot: i => geo ? [geo.x0 + i * (geo.sw + geo.gap) + geo.sw / 2, geo.y0 + geo.sh / 2, geo.sw, geo.sh] : null,
      tap(x, y) { const i = F.at(x, y); if (i < 0) return false; flip(i); return true; },
    };
    return F;
  };

  WL.COURSE.hero = cv => {
    const g = cv.getContext('2d'), v = [0, 1, 0, 1], F = WL.Flock(() => v, i => { v[i] ^= 1; WL.beep(v[i] ? 620 : 420); }); let W = 0, H = 0, raf, last = 0;
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); F.settle(); };
    const ob = new ResizeObserver(fit); ob.observe(cv); fit(); cv.style.cursor = 'pointer'; cv.tabIndex = 0;
    const gone = () => { const n = WL.$('.grab'); if (n) n.classList.add('gone'); };
    cv.onclick = e => { const r = cv.getBoundingClientRect(); if (F.tap(e.clientX - r.left, e.clientY - r.top)) gone(); };
    cv.onkeydown = e => { const i = ['8', '4', '2', '1'].indexOf(e.key); if (i >= 0) { v[i] ^= 1; gone(); } };
    const f = t => { raf = requestAnimationFrame(f); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!W) return; F.update(dt); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; F.draw(g, W, H); };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); ob.disconnect(); };
  };

  WL.labs.bits = () => {
    const K = ['b8', 'b4', 'b2', 'b1'], v = () => K.map(k => +!!lab.p[k]), F = WL.Flock(v, i => { lab.p[K[i]] = v()[i] ^ 1; WL.beep(lab.p[K[i]] ? 620 : 420); });
    const lab = WL.lab({
      note: '每個開關叫來的數量固定。把撥到 1 的開關加起來，就是這串 0 和 1 代表的數字。',
      p: { b8: 0, b4: 0, b2: 0, b1: 0 },
      n: () => v().reduce((s, x, i) => s + x * W8[i], 0), bin: () => v().join(''), put(n) { K.forEach((k, i) => { lab.p[k] = (n >> (3 - i)) & 1; }); },
      controls: [...K.map((k, i) => ({ key: k, type: 'toggle', label: `代表 ${W8[i]} 的開關` })), { key: 'inc', type: 'button', label: '加 1', act: l => { l.put((l.n() + 1) % 16); WL.beep(560); } }, { key: 'zero', type: 'button', label: '全部撥回 0', act: l => l.put(0) }],
      reset() { F.settle(); }, update: dt => F.update(dt),
      draw(g, W, H) { g.save(); g.translate(0, 52); F.draw(g, W, H - 52, { noSum: true, noW: !lab.on('w') }); g.restore(); },
      spot(k) { const r = F.spot(K.indexOf(k)); return r && [r[0], r[1] + 52, r[2], r[3]]; }, hover: (x, y) => F.at(x, y - 52) >= 0, down: (x, y) => F.tap(x, y - 52),
      readouts: () => [['0 和 1 的排列', lab.bin(), C.brand, 'bin'], ['飛來幾隻', lab.n() + ' 隻', '#B23F12', 'n']],
      describe: () => `四個開關是 ${lab.bin()}，電線上有 ${lab.n()} 隻水宮鳥`,
    });
    return lab;
  };
})();
