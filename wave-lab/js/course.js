/*
 * course.js：這一科的設定。其他檔案（core、stage、lesson、vault、app）是各科共用的框架。
 */
(function () {
  const { $, C } = WL;
  WL.COURSE = {
    name: '波光實驗室', dir: 'wave-lab', store: 'gp_wavelab_v1', bank: 'wave',
    h1: '動手玩，看懂波與光', lead: '六個實驗台，一次只弄懂一件事。先猜，再一步步學，最後解開實驗室的密碼。',
    heroTip: '抓住繩子，甩一下！', heroAlt: '一條可以用滑鼠或手指抓起來甩的繩子，水宮鳥站在上面',
    textbook: L => 'wave-optics/wave_optics_review.html#' + L.origin,
    vault: { title: '實驗室停電了', story: '水宮鳥被鎖在裡面。房間裡有六樣東西，每樣藏著一位數字，解開門鎖就能把燈打開。', banner: '房間裡六樣東西，每樣藏著一位數字。用六關的規律算出來，把門打開。', enter: '進入房間', back: '回到房間', open: '開鎖', done: '燈亮了，門開了！' },
    links: [['core-lab/', '高一物理實驗室', '必修物理互動版，八關'], ['wave-optics/', '波動與光學・學習筆記', '選修Ⅲ 完整教材與全部實驗'], ['practice/', '線上練習', '登入帳號、錯題本與能力估計'], ['gsat/', '必修・學測複習', '高一必修 1 到 6 章'], ['physics-i/', '力學一', '選修Ⅰ 測量、運動與重力'], ['electromag/', '電磁學', '選修Ⅳ 靜電、磁場與感應'], ['physics-v/', '近代物理', '選修Ⅴ 電路與量子現象']],
  };

  // ---------- 首頁：一條真的可以抓起來甩的繩子 ----------
  WL.COURSE.hero = function (cv) {
    const g = cv.getContext('2d'), N = 170, y = new Float32Array(N), v = new Float32Array(N); let W = 0, H = 0, raf, last = 0, grab = -1, gy = 0, idle = 1.2, touched = false, acc = 0, px = null;
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const ob = new ResizeObserver(fit); ob.observe(cv); fit();
    const mid = () => H * .58, X = i => i / (N - 1) * W;
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { const [a, b] = at(e); grab = WL.clamp(Math.round(a / W * (N - 1)), 3, N - 4); gy = b - mid(); touched = true; cv.setPointerCapture(e.pointerId); $('.grab') && $('.grab').classList.add('gone'); };
    cv.onpointermove = e => { if (grab < 0) return; const [a, b] = at(e); grab = WL.clamp(Math.round(a / W * (N - 1)), 3, N - 4); gy = WL.clamp(b - mid(), -H * .42, H * .36); };
    cv.onpointerup = cv.onpointercancel = () => { grab = -1; idle = 6; };
    const stepSim = () => {                       // 離散波動方程式（兩端固定、少量阻尼）
      const c2 = .22; for (let i = 1; i < N - 1; i++) v[i] = (v[i] + c2 * (y[i - 1] + y[i + 1] - 2 * y[i])) * .9988;
      for (let i = 1; i < N - 1; i++) y[i] += v[i];
      if (grab >= 0) for (let k = -14; k <= 14; k++) { const i = grab + k; if (i > 0 && i < N - 1) { const w = Math.cos(k / 14 * Math.PI / 2); const t = gy * w; if (Math.abs(k) < 3) { y[i] += (t - y[i]) * .5; v[i] = 0; } else y[i] += (t - y[i]) * .05 * w; } }
    };
    const f = t => {
      raf = requestAnimationFrame(f); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; acc += dt;
      if (!WL.reduced() && grab < 0 && (idle -= dt) < 0) { idle = touched ? 7 : 3.4; for (let i = 1; i < 34; i++) { const s = Math.sin(i / 34 * Math.PI), a = -H * .3 * s * s; y[i] += a; v[i] += -.469 * (-H * .3) * (Math.PI / 34) * Math.sin(2 * Math.PI * i / 34); } }
      while (acc > 1 / 240) { acc -= 1 / 240; stepSim(); }
      g.clearRect(0, 0, W, H); const m = mid();
      const path = o => { g.beginPath(); for (let i = 0; i < N; i++) { const a = X(i), b = m + y[i] + o; i ? g.lineTo(a, b) : g.moveTo(a, b); } };
      g.lineJoin = g.lineCap = 'round'; path(18); g.strokeStyle = 'rgba(34,40,116,.08)'; g.lineWidth = 14; g.stroke(); WL.pen.tube(g, path, C.brand, '#3A2DB0', '#A59BFF', 14);
      for (let i = 8; i < N; i += 14) { g.beginPath(); g.arc(X(i), m + y[i], 7.500, 0, 7); g.fillStyle = i % 42 === 8 ? C.orange : '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = i % 42 === 8 ? '#fff' : C.brand; g.stroke(); }
      const s = W < 600 ? 86 : 128, b = Math.round(N * (W < 600 ? .72 : .7)), sl = Math.atan2(y[b + 4] - y[b - 4], X(b + 4) - X(b - 4)), sp = Math.abs(v[b]) * 60;
      WL.drawBird(g, sp > 60 ? 'wow' : Math.abs(y[b]) > 14 ? 'joy' : 'happy', X(b), m + y[b] - 3, s, sl * .8);
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); ob.disconnect(); };
  };
})();
