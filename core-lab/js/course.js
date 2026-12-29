/*
 * course.js：高一必修這一科的設定與首頁的互動主角。框架（core、stage、lesson、vault、app）沿用 wave-lab。
 */
(function () {
  const { $, C } = WL;
  WL.COURSE = {
    name: '高一物理實驗室', dir: 'core-lab', store: 'gp_corelab_v1', bank: 'gsat',
    h1: '動手玩，搞懂高一物理', chapters: ['測量與單位', '物質的組成與交互作用', '物體的運動', '電與磁的統一', '能量', '量子現象'],
    lead: '二十四個實驗台，一步只學一件事。先猜，再一步步找答案，最後解開火箭的發射密碼。',
    lake: { title: '水宮鳥的山中湖', tip: '點一個地方，我們走過去！拖曳可以移動地圖。' },
    dark: true, heroTip: '按住、拉開、放手，把星球丟出去！', heroAlt: '太空中的太陽。按住畫面拖曳再放開，可以把星球丟進軌道',
    textbook: L => 'gsat/gsat_physics_review.html#' + L.origin,
    vault: { title: '火箭等你發射', story: '水宮鳥坐在火箭裡，發射密碼卻不見了。八塊儀表板各藏著一位數字，算出來就能升空。', banner: '水宮鳥坐在火箭裡，等你算出八位數的發射密碼。每一位都要用一關學到的規律。', enter: '前往發射台', back: '回到發射台', open: '發射', done: '點火，升空！' },
    links: [['wave-lab/', '波光實驗室', '選修Ⅲ 波動、聲音與光的互動版，六關'], ['gsat/', '必修・學測複習', '高一必修完整教材與歷屆試題'], ['practice/', '線上練習', '登入帳號、錯題本與能力估計'], ['physics-i/', '力學一', '選修Ⅰ 測量、運動與重力'], ['electromag/', '電磁學', '選修Ⅳ 靜電、磁場與感應'], ['physics-v/', '近代物理', '選修Ⅴ 電路與量子現象']],
  };

  /** 首頁：把星球丟進軌道。平方反比引力，拖曳的反方向就是發射方向 */
  WL.COURSE.hero = cv => {
    const g = cv.getContext('2d'), GM = 2.6e6; let W = 0, H = 0, raf, last = 0, acc = 0, P = [], pull = null, star = [], idle = 0, n = 0;
    const COL = ['#7FC4FF', '#FF9A6B', '#8FE3C4', '#FFD166', '#C5A3FF'];
    const add = (x, y, vx, vy, who) => { P.push({ x, y, vx, vy, tr: [], c: COL[n++ % COL.length], who }); if (P.length > 7) P.shift(); };
    const seed = () => { const r = Math.min(H * .3, W * .24), v = Math.sqrt(GM / r); P = []; add(r, 0, 0, -v * 1.02, true); const q = Math.min(H * .43, W * .4), w = Math.sqrt(GM / q); add(-q, 0, 0, w * .92, false); };
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; const first = !W; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); star = Array.from({ length: 90 }, (_, i) => [(i * 7919) % 997 / 997 * W, (i * 104729) % 991 / 991 * H, i % 7 === 0 ? 1.900 : 1]); if (first) seed(); };
    const ob = new ResizeObserver(fit); ob.observe(cv); fit();
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left - W / 2, e.clientY - r.top - H / 2]; };
    cv.onpointerdown = e => { const p = at(e); pull = { a: p, b: p }; cv.setPointerCapture(e.pointerId); $('.grab') && $('.grab').classList.add('gone'); };
    cv.onpointermove = e => { if (pull) pull.b = at(e); };
    cv.onpointerup = () => { if (!pull) return; const [vx, vy] = vel(); if (Math.hypot(pull.a[0], pull.a[1]) > 36) add(pull.a[0], pull.a[1], vx, vy, !P.some(p => p.who)); pull = null; idle = 0; };
    cv.onpointercancel = () => { pull = null; };
    const vel = () => [(pull.a[0] - pull.b[0]) * 1.700, (pull.a[1] - pull.b[1]) * 1.700];
    const step = (p, h) => { const r = Math.hypot(p.x, p.y), a = -GM / r ** 3; p.vx += a * p.x * h; p.vy += a * p.y * h; p.x += p.vx * h; p.y += p.vy * h; return r; };
    const f = t => {
      raf = requestAnimationFrame(f); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; acc += dt; idle += dt;
      while (acc > 1 / 240) { acc -= 1 / 240; P.forEach(p => { if (step(p, 1 / 240) < 24) p.dead = 1; }); }
      P = P.filter(p => !p.dead && Math.hypot(p.x, p.y) < W * 1.500); if (!P.length && !pull && idle > 2) seed();
      g.fillStyle = '#1B1F45'; g.fillRect(0, 0, W, H); star.forEach(s => { g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); });
      g.save(); g.translate(W / 2, H / 2);
      P.forEach(p => { p.tr.push([p.x, p.y]); if (p.tr.length > 130) p.tr.shift(); for (let i = 1; i < p.tr.length; i++) { g.beginPath(); g.moveTo(...p.tr[i - 1]); g.lineTo(...p.tr[i]); g.strokeStyle = p.who ? '#A59BFF' : p.c; g.globalAlpha = i / p.tr.length * .7; g.lineWidth = 3; g.stroke(); } g.globalAlpha = 1; });
      const G = g.createRadialGradient(0, 0, 4, 0, 0, 58); G.addColorStop(0, '#FFF6C8'); G.addColorStop(.4, '#FFC83D'); G.addColorStop(.47, 'rgba(255,170,50,.5)'); G.addColorStop(1, 'rgba(255,170,50,0)'); g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fillStyle = G; g.fill();
      P.forEach(p => { if (p.who) WL.drawBird(g, Math.hypot(p.vx, p.vy) > 260 ? 'wow' : 'joy', p.x, p.y + 25, W < 600 ? 50 : 62); else { const q = g.createRadialGradient(p.x - 5, p.y - 5, 2, p.x, p.y, 14); q.addColorStop(0, '#fff'); q.addColorStop(.35, p.c); q.addColorStop(1, '#2B2F66'); g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.fillStyle = q; g.fill(); } });
      if (pull) { const [vx, vy] = vel(), q = { x: pull.a[0], y: pull.a[1], vx, vy }; g.setLineDash([2, 9]); g.beginPath(); g.moveTo(q.x, q.y); for (let i = 0; i < 420; i++) { if (step(q, 1 / 160) < 24) break; if (i % 4 === 0) g.lineTo(q.x, q.y); } g.strokeStyle = '#fff'; g.lineWidth = 2.500; g.stroke(); g.setLineDash([]); WL.pen.line(g, pull.a[0], pull.a[1], pull.b[0], pull.b[1], 'rgba(255,121,63,.8)', 4); WL.pen.dot(g, pull.a[0], pull.a[1], 13, C.orange, '#fff'); }
      g.restore();
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); ob.disconnect(); };
  };
})();

/** 畫布上寫次方用：sup(-10) → ⁻¹⁰ */
WL.sup = n => String(n).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
/** 實驗台共用的外殼：補上 see／on／seen，並允許程式觸發的按鈕 */
WL.lab = o => Object.assign({ see: null, on(k) { return !this.see || this.see.includes(k); }, seen: {}, onParam() {}, update() {}, readouts: () => [] }, o);

/** 高一課本用「波程差」，和波光實驗室的「光程差」不同 */
WL.WORD_PATH = '波程差';
