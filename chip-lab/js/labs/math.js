/*
 * 第 13、14 關：加法器與收銀機。全加器的內部接線在 scenes.js 的 faInside。
 */
(function () {
  const { C, kit, GOODS } = WL, { CC, cw, cdot, ctext, gateSym } = kit, { sw, lamp, chipBox, flipper } = WL.chipKit;

  WL.labs.adder = () => {
    let el; const f = () => { const a = +!!lab.p.a, b = +!!lab.p.b, c = lab.p.full ? +!!lab.p.c : 0, s1 = a ^ b, g1 = a & b, g2 = s1 & c; return { a, b, c, s1, g1, g2, s: s1 ^ c, co: g1 | g2 }; };
    const lab = WL.dlab({
      note: '左邊的燈代表 2，右邊的燈代表 1。兩盞燈合起來，就是加出來的答案。', hasView: true, p: { a: 0, b: 0, c: 0, full: true, view: 'gate' }, f, sum: () => { const q = f(); return q.a + q.b + q.c; },
      controls: [{ key: 'full', type: 'seg', label: '哪一種加法器', options: [[false, '只加兩個數'], [true, '再加上進位']] }, { key: 'a', type: 'toggle', label: '第一個數 A' }, { key: 'b', type: 'toggle', label: '第二個數 B' }, { key: 'c', type: 'toggle', label: '右邊送來的進位（要選再加上進位）' }],
      mount(n) { el = n; flipper(lab)(n); },
      render() {
        const q = f(), A = CC.a, B = CC.b, tr = lab.p.view === 'tr' && lab.on('tr') ? 'tr' : 'gate'; let s;
        if (lab.p.full) s = `<g transform="translate(66,86)">${WL.faInside(q, tr)}</g>` + cw('M60,48 V72 H90 V86', q.a, A) + cw('M130,48 V72 H112 V86', q.b, B) + sw('a', 60, 30, q.a, A, 'A') + sw('b', 130, 30, q.b, B, 'B') + cw('M536,441 H556', q.c, CC.c) + sw('c', 572, 402, q.c, CC.c, 'C') + cw('M572,424 V441 H556', q.c, CC.c) + cw(`M506,86 V60`, q.s) + lamp(506, 42, q.s, '代表 1', 30) + cw('M66,441 H40 V400', q.co, CC.c) + lamp(40, 382, q.co, '') + ctext(16, 346, '代表 2', 15, '#ffe066', 'start');
        else s = cw('M80,150 H292', q.a, A) + cw('M150,150 V300 H292', q.a, A) + cdot(150, 150, q.a, A) + cw('M80,330 H200 V190 H292', q.b, B) + cw('M200,330 H292', q.b, B) + cdot(200, 330, q.b, B) + cw('M386,170 H476', q.s) + cw('M380,315 H476', q.co) + gateSym('XOR', 332, 170, q.s, 1.3) + gateSym('AND', 332, 315, q.co, 1.3) + sw('a', 53, 150, q.a, A, 'A') + sw('b', 53, 330, q.b, B, 'B') + lamp(492, 170, q.s, '代表 1') + lamp(492, 315, q.co, '代表 2') + ctext(300, 62, `${q.a} + ${q.b} = ${q.co}${q.s}`, 34, '#fff');
        el.innerHTML = `<svg viewBox="0 0 620 480">${chipBox(620, 480, s)}</svg>`;
      },
      cap() { const q = f(); return { t: `${q.a} + ${q.b}${lab.p.full ? ` + 進位 ${q.c}` : ''} = ${lab.sum()}，寫成二進位是 ${q.co}${q.s}。` }; },
      readouts: () => { const q = f(); return [['代表 2 的燈', q.co + '', '#A61E69', 'co'], ['代表 1 的燈', q.s + '', '#147A50', 's'], ['一共是', lab.sum() + '', C.brand, 'sum']]; }, describe: () => `加法器，答案是 ${lab.sum()}`,
    });
    return lab;
  };

  WL.labs.shop = () => {
    let el, step = 4, acc = 0, busy = false;
    const price = k => lab.p[k] >= 0 ? GOODS[lab.p[k]].p : 0;
    const bits = i => { const A = price('g1'), B = price('g2'); let c = 0, r; for (let k = 0; k <= i; k++) { const a = (A >> k) & 1, b = (B >> k) & 1, ci = step >= k ? c : 0, s1 = a ^ b, g1 = a & b, g2 = s1 & ci; r = { a, b, c: ci, s1, g1, g2, s: s1 ^ ci, co: g1 | g2 }; c = r.co; } return r; };
    const lab = WL.dlab({
      note: '每一格是一個全加器，由右往左算，把進位交給左邊那一格。點一格可以打開來看。', hasView: true, anim: true, p: { g1: -1, g2: -1, sel: -1, cut: false, view: 'gate' }, done: () => step >= 4 && !busy, step: () => step, busy: () => busy, price,
      total() { let t = 0; for (let i = 0; i < Math.min(step, 4); i++) t += bits(i).s << i; if (step >= 4 && !lab.p.cut) t += bits(3).co << 4; return t; }, real: () => price('g1') + price('g2'),
      controls: [{ key: 'go', type: 'button', label: '一格一格慢慢算', act: l => { if (price('g1') || price('g2')) { step = 0; acc = 0; busy = true; l.ran = true; } else WL.toast('先拿兩樣東西'); } }, { key: 'cut', type: 'toggle', label: '剪斷通往 16 的進位線' }, { key: 'clr', type: 'button', label: '清空', act: l => { l.p.g1 = l.p.g2 = -1; step = 4; busy = false; } }],
      reset() { step = 4; busy = false; lab.ran = false; },
      mount(n) {
        n.innerHTML = `<div class="goods">${GOODS.map((g, i) => `<button type="button" data-g="${i}"><svg viewBox="-46 -42 92 78" aria-hidden="true">${g.d}</svg><b>${g.n}</b><span>${g.p} 元</span></button>`).join('')}</div><div class="mach"></div>`; el = n.lastChild;
        n.firstChild.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const i = +b.dataset.g, p = lab.p; if (p.g1 < 0) p.g1 = i; else if (p.g2 < 0) p.g2 = i; else { p.g1 = p.g2; p.g2 = i; } step = 4; busy = false; WL.beep(520 + i * 60); lab.S.changed(); };
        WL.tap(el, '[data-b],[data-cut],[data-d]', e => { const d = e.dataset; if (d.b) lab.p.sel = lab.p.sel === +d.b ? -1 : +d.b; else if (d.d) { lab.p[d.d] = -1; step = 4; busy = false; } else lab.p.cut = !lab.p.cut; lab.S.changed(); });
      },
      update(dt) { if (!busy) return; acc += dt; if (acc > .9) { acc = 0; const co = bits(step).co; step++; WL.beep(co ? 760 : 520); if (step >= 4) busy = false; lab.S.changed(); } },
      render() {
        const sel = lab.p.sel, T = lab.total(), co4 = step >= 4 && !lab.p.cut ? bits(3).co : 0, cutOn = lab.p.cut, wrong = lab.done() && T !== lab.real(); el.parentElement.querySelectorAll('.goods button').forEach((b, i) => b.classList.toggle('on', lab.p.g1 === i || lab.p.g2 === i));
        const y0 = 128, H = sel < 0 ? 306 : 376, open = 470, small = sel < 0 ? 172 : 78; let x = 792, s = '';
        [['g1', CC.a, 100], ['g2', CC.b, 112]].forEach(([k, col, y], i) => { s += `<path d="M60,${y} H784" stroke="${price(k) ? col : '#4b6075'}" stroke-width="5" stroke-linecap="round"/>`; });
        for (let i = 0; i < 4; i++) {
          const q = bits(i), on = sel === i, w = on ? open : small, ok = step > i, act = busy && step === i, sx = on ? 440 : w - 16; x -= w;
          s += cw(`M${x + sx},${y0} V72`, ok && q.s) + `<circle cx="${x + sx}" cy="54" r="20" fill="${ok && q.s ? '#ffd43b' : '#5c6b77'}" stroke="${ok && q.s ? '#fff' : '#3f4b55'}" stroke-width="3"/>${ctext(x + sx, 61, ok ? q.s : 0, 20, ok && q.s ? '#1c1000' : '#eef4f7')}${ctext(x + sx, 26, 1 << i, 20, '#C9C2F7')}` + cdot(x + 24, 100, q.a, CC.a) + cdot(x + 46, 112, q.b, CC.b) + cw(`M${x + 24},100 V${y0}`, q.a, CC.a) + cw(`M${x + 46},112 V${y0}`, q.b, CC.b)
            + `<g data-b="${i}" tabindex="0" role="button" aria-expanded="${on}" aria-label="打開代表 ${1 << i} 的加法器"><rect x="${x}" y="${y0}" width="${w}" height="${H}" rx="14" fill="${act ? '#1d3a5a' : '#10253a'}" stroke="${act ? '#FFC83D' : on ? CC.o : '#5f7e97'}" stroke-width="4"/>`;
          if (on) s += `<g transform="translate(${x},${y0 - 2})">${WL.faInside(q, lab.p.view)}</g>`;
          else { const m = x + w / 2, B = sel < 0 ? 1 : .8, t = (dy, v, z, c) => ctext(m, y0 + dy, v, z * B, c); s += t(54, `代表 ${1 << i}`, 24, '#fff') + t(108, q.a, 34, CC.a) + t(150, q.b, 34, CC.b) + t(192, q.c, 34, CC.c) + `<path d="M${m - 32},${y0 + 206} h64" stroke="#b7cbdb" stroke-width="3"/>` + t(248, ok ? `${q.co}${q.s}` : '？', 38, '#6ef0a5') + (sel < 0 ? t(294, '點我打開', 19, '#fde68a') : ''); }
          s += '</g>'; const yc = y0 + H - 23, ca = ok && q.co;
          if (i < 3) { s += cw(`M${x},${yc} H${x - 9}`, ca, CC.c); x -= 9; } else if (cutOn) s += cw(`M${x},${yc} H${x - 6}`, ca, CC.c) + cw(`M30,${yc - 62} V76`, 0); else s += cw(`M${x},${yc} H30 V76`, ca, CC.c);
        }
        s += `<g data-cut="1" tabindex="0" role="button" aria-label="${cutOn ? '接回' : '剪斷'}通往 16 的進位線"><circle cx="30" cy="${y0 + H - 54}" r="22" fill="${cutOn ? '#FFC83D' : '#fff'}" stroke="${CC.c}" stroke-width="3"/>${ctext(30, y0 + H - 47, cutOn ? '接回' : '✂', cutOn ? 16 : 24, '#1c1000')}</g>` + `<circle cx="30" cy="54" r="20" fill="${co4 ? '#ffd43b' : '#5c6b77'}" stroke="${co4 ? '#fff' : '#3f4b55'}" stroke-width="3"/>${ctext(30, 61, co4, 20, co4 ? '#1c1000' : '#eef4f7')}${ctext(30, 26, 16, 20, '#C9C2F7')}`;
        el.innerHTML = `<svg viewBox="-6 0 810 ${y0 + H + 12}"><rect x="-4" y="2" width="806" height="${y0 + H + 8}" rx="24" fill="#2B2562"/>${s}</svg>`; lab.wrong = wrong;
      },
      cap() { if (lab.p.g1 < 0) return { t: '先從上面拿兩樣東西。' }; if (lab.p.g2 < 0) return { t: `${GOODS[lab.p.g1].n} ${price('g1')} 元。再拿一樣。` }; if (busy) return { t: `正在算代表 ${1 << step} 的那一格……` }; const T = lab.total(), R = lab.real(); return T === R ? { t: `${price('g1')} + ${price('g2')} = ${T} 元，算對了。` } : { bad: 1, t: `${price('g1')} + ${price('g2')} 應該是 ${R} 元，機器卻顯示 ${T} 元！` }; },
      readouts: () => [['第一樣', price('g1') + ' 元', '#9A6200', 'io'], ['第二樣', price('g2') + ' 元', '#0B6FA8', 'io'], ['機器顯示', lab.done() ? lab.total() + ' 元' : '計算中', lab.done() && lab.total() !== lab.real() ? '#B23F12' : C.brand, 'io']], describe: () => `收銀機顯示 ${lab.total()} 元`,
    });
    return lab;
  };
})();
