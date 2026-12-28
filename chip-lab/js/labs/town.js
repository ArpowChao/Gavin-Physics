/*
 * 公車、微波爐、冰箱、樓梯、汽車。場景在 scenes.js，這裡負責晶片、開關和對錯。
 */
(function () {
  const { C, G } = WL;
  const T = {
    bus: { right: 'OR', chips: ['AND', 'OR'], want: (a, b) => a | b, in: ['婆婆按鈴', '學生按鈴'], out: '下車燈', bad: { 10: '婆婆按了，燈沒亮，公車直接開過站！', '01': '學生按了，燈沒亮，公車直接開過站！' }, note: '紅色鈴是真的按鈕，按下送出 1。電線從車鈴一路走到晶片，再走到下車燈。' },
    micro: { right: 'AND', chips: ['AND', 'OR'], want: (a, b) => a & b, in: ['門關好', '按下啟動'], out: '加熱', bad: { 10: '沒人按啟動，它自己開始加熱了！', '01': '門還開著就在加熱，太危險了！' }, note: '真的微波爐用電很大，晶片只負責決定要不要加熱，再由別的零件去開電。這裡只畫做決定的部分。' },
    fridge: { one: true, right: 'NOT', chips: ['WIRE', 'NOT'], want: a => a ^ 1, in: ['門關上'], out: '冰箱燈', bad: { '00': '門打開了，裡面卻黑漆漆的！', 10: '門關著，燈卻一直亮，白白浪費電！' }, note: '門邊的小開關被門壓住時送出 1。門上的透視鏡是畫出來的，方便看見關門以後的燈。' },
    stair: { right: 'XOR', chips: ['AND', 'OR', 'XOR'], want: (a, b) => a ^ b, in: ['一樓開關朝上', '二樓開關朝上'], out: '樓梯燈', bad: { 10: '撥了一樓開關，燈卻沒有跟著變！', '01': '撥了二樓開關，燈卻沒有跟著變！', 11: '兩個都撥過了，想關燈卻關不掉！' }, note: '點樓梯上的開關，水宮鳥會走過去撥。一般家裡是用兩個雙切開關接線做到同樣的效果，這裡改用晶片來做。' },
    car: { right: 'AND', nots: true, chips: ['AND', 'OR'], want: (a, b) => a & (b ^ 1), in: ['有人坐', '安全帶扣好'], out: '警示聲', bad: { '00': '車上沒人，它卻一直叫！', 10: '沒扣安全帶，車子卻一聲不吭，好危險！', '01': '座位是空的，它卻一直叫！', 11: '都坐好扣好了，它還在叫！' }, note: '座椅有人坐送出 1，安全帶扣好也送出 1。只畫出判斷的部分。' },
  };
  const WALK = [[122, 430], ...Array.from({ length: 9 }, (_, i) => [165 + i * 30, 430 - (i + 1) * 27.1]), [455, 186], [505, 186], [555, 186], [606, 186]];
  const NAME = { '': '沒裝', WIRE: '一條線' };
  /** 還沒教到的晶片先不寫名字：公車用 1 號、2 號，其他關叫「新晶片」。看過規則（see 有 name）才用真名 */
  const NEW = { bus: { AND: '1 號', OR: '2 號' }, micro: { AND: '新晶片' }, fridge: { NOT: '新晶片' }, stair: { XOR: '新晶片' } };
  /** peek：同一個實驗台可以換物件，專門用來打開晶片看 */
  const make = (id0, peek) => () => {
    let id = id0, D = T[id], svg, inner, box, w = { s: 0, to: 0, dir: 1, key: null };
    const view = () => ({ id, chip: lab.p.chip, a: +!!lab.p.a, b: +!!lab.p.b, na: +!!lab.p.na, nb: +!!lab.p.nb, out: lab.out });
    const flip = k => { lab.p[k] = +!!lab.p[k] ^ 1; lab.flips++; WL.beep(lab.p[k] ? 620 : 420); lab.S.changed(); };
    const place = () => {
      const el = svg && svg.querySelector('.walker'); if (!el) return; const i = Math.min(Math.floor(w.s), WALK.length - 2), f = w.s - i, [x0, y0] = WALK[i], [x1, y1] = WALK[i + 1], mv = w.s !== w.to;
      el.setAttribute('transform', `translate(${(x0 + (x1 - x0) * f).toFixed(1)},${(y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * 12 - 72).toFixed(1)}) rotate(${mv ? (Math.sin(w.s * Math.PI) * 6).toFixed(1) : 0},0,60)`);
    };
    const walk = (up, key) => { w.to = up ? WALK.length - 1 : 0; w.key = key; if (WL.reduced()) w.s = w.to; };
    const inLevel = !peek && location.hash === '#level-' + id0, alias = k => { const n = inLevel && (NEW[id0] || {})[k]; return n && (id0 === 'bus' && k === 'AND' || lab.see && !lab.see.includes('name')) ? n : ''; };
    const rename = s => { const k = lab.p.chip, n = alias(k); return n ? s.replaceAll(`>${k}<`, `>${n}<`).replaceAll(` ${k}`, `${n}`).replaceAll(k + '：', n + '：') : s; };
    const lab = WL.dlab({
      note: peek ? '三個物件都已經修好了，這裡專門打開晶片來看。' : D.note, hasView: peek || !location.hash.startsWith('#level'), D, tried: new Set(), flips: 0,
      p: Object.assign({ a: 0, b: 0, chip: D.right, view: 'gate' }, D.nots ? { na: 0, nb: 1 } : {}, peek ? { obj: id0 } : {}),
      out() { const a = +!!lab.p.a ^ +!!lab.p.na, b = +!!lab.p.b ^ +!!lab.p.nb; return lab.p.chip ? G[lab.p.chip](a, b) : 0; },
      ok: () => lab.p.chip !== '' && lab.out() === D.want(+!!lab.p.a, +!!lab.p.b), at: (a, b) => +!!lab.p.a === a && +!!lab.p.b === (b || 0),
      /** 每一種情況都對 */
      all() { const n = [+!!lab.p.na, +!!lab.p.nb]; return !!lab.p.chip && [0, 1].every(a => (D.one ? [0] : [0, 1]).every(b => G[lab.p.chip](a ^ n[0], b ^ n[1]) === D.want(a, b))); },
      controls: [peek ? { key: 'obj', type: 'seg', label: '打開哪一個', options: [['bus', '公車'], ['micro', '微波爐'], ['fridge', '冰箱']] } : { key: 'chip', type: 'seg', label: '裝哪一顆晶片', options: D.chips.map(c => [c, NAME[c] || c]) },
        ...(D.nots ? [{ key: 'na', type: 'toggle', label: '「有人坐」這條線加 NOT' }, { key: 'nb', type: 'toggle', label: '「安全帶」這條線加 NOT' }] : []),
        { key: 'a', type: 'toggle', label: peek ? '第一個輸入' : D.in[0] }, ...(D.one ? [] : [{ key: 'b', type: 'toggle', label: peek ? '第二個輸入（冰箱沒有）' : D.in[1] }])],
      mount(n) {
        box = n; n.innerHTML = `<svg class="sc is-${id}" viewBox="0 ${id === 'fridge' ? 14 : 30} 800 460">${WL.SCENES[id]()}</svg>`; svg = n.firstChild; inner = svg.querySelector('.inner'); if (id === 'stair') { svg.querySelector('.walker').setAttribute('aria-label', '讓水宮鳥走樓梯'); place(); }
        WL.tap(svg, '[data-k],.walker,.steps', e => { if (id !== 'stair') return flip(e.dataset.k); const k = e.dataset.k; walk(k ? k === 'b' : w.to === 0, k || null); });
      },
      update(dt) { if (w.s === w.to && !w.key) return; const d = Math.sign(w.to - w.s); w.s = d > 0 ? Math.min(w.to, w.s + dt * 9) : Math.max(w.to, w.s - dt * 9); if (w.s === w.to && w.key) { const k = w.key; w.key = null; flip(k); } place(); },
      onParam(k) { if (k.includes('a') || k.includes('b')) lab.flips++; if (['chip', 'na', 'nb'].some(x => k.includes(x))) lab.tried.clear(); }, reset() { lab.tried.clear(); lab.flips = 0; w = { s: 0, to: 0, dir: 1, key: null }; place(); },
      render() { if (peek && lab.p.obj !== id) { id = lab.p.obj; D = T[id]; lab.p.chip = D.right; lab.mount(box); } const t = view(), o = lab.out(); if (lab.ok()) lab.tried.add('' + t.a + t.b); const bad = lab.p.chip && !lab.ok(); svg.setAttribute('class', `sc is-${id} a${t.a} b${t.b} o${o} ${bad ? 'bad' : ''} ${lab.on('hint') && lab.see ? 'fresh' : ''}`); inner.innerHTML = rename(WL.townInner(t, lab.p.view)); },
      cap() { const t = view(), key = '' + t.a + t.b; if (lab.p.chip && !lab.ok()) return { bad: 1, t: D.bad[key] || '結果不對，換一顆試試看。' }; return { t: rename(WL.townCap(t, lab.p.view)) }; },
      readouts: () => [[D.in[0], +!!lab.p.a + '', '#9A6200', 'io'], ...(D.one ? [] : [[D.in[1], +!!lab.p.b + '', '#0B6FA8', 'io']]), [D.out, lab.out() + '', lab.p.chip && !lab.ok() ? '#B23F12' : C.brand, 'io']],
      describe: () => `${D.in[0]} ${+!!lab.p.a}${D.one ? '' : `，${D.in[1]} ${+!!lab.p.b}`}，${D.out} ${lab.out()}`,
    });
    if (peek) { const C0 = lab.controls; Object.defineProperty(lab, 'controls', { get: () => C0.map(c => lab.see && (c.key === 'a' || c.key === 'b') ? { ...c, label: D.in[c.key === 'a' ? 0 : 1] || c.label } : c) }); }   // 一步步學的時候，開關用物件自己的名字
    if (inLevel && NEW[id0]) { const C1 = lab.controls; Object.defineProperty(lab, 'controls', { get: () => C1.map(c => c.key === 'chip' ? { ...c, options: c.options.map(([k, n]) => [k, alias(k) || n]) } : c) }); }
    return lab;
  };
  Object.keys(T).forEach(k => { WL.labs[k] = make(k); }); WL.labs.peek = make('bus', true);
})();
