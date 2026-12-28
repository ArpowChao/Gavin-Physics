/*
 * 電晶體、NAND 積木、七種邏輯閘。電路畫在打開的晶片裡，開關可以直接點。
 */
(function () {
  const { C, G, kit } = WL, { CC, cw, cdot, ctext, cgnd, cres, cresH, gateSym, npn, nandCell } = kit;
  const sw = (k, x, y, v, col, t) => `<g data-k="${k}" tabindex="0" role="button" aria-pressed="${!!v}" aria-label="開關 ${t}"><rect x="${x - 27}" y="${y - 21}" width="54" height="42" rx="11" fill="${v ? col : '#16314a'}" stroke="${col}" stroke-width="3"/>${ctext(x - 9, y + 7, t, 19, v ? '#1c1000' : '#fff')}${ctext(x + 13, y + 7, v, 19, v ? '#1c1000' : '#fff')}</g>`;
  const lamp = (x, y, on, t, side) => `<circle cx="${x}" cy="${y}" r="24" fill="#ffe066" opacity="${on ? .35 : 0}"/><circle cx="${x}" cy="${y}" r="14" fill="${on ? '#ffd43b' : '#152a3d'}" stroke="${on ? '#fff3bf' : '#7b8fa3'}" stroke-width="3"/>${t ? ctext(x + (side ? side : 0), y + (side ? 6 : 42), t, 15, on ? '#ffe066' : '#b7cbdb', side ? (side < 0 ? 'end' : 'start') : 'middle') : ''}`;
  const chipBox = (w, h, s) => `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="22" fill="#0b1928" stroke="#A9A1F2" stroke-width="5"/>${s}`;
  const flipper = lab => n => { WL.tap(n, '[data-k]', e => { const k = e.dataset.k; lab.p[k] = +!!lab.p[k] ^ 1; WL.beep(lab.p[k] ? 620 : 420); lab.S.changed(); }); };
  WL.chipKit = { sw, lamp, chipBox, flipper };

  // ───────── 電晶體 ─────────
  WL.labs.npn = () => {
    let el; const M = { loop: a => a, one: (a, b) => a, ser: (a, b) => a & b, par: (a, b) => a | b, inv: a => a ^ 1, water: a => a, real: a => a };
    const lab = WL.dlab({
      note: '這是課堂用的 NPN 電晶體（S8050）。只畫出打開和關上，沒有畫真實的電壓和電流大小。水管是幫助想像的比喻，電晶體裡沒有真的門。', p: { mode: 'one', a: 0, b: 0 }, lit: () => M[lab.p.mode](+!!lab.p.a, +!!lab.p.b),
      controls: [{ key: 'mode', type: 'seg', label: '接法', options: [['loop', '只有開關'], ['water', '用水來想'], ['real', '真的零件'], ['one', '一顆'], ['ser', '前後排隊'], ['par', '左右並排'], ['inv', '接在燈旁邊']] }, { key: 'a', type: 'toggle', label: '開關 A' }, { key: 'b', type: 'toggle', label: '開關 B' }],
      mount(n) { el = n; flipper(lab)(n); },
      render() {
        const m = lab.p.mode, a = +!!lab.p.a, b = +!!lab.p.b, o = lab.lit(), two = m === 'ser' || m === 'par'; let s = '';
        const v5 = (x, y) => ctext(x, y, '+5V', 17, '#fca5a5'), pins = (x, y) => lab.on('pin') ? ctext(x - 27, y - 9, 'B', 17, '#fde68a') + ctext(x + 21, y - 21, 'C', 17, '#fde68a') + ctext(x + 21, y + 32, 'E', 17, '#fde68a') : '';
        const base = (y, x, v, col) => cw(`M80,${y} H${x - 19}`, v, col) + cresH(104, y);
        if (m === 'loop') s = v5(250, 34) + cw('M250,42 V84', a) + cw('M250,126 V156', a) + lamp(250, 170, a) + cw('M250,184 V236', a) + cgnd(250, 238) + (lab.on('ends') ? ctext(280, 34, '電的起點', 16, '#cbe2f0', 'start') + ctext(280, 248, '終點，叫「接地」', 16, '#cbe2f0', 'start') : '') + sw('a', 250, 105, a, CC.a, 'A');
        if (m === 'one') s = v5(300, 34) + cw('M300,42 V74', o) + cw('M300,102 V161', o) + lamp(300, 88, o) + base(180, 292, a, CC.a) + npn(292, 180, a) + pins(292, 180) + cw('M300,199 V238', o) + cgnd(300, 240);
        if (m === 'ser') s = v5(300, 34) + cw('M300,42 V56', o) + cw('M300,84 V111', o) + lamp(300, 70, o) + base(130, 292, a, CC.a) + npn(292, 130, a) + cw('M300,149 V186', o) + base(205, 292, b, CC.b) + npn(292, 205, b) + cw('M300,224 V246', o) + cgnd(300, 248);
        if (m === 'par') s = v5(300, 34) + cw('M300,42 V56', o) + cw('M300,84 V102', o) + lamp(300, 70, o) + cw('M300,102 H238 V131', a) + cw('M300,102 H362 V131', b) + base(150, 230, a, CC.a) + npn(230, 150, a) + cw('M80,218 H300 V150 H335', b, CC.b) + cresH(104, 218) + npn(354, 150, b) + cw('M238,169 V240 H300', a) + cw('M362,169 V240 H300', b) + cw('M300,240 V246', o) + cgnd(300, 248);
        if (m === 'inv') s = v5(260, 34) + cw('M260,42 V52', 1) + cres(260, 52, 82) + cw('M260,82 V98', 1) + cw('M260,98 V151', a) + cw('M260,98 H372 V130', o) + cdot(260, 98, 1) + lamp(372, 144, o) + cw('M372,158 V238', o) + cgnd(372, 240) + base(170, 252, a, CC.a) + npn(252, 170, a) + pins(252, 170) + cw('M260,189 V238', a) + cgnd(260, 240);
        if (m === 'water') s = kit.water(a);
        // 左邊水管、右邊真的零件。S8050 正面看，左到右是 E、B、C
        if (m === 'real') s = `<g transform="translate(2 44) scale(.66)">${kit.water(a, true)}${sw('a', 53, 150, a, CC.a, 'A')}</g><path d="M258 60V236" stroke="#33485d" stroke-width="2" stroke-dasharray="5 7"/>`
          + [[336, a, CC.o], [376, a, CC.a], [416, a, CC.o]].map(([x, v, c]) => `<path d="M${x} 140V226" stroke="${v ? c : '#a9b7c4'}" stroke-width="9" stroke-linecap="round"/>`).join('')
          + `<path d="M318 142V84a14 14 0 0 1 14-14h88a14 14 0 0 1 14 14v58z" fill="#23262e" stroke="#7b8796" stroke-width="3"/>` + (a ? `<path d="M416 136V108H336V136" fill="none" stroke="${CC.o}" stroke-width="5" stroke-linejoin="round"/><path class="cflow" d="M416 226V108H336V226" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : ctext(376, 114, '沒有通', 17, '#9fb2c4'))
          + ctext(376, 48, '電晶體', 20, '#fff') + ctext(332, 256, '出口', 18, '#cbe2f0') + ctext(376, 256, '控制', 18, '#fde68a') + ctext(420, 256, '入口', 18, '#cbe2f0');
        const ys = m === 'ser' ? [130, 205] : m === 'par' ? [150, 218] : [m === 'inv' ? 170 : m === 'water' ? 150 : 180];
        s += m === 'loop' || m === 'real' ? '' : sw('a', 53, ys[0], a, CC.a, 'A') + (two ? sw('b', 53, ys[1], b, CC.b, 'B') : '');
        el.innerHTML = `<svg viewBox="0 0 500 290">${chipBox(500, 290, s)}${m === 'real' ? '' : WL.bird(o ? 'joy' : 'think', 'x="406" y="188" width="86" height="86"')}</svg>`;
      },
      cap() { const m = lab.p.mode, a = +!!lab.p.a, b = +!!lab.p.b; return { t: m === 'water' ? (a ? '細水管的水推開了門，大水管通了，水車在轉。' : '門關著，大水管的水下不來。') : m === 'real' ? (a ? '控制腳有電，入口到出口就通了。' : '控制腳沒有電，入口到出口是斷的。') : m === 'loop' ? (a ? '路接通了，電從起點走到終點，經過燈。' : '開關這裡斷了，電走不過去。') : m === 'inv' ? (a ? '電晶體打開，電抄近路流走了，燈就暗。' : '電晶體關著，電只能往燈那邊走，燈就亮。') : m === 'one' ? (!lab.on('pin') ? (a ? '電晶體打開了，電流過燈泡。' : '電晶體關著，電過不去。') : a ? 'B 有電，C 到 E 就通了，電流過燈泡。' : 'B 沒有電，C 到 E 是斷的。') : m === 'ser' ? (a && b ? '兩顆都打開，電才走得完。' : '路上有一顆關著，電過不去。') : (a || b ? '至少有一條路是通的，電過得去。' : '兩條路都斷了，電過不去。') }; },
      readouts: () => [['開關 A', +!!lab.p.a + '', '#9A6200'], ...(lab.p.mode === 'ser' || lab.p.mode === 'par' ? [['開關 B', +!!lab.p.b + '', '#0B6FA8']] : []), lab.p.mode === 'water' ? ['水車', lab.lit() ? '轉' : '不動', C.brand] : lab.p.mode === 'real' ? ['入口到出口', lab.lit() ? '通' : '不通', C.brand] : ['燈', lab.lit() + '', C.brand]], describe: () => lab.p.mode === 'water' ? `大水管的門${lab.lit() ? '開著' : '關著'}` : `電晶體電路，${lab.lit() ? '通' : '不通'}`,
    });
    return lab;
  };

  // ───────── NAND 積木 ─────────
  WL.labs.nand = () => {
    let el; const nd = (p, q) => (p & q) ^ 1, CNT = { one: 1, not: 1, and: 2, or: 3, free: 2 };
    const pick = (k, a, b, n1) => ({ A: a, B: b, N: n1, 1: 1 }[k]);
    const calc = (m, a, b, x, y) => { if (m === 'not') return [nd(a, a)]; if (m === 'one') return [nd(a, b)]; if (m === 'and') { const n = nd(a, b); return [n, nd(n, n)]; } if (m === 'or') { const p = nd(a, a), q = nd(b, b); return [p, q, nd(p, q)]; } const n = nd(a, b); return [n, nd(pick(x, a, b, n), pick(y, a, b, n))]; };
    const lab = WL.dlab({
      note: '每一塊都是同一種零件：NAND。切到電晶體，可以看到一塊裡面有兩顆電晶體。', hasView: true, p: { make: 'one', a: 0, b: 0, x: 'A', y: 'B', view: 'gate' },
      out: () => calc(lab.p.make, +!!lab.p.a, +!!lab.p.b, lab.p.x, lab.p.y).pop(), tt: () => (lab.p.make === 'not' ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(r => calc(lab.p.make, ...r, lab.p.x, lab.p.y).pop()).join(''),
      controls: [{ key: 'make', type: 'seg', label: '要組成什麼', options: [['one', '一顆 NAND'], ['not', 'NOT'], ['and', 'AND'], ['or', 'OR'], ['free', '自己接']] }, { key: 'x', type: 'seg', label: '第二顆的上面接到（自己接）', options: [['A', 'A'], ['B', 'B'], ['N', '第一顆的輸出'], ['1', '固定 1']] }, { key: 'y', type: 'seg', label: '第二顆的下面接到（自己接）', options: [['A', 'A'], ['B', 'B'], ['N', '第一顆的輸出'], ['1', '固定 1']] }, { key: 'a', type: 'toggle', label: '開關 A' }, { key: 'b', type: 'toggle', label: '開關 B' }],
      mount(n) { el = n; flipper(lab)(n); },
      render() {
        const m = lab.p.make, a = +!!lab.p.a, b = +!!lab.p.b, v = calc(m, a, b, lab.p.x, lab.p.y), o = v[v.length - 1], tr = lab.p.view === 'tr', A = CC.a, B = CC.b;
        // 每塊的接腳統一在 (x−62, y∓18) 和 (x+62, y)
        const cell = (x, y, p, q, r) => tr ? cw(`M${x - 62},${y - 18} H${x - 50} V${y - 11} H${x - 39}`, p) + cw(`M${x - 62},${y + 18} H${x - 50} V${y + 11} H${x - 39}`, q) + cw(`M${x + 39},${y - 25} H${x + 50} V${y} H${x + 62}`, r) + nandCell(x - 39, y - 45, p, q) : cw(`M${x - 62},${y - 18} H${x - 40}`, p) + cw(`M${x - 62},${y + 18} H${x - 40}`, q) + cw(`M${x + 48},${y} H${x + 62}`, r) + gateSym('NAND', x, y, r, 1.05);
        let s = '';
        const big = (p, q, r) => `<g transform="translate(260,170) scale(1.7) translate(-260,-170)">${cell(260, 170, p, q, r)}</g>`;
        if (m === 'one') s = cw('M80,120 H120 V139 H155', a, A) + cw('M80,220 H120 V201 H155', b, B) + big(a, b, v[0]) + cw('M365,170 H384', o);
        if (m === 'not') s = cw('M80,170 H120 V139 H155', a, A) + cw('M120,170 V201 H155', a, A) + cdot(120, 170, a, A) + big(a, a, v[0]) + cw('M365,170 H384', o);
        if (m === 'and') s = cw('M80,120 H98 V152 H113', a, A) + cw('M80,220 H98 V188 H113', b, B) + cell(175, 170, a, b, v[0]) + cw('M237,170 H252 V152 H263', v[0]) + cw('M252,170 V188 H263', v[0]) + cdot(252, 170, v[0]) + cell(325, 170, v[0], v[0], v[1]) + cw('M387,170 H400', o);
        if (m === 'or') s = cw('M80,95 H100 V77 H113', a, A) + cw('M100,95 V113 H113', a, A) + cdot(100, 95, a, A) + cw('M80,245 H100 V227 H113', b, B) + cw('M100,245 V263 H113', b, B) + cdot(100, 245, b, B) + cell(175, 95, a, a, v[0]) + cell(175, 245, b, b, v[1]) + cw('M237,95 H250 V152 H263', v[0]) + cw('M237,245 H250 V188 H263', v[1]) + cell(325, 170, v[0], v[1], v[2]) + cw('M387,170 H400', o);
        if (m === 'free') {
          const px = pick(lab.p.x, a, b, v[0]), py = pick(lab.p.y, a, b, v[0]), src = { A: ['A', A], B: ['B', B], N: ['第一顆', CC.o], 1: ['1', '#f472b6'] }, plug = (k, y, val) => `<rect x="${k === 'N' ? 226 : 246}" y="${y - 13}" width="${k === 'N' ? 62 : 42}" height="26" rx="8" fill="#16314a" stroke="${src[k][1]}" stroke-width="2.5"/>${ctext(k === 'N' ? 257 : 267, y + 5, src[k][0], 14, src[k][1])}` + cw(`M288,${y} H298`, val, src[k][1]);
          s = cw('M80,100 H104 V72 H113', a, A) + cw('M80,170 H104 V108 H113', b, B) + cell(175, 90, a, b, v[0]) + cw('M237,90 H256', v[0]) + ctext(264, 95, '第一顆的輸出', 14, '#6ee7b7', 'start') + plug(lab.p.x, 192, px) + plug(lab.p.y, 228, py) + cell(360, 210, px, py, v[1]) + cw('M422,210 H424', o);
        }
        const ys = { one: [120, 220], not: [170], and: [120, 220], or: [95, 245], free: [100, 170] }[m], lx = m === 'free' ? 440 : m === 'one' || m === 'not' ? 396 : 416, ly = m === 'free' ? 210 : 170;
        s += sw('a', 53, ys[0], a, CC.a, 'A') + (m === 'not' ? '' : sw('b', 53, ys[1], b, CC.b, 'B')) + lamp(lx, ly, o);
        if (lab.on('tt')) { const R = m === 'not' ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]], T = lab.tt(); s += `<g transform="translate(486,${m === 'not' ? 92 : 62})"><rect width="100" height="${34 + R.length * 34 + 8}" rx="12" fill="#10253a" stroke="#5f7e97" stroke-width="2"/>${m === 'not' ? ctext(28, 24, 'A', 16, A) : ctext(20, 24, 'A', 16, A) + ctext(46, 24, 'B', 16, B)}${ctext(78, 24, '燈', 16, '#ffe066')}${R.map((r, i) => { const now = r[0] === a && (m === 'not' || r[1] === b), y = 34 + i * 34; return `${now ? `<rect x="5" y="${y}" width="90" height="32" rx="7" fill="#5547DC"/>` : ''}${m === 'not' ? ctext(28, y + 22, r[0], 17) : ctext(20, y + 22, r[0], 17) + ctext(46, y + 22, r[1], 17)}${ctext(78, y + 22, T[i], 18, '#ffe066')}`; }).join('')}</g>`; }
        el.innerHTML = `<svg viewBox="0 0 600 340">${chipBox(600, 340, s)}${WL.bird(o ? 'joy' : 'happy', 'x="497" y="248" width="82" height="82"')}</svg>`;
      },
      readouts: () => [['用了幾顆 NAND', CNT[lab.p.make] + ' 顆', C.brand, 'cnt'], ['裡面的電晶體', CNT[lab.p.make] * 2 + ' 顆', '#B23F12', 'trn'], ['燈', lab.out() + '', C.ink, 'out']], describe: () => `用 ${CNT[lab.p.make]} 顆 NAND 組成的電路，燈是 ${lab.out()}`,
    });
    return lab;
  };

  // ───────── 七種邏輯閘 ─────────
  WL.labs.gates = () => {
    let el; const KS = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR']; let log = {};
    const kNow = () => lab.p.hide ? lab.secret : lab.p.k;
    const lab = WL.dlab({
      note: 'NAND、NOR、XNOR 的輸出前面都多一個小圓圈，意思是把結果反過來。', p: { k: 'AND', a: 0, b: 0, hide: false, guess: '' }, secret: 'NOR',
      out: () => G[kNow()](+!!lab.p.a, +!!lab.p.b), tries: () => Object.keys(log).length,
      /** 虛影用：還沒試過的下一種輸入，要撥哪個開關 */
      miss: () => { const a = +!!lab.p.a, b = +!!lab.p.b, n = [[a ^ 1, b, 'k:a'], [a, b ^ 1, 'k:b'], [a ^ 1, b ^ 1, 'k:a,k:b']].find(([x, y]) => !((x + '' + y) in log)); return n ? n[2] : ''; },
      controls: [{ key: 'k', type: 'seg', label: '看哪一種閘', options: KS.map(k => [k, k]) }, { key: 'guess', type: 'seg', label: '我猜它是', teach: true, options: KS.filter(k => k !== 'NOT').map(k => [k, k]) }, { key: 'a', type: 'toggle', label: '開關 A' }, { key: 'b', type: 'toggle', label: '開關 B' }],
      onParam(ks) { if (ks.includes('k') || ks.includes('hide')) log = {}; }, reset() { log = {}; if (lab.p.hide) { const old = lab.secret; do lab.secret = KS.filter(k => k !== 'NOT')[Math.floor(Math.random() * 6)]; while (lab.secret === old); } },
      mount(n) { el = n; flipper(lab)(n); },
      render() {
        const k = kNow(), one = k === 'NOT', a = +!!lab.p.a, b = one ? 0 : +!!lab.p.b, o = lab.out(), A = CC.a, B = CC.b, h = lab.p.hide; log['' + a + b] = o;
        const ya = one ? 170 : 130, yb = 210, R = one ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
        let s = cw(one ? 'M80,170 H190' : `M80,${ya} H140 V142 H198`, a, A) + (one ? '' : cw(`M80,${yb} H140 V198 H198`, b, B)) + cw('M300,170 H396', o) + sw('a', 53, ya, a, A, 'A') + (one ? '' : sw('b', 53, yb, b, B, 'B')) + lamp(412, 170, o)
          + (h ? `<rect x="180" y="104" width="136" height="132" rx="22" fill="#5547DC" stroke="#A9A1F2" stroke-width="4"/>${ctext(248, 192, '？', 62, '#FFC83D')}` : gateSym(k, one ? 238 : 244, 170, o, 1.75));
        if (lab.on('tt')) s += `<g transform="translate(486,${one ? 92 : 62})"><rect width="100" height="${42 + R.length * 34}" rx="12" fill="#10253a" stroke="#5f7e97" stroke-width="2"/>${one ? ctext(28, 24, 'A', 16, A) : ctext(20, 24, 'A', 16, A) + ctext(46, 24, 'B', 16, B)}${ctext(78, 24, '燈', 16, '#ffe066')}${R.map((r, i) => { const now = r[0] === a && r[1] === b, y = 34 + i * 34, v = log['' + r[0] + r[1]]; return `${now ? `<rect x="5" y="${y}" width="90" height="32" rx="7" fill="#5547DC"/>` : ''}${one ? ctext(28, y + 22, r[0], 17) : ctext(20, y + 22, r[0], 17) + ctext(46, y + 22, r[1], 17)}${ctext(78, y + 22, v == null ? '？' : v, 18, '#ffe066')}`; }).join('')}</g>`;
        el.innerHTML = `<svg viewBox="0 0 600 340">${chipBox(600, 340, s)}${WL.bird(h ? 'think' : o ? 'joy' : 'happy', 'x="497" y="248" width="82" height="82"')}</svg>`;
      },
      readouts: () => [['A', +!!lab.p.a + '', '#9A6200'], ...(kNow() === 'NOT' ? [] : [['B', +!!lab.p.b + '', '#0B6FA8']]), ['燈', lab.out() + '', C.brand]], describe: () => `${lab.p.hide ? '神祕的閘' : lab.p.k}，燈是 ${lab.out()}`,
    });
    return lab;
  };
})();
