/*
 * 物質波。電子一顆一顆通過雙狹縫，打在屏幕上的點慢慢排出條紋。
 * 模型：λ = h/(mv)，條紋間距和 λ 成正比；每個電子的落點依 cos² 機率分布抽樣。速率為相對值。
 */
WL.labs.matter = () => {
  const { C, pen, clamp } = WL; let t = 0, D = [], acc = 0, fly = [], seed = 7;
  const FR = { 1: '最長（1 倍速時）', 2: '1/2', 3: '1/3', 4: '1/4' }, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lab = WL.lab({
    note: '電子的速率用相對值表示，條紋間距也放大了很多。每一個亮點就是一顆電子。',
    p: { v: 2, rate: 'one', what: 'e', big: false },
    controls: [
      { key: 'v', type: 'range', label: '電子的速率', min: 1, max: 4, step: 1, unit: '倍', color: C.orange },
      { key: 'one', type: 'button', label: '發射 1 顆電子', act: l => l.shoot(1) },
      { key: 'ten', type: 'button', label: '發射 50 顆', act: l => l.shoot(50) },
      { key: 'many', type: 'button', label: '發射 1000 顆', act: l => l.shoot(1000) },
      { key: 'clear', type: 'button', label: '清空屏幕', act: l => { D = []; fly = []; acc = 0; } },
      { key: 'what', type: 'seg', label: '射什麼', options: [['e', '電子'], ['ball', '棒球']], teach: true },
    ],
    n: () => D.length, gap: () => .56 / lab.p.v, shoot(k) { acc += k; }, fill(k) { D = Array.from({ length: k }, () => lab.hit()); },
    hit() { for (;;) { const y = rnd() * 2 - 1; const env = Math.exp(-y * y * 2.4), p = lab.p.what === 'ball' ? (Math.abs(Math.abs(y) - .3) < .07 ? 1 : 0) : env * Math.cos(Math.PI * y / lab.gap()) ** 2; if (rnd() < p) return [y, rnd()]; } },
    reset() { D = []; fly = []; acc = 0; seed = 1 + Math.floor(Math.random() * 2e9); }, onParam() { D = []; fly = []; acc = 0; },
    update(dt) { t += dt; if (acc > 0) { const k = acc > 60 ? Math.ceil(dt * 420) : acc > 3 ? (Math.random() < Math.min(1, dt * 36) ? 1 : 0) : 1; for (let i = 0; i < k && acc > 0; i++) { acc--; const h = lab.hit(); fly.push({ t: -i * .01, h }); } } fly.forEach(q => { q.t += dt; }); fly = fly.filter(q => { if (q.t > .55) { D.push(q.h); return false; } return true; }); if (D.length > 4000) D = D.slice(-4000); },
    draw(g, W, H) {
      const s = W < 520, cy = H * .55, hh = Math.min(H * .36, 210), xs = W * .07, xg = W * (s ? .3 : .32), xw = W * (s ? .58 : .58), ww = W * (s ? .36 : .34);
      g.fillStyle = '#7E88A8'; g.beginPath(); g.roundRect(xs - 12, cy - 16, 40, 32, 7); g.fill(); pen.text(g, lab.p.what === 'e' ? '電子槍' : '發球機', xs + 8, cy + 34, { align: 'center', size: 13, w: 700 });
      g.fillStyle = C.ink; const a = hh * .13, b = hh * .22; g.fillRect(xg - 5, cy - hh, 10, hh - b); g.fillRect(xg - 5, cy - a, 10, a * 2); g.fillRect(xg - 5, cy + b, 10, hh - b); pen.text(g, '雙狹縫', xg, cy + hh + 18, { align: 'center', size: 13, w: 700, color: C.muted });
      g.fillStyle = '#12152A'; g.beginPath(); g.roundRect(xw, cy - hh, ww, hh * 2, 10); g.fill(); pen.text(g, '屏幕', xw + ww / 2, cy + hh + 18, { align: 'center', size: 13, w: 700, color: C.muted });
      const big = lab.p.what === 'ball'; g.fillStyle = big ? '#fff' : '#7FE3B8'; D.forEach(d => { const x = xw + 10 + d[1] * (ww - 20), y = cy + d[0] * (hh - 8); if (big) pen.dot(g, x, y, 5, '#fff'); else g.fillRect(x - 1.7, y - 1.7, 3.4, 3.4); }); if (D.length && D.length < 12 && !big) D.forEach(d => pen.dot(g, xw + 10 + d[1] * (ww - 20), cy + d[0] * (hh - 8), 6, '#7FE3B8'));
      fly.slice(0, 40).forEach(q => { if (q.t < 0) return; const k = q.t / .55, up = q.h[1] > .5 ? -1 : 1, ys = cy + up * (a + b) / 2; const x = k < .5 ? xs + 30 + (xg - xs - 30) * k * 2 : xg + (xw - xg) * (k - .5) * 2, y = k < .5 ? cy + (ys - cy) * k * 2 : ys + (cy + q.h[0] * (hh - 8) - ys) * (k - .5) * 2; if (big || k < .5 || lab.p.big) pen.dot(g, x, y, big ? 9 : 5, big ? '#fff' : C.blue, big ? '#C43D3D' : '#fff'); });
      if (lab.on('wave') && (acc || fly.length) && !big) for (let r = (t * 90) % 18; r < xw - xg; r += 18) [-1, 1].forEach(d => { g.beginPath(); g.arc(xg, cy + d * (a + b) / 2, r, -1.1, 1.1); g.strokeStyle = 'rgba(85,71,220,.22)'; g.lineWidth = 2; g.stroke(); });
      if (lab.on('gap') && D.length > 300 && !big) { const d = lab.gap() * (hh - 8), x = xw - 12; pen.dim(g, x, cy, x, cy - d, '間距', C.orange, { side: -10 }); }
      if (lab.on('cnt')) pen.pill(g, `打到 ${D.length} 顆`, W < 520 ? 52 : W / 2, W < 520 ? 88 : 92, C.ink, '#fff', 15);
    },
    readouts: () => [['電子的速率', lab.p.v + ' 倍', '#C2491A', 'vR'], ['物質波的波長', FR[lab.p.v], C.brand, 'lR'], ['條紋間距', FR[lab.p.v], C.blue, 'gR']],
    describe: () => `屏幕上有 ${D.length} 個點。`,
  });
  return lab;
};
