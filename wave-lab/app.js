/* 自動產生，請勿直接修改：改 js/ 裡的檔案後執行 wave-lab/tools/stamp.py */
/* js/core.js */
/*
 * core.js：共用工具（色彩、學習紀錄、公式排版、作答紀錄送後端）
 * 全部掛在 window.WL 底下，其他檔案依 index.html 的順序載入。
 */
(function () {
  const WL = window.WL = { labs: {}, ORIGIN: '../' };

  WL.C = {
    brand: '#5547DC', brandSoft: '#A9A1F2', brandPale: '#E4E1FB', bg: '#F7F8FC', card: '#FFFFFF', lab: '#EFF3FF',
    ink: '#20253C', muted: '#646E86', line: '#D9DEEE', orange: '#FF793F', blue: '#395FE9', yellow: '#FFC83D', green: '#1E9E6A',
  };
  WL.FONT = '"WL Sans","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

  WL.$ = (s, r) => (r || document).querySelector(s);
  WL.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  WL.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** 標題只在逗號後換行，不把詞拆開 */
  WL.clause = s => String(s).split(/(?<=，)/).map(x => `<span class="cl">${WL.esc(x)}</span>`).join('');
  WL.node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  WL.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  /** 標題旁的手繪火花 */
  WL.spark = '<svg class="spark" viewBox="0 0 36 34" aria-hidden="true"><path d="M6 13L10 3M14 19L27 8M18 28l13-1"/></svg>';
  WL.reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 公式排版：只處理本站題庫用到的 TeX 語法，不依賴外部程式庫 ----------
  const SYM = {
    lambda: 'λ', theta: 'θ', mu: 'μ', Delta: 'Δ', delta: 'δ', ell: 'ℓ', pi: 'π', propto: ' ∝ ', times: ' × ', div: ' ÷ ', Rightarrow: ' ⇒ ', to: ' → ', implies: ' ⇒ ', bar: '', Omega: 'Ω', alpha: 'α', beta: 'β', gamma: 'γ', rho: 'ρ', nu: 'ν', phi: 'φ', omega: 'ω', sigma: 'σ', tau: 'τ', varepsilon: 'ε', epsilon: 'ε', eta: 'η', Sigma: 'Σ', sum: 'Σ', infty: '∞', neq: ' ≠ ', ll: ' ≪ ', gg: ' ≫ ', ldots: '…', cdots: '⋯', hbar: 'ħ',
    ge: ' ≥ ', geq: ' ≥ ', le: ' ≤ ', leq: ' ≤ ', approx: ' ≈ ', cdot: '·', dots: '…', circ: '°', sin: '\u2009sin ', cos: '\u2009cos ', tan: '\u2009tan ', quad: '  ', pm: ' ± ', ne: ' ≠ ', left: '', right: '',
  };
  const op = c => `<span class="op">${WL.esc(c)}</span>`;
  function texInner(src) {
    let i = 0, prev = 'op';           // prev：前一個符號；在開頭、運算符號或左括號之後的 − 是負號，不留空
    const group = () => {            // 讀一個 {...} 或單一符號
      while (src[i] === ' ') i++;
      if (src[i] === '{') { i++; const out = run('}'); i++; return out; }
      return atom();
    };
    let next = 'x';
    const atom = () => {
      const ch = src[i]; next = 'x';
      if (ch === '\\') {
        const m = /^\\([a-zA-Z]+|.)/.exec(src.slice(i)); i += m[0].length; const c = m[1];
        if (c === 'frac' || c === 'dfrac') { const a = group(), b = group(); return `<span class="fr"><span>${a}</span><span>${b}</span></span>`; }
        if (c === 'sqrt') return `<span class="sq">√<span>${group()}</span></span>`;
        if (c === 'overline') return `<span class="ov">${group()}</span>`;
        if (c === 'text' || c === 'mathrm') { const end = src.indexOf('}', i), t = src.slice(i + 1, end); i = end + 1; return `<span class="up">${WL.esc(t.replace(/\\,/g, ' ')).replace(/\^\{?(\w+)\}?/g, '<sup>$1</sup>')}</span>`; }
        if (c === ',' || c === ';' || c === ' ') return ' ';
        if (c === '%') return '%';
        const s = SYM[c] != null ? SYM[c] : c;
        if (/^ \S+ $/.test(s)) { next = 'op'; return op(s.trim()); }
        return s;
      }
      i++;
      if (/[a-zA-Z]/.test(ch)) return `<i>${ch}</i>`;
      if (ch === ' ') { next = prev; return ''; }
      if (ch === '-' || ch === '+') { const c = ch === '-' ? '−' : '+'; if (prev === 'op') return c; next = 'op'; return op(c); }
      if (ch === '=' || ch === '<' || ch === '>') { next = 'op'; return op(ch); }
      if (ch === '(' || ch === '[' || ch === '|') next = 'op';
      return WL.esc(ch);
    };
    const run = stop => {
      let out = ''; prev = 'op';
      while (i < src.length && src[i] !== stop) {
        if (src[i] === '_' || src[i] === '^') {
          const up = src[i] === '^'; i++;
          const g = group(); out += g === '°' ? '°' : up ? `<sup>${g}</sup>` : `<sub>${g}</sub>`; prev = 'x';
        } else if (src[i] === '{') { i++; out += run('}'); i++; prev = 'x'; } else { out += atom(); prev = next; }
      }
      return out;
    };
    return run('');
  }
  /** 將含 $…$ 的文字轉成 HTML（文字部分會跳脫） */
  WL.tex = s => String(s).replace(/<br\s*\/?>/g, '　').replace(/<\/?b>/g, '').split('$').map((p, k) => k % 2 ? `<span class="tx">${texInner(p)}</span>` : WL.esc(p)).join('');

  // ---------- 學習紀錄：只存在這台裝置的瀏覽器 ----------
  // 登入練習帳號後，每個帳號分開存（鍵名只放暱稱的雜湊），共用電腦的教室才不會混在一起
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式存不了也能玩 */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const KEEP = 'gp_lab_keep', hash = s => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const who = () => { const u = !WL.PREVIEW && window.PhyAPI && PhyAPI.user(); return u ? hash(u.nick.toLowerCase()) : ls.get(KEEP) || ''; };
  const KEY = () => WL.COURSE.store + (who() ? '_' + who() : '');
  let data = null, dkey = '';
  const blank = () => ({ v: 1, levels: {}, quiz: {}, vault: { solved: false, tries: 0 }, big: false });
  WL.store = {
    get() { if (!data) { dkey = KEY(); try { data = Object.assign(blank(), JSON.parse(ls.get(dkey) || '{}')); } catch (e) { data = blank(); } } return data; },
    save() { ls.set(dkey, JSON.stringify(this.get())); },
    /** 登入狀態變了：回傳要不要換一份紀錄。作答時登入逾時（不是自己登出）就先留在原本那份，免得學到一半進度不見 */
    swap(u) { if (u) ls.del(KEEP); else if (!(window.event && window.event.type === 'storage') && dkey !== WL.COURSE.store) ls.set(KEEP, dkey.slice(WL.COURSE.store.length + 1)); if (!data || KEY() === dkey) return false; data = null; return true; },
    /** 剛登入、帳號還沒有紀錄，而這台裝置有沒登入時的紀錄：回傳那份，由學生決定是不是自己的 */
    guest() { if (!who() || ls.get(KEY())) return null; try { const d = JSON.parse(ls.get(WL.COURSE.store)); return d && Object.values(d.levels || {}).some(s => s.learn || s.predict != null) ? d : null; } catch (e) { return null; } },
    claim(mine) { if (mine) { ls.set(KEY(), ls.get(WL.COURSE.store)); ls.del(WL.COURSE.store); data = null; } else { data = null; this.get(); this.save(); } },
    level(id) { const d = this.get(); return d.levels[id] = Object.assign({ predict: null, learn: 0, ex: false, op: false, quiz: false }, d.levels[id]); },
    set(id, patch) { Object.assign(this.level(id), patch); this.save(); },
    reset() { const big = this.get().big; data = blank(); data.big = big; data.up = 1; this.save(); },
  };
  /** 三顆星：學完每一步、達成實驗台挑戰、答對題庫題 */
  WL.stars = L => { const s = WL.store.level(L.id); const a = s.had || s.learn >= WL.teach[L.id].steps.length; return L.tier ? [a] : [a, !!s.op, !!s.quiz]; };   // 普通版目前只有知識學習，一顆星

  // ---------- 作答紀錄：沿用原站的題目雜湊鍵與 Apps Script 後端 ----------
  WL.recordAnswer = async (q, letters) => {
    try {
      if (WL.PREVIEW || !window.PhyAPI || !PhyAPI.ready() || !window.PhyItemKey) return;
      const u = PhyAPI.user(); if (!u) return;
      const r = await PhyAPI.call('logResponse', u.token, PhyItemKey.itemKey(WL.COURSE.bank, q.node, q.q), letters, '', WL.COURSE.dir + ' ' + q.node);
      if (r && r.recorded) WL.toast(r.first ? '已記錄到線上練習（第一次作答會算進能力估計）' : '已記錄到線上練習');
    } catch (e) {
      WL.toast(String(e.message).includes('逾時') ? '登入已逾時，重新登入後作答才會記錄' : '這題沒有送到線上練習，學習進度仍留在這台裝置');
    }
  };

  /** 所有難度的關卡（lessons 是簡單版，lessons2 是普通版）；同一難度裡的前後關用 WL.tierOf */
  WL.find = id => WL.lessons.concat(WL.lessons2 || []).find(x => x.id === id);
  WL.tierOf = L => L.tier === 2 ? WL.lessons2 : WL.lessons;

  /** 從原站題庫取題；找不到（例如題幹改寫過）就跳過，不自行補題 */
  WL.questionsOf = L => {
    const bank = typeof questionBank !== 'undefined' ? questionBank : [], guide = typeof learningGuide !== 'undefined' ? learningGuide : {};
    return (L.bank || []).map((b, no) => {
      if (b.q) return { no, back: b.back, key: L.id + ':' + b.src + no, q: b.q, hint: b.hint, bonus: b.bonus, record: false };   // 題目直接寫在關卡裡（普通版的學測題）
      if (b.guide) { const c = guide[b.guide] && guide[b.guide].check; return c && { no, back: b.back, key: 'guide:' + b.guide, q: { q: c.q, type: 'single', opts: c.opts.map((t, i) => ({ t: `(${'ABCDE'[i]}) ${t}`, c: i === c.answer ? 1 : 0, why: i === c.answer ? '' : '這個說法和本課的符號約定不合。' })), exp: c.explanation }, hint: b.hint, record: false }; }
      const q = bank.find(x => x.q.startsWith(b.stem)); return q && { no, back: b.back, key: b.stem, q, hint: b.hint, bonus: b.bonus, record: true };
    }).filter(Boolean);
  };

  /** 「帶你解題」的題目：取自原教材 learningGuide 的例題，或題庫裡的應用題 */
  WL.exampleOf = E => {
    if (E.q) return { title: E.title, given: E.q, result: E.result };
    if (E.node) { const G = typeof learningGuide !== 'undefined' && learningGuide[E.node]; return G && G.example; }
    const q = typeof questionBank !== 'undefined' && questionBank.find(x => x.q.startsWith(E.stem)); return q && { title: E.title, given: E.given || q.q, result: E.result || q.exp };
  };

  let tt;
  WL.toast = msg => {
    let t = WL.$('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800);
  };

  /** 答對、過關時的彩帶：畫在暫時的 canvas 上，放完就移除 */
  WL.confetti = () => {
    if (WL.reduced()) return;
    const c = document.createElement('canvas'), W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
    c.className = 'confetti'; (document.fullscreenElement || document.body).appendChild(c);
    const col = [WL.C.brand, WL.C.orange, WL.C.yellow, WL.C.blue];
    const P = Array.from({ length: 90 }, (_, i) => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .42, a: Math.random() * 6.3, vx: (Math.random() - .5) * 900, vy: -300 - Math.random() * 600, s: 5 + Math.random() * 7, c: col[i % 4], r: i % 3 === 0 }));
    let t0 = performance.now(), last = t0;
    (function f(t) {
      const dt = Math.min(.04, (t - last) / 1000); last = t; x.clearRect(0, 0, W, H);
      const age = (t - t0) / 1000; x.globalAlpha = WL.clamp(2.2 - age, 0, 1);
      P.forEach(p => { p.vy += 1300 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += 6 * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; if (p.r) { x.beginPath(); x.arc(0, 0, p.s / 2, 0, 7); x.fill(); } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (age < 2.2) requestAnimationFrame(f); else c.remove();
    })(t0);
  };
})();
;
/* js/course.js */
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
;
/* js/mascot.js */
/*
 * mascot.js：吉祥物「水宮鳥」（原創角色）。平塗、粗線的手繪風：圓滾滾的水藍色小鳥，頭上三根呆毛，胸前一道水波。
 * WL.bird('happy') 回傳 SVG 字串；WL.birdImg('happy') 回傳可畫進 canvas 的圖片。
 * 表情：happy 微笑、joy 開心、think 思考、wow 驚訝、oops 冒汗、teach 拿教鞭講解
 */
(function () {
  const INK = '#2B2C40', BLUE = '#9CCBF2', DEEP = '#6FA9E3', OR = '#FFB23E';
  const st = (w, c) => `fill="none" stroke="${c || INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const fl = (c, w) => `fill="${c}" stroke="${INK}" stroke-width="${w || 3.600}" stroke-linecap="round" stroke-linejoin="round"`;
  // 眼睛：豆豆眼、笑瞇、睜大
  const dot = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.600" ry="5.800" fill="${INK}"/><circle cx="${x + 1.500}" cy="${y - 2.200}" r="1.600" fill="#fff"/>`;
  const smile = x => `<path d="M${x - 6.500} 66q6.500 -8.500 13 0" ${st(3.800)}/>`;
  const big = x => `<ellipse cx="${x}" cy="62" rx="6" ry="7.800" fill="${INK}"/><circle cx="${x + 2}" cy="58.800" r="2.300" fill="#fff"/>`;
  // 嘴：扁扁的小鳥嘴
  const beak = `<path d="M52.500 70.500C55 66.500 65 66.200 67.800 70.300C66 75.500 54.500 75.800 52.500 70.500z" ${fl(OR, 3)}/>`;
  const beakOpen = `<path d="M53 72C54 84 66 84.500 67.500 72z" ${fl('#E8615A', 3)}/><path d="M51.500 71C54 65.500 66 65.200 69 70.800C64 73.500 56 73.800 51.500 71z" ${fl(OR, 3)}/>`;
  const wobble = `<path d="M51.500 72q4 -4.500 8.500 -.8t8.500 -1" ${st(3.400)}/>`;
  // 小翅膀
  const W = { down: ['M24 72C15 76 11 85 14 91C19 93 26 89 29 82', 'M96 71C105 75 109.500 84 106.500 90C101 92.500 94 88 91.500 81'], up: ['M25 77C15 74 8 65 9.500 58C15.500 55.500 25 60 29.500 67', 'M95 77C105 73.500 112 64 110.500 57.500C104.500 55 95 60 90.500 67'], out: ['M25 72C14 70 5 74 4.500 81C9.500 86 21 85 28 80', 'M95 72C106 69.500 115 73.500 115.500 80.500C110.500 85.500 99 85 92 80'], chin: ['M24 72C15 76 11 85 14 91C19 93 26 89 29 82', 'M97 85C89 80.500 78.500 81 75 86.500C78 94 91 97 99.500 91.500z'] };
  const wing = d => `<path d="${d}" ${fl(DEEP)}/>`;
  const spark = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -8v5M0 3v5M-8 0h5M3 0h5" ${st(3.400, '#FFB23E')}/>`;
  const MOOD = {
    happy: { eyes: dot(42, 63) + dot(78, 63), beak, wings: 'down' },
    joy: { eyes: smile(41) + smile(79), beak: beakOpen, wings: 'up', more: spark(104, 30, 1) + spark(17, 34, .8) },
    think: { eyes: dot(44, 60) + dot(80, 60) + `<path d="M36 49q6 -4 11 -1" ${st(3)}/>`, beak, wings: 'chin', more: `<path d="M97 20c0 -9.500 14.500 -9.500 14 .3c-.3 6.500 -7 6 -7 12" ${st(4.200, '#FF793F')}/><circle cx="104" cy="40" r="2.800" fill="#FF793F"/>` },
    wow: { eyes: big(41) + big(79), beak: beakOpen, wings: 'out', more: `<path d="M99 25l-4 8M110 35l-8 5M21 25l4 8M10 35l8 5" ${st(4, '#FF793F')}/>` },
    oops: { eyes: dot(42, 64) + dot(78, 64) + `<path d="M35 52l9 -3M85 52l-9 -3" ${st(3)}/>`, beak: wobble, wings: 'down', more: '<path d="M103 28c5 7 7 10 6.500 14c-.6 5 -8 6 -10.500 1.500c-2 -4 1 -9 4 -15.500z" ' + fl('#BFE4FF', 3) + '/>' },
    teach: { eyes: dot(42, 63) + dot(78, 63), beak: beakOpen, wings: 'up', stick: `<path d="M106 66L113 28" ${st(7.400)}/><path d="M106 66L113 28" ${st(2.600, '#F3C98B')}/><circle cx="113.300" cy="26" r="4" ${fl('#FF793F', 2.600)}/>` },
  };
  const NAMES = { happy: '微笑', joy: '開心', think: '思考', wow: '驚訝', oops: '冒汗', teach: '講解' };
  // 三根呆毛
  const crest = `<path d="M53 34C47 28 40 25.500 33.500 27C29.500 27.500 29 22.500 33 20.500C41 17 51 22 56.500 32" ${fl(DEEP)}/><path d="M66 33.500C71 27 78 25.500 84.500 28C88.500 29 90 24 86.500 21.500C78 16.500 68 20.500 63 32" ${fl(DEEP)}/><path d="M55.500 33C53 23 55 13.500 61.500 7C65 4 70 7.500 68 11.500C65 18 64 25 65.500 33" ${fl(DEEP)}/>`;
  const body = `<path d="M60.500 31C80 30.500 93 42 97 58C101.500 77 97 93 84 101C73 107.500 47 108 36 101.500C22.500 93.500 18.500 77 23.500 58C27.500 42.500 41 31.500 60.500 31z" ${fl(BLUE)}/>`;
  const face = '<path d="M60 47C70 40 88 44 91 60C93.500 74 85 80 85 88C84 98 73 101.500 60 101.500S36 98 35 88C35 80 26.500 74 29 60C32 44 50 40 60 47z" fill="#fff"/>';
  const wave = `<path d="M47 91q4.300 -5 8.600 0t8.600 0 8.600 0" ${st(3, DEEP)}/>`;
  const cheek = '<ellipse cx="33" cy="74.500" rx="5.200" ry="4" fill="#FFB3A7"/><ellipse cx="87" cy="74.500" rx="5.200" ry="4" fill="#FFB3A7"/>';

  WL.bird = (mood, attr) => {
    const m = MOOD[mood] || MOOD.happy, w = W[m.wings];
    return `<svg viewBox="0 0 120 120" ${attr || ''} role="img" aria-label="水宮鳥${NAMES[mood] || ''}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="113" rx="29" ry="4" fill="${INK}" opacity=".12"/>
    <path d="M49 103v8.500M44 112h9M71 103v8.500M67 112h9" ${st(4, '#E88A1A')}/>
    ${m.stick || ''}${crest}${m.wings === 'chin' ? '' : wing(w[1])}${wing(w[0])}${body}${face}${wave}${cheek}${m.eyes}${m.beak}${m.wings === 'chin' ? wing(w[1]) : ''}${m.more || ''}</svg>`;
  };
  /** LOGO：圓角方塊裡的水宮鳥大頭 */
  WL.birdLogo = () => `<svg viewBox="0 0 44 44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><clipPath id="lg"><rect width="44" height="44" rx="13"/></clipPath><g clip-path="url(#lg)"><rect width="44" height="44" fill="#FFE1A8"/><g transform="translate(-9.200 .4) scale(.52)">${crest}${body}${face}${cheek}${MOOD.happy.eyes}${beak}</g></g></svg>`;

  const cache = {};
  WL.birdImg = mood => {
    if (!cache[mood]) { const im = cache[mood] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WL.bird(mood, 'width="240" height="240"')); }
    return cache[mood];
  };
  /** 在 canvas 上以「腳底中心」為基準點畫水宮鳥 */
  WL.drawBird = (g, mood, x, y, size, rot, sy) => {
    const im = WL.birdImg(mood); if (!im.complete || !im.naturalWidth) return;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sy) g.scale(1, sy); g.drawImage(im, -size / 2, -size * .935, size, size); g.restore();
  };
  Object.keys(MOOD).forEach(WL.birdImg);
})();
;
/* js/stage.js */
/*
 * stage.js：實驗舞台。負責畫布解析度、時間、暫停／慢動作／重設／全螢幕、觸控與控制面板。
 * 每個實驗是一個工廠函式 WL.labs.xxx()，回傳：
 *   p（參數）、controls（控制項）、update(dt)、draw(g,w,h)、readouts()、describe()，可選 down／move／up／reset
 */
(function () {
  const { $, $$, C, clamp, esc } = WL;
  let live = null;                     // 同時只跑一個舞台
  const ICON = {
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M8 5l11 7-11 7z"/>', slow: '<circle cx="12" cy="13" r="7.5"/><path d="M12 13V8.5M9 2.5h6"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  };
  WL.icon = (n, extra) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${(WL.ICONS && WL.ICONS[n]) || ICON[n] || ''}${extra || ''}</svg>`;

  WL.Stage = function (host, lab, opt) {
    if (live) live.destroy();
    opt = opt || {};
    host.innerHTML = `<div class="stage-tools" role="toolbar" aria-label="播放控制">
        <div class="group"><button type="button" data-t="norm" aria-pressed="true">正常速度</button><button type="button" data-t="slow" aria-pressed="false">${WL.icon('slow')}慢動作</button></div>
        <div class="circles"><button type="button" class="circle" data-t="pause" aria-label="暫停">${WL.icon('pause')}</button><button type="button" class="circle" data-t="full" aria-label="全螢幕">${WL.icon('full')}</button></div>
      </div><canvas role="img"></canvas><div class="readouts"></div>`;
    const cv = $('canvas', host), g = cv.getContext('2d'), ro = $('.readouts', host);
    let W = 0, H = 0, Z = 1, raf = 0, base0 = null, last = 0, paused = false, slow = false, tick = 0, subs = [];
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return; const k = Math.min(r.width / 820, r.height / 500); Z = !host.closest('.grow') ? 1 : r.width < 520 ? clamp(r.height / 350, .82, 1) : clamp(k, 1, 1.900);      // 滿版時整張圖連字一起放大，實驗台只看到「邏輯大小」
      W = r.width / Z; H = r.height / Z; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); g.setTransform(d * Z, 0, 0, d * Z, 0, 0); paint();
    };
    const paint = () => { if (!W) return; g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; lab.draw(g, W, H); };
    const showReadouts = () => {
      const R = lab.readouts().filter(r => lab.on(r[3])); ro.hidden = !R.length; ro.style.setProperty('--n', R.length); ro.innerHTML = R.map(r => `<div><span>${esc(r[0])}</span><b style="color:${r[2] || C.ink}">${r[1]}</b>${base0 && base0[r[0]] && base0[r[0]] !== r[1] ? `<small>原本 ${base0[r[0]]}</small>` : ''}</div>`).join('');
      cv.setAttribute('aria-label', lab.describe());
    };
    const frame = t => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (!paused) lab.update(dt * (slow ? .25 : 1));
      paint();
      if (++tick % 6 === 0) { showReadouts(); subs.forEach(f => f(lab)); }
    };
    const obs = new ResizeObserver(fit); obs.observe(cv);
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / Z, (e.clientY - r.top) / Z]; };
    let drag = false;
    cv.addEventListener('pointerdown', e => { const [x, y] = pos(e); if (lab.down && lab.down(x, y, W, H)) { drag = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); S.changed(); } });
    cv.addEventListener('pointermove', e => { const [x, y] = pos(e); if (drag) { lab.move && lab.move(x, y, W, H); S.changed(); } else cv.style.cursor = lab.hover && lab.hover(x, y, W, H) ? 'grab' : ''; });
    const up = () => { if (drag) { drag = false; lab.up && lab.up(); S.changed(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    // 可拖曳的地方不要讓頁面跟著捲動
    cv.addEventListener('touchstart', e => { const t = e.touches[0], [x, y] = pos(t); if (lab.hover && lab.hover(x, y, W, H)) e.preventDefault(); }, { passive: false });

    const btn = t => $(`[data-t=${t}]`, host);
    const mute = () => { if (lab.stop && lab.p.sound) { lab.stop(); S.inputs.forEach(f => f()); } }, hide = () => { if (document.hidden) mute(); };
    document.addEventListener('visibilitychange', hide);
    const setPause = v => { paused = v; if (v) mute(); btn('pause').setAttribute('aria-label', v ? '播放' : '暫停'); btn('pause').innerHTML = WL.icon(v ? 'play' : 'pause'); };
    btn('pause').onclick = () => setPause(!paused);
    const setSlow = v => { slow = v; btn('slow').setAttribute('aria-pressed', v); btn('norm').setAttribute('aria-pressed', !v); };
    btn('slow').onclick = () => setSlow(true); btn('norm').onclick = () => setSlow(false);
    btn('full').onclick = WL.fullPage;
    const key = e => {
      if (e.code === 'Space' && !/^(INPUT|BUTTON|SELECT|TEXTAREA|A|SUMMARY)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); setPause(!paused); }
    };
    addEventListener('keydown', key);

    const S = live = {
      lab, host, inputs: [],
      onTick(f) { subs.push(f); return () => { subs = subs.filter(x => x !== f); }; },
      /** 記住現在的讀數；之後數字變了，就在旁邊留著「原本是多少」 */
      was(v) { base0 = v ? Object.fromEntries(lab.readouts().map(r => [r[0], r[1]])) : null; showReadouts(); },
      slow: v => setSlow(v), pause: v => setPause(v),
      changed() { S.inputs.forEach(f => f()); showReadouts(); },
      set(p) { Object.assign(lab.p, p); lab.onParam && lab.onParam(Object.keys(p)); S.changed(); },
      mute, reset() { mute(); Object.assign(lab.p, S.base); lab.reset && lab.reset(); setPause(false); S.changed(); },
      base: Object.assign({}, lab.p),
      preset(p) { S.base = Object.assign({}, lab.p0 || lab.p, p); S.reset(); },
      destroy() { document.removeEventListener('visibilitychange', hide); cancelAnimationFrame(raf); obs.disconnect(); removeEventListener('keydown', key); lab.stop && lab.stop(); subs = []; if (live === S) live = null; },
    };
    lab.p0 = Object.assign({}, lab.p);
    if (opt.preset) S.preset(opt.preset); else lab.reset && lab.reset();
    fit(); showReadouts(); raf = requestAnimationFrame(frame);
    return S;
  };
  WL.stopStage = () => { if (live) live.destroy(); };

  /** 整個網頁全螢幕：換頁、換關都不會跳出來。瀏覽器規定一定要使用者按一下才能進去；iPhone 沒有這個功能，按鈕會藏起來 */
  const DE = document.documentElement; WL.canFull = !!(DE.requestFullscreen || DE.webkitRequestFullscreen); if (!WL.canFull) DE.classList.add('no-full');
  WL.isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  WL.fullPage = () => { if (WL.isFull()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document); const r = (DE.requestFullscreen || DE.webkitRequestFullscreen).call(DE); if (r && r.catch) r.catch(() => WL.toast('瀏覽器沒有允許全螢幕，也可以按鍵盤的 F11。')); };
  const fsc = () => { DE.classList.toggle('is-full', WL.isFull()); $$('[data-fp] span').forEach(n => { n.textContent = WL.isFull() ? '離開全螢幕' : '全螢幕'; }); }; WL.fullSync = fsc; ['fullscreenchange', 'webkitfullscreenchange'].forEach(k => document.addEventListener(k, fsc));
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-fp]')) WL.fullPage(); });

  WL.fullscreen = el => {
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (el.classList.contains('fake-full')) { el.classList.remove('fake-full'); document.body.classList.remove('locked'); return; }
    const fake = () => { el.classList.add('fake-full'); document.body.classList.add('locked'); };
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return fake();                       // iPhone 沒有網頁全螢幕，改用鋪滿畫面
    try { const r = f.call(el); if (r && r.catch) r.catch(fake); } catch (e) { fake(); }
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') { const el = $('.fake-full'); if (el) WL.fullscreen(el); } });

  // ---------- 控制面板 ----------
  WL.controls = function (host, S, only, plain) {
    const lab = S.lab; S.inputs = [];
    const head = WL.node(`<div class="row"><h2>${WL.icon('sliders')}實驗控制</h2><button type="button" class="secondary">${WL.icon('reset')}重設</button></div>`);
    $('button', head).onclick = () => S.reset(); if (!plain) host.appendChild(head);
    lab.controls.filter(c => only ? only.includes(c.key) : !c.teach).forEach(c => {
      let n;
      if (c.type === 'range') {
        n = WL.node(`<div class="ctl"><label for="c-${c.key}">${esc(c.label)}</label><output></output>
          <div class="rng"><button type="button" aria-label="${esc(c.label)}減少">−</button><input type="range" id="c-${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" style="--tc:${c.color || C.brand}"><button type="button" aria-label="${esc(c.label)}增加">+</button></div></div>`);
        const i = $('input', n), o = $('output', n), dec = (String(c.step).split('.')[1] || '').length;
        const sync = () => { const v = lab.p[c.key]; i.value = v; i.style.setProperty('--f', (v - c.min) / (c.max - c.min) * 100 + '%'); o.textContent = c.fmt ? c.fmt(v) : (+v).toFixed(dec) + ' ' + (c.unit || ''); i.setAttribute('aria-valuetext', o.textContent); };
        const put = v => S.set({ [c.key]: +clamp(v, c.min, c.max).toFixed(dec) });
        i.oninput = () => put(+i.value);
        const [a, b] = $$('button', n); a.onclick = () => put(lab.p[c.key] - c.step); b.onclick = () => put(lab.p[c.key] + c.step);
        S.inputs.push(sync);
      } else if (c.type === 'seg') {
        n = WL.node(`<div class="ctl" role="group" aria-label="${esc(c.label)}"><span class="lb">${esc(c.label)}</span><div class="seg">${c.options.map(o => `<button type="button" data-v="${o[0]}">${esc(o[1])}</button>`).join('')}</div></div>`);
        $$('button', n).forEach((b, k) => { b.onclick = () => S.set({ [c.key]: c.options[k][0] }); });
        S.inputs.push(() => $$('button', n).forEach((b, k) => b.setAttribute('aria-pressed', lab.p[c.key] === c.options[k][0])));
      } else if (c.type === 'toggle') {
        n = WL.node(`<button type="button" class="tog" role="switch"><i></i><span>${esc(c.label)}</span></button>`);
        n.onclick = () => S.set({ [c.key]: !lab.p[c.key] });
        S.inputs.push(() => n.setAttribute('aria-checked', !!lab.p[c.key]));
      } else {
        n = WL.node(`<button type="button" class="btn soft wide">${esc(c.label)}</button>`);
        n.onclick = () => { c.act(lab); S.changed(); };
      }
      host.appendChild(n);
    });
    S.inputs.forEach(f => f());
  };

  // ---------- 畫布小工具 ----------
  WL.pen = {
    text(g, s, x, y, o) {
      o = o || {}; g.font = `${o.w || 600} ${o.size || 14}px ${WL.FONT}`; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'middle';
      if (o.halo !== false) { g.lineWidth = 4; g.strokeStyle = o.halo || 'rgba(247,249,255,.95)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
      g.fillStyle = o.color || C.ink; g.fillText(s, x, y);
    },
    line(g, x1, y1, x2, y2, col, w, dash) { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = col; g.lineWidth = w || 2; g.stroke(); g.setLineDash([]); },
    /** 箭頭：從 (x1,y1) 到尖端 (x2,y2)，總長就是兩點距離；很短時箭頭跟著縮小，形狀不變 */
    arrow(g, x1, y1, x2, y2, col, w) {
      const len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) return;
      w = w || 2; const full = 6 + w * 2, k = Math.min(1, len / (full * 1.5)), h = full * k, hw = h * .58, b = w * Math.max(k, .5) / 2;
      g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1)); g.beginPath();
      g.moveTo(0, -b); g.lineTo(len - h, -b); g.lineTo(len - h, -hw); g.lineTo(len, 0); g.lineTo(len - h, hw); g.lineTo(len - h, b); g.lineTo(0, b); g.closePath();
      g.fillStyle = col; g.fill(); g.restore();
    },
    dim(g, x1, y1, x2, y2, label, col, o) {     // 尺寸線
      const a = Math.atan2(y2 - y1, x2 - x1), px = -Math.sin(a) * 6, py = Math.cos(a) * 6;
      WL.pen.line(g, x1, y1, x2, y2, col, 2); WL.pen.line(g, x1 - px, y1 - py, x1 + px, y1 + py, col, 2); WL.pen.line(g, x2 - px, y2 - py, x2 + px, y2 + py, col, 2);
      const v = Math.abs(y2 - y1) > Math.abs(x2 - x1);
      WL.pen.text(g, label, (x1 + x2) / 2 + (v ? (o && o.side || 10) : 0), (y1 + y2) / 2 + (v ? 0 : (o && o.side || -13)), { align: v ? ((o && o.side) < 0 ? 'right' : 'left') : 'center', color: col, size: 14, w: 700 });
    },
    /** 引線標註：圓點 → 折線 → 文字＋斜體符號 */
    tag(g, px, py, tx, ty, word, sym, col, align) {
      const left = align === 'right', s = left ? 1 : -1; g.font = `700 16px ${WL.FONT}`; const w = g.measureText(word).width;
      g.beginPath(); g.moveTo(tx + s * 8, ty); g.lineTo(tx + s * 26, ty); g.lineTo(px, py); g.strokeStyle = col; g.lineWidth = 1.8; g.stroke(); WL.pen.dot(g, px, py, 3.6, col);
      const x = left ? tx - w - (sym ? 17 : 0) : tx; WL.pen.text(g, word, x, ty, { size: 16, w: 700, color: col });
      if (sym) { g.font = 'italic 700 20px Georgia,"Times New Roman",serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(247,249,255,.95)'; g.strokeText(sym, x + w + 4, ty); g.fillText(sym, x + w + 4, ty); }
    },
    /** 有立體感的管狀線條：深色外緣＋主色＋亮邊 */
    tube(g, path, base, dark, light, w) { path(0); g.lineWidth = w; g.strokeStyle = dark; g.stroke(); path(-w * .06); g.lineWidth = w * .72; g.strokeStyle = base; g.stroke(); path(-w * .2); g.lineWidth = w * .2; g.strokeStyle = light; g.stroke(); },
    shadow(g, x, y, rx, ry) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(34,40,116,.24)'); q.addColorStop(1, 'rgba(34,40,116,0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fillStyle = q; g.fill(); g.restore(); },
    dot(g, x, y, r, col, ring) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (ring) { g.lineWidth = 2.5; g.strokeStyle = ring; g.stroke(); } },
    /** 時間圖上標出「現在第幾秒」：從點往下拉虛線到時間軸，軸上放一個藍色標籤 */
    now(g, x, y, y0, t) { this.line(g, x, y, x, y0, 'rgba(57,95,233,.55)', 2, [4, 5]); this.pill(g, `${(+t).toFixed(1)} 秒`, x, y0 + 14, WL.C.blue, '#fff', 13); },
    pill(g, s, x, y, bg, fg, size) {
      g.font = `700 ${size || 13}px ${WL.FONT}`; const w = g.measureText(s).width + 20, h = (size || 13) + 13;
      g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = bg; g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg || '#fff'; g.fillText(s, x, y + .5);
    },
  };
})();
;
/* js/art.js */
/*
 * art.js：線條圖示、六關情境插圖、密碼任務的房間場景（全部是原創 SVG）。
 */
(function () {
  WL.ICONS = {
    hand: '<path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.500V4a2 2 0 0 0-4 0v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15"/>',
    map: '<path d="M4 17c3-8 5-8 8 0s5 0 8-8"/><circle cx="4" cy="17" r="1.6"/><circle cx="20" cy="9" r="1.6"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9.2A1.9 1.9 0 0 0 6.200 21h11.600a1.900 1.900 0 0 0 1.700-2.800L14 9V3M7.500 15h9"/>',
    lock: '<rect x="4.500" y="10.500" width="15" height="10" rx="3"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500"/>',
    star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
    book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
    big: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20.500h8"/>',
    share: '<circle cx="5" cy="12" r="2.500"/><circle cx="18" cy="5" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M7.300 10.800L15.700 6.200M7.300 13.200l8.400 4.600"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6v.1M4.500 12v.1M4.500 18v.1"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', bulb: '<path d="M9 17.500h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.100 1 1.800h5c0-.7.400-1.300 1-1.800A6 6 0 0 0 12 3z"/>',
    sliders: '<path d="M3 7h5M13 7h8M3 17h9M17 17h4"/><circle cx="10.500" cy="7" r="2.500"/><circle cx="14.500" cy="17" r="2.500"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11.500v4.500M12 8v.1"/>',
    retry: '<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v5h5"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const B = (m, x, y, s) => WL.bird(m, `x="${x}" y="${y}" width="${s}" height="${s}"`);
  const sin = (x0, x1, y, a, l, p) => { let d = ''; for (let x = x0; x <= x1; x += 3) d += (d ? 'L' : 'M') + x + ' ' + (y - a * Math.sin((x - x0) / l * 6.283 + (p || 0))).toFixed(1); return d; };
  const wrap = s => `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
  WL.art = {
    rope: wrap(`<path d="M60 62h210M60 142h210" stroke="#C9D2EE" stroke-width="2" stroke-dasharray="3 7"/>
      <path d="${sin(66, 262, 62, 17, 98)}" fill="none" stroke="#8D97B4" stroke-width="6"/><path d="${sin(66, 262, 142, 17, 49)}" fill="none" stroke="#5547DC" stroke-width="6"/>
      ${Array.from({ length: 14 }, (_, r) => `<rect x="${274 + r % 2 * 10}" y="${26 + r * 11}" width="10" height="11" fill="#20253C"/><rect x="${284 - r % 2 * 10}" y="${26 + r * 11}" width="10" height="11" fill="#fff"/>`).join('')}
      ${B('think', 14, 30, 58)}${B('happy', 14, 110, 58)}`),
    string: wrap(`<rect x="286" y="40" width="12" height="128" rx="6" fill="#20253C"/><path d="M62 104q56 -78 112 0t112 0" fill="none" stroke="#FF793F" stroke-width="6"/><path d="M62 104q56 78 112 0t112 0" fill="none" stroke="#FF793F" stroke-width="3" stroke-dasharray="2 9" opacity=".8"/>
      <circle cx="174" cy="104" r="7" fill="#20253C" stroke="#fff" stroke-width="3"/>${B('wow', 8, 72, 66)}<path d="M160 44q14 -12 28 0M166 34q8 -7 16 0" fill="none" stroke="#FFC83D" stroke-width="4"/>`),
    tube: wrap(`<rect x="126" y="50" width="52" height="136" rx="14" fill="#fff"/><path d="M126 116h52v56a14 14 0 0 1 -14 14h-24a14 14 0 0 1 -14 -14z" fill="#5C8FF5"/><path d="M126 116h52" stroke="#2F5BD8" stroke-width="4"/>
      <path d="M126 46v126a14 14 0 0 0 14 14h24a14 14 0 0 0 14 -14V46" fill="none" stroke="#B9C3E2" stroke-width="5"/><path d="M134 24h32q12 0 12 9t-12 9h-32M178 33h34" fill="none" stroke="#20253C" stroke-width="6"/>
      <path d="M112 12q-16 20 0 42M98 4q-26 30 0 60" fill="none" stroke="#FF793F" stroke-width="5"/>${[62, 78, 94].map((y, i) => [138, 152, 166].map(x => `<circle cx="${x}" cy="${y + i}" r="2.600" fill="#5547DC"/>`).join('')).join('')}
      <path d="M192 116v-24M192 116v24M186 98l6 -7 6 7M186 134l6 7 6 -7" fill="none" stroke="#395FE9" stroke-width="4"/>${B('wow', 222, 88, 84)}`),
    light: wrap(`<path d="M0 82q20 -8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V200H0z" fill="#A9CCFF"/><path d="M0 82q20 -8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="4"/>
      <path d="M92 152L190 82" fill="none" stroke="#FF793F" stroke-width="10"/><path d="M198 84L276 140" fill="none" stroke="#FF793F" stroke-width="5" stroke-dasharray="2 12" opacity=".75"/><path d="M190 30v110" stroke="#7F8DB8" stroke-width="2.500" stroke-dasharray="5 7"/><path d="M200 74L272 30" fill="none" stroke="#FF793F" stroke-width="5" stroke-dasharray="2 12" opacity=".75"/><path d="M284 74c0 -13 20 -13 20 0c0 9 -10 9 -10 18" fill="none" stroke="#5547DC" stroke-width="5"/><circle cx="294" cy="103" r="3.500" fill="#5547DC"/>
      <g transform="rotate(-36 84 158)"><rect x="60" y="147" width="36" height="22" rx="7" fill="#20253C"/><rect x="92" y="150" width="7" height="16" rx="3" fill="#FFC83D"/></g>${B('oops', 14, 112, 72)}
      <circle cx="262" cy="174" r="5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="278" cy="158" r="3" fill="none" stroke="#fff" stroke-width="3"/>`),
    lens: wrap(`<path d="M14 150h292" stroke="#8D97B4" stroke-width="3"/><path d="M160 22q30 78 0 156q-30 -78 0 -156z" fill="#CFE0FF" stroke="#395FE9" stroke-width="4"/>
      <path d="M62 66L160 66L268 176" fill="none" stroke="#FF793F" stroke-width="4"/><path d="M62 66L268 192" fill="none" stroke="#395FE9" stroke-width="3" opacity=".6"/>${B('happy', 16, 60, 96)}
      <g transform="translate(262 150) scale(.5 -.5)">${B('happy', -50, -112, 120)}</g>`).replace('M62 66L268 192', 'M62 66L262 190'),
    slit: wrap(`<path d="M0 80h70M0 100h70M0 120h70" stroke="#FFB08C" stroke-width="5"/><path d="M82 14v52M82 82v36M82 134v52" stroke="#20253C" stroke-width="9"/>
      ${[22, 44, 66, 88, 110].map(r => `<path d="M${86 + r * .5} ${74 - r * .860}A${r} ${r} 0 0 1 ${86 + r * .5} ${74 + r * .860}" fill="none" stroke="#5547DC" stroke-width="3" opacity="${.9 - r / 150}"/><path d="M${86 + r * .5} ${126 - r * .860}A${r} ${r} 0 0 1 ${86 + r * .5} ${126 + r * .860}" fill="none" stroke="#FF793F" stroke-width="3" opacity="${.9 - r / 150}"/>`).join('')}
      <rect x="222" y="14" width="30" height="172" rx="8" fill="#12152A"/>${[34, 67, 100, 133, 166].map(y => `<rect x="224" y="${y - 7}" width="26" height="14" rx="7" fill="#FFB340"/>`).join('')}${B('think', 254, 110, 64)}`),
  };

  /** 密碼任務的房間。每個物件是可以點的按鈕（data-spot） */
  WL.room = () => {
    const spot = (i, x, y, w, h, body) => `<g class="spot" data-spot="${i}" tabindex="0" role="button" aria-label="${WL.lessons[i].vault.spot}"><rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/>${body}<g class="tag" transform="translate(${x + w - 10} ${y + 10})"><circle r="15"/><text y="5.500" text-anchor="middle">${i + 1}</text></g></g>`;
    return `<svg class="room" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <rect class="wall" width="800" height="520"/><rect class="floor" y="400" width="800" height="120"/><path class="edge" d="M0 400h800"/>
    <g class="lamp"><path d="M330 0v44" stroke-width="5"/><path d="M286 74q6 -32 44 -32t44 32z"/><circle cx="330" cy="78" r="12" class="bulb"/><path class="beam" d="M290 80L150 400H510L370 80z"/></g>
    <g class="door"><rect x="640" y="130" width="124" height="272" rx="12" class="frame"/><g class="leaf"><rect x="650" y="140" width="104" height="262" rx="8"/><circle cx="736" cy="276" r="7"/><rect x="668" y="160" width="68" height="78" rx="8" class="win"/></g></g>
    <g class="desk"><rect x="40" y="318" width="560" height="18" rx="9"/><path d="M84 336v104M556 336v104" stroke-width="12"/></g>
    <g class="shelf"><rect x="40" y="172" width="230" height="12" rx="6"/></g>
    ${spot(0, 48, 72, 104, 96, '<g fill="none" stroke="#FFB08C" stroke-width="7"><ellipse cx="100" cy="128" rx="36" ry="28"/><ellipse cx="100" cy="124" rx="28" ry="21"/><path d="M134 138q20 12 10 28"/></g>')}
    ${spot(1, 400, 178, 210, 78, '<path d="M414 176v74M598 176v74" stroke="#C9C2F7" stroke-width="8"/><path d="M414 214q18.400 -40 36.800 0t36.800 0 36.800 0 36.800 0 36.800 0" fill="none" stroke="#FFC83D" stroke-width="5"/><path d="M414 214q18.400 40 36.800 0t36.800 0 36.800 0 36.800 0 36.800 0" fill="none" stroke="#FFC83D" stroke-width="2.500" stroke-dasharray="1 7"/>')}
    ${spot(2, 60, 200, 74, 118, '<path d="M80 212v92a10 10 0 0 0 10 10h14a10 10 0 0 0 10 -10v-92" fill="rgba(255,255,255,.18)" stroke="#DCE6FF" stroke-width="5"/><path d="M83 262h28v42a8 8 0 0 1 -8 8h-12a8 8 0 0 1 -8 -8z" fill="#6FA8FF"/>')}
    ${spot(3, 176, 236, 104, 82, '<rect x="190" y="252" width="76" height="62" rx="8" fill="#8FE3DC" opacity=".92"/><path d="M174 306L212 256L250 306" fill="none" stroke="#fff" stroke-width="5"/><path d="M200 262h30" stroke="#fff" stroke-width="3" opacity=".6"/>')}
    ${spot(4, 322, 212, 128, 106, '<path d="M346 316v-30" stroke="#FFF1D6" stroke-width="14"/><path d="M346 274q-10 -14 0 -26q10 12 0 26z" fill="#FFC83D"/><path d="M412 240q20 34 0 68q-20 -34 0 -68z" fill="#BFD3FF" stroke="#fff" stroke-width="3"/><path d="M412 308v8M396 317h32" stroke="#C9C2F7" stroke-width="6"/>').replace('x="322" y="212" width="128"', 'x="322" y="262" width="128"').replace('height="106"', 'height="56"').replace('translate(440 222)', 'translate(440 272)')}
    ${spot(5, 476, 262, 118, 56, '<rect x="488" y="286" width="58" height="20" rx="8" fill="#C9C2F7"/><circle cx="502" cy="296" r="4" fill="#5547DC"/><path d="M548 296h20" stroke="#FF6B4A" stroke-width="5"/><path d="M572 272v16M572 292v8M572 304v12" stroke="#fff" stroke-width="6"/>')}
    <g class="hero-b">${B('oops', 250, 372, 120)}</g><g class="hero-a">${B('joy', 560, 360, 140)}</g></svg>`;
  };
})();
;
/* js/labs/rope.js */
/*
 * 第 1 關：繩波賽跑。兩條繩子同時起跑，比較誰的波先到終點。
 * 模型：理想繩的行進波 y(x,t) = s(t − x/v)，v = √(F/μ)；終點視為完全吸收，不畫反射波。
 * s(t) 用歷史紀錄保存，所以途中改頻率時，新的波形會從手的位置往外傳，已經在繩上的波不會突然改變。
 */
WL.labs.rope = () => {
  const { C, pen, clamp } = WL, L = 8, DT = 1 / 240, MU = { thin: .25, thick: 1 };
  const lane = () => ({ ph: 0, t: 0, h: [], arr: null, clean: true });
  let me = lane(), ref = lane(), bead = 3, beadT = 0, acc = 0, geo = null;
  const lab = {
    note: '小振幅的理想繩，上下方向放大顯示。終點視為把波完全吸收，不畫反射波。',
    p: { f: 1, F: 4, mu: 'thin', race: true, stop: 0 },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    seen: {}, warm: 2.6,
    controls: [
      { key: 'f', type: 'range', label: '手甩的頻率 f', min: .5, max: 5, step: .1, unit: 'Hz', color: C.orange },
      { key: 'F', type: 'range', label: '繩子的張力 F', min: 2, max: 16, step: 1, unit: 'N', color: C.blue },
      { key: 'mu', type: 'seg', label: '繩子粗細（線密度 μ）', options: [['thin', '細繩 0.25 kg/m'], ['thick', '粗繩 1.0 kg/m']] },
      { key: 'race', type: 'toggle', label: '和對照繩比賽' },
      { key: 'go', type: 'button', label: '重新起跑', act: l => l.go() },
    ],
    v: () => Math.sqrt(lab.p.F / MU[lab.p.mu]),
    lam: () => lab.v() / lab.p.f,
    go() { me = lane(); ref = lane(); acc = 0; },
    reset() { bead = 3; beadT = 0; lab.go(); },
    onParam(k) { if (k.includes('F') || k.includes('mu') || k.includes('race')) lab.go(); else me.clean = me.t < .25; },
    result() { if (me.arr == null || (lab.p.race && ref.arr == null)) return null; const d = me.arr - ref.arr; return { clean: me.clean, win: Math.abs(d) < .03 ? 'tie' : d < 0 ? 'me' : 'ref' }; },
    update(dt) {
      if (beadT) beadT += dt; if (beadT > 1.2) lab.seen.tap = true;
      if (lab.p.stop && me.t >= lab.p.stop) return;            // 教學用：停在指定的時刻
      acc += dt;
      const run = (o, f, v) => {
        o.t += DT; o.ph += 2 * Math.PI * f * DT; o.h.push(Math.sin(o.ph) * Math.min(1, o.t / .12)); if (o.h.length > 1700) o.h.splice(0, 200);
        if (o.arr == null && v * o.t >= L) o.arr = o.t;
      };
      while (acc > DT && !(lab.p.stop && me.t >= lab.p.stop)) { acc -= DT; run(me, lab.p.f, lab.v()); if (lab.p.race) run(ref, 1, 4); }
      const r = lab.p.race && lab.result();
      if (r) { if (r.win === 'tie' && r.clean && lab.p.f >= 1.8) lab.seen.tie = true; if (r.win === 'me') lab.seen.win = true; }
      if (beadT > 2.5) lab.seen.bead = true;
    },
    y(o, v, x) { const i = o.h.length - 1 - x / v / DT; if (i < 0) return 0; const a = Math.floor(i), k = i - a; return (o.h[a] || 0) * (1 - k) + (o.h[Math.min(a + 1, o.h.length - 1)] || 0) * k; },
    draw(g, W, H) {
      const x0 = W < 520 ? 46 : 76, x1 = W - (W < 520 ? 26 : 48), sx = (x1 - x0) / L, two = lab.p.race;
      const cy = two ? [Math.max(H * .355, 150), H * .76] : [0, H * .54], A = Math.min(H * (two ? .11 : .2), 74);
      geo = { x0, x1, sx, cy: cy[1], A };
      // 終點線
      const fx = x1, sq = 9, race = !lab.see || lab.on('front'), fh = lab.see && !two ? cy[1] + A - 60 : H - 100; if (race) for (let r = 0; r * sq < fh; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#fff' : C.ink; g.fillRect(fx - sq + c * sq, 78 + r * sq, sq, sq); }
      const one = (o, v, y0, col, name, f, mine) => {
        pen.line(g, x0, y0, x1, y0, C.line, 1.5, [4, 6]);
        const front = Math.min(L, v * o.t), th = mine && lab.p.mu === 'thick' ? 8 : 4.5;
        const path = q => { g.beginPath(); for (let x = 0; x <= L + .001; x += .03) { const X = x0 + x * sx, Y = y0 - A * lab.y(o, v, x) + q; x ? g.lineTo(X, Y) : g.moveTo(X, Y); } };
        pen.tube(g, path, col, mine ? '#3A2DB0' : '#66708F', mine ? '#A59BFF' : '#C6CEE2', th + 4);
        for (let x = .5; x < L; x += .5) pen.dot(g, x0 + x * sx, y0 - A * lab.y(o, v, x), 3.6, '#fff', col);
        const hy = y0 - A * lab.y(o, v, 0);
        WL.drawBird(g, mine ? 'happy' : 'think', x0 - (W < 520 ? 18 : 30), hy + 28, W < 520 ? 48 : 62);
        if (lab.on('front') && o.arr == null) { const X = x0 + front * sx; pen.line(g, X, y0 - A - 16, X, y0 + A + 8, C.yellow, 3); pen.pill(g, '波前', X, y0 - A - 24, C.yellow, C.ink); }
        else if (lab.on('front')) pen.pill(g, `${o.arr.toFixed(2)} 秒到達`, x1 - 62, y0 - A - 24, C.ink);
        pen.text(g, lab.on('f') ? `${name}　${f.toFixed(1)} Hz` : name, x0 + 6, y0 - A - 24, { size: 14, w: 700, color: mine ? '#4133C4' : C.muted });
      };
      if (two) one(ref, 4, cy[0], '#8D97B4', W < 520 ? '對照繩' : '對照繩（固定）', 1, false);
      one(me, lab.v(), cy[1], C.brand, '你的繩子', lab.p.f, true);
      // 橘色珠子與它走過的範圍
      const bx = x0 + bead * sx, by = cy[1] - A * lab.y(me, lab.v(), bead);
      if (lab.on('bead') || lab.see && lab.on('tap') && beadT) { pen.line(g, bx, cy[1] - A - 4, bx, cy[1] + A + 4, 'rgba(255,121,63,.4)', 3, [2, 7]); pen.dot(g, bx, by, 9, C.orange, '#fff'); } if (lab.on('beadTag') && W > 560) pen.tag(g, bx, cy[1] - A - 4, bx + 40, cy[1] - A - 24, '質點', '', '#C2491A');
      // 教學用：公尺尺規與碼表
      if (lab.see && lab.on('ruler')) { const Y = cy[1] + A + 60; pen.line(g, x0, Y, x1, Y, '#7C86A3', 2); for (let m = 0; m <= L; m++) { pen.line(g, x0 + m * sx, Y, x0 + m * sx, Y - 8, '#7C86A3', 2); pen.text(g, m + (m === L ? ' m' : ''), x0 + m * sx, Y + 14, { align: 'center', size: 13, color: C.muted }); } }
      if (lab.see && lab.on('clock')) pen.pill(g, `經過 ${me.t.toFixed(2)} 秒`, W / 2, 84, C.ink, '#fff', 16);
      // 找兩個相鄰波峰，標出波長
      const v = lab.v(), pk = []; let a = lab.y(me, v, 0), b = lab.y(me, v, .02);
      for (let x = .04; x < L && pk.length < 2; x += .02) { const c = lab.y(me, v, x); if (b > a && b >= c && b > .85) pk.push(x - .02); a = b; b = c; }
      if (pk.length === 2 && lab.on('lam')) { const Y = cy[1] + A + 22; pk.forEach(q => pen.line(g, x0 + q * sx, cy[1] - A, x0 + q * sx, Y, 'rgba(57,95,233,.35)', 1.5, [3, 4])); pen.dim(g, x0 + pk[0] * sx, Y, x0 + pk[1] * sx, Y, lab.on('lamV') ? `λ = ${lab.lam().toFixed(2)} m` : '波長 λ', C.blue, { side: 15 }); }
    },
    clock: () => me.t,
    near(x, y) { return geo && Math.abs(y - geo.cy) < geo.A + 26 && x > geo.x0 && x < geo.x1; },
    hover: (x, y) => lab.near(x, y),
    down(x, y) { if (!lab.near(x, y)) return false; lab.move(x); beadT = .001; return true; },
    move(x) { bead = clamp((x - geo.x0) / geo.sx, .1, L - .1); beadT = .001; },
    readouts: () => [['波速 v', lab.v().toFixed(2) + ' m/s', C.blue, 'v'], ['頻率 f', lab.p.f.toFixed(1) + ' Hz', '#C2491A', 'f'], ['波長 λ', lab.lam().toFixed(2) + ' m', C.brand, 'lamV']],
    describe: () => `繩波賽跑。你的繩子頻率 ${lab.p.f.toFixed(1)} 赫茲、波速 ${lab.v().toFixed(2)} 公尺每秒、波長 ${lab.lam().toFixed(2)} 公尺。`,
  };
  return lab;
};
;
/* js/labs/string.js */
/*
 * 第 2 關：駐波。左端小幅抖動、右端固定的繩。
 * 模型：弱阻尼繩的穩態解 y = Re[ a·sin(K(L−x)) / sin(KL) · e^(−iωt) ]，K = k + iα，αL = 0.08。
 * 同一個解可以精確拆成向右與向左兩列行進波。
 */
WL.labs.string = () => {
  const { C, pen } = WL, AL = .08, LMAX = 5;
  let ph = 0, fe = 1.4, geo;
  // 複數 sin(a+ib)
  const csin = (a, b) => [Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)];
  const lab = {
    note: '左手抖動的幅度很小，所以左端也可以看成波節。繩子帶有少量阻尼，擺動不會無限變大。',
    p: { f: 1.4, L: 5, v: 10, split: false, env: true, mode: 'wave', h1: 3, h2: 2, tt: 0 }, pick: null,
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    got: {}, seen: {},
    controls: [
      { key: 'f', type: 'range', label: '抖動頻率 f', min: .4, max: 6.4, step: .05, unit: 'Hz', color: C.orange },
      { key: 'L', type: 'range', label: '繩長 L', min: 2, max: 5, step: .5, unit: 'm', color: C.brand },
      { key: 'v', type: 'seg', label: '繩上的波速 v', options: [[8, '8 m/s'], [10, '10 m/s'], [12, '12 m/s']] },
      { key: 'split', type: 'toggle', label: '拆開看兩列波' },
      { key: 'env', type: 'toggle', label: '顯示擺動範圍' },
      { key: 'tt', type: 'range', label: '時間', min: 0, max: 100, step: 1, teach: true, fmt: v => v < 40 ? '還沒相遇' : v <= 60 ? '正在重疊' : '已經分開' },
    ],
    f1: () => lab.p.v / (2 * lab.p.L),
    lam: () => lab.p.v / lab.p.f,
    gain(f) { const kL = 2 * Math.PI * f / lab.p.v * lab.p.L, s = csin(kL, AL); return 1 / Math.hypot(s[0], s[1]); },
    /** 回傳目前的波腹數；沒有共振時回傳 0 */
    n() { const n = Math.round(lab.p.f / lab.f1()); return n >= 1 && lab.gain(lab.p.f) > 7.5 ? n : 0; },
    onParam(k) { if (k.includes('split') && lab.p.split) lab.seen.split = true; },
    reset() { fe = lab.p.f; ph = 0; lab.pick = null; },
    /** 教學用：兩個脈衝相向而行，任一點的位移就是兩者相加 */
    pulse(g, W, H) {
      const x0 = 56, x1 = W - 56, cy = H * .56, u = Math.min(H * .06, 34), c1 = .14 + .72 * lab.p.tt / 100, c2 = 1 - c1, b = (x, c) => Math.exp(-Math.pow((x - c) / .055, 2)), X = x => x0 + x * (x1 - x0), sgn = v => (v > 0 ? '+' : '−') + Math.abs(v) + ' cm';
      for (let k = -5; k <= 5; k++) { pen.line(g, x0, cy - k * u, x1, cy - k * u, k ? 'rgba(113,129,206,.18)' : '#8993B0', k ? 1 : 1.8); if (k % 1 === 0 && k) pen.text(g, (k > 0 ? '+' : '−') + Math.abs(k), x0 - 12, cy - k * u, { align: 'right', size: 13, color: C.muted }); }
      pen.text(g, 'cm', x0 - 12, cy - 5 * u - 22, { align: 'right', size: 13, color: C.muted });
      const cv = (f, col, w, d) => { g.beginPath(); for (let i = 0; i <= 240; i++) { const x = i / 240, Y = cy - f(x) * u; i ? g.lineTo(X(x), Y) : g.moveTo(X(x), Y); } g.setLineDash(d || []); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
      const f1 = x => lab.p.h1 * b(x, c1), f2 = x => lab.p.h2 * b(x, c2), over = Math.abs(c1 - c2) < .03;
      if (lab.on('sum') || !over) pen.tube(g, q => { g.beginPath(); for (let i = 0; i <= 240; i++) { const x = i / 240, Y = cy - (f1(x) + f2(x)) * u + q; i ? g.lineTo(X(x), Y) : g.moveTo(X(x), Y); } }, C.brand, '#3A2DB0', '#A59BFF', 8);
      cv(f1, C.blue, 3, [7, 6]); cv(f2, C.orange, 3, [7, 6]);
      const lab1 = (c, h, col, dir, dx) => { const Y = cy - h * u; pen.text(g, `${sgn(h)} ${dir > 0 ? '→' : '←'}`, X(c) + dx, Y + (h > 0 ? -18 : 20), { align: 'center', color: col, w: 700, size: 15 }); };
      lab1(c1, lab.p.h1, C.blue, 1, over ? -46 : 0); lab1(c2, lab.p.h2, '#C2491A', -1, over ? 46 : 0);
      if (over && lab.on('sum')) pen.pill(g, `相加：${sgn(lab.p.h1 + lab.p.h2)}`, W / 2, 96, C.yellow, C.ink, 16);
    },
    update(dt) { fe += (lab.p.f - fe) * Math.min(1, dt * 9); ph += 2 * Math.PI * fe * dt; if (Math.abs(fe - lab.p.f) < .02) { const n = lab.n(); if (n) { lab.got[n] = 1; if (lab.p.split) lab.seen.splitRes = true; } } },
    amp(x, a) {            // 複振幅：總和、向右、向左
      const { L, v } = lab.p, k = 2 * Math.PI * fe / v, al = AL / L, d = L - x, D = csin(k * L, AL), m2 = D[0] * D[0] + D[1] * D[1];
      const div = z => [a * (z[0] * D[0] + z[1] * D[1]) / m2, a * (z[1] * D[0] - z[0] * D[1]) / m2];
      // sin z = (e^{iz} − e^{−iz})/2i；e^{iK d} 隨時間因子 e^{−iωt} 向右傳
      const e = (s) => { const r = Math.exp(-s * al * d), t = s * k * d; return [r * Math.cos(t), r * Math.sin(t)]; };
      const p1 = e(1), p2 = e(-1);                       // e^{iKd}、e^{−iKd}
      const A = div([p1[1] / 2, -p1[0] / 2]), B = div([-p2[1] / 2, p2[0] / 2]);
      return { s: [A[0] + B[0], A[1] + B[1]], left: A, right: B };
    },
    draw(g, W, H) {
      if (lab.p.mode === 'pulse') return lab.pulse(g, W, H);
      const pad = W < 520 ? 44 : 74, sx = (W - pad * 2) / LMAX, x0 = pad, xe = x0 + lab.p.L * sx, cy = H * .49, a = Math.min(H * .024, 11), re = z => z[0] * Math.cos(ph) + z[1] * Math.sin(ph);
      geo = { x0, sx, cy };
      const curve = (fn, col, w, dash) => { g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, X = x0 + x * sx, Y = cy - fn(lab.amp(x, a)); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
      const n = Math.abs(fe - lab.p.f) < .05 ? lab.n() : 0;
      pen.line(g, x0, cy, xe, cy, C.line, 1.5, [4, 6]);
      if (lab.p.env) {
        g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, m = Math.hypot(...lab.amp(x, a).s); i ? g.lineTo(x0 + x * sx, cy - m) : g.moveTo(x0, cy - m); }
        for (let i = 200; i >= 0; i--) { const x = lab.p.L * i / 200; g.lineTo(x0 + x * sx, cy + Math.hypot(...lab.amp(x, a).s)); }
        g.fillStyle = n ? 'rgba(255,200,61,.28)' : 'rgba(85,71,220,.08)'; g.fill();
      }
      if (lab.p.split) { curve(z => re(z.right), C.blue, 2.5, [7, 6]); pen.text(g, '往右的波', x0 + 6, 78, { color: C.blue, size: 14, w: 700 }); if (lab.p.split !== 'R') { curve(z => re(z.left), C.orange, 2.5, [7, 6]); pen.text(g, '往左的波', x0 + 86, 78, { color: '#C2491A', size: 14, w: 700 }); if (lab.on('sum')) pen.text(g, '兩列相加', x0 + 166, 78, { color: C.brand, size: 14, w: 700 }); } }
      if (lab.on('sum')) pen.tube(g, q => { g.beginPath(); for (let i = 0; i <= 200; i++) { const x = lab.p.L * i / 200, X = x0 + x * sx, Y = cy - re(lab.amp(x, a).s) + q; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } }, C.brand, '#3A2DB0', '#A59BFF', 9);
      // 柱子與手
      { const pg = g.createLinearGradient(xe - 2, 0, xe + 16, 0); pg.addColorStop(0, '#C9501F'); pg.addColorStop(.35, '#FFB47C'); pg.addColorStop(.7, '#F26B30'); pg.addColorStop(1, '#A33B18'); pen.shadow(g, xe + 7, cy + 74, 34, 8); g.fillStyle = pg; g.beginPath(); g.roundRect(xe - 2, cy - 66, 18, 138, 7); g.fill(); }
      WL.drawBird(g, n ? 'joy' : 'think', x0 - (W < 520 ? 16 : 26), cy - re(lab.amp(0, a).s) + 30, W < 520 ? 50 : 66);
      if (n) {
        const half = lab.lam() / 2, nodes = []; for (let m = 0; m <= n; m++) nodes.push(xe - m * half * sx);
        if (lab.on('node')) nodes.forEach(X => pen.dot(g, X, cy, 6, C.ink, '#fff'));
        const yb = cy + Math.min(H * .3, 150);
        if (lab.on('half')) pen.dim(g, nodes[1], yb, nodes[0], yb, lab.on('lamV') ? `λ/2 = ${half.toFixed(2)} m` : '？', C.blue, { side: 15 });
        if (lab.on('node') && lab.see) pen.text(g, '波腹', nodes[1] + half * sx / 2, cy - Math.min(H * .3, 150) + 44, { align: 'center', size: 14, w: 700, color: '#8A5A00' });
        if (lab.on('node') && sx * half > 60) pen.text(g, '波節', nodes[n > 1 ? 1 : 0] - (n > 1 ? 0 : 14), cy + 19, { align: 'center', size: 13, w: 700 });
        if (lab.on('n')) pen.pill(g, `${n} 個波腹`, (x0 + xe) / 2, cy - Math.min(H * .3, 150), C.yellow, C.ink, 15);
      } else if (lab.on('n')) pen.text(g, '擺動很小，換個頻率試試', (x0 + xe) / 2, cy - Math.min(H * .28, 130), { align: 'center', color: C.muted, size: 15 });
      if (lab.see && lab.on('len')) pen.dim(g, x0, H - 40, xe, H - 40, `繩長 L = ${lab.p.L.toFixed(1)} m`, C.muted, { side: -14 });
      if (lab.pick != null) { const X = x0 + lab.pick * sx, Y = cy - re(lab.amp(lab.pick, a).s); pen.line(g, X, cy - 90, X, cy + 90, 'rgba(255,121,63,.45)', 3, [2, 7]); pen.dot(g, X, Y, 10, C.orange, '#fff'); }
      if (!lab.on('got')) return;
      // 收集圖鑑
      const m = 6, bw = Math.min(74, (W - 24) / m - 6), bx = (W - m * (bw + 6)) / 2, by = H - 48;
      for (let i = 1; i <= m; i++) {
        const X = bx + (i - 1) * (bw + 6); g.beginPath(); g.roundRect(X, by, bw, 38, 12); g.fillStyle = lab.got[i] ? '#fff' : 'rgba(255,255,255,.45)'; g.fill(); g.lineWidth = i === n ? 3 : 1.5; g.strokeStyle = i === n ? C.orange : lab.got[i] ? C.brandSoft : C.line; g.stroke();
        if (lab.got[i]) { [1, -1].forEach(s => { g.beginPath(); for (let q = 0; q <= 40; q++) { const u = q / 40; const Y = by + 19 - s * 10 * Math.sin(Math.PI * i * u); q ? g.lineTo(X + 8 + u * (bw - 16), Y) : g.moveTo(X + 8, Y); } g.strokeStyle = C.brand; g.lineWidth = 2; g.stroke(); }); }
        else pen.text(g, String(i), X + bw / 2, by + 20, { align: 'center', color: '#7C86A3', size: 15, halo: false });
      }
      pen.text(g, '找到的波形', bx + 2, by - 13, { size: 13, color: C.muted });
    },
    /** 點到的位置是波節（'node'）、波腹（'anti'）還是中間 */
    where() { const n = lab.n(); if (!n || lab.pick == null) return null; const h = lab.lam() / 2, r = ((lab.p.L - lab.pick) / h) % 1, d = Math.min(r, 1 - r); return d < .13 ? 'node' : Math.abs(r - .5) < .17 ? 'anti' : 'mid'; },
    hover: (x, y) => lab.p.mode === 'wave' && lab.see && lab.on('pick') && geo && Math.abs(y - geo.cy) < 130 && x >= geo.x0 - 8 && x <= geo.x0 + lab.p.L * geo.sx + 8,
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x); return true; },
    move(x) { lab.pick = WL.clamp((x - geo.x0) / geo.sx, 0, lab.p.L); },
    readouts: () => { const n = lab.n(); return [['頻率 f', lab.p.f.toFixed(2) + ' Hz', '#C2491A', 'f'], ['波長 λ', lab.lam().toFixed(2) + ' m', C.brand, 'lamV'], ['波腹數', n ? n + ' 個' : '還沒成形', C.blue, 'n']]; },
    describe: () => { const n = lab.n(); return `兩端固定的繩，長 ${lab.p.L} 公尺，抖動頻率 ${lab.p.f.toFixed(2)} 赫茲，` + (n ? `形成 ${n} 個波腹的駐波。` : '沒有形成明顯的駐波。'); },
  };
  return lab;
};
;
/* js/labs/tube.js */
/*
 * 第 3 關：共鳴空氣柱。拖曳水面改變空氣柱長度，真的聽見聲音變大。
 * 模型：一端封閉的空氣柱，管口強度 ∝ 1/|cos(Kℓ)|（含弱阻尼），共鳴在 ℓ = mλ/4（m 奇數），忽略管口修正。
 */
WL.labs.tube = () => {
  const { C, pen, clamp } = WL, V = 342, TOP = 1;
  let ph = 0, geo, hold = 0, ac, osc, vol, le = .06;
  const lab = {
    note: '聲速以 342 m/s 計算，忽略管口修正。小圓點代表空氣，振動幅度和快慢都是示意。',
    p: { f: 342, l: .06, sound: false, wave: true },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    marks: { 342: [], 456: [], 684: [] }, seen: {},
    controls: [
      { key: 'l', type: 'range', label: '空氣柱長度 ℓ', min: .02, max: 1, step: .005, color: C.blue, fmt: v => (v * 100).toFixed(1) + ' cm' },
      { key: 'f', type: 'seg', label: '音叉頻率 f', options: [[342, '342 Hz'], [456, '456 Hz'], [684, '684 Hz']] },
      { key: 'sound', type: 'toggle', label: '開啟聲音（請先把音量調小）' },
      { key: 'wave', type: 'toggle', label: '顯示空氣的振動幅度' },
    ],
    lam: () => V / lab.p.f,
    loud(l) { const k = 2 * Math.PI / lab.lam(), x = k * l, b = .04 + .12 * l; return 1 - Math.exp(-1 / Math.hypot(Math.cos(x) * Math.cosh(b), Math.sin(x) * Math.sinh(b)) / 5); },
    /** 目前位置是第幾個共鳴點（1、2、3…），不是則回傳 0 */
    which(l) { const q = lab.lam() / 4, m = Math.round((l / q - 1) / 2); return m >= 0 && Math.abs(l - (2 * m + 1) * q) < .0085 ? m + 1 : 0; },
    reset() { le = lab.p.l; hold = 0; },
    onParam(k) { hold = 0; if (k.includes('sound')) lab.p.sound ? lab.play() : lab.stop(); },
    play() {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); osc = ac.createOscillator(); vol = ac.createGain(); vol.gain.value = 0; osc.type = 'sine'; osc.frequency.value = lab.p.f; osc.connect(vol).connect(ac.destination); osc.start();
      } catch (e) { lab.p.sound = false; }
    },
    stop() { try { if (osc) { const o = osc; vol.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => o.stop(), 160); } } catch (e) {} osc = null; lab.p.sound = false; },
    update(dt) {
      ph += 2 * Math.PI * 1.1 * dt; le += (lab.p.l - le) * Math.min(1, dt * 14);
      if (osc) { osc.frequency.setTargetAtTime(lab.p.f, ac.currentTime, .02); vol.gain.setTargetAtTime(.004 + .22 * Math.pow(lab.loud(le), 3), ac.currentTime, .05); }
      const w = lab.which(lab.p.l); hold = w ? hold + dt : 0;
      if (hold > .3) { const m = lab.marks[lab.p.f], v = (2 * w - 1) * lab.lam() / 4; if (!m.includes(v)) { m.push(v); m.sort((a, b) => a - b); } }
    },
    count: f => lab.marks[f].length,
    draw(g, W, H) {
      const s = W < 520, top = 128, bot = H - 24, sc = (bot - top) / TOP, tw = clamp(W * .13, 56, 96), cx = s ? W * .34 : W * .36, xl = cx - tw / 2, xr = cx + tw / 2, wy = top + le * sc, A = lab.loud(le), k = 2 * Math.PI / lab.lam();
      geo = { top, sc, cx, wy, tw };
      // 水
      g.save(); g.beginPath(); g.roundRect(xl, top - 4, tw, bot - top + 4, [0, 0, 20, 20]); g.clip(); g.fillStyle = '#fff'; g.fillRect(xl, top - 4, tw, H);
      const wg = g.createLinearGradient(0, wy, 0, bot); wg.addColorStop(0, '#8FC1FF'); wg.addColorStop(1, '#4D7DF0'); g.fillStyle = wg; g.fillRect(xl, wy, tw, bot - wy);
      // 駐波振幅範圍
      if (lab.p.wave) {
        g.beginPath(); const am = tw * .46 * A; for (let i = 0; i <= 80; i++) { const y = top + (wy - top) * i / 80, m = am * Math.abs(Math.sin(k * (le - (y - top) / sc))); i ? g.lineTo(cx + m, y) : g.moveTo(cx + m, y); } for (let i = 80; i >= 0; i--) { const y = top + (wy - top) * i / 80; g.lineTo(cx - am * Math.abs(Math.sin(k * (le - (y - top) / sc))), y); } g.fillStyle = 'rgba(255,200,61,.42)'; g.fill();
      }
      // 空氣分子：上下振動，水面處不動、管口最大
      for (let i = 0; ; i++) { const y = top + 6 + i * 13; if (y > wy - 4) break; const d = le - (y - top) / sc, dy = 9 * A * Math.sin(k * d) * Math.sin(ph); for (let j = 0; j < 4; j++) pen.dot(g, xl + tw * (.17 + .22 * j) + ((i * 37 + j * 23) % 7 - 3), y + dy, 2.6, C.brand); }
      g.restore();
      g.strokeStyle = '#B9C3E2'; g.lineWidth = 4; g.beginPath(); g.moveTo(xl, top - 8); g.lineTo(xl, bot - 20); g.quadraticCurveTo(xl, bot, xl + 20, bot); g.lineTo(xr - 20, bot); g.quadraticCurveTo(xr, bot, xr, bot - 20); g.lineTo(xr, top - 8); g.stroke();
      // 刻度尺
      for (let c = 0; c <= 100; c += 10) { const y = top + c / 100 * sc; pen.line(g, xl - 16, y, xl - 7, y, '#7C86A3', 2); if (c % 20 === 0) pen.text(g, c + '', xl - 21, y, { align: 'right', size: 13, color: C.muted }); }
      pen.text(g, 'cm', xl - 21, top - 18, { align: 'right', size: 13, color: C.muted });
      // 音叉
      const fy = top - 32, sh = Math.sin(ph * 5) * 2.2; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 34 + 24, fy); g.lineTo(cx + 34, fy); g.stroke();
      g.beginPath(); g.moveTo(cx - 24, fy - 11 - sh); g.lineTo(cx + 24, fy - 11); g.quadraticCurveTo(cx + 36, fy - 11, cx + 36, fy); g.quadraticCurveTo(cx + 36, fy + 11, cx + 24, fy + 11); g.lineTo(cx - 24, fy + 11 + sh); g.stroke();
      pen.text(g, lab.p.f + ' Hz', cx + 66, fy, { size: 14, w: 700 });
      // 聲音大小
      const mx = s ? W * .78 : W * .74, my = H * .43, big = A > .72;
      for (let i = 0; i < 4; i++) { const on = A > [.1, .35, .55, .75][i]; g.beginPath(); g.arc(cx + tw * .3, top - 26, 46 + i * 13, -.5, -1.2, true); g.strokeStyle = on ? C.orange : 'rgba(255,121,63,.14)'; g.lineWidth = 5; if (!s || i < 3) g.stroke(); }
      WL.drawBird(g, big ? 'wow' : 'think', mx + (big ? Math.sin(ph * 9) * 2 : 0), my + 44, s ? 76 : 116);
      const bw = s ? 100 : 160; g.beginPath(); g.roundRect(mx - bw / 2, my + 60, bw, 14, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.roundRect(mx - bw / 2, my + 60, Math.max(14, bw * Math.min(1, A * 1.04)), 14, 7); g.fillStyle = big ? C.orange : C.brandSoft; g.fill();
      pen.text(g, big ? (lab.see && !lab.on('marks') ? '好大聲！' : '共鳴！好大聲') : '聲音很小', mx, my + 92, { align: 'center', w: 700, size: 15, color: big ? '#B23F12' : C.muted });
      if (lab.see && lab.on('ends')) { pen.tag(g, xr - 4, top + 4, xr + (s ? 30 : 44), top + 2, '管口', '', '#C2491A'); pen.tag(g, xr - 4, wy, xr + (s ? 34 : 62), wy + (s ? 32 : -30), '水面', '', C.blue); }
      // 水面把手
      pen.line(g, xl - 4, wy, xr + 6, wy, '#2F5BD8', 3); pen.dot(g, xr + 18, wy, 13, C.blue, '#fff'); pen.arrow(g, xr + 18, wy, xr + 18, wy - 7, '#fff', 1.6); pen.arrow(g, xr + 18, wy, xr + 18, wy + 7, '#fff', 1.6);
      // 找到的位置
      const M = lab.on('marks') ? lab.marks[lab.p.f] : []; M.forEach((v, i) => { const y = top + v * sc; pen.line(g, xl + 2, y, xr - 2, y, C.orange, 2.5, [5, 5]); g.beginPath(); g.moveTo(xl - 3, y); g.lineTo(xl - 13, y - 6); g.lineTo(xl - 13, y + 6); g.fillStyle = C.orange; g.fill(); if (lab.on('num')) pen.text(g, (v * 100).toFixed(1), xr + 38, y, { size: 14, w: 700, color: '#B23F12' }); });
      const adj = M.findIndex((v, i) => i && Math.abs(v - M[i - 1] - lab.lam() / 2) < .001);
      if (adj > 0 && !s && lab.on('gap')) pen.dim(g, xr + 84, top + M[adj - 1] * sc, xr + 84, top + M[adj] * sc, `差 ${((M[adj] - M[adj - 1]) * 100).toFixed(1)} cm`, C.blue);
    },
    hover: (x, y) => geo && Math.abs(y - geo.wy) < 30 && Math.abs(x - geo.cx) < geo.tw / 2 + 40,
    down(x, y) { if (Math.abs(x - geo.cx) > geo.tw / 2 + 40 || y < geo.top - 12) return false; lab.move(x, y); return true; },
    move(x, y) { lab.p.l = clamp(Math.round((y - geo.top) / geo.sc / .005) * .005, .02, 1); hold = 0; },
    readouts: () => [['空氣柱長度 ℓ', (lab.p.l * 100).toFixed(1) + ' cm', C.blue, 'l'], ['這支音叉的波長 λ', (lab.lam() * 100).toFixed(1) + ' cm', C.brand, 'lamV'], ['找到的大聲位置', lab.count(lab.p.f) + ' 個', '#C2491A', 'cnt']],
    describe: () => `共鳴管，音叉 ${lab.p.f} 赫茲，空氣柱長 ${(lab.p.l * 100).toFixed(1)} 公分，${lab.which(lab.p.l) ? '正在共鳴，聲音很大' : '聲音很小'}。`,
  };
  return lab;
};
;
/* js/labs/light.js */
/*
 * 第 4 關：折射與全反射。拖曳光源改變入射角。
 * 模型：司乃耳定律；反射光的亮度用非偏振光的菲涅耳反射率。光線上的橫紋間隔 ∝ 波長、移動速度 ∝ 光速。
 */
WL.labs.light = () => {
  const { C, pen, clamp } = WL, R = Math.PI / 180;
  const MED = { air: ['空氣', 1, '#FBFCFF'], water: ['水', 1.33, '#CFE4FF'], glass: ['玻璃', 1.5, '#DCD8FB'], diamond: ['鑽石', 2.4, '#C9F0EE'] };
  const opts = Object.entries(MED).map(([k, m]) => [k, `${m[0]} ${m[1].toFixed(m[1] === 1 || m[1] === 2.4 || m[1] === 1.5 ? 1 : 2)}`]);
  let t = 0, geo, hold = 0, shine = 0;
  const lab = {
    note: '光束上白色橫紋的間隔代表波長，移動的快慢代表光速，兩者都是示意比例。反射光的亮度依實際比例變化。',
    p: { a: 25, top: 'air', bot: 'water', from: 'bot', march: false },
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    seen: {}, targets: null, hit: 0,
    controls: [
      { key: 'a', type: 'range', label: '入射角（從法線量）', min: 0, max: 85, step: .5, color: C.orange, fmt: v => v.toFixed(1) + '°' },
      { key: 'from', type: 'seg', label: '光從哪裡來', options: [['bot', '下方射出'], ['top', '上方射出']] },
      { key: 'top', type: 'seg', label: '上方的介質（折射率 n）', options: opts },
      { key: 'bot', type: 'seg', label: '下方的介質（折射率 n）', options: opts },
    ],
    calc() {
      const up = lab.p.from === 'bot', n1 = MED[up ? lab.p.bot : lab.p.top][1], n2 = MED[up ? lab.p.top : lab.p.bot][1], s = n1 * Math.sin(lab.p.a * R) / n2, tir = s > 1;
      let ref = 1, b = null;
      if (!tir) { b = Math.asin(s) / R; const c1 = Math.cos(lab.p.a * R), c2 = Math.cos(b * R), rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2), rp = (n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1); ref = (rs * rs + rp * rp) / 2; }
      return { n1, n2, tir, b, ref, tc: n1 > n2 ? Math.asin(n2 / n1) / R : null, m1: MED[up ? lab.p.bot : lab.p.top][0], m2: MED[up ? lab.p.top : lab.p.bot][0] };
    },
    reset() { hold = 0; lab.hit = 0; },
    update(dt) {
      t += dt; shine = Math.max(0, shine - dt); const c = lab.calc();
      if (c.tir) { lab.seen.tir = true; if (c.n1 === 2.4 && c.n2 === 1 && lab.p.a < 30) lab.seen.diamond = true; }
      if (c.n1 < c.n2 && lab.p.a >= 75) lab.seen.reverse = true;
      const T = lab.targets && lab.targets[lab.hit];
      if (T) { const ok = T.kind === 'r' ? c.tir && Math.abs(lab.p.a - T.ang) < 1.3 : !c.tir && Math.abs(c.b - T.ang) < 1.6; hold = ok ? hold + dt : 0; if (hold > .5) { lab.hit++; hold = 0; shine = .8; } }
    },
    /** 手牽手的隊伍走進沙灘：先踩到沙子的那一端先變慢，整排就轉彎（和光的折射用同一組角度） */
    march(g, W, H) {
      const cy = H * .5, a = lab.p.a * R, k = 1 / 1.7, b = Math.asin(Math.sin(a) * k), d1 = [Math.sin(a), Math.cos(a)], d2 = [Math.sin(b), Math.cos(b)], q = [Math.cos(a), -Math.sin(a)], sp = W < 520 ? 24 : 34, n = 5, gap = sp * 2.300, v = 46;
      g.fillStyle = '#DDE2EE'; g.fillRect(0, 0, W, cy); g.fillStyle = '#F6E3B8'; g.fillRect(0, cy, W, H - cy); for (let i = 0; i < 90; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, cy + 8 + (i * 104729) % 991 / 991 * (H - cy), 1.8, '#D9B877'); pen.line(g, 0, cy, W, cy, '#B79A5E', 3);
      pen.text(g, '柏油路：走得快', W - 16, cy - (W < 520 ? 76 : 20), { align: 'right', size: 15, w: 700 }); pen.text(g, '沙灘：走得慢', W < 520 ? 16 : W - 16, cy + (W < 520 ? 60 : 22), { align: W < 520 ? 'left' : 'right', size: 15, w: 700 });
      const L = H * 1.05, X0 = W * .5 - d1[0] * L * .5, Y0 = cy - d1[1] * L * .5, T = Math.ceil(L * 1.5 / gap);
      for (let r = 0; r < T; r++) { const s = (t * v + r * gap) % (T * gap), P = []; for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * sp, x = X0 + q[0] * o, y = Y0 + q[1] * o, hit = (cy - y) / d1[1]; P.push(s < hit ? [x + d1[0] * s, y + d1[1] * s, 0] : [x + d1[0] * hit + d2[0] * (s - hit) * k, cy + d2[1] * (s - hit) * k, 1]); } g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = C.brand; g.lineWidth = 4; g.stroke(); P.forEach(p => pen.dot(g, p[0], p[1], 7.5, p[2] ? C.orange : '#fff', C.brand)); }
    },
    draw(g, W, H) {
      if (lab.p.march) return lab.march(g, W, H);
      const cx = W / 2, cy = H * .5, up = lab.p.from === 'bot', sg = up ? 1 : -1, c = lab.calc(), len = Math.min(W * .46, H * (W < 520 ? .28 : .42)), a = lab.p.a * R;
      g.fillStyle = MED[lab.p.top][2]; g.globalAlpha = .82; g.fillRect(0, 0, W, cy); g.fillStyle = MED[lab.p.bot][2]; g.fillRect(0, cy, W, H - cy); g.globalAlpha = 1;
      pen.line(g, 0, cy, W, cy, '#7F8DB8', 3); pen.line(g, cx, cy - len * 1.02, cx, cy + len * 1.02, '#8993B0', 1.8, [6, 7]);
      pen.text(g, '法線', cx + 8, cy + sg * len * .98, { size: 13, color: C.muted, halo: false });
      const nm = (m, y) => { pen.text(g, m[0], W - 16, y, { align: 'right', size: 17, w: 800, halo: false }); pen.text(g, WL.WORD_PATH ? (m[1] > 1 ? '光跑得比較慢' : '光跑得比較快') : 'n = ' + m[1], W - 16, y + 20, { align: 'right', size: 14, color: C.muted, halo: false }); };
      if (lab.see && lab.on('q')) { const z = 90 - lab.p.a, A = Math.PI / 2; g.beginPath(); g.arc(cx, cy, 74, sg > 0 ? A : -A, sg > 0 ? A + lab.p.a * R : -A - lab.p.a * R, sg < 0); g.strokeStyle = '#B23F12'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(cx, cy, 96, sg > 0 ? A + lab.p.a * R : -A - lab.p.a * R, Math.PI, sg < 0); g.strokeStyle = C.brand; g.stroke(); const T = (th, r, s, c) => pen.text(g, s, cx - Math.sin(th * R) * r, cy + sg * Math.cos(th * R) * r, { align: 'center', w: 800, size: 20, color: c }); T(lab.p.a / 2, 104, '甲', '#B23F12'); T(lab.p.a + z / 2, 124, '乙', C.brand); }
      nm(MED[lab.p.top], 74); nm(MED[lab.p.bot], H - 82);
      const src = [cx - len * Math.sin(a), cy + sg * len * Math.cos(a)], rfl = [cx + len * Math.sin(a), src[1]];
      geo = { cx, cy, sg, len, src };
      if (c.tc != null && c.tc < 85 && lab.on('tc')) {   // 臨界角參考線
        const q = c.tc * R; pen.line(g, cx - 34 * Math.sin(q), cy + sg * 34 * Math.cos(q), cx - len * Math.sin(q), cy + sg * len * Math.cos(q), 'rgba(178,63,18,.55)', 2, [3, 6]);
        if (Math.abs(c.tc - lab.p.a) > 9) pen.text(g, `臨界角 ${c.tc.toFixed(1)}°`, cx - len * 1.02 * Math.sin(q), cy + sg * (len * 1.02 * Math.cos(q) + 12), { align: 'center', size: 13, color: '#B23F12', w: 700, halo: 'rgba(255,255,255,.7)' });
      }
      // 光束＋移動的波紋
      const beam = (x1, y1, x2, y2, n, al, off) => {
        if (al < .015) return; const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        g.globalAlpha = Math.pow(al, .45); g.lineCap = 'butt'; pen.line(g, x1, y1, x2, y2, C.orange, 12); g.lineCap = 'round';
        g.globalAlpha *= .95; const lm = 46 / n, f = 1.5;                       // 頻率相同，波長與速度都 ∝ 1/n
        for (let d = ((t * f + (off || 0)) % 1) * lm; d < L; d += lm) pen.line(g, x1 + ux * d - uy * 6, y1 + uy * d + ux * 6, x1 + ux * d + uy * 6, y1 + uy * d - ux * 6, '#fff', 2.5);
        g.globalAlpha = 1;
      };
      const ph0 = -len / (46 / c.n1);                        // 讓波紋在界面兩側相位相接
      beam(src[0], src[1], cx, cy, c.n1, 1, 0); beam(cx, cy, rfl[0], rfl[1], c.n1, lab.see && lab.on('r') ? Math.max(.3, c.ref) : c.ref, -ph0);
      if (lab.see && lab.on('str') && !c.tir) { pen.line(g, cx, cy, cx + len * Math.sin(a), cy - sg * len * Math.cos(a), '#5B6685', 2.5, [8, 7]); pen.text(g, '原本的方向', cx + len * (W < 520 ? .55 : .9) * Math.sin(a) + 8, cy - sg * len * (W < 520 ? .55 : .9) * Math.cos(a), { size: 14, w: 700, color: '#5B6685' }); }
      let out = null; if (!c.tir) { const b = c.b * R; out = [cx + len * Math.sin(b), cy - sg * len * Math.cos(b)]; beam(cx, cy, out[0], out[1], c.n2, 1 - c.ref, -ph0); }
      // 角度弧
      const arc = (th, dir, vert, r, col, s, k) => { if (th < 2 || !lab.on(k)) return; const b0 = vert > 0 ? Math.PI / 2 : -Math.PI / 2, e = b0 - dir * vert * th * R; g.beginPath(); g.arc(cx, cy, r, b0, e, dir * vert > 0); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); const wide = th >= 16, rr = wide ? WL.clamp(32 / Math.tan(th * .5 * R), r + 24, len * .72) : 118, mid = b0 - dir * vert * (wide ? th * .5 : th + 17) * R; pen.text(g, s, cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr, { align: 'center', w: 800, size: 15, color: col, halo: 'rgba(255,255,255,.8)' }); };
      arc(lab.p.a, -1, sg, 46, '#B23F12', lab.p.a.toFixed(1) + '°', 'a');
      if (lab.see) arc(lab.p.a, 1, sg, 58, '#1B7F57', lab.p.a.toFixed(1) + '°', 'r');
      if (!c.tir) arc(c.b, 1, -sg, 46, C.blue, c.b.toFixed(1) + '°', 'b'); else if (lab.on('tir')) pen.pill(g, '全反射！光出不去', cx, cy - sg * 42, '#B23F12', '#fff', 16);
      // 光源
      g.save(); g.translate(src[0], src[1]); g.rotate(Math.atan2(cy - src[1], cx - src[0])); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-34, -13, 42, 26, 9); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.roundRect(4, -9, 7, 18, 3); g.fill(); g.restore();
      // 目標星星
      const T = lab.targets && lab.targets[lab.hit];
      if (T || (shine && lab.targets)) { const q = T || lab.targets[lab.hit - 1], b = q.ang * R, X = cx + (len + 6) * Math.sin(b), Y = cy + (q.kind === 'r' ? 1 : -1) * sg * (len + 6) * Math.cos(b), rr = 17 + (shine ? 12 * shine : Math.sin(t * 4) * 1.5); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? rr * .48 : rr, z = i * Math.PI / 5 - Math.PI / 2; g.lineTo(X + r * Math.cos(z), Y + r * Math.sin(z)); } g.closePath(); g.fillStyle = C.yellow; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.stroke(); }
    },
    hover: (x, y) => geo && Math.hypot(x - geo.src[0], y - geo.src[1]) < 44,
    down(x, y) { if (!(x < geo.cx + 10 && (y - geo.cy) * geo.sg > 0)) return false; lab.move(x, y); return true; },
    move(x, y) { const th = Math.atan2(Math.max(0, geo.cx - x), Math.max(.001, (y - geo.cy) * geo.sg)) / R; lab.p.a = clamp(Math.round(th * 2) / 2, 0, 85); },
    readouts: () => { const c = lab.calc(); return [['入射角', lab.p.a.toFixed(1) + '°', '#C2491A', 'a'], ...(lab.see ? [['反射角', lab.p.a.toFixed(1) + '°', '#1B7F57', 'r']] : []), ['折射角', c.tir ? '沒有折射光' : c.b.toFixed(1) + '°', C.blue, 'b'], ['臨界角', c.tc == null ? '這個方向沒有' : c.tc.toFixed(1) + '°', C.brand, 'tc']]; },
    describe: () => { const c = lab.calc(); return `光由${c.m1}射向${c.m2}，入射角 ${lab.p.a} 度，` + (c.tir ? '發生全反射。' : `折射角 ${c.b.toFixed(1)} 度。`); },
  };
  return lab;
};
;
/* js/labs/lens.js */
/*
 * 第 5 關：薄透鏡成像。拖曳水宮鳥改變物距。
 * 模型：薄透鏡公式 1/p + 1/q = 1/f，近軸光線；凹透鏡取 f < 0。
 */
WL.labs.lens = () => {
  const { C, pen, clamp } = WL, X = 80, HO = 10;
  let t = 0, geo, dx = 0;
  const lab = {
    note: '薄透鏡與近軸光線的理想情形。上下和左右的比例不同，光線的交點仍然正確。',
    p: { type: 'convex', f: 20, p: 35 }, seen: {}, pick: null,
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    reset() { lab.pick = null; },
    controls: [
      { key: 'p', type: 'range', label: '物距 p（水宮鳥到透鏡）', min: 5, max: 70, step: 1, unit: 'cm', color: C.orange },
      { key: 'f', type: 'range', label: '焦距大小 f', min: 10, max: 30, step: 1, unit: 'cm', color: C.brand },
      { key: 'type', type: 'seg', label: '透鏡種類', options: [['convex', '凸透鏡'], ['concave', '凹透鏡']] },
    ],
    calc() { const f = lab.p.type === 'convex' ? lab.p.f : -lab.p.f, d = lab.p.p - f; if (Math.abs(d) < 1e-6) return { f, q: Infinity, m: Infinity }; const q = lab.p.p * f / d; return { f, q, m: -q / lab.p.p }; },
    kind() { const c = lab.calc(); if (!isFinite(c.q)) return '光線平行，不成像'; const s = Math.abs(c.m); return (c.m < 0 ? '倒立' : '正立') + (Math.abs(s - 1) < .01 ? '等大' : s > 1 ? '放大' : '縮小') + (c.q > 0 ? '實像' : '虛像'); },
    update(dt) { t += dt; const c = lab.calc(); if (!isFinite(c.q)) return; if (c.f > 0) { if (lab.p.p > 2 * c.f) lab.seen.far = true; else if (lab.p.p < 2 * c.f && c.q > 0) lab.seen.mid = true; else if (c.q < 0) lab.seen.near = true; } else lab.seen.concave = true; },
    draw(g, W, H) {
      const cx = W / 2, cy = H * .5, sx = (W - 24) / (2 * X), sy = Math.min(H * .36 / 25, 9), c = lab.calc(), ox = cx - lab.p.p * sx, oh = HO * sy, ty = cy - oh, vx = c.f > 0;
      geo = { cx, cy, sx, ox, oh };
      pen.line(g, 10, cy, W - 10, cy, '#8993B0', 2);
      for (let d = -70; d <= 70; d += 10) if (d) { pen.line(g, cx + d * sx, cy - 4, cx + d * sx, cy + 4, '#8993B0', 1.5); }
      // 焦點、兩倍焦距
      const a = Math.abs(c.f); [[-a, 'F'], [a, 'F'], [-2 * a, '2F'], [2 * a, '2F']].forEach(([d, s]) => { if (Math.abs(d) < X - 3) { pen.dot(g, cx + d * sx, cy, 5, C.brand, '#fff'); pen.text(g, s, cx + d * sx, cy + 20, { align: 'center', size: 14, w: 700, color: C.brand }); } });
      // 透鏡
      const lh = H * .33; pen.shadow(g, cx, cy + lh + 4, 38, 7); const b = vx ? 15 : 7; g.beginPath(); if (vx) { g.moveTo(cx, cy - lh); g.quadraticCurveTo(cx + b * 2, cy, cx, cy + lh); g.quadraticCurveTo(cx - b * 2, cy, cx, cy - lh); } else { g.moveTo(cx - 15, cy - lh); g.lineTo(cx + 15, cy - lh); g.quadraticCurveTo(cx - 6, cy, cx + 15, cy + lh); g.lineTo(cx - 15, cy + lh); g.quadraticCurveTo(cx + 6, cy, cx - 15, cy - lh); }
      { const lg = g.createLinearGradient(cx - 16, 0, cx + 16, 0); lg.addColorStop(0, 'rgba(150,190,255,.55)'); lg.addColorStop(.45, 'rgba(255,255,255,.75)'); lg.addColorStop(1, 'rgba(90,140,250,.5)'); g.fillStyle = lg; g.fill() } g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke();
      // 兩條代表光線：平行主軸、通過鏡心
      const fin = isFinite(c.q), ix = cx + c.q * sx, iy = cy - c.m * oh;
      const ray = (hy, col) => {
        const slope = fin ? (iy - hy) / (ix - cx) : oh / (c.f * sx), ex = W + 20, ey = hy + slope * (ex - cx);
        pen.line(g, ox, ty, cx, hy, col, 2.6); pen.line(g, cx, hy, ex, ey, col, 2.6);
        if (fin && c.q < 0) pen.line(g, cx, hy, ix, iy, col, 2, [6, 7]);
        const l1 = Math.hypot(cx - ox, hy - ty), l2 = Math.hypot(ex - cx, ey - hy); for (let d = (t * 90) % 70; d < l1 + l2; d += 70) { const u = d < l1 ? [ox + (cx - ox) * d / l1, ty + (hy - ty) * d / l1] : [cx + (ex - cx) * (d - l1) / l2, hy + (ey - hy) * (d - l1) / l2]; pen.dot(g, u[0], u[1], 3.6, col, '#fff'); }
      };
      if (lab.on('ray1')) ray(ty, C.orange); if (lab.on('ray2')) ray(cy, C.blue); geo.tip = fin ? [ix, iy] : null;
      // 物體與像
      const put = (x, h, alpha, mood) => { g.save(); g.globalAlpha = alpha; g.translate(x, cy); g.scale(Math.abs(h) / 100, h / 100); const im = WL.birdImg(mood); if (im.complete && im.naturalWidth) g.drawImage(im, -53, -108 * .93 - 1, 108, 108); g.restore(); };
      put(ox, oh, 1, 'happy'); pen.dot(g, ox, ty, 4, C.ink, '#fff');
      if (lab.pick) { pen.dot(g, lab.pick[0], lab.pick[1], 9, C.yellow, C.ink); }
      if (!lab.on('img')) { /* 還沒教到像 */ } else if (fin && Math.abs(c.q) < 400) {
        const vis = ix > -40 && ix < W + 40;
        if (vis) { put(ix, c.m * oh, c.q > 0 ? .95 : .5, 'happy'); pen.dot(g, ix, iy, 4, c.q > 0 ? '#B23F12' : C.muted, '#fff'); }
        const lbl = c.q > 0 ? '實像' : '虛像'; if (vis) { if (lab.on('tagI')) pen.pill(g, lbl, clamp(ix, 34, W - 34), c.m < 0 ? cy - 22 : clamp(iy - 18, 66, H), c.q > 0 ? '#B23F12' : C.muted); } else pen.pill(g, c.q > 0 ? '像在畫面右邊更遠處' : '像在畫面左邊更遠處', c.q > 0 ? W - 92 : 92, H * .16, C.ink);
      } else pen.pill(g, '折射後的光互相平行，不成像', cx, H * .16, C.ink);
      const dy = Math.min(cy + H * .33, H - 74);
      if (lab.on('dims')) pen.dim(g, ox, dy, cx, dy, `p = ${lab.p.p} cm`, '#B23F12', { side: 15 });
      if (lab.on('dims') && lab.on('img') && fin && ix > 0 && ix < W) pen.dim(g, cx, c.q > 0 ? dy : cy + 46, ix, c.q > 0 ? dy : cy + 46, `|q| = ${Math.abs(c.q).toFixed(1)} cm`, C.blue, { side: W < 520 ? -13 : 15 });
      if (lab.on('kind')) pen.pill(g, lab.kind(), cx, H - 26, C.yellow, C.ink, 16);
    },
    hover: (x, y) => geo && Math.abs(x - geo.ox) < 40 && y < geo.cy + 30 && y > geo.cy - geo.oh - 30,
    hit: () => !!(lab.pick && geo && geo.tip && Math.hypot(lab.pick[0] - geo.tip[0], lab.pick[1] - geo.tip[1]) < 34),
    down(x, y) { if (lab.see && lab.on('pick')) { lab.pick = [x, y]; return true; } if (!lab.hover(x, y)) return false; dx = x - geo.ox; return true; },
    move(x) { if (lab.see && lab.on('pick')) return; lab.p.p = clamp(Math.round((geo.cx - x + dx) / geo.sx), 5, 70); },
    readouts: () => { const c = lab.calc(), F = isFinite(c.q); return [['物距 p', lab.p.p + ' cm', '#C2491A', 'p'], ['像距 q', F ? c.q.toFixed(1) + ' cm' : '無', C.blue, 'qR'], ['放大率 m', F ? c.m.toFixed(2) + ' 倍' : '無', C.brand, 'm']]; },
    describe: () => `${lab.p.type === 'convex' ? '凸' : '凹'}透鏡，焦距 ${lab.p.f} 公分，物距 ${lab.p.p} 公分，${lab.kind()}。`,
  };
  return lab;
};
;
/* js/labs/slit.js */
/*
 * 第 6 關：雙狹縫干涉。拖曳屏幕上的 P 點，看兩道光到達時是互相加強還是抵消。
 * 模型：小角度近似，光程差 Δℓ = d·y/L，亮度 = cos²(πΔℓ/λ)；忽略單縫繞射的包絡。
 * 左邊光路是示意圖，沒有按比例；屏幕上的毫米刻度是真實比例。
 */
WL.labs.slit = () => {
  const { C, pen, clamp } = WL, Y = 9, N = 8;
  let ph = 0, geo;
  const rgb = nm => { let r = 0, g = 0, b = 0; if (nm < 490) { b = 1; g = clamp((nm - 440) / 50, 0, 1); r = nm < 440 ? (440 - nm) / 60 : 0; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { g = 1; r = (nm - 510) / 70; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1; return [r, g, b].map(v => Math.round(255 * Math.pow(v, .8))); };
  const lab = {
    note: '左邊的光路是示意圖，沒有按比例；屏幕上的毫米刻度是真實大小。忽略單一狹縫的繞射。',
    p: { nm: 600, d: .2, L: 1, y: 1.9, cover: false }, seen: {},
    /** see：教學時只顯示已經教到的標示；null 代表全部顯示 */
    see: null, on: k => !lab.see || lab.see.includes(k),
    controls: [
      { key: 'y', type: 'range', label: 'P 點的位置 y', min: -9, max: 9, step: .1, unit: 'mm', color: C.orange },
      { key: 'cover', type: 'toggle', label: '遮住下面那條縫' },
      { key: 'd', type: 'range', label: '兩縫間距 d', min: .12, max: .4, step: .01, unit: 'mm', color: C.brand },
      { key: 'nm', type: 'range', label: '光的波長 λ', min: 450, max: 700, step: 10, unit: 'nm', color: C.blue },
      { key: 'L', type: 'range', label: '屏幕距離 L', min: .8, max: 1.5, step: .1, unit: 'm', color: C.blue },
    ],
    dy: () => lab.p.L * lab.p.nm * 1e-3 / lab.p.d,          // mm：m·nm/mm = 1e-3 mm
    path: () => lab.p.y / lab.dy(),                          // 光程差是幾個波長
    dark() { const r = Math.abs(lab.path()) % 1; return Math.abs(r - .5) < .07; },
    bright() { const r = Math.abs(lab.path()) % 1; return r < .06 || r > .94; },
    I: y => lab.p.cover ? .25 : Math.pow(Math.cos(Math.PI * y / lab.dy()), 2),
    label() { if (lab.p.cover) return '只剩一道光'; const a = Math.abs(lab.path()); if (lab.dark()) return `第 ${Math.floor(a) + 1} 暗紋`; if (lab.bright()) return Math.round(a) ? `第 ${Math.round(a)} 亮紋` : '中央亮紋'; return '亮暗之間'; },
    update(dt) { ph += 2 * Math.PI * .8 * dt; if (lab.dark()) { if (lab.p.cover) lab.seen.cover = true; else lab.seen.dark = true; } if (lab.dy() >= 4.5) lab.seen.wide = true; },
    draw(g, W, H) {
      const s = W < 520, by = H * (lab.on('rows') ? .72 : .93), top = 88, cy = (top + by) / 2, x0 = s ? 34 : 66, x1 = W * (s ? .6 : .64), sp = Math.min(44, by * .1), sc = (by - top) / 2 / (Y + .4), py = cy - lab.p.y * sc, del = lab.path(), col = rgb(lab.p.nm), css = a => `rgba(${col},${a})`;
      geo = { cy, sc, x1, top, by };
      // 入射光
      for (let i = 0; i < 4; i++) { const X = ((ph / 6.283 + i) % 4) / 4 * (x0 - 8); pen.line(g, X, cy - sp * 1.7, X, cy + sp * 1.7, css(.55), 3); }
      // 狹縫板
      g.fillStyle = C.ink; const gap = 5; [[top, cy - sp - gap], [cy - sp + gap, cy + sp - gap], [cy + sp + gap, by]].forEach(q => g.fillRect(x0 - 5, q[0], 10, q[1] - q[0]));
      if (lab.p.cover) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(x0 - 12, cy + sp - 14, 24, 28, 7); g.fill(); pen.text(g, '遮住', x0 + 18, cy + sp + 24, { size: 13, w: 700, color: '#B23F12' }); }
      // 兩道光：畫成波，較長的那條多出 |Δℓ/λ| 個波，用橘色標出來
      const wave = (yS, n, extra) => {
        const L = Math.hypot(x1 - x0, py - yS), ux = (x1 - x0) / L, uy = (py - yS) / L, M = Math.ceil(L / 2), am = 7;
        const seg = (u0, u1, c, w) => { g.beginPath(); for (let i = Math.floor(u0 * M); i <= Math.ceil(u1 * M); i++) { const u = i / M, q = am * Math.sin(2 * Math.PI * n * u - ph); g.lineTo(x0 + ux * L * u - uy * q, yS + uy * L * u + ux * q); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
        seg(0, 1, css(.95), 2.6); if (extra > .02 && lab.on('extra')) seg(0, extra / n, '#E2571B', 4.5);
      };
      const a = Math.abs(del); wave(cy - sp, N + (del < 0 ? a : 0), del < 0 ? a : 0); if (!lab.p.cover) wave(cy + sp, N + (del > 0 ? a : 0), del > 0 ? a : 0);
      // 屏幕：真實毫米刻度
      const sw = s ? W * .2 : W * .17; g.save(); g.beginPath(); g.roundRect(x1, top, sw, by - top, 10); g.fillStyle = '#12152A'; g.fill(); g.clip();
      for (let q = top; q < by; q += 1.5) { const v = lab.p.cover ? .8 : lab.I((cy - q) / sc); g.fillStyle = css(v.toFixed(3)); g.fillRect(x1, q, sw, 2); } g.restore();
      for (let m = -8; m <= 8; m += 2) { const q = cy - m * sc; pen.line(g, x1 + sw + 3, q, x1 + sw + 9, q, C.muted, 1.6); if (m % 4 === 0) pen.text(g, m + '', x1 + sw + 13, q, { size: 13, color: C.muted }); }
      pen.text(g, 'mm', x1 + sw + 13, top - 12, { size: 13, color: C.muted }); pen.text(g, '屏幕', x1 + sw / 2, top - 12, { size: 13, w: 700, align: 'center' });
      // P 點
      pen.line(g, x1 - 4, py, x1 + sw, py, '#fff', 2); pen.dot(g, x1 + sw / 2, py, 13, C.orange, '#fff'); pen.text(g, 'P', x1 + sw / 2, py + .5, { align: 'center', w: 800, size: 14, color: '#20253C', halo: false });
      // 到達 P 的兩個波與總和
      if (lab.on('rows')) {
      const y2 = by + 14, h = (H - y2 - 14) / 3, tx = s ? 60 : 92, tw = W - tx - (s ? 78 : 130), am = h * .36;
      const row = (i, name, fn, c, amp) => { const yy = y2 + h * (i + .5); pen.text(g, name, 12, yy, { size: 13, w: 700, color: c }); pen.line(g, tx, yy, tx + tw, yy, C.line, 1.2); g.beginPath(); for (let k = 0; k <= 120; k++) { const u = k / 120, q = yy - amp * fn(u * 4 * Math.PI - ph); k ? g.lineTo(tx + u * tw, q) : g.moveTo(tx, q); } g.strokeStyle = c; g.lineWidth = 3; g.stroke(); };
      const f1 = z => Math.sin(z), f2 = z => lab.p.cover ? 0 : Math.sin(z - 2 * Math.PI * a);
      row(0, '光 1', del < 0 && !lab.p.cover ? f2 : f1, C.blue, am); row(1, '光 2', lab.p.cover ? () => 0 : del < 0 ? f1 : f2, '#C2491A', am); row(2, '相加', z => (f1(z) + f2(z)) / 2, C.brand, am * 1.25);
      const I = lab.p.cover ? .8 : lab.I(lab.p.y), bx = W - (s ? 38 : 62), yy = y2 + h * 1.35; pen.dot(g, bx, yy, s ? 20 : 25, '#12152A'); pen.dot(g, bx, yy, s ? 20 : 25, css(I)); pen.text(g, 'P 的亮度', bx, y2 + h * .28, { align: 'center', size: 13, color: C.muted });
      }
      if (lab.on('label')) pen.pill(g, lab.label(), (x0 + x1) / 2, by - 16, lab.dark() && !lab.p.cover ? C.ink : C.yellow, lab.dark() && !lab.p.cover ? '#fff' : C.ink, 15);
    },
    hover: (x, y) => geo && x > geo.x1 - 14 && y > geo.top && y < geo.by,
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x, y); return true; },
    move(x, y) { lab.p.y = clamp(Math.round((geo.cy - y) / geo.sc * 10) / 10, -9, 9); },
    readouts: () => [[WL.WORD_PATH || '光程差', (Math.abs(lab.path())).toFixed(2) + ' λ', '#C2491A', 'path'], ['相鄰亮紋間距', lab.dy().toFixed(2) + ' mm', C.blue, 'dy'], ['P 點是', lab.label(), C.brand, 'label']],
    describe: () => `雙狹縫干涉，P 點在 ${lab.p.y.toFixed(1)} 毫米處，光程差 ${Math.abs(lab.path()).toFixed(2)} 個波長，${lab.label()}。`,
  };
  return lab;
};
;
/* js/lessons.js */
/*
 * lessons.js：六關的外框。逐步教學的內容在 teach.js。
 *   predict  ① 先猜：情境問題，沒有對錯，教到那一步時拿出來比較
 *   tries    自由實驗的建議玩法
 *   op       ④ 挑戰：在實驗台上達成指定條件
 *   bank     ④ 題庫題的題幹開頭（內容取自 wave-optics/data/questionBank.js）；back 是答錯時要回去複習的步驟（teach.js 的 key）
 *   vault    密碼任務的線索
 */
WL.lessons = [
  {
    id: 'rope', top: [7, 9, 14], lab: 'rope', chapter: '1-1・1-2 繩波與週期波', title: '繩波賽跑', question: '甩得快一點，波會跑得比較快嗎？',
    goal: '分清楚「甩多快」和「波跑多快」是兩件事。', origin: 'node-N02',
    predict: {
      story: '兩條一模一樣的繩子，水宮鳥每秒甩 1 次，你每秒甩 2 次，同時開始。', q: '誰的波會先到終點？', setup: { f: 1 },
      opts: ['我的先到，因為我甩得快', '水宮鳥的先到', '同時到'], truth: 2,
      reveal: '甩得比較快，波峰變密了，但波前還是同時到。',
    },
    tries: ['把你的頻率調到 2 Hz，按「重新起跑」，看誰先到', '想辦法讓你的波先到終點', '點一下你的繩子，盯著橘色珠子 3 秒'],
    op: { text: '細繩、張力 4 N 都不准動。把波長調成 1.60 m。', setup: { f: 1, F: 4, mu: 'thin', race: false }, controls: ['f'], test: l => Math.abs(l.lam() - 1.6) < .02, hint: '先看波速是多少，再想 v = fλ：要多大的頻率，才會讓波長剛好 1.60 m？', done: '4 ÷ 2.5 = 1.60，你用 v = fλ 反推出頻率了。' },
    bank: [
      { stem: '在張力不變的均勻繩上產生小振幅波', back: 'table', hint: '先問：這條繩子有沒有改變？沒有的話，波速就不變。' },
      { stem: '一連續週期繩波向 +x 傳播', back: 'T', hint: '「每分鐘 12 次」要先換成「每秒幾次」。' },
      { stem: '一彈性繩上的正弦波向右行進', back: 'bead', hint: '想像盪鞦韆：在最高點和最低點，哪裡的速度最大？', bonus: true },
    ],
    vault: { spot: '捲起來的繩子', text: '繩子的標籤寫著：線密度 0.25 kg/m，用 16 N 的力拉緊。手每秒甩 2 次。', ask: '相鄰波峰相距幾公尺？', ans: 4, preset: { f: 1, F: 4, mu: 'thin', race: false }, back: '分兩步：先用 v = √(F/μ) 求波速，再用 v = fλ 求波長。' },
  },
  {
    id: 'string', top: [3, 9, 10], lab: 'string', chapter: '1-4・1-5 疊加原理與駐波', title: '站著不走的波', question: '繩子一直抖，波形怎麼會停在原地？',
    goal: '找出什麼頻率會形成駐波，並由波腹數算出波長。', origin: 'node-N04',
    predict: {
      story: '把繩子一端綁在柱子上，手拿著另一端小小地抖。', q: '抖得越快，繩子的擺動就會越大嗎？', setup: { f: 1.4 },
      opts: ['對，越快擺動越大', '不對，只有某些頻率才會突然變大', '都一樣大'], truth: 1,
      reveal: '只有幾個特定的頻率，繩子才會大幅擺動。',
    },
    tries: ['慢慢調頻率，找到只有 1 個波腹的大擺動', '再找到 2 個波腹和 3 個波腹', '大幅擺動時，打開「拆開看兩列波」'],
    op: { text: '繩長 4.0 m、波速 10 m/s 不准動。做出 4 個波腹。', setup: { f: 1, L: 4, v: 10, split: false, env: true }, controls: ['f'], test: l => l.n() === 4, hint: '先算最低頻率 v ÷ 2L，再乘以 4。', done: '最低頻率 1.25 Hz，乘以 4 就是 5.00 Hz。' },
    bank: [
      { stem: '兩列波在繩上形成駐波', back: 'two', hint: '題目問的是「錯誤」的敘述。想想拆開後兩列波的方向。' },
      { stem: '彈性繩上兩反向行進的正弦波形成駐波', back: 'node', hint: '波形拉直的那一瞬間按暫停，想一想波腹是停住還是衝得最快？' },
      { stem: '一長 1.50 m、兩端固定的弦', back: 'fn', hint: '最低音頻就是基頻，此時整條弦只有一個波腹。', bonus: true },
    ],
    vault: { spot: '兩端綁好的長繩', text: '長 5.0 m 的繩子兩端固定，正在振動，數一數有 5 個波腹。', ask: '波長是幾公尺？', ans: 2, preset: { f: 5, L: 5, v: 10, split: false, env: true }, back: '每個波腹是半個波長，5 個波腹剛好 5.0 m。' },
  },
  {
    id: 'tube', top: [2, 6, 12], lab: 'tube', chapter: '2-2・2-3 空氣柱與共鳴', title: '會唱歌的水管', question: '水面慢慢下降，聲音怎麼會突然變大？',
    goal: '用共鳴的位置，找出看不見的聲波波長。', origin: 'node-N12',
    predict: {
      story: '音叉在管口響著，水面慢慢下降。到了某個位置，聲音突然變大。', q: '水面繼續往下，會怎麼樣？', setup: { l: .06, f: 342 },
      opts: ['大聲只有那一次', '隔一段距離，會再大聲一次', '從那裡開始就一直很大聲'], truth: 1,
      reveal: '隔一段固定的距離，就會再大聲一次。這就是共鳴。',
    },
    tries: ['把水面往下拖，停在第一個大聲的位置', '同一支音叉，再找到第二個大聲的位置', '換一支音叉，也找出兩個位置'],
    op: { text: '用 456 Hz 音叉，在 1 公尺的管子裡找出全部的大聲位置。', setup: { f: 456, l: .06, sound: false, wave: true }, controls: ['l', 'sound', 'wave'], clear: l => { l.marks[456] = []; }, test: l => l.count(456) >= 3, prog: l => `已找到 ${l.count(456)} 個`, hint: 'λ = 342 ÷ 456 = 0.75 m。第一個在 λ/4，之後每次加 λ/2，加到超過 1 公尺為止。', done: '18.75、56.25、93.75 cm，一共 3 個。再加半個波長就超過管長了。' },
    bank: [
      { stem: '「共鳴空氣柱」實驗中的玻璃管', back: 'end', hint: '水面那一端是封住的還是打開的？管口呢？' },
      { stem: '共鳴管長 120 cm', back: 'diff', hint: '先把相鄰兩個長度相減，那是半個波長。' },
      { stem: '下列關於自然頻率與共振的敘述', back: 'quarter', hint: '題目問「錯誤」。共鳴的關鍵是頻率，還是振幅？', bonus: true },
    ],
    vault: { spot: '裝了水的玻璃管', text: '共鳴管長 100 cm，音叉 684 Hz，聲速 342 m/s，管口恰為波腹。', ask: '最多可以找到幾個共鳴位置？', ans: 4, preset: { f: 684, l: .06, sound: false, wave: true }, back: '先算 λ = v/f，再從 λ/4 開始，每次加 λ/2。' },
  },
  {
    id: 'light', top: [5, 7, 13], lab: 'light', chapter: '3-1・3-2 折射與全反射', title: '逃不出去的光', question: '潛到水裡往上照手電筒，光一定照得出去嗎？',
    goal: '預測光往哪邊偏，並判斷什麼時候會全反射。', origin: 'node-N15',
    predict: {
      story: '你在水裡拿著手電筒，往水面照。先直直往上，再慢慢斜過去。', q: '光一定能照出水面嗎？', setup: { a: 25, top: 'air', bot: 'water', from: 'bot' },
      opts: ['一定可以', '太斜的時候會出不去', '永遠出不去'], truth: 1,
      reveal: '超過某個角度，光就全部被水面反射回水裡。',
    },
    tries: ['拖曳手電筒，慢慢加大角度，直到光出不去', '改成從空氣往水裡照，把角度拉到 75° 以上', '讓光從鑽石射向空氣，角度不到 30° 就全反射'],
    op: { text: '光線撞球：調整角度，依序打中 3 顆星星。最後一顆要靠全反射。', setup: { a: 5, top: 'air', bot: 'glass', from: 'bot' }, controls: ['a'], targets: [{ kind: 't', ang: 48.6 }, { kind: 't', ang: 22 }, { kind: 'r', ang: 55 }], test: l => l.hit >= 3, prog: l => `打中 ${Math.min(3, l.hit)} / 3`, hint: '前兩顆在空氣裡，要用折射光打；第三顆在玻璃這一側，入射角等於反射角。', done: '前兩顆靠折射，最後一顆靠全反射，三種角度都掌握了。' },
    bank: [
      { stem: '光由空氣斜射進入折射率 $n = 3/2$ 的玻璃', back: 'freq', hint: '看光束上的白色橫紋：每秒通過界面的數目，兩邊一樣嗎？' },
      { stem: '同一色光由鑽石（折射率約 2.4）', back: 'dia', hint: '臨界角越小，越容易超過它。' },
      { stem: '關於全反射，下列哪些敘述正確', back: 'two', hint: '全反射有兩個條件，缺一不可。', bonus: true },
    ],
    vault: { spot: '發光的玻璃磚', text: '光在玻璃（n = 1.5）裡射向空氣，四道光的入射角分別是 30°、40°、50°、60°。', ask: '有幾道光會全反射？', ans: 2, preset: { a: 30, top: 'air', bot: 'glass', from: 'bot' }, back: '先求臨界角：sin θc = 1 ÷ 1.5，再數有幾個角度超過它。' },
  },
  {
    id: 'lens', top: [7, 8, 11], lab: 'lens', chapter: '3-4 薄透鏡成像', title: '顛倒的水宮鳥', question: '放大鏡拿遠一點，世界怎麼倒過來了？',
    goal: '由物體的位置，預測像在哪裡、是正是倒、變大變小。', origin: 'node-N16',
    predict: {
      story: '放大鏡拿遠一點，看到的水宮鳥是倒過來的。現在讓水宮鳥慢慢走近放大鏡。', q: '倒立的水宮鳥會怎麼變？', setup: { type: 'convex', f: 20, p: 40 },
      opts: ['越來越小', '大小不變', '越來越大'], truth: 2,
      reveal: '越靠近焦點，倒立的像越大，也離透鏡越遠。',
    },
    tries: ['把水宮鳥拖到 2F 外面，看像的樣子', '拖到 F 和 2F 之間', '拖到 F 裡面，做出正立放大的像', '換成凹透鏡，把水宮鳥到處拖拖看'],
    op: { text: '換一片焦距 12 cm 的凸透鏡。做出「剛好 2 倍大、倒立」的像。', setup: { type: 'convex', f: 12, p: 60 }, controls: ['p'], test: l => l.p.type === 'convex' && Math.abs(l.calc().m + 2) < .03, hint: '倒立放大的像，物體要在 F 和 2F 之間。看著放大率 m，把它調到 −2.00。', done: '物距 18 cm，像距 36 cm，剛好 2 倍。' },
    bank: [
      { stem: '凹透鏡置於空氣中，以近軸光線對實物成像', back: 'concave', hint: '回想凹透鏡任務：不管放哪裡，黃色標籤都寫什麼？' },
      { guide: 'N16', back: 'virtual', hint: '本課約定：實像的像距是正的。那負的呢？' },
    ],
    vault: { spot: '燭台前的透鏡', text: '高 10 cm 的物體，放在焦距 20 cm 的凸透鏡前 30 cm。像在鏡後 □0 公分的地方。', ask: '方框裡的數字是多少？', ans: 6, preset: { type: 'convex', f: 20, p: 40 }, back: '用 1/30 + 1/q = 1/20 求 q，或直接把水宮鳥拖到 30 cm。' },
  },
  {
    id: 'slit', top: [9, 11, 14], lab: 'slit', chapter: '4-1 雙狹縫干涉', title: '光加光變暗', question: '兩道光疊在一起，怎麼反而變暗了？',
    goal: '用光程差判斷亮紋、暗紋，並預測條紋變寬或變窄。', origin: 'node-N19',
    predict: {
      story: '兩道光照到同一個屏幕，有些地方卻是全暗的，叫做暗紋。', q: '在暗紋的位置遮掉其中一道光，那裡會？', setup: { nm: 600, d: .2, L: 1, y: 1.9, cover: false },
      opts: ['還是全暗，光更少了', '反而變亮', '整個屏幕都變暗'], truth: 1,
      reveal: '少了一道光，沒得抵消，暗紋的位置反而變亮。',
    },
    tries: ['拖曳 P 點，停在一條暗紋的正中間', 'P 留在暗紋不動，遮住一條縫', '不遮了，想辦法讓亮紋間距超過 4.5 mm'],
    op: { text: '把相鄰亮紋間距調成 4.0 mm，再把 P 放到第 2 暗紋。', setup: { nm: 600, d: .3, L: 1, y: 0, cover: false }, controls: ['y', 'd', 'nm', 'L'], test: l => !l.p.cover && Math.abs(l.dy() - 4) < .06 && l.dark() && Math.floor(Math.abs(l.path())) === 1, prog: l => `間距 ${l.dy().toFixed(2)} mm，P 在${l.label()}`, hint: '只動 d 就能做到 4.0 mm。第 2 暗紋的光程差是 1.5 個波長，也就是 1.5 個間距。', done: '第 2 暗紋在 1.5 × 4.0 = 6.0 mm，位置完全吻合。' },
    bank: [
      { stem: '同相、單色光照射雙狹縫', back: 'rule', hint: '剛才停在亮紋時，光程差讀到多少？' },
      { stem: '雙狹縫干涉實驗中，若把狹縫間距', back: 'd', hint: '想想公式裡 d 在分子還是分母。' },
      { stem: '下列有關雙狹縫干涉條紋的敘述', back: 'dy', hint: '每個選項都先問：λ、L、d 哪一個變了？', bonus: true },
    ],
    vault: { spot: '雷射筆和狹縫片', text: '波長 500 nm 的光，通過間距 0.25 mm 的雙狹縫，屏幕在 1.5 m 外。', ask: '相鄰亮紋相距幾 mm？', ans: 3, preset: { nm: 600, d: .3, L: 1, y: 0, cover: false }, back: '用 Δy = Lλ/d，先把單位都換成公尺。' },
  },
];
;
/* js/teach.js */
/*
 * teach.js：六關的逐步教學。一個物件就是一步，一步只教一件事。
 *   sec   小節名稱（換小節時寫）        t    這一步的標題          say  老師說的話（一兩句）
 *   set   實驗台的初始狀態              see  這一步才可以出現的標示  ctl  這一步開放的控制項
 *   do    {text, test, tip}            動手做到才算完成
 *   ask   {q, opts:[[選項, 選錯時的引導]], ans}
 *   rec   {id, cols, rows:[{name, test, vals, def}]}  學生調好條件，自己按「記下來」
 *   build [{q, opts, ans, add}]        一行一行推，選對才寫上黑板
 *   got   完成後才出現的結論            note 收進「我的筆記」的一句話    cmp 完成後拿出一開始的猜測比較
 *   key   給挑戰題指回來複習用
 * ex 是「帶你解題」（see／after 是解題前、後實驗台顯示的標示）：題目與結論取自原教材 learningGuide 的例題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001), cm = x => (x * 100).toFixed(1);
  WL.teach = {
    // ───────────────────────── 1 繩波 ─────────────────────────
    rope: { steps: [
      { sec: '波在做什麼', key: 'bead', t: '先認識這條繩子', say: '水宮鳥在左邊上下甩繩子。凸起來最高的點叫波峰，凹下去最低的點叫波谷。', set: { race: false }, see: ['bead'], ctl: [], slow: true,
        do: { text: '點一下繩子上任何一個位置，把那顆珠子染成橘色。', test: l => l.seen.tap, tip: '直接點紫色的繩子就可以。染好後停個一秒，看它怎麼動。' }, init: l => { l.seen.tap = false; }, got: '好，這顆橘色珠子就是繩子上的一小段，課本叫它「質點」。' },
      { t: '橘色珠子怎麼動？', say: '橘色虛線標出珠子原本的左右位置。盯著它看 5 秒。', keep: true, see: ['bead'], ctl: [], slow: true,
        ask: { q: '珠子跟著波往右跑了嗎？', opts: [['有，慢慢往右移', '看橘色虛線：珠子有離開這條線嗎？'], ['沒有，只在原地上下動'], ['完全沒有動', '再看一次，它的高度一直在改變。']], ans: 1 }, got: '珠子只在原地上下振動。往右跑的是「波的形狀」，不是繩子。', note: '波往前傳，質點留在原地振動。' },
      { sec: '波長、頻率、波速', key: 'lam', t: '量一個波有多長', say: '兩個相鄰波峰的距離，叫做波長，符號是 λ。下面有一把公尺尺。畫面先停住，方便你量。', set: { race: false, stop: 2.5 }, see: ['ruler', 'lam'], ctl: [], slow: true,
        ask: { q: '現在的波長大約是幾公尺？', opts: [['2 公尺', '那是波峰到波谷，只有半個波。要從波峰量到下一個波峰。'], ['4 公尺'], ['8 公尺', '那是整條繩子的長度。找兩個相鄰的波峰。']], ans: 1 }, got: '藍色尺寸線從波峰拉到下一個波峰，長度 4 公尺，所以 λ = 4 m。', note: '波長 λ：相鄰兩個波峰的距離。' },
      { t: '甩得多快：頻率', say: '水宮鳥現在每秒甩 1 次。每秒甩幾次就叫頻率，符號 f，單位是赫茲（Hz）。', was: true, set: { race: false }, see: ['f'], ctl: ['f'],
        do: { text: '讓手每秒甩 2 次。', test: l => near(l.p.f, 2), tip: '把頻率調到 2.0 Hz。' }, got: '每秒 2 次，就是 f = 2 Hz。', note: '頻率 f：每秒振動幾次，單位 Hz。' },
      { key: 'T', t: '甩一次要多久：週期', say: '現在每秒甩 2 次。', keep: true, set: { race: false, f: 2 }, see: ['f'], ctl: [],
        ask: { q: '那甩「一次」要花幾秒？', opts: [['2 秒', '1 秒內就甩了 2 次，一次不可能花到 2 秒。'], ['1 秒', '1 秒內甩完的是 2 次，不是 1 次。'], ['0.5 秒']], ans: 2 }, got: '1 秒 ÷ 2 次 = 0.5 秒。甩一次花的時間叫週期 T。頻率和週期互為倒數：$T=\\frac{1}{f}$。', note: '週期 T：振動一次的時間，$T=\\frac{1}{f}$。' },
      { key: 'v', t: '甩一次，波走多遠？', say: '這次每秒甩 1 次。手一甩完一次，我就按下碼表，讓畫面停住。黃線是波的最前端。', set: { race: false, stop: 1 }, see: ['front', 'ruler', 'clock'], ctl: ['go'],
        ask: { q: '這一次，波前剛好前進了多長？', opts: [['半個波長', '繩子上已經有一個波峰和一個波谷，是完整的一個波。'], ['一個波長'], ['兩個波長', '數數看，繩子上完整的波有幾個？']], ans: 1 }, got: '甩完一次，剛好送出一個完整的波。所以一個週期裡，波前進一個波長。', note: '一個週期，波剛好前進一個波長。' },
      { key: 'vfl', t: '把波速寫成算式', say: '波速就是波跑多快。用剛才看到的，一行一行寫出來。', set: { race: false, stop: 1 }, see: ['front', 'ruler', 'clock'], ctl: [],
        build: [
          { q: '不管是車子還是波，速率怎麼算？', opts: [['距離 ÷ 時間'], ['時間 ÷ 距離', '想想時速：每小時跑幾公里，是用公里除以小時。'], ['距離 × 時間', '走得越久不代表走得越快，不能用乘的。']], ans: 0, add: '波速 = 距離 ÷ 時間' },
          { q: '一個週期 T 裡，波前進的距離是？', opts: [['一個波長 λ'], ['繩子全長', '回想上一步：甩完一次，波前走到哪裡？'], ['振幅', '振幅是上下的幅度，不是往前走的距離。']], ans: 0, add: '$v=\\frac{\\lambda}{T}$' },
          { q: '$\\frac{1}{T}$ 可以換成哪一個量？', opts: [['波長 λ', '週期的倒數，跟「每秒幾次」有關。'], ['頻率 f'], ['張力', '張力是拉繩子的力，還沒用到它。']], ans: 1, add: '$v=f\\lambda$' }],
        got: '這就是 $v=f\\lambda$。它不是背來的，是「一個週期走一個波長」換個寫法。', note: '波速 ＝ 頻率 × 波長：$v=f\\lambda$' },
      { sec: '誰決定波速', key: 'table', t: '甩快一點，會怎樣？', say: '張力和繩子都不動，只改頻率。調好之後按「記下來」。', set: { race: false }, see: ['f', 'lam', 'lamV'], ctl: ['f'],
        rec: { id: 'r1', cols: ['頻率 f', '波長 λ'], rows: [1, 2, 4].map(f => ({ name: `先把頻率調到 ${f} Hz`, test: l => near(l.p.f, f), vals: l => [f + ' Hz', l.lam().toFixed(2) + ' m'], def: [f + ' Hz', (4 / f).toFixed(2) + ' m'] })) }, got: '三筆都記好了。先不急著看答案，下一步來找規律。' },
      { t: '找出沒變的東西', say: '看你的紀錄表。一排一排看，把 f 和 λ 乘起來。', keep: true, see: ['f', 'lam', 'lamV'], ctl: [], tab: 'r1',
        ask: { q: 'f × λ 有什麼規律？', opts: [['越來越大', '算算看：1 × 4、2 × 2、4 × 1，各是多少？'], ['越來越小', '算算看：1 × 4、2 × 2、4 × 1，各是多少？'], ['每次都是 4']], ans: 2 }, got: '乘積就是波速，三次都是 4 m/s。甩得越快，波長越短，波速沒變。', note: '同一條繩子上，改變頻率只會改變波長，不會改變波速。' },
      { t: '跟水宮鳥比一次', say: '回到最開始的問題：水宮鳥每秒甩 1 次，你每秒甩 2 次。', set: { race: true }, see: ['f', 'front'], ctl: ['f', 'go'], cmp: true,
        do: { text: '把你的頻率調到 2 Hz，按「重新起跑」，等兩邊都到終點。', test: l => l.seen.tie, tip: '頻率調好後，一定要按一次「重新起跑」，才是公平的比賽。' }, init: l => { l.seen.tie = false; }, got: '同時到！和你剛才算出來的一樣：波速都是 4 m/s。' },
      { key: 'F', t: '把繩子拉緊', say: '頻率改變不了波速，那換個東西改。張力 F 就是拉緊繩子的力。', set: { race: false }, see: ['front', 'v'], ctl: ['F'],
        rec: { id: 'r2', cols: ['張力 F', '波速 v'], rows: [4, 16].map(F => ({ name: `把張力調到 ${F} N`, test: l => l.p.F === F, vals: l => [F + ' N', l.v().toFixed(1) + ' m/s'], def: [F + ' N', Math.sqrt(F / .25).toFixed(1) + ' m/s'] })) }, got: '拉緊真的變快了。變快多少？下一步來比。' },
      { t: '張力變 4 倍', say: '張力從 4 N 變成 16 N，是 4 倍。', keep: true, see: ['front', 'v'], ctl: [], tab: 'r2',
        ask: { q: '波速變成幾倍？', opts: [['4 倍', '看表：4 m/s 變成 8 m/s，是幾倍？'], ['2 倍'], ['沒有變', '看表的右邊那一欄，兩個數字不一樣。']], ans: 1 }, got: '張力 4 倍，波速只有 2 倍。2 正好是 4 的平方根，所以公式裡會有根號。', note: '張力越大，波速越快（和張力的平方根成正比）。' },
      { t: '換一條粗繩', say: '粗繩每公尺比較重。每公尺的質量叫線密度，符號 μ。粗繩的 μ 是細繩的 4 倍。', set: { race: false, F: 16 }, see: ['front', 'v'], ctl: ['mu'],
        rec: { id: 'r3', cols: ['線密度 μ', '波速 v'], rows: [['thin', '細繩', '0.25 kg/m', 8], ['thick', '粗繩', '1.0 kg/m', 4]].map(([k, n, m, v]) => ({ name: `選「${n}」`, test: l => l.p.mu === k, vals: l => [m, l.v().toFixed(1) + ' m/s'], def: [m, v.toFixed(1) + ' m/s'] })) }, got: '線密度 4 倍，波速從 8 變成 4，剩下一半。越重的繩子，波跑得越慢。', note: '線密度越大，波速越慢。' },
      { key: 'vF', t: '把兩個發現合起來', say: '用剛才兩張表，把波速的公式拼出來。', keep: true, see: ['front', 'v'], ctl: [], tab: 'r3',
        build: [
          { q: '張力 F 越大，波速越大。F 要放在分數線的？', opts: [['上面'], ['下面', '放在下面的話，F 越大，整個分數會越小。']], ans: 0, add: 'F 在上面' },
          { q: '線密度 μ 越大，波速越小。μ 要放在？', opts: [['上面', '放在上面的話，μ 越大波速會越大，和表格相反。'], ['下面']], ans: 1, add: '$\\frac{F}{\\mu}$' },
          { q: 'F 變 4 倍，波速只變 2 倍。所以整個要？', opts: [['平方', '4 倍平方會變 16 倍，差更多了。'], ['開根號'], ['乘以 2', '那 F 變 4 倍時，波速還是會變 4 倍。']], ans: 1, add: '$v=\\sqrt{\\frac{F}{\\mu}}$' }],
        got: '用你的數據檢查：$\\sqrt{16\\div0.25}=\\sqrt{64}=8$ m/s，和表格一樣。公式裡沒有頻率，所以甩多快都沒用。', note: '$v=\\sqrt{\\frac{F}{\\mu}}$：波速由繩子決定。' },
    ], ex: { node: 'N02', set: { race: false, f: 5 }, see: ['lam'], after: ['lam', 'lamV', 'f', 'v'], lines: [
      { q: '「位置圖上」相鄰波峰相距 0.80 m，這是哪一個量？', opts: [['波長 λ'], ['週期 T', '單位是公尺，是距離，不是時間。'], ['振幅', '振幅是上下的幅度，不是兩個波峰的距離。']], ans: 0, add: '$\\lambda=0.80\\,\\mathrm{m}$' },
      { q: '「時間圖上」相鄰波峰相隔 0.20 s，這是？', opts: [['波長 λ', '單位是秒，是時間。'], ['週期 T'], ['波速 v', '波速的單位是 m/s。']], ans: 1, add: '$T=0.20\\,\\mathrm{s}$' },
      { q: '要用 v = fλ，還缺頻率。f 等於？', opts: [['0.20 Hz', '那是週期的數字。頻率是週期的倒數。'], ['1 ÷ 0.20 = 5.0 Hz'], ['0.80 ÷ 0.20 = 4.0 Hz', '這是波長除以週期，得到的是波速。']], ans: 1, add: '$f=\\frac{1}{T}=5.0\\,\\mathrm{Hz}$' },
      { q: '最後代進 v = fλ：', opts: [['5.0 ÷ 0.80', '公式是相乘。'], ['5.0 × 0.80'], ['0.20 × 0.80', '0.20 是週期，公式裡要放頻率。']], ans: 1, add: '$v=f\\lambda=5.0\\times0.80$' }] } },

    // ───────────────────────── 2 駐波 ─────────────────────────
    string: { steps: [
      { sec: '兩個波相遇', t: '讓兩個波撞在一起', say: '左邊來一個高 3 cm 的波，右邊來一個高 2 cm 的波。', set: { mode: 'pulse', h1: 3, h2: 2 }, see: [], ctl: ['tt'],
        do: { text: '拉動時間，讓兩個波剛好重疊在正中間。', test: l => l.p.tt === 50, tip: '把時間滑桿拉到正中間，也可以用 + − 微調。' }, got: '停在這裡。重疊的地方現在有多高？先猜，下一步再看。' },
      { key: 'add', t: '重疊時有多高？', say: '繩子上同一點，同時被兩個波往上推。', keep: true, set: { mode: 'pulse', h1: 3, h2: 2, tt: 50 }, see: [], ctl: [],
        ask: { q: '重疊的地方，高度會是多少？', opts: [['3 cm，看比較大的那個', '兩個波都在往上推，小的那個也有出力。'], ['5 cm'], ['1 cm', '方向相反才需要相減，這兩個都向上。']], ans: 1 }, after: ['sum'], got: '3 + 2 = 5 cm。相遇時把兩個波的位移直接相加，這叫疊加原理。' },
      { t: '一個向上、一個向下', say: '換右邊的波向下 2 cm。向下就記成 −2。', set: { mode: 'pulse', h1: 3, h2: -2, tt: 50 }, see: [], ctl: [],
        ask: { q: '重疊的地方，高度會是多少？', opts: [['+5 cm', '一個往上推，一個往下拉，會互相抵消一部分。'], ['+1 cm'], ['−1 cm', '往上的 3 比往下的 2 大，結果會偏向哪邊？']], ans: 1 }, after: ['sum'], got: '3 + (−2) = +1 cm。加的時候要帶正負號。', note: '疊加原理：相遇時，位移帶正負號直接相加。' },
      { sec: '駐波怎麼來的', t: '波撞到柱子', say: '現在繩子右端綁在柱子上。水宮鳥一直抖，藍色是他送出去、往右走的波。', set: { f: 2, split: 'R', env: false }, see: ['split'], ctl: [], slow: true,
        ask: { q: '往右的波撞到固定的柱子，接下來會？', opts: [['消失不見', '能量不會憑空消失，想想球丟到牆上。'], ['反射，變成往左走'], ['穿過柱子', '繩子只到柱子為止，波沒有路可以往前。']], ans: 1 }, got: '波會反射回來。所以繩子上同時有往右、往左兩列波。' },
      { key: 'two', t: '現在有兩列波', say: '橘色就是反射回來的波。按慢動作，分別盯著藍色和橘色看。', set: { f: 2, split: true, env: false }, see: ['split'], ctl: [], slow: true,
        ask: { q: '這兩列波有什麼不一樣？', opts: [['波長不一樣', '比比看，兩條虛線的波峰間距差不多長。'], ['快慢不一樣', '同一條繩子，波速是一樣的。'], ['走的方向相反']], ans: 2 }, got: '波長、頻率、快慢都一樣，只有方向相反。', note: '駐波 = 兩列條件相同、方向相反的波相加。' },
      { key: 'node', t: '把兩列波加起來', say: '紫色是真正的繩子，也就是藍色加橘色。仔細看，有些地方好像都不動。', set: { f: 2, split: true, env: false }, see: ['split', 'sum', 'pick'], ctl: [], slow: true, init: l => { l.pick = null; },
        do: { text: '在繩子中段，點一個「從頭到尾都不動」的位置。', test: l => l.where() === 'node' && l.pick > .6 && l.pick < 4.4, tip: '看藍色和橘色：什麼地方永遠一上一下，剛好抵消？試試繩子正中央。' }, got: '這裡藍色和橘色永遠抵消，所以不動。這種點叫波節。' },
      { t: '找擺動最大的地方', say: '有不動的點，也有動最大的點。', keep: true, set: { f: 2, split: true, env: false }, see: ['split', 'sum', 'pick'], ctl: [], slow: true, init: l => { l.pick = null; },
        do: { text: '點一個擺動最大的位置。', test: l => l.where() === 'anti', tip: '在兩個不動點的正中間找。' }, got: '這種點叫波腹。波節和波腹的位置都固定不動，看起來像波「站著不走」，所以叫駐波。', note: '波節始終不動，波腹擺動最大。' },
      { sec: '數波腹，算波長', key: 'half', t: '一個鼓起是多長？', say: '黃色是繩子擺動的範圍。相鄰兩個波節之間，剛好一個鼓起。', set: { f: 2, env: true }, see: ['sum', 'node', 'half'], ctl: [], slow: true,
        ask: { q: '一個完整的波要有一個波峰「和」一個波谷。那一個鼓起是？', opts: [['一個波長', '看紫色繩子：這一段裡只有波峰，或只有波谷。'], ['半個波長'], ['四分之一波長', '從不動到最高才是四分之一。這裡是從不動、最高、再回到不動。']], ans: 1 }, after: ['lamV'], got: '只有一半，所以相鄰波節的距離是 $\\frac{\\lambda}{2}$。', note: '相鄰波節的距離是 $\\frac{\\lambda}{2}$。' },
      { key: 'L', t: '由繩長算波長', say: '這條繩子長 5.0 m，現在有 2 個波腹。', keep: true, set: { f: 2, env: true }, see: ['sum', 'node', 'n', 'len'], ctl: [], slow: true,
        build: [
          { q: '2 個波腹，繩子上裝了幾個「半波長」？', opts: [['1 個', '一個波腹就是一個半波長。'], ['2 個'], ['4 個', '一個波腹是一個半波長，不是兩個。']], ans: 1, add: '$5.0=2\\times\\frac{\\lambda}{2}$' },
          { q: '所以波長是多少？', opts: [['2.5 m', '2.5 m 是一個鼓起，也就是半個波長。'], ['5.0 m'], ['10 m', '2 個半波長合起來，就是 1 個波長。']], ans: 1, add: '$\\lambda=5.0\\,\\mathrm{m}$' },
          { q: '如果換成 n 個波腹，繩長 L 要怎麼寫？', opts: [['$L=n\\lambda$', '一個波腹只有半個波長。'], ['$L=n\\frac{\\lambda}{2}$'], ['$L=\\frac{\\lambda}{2n}$', '波腹越多，裝的半波長越多，要用乘的。']], ans: 1, add: '$L=n\\frac{\\lambda}{2}$' }],
        got: '數一數波腹，就能算出波長。', note: '兩端固定：$L=n\\frac{\\lambda}{2}$，n 是波腹數。' },
      { sec: '哪些頻率才可以', t: '找出第一個頻率', say: '現在自己抖抖看。大部分的頻率，繩子只會亂晃。', set: { f: .4 }, see: ['sum', 'n', 'f'], ctl: ['f'], cmp: true, init: l => { l.got = {}; },
        do: { text: '從最慢開始往上調，找到只有 1 個波腹的大擺動。', test: l => l.n() === 1, tip: '一次按一下「+」，慢慢往上加，看到黃色突然變大就停。' }, got: '在 1.00 Hz 突然變大了。不是越快越大，而是剛好對的頻率才會大，這叫共振。', note: '頻率剛好對了，擺動才會特別大（共振）。' },
      { t: '再找 2 個波腹', say: '繼續往上加。', keep: true, see: ['sum', 'n', 'f'], ctl: ['f'],
        do: { text: '找到 2 個波腹。', test: l => l.n() === 2, tip: '一直加到 1 Hz 的兩倍附近。' }, got: '在 2.00 Hz。中間那些頻率，都沒辦法形成大擺動。' },
      { t: '先預測，再驗證', say: '1 個波腹在 1 Hz，2 個波腹在 2 Hz。', keep: true, see: ['sum', 'n', 'f'], ctl: [],
        ask: { q: '3 個波腹會在幾 Hz？', opts: [['2.5 Hz', '看規律：波腹多 1 個，頻率多了多少？'], ['3 Hz'], ['4 Hz', '看規律：波腹多 1 個，頻率多了多少？']], ans: 1 }, got: '合理的預測。下一步去試試看對不對。' },
      { t: '驗證你的預測', say: '科學家也是這樣：先預測，再動手確認。', keep: true, see: ['sum', 'n', 'f', 'got'], ctl: ['f'],
        do: { text: '調到你預測的頻率，看是不是 3 個波腹。', test: l => l.n() === 3, tip: '調到 3.00 Hz。' }, got: '猜對了！頻率是 1 : 2 : 3，都是最低頻率的整數倍。', note: '能共振的頻率，是最低頻率的 1、2、3… 倍。' },
      { key: 'fn', t: '為什麼是整數倍？', say: '用已經學過的兩個式子，把它推出來。', keep: true, see: ['sum', 'n', 'f'], ctl: [],
        build: [
          { q: '由 $L=n\\frac{\\lambda}{2}$，波長是？', opts: [['$\\lambda=\\frac{2L}{n}$'], ['$\\lambda=\\frac{nL}{2}$', '等號兩邊同時乘以 2，再除以 n。'], ['$\\lambda=2nL$', '波腹越多，波長應該越短。']], ans: 0, add: '$\\lambda=\\frac{2L}{n}$' },
          { q: '由 $v=f\\lambda$，頻率是？', opts: [['$f=v\\lambda$', '把 λ 移到另一邊要用除的。'], ['$f=\\frac{v}{\\lambda}$'], ['$f=\\frac{\\lambda}{v}$', '分子分母反了。']], ans: 1, add: '$f=\\frac{v}{\\lambda}$' },
          { q: '把第一行的 λ 代進去，得到？', opts: [['$f=\\frac{nv}{2L}$'], ['$f=\\frac{2Lv}{n}$', '除以一個分數，等於乘上它的倒數。'], ['$f=\\frac{v}{2nL}$', '除以 2L/n，n 會跑到分子。']], ans: 0, add: '$f_n=\\frac{nv}{2L}$' }],
        got: '代入這條繩子：v = 10 m/s、L = 5.0 m，最低頻率 10 ÷ 10 = 1 Hz，和你找到的一樣。', note: '兩端固定的共振頻率：$f_n=\\frac{nv}{2L}$' },
    ], ex: { node: 'N04', set: { f: 3 }, see: ['sum', 'node', 'n'], lines: [
      { q: '3 個波腹，弦長 0.60 m 等於？', opts: [['3 個波長', '一個波腹只有半個波長。'], ['3 個半波長'], ['半個波長', '那是只有 1 個波腹的情形。']], ans: 1, add: '$0.60=3\\times\\frac{\\lambda}{2}$' },
      { q: '一個半波長就是 0.60 ÷ 3 = 0.20 m。波長是？', opts: [['0.20 m', '這是半個波長，還要再乘 2。'], ['0.10 m', '要乘 2，不是除以 2。'], ['0.40 m']], ans: 2, add: '$\\lambda=0.40\\,\\mathrm{m}$' },
      { q: '題目給了 v = 120 m/s，要求頻率，用哪個算式？', opts: [['120 × 0.40', '$v=f\\lambda$，要求 f 是用除的。'], ['0.40 ÷ 120', '分子分母反了。'], ['120 ÷ 0.40']], ans: 2, add: '$f=\\frac{v}{\\lambda}=\\frac{120}{0.40}$' }] } },

    // ───────────────────────── 3 空氣柱 ─────────────────────────
    tube: { steps: [
      { sec: '看見管子裡的聲音', key: 'end', t: '空氣也在振動', say: '小圓點代表空氣。音叉響的時候，管子裡的空氣會上下來回振動。', set: { l: .25, wave: false }, see: ['ends'], ctl: [], slow: true,
        ask: { q: '哪裡的空氣動得最大？', opts: [['靠近管口'], ['靠近水面', '盯著最靠近水面的那一排，它幾乎沒動。'], ['每個地方都一樣', '比較最上面和最下面那一排。']], ans: 0 }, got: '管口的空氣可以自由進出，動得最大，這裡是波腹。' },
      { t: '水面為什麼不動？', say: '最靠近水面的空氣幾乎不動。想想上一關：繩子綁在柱子上的那一端。', keep: true, set: { l: .25, wave: false }, see: ['ends'], ctl: [], slow: true,
        ask: { q: '水面這一端是？', opts: [['波腹', '波腹是動得最大的地方。'], ['波節'], ['波長', '波長是一段距離，不是一個點。']], ans: 1 }, got: '水面擋住空氣，不能上下動，所以是波節。一端被封住的管子叫「閉管」。', note: '閉管：封閉端是波節，開口端是波腹。' },
      { sec: '找大聲的位置', key: 'quarter', t: '找到第一次大聲', say: '水面現在很高，聲音很小。可以打開聲音，用耳朵找。', set: { l: .06, wave: false }, see: ['l'], ctl: ['l', 'sound'], init: l => { l.marks[342] = []; },
        do: { text: '拖著水面慢慢往下，停在第一個變大聲的位置。', test: l => l.count(342) >= 1, tip: '看水宮鳥的表情。大約在 20 到 30 cm 之間，找到就停一下。' }, got: '找到了，空氣柱長 25.0 cm。這時空氣柱和音叉「共鳴」。' },
      { t: '這時裝了多少波長？', say: '黃色的寬度代表空氣振動的大小：水面是 0，管口最大。', keep: true, set: { l: .25, wave: true }, see: ['ends', 'l'], ctl: [],
        ask: { q: '從波節到「下一個波節」是半個波長。那從波節到波腹呢？', opts: [['半個波長', '波腹在兩個波節的正中間，只走了一半的路。'], ['四分之一波長'], ['一個波長', '一個波長裡有兩段「波節到波節」。']], ans: 1 }, got: '是一半的一半，也就是 $\\frac{\\lambda}{4}$。第一次共鳴時，空氣柱長度就是四分之一波長。', note: '波節到相鄰波腹是 $\\frac{\\lambda}{4}$。' },
      { t: '再往下找一次', say: '水面繼續下降，還會再大聲嗎？', keep: true, set: { l: .3, wave: true }, see: ['l', 'marks', 'num'], ctl: ['l', 'sound'], cmp: true,
        do: { text: '找到第二次變大聲的位置。', test: l => l.count(342) >= 2, tip: '還要往下降不少，大約 70 到 80 cm。' }, got: '第二次在 75.0 cm。中間那一大段都很小聲。' },
      { key: 'more', t: '管子裡多了什麼？', say: '比較黃色的形狀：25 cm 時只有一段喇叭口，現在下面多了一個完整的鼓起。', keep: true, set: { l: .75, wave: true }, see: ['l', 'marks'], ctl: [],
        ask: { q: '多出來的那一個鼓起，是多長？', opts: [['四分之一波長', '鼓起是從波節到下一個波節。'], ['半個波長'], ['一個波長', '上一關學過：一個鼓起只有一半的波。']], ans: 1 }, got: '從波節到波節，剛好 $\\frac{\\lambda}{2}$。所以每次再大聲，空氣柱就多了半個波長。', note: '相鄰兩次共鳴，空氣柱長度差 $\\frac{\\lambda}{2}$。' },
      { sec: '用它量聲速', key: 'diff', t: '算出聲波的波長', say: '聲波看不見，但你手上已經有兩個長度：25.0 cm 和 75.0 cm。', keep: true, set: { l: .75, wave: true }, see: ['marks', 'num', 'gap'], ctl: [],
        build: [
          { q: '兩次共鳴的長度差是？', opts: [['75.0 − 25.0 = 50.0 cm'], ['75.0 + 25.0 = 100.0 cm', '要找「多了多少」，用減的。']], ans: 0, add: '$\\ell_2-\\ell_1=50.0\\,\\mathrm{cm}$' },
          { q: '這 50.0 cm 是多少波長？', opts: [['一個波長', '回到上一步：多出來的是一個鼓起。'], ['半個波長'], ['四分之一波長', '那是第一次共鳴的長度。']], ans: 1, add: '$\\frac{\\lambda}{2}=50.0\\,\\mathrm{cm}$' },
          { q: '所以波長是？', opts: [['25.0 cm', '半個波長是 50，整個波長要更長。'], ['100.0 cm']], ans: 1, add: '$\\lambda=100.0\\,\\mathrm{cm}=1.00\\,\\mathrm{m}$' }],
        got: '用一把尺，就量出了看不見的聲波波長。' },
      { t: '再算出聲速', say: '音叉的頻率是 342 Hz，波長是 1.00 m。', keep: true, set: { l: .75, wave: true }, see: ['marks', 'num', 'lamV'], ctl: [],
        ask: { q: '聲速是多少？', opts: [['1.00 ÷ 342', '用第一關的式子：$v=f\\lambda$，是頻率乘以波長。'], ['342 × 1.00 = 342 m/s'], ['342 × 0.50 = 171 m/s', '0.50 m 是半個波長，要用整個波長。']], ans: 1 }, got: '$v=f\\lambda$ 對聲波也成立，聲速是 342 m/s。', note: '由共鳴求聲速：先求 λ，再用 $v=f\\lambda$。' },
      { key: 'end2', t: '為什麼要用減的？', say: '真實實驗裡，管口的波腹會比管口再高出一小段，每次都多一樣的長度，叫管口修正。', keep: true, set: { l: .75, wave: true }, see: ['marks', 'num', 'gap'], ctl: [],
        ask: { q: '為什麼用兩次的「差」，比直接拿第一次乘以 4 更準？', opts: [['因為相減時，多出來的那一小段會抵消'], ['因為減法比較好算', '和好不好算無關。兩次都多了同樣的一小段，相減會怎樣？'], ['因為第二次比較大聲', '大小聲不影響長度的準確。']], ans: 0 }, got: '兩次都多一樣長，一減就不見了。所以實驗題通常都用長度差來算。', note: '用長度差計算，可以消去管口修正。' },
      { sec: '換一支音叉', t: '先預測', say: '換成 684 Hz 的音叉，頻率變成 2 倍。空氣沒換，聲速還是 342 m/s。原本 342 Hz 時，波長是 1.00 m。', set: { f: 684, l: .06 }, see: ['l'], ctl: [],
        ask: { q: '和原本比，波長會變成？', opts: [['2 倍', '$v=f\\lambda$，v 不變時，f 變大，λ 要怎麼變？'], ['一半'], ['不變', '不變的是聲速。']], ans: 1 }, got: '波長變成 0.50 m，所以大聲的位置會靠得比較近。' },
      { t: '找出前兩個位置', say: '四分之一波長是 12.5 cm。第一個應該就在那附近。', set: { f: 684, l: .06 }, see: ['l', 'marks', 'num'], ctl: ['l', 'sound'], init: l => { l.marks[684] = []; },
        do: { text: '用 684 Hz 音叉，找出前兩個大聲的位置。', test: l => l.count(684) >= 2, tip: '第一個在 12.5 cm，再加半個波長（25 cm）就是第二個。' }, got: '12.5 cm 和 37.5 cm，相差 25.0 cm，正好是半個波長。' },
      { key: 'odd', t: '寫出規律', say: '把找到的位置都用四分之一波長（12.5 cm）來數。', keep: true, set: { f: 684, l: .375 }, see: ['l', 'marks', 'num'], ctl: [],
        build: [
          { q: '第一個 12.5 cm 是 1 份 λ/4。第二個 37.5 cm 是幾份？', opts: [['2 份', '12.5 × 2 = 25，還不到 37.5。'], ['3 份'], ['4 份', '12.5 × 4 = 50，超過了。']], ans: 1, add: '1 份、3 份…' },
          { q: '每次多半個波長，也就是多 2 份。第三個是？', opts: [['4 份', '3 份再加 2 份是多少？'], ['5 份，62.5 cm'], ['6 份', '3 份再加 2 份是多少？']], ans: 1, add: '1、3、5…份，都是奇數' },
          { q: '所以共鳴時的空氣柱長度是？', opts: [['$\\frac{\\lambda}{4}$ 的奇數倍'], ['$\\frac{\\lambda}{2}$ 的整數倍', '第一個只有 λ/4，不是 λ/2 的整數倍。'], ['$\\lambda$ 的整數倍', '第一個位置比一個波長短很多。']], ans: 0, add: '$\\ell=\\frac{m\\lambda}{4}\\text{，}m=1,3,5\\dots$' }],
        got: '因為一端一定是波節、另一端一定是波腹，所以只能是奇數份。', note: '閉管共鳴：$\\ell=\\frac{m\\lambda}{4}$，m 是奇數。' },
    ], ex: { node: 'N12', set: { l: .25 }, see: ['marks'], lines: [
      { q: '相鄰兩次共鳴長度 0.20 m 和 0.62 m，第一步先算？', opts: [['0.20 × 4', '這樣會受管口修正影響。題目給了兩個長度，用差值。'], ['0.62 − 0.20 = 0.42 m'], ['0.62 + 0.20', '要找「多了多少」。']], ans: 1, add: '$\\ell_2-\\ell_1=0.42\\,\\mathrm{m}$' },
      { q: '0.42 m 是半個波長，波長是？', opts: [['0.21 m', '半個是 0.42，整個要乘 2。'], ['0.42 m', '這還只是半個波長。'], ['0.84 m']], ans: 2, add: '$\\lambda=0.84\\,\\mathrm{m}$' },
      { q: '最後求聲速：', opts: [['400 × 0.84'], ['400 ÷ 0.84', '$v=f\\lambda$ 是相乘。'], ['400 × 0.42', '0.42 是半個波長。']], ans: 0, add: '$v=f\\lambda=400\\times0.84$' }] } },

    // ───────────────────────── 4 折射 ─────────────────────────
    light: { steps: [
      { sec: '先學會量角度', key: 'normal', t: '角度從哪裡量？', say: '灰色虛線垂直於水面，叫做法線。光的角度，一律從法線量起。', set: { a: 35, from: 'top' }, see: ['q'], ctl: [],
        ask: { q: '圖上哪一個是「入射角」？', opts: [['甲：光和法線的夾角'], ['乙：光和水面的夾角', '乙是從水面量的。角度要從法線（虛線）量起。']], ans: 0 }, got: '從法線量。題目如果給的是「和水面的夾角」，要先用 90° 去減。', note: '入射角、折射角都從法線量起。' },
      { t: '直直射進去', say: '先試最簡單的情況：光沿著法線射進水裡。', set: { a: 35, from: 'top' }, see: ['a'], ctl: ['a'],
        do: { text: '把入射角調到 0°。', test: l => l.p.a === 0, tip: '把手電筒拖到正上方，或把滑桿拉到最左邊。' }, got: '沿著法線進去，光直直走，不會轉彎。斜著射才會偏。' },
      { sec: '光為什麼轉彎', key: 'bend', t: '斜斜射進水裡', say: '光從空氣斜斜射進水裡，在水面轉了彎。', set: { a: 50, from: 'top' }, see: [], ctl: [],
        ask: { q: '進到水裡的光，和法線的距離變得？', opts: [['比較靠近法線'], ['比較遠離法線', '比較水面上、下兩段光和虛線的夾角，下面那段比較小。'], ['一樣', '如果一樣，光就會是一直線。看看水面那裡有沒有折。']], ans: 0 }, got: '空氣進水，光會「偏向法線」。' },
      { key: 'freq', t: '光在水裡走得比較慢', say: '光束上的白色橫紋就是一個一個的波。看看上面和下面有什麼不同。', set: { a: 50, from: 'top' }, see: ['a', 'b'], ctl: [], slow: true,
        ask: { q: '橫紋的間隔就是波長。進到水裡之後？', opts: [['間隔變大', '仔細比較水面上、下兩段的橫紋，哪邊比較擠？'], ['間隔變小'], ['沒有變', '仔細比較水面上、下兩段的橫紋，哪邊比較擠？']], ans: 1 }, got: '波長變短，因為光在水裡走得比較慢。每秒通過的橫紋數沒有變，所以頻率不變。', note: '光進入折射率大的介質：變慢、波長變短、頻率不變。' },
      { t: '折射率 n', say: '光在某種介質裡越慢，折射率 n 就越大：$n=\\frac{c}{v}$，c 是真空中的光速。', keep: true, set: { a: 50, from: 'top' }, see: ['a', 'b'], ctl: [],
        ask: { q: '空氣 n = 1、水 n = 1.33。哪一邊的角度比較小？', opts: [['n 小的那一邊', '看圖：水裡的角度是 35.2°，空氣裡是 50.0°。'], ['n 大的那一邊']], ans: 1 }, got: 'n 越大，光越慢，角度越小。', note: '折射率 $n=\\frac{c}{v}$。n 大的那一邊，角度小。' },
      { t: '角度之間的規律', say: '換三個入射角，把資料記下來。sin 值我幫你按好計算機。', set: { a: 20, from: 'top' }, see: ['a', 'b'], ctl: ['a'],
        rec: { id: 'g1', cols: ['入射角', '折射角', '1 × sin 入射角', '1.33 × sin 折射角'], rows: [30, 45, 60].map(a => { const s = Math.sin(a * Math.PI / 180), b = Math.asin(s / 1.33) * 180 / Math.PI; return { name: `把入射角調到 ${a}°`, test: l => near(l.p.a, a), vals: l => [a + '°', l.calc().b.toFixed(1) + '°', s.toFixed(2), (1.33 * Math.sin(l.calc().b * Math.PI / 180)).toFixed(2)], def: [a + '°', b.toFixed(1) + '°', s.toFixed(2), s.toFixed(2)] }; }) }, got: '記好了。下一步比較右邊兩欄。' },
      { key: 'snell', t: '看出關係了嗎？', say: '一排一排看，比較最後兩格。', keep: true, set: { a: 60, from: 'top' }, see: ['a', 'b'], ctl: [], tab: 'g1',
        ask: { q: '最後兩欄有什麼關係？', opts: [['左邊總是比較大', '每一列單獨看，兩格的數字一樣嗎？'], ['兩個都一樣'], ['沒有規律', '每一列單獨看，兩格的數字一樣嗎？']], ans: 1 }, got: '每次都相等：$n_1\\sin\\theta_1=n_2\\sin\\theta_2$。這叫司乃耳定律。', note: '司乃耳定律：$n_1\\sin\\theta_1=n_2\\sin\\theta_2$' },
      { sec: '光出不去的時候', t: '改從水裡往上照', say: '現在手電筒在水裡，光從水射向空氣。', set: { a: 25, from: 'bot' }, see: ['a', 'b'], ctl: [],
        ask: { q: '光出來到空氣後，會？', opts: [['偏向法線', '空氣的 n 比較小，角度會比較大還是比較小？'], ['偏離法線']], ans: 1 }, got: '方向反過來了。空氣的 n 小、角度大，所以偏離法線，越來越貼近水面。' },
      { key: 'tc', t: '讓光貼著水面', say: '入射角越大，折射角也越大，而且折射角跑得比較快。', keep: true, set: { a: 25, from: 'bot' }, see: ['a', 'b'], ctl: ['a'],
        do: { text: '慢慢加大入射角，讓折射角超過 80°，但光還出得來。', test: l => { const c = l.calc(); return !c.tir && c.b > 80; }, tip: '大約 48° 附近。用 + − 一次加 0.5°。' }, got: '折射光幾乎貼著水面了。折射角最大只能到 90°。' },
      { t: '再加大一點呢？', say: '折射角已經快到 90° 了。', keep: true, set: { a: 48, from: 'bot' }, see: ['a', 'b'], ctl: [],
        ask: { q: '入射角再加大，會發生什麼事？', opts: [['折射角超過 90°', '超過 90° 就回到水裡了，那還叫折射嗎？'], ['沒有折射光，全部反射回水裡'], ['光停在水面', '光不會停下來，能量要有地方去。']], ans: 1 }, got: '你的預測是「全部反射」。去驗證看看。' },
      { t: '驗證：全反射', say: '繼續加大入射角。', keep: true, set: { a: 48, from: 'bot' }, see: ['a', 'b', 'tir'], ctl: ['a'], cmp: true, init: l => { l.seen.tir = false; },
        do: { text: '加大到光完全出不去。', test: l => l.calc().tir && l.p.a > 50, tip: '超過 50° 就看得很清楚。' }, got: '光全部被反射回水裡，這叫「全反射」。' },
      { key: 'tcf', t: '那個關鍵的角度', say: '折射角「剛好 90°」時的入射角，叫做臨界角 θc。用司乃耳定律算出來。', keep: true, set: { a: 48.5, from: 'bot' }, see: ['a', 'b', 'tc'], ctl: [],
        build: [
          { q: '臨界角的時候，折射角是？', opts: [['0°', '0° 是沿著法線。貼著水面是幾度？'], ['90°'], ['48.8°', '那是入射角。']], ans: 1, add: '$n_1\\sin\\theta_c=n_2\\sin90^\\circ$' },
          { q: 'sin 90° 等於？', opts: [['0', 'sin 0° 才是 0。'], ['1'], ['90', 'sin 值不會超過 1。']], ans: 1, add: '$n_1\\sin\\theta_c=n_2$' },
          { q: '所以 sin θc 等於？', opts: [['$\\frac{n_2}{n_1}$'], ['$\\frac{n_1}{n_2}$', '把 n₁ 移到右邊是用除的。'], ['$n_1n_2$', '把 n₁ 移到右邊是用除的。']], ans: 0, add: '$\\sin\\theta_c=\\frac{n_2}{n_1}$' }],
        got: '水到空氣：1 ÷ 1.33 = 0.75，θc 約 48.8°，和實驗台一樣。入射角超過它，就全反射。', note: '臨界角：$\\sin\\theta_c=\\frac{n_2}{n_1}$（n₁ 是光原本所在的介質）' },
      { key: 'two', t: '反過來也會嗎？', say: '這次從空氣往水裡照，把角度開到很大。', set: { a: 30, from: 'top' }, see: ['a', 'b', 'tir', 'tc'], ctl: ['a'],
        do: { text: '把入射角拉到 80° 以上，看會不會全反射。', test: l => l.p.a >= 80, tip: '一直拉到最右邊。' }, got: '不會！光進到 n 大的水裡，角度變小，永遠到不了 90°。所以全反射有兩個條件：① 從 n 大射向 n 小　② 入射角大於臨界角。', note: '全反射兩條件：n 大射向 n 小，而且入射角大於臨界角。' },
      { key: 'dia', t: '鑽石為什麼特別閃？', say: '剛才水的 n 是 1.33，臨界角 48.8°。鑽石的 n 大約是 2.4，比水大很多。', set: { a: 20, from: 'bot', bot: 'diamond' }, see: ['a', 'b', 'tir'], ctl: ['a', 'bot'],
        ask: { q: '用 $\\sin\\theta_c=\\frac{n_2}{n_1}$ 想：從水換成鑽石，$n_1$ 變大，臨界角會？', opts: [['變大', '分母變大，整個分數會變大還是變小？'], ['變小'], ['不變', '公式裡有 n₁，會受影響。']], ans: 1 }, got: '1 ÷ 2.4 = 0.42，臨界角只有約 24.6°。光很容易在裡面一直全反射，所以閃閃發亮。自己拉拉看，超過 25° 就出不去了。', note: 'n₁ 越大，臨界角越小，越容易全反射。' },
    ], ex: { node: 'N15', set: { a: 50, bot: 'glass', from: 'bot' }, see: ['a'], after: ['a', 'tc', 'tir'], lines: [
      { q: '光從玻璃（1.5）射向空氣（1.0），方向符合全反射的條件嗎？', opts: [['符合，是 n 大射向 n 小'], ['不符合', '玻璃 1.5 比空氣 1.0 大。']], ans: 0, add: '① 玻璃 1.5 → 空氣 1.0，n 大到 n 小' },
      { q: '再算臨界角。sin θc 是？', opts: [['1.5 ÷ 1.0', '這樣會大於 1，sin 不可能大於 1。'], ['1.0 ÷ 1.5']], ans: 1, add: '$\\sin\\theta_c=\\frac{1.0}{1.5}=\\frac{2}{3}$，$\\theta_c\\approx41.8^\\circ$' },
      { q: '入射角 50° 和臨界角 41.8° 比：', opts: [['50° 比較大，超過了'], ['50° 比較小', '50 和 41.8，哪個大？']], ans: 0, add: '② $50^\\circ>41.8^\\circ$' }] } },

    // ───────────────────────── 5 透鏡 ─────────────────────────
    lens: { steps: [
      { sec: '用兩條光找到像', key: 'ray', t: '第一條光', say: '中間是凸透鏡。橘色的光從水宮鳥頭頂出發，和主軸平行地射向透鏡。', set: { p: 40 }, see: ['ray1'], ctl: [],
        ask: { q: '穿過透鏡後，橘色的光通過了哪一點？', opts: [['右邊的 F'], ['右邊的 2F', '看橘線和主軸相交的那一點，旁邊標的是什麼？'], ['透鏡中心', '橘光是從透鏡上方穿過的。']], ans: 0 }, got: 'F 叫做焦點。平行主軸的光，經過凸透鏡後都會通過焦點。透鏡中心到 F 的距離叫焦距 f。', note: '平行主軸的光，折射後通過焦點 F。' },
      { t: '第二條光', say: '藍色的光也從頭頂出發，但是瞄準透鏡的正中心。', set: { p: 40 }, see: ['ray2'], ctl: [],
        ask: { q: '藍色的光穿過透鏡後？', opts: [['往下彎', '拿尺比比看，藍線前後是不是同一條直線？'], ['直直穿過，沒有轉彎'], ['往上彎', '拿尺比比看，藍線前後是不是同一條直線？']], ans: 1 }, got: '通過透鏡中心的光，方向不變。', note: '通過鏡心的光，直直穿過。' },
      { t: '兩條光在哪裡碰頭？', say: '兩條光都是從水宮鳥的頭頂出發的。', set: { p: 40 }, see: ['ray1', 'ray2', 'pick'], ctl: [], init: l => { l.pick = null; },
        do: { text: '在透鏡右邊，點一下兩條光線交會的地方。', test: l => l.hit(), tip: '橘線和藍線在主軸的下方相交。' }, got: '從頭頂出發的光，又在這裡聚在一起。所以這裡就是「頭頂的像」。' },
      { key: 'why', t: '像為什麼倒過來？', say: '把整個像畫出來。', set: { p: 40 }, see: ['ray1', 'ray2', 'img'], ctl: [],
        ask: { q: '像為什麼是倒的？', opts: [['因為透鏡把水宮鳥轉了 180 度', '透鏡只會讓光轉彎，不會轉動東西。看頭頂的光跑到哪裡去了。'], ['因為頭頂發出的光，跑到主軸下方才會合']], ans: 1 }, after: ['tagI'], got: '頭頂在上面，頭頂的像在下面，所以倒過來了。光真的在那裡會合，放一張紙屏就能接到，這叫「實像」。', note: '實像：光真的會合，可以用紙屏接到，是倒立的。' },
      { sec: '移動水宮鳥', key: 'move', t: '慢慢走近透鏡', say: 'p 是水宮鳥到透鏡的距離（物距），q 是像到透鏡的距離（像距）。焦距固定 20 cm。', set: { p: 70 }, see: ['ray1', 'ray2', 'img', 'tagI', 'dims', 'p', 'qR'], ctl: ['p'],
        rec: { id: 'l1', cols: ['物距 p', '像距 q', '像和水宮鳥比'], rows: [[60, 30, '一半'], [40, 40, '一樣大'], [30, 60, '2 倍']].map(([p, q, m]) => ({ name: `把水宮鳥移到 ${p} cm`, test: l => l.p.p === p, vals: l => [p + ' cm', l.calc().q.toFixed(0) + ' cm', m], def: [p + ' cm', q + ' cm', m] })) }, got: '三個位置都記好了，回頭看看表格的變化。' },
      { t: '像怎麼變？', say: '從最上面一排看到最下面一排，水宮鳥越來越靠近焦點。', keep: true, set: { p: 30 }, see: ['ray1', 'ray2', 'img', 'tagI', 'dims', 'p', 'qR'], ctl: [], tab: 'l1', cmp: true,
        ask: { q: '倒立的像會？', opts: [['變大，也離透鏡越遠'], ['變小，也離透鏡越近', '看中間那一欄：30、40、60，是變大還是變小？'], ['大小不變', '看最右邊那一欄。']], ans: 0 }, got: '水宮鳥靠近焦點時，像變大、變遠。', note: '物體在焦點外：越靠近焦點，實像越大、越遠。' },
      { sec: '找出公式', key: 'formula', t: 'p 和 q 的關係', say: '用第一排來試：p = 60、q = 30、f = 20。把它們都變成倒數。', set: { p: 60 }, see: ['ray1', 'ray2', 'img', 'tagI', 'dims', 'p', 'qR'], ctl: [], tab: 'l1',
        build: [
          { q: '$\\frac{1}{60}+\\frac{1}{30}$ 通分後是？', opts: [['$\\frac{1}{90}$', '分數相加要先通分，不能把分母直接相加。'], ['$\\frac{3}{60}$'], ['$\\frac{2}{90}$', '分數相加要先通分：1/30 = 2/60。']], ans: 1, add: '$\\frac{1}{60}+\\frac{1}{30}=\\frac{3}{60}$' },
          { q: '$\\frac{3}{60}$ 約分後是？', opts: [['$\\frac{1}{20}$'], ['$\\frac{1}{30}$', '分子分母同除以 3。'], ['$\\frac{3}{20}$', '分子也要除以 3。']], ans: 0, add: '$=\\frac{1}{20}$' },
          { q: '這個 20，剛好是？', opts: [['物距', '物距是 60。'], ['像距', '像距是 30。'], ['焦距 f']], ans: 2, add: '$\\frac{1}{p}+\\frac{1}{q}=\\frac{1}{f}$' }],
        got: '拿第二排檢查：1/40 + 1/40 = 1/20，也對。這就是薄透鏡公式。', note: '薄透鏡公式：$\\frac{1}{p}+\\frac{1}{q}=\\frac{1}{f}$' },
      { key: 'm', t: '像是幾倍大？', say: '看表格第三排：p = 30、q = 60，像是 2 倍大。', set: { p: 30 }, see: ['ray1', 'ray2', 'img', 'tagI', 'dims', 'p', 'qR'], ctl: [], tab: 'l1',
        ask: { q: '大小的倍數，和 p、q 有什麼關係？', opts: [['q ÷ p'], ['p ÷ q', '30 ÷ 60 是一半，但像是 2 倍大。'], ['p × q', '30 × 60 是 1800，太大了。']], ans: 0 }, got: '60 ÷ 30 = 2 倍。再加一個負號代表倒立：$m=-\\frac{q}{p}=-2$。', note: '放大率 $m=-\\frac{q}{p}$，負號代表倒立。' },
      { sec: '走進焦點裡面', t: '這就是放大鏡', say: '平常用放大鏡，東西都離鏡片很近。', set: { p: 30 }, see: ['ray1', 'ray2', 'p'], ctl: ['p'],
        do: { text: '把水宮鳥拖到焦點 F 裡面，物距調成 10 cm。', test: l => l.p.p === 10, tip: '焦距是 20 cm，所以 F 在 20 cm 的地方。繼續往透鏡靠近到 10 cm。' }, got: '注意看透鏡右邊的兩條光。' },
      { t: '光還會會合嗎？', say: '看透鏡右邊，橘色和藍色的光。', keep: true, set: { p: 10 }, see: ['ray1', 'ray2', 'p'], ctl: [],
        ask: { q: '右邊的兩條光會不會碰在一起？', opts: [['會，在更遠的地方', '越往右，兩條線的距離是變大還是變小？'], ['不會，越來越分開']], ans: 1 }, got: '它們越走越開，右邊接不到像。但是把光「往回」延長（虛線），會交在左邊。' },
      { key: 'virtual', t: '虛線的那一點', say: '從右邊看過去，眼睛以為光是直直來的，就會覺得水宮鳥在虛線相交的地方。', keep: true, set: { p: 10 }, see: ['ray1', 'ray2', 'img', 'p', 'qR'], ctl: [],
        ask: { q: '在那個位置放一張紙屏，接得到像嗎？', opts: [['接得到', '真的有光走到那裡嗎？虛線只是往回延長的線。'], ['接不到，光沒有真的到那裡']], ans: 1 }, after: ['tagI'], got: '所以叫「虛像」。它是正立、放大的，像距記成負的：q = −20 cm。', note: '虛像：光沒有真的會合，正立，像距 q 是負的。' },
      { key: 'concave', t: '換成凹透鏡', say: '凹透鏡中間薄、兩邊厚，會讓光散開。', set: { type: 'concave', p: 60 }, see: ['ray1', 'ray2', 'img', 'tagI', 'kind', 'p'], ctl: ['p'], init: l => { l.lo = 99; l.hi = 0; },
        do: { text: '把水宮鳥從 60 cm 一路拖到 10 cm，注意下方的黃色標籤。', test: l => { l.lo = Math.min(l.lo, l.p.p); l.hi = Math.max(l.hi, l.p.p); return l.lo <= 10 && l.hi >= 55; }, tip: '用滑桿慢慢往左拉到 10 cm。' }, got: '不管在哪裡，都是正立縮小的虛像。', note: '凹透鏡：永遠是正立、縮小的虛像。' },
    ], ex: { node: 'N16', set: { f: 10, p: 30 }, see: ['ray1', 'ray2', 'p'], after: ['ray1', 'ray2', 'img', 'tagI', 'dims', 'p', 'qR', 'm'], lines: [
      { q: '已知 f = 10、p = 30，要求 q。公式移項後是？', opts: [['$\\frac{1}{q}=\\frac{1}{f}-\\frac{1}{p}$'], ['$\\frac{1}{q}=\\frac{1}{f}+\\frac{1}{p}$', '把 1/p 移到右邊，要變成減。'], ['$q=f-p$', '公式裡都是倒數，不能直接相減。']], ans: 0, add: '$\\frac{1}{q}=\\frac{1}{10}-\\frac{1}{30}$' },
      { q: '通分計算：', opts: [['$\\frac{2}{30}=\\frac{1}{15}$'], ['$\\frac{1}{20}$', '要通分：1/10 = 3/30。'], ['$\\frac{4}{30}$', '是相減，不是相加。']], ans: 0, add: '$\\frac{1}{q}=\\frac{1}{15}$' },
      { q: '所以 q 是？', opts: [['$\\frac{1}{15}$ cm', '這是 1/q，要再倒過來。'], ['15 cm']], ans: 1, add: '$q=15\\,\\mathrm{cm}$（正的，是實像）' },
      { q: '放大率 m = −q / p：', opts: [['−30 ÷ 15 = −2', '分子是 q，分母是 p。'], ['−15 ÷ 30 = −0.50'], ['+0.50', '別忘了公式前面的負號。']], ans: 1, add: '$m=-0.50$' }] } },

    // ───────────────────────── 6 雙狹縫 ─────────────────────────
    slit: { steps: [
      { sec: '一道光和兩道光', t: '先只開一條縫', say: '下面那條縫先遮起來，只讓一道光通過。', set: { cover: true, y: 0 }, see: [], ctl: [],
        ask: { q: '屏幕上看起來怎麼樣？', opts: [['整片差不多亮'], ['一條亮、一條暗', '現在的屏幕上有條紋嗎？'], ['全黑', '再看一次，屏幕是有顏色的，只是不太亮。']], ans: 0 }, got: '只有一道光時，這個範圍都照得到，亮度差不多。' },
      { t: '打開第二條縫', say: '多一道光。你覺得會整片變更亮嗎？', keep: true, set: { cover: true, y: 0 }, see: [], ctl: ['cover'],
        do: { text: '把下面的縫打開。', test: l => !l.p.cover, tip: '關掉「遮住下面那條縫」。' }, got: '竟然出現一條亮、一條暗的條紋。有些地方光變多了，反而變暗！接下來找原因。' },
      { sec: '為什麼會亮、會暗', key: 'center', t: '正中央的 P 點', say: 'P 在正中央。兩道光從兩條縫走到 P。', set: { y: 0 }, see: [], ctl: [], slow: true,
        ask: { q: '這兩段路一樣長嗎？', opts: [['一樣長'], ['上面的比較長', 'P 剛好在兩條縫的正中間高度，上下是對稱的。'], ['下面的比較長', 'P 剛好在兩條縫的正中間高度，上下是對稱的。']], ans: 0 }, got: '一樣長，所以兩道光同時出發、同時到達。' },
      { t: '兩個波碰面', say: '下面畫出到達 P 的兩個波。', set: { y: 0 }, see: ['rows'], ctl: [], slow: true,
        ask: { q: '光 1 到波峰的時候，光 2 在？', opts: [['波峰'], ['波谷', '上下兩條線對齊比較，它們的起伏是一致的。']], ans: 0 }, got: '波峰遇到波峰，相加變得更大，所以中央最亮。這叫「相長」。', note: '波峰遇波峰 → 加強 → 亮。' },
      { key: 'half', t: '往上移，路就不一樣長了', say: 'P 往上移，下面那道光要多走一段。多走的部分用橘色粗線標出來，叫做光程差。', set: { y: 0 }, see: ['rows', 'extra'], ctl: ['y'], slow: true,
        do: { text: '慢慢把 P 往上拖，直到兩個波一個在波峰、一個在波谷。', test: l => near(l.path(), .5, .06), tip: '看最下面那條「相加」，拖到它變成一條平平的線。大約在 1.5 mm。' }, got: '停！看下面：光 1 往上時，光 2 剛好往下，相加是 0。' },
      { t: '這裡多走了多少？', say: '現在 P 在一條暗紋上。看橘色多出來的那一段。', keep: true, set: { y: 1.5 }, see: ['rows', 'extra'], ctl: [], slow: true,
        ask: { q: '下面那道光多走了？', opts: [['一個波長', '一個完整的波有波峰也有波谷。橘色只有其中一半。'], ['半個波長'], ['沒有多走', '橘色粗線就是多走的部分。']], ans: 1 }, got: '多走半個波長，波峰就會遇到波谷，互相抵消，所以是暗的。這叫「相消」。', note: '光程差半個波長 → 波峰遇波谷 → 暗。' },
      { t: '再往上，多走一整個波長', say: '先預測，再去試。', keep: true, set: { y: 1.5 }, see: ['rows', 'extra'], ctl: [],
        ask: { q: '如果剛好多走一整個波長，會是亮還是暗？', opts: [['亮'], ['暗', '晚了一整個波，波峰會不會又對上波峰？']], ans: 0 }, got: '晚一整個波，又會波峰對波峰。去確認看看。' },
      { t: '驗證你的預測', say: '實驗台下方多了光程差的讀數。', keep: true, set: { y: 1.5 }, see: ['rows', 'extra', 'path'], ctl: ['y'],
        do: { text: '把 P 拖到光程差 1.00 λ 的地方。', test: l => near(l.path(), 1, .04), tip: '大約在 3.0 mm。' }, got: '是亮的！預測正確。' },
      { key: 'rule', t: '整理成規律', say: '中央是 0 個波長，亮。0.5 個，暗。1 個，亮。', keep: true, set: { y: 3 }, see: ['rows', 'extra', 'path'], ctl: ['y'],
        build: [
          { q: '再往上，光程差 2 個波長的地方是？', opts: [['亮紋'], ['暗紋', '整數個波長，波峰會對上波峰。']], ans: 0, add: '亮紋：0、1、2、3…個波長' },
          { q: '亮紋的光程差可以寫成？', opts: [['$\\Delta\\ell=n\\lambda$'], ['$\\Delta\\ell=\\frac{n\\lambda}{2}$', 'n = 1 時會變成半個波長，那是暗紋。']], ans: 0, add: '$\\Delta\\ell=n\\lambda\\text{，}n=0,1,2\\dots$' },
          { q: '第 1 暗紋差 0.5 個波長，第 2 暗紋差幾個？', opts: [['1 個', '1 個是亮紋。'], ['1.5 個'], ['2 個', '2 個是亮紋。']], ans: 1, add: '暗紋：0.5、1.5、2.5…個波長' },
          { q: '第 m 暗紋的光程差是？', opts: [['$\\Delta\\ell=(m-\\frac{1}{2})\\lambda$'], ['$\\Delta\\ell=(m+\\frac{1}{2})\\lambda$', '代 m = 1 檢查：會得到 1.5，但第 1 暗紋是 0.5。'], ['$\\Delta\\ell=m\\lambda$', '這是亮紋。']], ans: 0, add: '$\\Delta\\ell=(m-\\frac{1}{2})\\lambda$' }],
        got: '判斷亮暗只要問一句：兩道光差了幾個波長？', note: '亮紋 $\\Delta\\ell=n\\lambda$；暗紋 $\\Delta\\ell=(m-\\frac{1}{2})\\lambda$' },
      { key: 'cover', t: '在暗紋遮掉一道光', say: 'P 停在第 1 暗紋。回到一開始你猜的問題。', set: { y: 1.5 }, see: ['rows'], ctl: ['cover'], cmp: true, init: l => { l.seen.cover = false; },
        do: { text: '遮住下面那條縫，看右下角 P 的亮度。', test: l => l.p.cover, tip: '打開「遮住下面那條縫」。' }, got: '反而亮了！暗紋不是沒有光到，而是兩道光互相抵消。少一道，就沒得抵消。', note: '暗紋是兩道光抵消的結果，遮住一縫反而有光。' },
      { sec: '條紋有多寬', key: 'd', t: '把兩條縫靠近', say: '相鄰兩條亮紋的距離叫 Δy。這次只改兩縫間距 d。', set: { y: 0, d: .4 }, see: ['dy'], ctl: ['d'],
        rec: { id: 's1', cols: ['縫距 d', '亮紋間距 Δy'], rows: [.4, .2].map(d => ({ name: `把 d 調到 ${d.toFixed(2)} mm`, test: l => near(l.p.d, d), vals: l => [d.toFixed(2) + ' mm', l.dy().toFixed(2) + ' mm'], def: [d.toFixed(2) + ' mm', (.6 / d).toFixed(2) + ' mm'] })) }, got: '縫距變成一半，條紋間距從 1.50 變成 3.00 mm，寬了 2 倍。', note: '兩縫越近，條紋越寬。' },
      { t: '換光的顏色', say: '這次只改波長 λ。', set: { y: 0 }, see: ['dy'], ctl: ['nm'],
        rec: { id: 's2', cols: ['波長 λ', '亮紋間距 Δy'], rows: [500, 600, 700].map(n => ({ name: `把波長調到 ${n} nm`, test: l => l.p.nm === n, vals: l => [n + ' nm', l.dy().toFixed(2) + ' mm'], def: [n + ' nm', (n / 200).toFixed(2) + ' mm'] })) }, got: '波長越長，條紋越寬，而且成正比。' },
      { t: '把屏幕拉遠', was: true, say: '這次只改屏幕距離 L。現在是 1.0 m，條紋間距 3.00 mm。', set: { y: 0 }, see: ['dy'], ctl: ['L'],
        do: { text: '把屏幕從 1.0 m 拉到 1.5 m，看條紋。', test: l => near(l.p.L, 1.5), tip: '把「屏幕距離」拉到最右邊。' }, got: '1.5 倍遠，條紋從 3.00 變成 4.50 mm，也是 1.5 倍寬。' },
      { key: 'dy', t: '拼出公式', say: '你已經分別試過 d、λ、L 三個條件。', keep: true, set: { y: 0, L: 1.5 }, see: ['dy'], ctl: [],
        build: [
          { q: 'λ 和 L 越大，條紋越寬。它們要放在分數線的？', opts: [['上面'], ['下面', '放下面的話，λ 越大，間距會越小。']], ans: 0, add: '$L\\lambda$ 在上面' },
          { q: 'd 越大，條紋越窄。d 要放在？', opts: [['上面', '放上面的話，d 越大條紋會越寬，和表格相反。'], ['下面']], ans: 1, add: '$\\Delta y=\\frac{L\\lambda}{d}$' }],
        got: '這個式子適用在屏幕很遠、角度很小的時候。', note: '亮紋間距：$\\Delta y=\\frac{L\\lambda}{d}$（屏幕遠、角度小）' },
    ], ex: { node: 'N19', set: { y: 0 }, see: [], after: ['dy'], lines: [
      { q: '公式要用公尺。600 nm 是幾公尺？', opts: [['$6.0\\times10^{-7}$ m'], ['$6.0\\times10^{-9}$ m', '1 nm 是 10⁻⁹ m，那 600 nm 是 600 × 10⁻⁹。'], ['$6.0\\times10^{-3}$ m', '那是 6 mm，太大了。']], ans: 0, add: '$\\lambda=6.0\\times10^{-7}\\,\\mathrm{m}$' },
      { q: '0.20 mm 是幾公尺？', opts: [['$2.0\\times10^{-3}$ m', '1 mm 是 10⁻³ m，0.20 mm 要再小一點。'], ['$2.0\\times10^{-4}$ m']], ans: 1, add: '$d=2.0\\times10^{-4}\\,\\mathrm{m}$' },
      { q: '代進 Δy = Lλ/d：', opts: [['$\\frac{1.0\\times6.0\\times10^{-7}}{2.0\\times10^{-4}}$'], ['$\\frac{2.0\\times10^{-4}}{1.0\\times6.0\\times10^{-7}}$', 'd 要放在分母。']], ans: 0, add: '$\\Delta y=\\frac{1.0\\times6.0\\times10^{-7}}{2.0\\times10^{-4}}$' },
      { q: '6.0 ÷ 2.0 = 3.0，次方是 −7 減 −4。答案是？', opts: [['$3.0\\times10^{-11}$ m', '−7 − (−4) = −3。'], ['$3.0\\times10^{-3}$ m，也就是 3.0 mm']], ans: 1, add: '$=3.0\\times10^{-3}\\,\\mathrm{m}=3.0\\,\\mathrm{mm}$' }] } },
  };
})();
;
/* js/figs.js */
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
;
/* js/figs-wave.js */
/*
 * 波光實驗室六關：例題與題庫題的情境圖。工具在 figs.js；ans() 是答完才出現的部分，圖上不能先洩漏答案。
 */
(function () {
  const H = WL.figKit, { K, T, L, P, C, R, A, B, dim, pill, q, ans, pre, at, rot, N, sin, arc, star, svg } = H, F = WL.figs, W = '#fff';
  const card = (x, y, w, h, s) => R(x, y, w, h, W, K.line, 16) + (s || ''), D2 = a => a * Math.PI / 180;

  // ---------- 繩波 ----------
  F['rope.ex'] = () => svg([[40, '位置圖', '0.80 m', 'x'], [230, '時間圖', '0.20 s', 't']].map((d, i) => P(`M70 ${d[0]}V${d[0] + 150}`, K.mut, 3) + L(70, d[0] + 90, 480, d[0] + 90, K.mut, 3) + sin(70, 470, d[0] + 90, 40, 160, i ? K.or : K.brand, 5) + dim(110, d[0] + 36, 270, d[0] + 36, d[2], K.blue) + T(496, d[0] + 98, d[3], { s: 25, a: 'start' }) + T(500, d[0] + 44, d[1], { s: 24, c: i ? K.red : K.brand })).join('') + pre(T(300, 410, '波速 = ？', { s: 27 })) + ans(T(300, 410, '波速 = 4.0 m/s', { s: 28, c: K.red })));
  F['rope.0'] = () => svg(T(44, 74, '頻率 f', { a: 'start', s: 25 }) + B('happy', 60, 176, 80) + sin(104, 550, 136, 38, 170, K.brand, 6) + T(44, 254, '頻率 2f', { a: 'start', s: 25, c: K.red }) + B('wow', 60, 356, 80) + pre(L(104, 316, 550, 316, K.brand, 6) + q(330, 316, 28) + T(330, 402, '同一條繩子，波長和波速呢？', { s: 25 })) + ans(sin(104, 550, 316, 38, 85, K.brand, 6) + T(330, 402, '波速不變，波長變一半', { s: 27, c: K.red })));
  F['rope.1'] = () => svg(L(40, 200, 560, 200, '#C6CEE6', 3, '4 8') + sin(60, 516, 200, 44, 200, K.brand, 7) + dim(110, 128, 310, 128, '12 cm', K.blue) + dim(544, 156, 544, 200, '', K.mut) + T(544, 238, '2 cm', { c: K.mut }) + A(396, 92, 486, 92, K.brand, 8) + C(160, 200, 13, K.or, W, 4) + A(160, 182, 160, 142, K.red, 6) + A(160, 218, 160, 258, K.red, 6) + T(40, 306, '每分鐘上下振盪 12 次', { a: 'start', c: K.red, s: 25 }) + pre(T(300, 380, '波速 = ？ cm/s', { s: 28 })) + ans(T(300, 356, '1 秒 0.2 次，每次前進 12 cm', { s: 24 }) + T(300, 396, '波速 = 2.4 cm/s', { s: 28, c: K.red })));
  F['rope.2'] = () => svg(L(30, 200, 570, 200, '#C6CEE6', 3, '4 8') + sin(40, 560, 200, 70, 260, K.brand, 7) + A(400, 70, 500, 70, K.brand, 8) + T(388, 78, '波往右', { a: 'end', c: K.brand }) + [[105, 130, '波峰', 116 - 6], [170, 200, '平衡點', 0], [235, 270, '波谷', 306]].map(p => C(p[0], p[1], 14, K.or, W, 4)).join('') + T(105, 102, '波峰') + T(188, 190, '平衡點', { a: 'start' }) + T(235, 312, '波谷') + pre(T(300, 384, '哪一點振動得最快？', { s: 27 })) + ans(A(170, 184, 170, 116, K.red, 9) + T(300, 384, '平衡點最快；波峰、波谷是 0', { s: 26, c: K.red })));

  // ---------- 駐波 ----------
  const stand = (x0, x1, y, A0, n, c) => { const l = (x1 - x0) / n * 2; return sin(x0, x1, y, A0, l, c || K.brand, 6) + sin(x0, x1, y, A0, l, '#B9B2F7', 4, Math.PI, '7 8'); }, post = (x, y) => R(x - 9, y - 70, 18, 140, '#7E88A8', K.mut, 4);
  F['string.ex'] = () => svg(post(60, 190) + post(540, 190) + stand(69, 531, 190, 58, 3) + dim(69, 300, 531, 300, '', K.blue) + T(300, 334, '0.60 m', { c: K.blue, s: 26 }) + T(270, 88, '弦上的波速 120 m/s', { s: 25, c: K.grn }) + at(2, dim(69, 112, 377, 112, '', K.red) + T(420, 122, 'λ = 0.40 m', { a: 'start', c: K.red, s: 22 })) + pre(T(300, 394, '頻率 = ？', { s: 28 })) + ans(T(300, 394, '頻率 = 300 Hz', { s: 29, c: K.red })));
  F['string.0'] = () => svg(post(60, 230) + post(540, 230) + stand(69, 531, 230, 58, 4) + T(270, 74, '這個駐波，是兩列波疊出來的', { s: 26 }) + pre(T(300, 366, '兩列波各往哪裡走？', { s: 27 })) + ans(A(210, 128, 330, 128, K.red, 8) + T(200, 136, '甲波', { a: 'end', c: K.red }) + A(500, 128, 380, 128, K.blue, 8) + T(510, 136, '乙波', { a: 'start', c: K.blue }) + T(300, 366, '方向相反，其他都一樣', { s: 27, c: K.red })));
  F['string.1'] = () => svg(post(60, 190) + post(540, 190) + stand(69, 531, 190, 66, 3) + [69, 223, 377, 531].map(x => C(x, 190, 11, K.red, W, 4)).join('') + T(223, 296, '節點', { c: K.red }) + T(377, 296, '節點', { c: K.red }) + T(300, 100, '波腹', { c: K.brand }) + pre(T(300, 378, '兩個節點隔多遠？', { s: 27 })) + ans(dim(223, 322, 377, 322, '', K.blue) + T(300, 356, '半個波長', { c: K.blue, s: 25 }) + T(300, 398, '每一點上下的幅度不一樣大', { s: 25, c: K.red })));
  F['string.2'] = () => svg(post(60, 190) + post(540, 190) + pre(L(69, 190, 531, 190, K.brand, 7)) + ans(stand(69, 531, 190, 62, 1)) + dim(69, 290, 531, 290, '', K.blue) + T(300, 324, '1.50 m', { c: K.blue, s: 26 }) + T(270, 78, '最低的音：264 Hz', { s: 27, c: K.red }) + pre(T(300, 384, '這時弦會怎麼振動？', { s: 27 })) + ans(T(300, 370, '半個波長 = 1.50 m，波長 3.00 m', { s: 25, c: K.red }) + T(300, 404, '還能發出 528、792 Hz…', { s: 24 })));

  // ---------- 共鳴空氣柱 ----------
  const fork = (x, y, t) => P(`M${x - 16} ${y - 74}V${y - 26}q0 16 16 16t16 -16V${y - 74}M${x} ${y - 10}V${y + 24}`, K.mut, 8) + (t ? T(x + 30, y - 40, t, { a: 'start', s: 23 }) : '');
  const tubeW = (x, y, h, air, w) => R(x - w / 2, y + air, w, h - air, '#BFE0FA', null, 3) + P(`M${x - w / 2} ${y}V${y + h}H${x + w / 2}V${y}`, K.mut, 5);
  const env = (x, y0, len, nq, w, c) => { let a = '', b = ''; for (let i = 0; i <= 60; i++) { const s = i / 60, d = w * .4 * Math.cos(s * nq * Math.PI / 2); a += (i ? 'L' : 'M') + (x + d).toFixed(1) + ' ' + (y0 + s * len).toFixed(1); b += (i ? 'L' : 'M') + (x - d).toFixed(1) + ' ' + (y0 + s * len).toFixed(1); } return P(a, c || K.brand, 4) + P(b, c || K.brand, 4); };
  F['tube.ex'] = () => svg([[190, 60, '0.20 m', 1], [410, 186, '0.62 m', 3]].map(d => fork(d[0], 88) + tubeW(d[0], 112, 270, d[1], 74) + ans(env(d[0], 112, d[1], d[3], 74)) + dim(d[0] - 58, 112, d[0] - 58, 112 + d[1], '', K.blue) + T(d[0] - 72, 120 + d[1] / 2, d[2], { a: 'end', c: K.blue })).join('') + T(300, 62, '音叉 400 Hz', { s: 22 }) + at(1, L(456, 172, 500, 172, K.red, 3, '5 6') + L(456, 298, 500, 298, K.red, 3, '5 6') + T(508, 242, '差 0.42', { a: 'start', c: K.red, s: 21 })) + pre(T(530, 388, '聲速 ？', { s: 25 })) + ans(T(526, 370, '聲速', { s: 24, c: K.red }) + T(526, 402, '336 m/s', { s: 26, c: K.red })));
  F['tube.0'] = () => svg(fork(170, 90, '音叉') + tubeW(170, 126, 250, 130, 100) + T(60, 194, '空氣', { c: K.mut }) + T(60, 330, '水', { c: '#1F5E96' }) + pre(T(420, 170, '上面：開著', { s: 26 }) + T(420, 210, '下面：被水擋住', { s: 26 }) + T(420, 290, '像哪一種樂器？', { s: 27, c: K.brand })) + ans(env(170, 126, 130, 1, 100) + T(420, 150, '開口：振動最大', { s: 25, c: K.brand }) + T(420, 252, '水面：不能動', { s: 25, c: K.red }) + T(420, 330, '一端開、一端閉：閉管', { s: 26 })));
  F['tube.1'] = () => svg([[110, 44, '20 cm', 1], [270, 136, '62 cm', 3], [430, 229, '104 cm', 5]].map(d => tubeW(d[0], 104, 264, d[1], 66) + ans(env(d[0], 104, d[1], d[3], 66)) + T(d[0], 402, d[2], { c: K.blue, s: 25 }) + L(d[0] - 40, 104 + d[1], d[0] + 40, 104 + d[1], K.blue, 3)).join('') + T(270, 56, '400 Hz 音叉，三次共鳴（管長 120 cm）', { s: 24 }) + pre(T(538, 220, '聲速 ？', { s: 25 })) + ans(T(536, 176, '每次多', { s: 21 }) + T(536, 204, '42 cm', { s: 23, c: K.brand }) + T(536, 254, '聲速', { s: 21 }) + T(536, 284, '336 m/s', { s: 23, c: K.red })));
  F['tube.2'] = () => svg([[150, '甲音叉'], [430, '乙音叉']].map((d, i) => fork(d[0], 200) + R(d[0] - 76, 226, 152, 78, '#E9B98A', '#8A5A2E', 6, 4) + R(d[0] - 58, 242, 116, 46, '#8A5A2E', null, 4) + T(d[0], 340, d[1], { s: 25 })).join('') + [0, 1, 2].map(i => arc(150, 150, 50 + i * 28, -28, 28, K.brand, 4)).join('') + T(150, 92, '敲這一支', { c: K.red }) + pre(q(430, 86, 24) + T(300, 396, '乙什麼時候會跟著振動？', { s: 26 })) + ans([0, 1].map(i => arc(430, 150, 44 + i * 24, 152, 208, K.or, 4) + arc(430, 150, 44 + i * 24, -28, 28, K.or, 4)).join('') + T(300, 396, '自然頻率相同就會，和幅度無關', { s: 25, c: K.red })));

  // ---------- 光的折射與全反射 ----------
  const med = (a, b, ca, cb) => `<rect x="-300" y="-300" width="1200" height="510" fill="${ca}"/><rect x="-300" y="210" width="1200" height="600" fill="${cb}"/>` + L(-300, 210, 900, 210, '#8FA3CC', 3) + L(300, 40, 300, 390, '#6B7796', 3, '8 9') + T(36, 196, a, { a: 'start', s: 25, halo: false }) + T(36, 392, b, { a: 'start', s: 25, halo: false }), GL = '#CFE0F7', AIR = '#F6F8FF';
  // 角度從法線量起；up：往上（0° 朝上），正的偏右
  const seg = (a, l, inn, c) => { const X = 300 + l * Math.sin(D2(a)), Y = 210 - l * Math.cos(D2(a)); return inn ? A(X, Y, (X + 300) / 2, (Y + 210) / 2, c, 7) + L((X + 300) / 2, (Y + 210) / 2, 300, 210, c, 7) : A(300, 210, X, Y, c, 7); };
  F['light.ex'] = () => svg(med('空氣 n = 1.0', '玻璃 n = 1.5', AIR, GL) + seg(-130, 210, true, K.red) + arc(300, 210, 60, 90, 140, K.red) + T(262, 306, '50°', { c: K.red, s: 25, halo: false }) + at(2, L(300, 210, 300 - 170 * Math.sin(D2(41.8)), 210 + 170 * Math.cos(D2(41.8)), K.brand, 3, '7 7') + T(172, 366, '臨界角 41.8°', { c: K.brand, s: 22, halo: false, a: 'start' }).replace('x="172"', 'x="312"')) + pre(q(420, 130, 28) + T(440, 82, '會射出來嗎？', { s: 25 })) + ans(seg(130, 210, false, K.red) + T(440, 130, '射不出來', { s: 26, c: K.red }) + T(440, 164, '全部反射回去', { s: 24, c: K.red })));
  F['light.0'] = () => svg(med('空氣 n = 1', '玻璃 n = 3/2', AIR, GL) + seg(-50, 190, true, K.red) + seg(180 - 30.7, 190, false, K.red) + pre(T(450, 120, '進到玻璃裡，', { s: 25 }) + T(450, 154, '什麼東西沒有變？', { s: 25 })) + ans(T(450, 112, '頻率不變', { s: 28, c: K.red }) + T(450, 150, '波速、波長、方向都變了', { s: 21 })));
  F['light.1'] = () => svg(`<rect x="-300" y="210" width="600" height="600" fill="#D8D0FB"/><rect x="300" y="210" width="600" height="600" fill="${GL}"/>` + L(-300, 210, 900, 210, '#8FA3CC', 3) + T(300, 72, '空氣 n = 1', { s: 25 }) + T(150, 390, '鑽石 n = 2.4', { s: 25, halo: false }) + T(450, 390, '玻璃 n = 1.5', { s: 25, halo: false }) + [[150, 24.6, '25°'], [450, 41.8, '42°']].map(d => { const X = d[0] - 130 * Math.sin(D2(d[1])), Y = 210 + 130 * Math.cos(D2(d[1])); return L(d[0], 164, d[0], 356, '#6B7796', 3, '8 9') + pre(A(d[0] - 78, 330, d[0] - 39, 270, K.red, 6) + L(d[0] - 39, 270, d[0], 210, K.red, 6)) + ans(A(X, Y, (X + d[0]) / 2, (Y + 210) / 2, K.red, 6) + L((X + d[0]) / 2, (Y + 210) / 2, d[0], 210, K.red, 6) + A(d[0], 207, d[0] + 118, 207, K.red, 6) + arc(d[0], 210, 48, 90, 90 + d[1], K.brand) + T(d[0] + 14, 300, '臨界角約 ' + d[2], { a: 'start', s: 21, c: K.brand, halo: false })); }).join('') + pre(T(300, 140, '誰比較容易全反射？', { s: 26, c: K.brand })) + ans(T(300, 140, '鑽石的臨界角小，比較容易', { s: 25, c: K.red })));
  F['light.2'] = () => { const pn = (x, up, t) => card(x - 126, 84, 252, 236) + `<rect x="${x - 123}" y="${up ? 87 : 202}" width="246" height="115" fill="${GL}"/>` + L(x - 124, 202, x + 124, 202, '#8FA3CC', 3) + L(x, 96, x, 308, '#6B7796', 3, '7 8') + T(x, 356, t, { s: 24 }); const r = (x, a, l, inn, c) => { const X = x + l * Math.sin(D2(a)), Y = 202 - l * Math.cos(D2(a)); return inn ? A(X, Y, (X + x) / 2, (Y + 202) / 2, c, 6) + L((X + x) / 2, (Y + 202) / 2, x, 202, c, 6) : A(x, 202, X, Y, c, 6); };
    return svg(T(270, 58, '光從哪裡射到哪裡？', { s: 26 }) + pn(150, false, '光疏 → 光密') + pn(440, true, '光密 → 光疏') + r(150, -55, 120, true, K.red) + r(440, -55, 120, true, K.red) + pre(q(208, 256, 22) + q(498, 256, 22) + T(300, 400, '哪一邊可能全反射？', { s: 26 })) + ans(r(150, 180 - 33, 110, false, K.red) + r(150, 55, 90, false, '#E3A58B') + r(440, 55, 120, false, K.red) + T(150, 392, '一定有折射', { c: K.mut }) + T(440, 392, '大於臨界角，全部反射', { c: K.red, s: 22 }))); };

  // ---------- 透鏡 ----------
  const cand = (x, y, h, op, dash) => `<g opacity="${op || 1}">` + A(x, y, x, y - h, K.red, 8) + (dash ? '' : '') + '</g>', convex = (x, y, h) => P(`M${x} ${y - h}Q${x + 34} ${y} ${x} ${y + h}Q${x - 34} ${y} ${x} ${y - h}Z`, K.blue, 4, '#D5E6FF'), concave = (x, y, h) => P(`M${x - 18} ${y - h}H${x + 18}Q${x - 4} ${y} ${x + 18} ${y + h}H${x - 18}Q${x + 4} ${y} ${x - 18} ${y - h}Z`, K.blue, 4, '#D5E6FF'), axis = y => L(20, y, 580, y, K.mut, 3);
  F['lens.ex'] = () => { const o = 330, u = 9, y = 210, h = 80; return svg(axis(y) + convex(o, y, 130) + C(o - 10 * u, y, 6, K.ink) + C(o + 10 * u, y, 6, K.ink) + T(o - 10 * u, y + 32, 'F') + T(o + 10 * u, y - 16, 'F') + cand(o - 30 * u, y, h) + T(o - 30 * u, y - h - 14, '物體') + dim(o - 30 * u, 346, o, 346, '', K.blue) + T(o - 15 * u, 380, '物距 30 cm', { c: K.blue }) + dim(o - 10 * u, 290, o, 290, '', K.mut) + T(o - 16, 322, '焦距 10 cm', { c: K.mut, s: 21, a: 'end' }) + pre(T(490, 372, '像在哪裡？', { s: 25 })) + ans(P(`M${o - 30 * u} ${y - h}H${o}L${o + 15 * u} ${y + h / 2}M${o - 30 * u} ${y - h}L${o + 15 * u} ${y + h / 2}`, K.or, 3) + A(o + 15 * u, y, o + 15 * u, y + h / 2, K.brand, 8) + dim(o, 346, o + 15 * u, 346, '', K.brand) + T(o + 8 * u, 380, '像距 15 cm', { c: K.brand, a: 'start' }).replace(`x="${o + 72}"`, `x="${o + 20}"`) + T(o + 16 * u + 6, y + 62, '縮小、倒立', { a: 'middle', s: 21, c: K.brand }))); };
  F['lens.0'] = () => { const o = 320, y = 210, h = 90, f = 110, p = 200, Q = f * p / (p + f), hi = h * Q / p; return svg(axis(y) + concave(o, y, 130) + [o - f, o + f].map(x => C(x, y, 6, K.ink) + T(x, y + 34, 'F')).join('') + cand(o - p, y, h) + T(o - p, y - h - 14, '物體') + T(o, 372, '凹透鏡', { s: 24 }) + pre(T(480, 120, '像長什麼樣子？', { s: 25 })) + ans(P(`M${o - p} ${y - h}H${o}L${o + 104} ${y - h - 104 * h / f}M${o - p} ${y - h}L${o + 180} ${y + 180 * h / p}`, K.or, 3) + L(o, y - h, o - f, y, K.or, 3, '6 7') + A(o - Q, y, o - Q, y - hi, K.brand, 8) + T(o - Q, y + 66, '像', { c: K.brand, s: 25 }) + T(462, 180, '正立、縮小的虛像', { s: 24, c: K.red }))); };
  F['lens.1'] = () => svg(axis(200) + convex(320, 200, 130) + cand(250, 200, 42) + T(250, 144, '物體') + T(160, 330, '物體這一側', { c: K.mut }) + T(470, 330, '另一側', { c: K.mut }) + T(250, 60, '算出 q = −20 cm', { s: 27, c: K.brand }) + pre(q(140, 180, 26) + q(480, 180, 26) + T(300, 392, '像在哪一側？', { s: 27 })) + ans(`<g opacity=".55">` + A(140, 200, 140, 92, K.brand, 9) + '</g>' + dim(140, 246, 320, 246, '20 cm', K.brand, { d: 30 }) + T(300, 392, '負號：和物體同側的虛像', { s: 27, c: K.red })));

  // ---------- 雙狹縫 ----------
  const strip = (x, y, w, gap, n, c) => R(x, y, w, 46, '#12152A', null, 6) + N(n, i => { const k = i - (n - 1) / 2, X = x + w / 2 + k * gap; return X - gap * .24 > x && X + gap * .24 < x + w ? R(X - gap * .24, y + 4, gap * .48, 38, c || K.or, null, 4) : ''; });
  const slit = (x, y, d, a = 110) => R(x - 5, y - a, 12, a - d / 2 - 8, K.ink, null, 2) + R(x - 5, y - d / 2 + 8, 12, d - 16, K.ink, null, 2) + R(x - 5, y + d / 2 + 8, 12, a - d / 2 - 8, K.ink, null, 2);
  F['slit.ex'] = () => svg(sin(30, 150, 160, 16, 30, K.or, 5) + T(92, 122, 'λ = 600 nm', { c: K.red }) + slit(180, 160, 60) + dim(212, 130, 212, 190, '0.20 mm', K.blue, { s: 21 }) + dim(180, 300, 480, 300, '', K.mut) + T(330, 334, 'L = 1.0 m', { c: K.mut, s: 24 }) + R(476, 40, 40, 240, '#12152A', null, 5) + [-2, -1, 0, 1, 2].map(k => R(479, 160 + k * 46 - 11, 34, 22, K.or, null, 4)).join('') + dim(534, 114, 534, 160, '', K.brand) + pre(T(546, 145, '？', { a: 'start', s: 28, c: K.brand }) + T(300, 392, '相鄰亮紋隔多遠？', { s: 27 })) + ans(T(300, 392, '間距 3.0 mm', { s: 29, c: K.red })));
  F['slit.0'] = () => svg(sin(24, 134, 205, 16, 30, K.or, 5) + slit(155, 205, 78) + R(500, 40, 14, 330, '#12152A', null, 3) + L(164, 166, 500, 118, K.blue, 5) + L(164, 244, 500, 118, K.red, 5) + R(494, 104, 26, 28, '#FFE76A', '#B98300', 6) + T(556, 126, '亮紋', { s: 25 }) + T(74, 170, '同色光') + pre(T(300, 402, '兩條路要差多少，這裡才會亮？', { s: 26 })) + ans(sin(200, 420, 318, 15, 60, K.blue, 5) + sin(200, 420, 350, 15, 60, K.red, 5) + T(100, 350, '峰對峰', { c: K.red }) + T(300, 404, '光程差是波長的整數倍', { s: 27, c: K.red })));
  F['slit.1'] = () => svg([[116, 88, 'd', 44, 'a'], [306, 44, 'd/2', 88, 'b']].map(p => slit(110, p[0], p[1], 82) + dim(140, p[0] - p[1] / 2, 140, p[0] + p[1] / 2, p[2], K.blue, { s: 25 })).join('') + T(410, 70, '原來的條紋', { s: 23 }) + strip(260, 92, 300, 44, 7) + T(410, 262, '縫靠近以後', { s: 23 }) + pre(R(260, 284, 300, 46, '#12152A', null, 6) + q(410, 307, 24)) + ans(strip(260, 284, 300, 88, 3) + T(410, 368, '間距變 2 倍', { s: 26, c: K.red })));
  F['slit.2'] = () => svg(T(150, 70, '在空氣中', { s: 24 }) + strip(280, 38, 210, 42, 5) + T(150, 150, '整套放進水裡', { s: 24 }) + T(150, 230, '縫隔遠一點', { s: 24 }) + T(150, 310, '改用白光', { s: 24 }) + pre([118, 198, 278].map(y => R(280, y, 210, 46, '#12152A', null, 6) + q(385, y + 23, 21)).join('') + T(300, 392, '條紋會變寬還是變窄？', { s: 26 })) + ans(strip(280, 118, 210, 31.5, 7) + strip(280, 198, 210, 26, 7) + R(280, 278, 210, 46, '#12152A', null, 6) + R(374, 282, 22, 38, W, null, 4) + [-1, 1].map(k => [['#4B6BFF', 34], ['#23A455', 44], ['#FFC83D', 52], ['#E5352B', 60]].map(c => R(385 + k * c[1] - 5, 282, 10, 38, c[0], null, 2)).join('')).join('') + T(504, 150, '變窄', { a: 'start', c: K.red }) + T(504, 230, '變窄', { a: 'start', c: K.red }) + T(504, 298, '藍在內', { a: 'start', c: K.blue, s: 21 }) + T(504, 324, '紅在外', { a: 'start', c: K.red, s: 21 })));
})();
;
/* js/lesson.js */
/*
 * lesson.js：關卡畫面（猜猜看 → 一步步學 → 帶你解題 → 自己挑戰）與「自由實驗」畫面。
 */
(function () {
  const { $, $$, esc, tex, icon, node } = WL;
  const STEPS = [['猜猜看', 'bulb'], ['一步步學', 'flask'], ['帶你解題', 'book'], ['自己挑戰', 'star']];
  /** 老師的指示牌：做＝橘色「換你做」、答＝紫色「換你答」，完成後變綠色 */
  const tag = (ic, t, d) => `<b class="tg"><span>${icon(ic)}${t}</span><span class="dn">${icon('check')}${d}</span></b>`;
  const task = (html, t) => `<div class="task">${tag('hand', t || '換你做', '做到了')}<p>${html}</p></div>`;
  const askq = (html, t) => `<h3 class="askq">${tag('bulb', t || '換你答', '答對了')}<span class="qt">${html}</span></h3>`;
  WL.starRow = st => `<span class="stars" role="img" aria-label="${st.filter(Boolean).length} 顆星，共 3 顆">${st.map(s => `<svg viewBox="0 0 24 24" class="${s ? 'on' : ''}">${WL.ICONS.star}</svg>`).join('')}</span>`;

  WL.viewLevel = (root, id, at) => {
    const L = WL.find(id), base = L.base || id, no = WL.lessons.findIndex(x => x.id === base) + 1, ST = L.tier ? STEPS.slice(0, 2) : STEPS, T = WL.teach[id].steps, save = () => WL.store.level(id);
    let step = 0, S = null, off = [], resume = -1;
    const doneOf = () => [save().predict != null, WL.stars(L)[0], save().ex, save().op && save().quiz].slice(0, ST.length);
    root.innerHTML = `<div class="wrap level fit grow">
      <header class="lv-head"><a class="crumb" href="#home${WL.viewLake ? '-' + id : ''}">${icon('back')}<span>${WL.viewLake ? '回地圖' : '回首頁'}</span></a><h1 tabindex="-1">${L.tier ? '<b class="tier">普通版</b>' : ''}第 ${no} 關　${esc(L.question)}</h1><div class="cp"></div>
        <ol class="steps">${ST.map((s, i) => `<li><button type="button" data-s="${i}" title="${s[0]}">${icon(s[1])}<span>${s[0]}</span></button></li>`).join('')}</ol><button type="button" class="ib fp" data-fp>${icon('full')}<span>${WL.isFull() ? '離開全螢幕' : '全螢幕'}</span></button></header>
      <section class="bench"><div class="stage"></div><p class="foot-note"></p><aside class="panel"><div class="pb"></div><div class="pf"></div></aside><div class="coach" hidden></div></section></div>`;
    const co = $('.coach', root), cp = $('.cp', root);
    /** 水宮鳥老師：固定在畫面最下方的對話框。ok 是學會之後的稱讚；side 是上方的進度；help 是「跟不上」那一列 */
    const coach = (mood, html, title, side, ok) => { co.hidden = !mood; co.classList.toggle('ok', !!ok); if (side != null) cp.innerHTML = side; co.innerHTML = mood ? `${WL.bird(mood)}<div class="bub"><div class="bh">${title ? `<h2 class="st-t">${title}</h2>` : ''}<div class="cpb"></div></div><p>${html}</p></div>` : ''; };
    const stage = $('.stage', root), pb = $('.pb', root), pf = $('.pf', root);
    const NOTE = '這張圖畫的是這一題的情況，大小沒有按比例。', noteOf = t => { $('.foot-note', root).innerHTML = icon('info') + `<span>${esc(t)}</span>`; };
    const clean = () => { off.forEach(f => f()); off = []; if (S) { S.was(false); S.mute(); } if ($('.fig', stage)) { WL.figOff(stage); if (S) { S.pause(false); noteOf(S.lab.note); } } };
    const fig = key => { if (WL.figOn(stage, id + '.' + key)) { S.pause(true); noteOf(NOTE); } };
    const needLab = () => { if (S) return; const l = WL.labs[L.lab](); noteOf(l.note); stage.classList.remove('scene'); S = WL.Stage(stage, l); S.base = Object.assign({}, S.lab.p, L.predict.setup); S.reset(); };
    const foot = (label, ok, fn, skip) => {
      pf.innerHTML = `<button type="button" class="btn next" ${ok ? '' : 'disabled'}>${label}${icon('next')}</button>${!ok && skip ? '<button type="button" class="link">先看下一步</button>' : ''}`;
      $('.next', pf).onclick = fn; const k = $('.link', pf); if (k) k.onclick = fn;
    };
    const go = n => {
      clean(); step = n; $$('.steps button', root).forEach((b, i) => { b.setAttribute('aria-current', i === n ? 'step' : 'false'); b.classList.toggle('done', doneOf()[i]); });
      if (S) { S.lab.targets = null; S.lab.see = null; S.inputs = []; S.slow(false); }
      [guess, () => learn(), example, challenge][n](); pb.scrollTop = 0;
    };
    const compare = () => {
      const g = save().predict; if (g == null) return '';
      const ok = g === L.predict.truth;
      return `<div class="compare"><p><span>你猜</span>${esc(L.predict.opts[g])}</p><p><span>結果</span>${esc(L.predict.reveal)}</p><small>${ok ? '和你想的一樣！' : '和直覺不一樣，這正是動手試的價值。'}</small></div>`;
    };

    // ① 猜猜看：沒有對錯，先記下想法
    function guess() {
      if (S) { S.destroy(); S = null; } $('.foot-note', root).innerHTML = '';
      if (L.tier) { needLab(); S.preset(L.predict.setup); S.lab.see = L.predict.see || []; S.pause(false); S.changed(); }      // 普通版直接用這一關的實驗台當題目的圖
      else { stage.classList.add('scene'); stage.innerHTML = `${WL.art[base]}<p>先猜，再動手</p>`; }
      coach('think', esc(L.predict.story), esc(L.question), ''); pb.innerHTML = `${askq(esc(L.predict.q), '換你猜')}<div class="opts">${L.predict.opts.map((o, i) => `<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="note" aria-live="polite"></p>`;
      const paint = () => { const g = save().predict; $$('.opt', pb).forEach((b, i) => b.setAttribute('aria-pressed', g === i)); $('.note', pb).textContent = g == null ? `猜錯沒關係，後面會一步一步找到答案。這一關的目標：${L.goal}` : '記下來了。學到那一步時，我們再拿出來看。'; foot('一步步找答案', g != null, () => go(1)); };
      $$('.opt', pb).forEach((b, i) => { b.onclick = () => { WL.store.set(id, { predict: i }); paint(); }; }); paint();
    }

    /** 每一步開始時，作答區回到最上面；手機上表格太高就直接捲到題目 */
    const toBench = () => { const a = $('.askq, .task', pb); pb.scrollTop = 0; if (a && innerWidth < 900 && a.getBoundingClientRect().bottom + 60 > pb.getBoundingClientRect().bottom) pb.scrollTop = a.getBoundingClientRect().top - pb.getBoundingClientRect().top - 10; };
    const mark = () => $$('.steps button', root).forEach((b, i) => b.classList.toggle('done', doneOf()[i]));
    const boardOf = lines => `<div class="board" aria-live="polite">${lines.map(x => `<p>${tex(x)}</p>`).join('')}</div>`;
    const reveal = n => n.scrollIntoView({ block: 'nearest', behavior: WL.reduced() ? 'auto' : 'smooth' });
    /** 一題選擇：選錯時給針對那個選項的引導，可以一直重選；選對才往下 */
    const choose = (box, a, ok) => {
      let miss = 0;
      box.innerHTML = `${askq(tex(a.q))}<div class="opts">${a.opts.map(o => `<button type="button" class="opt">${tex(o[0])}</button>`).join('')}</div><div class="hintbox" aria-live="polite"></div>`;
      $$('.opt', box).forEach((b, i) => { b.onclick = () => {
        if (i === a.ans) { $$('.opt', box).forEach(x => { x.disabled = true; x.classList.remove('wrong'); }); b.classList.add('right'); $('.askq', box).classList.add('ok'); $('.hintbox', box).innerHTML = ''; ok(); return; }
        $$('.opt', box).forEach(x => x.classList.remove('wrong')); b.classList.add('wrong'); $('.hintbox', box).innerHTML = `<p class="try">${tex(a.opts[i][1])}</p>`; reveal($('.hintbox', box)); const h = $('[data-help]', co); if (++miss > 1 && h) h.classList.add('pulse');   // 同一題錯兩次，提醒可以走回去補
      }; });
    };
    /** 一行一行推導：答對一行，黑板才多一行 */
    const derive = (box, lines, ok, tick) => {
      let n = 0; const next = () => { if (tick) tick(n);
        box.innerHTML = boardOf(lines.slice(0, n).map(l => l.add)) + '<div class="cur"></div>';
        if (n >= lines.length) return ok(); choose($('.cur', box), lines[n], () => setTimeout(() => { n++; if (box.isConnected) next(); }, 650));
      }; next();
    };
    const tableOf = (r, got) => `<div class="tbl"><table><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map((x, i) => `<tr class="${got[i] ? 'ok' : ''}">${(got[i] || r.cols.map(() => '？')).map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const tabs = {}, recOf = k => T.find(s => s.rec && s.rec.id === k).rec;

    // ② 一步步學：一步一件事，實驗台只顯示教到的東西
    function learn(at, seq) {
      const total = T.length; if (at == null) at = save().learn >= total ? total : save().learn;
      clean(); needLab(); const lab = S.lab; if (at >= total) return recap();
      const st = T[at], sec = T.slice(0, at + 1).filter(x => x.sec).pop().sec, was = save().learn > at; let ok = false;
      let b = at; while (T[b].keep && b > 0) b--;                       // keep：接著上一步的狀態；直接跳來時，把前面幾步的設定疊起來
      if (seq && st.keep) { const d = Object.entries(st.set || {}).filter(([k, v]) => lab.p[k] !== v); if (d.length) S.set(Object.fromEntries(d)); }
      else S.preset(Object.assign({}, ...T.slice(b, at + 1).map(x => x.set || {}))); S.pause(false); S.slow(!!st.slow); lab.see = (st.see || []).slice(); lab.seen = {}; if (st.init) st.init(lab);
      if (lab.warm && !(seq && st.keep) && !lab.on('front')) for (let i = 0; i < lab.warm * 60; i++) lab.update(1 / 60);   // 一開始就有波可以看
      coach('teach', tex(st.say), esc(st.t), `<div class="st-top"><b>${esc(sec)}</b><span>第 ${at + 1} 步，共 ${total} 步</span></div><div class="track">${T.map((x, i) => `<button type="button" class="${i < save().learn ? 'ok' : ''} ${i === at ? 'on' : ''} ${x.sec && i ? 'gap' : ''}" aria-label="第 ${i + 1} 步：${esc(x.t)}"></button>`).join('')}</div>`); const help = () => { if (WL.helpRow) { $('.cpb', co).innerHTML = WL.helpRow(id, at + 1); WL.helpBind(co, id, at + 1); } }; help();
      pb.innerHTML = `${st.tab ? `<div class="tab">${tableOf(recOf(st.tab), recOf(st.tab).rows.map((r, i) => (tabs[st.tab] || [])[i] || r.def))}</div>` : ''}<div class="act"></div><div class="ctls"></div><div class="act2"></div><div class="fb" aria-live="polite"></div>`;
      const act = $('.act', pb), act2 = $('.act2', pb), fb = $('.fb', pb);
      if (st.ctl && st.ctl.length) WL.controls($('.ctls', pb), S, st.ctl, true); else { S.inputs = []; $('.ctls', pb).remove(); } S.changed(); S.was(st.was);
      $$('.track button', cp).forEach((n, i) => { n.onclick = () => learn(i); });
      // 這一步要操作的控制項發亮，學生碰過就停
      const ctls = $('.ctls', pb), glow = v => ctls && ctls.classList.toggle('go', v); if (ctls && (st.do || st.rec || st.wait)) { glow(true); ctls.addEventListener('pointerdown', () => glow(false), { once: true }); ctls.addEventListener('input', () => glow(false), { once: true }); }
      const bar = () => {
        foot(!(ok || was) ? (st.do || st.rec || st.wait ? '先完成上面的任務' : '先回答上面的問題') : at + 1 < total ? '懂了，下一步' : '看我學到的', ok || was, () => learn(at + 1, ok));
        const more = node(`<div class="mini">${at ? '<button type="button" class="link" data-b>上一步</button>' : ''}<button type="button" class="link" data-r>這一步重來</button>${ok || was ? '' : '<button type="button" class="link" data-k>先跳過</button>'}</div>`); pf.appendChild(more);
        if (at) $('[data-b]', more).onclick = () => learn(at - 1); $('[data-r]', more).onclick = () => learn(at); const k = $('[data-k]', more); if (k) k.onclick = () => learn(at + 1);
      };
      const done = () => {
        if (ok) return; ok = true; glow(false); if (save().learn < at + 1) WL.store.set(id, { learn: at + 1 }); if (st.after) lab.see.push(...st.after); if (st.run) st.run(lab, S); S.changed(); mark();
        coach('joy', tex(st.got), '學會了！', null, true); help(); fb.innerHTML = st.cmp ? compare() : ''; $$('.track button', cp)[at].classList.add('ok'); bar(); setTimeout(() => fb.isConnected && reveal(fb), 60);
      };
      bar();
      if (st.ask && !st.wait) choose(act, st.ask, done);
      if (st.wait) {                                                    // wait：要先看到現象才能作答，免得用猜的
        act.innerHTML = task(esc(st.wait.text)); choose(act2, st.ask, done);
        const lock = v => { act2.classList.toggle('lock', v); $$('.opt', act2).forEach(b => { b.disabled = v; }); }; let open = was; lock(!open); if (open) $('.task', act).classList.add('ok');
        off.push(S.onTick(l => { if (!open && st.wait.test(l)) { open = true; lock(false); $('.task', act).classList.add('ok'); reveal(act2); } }));
      }
      if (st.build) derive(act, st.build, done);
      if (st.do) {
        act.innerHTML = `${task(esc(st.do.text))}<button type="button" class="link tipb">${icon('bulb')}給我提示</button><p class="tip" hidden>${esc(st.do.tip)}</p>`;
        const tip = () => { const t = $('.tip', act); if (t) { t.hidden = false; $('.tipb', act).hidden = true; } }; $('.tipb', act).onclick = tip; const tm = setTimeout(tip, 25000); off.push(() => clearTimeout(tm));
        let held = 0; off.push(S.onTick(l => { if (ok) return; held = st.do.test(l) ? held + 1 : 0; if (held >= 5) { $('.task', act).classList.add('ok'); $('.tipb', act).hidden = true; $('.tip', act).hidden = true; done(); } }));
      }
      if (st.rec) {
        const r = st.rec, got = tabs[r.id] = r.rows.map(() => null);
        const paint = () => {
          const n = got.findIndex(x => !x); act.innerHTML = (n < 0 ? '' : task(esc(r.rows[n].name), `換你做 ${n + 1}／${got.length}`)) + tableOf(r, got); act2.innerHTML = n < 0 ? '' : '<button type="button" class="btn soft wide rec" disabled>記下來</button>';
          if (n < 0) return done(); $('.btn', act2).onclick = () => { got[n] = r.rows[n].vals(lab); paint(); };
        };
        off.push(S.onTick(l => { const n = got.findIndex(x => !x), k = $('.btn', act2); if (n >= 0 && k) { const t = r.rows[n].test(l); if (k.disabled === t) { k.disabled = !t; $('.task', act).classList.toggle('ok', t); } } })); paint();
      }
      toBench();
    }
    /** 學完：把自己找到的規律列成筆記 */
    function recap() {
      S.lab.see = null; if (WL.teach[id].end) S.preset(WL.teach[id].end); else S.reset(); S.slow(false); S.inputs = []; toBench(); WL.confetti();
      coach('joy', '這些都是你一步一步找出來的。想不起來的，點一下就會回到那一步。', '我的筆記', ''); pb.innerHTML = `${WL.teach[id].sheet ? `<a class="btn soft wide shb" href="#know-${WL.teach[id].sheet}">${icon('book')}打開${esc(WL.COURSE.sheets[WL.teach[id].sheet].title)}</a>` : ''}<ol class="notes">${T.map((x, i) => x.note ? `<li><button type="button" data-n="${i}">${tex(x.note)}</button></li>` : '').join('')}</ol>`;
      $$('[data-n]', pb).forEach(n => { n.onclick = () => learn(+n.dataset.n); }); L.tier ? foot('回山中湖，看接著學什麼', true, () => { location.hash = 'home-' + id; }) : foot('帶我解一題', true, () => go(2));
    }

    // ③ 帶你解題：原教材的例題，一行一行帶著做
    function example() {
      needLab(); const E = WL.teach[id].ex, X = WL.exampleOf(E); if (!X) return go(3);
      S.inputs = []; S.preset(E.set || {}); S.lab.see = E.see || []; S.pause(false); S.slow(false); S.changed(); fig('ex'); toBench();
      coach('teach', '先讀題目，再跟著我一行一行做。', esc(X.title), ''); pb.innerHTML = `<div class="given"><b>題目</b><p>${tex(X.given)}</p></div><div class="act"></div><div class="fb" aria-live="polite"></div>`;
      foot('一行一行做完', false, () => go(3), true);
      derive($('.act', pb), E.lines, () => { WL.store.set(id, { ex: true }); mark(); S.lab.see = E.after || E.see || []; S.changed(); WL.figDone(); coach('joy', tex(X.result), '完成！', null, true); foot('換我自己來', true, () => go(3)); setTimeout(() => reveal($('.fb', pb)), 60); }, WL.figStep);
    }

    // ④ 挑戰：先在實驗台做到，再回答題庫題
    function challenge() {
      needLab(); const lab = S.lab, op = L.op, Q = WL.questionsOf(L);
      const doOp = () => {
        clean(); S.base = Object.assign({}, lab.p, op.setup); if (op.targets) lab.targets = op.targets; if (op.clear) op.clear(lab); S.reset();
        coach('happy', '換你自己來，用剛才學到的做到它。', '挑戰', ''); pb.innerHTML = `${task(esc(op.text), '挑戰')}<p class="prog" aria-live="polite"></p><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}給我提示</summary><p>${esc(op.hint)}</p></details><div class="fb" aria-live="polite"></div>`;
        WL.controls($('.ctls', pb), S, op.controls); foot('達成後繼續', false, () => ask(0), true); setTimeout(toBench, 0);
        let held = 0, done = false;
        off.push(S.onTick(l => {
          if (done) return; if (op.prog) { const t = op.prog(l); if ($('.prog', pb).textContent !== t) $('.prog', pb).textContent = t; }
          held = op.test(l) ? held + 1 : 0; if (held < 4) return;
          done = true; $('.task', pb).classList.add('ok'); WL.store.set(id, { op: true }); WL.confetti(); mark(); coach('joy', esc(op.done), '做到了！', null, true); foot('換你回答問題', true, () => ask(0));
        }));
      };
      const ask = i => { clean(); coach(); lab.targets = null; if (i >= Q.length) return finish(); resume = i; fig(Q[i].no); setTimeout(toBench, 0); WL.quiz(pb, foot, Q[i], i, Q.length, id, () => { const need = Q.filter(x => !x.bonus); if (need.every(x => (WL.store.get().quiz[x.key] || {}).ok) && !save().quiz) { WL.store.set(id, { quiz: true }); } mark(); ask(i + 1); }, k => { const n = T.findIndex(x => x.key === k); $$('.steps button', root).forEach((b, q) => b.setAttribute('aria-current', q === 1 ? 'step' : 'false')); step = 1; learn(n); const f = $('.mini', pf); if (f) { const r = node('<button type="button" class="link">回到題目</button>'); r.onclick = () => go(3); f.prepend(r); } }); };
      const finish = () => { resume = -1;
        const st = WL.stars(L), all = st.every(Boolean), nx = WL.lessons[no]; if (all) WL.confetti();
        pb.innerHTML = `<div class="fin">${WL.bird(all ? 'joy' : 'happy')}${WL.starRow(st)}<h2>${all ? '這一關全部完成' : '差一點就全拿到了'}</h2><p>${all ? '你已經可以回答：' + esc(L.question) : ''}</p>
          <ul>${[['學完每一步', 1], ['達成實驗台挑戰', 3], ['答對題庫題', 3]].map((t, i) => `<li class="${st[i] ? 'ok' : ''}">${icon(st[i] ? 'check' : 'star')}${t[0]}${st[i] ? '' : `<button type="button" class="link" data-g="${t[1]}">回去補</button>`}</li>`).join('')}</ul>
          ${WL.viewLake ? `<a class="btn soft wide" href="#home-${id}">${icon('map')}看學完可以接著去哪裡</a>` : ''}<button type="button" class="btn soft wide" data-g="3">${icon('retry')}重新挑戰</button><a class="btn soft wide" target="_blank" rel="noopener" href="${WL.ORIGIN}${WL.COURSE.textbook(L)}">讀完整教材（原網站）</a></div>`;
        $$('[data-g]', pb).forEach(b => { b.onclick = () => go(+b.dataset.g); });
        foot(nx ? `下一關：${esc(nx.title)}` : '去解開密碼任務', true, () => { location.hash = nx ? 'level-' + nx.id : 'vault'; });
      };
      save().op && resume >= 0 ? ask(resume) : doOp();
    }

    $$('.steps button', root).forEach((b, i) => { b.onclick = () => go(i); });
    const s = save(); if (at > 0 && at <= T.length) { go(1); learn(at - 1); } else if (L.tier && s.learn >= T.length) { go(1); recap(); } else go(s.predict == null ? 0 : s.learn < T.length && !(s.had && s.ex) ? 1 : !s.ex ? 2 : 3);
    if (step > 0) requestAnimationFrame(toBench);                    // 接著上次的進度時，直接看到老師的指示
    return () => clean();
  };

  // ---------- 題庫題 ----------
  WL.quiz = (pb, foot, item, i, total, lid, next, review) => {
    const q = item.q, multi = q.type === 'multi', D = WL.store.get().quiz; let tries = 0, over = false; WL.figDone(false); const pick = new Set();
    pb.innerHTML = `<div class="qh"><span>${item.bonus ? '加分題' : `第 ${i + 1} 題`}</span><span class="dots">${Array.from({ length: total }, (_, k) => `<i class="${k < i ? 'ok' : k === i ? 'on' : ''}"></i>`).join('')}</span></div>
      <h3 class="q">${tex(q.q)}</h3><div class="opts">${q.opts.map((o, k) => `<div><button type="button" class="opt" aria-pressed="false">${tex(o.t)}</button><p class="why" hidden></p></div>`).join('')}</div>
      <details class="hint"><summary>${icon('bulb')}給我提示</summary><p>${tex(item.hint)}</p></details><div class="fb" aria-live="polite"></div>`;
    const B = $$('.opt', pb), W = $$('.why', pb), fb = $('.fb', pb);
    const ready = () => foot('送出答案', pick.size > 0, send, false);
    B.forEach((b, k) => { b.onclick = () => { if (over) return; B.forEach(x => x.classList.remove('wrong')); if (!multi) pick.clear(); pick.has(k) ? pick.delete(k) : pick.add(k); B.forEach((x, j) => x.setAttribute('aria-pressed', pick.has(j))); ready(); }; });
    const end = ok => {
      over = true; WL.figDone(); B.forEach((b, k) => { b.disabled = true; b.classList.toggle('right', !!q.opts[k].c); if (q.opts[k].why) { W[k].innerHTML = tex(q.opts[k].why); W[k].hidden = false; } });
      fb.innerHTML = `<div class="${ok ? 'good' : 'soso'}">${WL.bird(ok ? 'joy' : 'think')}<p><b>${ok ? (tries === 1 ? '一次就答對！' : '想通了，答對！') : '看看每個選項的理由，再往下走。'}</b><br>${tex(q.exp)}</p></div>`;
      foot(i + 1 < total ? '下一題' : '看成果', true, next); if (!ok) { const again = node(`<button type="button" class="link">${icon('retry')}重做這題</button>`); again.onclick = () => WL.quiz(pb, foot, item, i, total, lid, next, review); pf().prepend(again); }
      fb.scrollIntoView({ block: 'nearest', behavior: WL.reduced() ? 'auto' : 'smooth' });
    };
    const pf = () => pb.parentElement.querySelector('.pf');
    function send() {
      tries++; const ok = q.opts.every((o, k) => !!o.c === pick.has(k)), e = D[item.key] || (D[item.key] = { lesson: lid, first: tries === 1 && ok, ok: false }); if (ok) e.ok = true; WL.store.save();
      if (item.record) WL.recordAnswer(q, [...pick].sort().map(k => 'ABCDE'[k]).join(''));
      if (ok) return end(true); if (tries >= 3) return end(false);
      const bad = [...pick].filter(k => !q.opts[k].c); B.forEach((b, k) => b.classList.toggle('wrong', bad.includes(k)));
      fb.innerHTML = `<div class="soso">${WL.bird('oops')}<p><b>還差一點，再想一次。</b><br>${bad.length ? tex(q.opts[bad[0]].why) : '你選的都對，但還有漏掉的選項。'}</p></div>`;
      $('.hint', pb).open = true; if (tries === 2 && item.back) { const r = node(`<button type="button" class="btn soft wide">${icon('back')}回到教這個的那一步</button>`); r.onclick = () => review(item.back); fb.appendChild(r); } pick.clear(); B.forEach(b => b.setAttribute('aria-pressed', false)); ready();
    }
    ready();
  };

  // ---------- 自由實驗：給老師投影、學生隨手玩 ----------
  WL.viewFree = (root, id) => {
    const L = WL.find(id) || WL.lessons[0], CH = WL.COURSE.chapters;
    root.innerHTML = `<div class="wrap level free grow"><header class="lv-head"><div><h1 tabindex="-1">自由實驗${WL.spark}</h1><p>${esc(L.question)}直接拖、直接調，自己找答案。</p></div></header>
      <div class="fnav">${CH ? `<nav class="chnav" aria-label="章節">${CH.map((c, k) => { const f = WL.lessons.find(x => x.ch === k + 1); return `<a href="#free-${f.id}" ${L.ch === k + 1 ? 'aria-current="true"' : ''}>第 ${k + 1} 章</a>`; }).join('')}</nav>` : ''}<nav class="picker" aria-label="選擇實驗台">${WL.lessons.filter(x => !CH || x.ch === L.ch).map(x => `<a href="#free-${x.id}" ${x.id === (L.base || L.id) ? 'aria-current="page"' : ''}>${esc(x.title)}</a>`).join('')}</nav></div>
      <section class="bench"><div class="stage"></div><p class="foot-note"></p><aside class="panel"><div class="pb"><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}可以試什麼？</summary><ul>${(L.tries || ['換一個實驗台', '每個滑桿都拉拉看']).map(t => `<li>${esc(t)}</li>`).join('')}</ul></details></div>
      <div class="pf flat"><a class="btn next" href="#level-${L.id}">照步驟學這一關${icon('next')}</a></div></aside></section></div>`;
    const on = $('.picker [aria-current]', root); on.parentElement.scrollLeft = on.offsetLeft - 40;
    const lab = WL.labs[L.lab](), S = WL.Stage($('.stage', root), lab); $('.foot-note', root).innerHTML = icon('info') + `<span>${esc(lab.note)}</span>`; WL.controls($('.ctls', root), S);
  };
})();
;
/* js/vault.js */
/*
 * vault.js：密碼任務。場景裡每個物件藏一位數字，每一位都要用一關的規律算出來，也可以到實驗台驗證。
 */
WL.viewVault = root => {
  const { $, $$, esc, icon, store } = WL, Ls = WL.lessons.filter(l => l.vault), V = store.get().vault, N = Ls.length, K = WL.COURSE.vault;
  let cur = 0, S = null, bad = [], digits = V.solved ? Ls.map(l => l.vault.ans) : (V.digits && V.digits.length === N ? V.digits : Array(N).fill(null));
  root.innerHTML = `<div class="wrap level"><header class="lv-head"><div><h1 tabindex="-1">${esc(K.title)}${WL.spark}</h1><p>${esc(K.story)}</p></div></header>
    <section class="bench vault"><div class="stage"></div><aside class="panel"><div class="pb"></div><div class="pf"></div></aside></section></div>`;
  const stage = $('.stage', root), pb = $('.pb', root), pf = $('.pf', root);
  const room = () => {
    if (S) { S.destroy(); S = null; }
    stage.classList.add('dark'); stage.classList.toggle('lit', !!V.solved); stage.innerHTML = WL.room();
    $$('.spot', stage).forEach((s, i) => { const f = () => { cur = i; if (!V.solved) paint(); }; s.onclick = f; s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
    paint();
  };
  const cells = () => `<div class="code" role="group" aria-label="密碼" style="--n:${N}">${Ls.map((l, i) => `<button type="button" data-c="${i}" class="${i === cur && !V.solved ? 'on' : ''} ${bad.includes(i) ? 'bad' : ''}" aria-label="第 ${i + 1} 位：${digits[i] == null ? '還沒填' : digits[i]}">${digits[i] == null ? '' : digits[i]}</button>`).join('')}</div>`;
  const paint = () => {
    $$('.spot', stage).forEach((s, i) => { s.classList.toggle('on', i === cur && !V.solved); s.classList.toggle('has', digits[i] != null); });
    if (V.solved) {
      pb.innerHTML = `<div class="fin">${WL.bird('joy')}<h2>${esc(K.done)}</h2>${cells()}<p>${N} 位數字，用了 ${N} 關的規律。試了 ${V.tries} 次。</p><ul>${Ls.map((l, i) => `<li class="ok"><b class="n">${l.vault.ans}</b>${esc(l.vault.ask)}</li>`).join('')}</ul><button type="button" class="btn soft wide" id="v-again">${icon('retry')}重新挑戰</button></div>`;
      $('#v-again', pb).onclick = () => { V.solved = false; V.tries = 0; digits = Array(N).fill(null); V.digits = digits; cur = 0; bad = []; store.save(); room(); };
      pf.innerHTML = `<a class="btn next" href="#results">看我的成果${icon('next')}</a>`; return;
    }
    const v = Ls[cur].vault;
    pb.innerHTML = `${cells()}<h2>${cur + 1}. ${esc(v.spot)}</h2><p class="clue">${esc(v.text)}</p><p class="ask">${esc(v.ask)}</p>${bad.includes(cur) ? `<div class="soso">${WL.bird('oops')}<p><b>這一位不對。</b><br>${esc(v.back)}</p></div>` : ''}
      <div class="keys" role="group" aria-label="數字鍵">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>
      <button type="button" class="btn soft wide" id="v-lab">${icon(S ? 'back' : 'flask')}${S ? K.back : '到實驗台驗證'}</button>${S ? '<div class="ctls"></div>' : ''}`;
    $$('[data-c]', pb).forEach(b => { b.onclick = () => { cur = +b.dataset.c; S ? lab() : paint(); }; });
    $$('[data-n]', pb).forEach(b => { b.onclick = () => put(+b.dataset.n); });
    $('#v-lab', pb).onclick = () => S ? room() : lab(); if (S) WL.controls($('.ctls', pb), S);
    const left = digits.filter(d => d == null).length;
    pf.innerHTML = `<button type="button" class="btn next" ${left ? 'disabled' : ''}>${left ? `還有 ${left} 位沒填` : K.open}${icon('lock')}</button>`; $('.next', pf).onclick = open;
  };
  const lab = () => { stage.classList.remove('dark', 'lit'); S = WL.Stage(stage, WL.labs[Ls[cur].lab](), { preset: Ls[cur].vault.preset }); paint(); };
  const put = n => { digits[cur] = n; bad = bad.filter(x => x !== cur); V.digits = digits; store.save(); const e = digits.findIndex(d => d == null); if (e >= 0 && !S) cur = e; paint(); };
  const open = () => {
    V.tries++; bad = Ls.map((l, i) => i).filter(i => digits[i] !== Ls[i].vault.ans);
    if (!bad.length) { V.solved = true; store.save(); room(); WL.confetti(); return; }
    store.save(); cur = bad[0]; if (S) room(); else paint(); $('.code', pb).classList.add('shake'); WL.toast(`對了 ${N - bad.length} 位，還有 ${bad.length} 位要再想想`);
  };
  const key = e => { if (V.solved || !/^[0-9]$/.test(e.key) || e.ctrlKey || e.metaKey || (document.activeElement || {}).tagName === 'INPUT') return; put(+e.key); };
  addEventListener('keydown', key); room();
  return () => removeEventListener('keydown', key);
};
;
/* js/cert.js */
/*
 * cert.js：學習認證書（#cert）。登入練習帳號後，把這個帳號學完的主題畫成 A4 橫式圖片：第一張是證書，後面列出每個主題學到的重點。
 * 全部在瀏覽器裡用 canvas 畫，不上傳；姓名和班級只印在圖上，不儲存。PDF 是把同樣的圖片包起來，不依賴外部程式庫。
 */
(function () {
  const { $, esc, icon, store } = WL, W = 2480, H = 1754, F = '"WL Sans","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif', MF = '"Cambria Math","STIX Two Math",Cambria,"Times New Roman",serif';
  const INK = '#1F2547', MUT = '#5B628A', BR = '#5446DC', OR = '#FF793F', YE = '#FFC53A', PALE = '#EEECFD', RED = '#D8432F';
  const nameOf = L => WL.spotName ? WL.spotName(L.id) : L.chapter.replace(/^[\d\-・ ]+/, '');

  /** 學完「一步步學」才算一個主題 */
  const learned = () => {
    const K = WL.COURSE, mk = L => ({ L, s: WL.stars(L) }), a = WL.lessons.map(mk).filter(x => x.s[0]), b = (WL.lessons2 || []).map(mk).filter(x => x.s[0]), G = [];
    (K.chapters || [K.name]).forEach((c, k) => { const own = a.concat(b).filter(x => !K.chapters || x.L.ch === k + 1); if (own.length) G.push({ t: c, no: K.chapters ? k + 1 : 0, own }); });
    const q = Object.values(store.get().quiz);
    return { G, n: a.length, all: WL.lessons.length, n2: b.length, stars: WL.lessons.reduce((t, L) => t + WL.stars(L).filter(Boolean).length, 0), op: WL.lessons.filter(L => store.level(L.id).op).length, first: q.filter(x => x.first).length, q: q.length };
  };

  // ---------- 小型排版：把 WL.tex 的 HTML 變成一個個可以畫在 canvas 上的方塊 ----------
  const tw = (g, f, s) => { g.font = f; return g.measureText(s).width; };
  function boxes(g, node, z, st) {
    const out = [], fnt = it => `${it ? 'italic 500' : '500'} ${it ? z * 1.080 : z}px ${it ? MF : F}`;
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) {
        const it = st.it, f = fnt(it);
        (it || st.one ? [n.data] : n.data.match(/[A-Za-z0-9.,\u2212+%°/–-]+|\s|[^]/g) || []).forEach(s => { const w = tw(g, f, s); out.push({ w, s, d: (x, y) => { g.font = f; g.fillText(s, x, y); } }); }); return;
      }
      const c = n.className, tag = n.tagName;
      if (c === 'fr') {
        const [a, b] = [...n.children].map(k => boxes(g, k, z * .74, { one: 1 })), wa = sum(a), wb = sum(b), w = Math.max(wa, wb) + z * .24;
        out.push({ w, tall: 1, d: (x, y) => { line(a, x + (w - wa) / 2, y - z * .56); line(b, x + (w - wb) / 2, y + z * .42); g.fillRect(x + z * .06, y - z * .37, w - z * .12, Math.max(2, z * .055)); } });
      } else if (c === 'sq') {
        const k = boxes(g, n.children[0], z, { one: 1 }), w = sum(k), t = k.some(q => q.tall), up = t ? 1.300 : .92, dn = t ? .62 : .12, r = z * .5;
        out.push({ w: w + r + z * .1, tall: t, d: (x, y) => { line(k, x + r, y); g.beginPath(); g.moveTo(x, y - z * .3); g.lineTo(x + r * .3, y - z * .38); g.lineTo(x + r * .6, y + z * dn); g.lineTo(x + r * .94, y - z * up); g.lineTo(x + r + w + z * .06, y - z * up); g.lineWidth = Math.max(2, z * .06); g.strokeStyle = g.fillStyle; g.stroke(); } });
      } else if (tag === 'SUB' || tag === 'SUP') { const k = boxes(g, n, z * .68, { one: 1 }), dy = z * (tag === 'SUB' ? .2 : -.4); out.push({ w: sum(k) + z * .04, glue: 1, d: (x, y) => line(k, x, y + dy) }); }
      else if (c === 'op') { const m = z * .24, k = boxes(g, n, z, { one: 1 }); out.push({ w: sum(k) + m * 2, d: (x, y) => line(k, x + m, y) }); }
      else if (c === 'tx') { const k = boxes(g, n, z, { one: 1 }), m = z * .1; out.push({ w: sum(k) + m * 2, tall: k.some(q => q.tall), d: (x, y) => line(k, x + m, y) }); }   // 式子不拆行
      else out.push(...boxes(g, n, z, Object.assign({}, st, { it: tag === 'I' })));
    });
    return out;
  }
  const sum = b => b.reduce((t, x) => t + x.w, 0), line = (b, x, y) => b.forEach(k => { k.d(x, y); x += k.w; });
  /** 折行；標點不放行首，下標不和前一個字分開 */
  function wrap(b, w) {
    const L = [[]]; let x = 0;
    b.forEach(k => { const cur = L[L.length - 1]; if (x + k.w > w && cur.length && !k.glue && !/^[，。、；：！？）」』%]/.test(k.s || '')) { const nx = [k]; if (/^[（「『]$/.test(cur[cur.length - 1].s || '')) nx.unshift(cur.pop()); L.push(nx); x = sum(nx); } else { cur.push(k); x += k.w; } });
    return L;
  }
  const note = (g, t, z, w) => { const d = document.createElement('div'); d.innerHTML = WL.tex(t); return wrap(boxes(g, d, z, {}), w); };
  const txt = (g, s, x, y, z, wt, c, al) => { g.font = `${wt} ${z}px ${F}`; g.fillStyle = c; g.textAlign = al || 'left'; g.fillText(s, x, y); const w = g.measureText(s).width; g.textAlign = 'left'; return w; };
  const rr = (g, x, y, w, h, r, c) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (c) { g.fillStyle = c; g.fill(); } };
  const star = (g, x, y, r, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .3; g.strokeStyle = g.fillStyle = on ? YE : '#D9DDF0'; g.stroke(); g.fill(); };
  const page = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); return [c, g]; };
  const birds = {};
  const bird = m => birds[m] || (birds[m] = new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WL.bird(m, 'width="960" height="960"')); }));

  // ---------- 第一張：證書 ----------
  function cover(R, who, im) {
    const [c, g] = page(), K = WL.COURSE, PW = 800;
    // 左邊：山中湖的清晨
    g.save(); g.beginPath(); g.rect(0, 0, PW, H); g.clip();
    let q = g.createLinearGradient(0, 0, 0, 1120); q.addColorStop(0, '#8F86F0'); q.addColorStop(.6, '#C9C2FA'); q.addColorStop(1, '#FFE3C2'); g.fillStyle = q; g.fillRect(0, 0, PW, H);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(610, 330, 92, 0, 7); g.fill();
    const poly = (p, col) => { g.beginPath(); p.forEach(v => g.lineTo(v[0], v[1])); g.closePath(); g.fillStyle = col; g.fill(); };
    poly([[-60, 1130], [140, 720], [260, 860], [420, 540], [600, 850], [700, 740], [900, 1130]], '#7C86D8');
    poly([[420, 540], [345, 690], [385, 668], [420, 712], [462, 660], [508, 692]], '#fff'); poly([[140, 720], [92, 818], [128, 800], [156, 826], [204, 795]], '#fff'); poly([[700, 740], [668, 779], [700, 796], [728, 850], [752, 840]], '#fff');
    poly([[-20, 1130], [-20, 1010], [120, 960], [300, 1060], [470, 1010], [640, 1070], [820, 980], [820, 1130]], '#5FA98A');
    q = g.createLinearGradient(0, 1120, 0, H); q.addColorStop(0, '#9ED3F7'); q.addColorStop(1, '#4E7FD9'); g.fillStyle = q; g.fillRect(0, 1120, PW, H - 1120);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 9; g.lineCap = 'round';
    [[70, 1200, 3], [500, 1230, 3], [40, 1500, 4], [470, 1590, 4], [180, 1670, 3]].forEach(([x, y, n]) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { g.quadraticCurveTo(x + i * 72 + 18, y - 24, x + i * 72 + 36, y); g.quadraticCurveTo(x + i * 72 + 54, y + 24, x + i * 72 + 72, y); } g.stroke(); });
    g.fillStyle = 'rgba(32,50,120,.18)'; g.beginPath(); g.ellipse(400, 1428, 270, 34, 0, 0, 7); g.fill(); g.fillStyle = '#F4E3BE'; g.beginPath(); g.ellipse(400, 1405, 262, 46, 0, 0, 7); g.fill();
    if (im) g.drawImage(im, 90, 800, 620, 620);
    g.restore();
    txt(g, K.name, 400, 150, 58, 800, '#fff', 'center'); txt(g, 'Gavin Physics', 400, 206, 36, 600, 'rgba(255,255,255,.92)', 'center');

    // 右邊：文字
    const X = PW + 110, RW = W - X - 110;
    txt(g, '水宮鳥學習認證書', X, 236, 116, 900, BR);
    const hi = '恭喜 '; let nz = 92, nm = who.name; while (tw(g, `800 ${nz}px ${F}`, nm) > RW - 460 && nz > 44) nz -= 4;
    let x = X + txt(g, hi, X, 408, 56, 700, INK); const nw = Math.max(320, tw(g, `800 ${nz}px ${F}`, nm) + 60); txt(g, nm, x + nw / 2, 404, nz, 800, INK, 'center'); g.fillStyle = YE; g.fillRect(x, 430, nw, 9); x += nw;
    txt(g, '同學', x + 24, 408, 56, 700, INK);
    const more = R.n2 ? `，以及 ${R.n2} 個普通版主題` : '';
    note(g, `自己動手做實驗、一步一步找出規律，學會了 ${R.n} 個主題${more}。`, 48, RW).forEach((l, i) => { g.fillStyle = INK; line(l, X, 526 + i * 68); });
    // 成績三格
    const box = [['學會的主題', R.n, ` / ${R.all}`], ['拿到的星星', R.stars, ` / ${R.all * 3}`], ['完成的挑戰', R.op, ` / ${R.all}`]], bw = (RW - 48) / 3, by = 640;
    box.forEach((b, i) => { const bx = X + i * (bw + 24); rr(g, bx, by, bw, 168, 30, PALE); txt(g, b[0], bx + 34, by + 56, 36, 700, MUT); const w = txt(g, String(b[1]), bx + 34, by + 138, 78, 900, BR); txt(g, b[2], bx + 40 + w, by + 138, 42, 700, MUT); });
    // 學了什麼：依章列出主題
    let y = 902; txt(g, '學會的內容', X, y, 46, 800, INK); y += 26;
    const lay = z => {
      const gap = 16, ph = z * 1.720, lab = R.G[0].no ? z * 4.300 : 0, rows = R.G.map(k => {
        const rw = [[]]; let u = 0; k.own.forEach(o => { const t = nameOf(o.L), w = tw(g, `700 ${z}px ${F}`, t) + z * 1.200; if (u + w > RW - lab && u) { rw.push([]); u = 0; } rw[rw.length - 1].push([t, w]); u += w + gap; }); return { no: k.no, rw };
      });
      return { rows, ph, gap, lab, h: rows.reduce((t, r) => t + r.rw.length * (ph + 12) + z * .4, 0) };
    };
    let z = 44, P = lay(z); while (P.h > 1520 - y && z > 22) P = lay(--z);
    P.rows.forEach(r => { if (r.no) txt(g, `第 ${r.no} 章`, X, y + 12 + P.ph * .68, z, 700, MUT); r.rw.forEach(l => { let u = X + P.lab; y += 12; l.forEach(([t, w]) => { rr(g, u, y, w, P.ph, P.ph / 2, '#fff'); g.strokeStyle = '#BDB6F6'; g.lineWidth = 3; g.stroke(); txt(g, t, u + w / 2, y + P.ph * .68, z, 700, BR, 'center'); u += w + P.gap; }); y += P.ph; }); y += z * .4; });
    // 日期、帳號、印章
    g.fillStyle = '#DEE2F4'; g.fillRect(X, 1548, RW, 3);
    txt(g, `發給日期　${who.date}`, X, 1616, 40, 700, INK); txt(g, `${who.cls ? `班級座號　${who.cls}　　` : ''}練習帳號　${who.nick}`, X, 1674, 34, 600, MUT);
    const sx = W - 214, sy = 1590; g.save(); g.translate(sx, sy); g.rotate(-.12); g.strokeStyle = RED; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 98, 0, 7); g.stroke(); txt(g, '水宮鳥', 0, -4, 54, 900, RED, 'center'); txt(g, '認證', 0, 54, 46, 900, RED, 'center'); g.restore();
    return c;
  }

  // ---------- 後面幾張：每個主題學到的重點 ----------
  function detail(R, who) {
    const Z = 35, LH = 53, CW = 1090, top = 236, bot = 1640, out = []; let c, g, col = 2, y = 0;
    const X = () => 110 + col * (CW + 80);
    const next = () => { col++; if (col > 1) { [c, g] = page(); out.push([c, g]); col = 0; txt(g, '我學會的內容', 110, 150, 68, 900, BR); txt(g, `${who.name}　${who.date}`, W - 110, 146, 36, 600, MUT, 'right'); g.fillStyle = YE; g.fillRect(110, 176, W - 220, 7); } y = top; };
    next();
    R.G.forEach(k => {
      let head = !!k.no;
      k.own.forEach(o => {
        const T = WL.teach[o.L.id].steps, ns = (o.L.top || []).map(q => T[q - 1].note).filter(Boolean), fit = () => ns.map(t => note(g, t, Z, CW - 44)), lh = l => l.some(b => b.tall) ? LH * 1.340 : LH, h = 72 + fit().flat().reduce((t, l) => t + lh(l), 0) + 26;
        if (y + h + (head ? 84 : 0) > bot && y > top) next();
        if (head) { rr(g, X(), y, CW, 64, 18, PALE); txt(g, `第 ${k.no} 章　${k.t}`, X() + 24, y + 45, 38, 800, BR); y += 90; head = false; }
        const w = txt(g, nameOf(o.L), X(), y + 42, 42, 800, INK); o.s.forEach((on, i) => star(g, X() + w + 44 + i * 46, y + 28, 15, on)); y += 72;
        fit().forEach(ll => ll.forEach((l, i) => { const e = lh(l); y += e; if (!i) { g.fillStyle = OR; g.beginPath(); g.arc(X() + 14, y - 25 - (e - LH) * .3, 7, 0, 7); g.fill(); } g.fillStyle = INK; line(l, X() + 40, y - 13 - (e - LH) * .34); })); y += 26;
      });
    });
    out.forEach(([, k], i) => { txt(k, '三顆星：學完每一步、完成實驗台挑戰、答對題庫題。' + (R.n2 ? '普通版目前只有學習一顆星。' : ''), 110, 1700, 30, 500, MUT); txt(k, `${i + 1} / ${out.length}`, W - 110, 1700, 30, 600, MUT, 'right'); });
    return out.map(p => p[0]);
  }

  // ---------- 輸出 ----------
  const blobOf = (c, type, k) => new Promise(ok => c.toBlob(ok, type, k));
  /** 每頁一張 JPEG 的最小 PDF（A4 橫式） */
  async function pdf(pages) {
    const enc = new TextEncoder(), part = [], at = []; let n = 0; const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; part.push(b); n += b.length; }, obj = (i, s) => { at[i] = n; put(`${i} 0 obj\n${s}`); };
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
    for (let i = 0; i < pages.length; i++) {
      const a = 3 + i * 3, im = new Uint8Array(await (await blobOf(pages[i], 'image/jpeg', .92)).arrayBuffer()), s = 'q 842 0 0 595 0 0 cm /I Do Q';
      obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 595]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>\nendobj\n`);
      obj(a + 1, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${im.length}>>\nstream\n`); put(im); put('\nendstream\nendobj\n');
      obj(a + 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream\nendobj\n`);
    }
    const x = n, N = 3 + pages.length * 3; put(`xref\n0 ${N}\n0000000000 65535 f \n`); for (let i = 1; i < N; i++) put(String(at[i]).padStart(10, '0') + ' 00000 n \n'); put(`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(part, { type: 'application/pdf' });
  }
  const save = (b, name) => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

  WL.viewCert = root => {
    const u = window.PhyAPI && PhyAPI.user(), R = learned(), any = R.n + R.n2, head = `<header class="lv-head"><div><h1 tabindex="-1">學習認證書${WL.spark}</h1><p>把學會的主題印成一張證書，可以交作業，也可以放進學習歷程。</p></div></header>`;
    const say = (m, t, b) => { root.innerHTML = `<div class="wrap certp">${head}<div class="certno"><span>${WL.bird(m)}</span><div><p>${t}</p>${b}</div></div></div>`; };
    if (!u) { say('think', '先登入練習帳號，水宮鳥才知道證書要發給誰。登入後，學習紀錄也會跟著你的帳號分開存。', `<a class="btn big" href="${WL.ORIGIN}practice/?back=${encodeURIComponent(location.pathname + '#cert')}">${icon('user')}登入或註冊</a>`); return; }
    if (!any) { say('happy', '學完任何一個主題的「一步步學」，就可以領證書了。', `<a class="btn big" href="#home">去學第一個${icon('next')}</a>`); return; }
    root.innerHTML = `<div class="wrap certp">${head}<form class="certf"><label>證書上的姓名<input id="ce-n" maxlength="16" autocomplete="off" value="${esc(u.nick)}"></label><label>班級座號（可以不填）<input id="ce-c" maxlength="14" autocomplete="off" value="${esc(u.classCode || '')}"></label><div class="certb"><button type="button" class="btn" data-pdf disabled>${icon('down')}下載 PDF</button><button type="button" class="btn soft" data-png disabled>${icon('down')}下載圖片</button></div><p class="hdn">姓名和班級只印在證書上，不會儲存，也不會上傳。</p></form><div class="certv" aria-live="polite"></div></div>`;
    const n = $('#ce-n', root), k = $('#ce-c', root), v = $('.certv', root), b1 = $('[data-pdf]', root), b2 = $('[data-png]', root); let P = [], run = 0, tm, urls = [], gone = false;
    const d = new Date(), date = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, file = () => `水宮鳥學習認證書_${(n.value.trim() || u.nick).replace(/[\\/:*?"<>|\s]/g, '')}`;
    const draw = async () => {
      const me = ++run, who = { name: n.value.trim() || u.nick, cls: k.value.trim(), nick: u.nick, date };
      try { await Promise.all([400, 700, 900].map(w => document.fonts.load(`${w} 40px "WL Sans"`, '水宮鳥'))); } catch (e) { /* 用系統字型 */ }
      const im = await bird('joy'); if (gone || me !== run) return;
      const pg = [cover(R, who, im)].concat(detail(R, who)), bl = await Promise.all(pg.map(c => blobOf(c, 'image/png'))); if (gone || me !== run) return;
      urls.forEach(URL.revokeObjectURL); urls = bl.map(b => URL.createObjectURL(b)); P = pg.map((c, i) => [c, bl[i]]);
      v.innerHTML = urls.map((s, i) => `<img data-cm src="${s}" width="${W}" height="${H}" alt="${i ? '學會的內容，第 ' + i + ' 頁' : esc(`水宮鳥學習認證書：${who.name}，學會 ${R.n} 個主題`)}">`).join(''); b1.disabled = b2.disabled = false;
    };
    n.oninput = k.oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 350); }; $('form', root).onsubmit = e => e.preventDefault();
    b1.onclick = async () => { clearTimeout(tm); await draw(); b1.disabled = true; save(await pdf(P.map(p => p[0])), file() + '.pdf'); b1.disabled = false; WL.toast('已下載。沒看到檔案的話，長按下面的圖片也可以存'); };
    b2.onclick = async () => { clearTimeout(tm); await draw(); save(P[0][1], file() + '.png'); WL.toast('已下載。沒看到檔案的話，長按下面的圖片也可以存'); };
    draw(); return () => { gone = true; clearTimeout(tm); urls.forEach(URL.revokeObjectURL); };
  };
})();
;
/* js/app.js */
/*
 * app.js：首頁、學習成果、使用說明與換頁。網址用 #home、#level-rope、#free-rope、#vault、#results、#know-1（第幾章的知識點）；#level-rope-3 直接開到第 3 步。
 * 有 WL.viewLake 的科目（高一），#home 是滿版地圖、#home-photo 開啟那個地點的說明卡，原本的首頁改在 #list。
 */
(function () {
  const { $, $$, esc, tex, icon, store, C } = WL, main = $('#main'), K = WL.COURSE; let leave = null;

  function home(root) {
    const Ls = WL.lessons, done = Ls.filter(L => WL.stars(L).every(Boolean)).length, nx = Ls.find(L => !WL.stars(L).every(Boolean)), begun = Object.keys(store.get().levels).some(k => store.get().levels[k].predict != null), O = WL.ORIGIN;
    root.innerHTML = `<section class="hero wrap"><div class="ht"><div><h1 tabindex="-1">${esc(K.h1)}${WL.spark}</h1><p>${esc(K.lead)}</p></div>
        <div class="cta"><a class="btn big" href="#${nx ? 'level-' + nx.id : 'vault'}">${begun ? (nx ? '繼續：' + esc(nx.title) : '挑戰最後任務') : '從第 1 關開始'}${icon('next')}</a>${WL.viewLake ? `<a class="btn soft big" href="#home">${icon('map')}走進山中湖</a>` : `<a class="btn soft big" href="#free-${Ls[0].id}">直接玩實驗</a>`}</div></div>
        <div class="rope sheet"><canvas role="img" aria-label="${esc(K.heroAlt)}"></canvas><div class="grab${K.dark ? ' dk' : ''}" aria-hidden="true"><svg viewBox="0 0 120 70"><path d="M104 8C70 2 34 14 22 50M10 38l11 14 14-10"/></svg><span>${esc(K.heroTip)}</span></div></div></section>
      <section class="wrap route"><div class="sec"><h2>學習路線</h2><p>完成 ${done} / ${Ls.length} 關。卡片下面就是這一關的重點，想知道為什麼再點進去玩。</p></div>${K.chapters ? `<nav class="chnav" aria-label="章節">${K.chapters.map((c, k) => `<button type="button" data-ch="${k + 1}">第 ${k + 1} 章</button>`).join('')}</nav>` : ''}
        ${(K.chapters || [null]).map((c, k) => { const own = Ls.filter(L => !c || L.ch === k + 1), ok = own.filter(L => WL.stars(L).every(Boolean)).length; return (c ? `<h3 class="chap" id="ch${k + 1}"><i>第 ${k + 1} 章</i>${esc(c)}<a class="shl" href="#know-${k + 1}">${icon('book')}${K.sheets && K.sheets[k + 1] ? esc(K.sheets[k + 1].title) + '・' : ''}知識點</a><small>${ok} / ${own.length} 關</small></h3>` : '') + `<div class="cards ${Ls.length > 6 ? 'four' : ''}">` + own.map(L => { const i = Ls.indexOf(L); return `<a class="lcard" href="#level-${L.id}"><div class="pic">${WL.art[L.id]}</div><div class="tx-b"><p><b>${i + 1}</b>${esc(L.chapter)}</p><h3>${WL.clause(L.question)}</h3><ul class="kc" aria-label="這一關的知識點">${(L.top || []).map(q => `<li>${tex(WL.teach[L.id].steps[q - 1].note)}</li>`).join('')}</ul>${WL.starRow(WL.stars(L))}</div></a>`; }).join('') + '</div>'; }).join('')}</section>
      <section class="wrap"><a class="vbanner" href="#vault"><div><h2>${store.get().vault.solved ? '密碼已解開' : '最後任務：' + esc(K.vault.title)}</h2><p>${esc(K.vault.banner)}</p><span class="btn light">${store.get().vault.solved ? '再看一次' : esc(K.vault.enter)}${icon('next')}</span></div>${WL.room()}</a></section>
      <section class="wrap origin"><div class="sec"><h2>原本的教材都還在</h2><p>這裡是新版的試作，原網站完全沒有更動。想讀完整說明、例題和歷屆試題，從這裡過去。</p></div>
        <div class="links">${K.links.map(l => `<a href="${O + l[0]}" ${WL.PREVIEW ? 'target="_blank" rel="noopener"' : ''}><b>${l[1]}</b><span>${l[2]}</span></a>`).join('')}</div></section>`;
    $$('[data-ch]', root).forEach(b => { b.onclick = () => $('#ch' + b.dataset.ch).scrollIntoView({ behavior: WL.reduced() ? 'auto' : 'smooth' }); });
    return K.hero($('.rope canvas', root));
  }

  const chOf = L => K.chapters ? L.ch : 1, notesOf = L => WL.teach[L.id].steps.map((s, i) => [i + 1, s.note]).filter(x => x[1]);
  /** 知識點：不進關卡就能看。每一條都連到教它的那一步 */
  function know(root, n) {
    const s = (K.sheets || {})[n], Ls = WL.lessons, own = Ls.filter(L => chOf(L) === n);
    root.innerHTML = `<div class="wrap sheetp"><header class="lv-head"><div><h1 tabindex="-1">知識點${WL.spark}</h1><p>不用進關卡也能看。哪一條看不懂，點它，就會帶你動手做那一步。</p></div><div class="cta"><button type="button" class="btn soft" data-full>${icon('full')}全螢幕投影</button></div></header>
      ${K.chapters ? `<nav class="chnav" aria-label="章節">${K.chapters.map((c, k) => `<a href="#know-${k + 1}" ${k + 1 === n ? 'aria-current="page"' : ''}>第 ${k + 1} 章</a>`).join('')}</nav>` : ''}
      <div class="shbox">${K.chapters ? `<h2 class="kt"><i>第 ${n} 章</i>${esc(K.chapters[n - 1])}</h2>` : ''}${s ? `<h3 class="ks">${esc(s.title)}</h3><p class="kp">${esc(s.intro)}</p><div class="shgrid">${s.html}</div>` : ''}
      <div class="kgrid ${own.length < 2 ? 'one' : ''}">${own.map(L => `<section class="kn"><h3><b>${Ls.indexOf(L) + 1}</b><span>${esc(L.title)}<small>${esc(L.chapter)}</small></span></h3><ul>${notesOf(L).map(x => `<li><a href="#level-${L.id}-${x[0]}">${tex(x[1])}</a></li>`).join('')}</ul><a class="kgo" href="#level-${L.id}">從頭學這一關${icon('next')}</a></section>`).join('')}</div></div></div>`;
    $('[data-full]', root).onclick = () => WL.fullscreen($('.shbox', root));
  }

  function results(root) {
    const d = store.get(), Ls = WL.lessons, all = Ls.map(L => WL.stars(L)), n = all.flat().filter(Boolean).length, q = Object.values(d.quiz), first = q.filter(x => x.first).length;
    const redo = Ls.flatMap(L => WL.questionsOf(L).filter(x => d.quiz[x.key] && !d.quiz[x.key].first).map(x => ({ L, x, ok: d.quiz[x.key].ok })));
    const guess = Ls.filter(L => store.level(L.id).predict != null);
    root.innerHTML = `<div class="wrap res"><header class="lv-head"><div><h1 tabindex="-1">我的成果${WL.spark}</h1><p>紀錄只存在這台裝置的瀏覽器，不含姓名，也不會自動上傳。登入後，每個帳號分開記錄。</p></div><div class="cta"><a class="btn" href="#cert">${icon('star')}領取認證書</a><button type="button" class="btn soft" id="copy">${icon('copy')}複製成果文字</button></div></header>
      <div class="sum"><div class="ring">${WL.bird(n >= Ls.length * 3 ? 'joy' : n ? 'happy' : 'think')}<div><b>${n}<small> / ${Ls.length * 3} 顆星</small></b><p>${n >= Ls.length * 3 ? '全部拿到了！' : n ? '每一顆都是自己動手換來的。' : '還沒開始，先挑一關玩玩看。'}</p></div></div>
        <dl><div><dt>題庫題一次答對</dt><dd>${first}<small> / ${q.length} 題</small></dd></div><div><dt>實驗結果和直覺相同</dt><dd>${guess.filter(L => store.level(L.id).predict === L.predict.truth).length}<small> / ${guess.length} 關</small></dd></div><div><dt>密碼任務</dt><dd>${d.vault.solved ? `${d.vault.tries}<small> 次解開</small>` : '<small>還沒解開</small>'}</dd></div></dl></div>
      <div class="rows">${Ls.map((L, i) => `<a href="#level-${L.id}"><i>${i + 1}</i><span><b>${esc(L.title)}</b><small>${['一步步學', '實驗台挑戰', '題庫題'].filter((_, k) => !all[i][k]).map((t, k) => (k ? '、' : '還差：') + t).join('') || '全部完成'}</small></span>${WL.starRow(all[i])}</a>`).join('')}</div>
      ${redo.length ? `<h2>值得再想一次的題目</h2><div class="redo">${redo.map(r => `<a href="#level-${r.L.id}"><span>${tex(r.x.q.q.length > 60 ? r.x.q.q.slice(0, r.x.q.q.lastIndexOf('$', 60) > 0 && (r.x.q.q.slice(0, 60).split('$').length % 2 === 0) ? r.x.q.q.lastIndexOf('$', 60) : 60) + '…' : r.x.q.q)}</span><em>${r.ok ? '後來答對了' : '還沒答對'}・${esc(r.L.title)}</em></a>`).join('')}</div>` : ''}
      <div class="wipe"><button type="button" class="link" id="wipe">清除這台裝置的學習紀錄</button></div></div>`;
    $('#copy').onclick = async () => {
      const t = `【${K.name} 學習成果】${n} / ${Ls.length * 3} 顆星\n` + Ls.map((L, i) => `${i + 1}. ${L.title}　${'★'.repeat(all[i].filter(Boolean).length)}${'☆'.repeat(3 - all[i].filter(Boolean).length)}`).join('\n') + `\n題庫題一次答對：${first} / ${q.length}\n密碼任務：${d.vault.solved ? `已解開（試了 ${d.vault.tries} 次）` : '未完成'}`;
      try { await navigator.clipboard.writeText(t); WL.toast('已複製，可以貼到 Google Classroom'); }
      catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); WL.toast(ok ? '已複製，可以貼到 Google Classroom' : '這個瀏覽器不允許複製，請改用截圖'); }
    };
    const w = $('#wipe'); w.onclick = () => { if (w.dataset.sure) { store.reset(); render(); WL.toast('已清除'); } else { w.dataset.sure = 1; w.textContent = '確定清除？再按一次就會全部刪掉'; setTimeout(() => { if (w.isConnected) { delete w.dataset.sure; w.textContent = '清除這台裝置的學習紀錄'; } }, 5000); } };
  }

  // 關卡後來加了步驟（added）：之前已經學完的人，星星保留（had），只做一次
  const settle = () => { const d = store.get(); if (!d.up) { WL.lessons.forEach(L => { const T = WL.teach[L.id], s = d.levels[L.id]; if (T.added && s && s.learn >= T.steps.length - T.added) s.had = true; }); d.up = 1; store.save(); } };
  /** 剛登入時，問清楚裝置上原有的紀錄是不是自己的，選了才繼續 */
  const claim = () => {
    const o = store.guest(); if (!o) { settle(); return; } const n = WL.lessons.filter(L => o.levels[L.id] && o.levels[L.id].learn >= WL.teach[L.id].steps.length).length;
    const d = document.createElement('dialog'); d.className = 'helpd'; d.setAttribute('aria-labelledby', 'cl-t');
    d.innerHTML = `<div class="g-head"><h2 id="cl-t">這是你的紀錄嗎？</h2></div><div class="say">${WL.bird('think')}<p>這台裝置上有還沒登入時的學習紀錄${n ? `，學完了 ${n} 個主題` : ''}。</p></div><button type="button" class="btn big wide" data-y>是我的，接著用</button><button type="button" class="link" data-n>不是我的，我從頭開始</button>`;
    const end = y => { store.claim(y); settle(); d.close(); d.remove(); draw(); }; d.oncancel = e => e.preventDefault(); $('[data-y]', d).onclick = () => end(true); $('[data-n]', d).onclick = () => end(false); document.body.appendChild(d); d.showModal();
  };

  // ---------- 換頁 ----------
  function render() {
    if (typeof leave === 'function') leave(); leave = null; WL.stopStage(); $$('.confetti').forEach(c => c.remove());
    const h = location.hash.slice(1) || 'home', [page, id, at] = h.split('-'), tab = { level: 'home', home: 'home', free: 'free', vault: 'vault', results: 'results', cert: 'results', know: 'know', sheet: 'know', list: 'home' }[page] || 'home';
    $$('.tabs a').forEach(a => { a.dataset.p === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const L = WL.find(id), lake = !!WL.viewLake && tab === 'home' && page !== 'list' && !(page === 'level' && L); document.documentElement.classList.toggle('on-lake', lake); document.documentElement.classList.toggle('on-level', page === 'level' && !!L); document.documentElement.classList.toggle('on-free', page === 'free');
    if (page === 'level' && L && WL.arrive) WL.arrive(id);
    if (lake) leave = WL.viewLake(main, L && id); else if (page === 'level' && L) leave = WL.viewLevel(main, id, +at); else if (page === 'free') WL.viewFree(main, id); else if (page === 'vault') leave = WL.viewVault(main); else if (page === 'results') results(main); else if (page === 'cert') leave = WL.viewCert(main); else if (tab === 'know') know(main, K.chapters && K.chapters[id - 1] ? +id : 1); else leave = home(main);
    document.title = (L && !lake ? L.title + '｜' : page === 'cert' ? '學習認證書｜' : tab === 'know' ? '知識點｜' : '') + K.name; scrollTo(0, 0);
  }
  // 萬一某一頁畫不出來，留下說明和重新載入鈕，不讓畫面空白
  const draw = () => { try { render(); } catch (e) { main.innerHTML = '<div class="boot"><p>這一頁沒有打開成功。</p><button type="button" class="btn">重新載入</button></div>'; $('.btn', main).onclick = () => location.reload(); setTimeout(() => { throw e; }); } };
  addEventListener('hashchange', () => { draw(); const t = $('h1', main); if (t) t.focus({ preventScroll: true }); });

  // ---------- 頁首：說明、投影模式、登入狀態 ----------
  const dlg = $('#guide'); $('#open-guide').onclick = () => dlg.showModal(); $('#close-guide').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  $$('#guide [data-g]').forEach(b => { b.onclick = () => { $$('#guide [data-g]').forEach(x => x.setAttribute('aria-selected', x === b)); $$('#guide [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.g; }); }; });
  const big = $('#big'), setBig = v => { document.documentElement.classList.toggle('big', v); big.setAttribute('aria-pressed', v); };
  big.onclick = () => { const d = store.get(); d.big = !d.big; store.save(); setBig(d.big); WL.toast(d.big ? '投影模式：字體放大' : '回到一般大小'); }; setBig(!!store.get().big);
  const user = () => { const a = $('#user'), u = window.PhyAPI && PhyAPI.user(); if (WL.PREVIEW || !window.PhyAPI || !PhyAPI.ready()) { a.hidden = true; return; } a.hidden = false; a.querySelector('span').textContent = u ? u.nick : '登入'; a.title = u ? '題庫題作答會記錄到線上練習' : '登入後，題庫題作答會記錄到線上練習'; a.href = WL.ORIGIN + 'practice/' + (u ? '' : '?back=' + encodeURIComponent(location.pathname)); };
  if (window.PhyAPI) PhyAPI.onChange(u => { user(); if (store.swap(u)) { draw(); claim(); } }); user();
  $$('[data-bird]').forEach(n => { n.innerHTML = WL.bird(n.dataset.bird); }); $$('[data-ic]').forEach(n => { n.outerHTML = icon(n.dataset.ic); });
  // 不讓人順手把圖存走；連結、輸入框和自己的證書不擋。網頁原始碼一定會送到瀏覽器，這只是提醒，不是保護
  addEventListener('contextmenu', e => { if (e.target.closest && !e.target.closest('a,input,textarea,[data-cm]')) e.preventDefault(); });
  draw(); claim(); if (document.fonts && document.fonts.load) document.fonts.load(`700 16px "WL Sans"`, '波').catch(() => {});
})();
;
