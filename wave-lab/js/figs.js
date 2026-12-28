/*
 * figs.js：每一題自己的情境圖。例題的鍵是「關卡.ex」，題庫題是「關卡.0、關卡.1…」（照 lessons.js 的 bank 順序）。
 * 圖只畫題目給的情況；ans() 裡的東西要答完才會出現，at(n) 是例題做完第 n 行才出現。畫布一律 600 × 420，字不小於 21，手機才看得清楚。
 */
(function () {
  const K = { brand: '#5547DC', or: '#FF793F', red: '#B23F12', blue: '#395FE9', navy: '#1F3AA8', ink: '#20253C', mut: '#5B6685', yel: '#FFC83D', grn: '#157A50', line: '#C6CEE6', soft: '#E4E1FF' };
  const f = n => +(+n).toFixed(1);
  const H = {
    K,
    T: (x, y, s, o) => { o = o || {}; return `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 23}" font-weight="${o.w || 700}" fill="${o.c || K.ink}"${o.halo === false ? '' : ' class="hl"'}>${s}</text>`; },
    L: (x1, y1, x2, y2, c, w, d) => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${c || K.mut}" stroke-width="${w || 3}" fill="none"${d ? ` stroke-dasharray="${d}"` : ''}/>`,
    P: (d, c, w, fill, da) => `<path d="${d}" stroke="${c || 'none'}" stroke-width="${w || 3}" fill="${fill || 'none'}"${da ? ` stroke-dasharray="${da}"` : ''}/>`,
    C: (x, y, r, fill, c, w) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"${c ? ` stroke="${c}" stroke-width="${w || 3}"` : ''}/>`,
    R: (x, y, w, h, fill, c, r, sw) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r == null ? 8 : r}" fill="${fill}"${c ? ` stroke="${c}" stroke-width="${sw || 3}"` : ''}/>`,
    A: (x1, y1, x2, y2, c, w) => { w = w || 7; const l = Math.hypot(x2 - x1, y2 - y1), h = Math.min(l * .7, 8 + w * 1.7), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return `<path transform="translate(${f(x1)} ${f(y1)}) rotate(${f(a)})" d="M0 ${-w / 2}H${f(l - h)}V${f(-h * .6)}L${f(l)} 0L${f(l - h)} ${f(h * .6)}V${w / 2}H0Z" fill="${c || K.red}"/>`; },
    B: (m, x, y, s) => WL.bird(m, `x="${f(x - s / 2)}" y="${f(y - s)}" width="${s}" height="${s}"`),       // (x, y) 是腳底中央
    ball: (x, y, r, t, c, d) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c || K.or}" stroke="${d || '#A84A1C'}" stroke-width="3"/>` + (t ? `<text x="${x}" y="${y + r * .32}" text-anchor="middle" font-size="${f(Math.min(r * 1.05, 30))}" font-weight="800" fill="#fff">${t}</text>` : ''),
    dim: (x1, y1, x2, y2, t, c, o) => { o = o || {}; c = c || K.blue; const v = Math.abs(y2 - y1) > Math.abs(x2 - x1), e = v ? [9, 0] : [0, 9]; return H.L(x1, y1, x2, y2, c, 3) + [[x1, y1], [x2, y2]].map(p => H.L(p[0] - e[0], p[1] - e[1], p[0] + e[0], p[1] + e[1], c, 3)).join('') + H.T((x1 + x2) / 2 + (v ? (o.d || 14) : 0), (y1 + y2) / 2 + (v ? 8 : (o.d || -14)), t, { c, a: v ? (o.d < 0 ? 'end' : 'start') : 'middle', s: o.s }); },
    pill: (x, y, t, c, tc, s) => { s = s || 22; const w = [...t].reduce((a, q) => a + (q.charCodeAt(0) > 255 ? 1 : .6), 0) * s + 28; return H.R(x - w / 2, y - s * .95, w, s * 1.9, c || K.ink, null, s) + `<text x="${f(x)}" y="${f(y + s * .36)}" text-anchor="middle" font-size="${s}" font-weight="800" fill="${tc || '#fff'}">${t}</text>`; },
    q: (x, y, s) => H.C(x, y, s || 22, K.yel, '#fff', 4) + `<text x="${x}" y="${f(y + (s || 22) * .38)}" text-anchor="middle" font-size="${f((s || 22) * 1.15)}" font-weight="800" fill="${K.ink}">?</text>`,
    ans: (...s) => `<g class="ans">${s.join('')}</g>`, pre: (...s) => `<g class="pre">${s.join('')}</g>`, at: (n, ...s) => `<g class="at" data-n="${n}">${s.join('')}</g>`,
    g: (x, y, k, ...s) => `<g transform="translate(${x} ${y}) scale(${k})">${s.join('')}</g>`, rot: (a, x, y, ...s) => `<g transform="rotate(${a} ${x} ${y})">${s.join('')}</g>`,
    N: (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join(''),
    sin: (x0, x1, y, A, lam, c, w, ph, da) => { let d = ''; for (let x = x0; x <= x1 + .01; x += 3) d += (d ? 'L' : 'M') + f(x) + ' ' + f(y - A * Math.sin((x - x0) / lam * 6.28319 + (ph || 0))); return H.P(d, c || K.brand, w || 5, null, da); },
    arc: (x, y, r, a0, a1, c, w) => { const p = a => f(x + r * Math.cos(a * Math.PI / 180)) + ' ' + f(y + r * Math.sin(a * Math.PI / 180)); return H.P(`M${p(a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p(a1)}`, c || K.or, w || 4); },
    spring: (x, y0, y1, c, w, n) => { n = n || 9; let d = `M${x} ${y0}`; for (let i = 1; i < n * 2; i++) d += `L${x + (i % 2 ? 18 : -18)} ${f(y0 + 8 + (y1 - y0 - 16) * i / (n * 2))}`; return H.P(d + `L${x} ${y1 - 8}V${y1}`, c || K.brand, w || 5); },
    nucleus: (x, y, r, n, s) => H.N(n, i => { const a = i * 2.4, q = r * Math.sqrt((i + .4) / n); return H.C(x + q * Math.cos(a), y + q * Math.sin(a), s || 10, i % 2 ? '#9AA6C6' : K.or, '#fff', 2); }),
    box: (x, y, w, h, t, s) => H.R(x, y, w, h, '#F9A36E', '#A84A1C', 7) + (t ? `<text x="${x + w / 2}" y="${y + h / 2 + (s || 22) * .36}" text-anchor="middle" font-size="${s || 22}" font-weight="800" fill="#5E2508">${t}</text>` : ''),
    therm: (x, y, h, k, c) => H.R(x - 9, y, 18, h, '#fff', '#7E88A8', 9) + H.L(x, y + h, x, y + h - k * (h - 18), c || '#E5412F', 8) + H.C(x, y + h + 6, 15, c || '#E5412F', '#7E88A8', 3),
    flame: (x, y, k) => H.g(x, y, k || 1, H.P('M0 0C-26 -4 -24 -30 -8 -44C-8 -32 2 -34 2 -56C24 -36 28 -4 0 0Z', '#D9480F', 3, '#FF9A3D'), H.P('M1 -4C-10 -8 -8 -20 2 -30C10 -20 12 -6 1 -4Z', null, 0, '#FFE08A')),
    star: (x, y, r, c) => H.C(x, y, r * 1.45, c, null).replace('/>', ' opacity=".25"/>') + H.C(x, y, r, c),
    svg: (s, dark) => `<svg viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"${dark ? ' class="dk"' : ''}>${s}</svg>`,
    sky: () => `<rect x="-400" y="-400" width="1400" height="1220" fill="#171B3A"/>` + H.N(46, i => H.C((i * 7919) % 997 * .6, (i * 10473) % 991 * .42, i % 7 ? 1.4 : 2.4, '#fff')).replace(/\/>/g, ' opacity=".5"/>'),
  };
  WL.figKit = H; WL.figs = WL.figs || {};
  /** 把圖放上舞台；沒有圖的題目就維持實驗台 */
  WL.figOn = (stage, key) => {
    WL.figOff(stage); const F = WL.figs[key]; if (!F) return false; const s = typeof F === 'function' ? F() : F;
    stage.classList.add('figured'); stage.appendChild(WL.node(`<div class="fig${/class="dk"/.test(s) ? ' dark' : ''}">${s}</div>`)); WL.figStep(0); return true;
  };
  WL.figOff = stage => { stage.classList.remove('figured'); const n = stage.querySelector('.fig'); if (n) n.remove(); };
  WL.figStep = n => { document.querySelectorAll('.fig .at').forEach(g => g.classList.toggle('on', +g.dataset.n <= n)); document.querySelectorAll('.fig .p1,.fig .p2').forEach(g => { g.style.display = n >= (g.classList.contains('p1') ? 1 : 2) ? 'none' : ''; }); };
  WL.figDone = v => { const n = document.querySelector('.fig'); if (n) { n.classList.toggle('done', v !== false); if (v !== false) WL.figStep(99); } };
})();
