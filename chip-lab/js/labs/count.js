/*
 * 數到滿就裝籃：從平常的十進位（滿 10）走到二進位（滿 2），再用「每艘船都要坐滿」找出一個數的 0 和 1。
 *   mode：dec 十進位、bin 二進位、boat 搭船
 */
WL.labs.count = () => {
  const { C, pen } = WL, BK = ['b1', 'b2', 'b4', 'b8']; let t = 0, birds = [], place = [], wait = 0, geo = null;
  const base = () => lab.p.mode === 'dec' ? 10 : 2, size = k => base() ** k, places = () => lab.p.mode === 'dec' ? 2 : 4, boat = () => lab.p.mode === 'boat', on = k => !!lab.p[BK[k]];
  const split = n => { place = Array.from({ length: places() + 1 }, () => []); let id = 0; for (let k = places() - 1; k >= 0; k--) { const d = Math.floor(n / size(k)) % base(); for (let i = 0; i < d * size(k); i++) place[k].push(id++); } };
  const build = () => { const n = boat() ? lab.p.need : lab.p.n; birds = Array.from({ length: n }, () => ({ x: null, y: null })); wait = 0; if (boat()) seat(); else split(n); };
  /** 搭船：從大船開始坐，坐不下的留在岸上（place 的最後一格） */
  const seat = () => { place = Array.from({ length: 5 }, () => []); let id = 0; for (let k = 3; k >= 0; k--) if (on(k)) for (let i = 0; i < size(k) && id < birds.length; i++) place[k].push(id++); while (id < birds.length) place[4].push(id++); };
  const full = () => place.some((p, k) => k < places() && p.length >= base() * size(k));
  const dig = k => boat() ? +on(k) : Math.min(base() - 1, Math.floor(place[k].length / size(k)));
  const lab = WL.lab({
    note: '籃子裡的水宮鳥都是真的數出來的。每個格子只能寫一個數字，滿了就裝成一籃，往左邊記 1。',
    p: { mode: 'bin', n: 0, need: 5, b8: 0, b4: 0, b2: 0, b1: 0 }, settled: () => !full() && wait <= 0, full,
    seats: () => BK.reduce((s, k, i) => s + (lab.p[k] ? 2 ** i : 0), 0), sail: () => lab.seats() === lab.p.need,
    text() { let s = ''; for (let k = places() - 1; k >= 0; k--) s += dig(k); return boat() ? s : s.replace(/^0+(?=.)/, ''); },
    controls: [{ key: 'mode', type: 'seg', label: '怎麼數', options: [['dec', '平常：滿 10'], ['bin', '電腦：滿 2'], ['boat', '搭船']] },
      { key: 'add', type: 'button', label: '來一隻', act: l => { if (boat()) return WL.toast('搭船時，請用下面的滑桿改人數'); if (!l.settled()) return; if (l.p.n >= size(places()) - 1 || (base() === 10 && l.p.n >= 19)) return WL.toast('格子不夠用了，先請大家回家吧'); l.p.n++; birds.push({ x: null, y: null }); place[0].push(birds.length - 1); if (full()) wait = .75; WL.beep(560); } },
      { key: 'zero', type: 'button', label: '大家回家', act: l => { l.p.n = 0; BK.forEach(k => { l.p[k] = 0; }); build(); } },
      { key: 'need', type: 'range', label: '要過河的水宮鳥（搭船時用）', min: 1, max: 15, step: 1, unit: '隻' }],
    onParam(k) { if (k.includes('mode')) { lab.p.n = Math.min(lab.p.n, 15); BK.forEach(b => { if (!k.includes(b)) lab.p[b] = 0; }); } build(); }, reset() { build(); },
    update(dt) {
      t += dt; if (boat() && lab.see && lab.see.includes('sol') && !lab.sail()) { BK.forEach((k, i) => { lab.p[k] = (lab.p.need >> i) & 1; }); seat(); }   // 例題做完，船跟著開
      if (wait > 0) { wait -= dt; if (wait <= 0) { const k = place.findIndex((p, i) => p.length >= base() * size(i)); if (k >= 0) { place[k + 1].push(...place[k]); place[k] = []; WL.beep(760); wait = full() ? .8 : .35; } } }
      const f = 1 - Math.exp(-dt * 8); birds.forEach(b => { if (b.tx == null) return; if (b.x == null) { b.x = b.sx; b.y = b.sy; } b.x += (b.tx - b.x) * f; b.y += (b.ty - b.y) * f; });
    },
    draw(g, W, H) {
      const s = W < 520, P = places(), top = s ? 78 : 84, dec = P === 2, cols = dec ? [5, 5] : [1, 2, 2, 4], rows = dec ? 2 : 2, gap = s ? 8 : 20, pad = s ? 4 : 10, tot = cols.reduce((a, b) => a + b, 0);
      const u = Math.min((W - 24 - gap * (P - 1) - pad * 2 * P) / tot, (H - top - (boat() ? (s ? 130 : 210) : 150)) / 2.9, 96), wid = cols.map(c => c * u + pad * 2), all = wid.reduce((a, b) => a + b, 0) + gap * (P - 1), y0 = top + u * .85, bh = rows * u + pad * 2; let x = (W + all) / 2; geo = [];
      const lead = boat() ? P : Math.max(1, ...place.map((p, k) => p.length && k < P ? k + 1 : 0));
      for (let k = 0; k < P; k++) {
        x -= wid[k]; const act = boat() ? on(k) : place[k].length > 0, over = !boat() && place[k].length >= base() * size(k), cap = Math.min(dec ? 10 : size(k), cols[k] * rows); geo.push({ x, y: y0, w: wid[k], h: bh + (s ? 56 : 74) });
        g.beginPath();
        if (boat()) { g.moveTo(x, y0 + bh * .35); g.lineTo(x + wid[k], y0 + bh * .35); g.lineTo(x + wid[k] - Math.min(18, wid[k] * .15), y0 + bh + 8); g.lineTo(x + Math.min(18, wid[k] * .15), y0 + bh + 8); g.closePath(); g.fillStyle = act ? '#FFD9A8' : 'rgba(255,255,255,.6)'; g.fill(); g.setLineDash(act ? [] : [6, 7]); g.strokeStyle = act ? '#B8703A' : '#B4BCD6'; g.lineWidth = 3.5; g.stroke(); g.setLineDash([]); }
        else { g.roundRect(x, y0, wid[k], bh, 16); g.fillStyle = over ? '#FFE7D9' : act ? '#FFF6DD' : 'rgba(255,255,255,.75)'; g.fill(); g.strokeStyle = over ? C.orange : act ? C.yellow : '#D5DAF0'; g.lineWidth = over ? 4 : 3; g.stroke(); }
        const cell = i => { const c = cols[k], r = Math.ceil(cap / c), row = Math.floor(i / c); return [x + pad + (i % c + .5) * u, y0 + pad + (rows - r + row + 1) * u - u * .06]; };
        if (!boat()) for (let i = 0; i < cap; i++) { const [cx, cy] = cell(i); g.beginPath(); g.ellipse(cx, cy - u * .06, u * .27, u * .07, 0, 0, 7); g.fillStyle = 'rgba(90,100,128,.13)'; g.fill(); }
        // 滿了還沒裝籃的時候，多出來的那一籃先擠在上面。十進位左邊一格最多畫一箱
        place[k].forEach((id, i) => { const j = i % cap, up = Math.floor(i / cap), [cx, cy] = cell(j), b = birds[id]; b.tx = cx + up * u * .1; b.ty = cy - up * u * (dec ? 0 : Math.ceil(cap / cols[k]) * .82); b.m = over ? 'wow' : 'happy'; b.sx = W + 50; b.sy = y0 + bh * .3; });
        const show = k < lead, dy = y0 + bh + (s ? 34 : 44), full1 = lab.on('cap') || boat(); g.beginPath(); g.roundRect(x + wid[k] / 2 - (s ? 17 : 24), dy - (s ? 19 : 26), s ? 34 : 48, s ? 38 : 52, 11); g.fillStyle = show ? (dig(k) ? C.brand : '#fff') : 'rgba(255,255,255,.4)'; g.fill(); g.strokeStyle = show ? C.brand : '#D5DAF0'; g.lineWidth = 2.5; g.stroke();
        if (show) pen.text(g, over ? '？' : dig(k) + '', x + wid[k] / 2, dy + 1, { align: 'center', size: s ? 23 : 32, w: 800, color: over ? '#B23F12' : dig(k) ? '#fff' : C.brand, halo: false });
        if (full1) pen.text(g, boat() ? `${size(k)} 人船` : `一籃 ${size(k)} 隻`, x + wid[k] / 2, dy + (s ? 32 : 44), { align: 'center', size: s ? 12 : 16, w: 700, color: C.muted });
        x -= gap;
      }
      if (boat()) { const shore = place[4], ny = H - (s ? 14 : 18), q = Math.min(u * .8, (W - 40) / 15, 58); g.fillStyle = '#E4DCC6'; g.beginPath(); g.roundRect(12, ny - 10, W - 24, 24, 10); g.fill(); shore.forEach((id, i) => { const b = birds[id]; b.tx = W / 2 + (i - (shore.length - 1) / 2) * q; b.ty = ny; b.m = 'think'; b.sx = b.tx; b.sy = ny; b.z = q; }); }
      birds.forEach((b, i) => { if (b.x == null) { b.x = b.sx; b.y = b.sy; if (i < birds.length - 1 || boat() || !b.tx) { b.x = b.tx; b.y = b.ty; } } const mv = Math.hypot(b.tx - b.x, b.ty - b.y) > 8; WL.drawBird(g, mv ? 'wow' : boat() && lab.sail() ? 'joy' : b.m, b.x, b.y - (mv ? Math.abs(Math.sin(t * 14 + i)) * 7 : 0), b.m === 'think' && boat() ? b.z * 1.05 : u * 1.02); });
      const short = boat() && place[4].length === 0 && !lab.sail(); if (short) pen.pill(g, '有船沒坐滿，不能開', W / 2, 74, C.orange, C.ink, s ? 14 : 17); else if (boat() && lab.sail()) pen.pill(g, '剛好坐滿，開船！', W / 2, 74, '#1E9E6A', '#fff', s ? 14 : 17); else if (!boat() && full()) pen.pill(g, dec ? '滿 10 了，裝成一箱！' : '滿 2 了，裝成一籃！', W / 2, 74, C.orange, C.ink, s ? 14 : 17);
    },
    spot(k) { const r = geo && geo[BK.indexOf(k)]; return r && [r.x + r.w / 2, r.y + r.h / 2, r.w, r.h]; },
    at: (x, y) => boat() && geo ? geo.findIndex(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) : -1, hover: (x, y) => lab.at(x, y) >= 0,
    down(x, y) { const k = lab.at(x, y); if (k < 0) return false; lab.p[BK[k]] = +!on(k); WL.beep(lab.p[BK[k]] ? 620 : 420); seat(); return true; },
    readouts: () => [boat() ? ['要過河', lab.p.need + ' 隻', '#B23F12'] : ['現在有', lab.p.n + ' 隻', '#B23F12'], ...(boat() ? [['船上座位', lab.seats() + ' 個', C.muted]] : []), ['寫成', lab.settled() ? lab.text() : '裝籃中', C.brand, 'w']],
    describe: () => boat() ? `${lab.p.need} 隻水宮鳥要過河，選了 ${lab.seats()} 個座位` : `有 ${lab.p.n} 隻水宮鳥，寫成 ${lab.text()}`,
  });
  return lab;
};
